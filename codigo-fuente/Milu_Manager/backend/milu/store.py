"""Unidad de trabajo local. El escritor adquiere la reserva antes de leer el saldo."""
from contextlib import closing
import hashlib
import json
import os
import sqlite3
import shutil
import tempfile
from threading import Lock
import uuid
from datetime import datetime, timezone
from pathlib import Path
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, event, URL
from sqlalchemy.pool import NullPool
from .domain import Conflict, Invalid, require
from . import backups
from .backups import sync_dir, validate
from .instance import exclusive
from .recovery import recover_files, write_marker

def now():
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")

def data_root():
    parent = Path(os.environ.get("LOCALAPPDATA", Path.home()/".local"/"share"))
    return parent/"MiluManager"

def encode(data):
    return json.dumps(data, sort_keys=True, separators=(",",":"), ensure_ascii=False, allow_nan=False)

class Repository:
    def __init__(self, connection):
        self.connection = connection

    def sql(self, query, args=()):
        return self.connection.exec_driver_sql(query, tuple(args))

    def rows(self, query, args=()):
        return [dict(row) for row in self.sql(query,args).mappings()]

    def one(self, query, args=()):
        row = self.sql(query,args).mappings().first()
        require(row is not None, "Registro inexistente.")
        return dict(row)

    def insert(self, table, values):
        # Table and columns come exclusively from the service.
        cols = ",".join(values)
        markers = ",".join("?" for _ in values)
        return self.sql(f"INSERT INTO {table} ({cols}) VALUES ({markers})",values.values()).lastrowid

class Database:
    def __init__(self, root, clock=now):
        self.root = Path(root).resolve()
        self.path = self.root/"data"/"milu.db"
        self.restore_marker = self.path.parent/"restauracion-pendiente"
        self.path.parent.mkdir(parents=True,exist_ok=True)
        self.clock = clock
        self.backup_lock = Lock()
        self.engine = create_engine(URL.create("sqlite",database=str(self.path)),poolclass=NullPool)
        @event.listens_for(self.engine,"connect")
        def configure(conn, record):
            conn.execute("PRAGMA foreign_keys=ON")
            conn.execute("PRAGMA synchronous=FULL")
            conn.execute("PRAGMA busy_timeout=5000")

    def initialize(self):
        self.check_writable()
        if not self.path.exists():
            require(not any(p.exists() for p in self.sidecars()), "Falta la base principal y existen archivos auxiliares. Use restore --recover-damaged.")
        elif self.path.stat().st_size == 0:
            raise Invalid("Base principal vacía. Use restore --recover-damaged.")
        with self.engine.connect() as conn:
            conn.exec_driver_sql("PRAGMA journal_mode=WAL")
            conn.exec_driver_sql("BEGIN IMMEDIATE")
            tables = set(conn.exec_driver_sql("SELECT name FROM sqlite_master WHERE type='table'").scalars())
            if tables:
                require("alembic_version" in tables,"Base sin versión conocida.")
                version = conn.exec_driver_sql("SELECT version_num FROM alembic_version").scalar_one()
                if version == "milu_001":
                    return
                self.backup()
            config = Config()
            config.set_main_option("script_location",str(Path(__file__).resolve().parents[1]/"migrations"))
            config.attributes["connection"] = conn
            command.upgrade(config,"head")
            conn.commit()

    def read(self, fn):
        self.check_writable()
        with self.engine.connect() as conn:
            conn.exec_driver_sql("BEGIN")
            return fn(Repository(conn))

    def write(self, action, data, token, fn):
        self.check_writable()
        require(isinstance(token,str) and 1<=len(token)<=128,"Se requiere clave de idempotencia.")
        digest = hashlib.sha256(encode([action,data]).encode()).hexdigest()
        with self.engine.begin() as conn:
            conn.exec_driver_sql("BEGIN IMMEDIATE")
            repo = Repository(conn)
            prior = repo.rows("SELECT digest,result FROM operations WHERE token=?", [token])
            if prior:
                if prior[0]["digest"] != digest:
                    raise Conflict("Clave reutilizada con otros datos.")
                return json.loads(prior[0]["result"])
            timestamp = self.clock()
            result = fn(repo,timestamp)
            repo.insert("operations",dict(token=token,digest=digest,result=encode(result),committed=timestamp))
            return result

    def check_writable(self):
        require(not self.restore_marker.exists(),
                "Restauración interrumpida. Consulte data/restauracion-pendiente y el procedimiento de recuperación.")

    def sidecars(self):
        return [self.path.with_name(self.path.name + suffix) for suffix in ("-wal", "-shm", "-journal")]

    def check_copy_path(self, path, *, destination=False):
        resolved = path.resolve()
        if destination:
            require(not resolved.is_relative_to(self.root) or resolved.is_relative_to(self.root/"backups"),
                    "Ruta de copia reservada para archivos internos.")
        else:
            require(not any(resolved.is_relative_to(self.root/name) for name in ("data", "logs", "cache", "recuperacion")),
                    "Seleccione una copia fuera de los archivos internos.")
        for internal in (self.path, *self.sidecars(), self.restore_marker, self.root/"instance.lock"):
            require(not (internal.exists() and resolved.exists() and resolved.samefile(internal)),
                    "La copia coincide con un archivo interno.")

    def backup(self, destination=None, *, automatic=False):
        target = Path(destination) if destination is not None else self.root/"backups"/(uuid.uuid4().hex+".sqlite")
        self.check_copy_path(target, destination=True)
        if not automatic:
            require(not any(target.resolve().is_relative_to((self.root/"backups"/group).resolve())
                            for group in ("diarias", "semanales")),
                    "Esta carpeta está reservada para la retención automática.")
        require(target.suffix.lower() == ".sqlite", "La copia debe tener extensión .sqlite.")
        related = (target, backups.manifest(target), *(Path(str(target)+s) for s in ("-wal","-shm","-journal")))
        if any(os.path.lexists(p) for p in related):
            raise FileExistsError("El destino, su manifiesto o un archivo auxiliar ya existe.")
        folder = target.parent
        folder.mkdir(exist_ok=True,parents=True)
        with backups.new_file(target):
            with closing(sqlite3.connect(self.path.as_uri()+"?mode=ro",uri=True)) as src:
                with closing(sqlite3.connect(target)) as dst:
                    src.backup(dst)
                    dst.execute("PRAGMA journal_mode=DELETE")
                    verify(dst)
                    require(not dst.execute("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").fetchone(),
                            "Hay una operación financiera pendiente. Resuélvela en Pedidos antes de crear una copia restaurable.")
                    latest=dst.execute("SELECT token FROM operations ORDER BY rowid DESC LIMIT 1").fetchone()
        backups.finish_generation(target, self.clock(), latest[0] if latest else None)
        return target

