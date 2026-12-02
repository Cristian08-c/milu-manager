"""Recorrido del escritorio sobre loopback y archivos temporales elegidos por la prueba."""
import os
from pathlib import Path
import runpy
import socket
import subprocess
from tempfile import TemporaryDirectory

from tests.backend.test_bloque_3c import scenario
from backend.milu.configuration import configure

service=runpy.run_path("desktop/Milu_Manager.pyw")["service"]
with TemporaryDirectory() as temp:
    root=Path(temp)
    k=scenario(root/"datos")
    k.db.write("settings",{},"asistente",lambda r,t:configure(r,{"setup_completed":"true"}))
    paths={"export":root/"informe.xlsx","manual":root/"manual.sqlite","source":root/"manual.sqlite","folder":root}
    with service(k.db.root,lambda p: paths[p]) as (origin,secret):
        profile=root/"perfil"
        profile.mkdir()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0))
            remote=sock.getsockname()[1]
        proc=subprocess.Popen(["firefox","--headless","--no-remote","--profile",str(profile),
                               "--remote-debugging-port",str(remote),"about:blank"],
                              stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            subprocess.run(["node","tests/ui/informes_3c.mjs",str(remote),origin],
                           env={**os.environ,"MILU_TEST_SESSION":secret},check=True,timeout=60)
        finally:
            proc.terminate();proc.wait(timeout=10)
    from openpyxl import load_workbook
    book=load_workbook(paths["export"])
    assert book["Ventas y utilidad"]["D5"].value==54000
    book.close()
    assert paths["manual"].is_file() and paths["manual"].with_suffix(".json").is_file()
    print("Libro real abierto con lector independiente. Copia manual y manifiesto presentes.")
