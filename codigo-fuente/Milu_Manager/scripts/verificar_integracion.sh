#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${MILU_PYTHON:-.venv/bin/python}"
"$PYTHON" -c 'import flask, waitress, openpyxl, pytest, sqlalchemy, xlsxwriter'
# Requiere las dependencias frontend y versión exacta del compilador del proyecto.
node frontend/construir.cjs --desktop
"$PYTHON" -m pytest -q tests/backend -rs
# Los recorridos usan SQLite temporales; no tocan datos del negocio.
"$PYTHON" -m tests.ui.escritorio_3a
"$PYTHON" -m tests.ui.pedidos_3b
"$PYTHON" -m tests.ui.informes_3c
