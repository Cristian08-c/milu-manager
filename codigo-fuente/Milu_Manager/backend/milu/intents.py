"""Una intención de escritorio pendiente por base, compartida entre sesiones."""
import json
from .domain import Conflict, fields, require
from .store import Repository, encode

KEY = "_desktop_financial_intent"
ACTIONS = {"create", "edit", "pay", "deliver", "cancel", "state"}


def current(repo):
    value = repo.sql("SELECT value FROM settings WHERE key=?", [KEY]).scalar()
    return json.loads(value) if value else None


def guard(repo, action, body, token):
    pending = current(repo)
    if pending and encode(pending) != encode(dict(action=action, body=body, key=token)):
        raise Conflict("Hay una operación pendiente. Comprueba su resultado antes de continuar.")


def change(db, data, release=False):
    db.check_writable()
    fields(data, ["key"] if release else ["action", "body", "key"])
    key = data["key"]
    require(isinstance(key, str) and 1 <= len(key) <= 128, "Clave inválida.")
    with db.engine.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        repo = Repository(conn)
        pending = current(repo)
        if release:
            if pending and pending["key"] != key:
                raise Conflict("La intención pendiente cambió.")
            if pending and not repo.sql("SELECT 1 FROM operations WHERE token=?", [key]).scalar():
                raise Conflict("El resultado aún está pendiente.")
            repo.sql("DELETE FROM settings WHERE key=?", [KEY])
        else:
            require(isinstance(data["action"], str) and data["action"] in ACTIONS and isinstance(data["body"], dict), "Operación inválida.")
            guard(repo, data["action"], data["body"], key)
            if not pending and repo.sql("SELECT 1 FROM operations WHERE token=?", [key]).scalar():
                raise Conflict("La clave ya tiene un recibo confirmado.")
            if not pending:
                repo.sql("INSERT INTO settings VALUES(?,?)", [KEY, encode(data)])
        return {"ok": True}

def clear_rejected(db, action, body, token):
    with db.engine.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        repo = Repository(conn)
        if encode(current(repo)) == encode(dict(action=action, body=body, key=token)):
            if not repo.sql("SELECT 1 FROM operations WHERE token=?", [token]).scalar():
                repo.sql("DELETE FROM settings WHERE key=?", [KEY])
