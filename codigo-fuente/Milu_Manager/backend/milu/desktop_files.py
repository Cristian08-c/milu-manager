"""Operaciones de archivo limitadas a selecciones hechas por el anfitrión."""
from contextlib import contextmanager
from pathlib import Path
from threading import Condition, Lock
import json
import os
import secrets
from collections import OrderedDict

from . import backups, exports, intents
from .domain import Invalid, require
from .store import restore_locked


class Maintenance:
    def __init__(self):
        self.condition = Condition()
        self.readers = self.waiting = 0
        self.exclusive = False

    @contextmanager
    def enter(self, exclusive=False):
        with self.condition:
            if exclusive: self.waiting += 1
            self.condition.wait_for(lambda: not self.exclusive and
                                    (self.readers == 0 if exclusive else self.waiting == 0))
            if exclusive:
                self.waiting -= 1
                self.exclusive = True
            else:
                self.readers += 1
        try:
            yield
        finally:
            with self.condition:
                if exclusive: self.exclusive = False
                else: self.readers -= 1
                self.condition.notify_all()


class DesktopFiles:
    def __init__(self, db, choose):
        self.db, self.choose = db, choose
        self.choices = OrderedDict()
        self.receipts = OrderedDict()
        self.lock = Lock()
        self.config = db.root / "carpeta-respaldos.json"
        self.last = {}
        self.warnings = []
        self.last_check = None
        self.generation = 0

    def location(self):
        if self.config.exists():
            value=json.loads(self.config.read_text("utf-8"))
            require(value is None or isinstance(value, str), "Configuración de carpeta externa inválida.")
            if value:
                folder = Path(value)
                require(folder.is_absolute() and not folder.resolve().is_relative_to(self.db.root),
                        "La carpeta externa debe ser absoluta y estar fuera de los datos internos.")
                return folder
            return None
        return None

    def automatic(self, logger):
        with self.lock:
            warnings=[]
            class BackupLog:
                def error(self, message, *args):
                    warnings.append(message % args)
                    logger.error(message,*args)
                def warning(self, message, *args):
                    warnings.append(message % args)
                    logger.warning(message,*args)
            log=BackupLog()
            self.last = backups.automatic(self.db, log)
            try:
                directory = self.location()
                if directory:
                    require(directory.is_dir(),"La carpeta externa no está disponible.")
                    external = backups.automatic(self.db,log,directory/"MiluManager-Respaldos")
                    self.last.update({"externa "+k:v for k,v in external.items()})
            except (OSError, ValueError, TypeError, RecursionError) as exc:
                log.error("Carpeta externa no disponible (%s).",type(exc).__name__)
                self.last["externa"] = "fallida"

            self.warnings=warnings
            self.last_check=self.db.clock()

    def status(self):
        # Un archivo de preferencias dañado no debe impedir reparar la configuración.
        with self.lock:
            warnings = list(self.warnings)
            groups = dict(self.last)
            checked = self.last_check
            try:
                folder = self.location()
                invalid_location = False
            except (OSError, ValueError, TypeError, RecursionError) as exc:
                folder = None
                invalid_location = True
                groups["externa"] = "fallida"
                warnings.append("Configuración de carpeta externa inválida. Elige otra carpeta o quita la configuración.")
        return {"location": str(folder) if folder else "", "invalid_location": invalid_location,
                "groups": groups, "warnings": warnings, "checked": checked,
                "pending": bool(self.db.read(intents.current))}

    def select(self, purpose):
        require(purpose in ("export","manual","source","folder"),"Selección inválida.")
        path=self.choose(purpose)
        if not path: return {"cancelled":True}
        path=Path(path).resolve()
        meta={}
        if purpose=="source":
            self.db.check_copy_path(path)
            require(path.suffix.lower()==".sqlite","Selecciona una copia SQLite.")
            meta=backups.validate(path)
        if purpose=="folder":
            require(path.is_dir() and not path.is_relative_to(self.db.root),"Selecciona una carpeta externa.")
        token=secrets.token_urlsafe(24)
        if len(self.choices)>=64: self.choices.popitem(last=False)
        self.choices[token]=(purpose,path,meta,self.identity(path))
        return {"selection":token,"name":path.name,"exists":path.exists(),"created":meta.get("created")}

    @staticmethod
    def identity(path):
        try:
            stat=path.stat()
            return stat.st_dev,stat.st_ino,stat.st_size,stat.st_mtime_ns
        except FileNotFoundError: return None

    def perform(self, action, data):
        with self.lock:
            if action=="select": return self.select(data.get("purpose"))
            if action=="clear":
                self.config.unlink(missing_ok=True)
                return {"ok":True}
            token=data.get("selection")
            require(isinstance(token,str),"Selección inválida.")
            if token in self.receipts:
                previous,result=self.receipts[token]
                require(previous==(action,data),"La selección ya fue usada para otra operación.")
                return result
            entry=self.choices.pop(token,None)
            require(entry is not None,"Vuelve a seleccionar el destino o la copia.")
            purpose,path,meta,identity=entry
            require(action==purpose,"La selección corresponde a otra acción.")
            if action=="source":
                require(data.get("confirmed") is True,"Confirma la restauración.")
                prior=restore_locked(self.db,path,expected_hash=meta["sha256"])
                self.choices.clear()
                self.receipts.clear()
                self.generation+=1
                return {"previous":prior.name}
            if action=="folder":
                temp=self.config.with_suffix(".tmp")
                temp.write_text(json.dumps(str(path)),encoding="utf-8")
                os.replace(temp,self.config)
            elif action=="manual":
                self.db.backup(path)
            elif action=="export":
                require(self.identity(path)==identity,"El destino cambió desde la selección.")
                require(not identity or data.get("replace") is True,"Confirma el reemplazo.")
                exports.export(self.db,path,data["report"],data.get("start"),data.get("end"),bool(identity))
            result={"ok":True,"name":path.name}
            self.receipts[token]=((action,data),result)
            if len(self.receipts)>64:self.receipts.popitem(last=False)
            return result
