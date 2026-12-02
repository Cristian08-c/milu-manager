"""Aplicación local con sesión privada por ejecución."""
import json
import secrets
import socket
import sys
import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path
from contextlib import contextmanager
from threading import Event, Thread

ROOT = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(ROOT / "backend"))
from milu.api import application
from milu.desktop_files import DesktopFiles, Maintenance
from milu.store import Database, data_root
from milu.instance import exclusive


@contextmanager
def service(root, choose=lambda purpose: None, *, backup_interval=900):
    from waitress import wasyncore
    from waitress import create_server

    page = (ROOT / "desktop" / "Milu-Manager.html").read_bytes()
    with exclusive(root), socket.socket() as sock:
        db = Database(root)
        db.initialize()
        sock.bind(("127.0.0.1", 0))
        sock.listen()
        port = sock.getsockname()[1]
        origin = f"http://127.0.0.1:{port}"
        secret = secrets.token_hex(32)
        files = DesktopFiles(db, choose)
        gate = Maintenance()
        logs = Path(root) / "logs"
        logs.mkdir(parents=True, exist_ok=True)
        handler = RotatingFileHandler(logs / "backend.log", maxBytes=1_000_000, backupCount=3, encoding="utf-8")
        def new_api():
            app = application(db, port, secret, files)
            if handler not in app.logger.handlers:
                app.logger.addHandler(handler)
            return app
        api = new_api()
        files.automatic(api.logger)

        def dispatch(env, respond):
            if (env["REQUEST_METHOD"] == "GET" and env["PATH_INFO"] == "/" and
                    env.get("HTTP_HOST") == origin[7:] and env["REMOTE_ADDR"] == "127.0.0.1"):
                respond("200 OK", [("Content-Type", "text/html; charset=utf-8"),
                                   ("Cache-Control", "no-store"), ("X-Frame-Options", "DENY")])
                return [page]
            nonlocal api
            with gate.enter(exclusive=env["PATH_INFO"]=="/api/v1/files/source"):
                epoch=files.generation
                response=api(env, respond)
                if files.generation != epoch:
                    api=new_api()
                return response

        channels = {}
        stop = Event()
        server = create_server(dispatch, sockets=[sock], map=channels, expose_tracebacks=False)

        def run():
            while not stop.is_set():
                wasyncore.loop(timeout=0.15, count=1, map=channels)

        def periodic():
            while not stop.wait(backup_interval):
                with gate.enter():
                    files.automatic(api.logger)

        worker=Thread(target=periodic)
        worker.start()
        thread = Thread(target=run)
        thread.start()
        try:
            yield origin, secret
        finally:
            stop.set()
            thread.join()
            worker.join()
            server.task_dispatcher.shutdown(cancel_pending=False)
            wasyncore.close_all(channels)
            files.automatic(api.logger)
            db.engine.dispose()
            api.logger.removeHandler(handler)
            handler.close()


def main():
    import webview
    def choose(purpose):
        if purpose=="folder":
            selected=window.create_file_dialog(webview.FileDialog.FOLDER)
        elif purpose=="source":
            selected=window.create_file_dialog(webview.FileDialog.OPEN,file_types=("Copia SQLite (*.sqlite)",))
        else:
            excel=purpose=="export"
            selected=window.create_file_dialog(webview.FileDialog.SAVE,save_filename="Milu.xlsx" if excel else "Milu.sqlite",
                        file_types=(("Libro Excel (*.xlsx)" if excel else "Copia SQLite (*.sqlite)"),))
        return selected if isinstance(selected,str) else selected[0] if selected else None

    with service(data_root(),choose) as (origin, secret):
        window = webview.create_window("Milú Manager", origin + "/", width=1366, height=768)
        def loaded():
            window.run_js("if(location.href===" + json.dumps(origin + "/") +
                               "){window.iniciarMilu(" + json.dumps(secret) + ")}")
        window.events.loaded += loaded
        webview.start(gui="edgechromium" if sys.platform == "win32" else None, private_mode=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # La aplicación congelada no tiene consola: dejar diagnóstico en la ruta de usuario.
        try:
            path = data_root() / "logs"
            path.mkdir(parents=True, exist_ok=True)
            with (path / "inicio.log").open("a", encoding="utf-8") as log:
                log.write(f"Error de inicio/cierre: {type(exc).__name__}\n")
        except OSError:
            pass
        if sys.platform == "win32":
            import ctypes
            from milu.instance import InstanceBusy
            message = ("Otra instancia de Milú Manager está abierta." if isinstance(exc, InstanceBusy)
                       else "No se pudo iniciar o cerrar Milú Manager correctamente. Revisa los datos y los registros técnicos en la carpeta de usuario.")
            ctypes.windll.user32.MessageBoxW(None, message, "Milú Manager", 0x10)
        else:
            raise
        sys.exit(1)
