"""Genera y comprueba la entrega técnica de fase 2.1 desde la raíz del proyecto."""
import hashlib
import os
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / "docs/evidencia/Milu-Manager_Fase-2.1_Auditoria-Tecnica.zip"
PREFIX = "Milu_Manager/"
# Inventario explícito. Un archivo local nuevo nunca entra automáticamente.
GROUPS = {
    "": ("AGENTS.md", "PROMPT_MAESTRO.md"),
    "backend": ("__init__.py", "requirements.txt", "requirements-linux.lock"),
    "backend/milu": ("__init__.py", "__main__.py", "api.py", "backups.py", "catalog.py",
                     "configuration.py", "domain.py", "instance.py", "models.py", "orders.py",
                     "recovery.py", "reports.py", "store.py"),
    "backend/migrations": ("env.py",),
    "backend/migrations/versions": ("v1.py", "schema_v1.sql"),
    "tests": ("__init__.py",),
    "tests/backend": ("__init__.py", "test_motor.py", "test_cierre.py", "test_auditoria_21.py", "medir.py"),
    "tests/ui": ("capturar.py", "recorridos.js"),
    "prototipo": ("Milu-Manager.html",),
    "scripts": ("auditoria_fase2.py",),
    "docs": ("01_REGLAS_DE_NEGOCIO.md", "02_ARQUITECTURA.md", "03_BASE_DE_DATOS.md",
             "04_DISENO_UI_UX.md", "05_FLUJOS_DE_TRABAJO.md", "06_INSTALACION_Y_RESPALDOS.md",
             "07_PRUEBAS_DE_ACEPTACION.md", "08_DECISIONES_Y_ALCANCE.md"),
    "docs/fase-2": ("INFORME.md", "API.md", "MATRIZ.md"),
    "docs/fase-2.1": ("INFORME.md", "INTEGRACION.md"),
    "docs/fase-2.1/resultados": ("pytest.txt", "pytest.xml"),
    "docs/fase-2/resultados": ("cierre.txt", "cierre.xml", "pytest.txt", "pytest.xml",
                               "regresion-visual.json", "rendimiento.json", "rendimiento-cierre.json"),
}


def add(archive, name, data):
    info = ZipInfo(PREFIX + name, date_time=(2026, 11, 27, 0, 0, 0))
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    archive.writestr(info, data, compress_type=ZIP_DEFLATED)


def build():
    paths = sorted(Path(folder, name) for folder, names in GROUPS.items() for name in names)
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DESTINATION.parent) as tmp:
        candidate = Path(tmp) / DESTINATION.name
        checksums = {}
        with ZipFile(candidate, "w") as archive:
            for path in paths:
                data = (ROOT / path).read_bytes()
                name = path.as_posix()
                add(archive, name, data)
                checksums[name] = hashlib.sha256(data).hexdigest()
            manifest = "".join(f"{digest}  {name}\n" for name, digest in checksums.items())
            add(archive, "SHA256SUMS", manifest.encode("utf-8"))
        with ZipFile(candidate) as archive:
            expected = [PREFIX + name for name in [*checksums, "SHA256SUMS"]]
            if archive.namelist() != expected or archive.testzip() is not None:
                raise ValueError("El ZIP no coincide con su inventario")
            if archive.read(PREFIX + "SHA256SUMS") != manifest.encode("utf-8"):
                raise ValueError("Manifiesto incompleto")
            for name, digest in checksums.items():
                data = archive.read(PREFIX + name)
                if hashlib.sha256(data).hexdigest() != digest or data != (ROOT / name).read_bytes():
                    raise ValueError(f"No se pudo verificar {name}")
        if DESTINATION.exists() and DESTINATION.read_bytes() != candidate.read_bytes():
            raise FileExistsError("El ZIP existente difiere. Conservarlo antes de publicar otra revisión.")
        if not DESTINATION.exists():
            os.replace(candidate, DESTINATION)
    print(f"{DESTINATION.name} · {len(checksums)} archivos más manifiesto")
    print(hashlib.sha256(DESTINATION.read_bytes()).hexdigest())


if __name__ == "__main__":
    build()
