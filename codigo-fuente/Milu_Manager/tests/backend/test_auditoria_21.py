"""Regresiones de la auditoría 2.1. Todas las bases y rutas pertenecen a tmp_path."""
from contextlib import closing
import errno
import json
import os
import signal
import socket
import sqlite3
import subprocess
import sys
import time

import pytest

from backend.milu import backups, recovery, store
from backend.milu.domain import Invalid
from backend.milu.instance import exclusive, InstanceBusy
from backend.milu.store import Database, restore
from .test_motor import Kitchen


@pytest.fixture
def k(tmp_path):
    return Kitchen(tmp_path / "negocio")


def copies(k, group="diarias"):
    return sorted((k.db.root / "backups" / group).glob("*.sqlite"))


def inspect(path):
    backups.validate(path)
    with closing(sqlite3.connect(path.as_uri() + "?immutable=1", uri=True)) as conn:
        store.verify(conn)
        return conn.execute("SELECT count(*) FROM orders").fetchone()[0]


def cli(k, *args):
    return subprocess.run([sys.executable, "-m", "backend.milu", *args, "--root", str(k.db.root)],
                          capture_output=True, text=True, timeout=12)


def test_cierre_actualiza_solo_con_cambios(k):
    k.order()
    assert set(backups.automatic(k.db).values()) == {"creada"}
    for count in (2, 3):
        originals = copies(k) + copies(k, "semanales")
        k.order()
        assert set(backups.automatic(k.db).values()) == {"creada"}
        assert all(not p.exists() for p in originals)
        for group in ("diarias", "semanales"):
            paths = copies(k, group)
            assert len(paths) == 1 and inspect(paths[0]) == count
    latest = copies(k) + copies(k, "semanales")
    assert set(backups.automatic(k.db).values()) == {"vigente"}
    assert latest == copies(k) + copies(k, "semanales")


@pytest.mark.parametrize("damage", ["truncada", "sin_manifiesto", "json", "tipo", "fecha", "token", "sin_base"])
def test_danada_y_formato_anterior(k, damage, caplog):
    folder = k.db.root / "backups" / "diarias"
    old = k.db.backup(folder / "2026-10-31.sqlite", automatic=True)
    meta = backups.manifest(old)
    if damage == "truncada":
        old.write_bytes(b"danada")
    elif damage == "sin_manifiesto":
        meta.unlink()
    elif damage == "sin_base":
        old.unlink()
    elif damage == "json":
        meta.write_text("{")
    elif damage == "tipo":
        meta.write_text("[]")
    else:
        data = json.loads(meta.read_bytes())
        data["created" if damage == "fecha" else "last_operation"] = "incorrecto"
        meta.write_text(json.dumps(data))
    assert backups.automatic(k.db)["diarias"] == "creada"
    assert "dañada o incompleta" in caplog.text and "Nueva copia verificada" in caplog.text
    assert len(copies(k)) == 1 and inspect(copies(k)[0]) == 0
    assert k.order() == 1


def test_legacy_vigente_y_cambio_de_periodo(k):
    old = k.db.backup(k.db.root / "backups/diarias/2026-10-31.sqlite", automatic=True)
    assert backups.automatic(k.db)["diarias"] == "vigente"
    assert copies(k) == [old]
    k.time = "2026-11-03T04:00:00+00:00"
    assert set(backups.automatic(k.db).values()) == {"vigente"}
    k.order()
    assert set(backups.automatic(k.db).values()) == {"creada"}
    assert len(copies(k)) == len(copies(k, "semanales")) == 2
    assert copies(k)[1].name.startswith("2026-11-02_")
    assert inspect(old) == 0 and inspect(copies(k)[1]) == 1


@pytest.mark.parametrize("extension", [".sqlite", ".json"])
def test_fallo_escritura_conserva_generacion(k, monkeypatch, caplog, extension):
    k.order()
    backups.automatic(k.db)
    prior = copies(k)[0]
    k.order()
    create = backups.new_file

    def unavailable(dst):
        if dst.parent.name == "diarias" and dst.suffix == extension:
            raise OSError(errno.ENOSPC, "prueba")
        return create(dst)

    monkeypatch.setattr(backups, "new_file", unavailable)
    for _ in range(2):
        assert backups.automatic(k.db)["diarias"] == "fallida"
    assert copies(k) == [prior] and inspect(prior) == 1
    assert "No se completó el respaldo" in caplog.text
    assert inspect(copies(k, "semanales")[0]) == 2
    monkeypatch.undo()
    assert backups.automatic(k.db)["diarias"] == "creada"
    assert len(copies(k)) == 1 and inspect(copies(k)[0]) == 2


