"""Preferencias del negocio con nombres admitidos explícitamente."""
from .domain import fields, require, text

DEFAULTS = {"business_name": "La Magia de Milú", "contact": "", "theme": "claro", "setup_completed": "false"}

def preferences(repo):
    values = DEFAULTS.copy()
    for row in repo.rows("SELECT key,value FROM settings"):
        if row["key"] in values:
            values[row["key"]] = row["value"]
    return values

def configure(repo, data):
    fields(data, optional=DEFAULTS)
    require(bool(data), "Indica al menos una preferencia.")
    for key, value in data.items():
        require(isinstance(value, str), "Preferencia inválida.")
        if key == "business_name":
            value = text(value)
        if key == "theme":
            require(value in ("claro","oscuro"), "Tema inválido.")
        if key == "setup_completed":
            require(value in ("true","false"), "Valor inválido para el asistente.")
        repo.sql("INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [key,value])
    return preferences(repo)
