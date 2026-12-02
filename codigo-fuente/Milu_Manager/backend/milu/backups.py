"""Publicación sin reemplazo y retención de copias locales verificadas."""
from contextlib import closing, contextmanager
from datetime import datetime
import hashlib
import json
import logging
import os
import re
import sqlite3
import uuid
from zoneinfo import ZoneInfo

from sqlalchemy.exc import SQLAlchemyError
from .domain import Invalid, require


def sync_dir(folder):
    if os.name == "posix":
        fd = os.open(folder, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)


def checksum(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def manifest(path):
    return path.with_suffix(".json")


def metadata(path, timestamp, last_operation):
    return dict(sha256=checksum(path), created=timestamp, last_operation=last_operation)


def publish(path, timestamp, last_operation):
    """Regenera el manifiesto de una fixture o de un archivo privado en preparación."""
    manifest(path).write_text(json.dumps(metadata(path, timestamp, last_operation)), encoding="utf-8")


def validate(path, *, content=None):
    try:
        meta = json.loads(manifest(path).read_text(encoding="utf-8"))
        require(isinstance(meta, dict) and {"sha256", "created", "last_operation"} <= meta.keys(),
                "Manifiesto incompleto.")
        require(isinstance(meta["created"], str) and datetime.fromisoformat(meta["created"]).tzinfo is not None,
                "Fecha de copia inválida.")
        token = meta["last_operation"]
        require(token is None or isinstance(token, str) and 0 < len(token) <= 128, "Operación de copia inválida.")
        require(meta["sha256"] == checksum(content or path), "La copia no coincide con el manifiesto.")
    except (ValueError, RecursionError) as exc:
        raise Invalid("Manifiesto o suma de verificación inválidos.") from exc
    return meta


@contextmanager
def new_file(path):
    stream = path.open("xb")
    try:
        with stream:
            yield stream
            stream.flush()
            os.fsync(stream.fileno())
    except Exception:
        path.unlink(missing_ok=True)
        raise


def finish_generation(target, timestamp, last_operation):
    try:
        data = json.dumps(metadata(target, timestamp, last_operation)).encode("utf-8")
        with new_file(manifest(target)) as stream:
            stream.write(data)
    except Exception:
        target.unlink(missing_ok=True)
        raise
    sync_dir(target.parent)
    validate(target)


def generations(folder, weekly):
    # Incluye los nombres por período de fase 2 y los pares incompletos tras un corte.
    period = r"\d{4}-W\d{2}" if weekly else r"\d{4}-\d{2}-\d{2}"
    pattern = re.compile(f"({period})(?:_[0-9a-f]{{32}})?[.](?:sqlite|json)")
    found = {}
    if folder.exists():
        for member in folder.iterdir():
            match = pattern.fullmatch(member.name)
            if match:
                found[member.with_suffix(".sqlite")] = match[1]
    return found


def update_group(db, group, period, latest, keep, logger, location=None):
    folder = (location or db.root / "backups") / group
    inventory = generations(folder, group == "semanales")
    valid = {}
    damaged = []
    for path, key in inventory.items():
        try:
            meta = validate(path)
            with closing(sqlite3.connect(path.as_uri() + "?immutable=1", uri=True)) as conn:
                require(not conn.execute("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").fetchone(),
                        "Copia con operación financiera pendiente.")
                row = conn.execute("SELECT token FROM operations ORDER BY rowid DESC LIMIT 1").fetchone()
            require(meta["last_operation"] == (row[0] if row else None), "Operación de copia inconsistente.")
        except (Invalid, FileNotFoundError, sqlite3.DatabaseError) as exc:
            damaged.append(path)
            logger.warning("Copia %s dañada o incompleta (%s). Se verificará una nueva generación.",
                           path.name, type(exc).__name__)
        else:
            valid.setdefault(key, []).append((meta, path))

    if not inventory and latest is None:
        return "sin actividad"
    last_period = max(valid, default=None)
    current = next((p for key in (period, last_period) for m, p in valid.get(key, [])
                    if m["last_operation"] == latest), None)
    if damaged or current is None:
        current = db.backup(folder / f"{period}_{uuid.uuid4().hex}.sqlite", automatic=True)
        valid.setdefault(period, []).append((validate(current), current))
        status = "creada"
    else:
        status = "vigente"

    current_period = next(key for key, copies in valid.items() if any(p == current for _, p in copies))
    retained = {current}
    for key in sorted(valid.keys() - {current_period}, reverse=True)[:keep-1]:
        copies = valid[key]
        retained.add(max(copies, key=lambda pair: (pair[0]["created"], pair[1]))[1])
    for path in inventory.keys() - retained:
        manifest(path).unlink(missing_ok=True)
        path.unlink(missing_ok=True)
        for suffix in ("-wal", "-shm", "-journal"):
            path.with_name(path.name + suffix).unlink(missing_ok=True)
    sync_dir(folder)
    if damaged:
        logger.warning("Respaldo de %s recuperado. Nueva copia verificada en %s.", group, current.name)
    return status


def automatic(db, logger=None, location=None):
    """Invocar al abrir/cerrar o al cambiar de fecha. Devuelve el resultado por grupo."""
    logger = logger or logging.getLogger(__name__)
    results = {}
    with db.backup_lock:
        for group, fmt, keep in (("diarias", "%Y-%m-%d", 7), ("semanales", "%G-W%V", 4)):
            try:
                stamp = datetime.fromisoformat(db.clock()).astimezone(ZoneInfo("America/Bogota"))
                latest, pending = db.read(lambda r: (r.sql("SELECT token FROM operations ORDER BY rowid DESC LIMIT 1").scalar(),
                    r.sql("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").scalar()))
                if pending:
                    results[group] = "aplazada"
                    logger.warning("Respaldo %s aplazado: resuelve la operación financiera pendiente en Pedidos.", group)
                    continue
                results[group] = update_group(db, group, stamp.strftime(fmt), latest, keep, logger) if location is None else update_group(db, group, stamp.strftime(fmt), latest, keep, logger, location)
            except (OSError, Invalid, sqlite3.Error, SQLAlchemyError) as exc:
                results[group] = "fallida"
                logger.error("No se completó el respaldo del grupo %s (%s). Revise el almacenamiento y reintente.",
                             group, type(exc).__name__)
    return results