@pytest.mark.parametrize("stage", ["antes", "parcial", "publicada"])
def test_interrupcion_real_publicacion(k, stage):
    k.order()
    backups.automatic(k.db)
    previous = copies(k)[0]
    k.order()
    script = """
import os, sys
from backend.milu import backups
from backend.milu.store import Database
db = Database(sys.argv[1], lambda: "2026-10-31T23:00:00+00:00")
create = backups.new_file
def interrupt(dst):
    if dst.suffix == ".json" and sys.argv[2] != "publicada":
        if sys.argv[2] == "parcial":
            with create(dst) as stream:
                stream.write(b"{")
                stream.flush()
                os.fsync(stream.fileno())
        os._exit(31)
    return create(dst)
backups.new_file = interrupt
if sys.argv[2] == "publicada":
    finish = backups.finish_generation
    def stop_after_publish(*args):
        finish(*args)
        os._exit(31)
    backups.finish_generation = stop_after_publish
backups.automatic(db)
"""
    result = subprocess.run([sys.executable, "-c", script, str(k.db.root), stage], timeout=10)
    assert result.returncode == 31 and inspect(previous) == 1
    assert len(copies(k)) == 2
    expected = "vigente" if stage == "publicada" else "creada"
    assert backups.automatic(k.db)["diarias"] == expected
    assert len(copies(k)) == 1 and inspect(copies(k)[0]) == 2


def test_recuperacion_fallida_mantiene_ultima_valida(k, monkeypatch):
    backups.automatic(k.db)
    good = copies(k)[0]
    broken = good.with_name("2026-10-30.sqlite")
    broken.write_bytes(b"incompleta")
    monkeypatch.setattr(k.db, "backup", lambda *args, **kwargs: (_ for _ in ()).throw(PermissionError()))
    assert backups.automatic(k.db)["diarias"] == "fallida"
    assert inspect(good) == 0 and broken.exists()


def test_destino_exclusivo_y_rutas_reservadas(k, tmp_path):
    active = k.db.path
    for name in (active, k.db.restore_marker, k.db.root/"logs/copia.sqlite",
                 k.db.root/"instance.lock", k.db.root/"backups/diarias/manual.sqlite", *k.db.sidecars()):
        with pytest.raises(Invalid):
            k.db.backup(name)
    alias = tmp_path / "enlace.sqlite"
    os.link(active, alias)
    with pytest.raises(Invalid):
        k.db.backup(alias)
    dest = tmp_path/"externa.sqlite"
    meta = backups.manifest(dest)
    meta.write_bytes(b"anterior")
    with pytest.raises(FileExistsError):
        k.db.backup(dest)
    assert meta.read_bytes() == b"anterior" and not dest.exists()
    meta.unlink()
    assert cli(k, "backup", "--copy", str(dest)).returncode == 0
    with pytest.raises(FileExistsError):
        k.db.backup(dest)
    assert inspect(dest) == 0


def damage_main(k, *, missing=False):
    db = k.db
    if missing:
        db.path.unlink()
    else:
        db.path.write_bytes(b"original danado de prueba")
    for path in db.sidecars():
        path.write_bytes(("original " + path.suffix + path.name).encode())
    return {p.name: p.read_bytes() for p in (db.path, *db.sidecars()) if p.exists()}


@pytest.mark.parametrize("missing", [False, True])
def test_rescate_cli_preserva_originales_y_auxiliares(k, missing):
    k.order("1")
    source = k.db.backup()
    originals = damage_main(k, missing=missing)
    result = cli(k, "restore", "--recover-damaged", "--copy", str(source))
    assert result.returncode == 0, result.stderr
    archive, = (k.db.root/"recuperacion").iterdir()
    assert {name: (archive/name).read_bytes() for name in originals} == originals
    assert k.get(1)["paid"] == 100 and not k.db.restore_marker.exists()
    assert cli(k, "init").returncode == 0


def test_principal_ausente_sin_auxiliares(k):
    k.order()
    source = k.db.backup()
    k.db.path.unlink()
    with pytest.raises(Invalid, match="ausente"):
        restore(k.db, source)
    assert not k.db.path.exists()
    archive = restore(k.db, source, recover_damaged=True)
    assert archive.exists() and k.get(1)["id"] == 1


@pytest.mark.parametrize("fault", ["ausente", "manifiesto", "checksum", "esquema"])
def test_fuente_invalida_intacta_antes_de_rescate(k, fault):
    source = k.db.backup()
    if fault == "ausente":
        source.unlink()
    elif fault == "manifiesto":
        backups.manifest(source).unlink()
    elif fault == "checksum":
        data = json.loads(backups.manifest(source).read_bytes())
        data["sha256"] = "0" * 64
        backups.manifest(source).write_text(json.dumps(data))
    else:
        with closing(sqlite3.connect(source)) as conn:
            conn.execute("DROP INDEX delivered_orders")
            conn.commit()
        backups.publish(source, k.time, None)
    originals = damage_main(k)
    with pytest.raises((Invalid, FileNotFoundError)):
        restore(k.db, source, recover_damaged=True)
    assert not (k.db.root/"recuperacion").exists()
    assert {name: (k.db.path.parent/name).read_bytes() for name in originals} == originals


