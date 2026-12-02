import argparse
from logging.handlers import RotatingFileHandler
from pathlib import Path
import sqlite3
import secrets
import socket
from .domain import Invalid
from .store import Database, data_root, restore
from .backups import automatic

from .instance import InstanceBusy, exclusive

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("command",choices=["init","serve","backup","restore"])
    parser.add_argument("--root",type=Path,default=data_root())
    parser.add_argument("--copy",type=Path)
    parser.add_argument("--recover-damaged", action="store_true",
                        help="Preservar los archivos originales y recuperar una base dañada o ausente.")
    args=parser.parse_args()
    if args.command=="restore":
        if args.copy is None:
            parser.error("Indica --copy.")
        prior = restore(Database(args.root), args.copy, recover_damaged=args.recover_damaged)
        print("Restauración verificada. Original conservado en", prior)
        return
    if args.recover_damaged or (args.copy and args.command != "backup"):
        parser.error("Uso de opciones de mantenimiento inválido.")
    with exclusive(args.root):
        db=Database(args.root)
        db.initialize()
        if args.command=="backup":
            print(db.backup(args.copy))
        if args.command=="serve":
            from waitress import serve
            from .api import application
            with socket.socket() as sock:
                sock.bind(("127.0.0.1",0))
                sock.listen()
                app=application(db,sock.getsockname()[1],secrets.token_hex(32))
                logs=args.root/"logs"
                logs.mkdir(exist_ok=True)
                app.logger.addHandler(RotatingFileHandler(logs/"backend.log",maxBytes=1000000,backupCount=3))
                automatic(db, app.logger)
                try:
                    serve(app,sockets=[sock],threads=4,clear_untrusted_proxy_headers=True,expose_tracebacks=False)
                finally:
                    automatic(db, app.logger)

if __name__=="__main__":
    try:
        main()
    except (OSError, sqlite3.Error, Invalid) as exc:
        raise SystemExit(str(exc)) from None
