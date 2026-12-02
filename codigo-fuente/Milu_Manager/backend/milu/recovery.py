"""Recuperación explícita sin abrir los archivos SQLite dañados."""
import json
import os
from pathlib import Path
import re
import tempfile
import uuid

from .backups import checksum, sync_dir
from .domain import Invalid, require


def write_marker(path, value):
    """Publicación atómica bajo el bloqueo exclusivo de instancia."""
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        candidate = Path(tmp) / "marca"
        with candidate.open("x", encoding="utf-8") as stream:
            stream.write(value)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(candidate, path)
        sync_dir(path.parent)


def preserve(files, folder):
    for source in files:
        if os.path.lexists(source):
            target = folder / source.name
            require(not os.path.lexists(target), "Hay dos originales con el mismo nombre. Revise el rescate.")
            os.rename(source, target)
            sync_dir(folder)
            sync_dir(source.parent)


def recover_files(db, staged, marker, check_installed):
    digest = checksum(staged)
    parent = db.root / "recuperacion"
    if marker and marker.startswith("{"):
        try:
            state = json.loads(marker)
        except (ValueError, RecursionError) as exc:
            raise Invalid("Marca de rescate ilegible. Conserve los originales y solicite revisión técnica.") from exc
        require(isinstance(state, dict) and state.get("sha256") == digest and
                isinstance(state.get("folder"), str) and re.fullmatch("[0-9a-f]{32}", state["folder"]),
                "Para continuar, seleccione la misma copia de rescate verificada.")
        archive = parent / state["folder"]
        require(archive.is_dir() and archive.resolve() == archive, "Falta la carpeta de rescate. Mantenga bloqueadas las escrituras.")
    else:
        archive = parent / uuid.uuid4().hex
        archive.mkdir(parents=True)
        sync_dir(parent)
        sync_dir(db.root)
        write_marker(db.restore_marker, json.dumps({"folder": archive.name, "sha256": digest}))

    originals = [db.path, *db.sidecars()]
    ready = archive / "originales-preservados"
    if not ready.exists():
        preserve(originals, archive)
        write_marker(ready, "Archivos originales preservados bajo bloqueo exclusivo.\n")
    elif any(os.path.lexists(path) for path in originals):
        # Un corte posterior a la instalación puede haber dejado un destino parcial.
        attempt = archive / ("intento-" + uuid.uuid4().hex)
        attempt.mkdir()
        sync_dir(archive)
        preserve(originals, attempt)

    os.replace(staged, db.path)
    sync_dir(db.path.parent)
    require(checksum(db.path) == digest, "El destino instalado no coincide con la copia de rescate.")
    check_installed(db.path)
    db.restore_marker.unlink()
    sync_dir(db.path.parent)
    return archive