@pytest.mark.parametrize("where", ["tras_primer_original", "antes_de_instalar", "al_verificar"])
def test_rescate_fallido_se_reanuda(k, monkeypatch, where):
    k.order("2")
    source = k.db.backup()
    k.order()
    other = k.db.backup()
    originals = damage_main(k)
    rename, replace = os.rename, os.replace

    def failing_rename(src, dst):
        if src == k.db.sidecars()[0]:
            raise PermissionError("auxiliar ocupado")
        rename(src, dst)

    def failing_replace(src, dst):
        if dst == k.db.path:
            raise OSError(errno.ENOSPC, "prueba")
        replace(src, dst)

    def fail_check(path):
        raise Invalid("verificación de prueba")

    if where == "tras_primer_original":
        monkeypatch.setattr(recovery.os, "rename", failing_rename)
    elif where == "antes_de_instalar":
        monkeypatch.setattr(recovery.os, "replace", failing_replace)
    else:
        monkeypatch.setattr(store, "verify_installed", fail_check)
    with pytest.raises((OSError, Invalid)):
        restore(k.db, source, recover_damaged=True)
    with pytest.raises(Invalid, match="interrumpida"):
        Database(k.db.root).initialize()
    with pytest.raises(Invalid, match="interrumpida"):
        k.cmd("markup", {"value": "50"})
    monkeypatch.undo()
    with pytest.raises(Invalid, match="misma copia"):
        restore(k.db, other, recover_damaged=True)
    archive = restore(k.db, source, recover_damaged=True)
    assert all((archive/name).read_bytes() == data for name, data in originals.items())
    assert not k.db.restore_marker.exists() and k.get(1)["paid"] == 200


def test_cli_rescate_rechaza_segunda_instancia(k):
    source = k.db.backup()
    with exclusive(k.db.root):
        with pytest.raises(InstanceBusy):
            restore(k.db, source, recover_damaged=True)
        result = cli(k, "restore", "--recover-damaged", "--copy", str(source))
        assert result.returncode != 0 and "Otra instancia" in result.stderr
    assert not (k.db.root/"recuperacion").exists()


def test_fallo_copia_previa_no_reemplaza_base_sana(k, monkeypatch):
    source = k.db.backup()
    k.order()
    def no_space():
        raise OSError(errno.ENOSPC, "prueba")
    monkeypatch.setattr(k.db, "backup", no_space)
    with pytest.raises(OSError):
        restore(k.db, source)
    assert k.get(1)["id"] == 1 and not k.db.restore_marker.exists()
    assert not (k.db.root / "recuperacion").exists()


def test_arranque_y_cierre_real_con_respaldo_danado(k, tmp_path):
    import re
    from urllib.error import HTTPError
    from urllib.request import urlopen

    if not sys.platform.startswith("linux"):
        pytest.skip("Prueba del ciclo SIGINT de Linux")
    pytest.importorskip("waitress")
    try:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
    except PermissionError:
        pytest.skip("Socket loopback restringido por el entorno")
    k.order()
    backups.automatic(k.db)
    backups.manifest(copies(k)[0]).write_text("{")
    script = ("import logging; logging.getLogger('waitress').setLevel(logging.INFO); "
              "from backend.milu.__main__ import main; main()")
    output = tmp_path / "salida"
    with output.open("w") as stream, subprocess.Popen(
        [sys.executable, "-c", script, "serve", "--root", str(k.db.root)],
        stdout=stream, stderr=subprocess.STDOUT,
    ) as proc:
        try:
            end = time.monotonic() + 8
            while time.monotonic() < end:
                port = re.search(r"http://127\.0\.0\.1:\d+", output.read_text())
                if port or proc.poll() is not None:
                    break
                time.sleep(.025)
            assert port, output.read_text()
            with pytest.raises(HTTPError) as denied:
                urlopen(port[0] + "/api/v1/settings", timeout=3)
            assert denied.value.code == 403
            denied.value.close()
            proc.send_signal(signal.SIGINT)
            assert proc.wait(timeout=5) == 0
        finally:
            if proc.poll() is None:
                proc.kill()
    log = (k.db.root/"logs"/"backend.log").read_text()
    assert "dañada o incompleta" in log and "Nueva copia verificada" in log
    assert inspect(copies(k)[-1]) == 1


def test_rescate_interrumpido_en_otro_proceso(k):
    source = k.db.backup()
    originals = damage_main(k)
    script = """
import os, sys
from pathlib import Path
from backend.milu import recovery
from backend.milu.store import Database, restore
db = Database(sys.argv[1])
rename = os.rename
def cut(src, dst):
    rename(src, dst)
    if src == db.path:
        os._exit(23)
recovery.os.rename = cut
restore(db, Path(sys.argv[2]), recover_damaged=True)
"""
    process = subprocess.run([sys.executable, "-c", script, str(k.db.root), str(source)], timeout=10)
    assert process.returncode == 23
    assert cli(k, "init").returncode != 0
    result = cli(k, "restore", "--recover-damaged", "--copy", str(source))
    assert result.returncode == 0, result.stderr
    archive, = (k.db.root/"recuperacion").iterdir()
    assert all((archive/name).read_bytes() == data for name, data in originals.items())
    assert k.order() == 1