def verify(conn):
    require(conn.execute("PRAGMA integrity_check").fetchall()==[("ok",)] and
            not conn.execute("PRAGMA foreign_key_check").fetchall(),"Copia inconsistente.")

def restore(db, path, *, recover_damaged=False):
    """Valida una instantánea privada y mantiene la exclusión hasta verificar el destino."""
    with exclusive(db.root):
        return restore_locked(db,path,recover_damaged=recover_damaged)


def restore_locked(db, path, *, recover_damaged=False, expected_hash=None):
    """Requiere bloqueo de instancia y ausencia de solicitudes concurrentes."""
    path = Path(path).resolve()
    db.check_copy_path(path)
    marker = db.restore_marker.read_text(encoding="utf-8").strip() if db.restore_marker.exists() else None
    if marker is not None:
        if marker.startswith("{"):
            require(recover_damaged, "Restauración interrumpida. Use restore --recover-damaged con la misma copia.")
        else:
            require(path.parent == db.root/"backups" and path.name == marker,
                    "Para desbloquear esta restauración, selecciona su copia previa verificada.")
    with tempfile.TemporaryDirectory(dir=db.path.parent) as tmp:
        staged = Path(tmp)/"origen.sqlite"
        with path.open("rb") as src, staged.open("xb") as dst:
            shutil.copyfileobj(src, dst)
            dst.flush()
            os.fsync(dst.fileno())
        with closing(sqlite3.connect(staged.as_uri()+"?immutable=1", uri=True)) as src:
            verify(src)
            meta = validate(path, content=staged)
            require(src.execute("SELECT version_num FROM alembic_version").fetchall()==[("milu_001",)],
                    "Versión incompatible.")
            reference = Database(Path(tmp)/"modelo")
            reference.initialize()
            schema = "SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name"
            require(src.execute(schema).fetchall()==reference.read(lambda r: [tuple(row) for row in r.sql(schema)]),
                    "Esquema incompatible.")
            last = src.execute("SELECT token FROM operations ORDER BY rowid DESC LIMIT 1").fetchone()
            require(meta["last_operation"] == (last[0] if last else None), "Manifiesto de operaciones incompatible.")
            require(expected_hash is None or meta["sha256"] == expected_hash, "La copia cambió desde la confirmación.")
            require(not src.execute("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").fetchone(),
                    "La copia contiene una operación financiera pendiente.")
            if not marker and db.path.is_file():
                try:
                    with closing(sqlite3.connect(db.path.as_uri()+"?mode=ro",uri=True)) as active:
                        pending = active.execute("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").fetchone()
                except sqlite3.DatabaseError:
                    if not recover_damaged: raise
                else:
                    require(not pending,"Resuelve la operación financiera pendiente antes de restaurar.")
            if not recover_damaged:
                return restore_healthy(db, src, path, marker)
        return recover_files(db, staged, marker, verify_installed)


def verify_installed(path):
    with closing(sqlite3.connect(path.as_uri()+"?mode=rw", uri=True)) as conn:
        verify(conn)
        require(conn.execute("SELECT version_num FROM alembic_version").fetchall()==[("milu_001",)],
                "No se pudo verificar la versión restaurada.")


def restore_healthy(db, src, path, marker):
    if marker is None:
        require(db.path.is_file() and db.path.stat().st_size > 0,
                "Base principal ausente o vacía. Use restore --recover-damaged.")
        try:
            previous = db.backup()
        except (sqlite3.Error, Invalid) as exc:
            raise Invalid("No se pudo verificar la base activa. Use restore --recover-damaged para preservar sus archivos.") from exc
        write_marker(db.restore_marker, previous.name)
    else:
        previous = path
    with closing(sqlite3.connect(db.path)) as dst:
        try:
            src.backup(dst)
            verify(dst)
        except Exception:
            if marker is None:
                validate(previous)
                with closing(sqlite3.connect(previous.as_uri()+"?immutable=1",uri=True)) as rollback:
                    rollback.backup(dst)
                    verify(dst)
                db.restore_marker.unlink()
                sync_dir(db.path.parent)
            raise
    db.restore_marker.unlink()
    sync_dir(db.path.parent)
    return previous
