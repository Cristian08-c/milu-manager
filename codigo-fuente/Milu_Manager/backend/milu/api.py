"""Transporte local v1. Los secretos se entregan al adaptador de escritorio en memoria."""
from hmac import compare_digest
from threading import Lock
import json
import secrets
import sqlite3
from flask import Flask, jsonify, request
from sqlalchemy.exc import IntegrityError, OperationalError
from werkzeug.exceptions import HTTPException
from . import intents, catalog, orders, reports, configuration
from .domain import Conflict, Invalid, fields, require

def application(db,port,bootstrap,desktop_files=None):
    app=Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"]=1024*1024
    host=f"127.0.0.1:{port}"
    sid,csrf=secrets.token_hex(32),secrets.token_hex(32)
    bootstrap_lock = Lock()
    bootstrap_used = False
    def matches(value,expected):
        return compare_digest((value or "").encode(),expected.encode())
    @app.before_request
    def authenticate():
        nonlocal bootstrap_used
        if request.host!=host or request.remote_addr!="127.0.0.1":
            return {"error":"acceso_denegado"},403
        origin=request.headers.get("Origin")
        if (request.method!="GET" or origin is not None) and origin!="http://"+host:
            return {"error":"origen_invalido"},403
        if request.endpoint=="session":
            if matches(request.cookies.get("milu_session"), sid):
                return None
            with bootstrap_lock:
                if not bootstrap_used and matches(request.headers.get("X-Milu-Bootstrap"), bootstrap):
                    bootstrap_used = True
                    return None
        elif matches(request.cookies.get("milu_session"),sid) and (request.method=="GET" or matches(request.headers.get("X-CSRF-Token"),csrf)):
            return None
        return {"error":"acceso_denegado"},403

    @app.after_request
    def headers(res):
        res.headers.update({"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"})
        return res

    @app.post("/api/v1/session")
    def session():
        res=jsonify(csrf=csrf)
        res.set_cookie("milu_session",sid,httponly=True,samesite="Strict",path="/api/v1")
        return res

    @app.errorhandler(Exception)
    def error(exc):
        if isinstance(exc,Conflict): return {"error":"conflicto","message":str(exc)},409
        if isinstance(exc,Invalid): return {"error":"validacion","message":str(exc)},422
        if isinstance(exc,IntegrityError): return {"error":"restriccion_de_datos"},409
        if isinstance(exc,HTTPException): return {"error":"solicitud_invalida"},exc.code
        code=secrets.token_hex(6)
        app.logger.error("Error backend %s %s",code,type(exc).__name__)
        return {"error":"resultado_por_verificar","requestId":code,"message":"Consulta el pedido y reintenta con la misma clave. Verifica cualquier devolución ya realizada."},503 if isinstance(exc,OperationalError) else 500

    def body():
        data=request.get_json()
        require(isinstance(data,dict),"Se esperaba un objeto JSON.")
        try:
            json.dumps(data,allow_nan=False)
        except (ValueError,RecursionError) as exc:
            raise Invalid("Documento JSON inválido.") from exc
        return data

    @app.get("/api/v1/intent")
    def pending_intent():
        return {"pending": db.read(intents.current)}

    @app.post("/api/v1/intent")
    def reserve_intent():
        return intents.change(db, body())

    @app.post("/api/v1/intent/ack")
    def acknowledge_intent():
        return intents.change(db, body(), release=True)

    @app.post("/api/v1/quote")
    def quote():
        data=body()
        return db.read(lambda r:orders.plan(r,data))

    @app.post("/api/v1/commands/<action>")
    def command(action):
        data=body()
        key=request.headers.get("Idempotency-Key")
        def run(r,ts):
            if action == "workspace_settings":
                fields(data, ["preferences", "methods", "markup"])
                require(isinstance(data["preferences"], dict), "Preferencias inválidas.")
                methods = data["methods"]
                require(isinstance(methods, list) and all(isinstance(m, str) for m in methods),
                        "Métodos de pago inválidos.")
                names = [catalog.text(m) for m in methods]
                require(len({m.casefold() for m in names}) == len(names), "Método duplicado.")
                existing = {m["normalized"]: m for m in r.rows("SELECT * FROM payment_methods")}
                for name in names:
                    old = existing.pop(name.casefold(), None)
                    payload = {"name": name}
                    if old:
                        payload["id"] = old["id"]
                    catalog.catalog(r, ts, "payment_methods", payload)
                for old in existing.values():
                    if old["active"]:
                        catalog.catalog(r, ts, "payment_methods", dict(id=old["id"], name=old["name"], active=False))
                catalog.catalog(r, ts, "markup", {"value": data["markup"]})
                return configuration.configure(r, data["preferences"])
            if action=="settings":
                return configuration.configure(r,data)
            if action in catalog.NAMED|{"variants","recipes","overrides","markup"}:
                return catalog.catalog(r,ts,action,data)
            if action in ("draft","discard"):
                return orders.draft(r,ts,data,action=="discard")
            if action in intents.ACTIONS:
                intents.guard(r, action, data, key)
            return orders.apply(r,ts,key,action,data)
        try:
            return db.write(action,data,key,run)
        except (Invalid, Conflict, IntegrityError):
            if action in intents.ACTIONS:
                intents.clear_rejected(db, action, data, key)
            raise

    @app.get("/api/v1/settings")
    def settings():
        return db.read(configuration.preferences)

    @app.get("/api/v1/catalog")
    def catalogs():
        return db.read(lambda r:{t:r.rows(f"SELECT * FROM {t} " + ("WHERE key != '_desktop_financial_intent' " if t=="settings" else "") + "ORDER BY rowid") for t in
                                 sorted(catalog.NAMED|{"variants","recipes","ingredients","overrides","settings"})})

    @app.get("/api/v1/catalog/workspace")
    def catalog_workspace():
        def read(repo):
            tables = sorted(catalog.NAMED | {"variants", "recipes", "ingredients", "overrides", "settings"})
            result = {table: repo.rows(f"SELECT * FROM {table} " + ("WHERE key != '_desktop_financial_intent' " if table=="settings" else "") + "ORDER BY rowid") for table in tables}
            rate = catalog.rate(repo)
            for recipe in result["recipes"]:
                recipe["suggested"] = catalog.unit_price(recipe["base"], 0, None, rate)
            return result
        return db.read(read)

    @app.get("/api/v1/drafts/<key>")
    def drafts(key):
        def read(r):
            rows=r.rows("SELECT * FROM drafts WHERE key=?",[key])
            if not rows:return {"draft":None}
            row=rows[0]
            row["payload"]=json.loads(row["payload"])
            return {"draft":row}
        return db.read(read)

    @app.get("/api/v1/orders/<int:oid>")
    def detail(oid):
        return db.read(lambda r:dict(orders.detail(r,oid),history=r.rows("SELECT * FROM history WHERE ord=? ORDER BY id",[oid])))

    @app.get("/api/v1/orders/search")
    @app.get("/api/v1/orders")
    def listing():
        search = request.path.endswith("/search")
        fields(dict(request.args),[],["page","size","q"] + (["state","scheduled_from","scheduled_to","sort"] if search else ["upcoming"]))
        p,n=request.args.get("page","1"),request.args.get("size","25")
        require(all(v.isascii() and v.isdigit() and len(v)<=10 for v in (p,n)), "Paginación inválida.")
        upcoming=request.args.get("upcoming","0")
        require(upcoming in ("0","1"),"Filtro inválido.")
        return jsonify(db.read(lambda r:reports.listing(r,int(p),int(n),request.args.get("q",""),upcoming=="1",dict(request.args) if search else None)))

    if desktop_files:
        @app.get("/api/v1/files/status")
        def file_status():
            return desktop_files.status()

        @app.post("/api/v1/files/<action>")
        def file_action(action):
            try:
                return desktop_files.perform(action,body())
            except (OSError,sqlite3.Error) as exc:
                raise Invalid("No se completó la operación de archivo ("+type(exc).__name__+
                              "). Verifica el destino, su espacio y los permisos.") from exc
    @app.get("/api/v1/dashboard")
    def dashboard():
        args=fields(dict(request.args),["start","end"])
        return db.read(lambda r:reports.dashboard(r,args["start"],args["end"]))

    @app.get("/api/v1/finance/<kind>")
    def financial_details(kind):
        args=fields(dict(request.args),["start","end"],["page","q"])
        page=args.get("page","1")
        require(page.isascii() and page.isdigit() and len(page)<=10,"Página inválida.")
        return db.read(lambda r:reports.details(r,kind,args["start"],args["end"],int(page),args.get("q","")))

    @app.get("/api/v1/finance")
    def finance():
        args=fields(dict(request.args),["start","end"])
        return db.read(lambda r:reports.finance(r,args["start"],args["end"]))
    return app
