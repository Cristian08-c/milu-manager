"""Pruebas en Firefox headless. Solo la copia temporal incluye el recorrido."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import struct
import subprocess
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/evidencia/fase-1.1"
VIEWS = ["inicio", "inicio-vacio", "pedidos", "ficha", "nuevo-mixto", "receta",
         "excepciones", "finanzas", "exportar", "ajustes", "asistente", "asistente-2", "asistente-3", "asistente-4",
         "catalogo", "receta-15", "receta-30", "abono", "cancelacion", "editar",
         "confirmar-edicion", "confirmar-pedido", "confirmar-entrega", "selector",
         "filtros-pedidos", "respaldos", "restaurar", "exportar-consolidado"]
PREFS = """user_pref("browser.dom.window.dump.enabled", true);
user_pref("datareporting.policy.dataSubmissionEnabled", false);
user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);
user_pref("ui.prefersReducedMotion", 1);
user_pref("browser.shell.checkDefaultBrowser", false);
"""


def capture(case):
    view, width, height, dark, zoom = case
    theme = "oscuro" if dark else "claro"
    key = f"{view}-{width}x{height}-{theme}" + (f"-zoom{zoom}" if zoom != 1 else "")
    with tempfile.TemporaryDirectory(prefix="milu-ui-") as tmp:
        folder = Path(tmp)
        profile = folder / "perfil"
        profile.mkdir()
        (profile / "user.js").write_text(PREFS)
        html = (ROOT / "prototipo/Milu-Manager.html").read_text()
        code = (ROOT / "tests/ui/recorridos.js").read_text() + f"\nexercise({json.dumps(view)}, {json.dumps(dark)}, {zoom});"
        digest = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
        html = html.replace("script-src ", f"script-src 'sha256-{digest}' ", 1).replace("</body>", f"<script>{code}</script></body>")
        page = folder / "prueba.html"
        page.write_text(html)
        png = folder / "captura.png"
        log = folder / "firefox.log"
        with log.open("wb") as stream:
            proc = subprocess.Popen(["firefox", "--headless", "--no-remote", "--profile", str(profile),
                                     "--window-size", f"{width},{height}", "--screenshot", str(png), page.as_uri()],
                                    stdout=stream, stderr=stream, start_new_session=True,
                                    env={**os.environ, "GSETTINGS_BACKEND":"memory", "MOZ_CRASHREPORTER_DISABLE":"1"})
            try:
                for _ in range(200):
                    if proc.poll() is not None or (png.exists() and "Screenshot saved" in log.read_text(errors="replace")):
                        break
                    time.sleep(.1)
            finally:
                if proc.poll() is None:
                    os.killpg(proc.pid, signal.SIGTERM)
                    proc.wait(timeout=5)
        logs = log.read_text(errors="replace")
        match = re.search(r"MILU_RESULT (\{[^\n]+\})", logs)
        result = json.loads(match[1]) if match else {"ok":False,"error":"Sin resultado del recorrido","log":logs[-650:]}
        if png.exists():
            image = png.read_bytes()
            if len(image)<24 or struct.unpack(">II",image[16:24])!=(width,height):
                result.update(ok=False,error="Resolución inesperada")
            if result["ok"] and view!="regresion":
                (OUT / (key+".png")).write_bytes(image)
        else:
            result.update(ok=False,error="Firefox no produjo la captura")
        print(key, "OK" if result["ok"] else result, flush=True)
        return {"caso":key, **result}


def package(results):
    destination = OUT.parent / "Milu-Manager_Fase-1.1_Capturas.zip"
    with tempfile.TemporaryDirectory(dir=OUT.parent) as temp:
        path = Path(temp) / destination.name
        with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for case in results:
                if case["view"] == "regresion":
                    continue
                view, size, theme = case["caso"].rsplit("-", 2)
                archive.write(OUT / (case["caso"] + ".png"), f"{size}/{theme}/{view}.png")
            archive.write(OUT / "resultados.json", "resultados.json")
        with zipfile.ZipFile(path) as archive:
            if archive.testzip() is not None or len(archive.namelist()) != len(VIEWS) * 4 + 1:
                raise ValueError("Paquete de capturas incompleto o dañado")
        path.replace(destination)
    print(destination.name, flush=True)


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--vista",choices=VIEWS+["regresion"])
    args=parser.parse_args()
    cases=[(v,w,h,d,1) for v in ([args.vista] if args.vista else VIEWS)
           for w,h in [(1366,768),(1920,1080)] for d in [False,True]]
    if not args.vista:
        cases.extend(("regresion",1366,768,d,z) for d in [False,True] for z in [1,1.25,1.5])
    OUT.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(capture,cases))
    if not args.vista:
        (OUT / "resultados.json").write_text(json.dumps(results,indent=2,ensure_ascii=False)+"\n")
    failed = any(not r["ok"] for r in results)
    if not args.vista and not failed:
        package(results)
    raise SystemExit(int(failed))
