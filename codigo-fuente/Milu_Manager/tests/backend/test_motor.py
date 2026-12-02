from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4
import sqlite3
import pytest
from sqlalchemy.exc import IntegrityError
from backend.milu import catalog, orders, reports
from backend.milu.domain import Invalid, Conflict, cents, ingredient, unit_price
from backend.milu.store import Database,restore
from backend.milu.api import application

class Kitchen:
    def __init__(self,root):
        self.time="2026-10-31T23:00:00.000000+00:00"
        self.db=Database(root,lambda:self.time)
        self.db.initialize()
        for table,name in [("products","Ponqué"),("flavors","Vainilla"),("payment_methods","Efectivo"),("toppings","Arequipe")]:
            d={"name":name}
            if table=="products":d["unit"]="docena"
            if table=="toppings":d["cost"]="2000"
            self.cmd(table,d)
        self.cmd("variants",dict(product=1,flavor=1))
        self.recipe()
    def cmd(self,action,data,key=None):
        key=key or str(uuid4())
        def run(r,ts):
            if action in catalog.NAMED|{"recipes","markup","variants","overrides"}:
                return catalog.catalog(r,ts,action,data)
            if action in ("draft","discard"):
                return orders.draft(r,ts,data,action=="discard")
            return orders.apply(r,ts,key,action,data)
        return self.db.write(action,data,key,run)
    def recipe(self,manual=None):
        return self.cmd("recipes",dict(variant=1,labor="10000",indirect="5000",manual=manual,
             ingredients=[dict(name="Harina",qty="5",used="kg",bought="kg",price="5000")]))
    def payload(self,lines=None,oid=None,rev=1):
        d={"lines":lines if lines is not None else [{"variant":1,"qty":1}]}
        if oid:d.update(order=oid,revision=rev)
        quote=self.db.read(lambda r:orders.plan(r,d))
        return dict(d,quote=quote["quote"],client="Ejemplo",scheduled="2026-12-01")
    def order(self,advance=None):
        d=self.payload()
        if advance:d["advance"]=dict(amount=advance,method=1)
        return self.cmd("create",d)["id"]
    def get(self,oid):
        return self.db.read(lambda r:orders.detail(r,oid))

@pytest.fixture
def k(tmp_path):return Kitchen(tmp_path)

@pytest.mark.parametrize("qty,u,b,p,result",[("250","g","kg",500000,125000),("250","ml","L",420000,105000),("0.5","kg","g",1,500),("0.5","L","ml",1,500),("0.5","und","und",1,1)])
def test_conversion(qty,u,b,p,result):
    assert ingredient(qty,u,b,p)==result

@pytest.mark.parametrize("value",[1.2,"-1","NaN","1e2",False,"999999999999999999"])
def test_invalid_money(value):
    with pytest.raises(Invalid):cents(value)

@pytest.mark.parametrize("qty,u,b",[("0","g","kg"),("-1","g","kg"),("1","g","L"),("1","foo","g")])
def test_invalid_unit(qty,u,b):
    with pytest.raises(Invalid):ingredient(qty,u,b,10)

@pytest.mark.parametrize("extra,manual,want",[(10000,None,67500),(8000,None,64800),(10000,55000,68500),(15000,60000,80250),(0,None,54000)])
def test_markup(extra,manual,want):
    assert unit_price(40000,extra,manual,"35")==want

def test_empty_restart(tmp_path):
    db=Database(tmp_path);db.initialize();db.initialize()
    assert db.read(lambda r:r.rows("SELECT * FROM products"))==[]
    assert db.read(lambda r:r.sql("PRAGMA foreign_keys").scalar())==1
    with pytest.raises(IntegrityError):
        db.write("bad",{},"x",lambda r,t:r.insert("variants",dict(product=999,flavor=1,active=1)))

def test_history(k):
    d=k.payload([dict(variant=1,qty=2,toppings=[1]),dict(variant=1,qty=1)])
    created=k.cmd("create",d,"same")
    assert k.cmd("create",d,"same")==created
    with pytest.raises(Conflict):k.cmd("create",dict(d,client="Cambio"),"same")
    oid=created["id"]; first=k.get(oid)["lines"][0]
    k.cmd("markup",{"value":"40"})
    k.recipe("60000")
    k.cmd("toppings",dict(id=1,name="Nuevo",cost="9000"))
    k.cmd("toppings",dict(name="Cacao",cost="5000"))
    k.cmd("products",dict(id=1,name="Nuevo producto",unit="unidad"))
    edit=k.payload([dict(id=first["id"],qty=3,toppings=[1,2]),dict(variant=1,qty=2,toppings=[1])],oid)
    k.cmd("edit",edit)
    lines=k.get(oid)["lines"]
    assert lines[0]["product_name"]=="Ponqué" and lines[0]["unit"]=="docena"
    assert lines[0]["toppings"][0]["name"]=="Arequipe"
    assert [x["price"] for x in lines]==[6345000,7260000]
    assert lines[0]["qty"]==3 and lines[1]["recipe"]!=first["recipe"]
    assert k.db.read(lambda r:r.one("SELECT before_json FROM history WHERE action='edit'"))["before_json"].count("Ponqué")==2

def test_exceptions(k):
    def price():
        return k.db.read(lambda r:orders.plan(r,dict(lines=[dict(variant=1,qty=1,toppings=[1])])))["total"]
    assert price()==5670000
    k.cmd("overrides",dict(product=1,topping=1,cost="10000",available=True))
    assert price()==6750000
    k.cmd("toppings",dict(id=1,name="Arequipe",cost="3000"))
    assert price()==6750000
    k.cmd("overrides",dict(product=1,topping=1,available=False))
    with pytest.raises(Invalid):price()
    k.cmd("overrides",dict(product=1,topping=1,available=True))
    assert price()==5805000
    k.cmd("toppings",dict(id=1,name="Arequipe",cost="3000",active=False))
    with pytest.raises(Invalid):price()

def test_invalid_catalog(k):
    for value in ("0","-1","0.001","abc"):
        with pytest.raises(Invalid):k.cmd("toppings",dict(name="Otro",cost=value))
    with pytest.raises(IntegrityError):k.cmd("flavors",dict(name="VAINILLA"))
    assert k.recipe("1")["below_cost"]
    k.cmd("variants",dict(product=1,flavor=1,active=False))
    with pytest.raises(Invalid):k.payload()

def test_invalid_lines(k):
    for lines in ([],[dict(variant=1,qty=1,price=5)],[dict(variant=1,qty=1,toppings=[1,1])],[dict(variant=1,qty=0)],[dict(variant=1,qty=1.1)]):
        with pytest.raises(Invalid):k.payload(lines)
    d=k.payload()
    k.cmd("markup",dict(value="40"))
    with pytest.raises(Conflict):k.cmd("create",d)

def test_delivered(k):
    oid=k.order("20000")
    with pytest.raises(Invalid):k.cmd("pay",dict(order=oid,revision=1,amount="40000",method=1))
    k.time="2026-11-01T04:59:00.000000+00:00"
    k.cmd("deliver",dict(order=oid,revision=1))
    for action,extra in [("deliver",{}),("cancel",dict(refunded=True))]:
        with pytest.raises(Invalid):k.cmd(action,dict(order=oid,revision=2,**extra))
    with pytest.raises(Invalid):k.payload(oid=oid,rev=2)
    k.time="2026-11-01T05:00:00.000000+00:00"
    k.cmd("pay",dict(order=oid,revision=2,amount="34000",method=1))
    assert k.get(oid)["financial"]=="Pagado"
    oct_=k.db.read(lambda r:reports.finance(r,"2026-10-01","2026-11-01"))
    assert oct_["period"]==dict(sales=5400000,cost=4000000,profit=1400000,incoming=2000000,outgoing=0,net=2000000)
    nov=k.db.read(lambda r:reports.finance(r,"2026-11-01","2026-12-01"))
    assert nov["period"]["sales"]==0 and nov["period"]["net"]==3400000 and nov["global"]["receivable"]==0

@pytest.mark.parametrize("deposit",[None,"20000"])
def test_cancel(k,deposit):
    oid=k.order(deposit)
    if deposit:k.cmd("pay",dict(order=oid,revision=1,amount="34000",method=1))
    rev=k.get(oid)["revision"]
    with pytest.raises(Invalid):k.cmd("cancel",dict(order=oid,revision=rev,refunded=False))
    k.time="2026-11-02T12:00:00.000000+00:00"
    params=dict(order=oid,revision=rev,refunded=True)
    assert k.cmd("cancel",params,"cancel")==k.cmd("cancel",params,"cancel")
    o=k.get(oid)
    assert o["paid"]==o["balance"]==0 and o["financial"]=="No aplica"
    m=o["movements"]
    if deposit:assert [(v["original"],v["amount"]) for v in m[2:]]==[(v["id"],-v["amount"]) for v in m[:2]]
    else:assert not m
    period=k.db.read(lambda r:reports.finance(r,"2026-11-01","2026-12-01"))["period"]
    assert period["sales"]==period["cost"]==period["profit"]==0 and period["net"]==(-5400000 if deposit else 0)

def test_atomic_draft(k):
    saved=k.cmd("draft",dict(version=0,payload={"schema_version":1,"client":"Demo"}))
    db=Database(k.db.root);db.initialize()
    assert db.read(lambda r:r.one("SELECT version FROM drafts"))==saved
    d=dict(k.payload(),draft_version=saved["version"],advance=dict(amount="100000",method=1))
    with pytest.raises(Invalid):k.cmd("create",d,"retry")
    assert k.db.read(lambda r:r.rows("SELECT * FROM orders"))==[]
    assert k.db.read(lambda r:r.sql("SELECT count(*) FROM drafts").scalar())==1
    del d["advance"]
    k.cmd("create",d,"retry")
    assert k.db.read(lambda r:r.rows("SELECT * FROM drafts"))==[]

def test_concurrent(k):
    oid=k.order()
    def pay(token):
        try:return k.cmd("pay",dict(order=oid,revision=1,method=1,amount="40000"),token)
        except Conflict:return None
    with ThreadPoolExecutor(2) as pool:results=list(pool.map(pay,["p1","p2"]))
    assert sum(bool(r) for r in results)==1 and k.get(oid)["balance"]==1400000

def test_backup(k,tmp_path):
    k.order();copy=k.db.backup();k.order()
    corrupt=tmp_path/"corrupt";corrupt.write_bytes(b"corrupt")
    with pytest.raises(sqlite3.DatabaseError):restore(k.db,corrupt)
    previous=restore(k.db,copy)
    assert len(k.db.read(reports.listing))==1
    restore(k.db,previous)
    assert len(k.db.read(reports.listing))==2

def test_api(k):
    c=application(k.db,5511,"trusted").test_client()
    base="http://127.0.0.1:5511"
    args=dict(base_url=base)
    assert c.get("/api/v1/catalog",**args).status_code==403
    headers={"Origin":base,"X-Milu-Bootstrap":"trusted"}
    res=c.post("/api/v1/session",headers=headers,**args)
    csrf=res.json["csrf"]
    assert "HttpOnly" in res.headers["Set-Cookie"]
    assert c.get("/api/v1/orders",**args).status_code==200
    headers={"Origin":base,"Idempotency-Key":"api"}
    url="/api/v1/commands/flavors"
    assert c.post(url,json={},headers=headers,**args).status_code==403
    headers["X-CSRF-Token"]=csrf
    assert c.post(url,json={},headers=headers,**args).status_code==422
    assert c.post(url,json={"name":"Cacao"},headers=headers,**args).status_code==200
    headers["Origin"]="http://otro.invalid"
    assert c.post(url,json={},headers=headers,**args).status_code==403

def test_edit_payment_floor(k):
    oid=k.order("54000")
    old=k.get(oid)
    k.recipe("100")
    with pytest.raises(Invalid):k.payload([dict(variant=1,qty=1)],oid)
    d=k.payload([dict(id=old["lines"][0]["id"],qty=1)],oid)
    k.cmd("edit",dict(d,scheduled="2027-01-10"))
    k.cmd("state",dict(order=oid,revision=2,state="En preparación"))
    after=k.get(oid)
    assert after["registered"]==old["registered"] and after["scheduled"]=="2027-01-10"
    assert after["movements"]==old["movements"] and after["financial"]=="Pagado"
    with pytest.raises(Conflict):k.cmd("state",dict(order=oid,revision=2,state="Pendiente"))

def test_interrupted_refund(k):
    oid=k.order("10000")
    k.cmd("pay",dict(order=oid,revision=1,amount="20000",method=1))
    old=k.get(oid)
    with k.db.engine.begin() as c:
        c.exec_driver_sql("CREATE TRIGGER fault BEFORE INSERT ON movements WHEN NEW.original=2 BEGIN SELECT raise(ABORT,'test'); END")
    d=dict(order=oid,revision=2,refunded=True)
    with pytest.raises(IntegrityError):k.cmd("cancel",d,"retry")
    assert k.get(oid)==old
    with k.db.engine.begin() as c:c.exec_driver_sql("DROP TRIGGER fault")
    k.cmd("cancel",d,"retry")
    assert k.get(oid)["paid"]==0

def test_draft_conflict(k):
    oid=k.order()
    assert k.db.read(lambda r:r.rows("SELECT * FROM drafts"))==[]
    value=dict(order=oid,revision=1,payload={"schema_version":1},version=0)
    k.cmd("draft",value)
    with pytest.raises(Conflict):k.cmd("draft",value)
    k.cmd("deliver",dict(order=oid,revision=1))
    assert k.db.read(lambda r:r.rows("SELECT * FROM drafts"))==[]

def test_rotation(k):
    from backend.milu.backups import automatic
    from datetime import timedelta,datetime
    manual=k.db.backup()
    for day in range(35):
        k.time=(datetime.fromisoformat("2026-10-01T14:00:00+00:00")+timedelta(days=day)).isoformat()
        k.cmd("markup",{"value":str(day)})
        automatic(k.db)
    folder=k.db.root/"backups"
    assert len(list((folder/"diarias").glob("*.sqlite")))==7
    assert len(list((folder/"semanales").glob("*.sqlite")))==4 and manual.exists()
    restore(k.db,manual)

def test_commit_failure(k):
    def fail(r,ts):
        r.insert("movements",dict(ord=1,amount=1,method=1,name="Demo",occurred=ts,token="ausente"))
        return {}
    oid=k.order()
    with pytest.raises(IntegrityError):k.db.write("fault",{},"uncommitted",fail)
    assert not k.get(oid)["movements"]
    assert k.db.read(lambda r:r.rows("SELECT token FROM operations WHERE token='uncommitted'"))==[]

def test_process_crash(k):
    import subprocess,sys
    oid=k.order()
    snippet="""import os,sqlite3,sys
c=sqlite3.connect(sys.argv[1]);c.execute('BEGIN IMMEDIATE')
c.execute("UPDATE orders SET client='interrumpido'");os._exit(17)"""
    assert subprocess.run([sys.executable,"-c",snippet,str(k.db.path)]).returncode==17
    assert k.get(oid)["client"]=="Ejemplo"
    assert k.db.read(lambda r:r.sql("PRAGMA integrity_check").scalar())=="ok"

def test_instance(tmp_path):
    from backend.milu.__main__ import exclusive
    with exclusive(tmp_path):
        with pytest.raises(OSError):
            with exclusive(tmp_path):pass

def test_migration_error(tmp_path):
    db=Database(tmp_path);db.initialize()
    with db.engine.begin() as c:c.exec_driver_sql("UPDATE alembic_version SET version_num='future'")
    from alembic.util.exc import CommandError
    with pytest.raises(CommandError):db.initialize()
    assert db.read(lambda r:r.sql("SELECT version_num FROM alembic_version").scalar())=="future"
    assert len(list((tmp_path/"backups").glob("*.sqlite")))==1

def test_documented_order(k):
    k.recipe("67500")
    k.cmd("products",dict(name="Cupcake",unit="unidad"))
    k.cmd("variants",dict(product=2,flavor=1))
    k.cmd("recipes",dict(variant=2,labor="4000",indirect="0",ingredients=[dict(name="Prueba",qty="1",used="und",bought="und",price="0")]))
    order=k.cmd("create",k.payload([dict(variant=1,qty=2),dict(variant=2,qty=12)]))
    assert order["total"]==19980000
    assert len(k.get(order["id"])["movements"])==0

def test_lifecycle(k):
    k.recipe("150000")
    oid=k.order("50000")
    k.cmd("pay",dict(order=oid,revision=1,method=1,amount="30000"))
    k.cmd("pay",dict(order=oid,revision=2,method=1,amount="70000"))
    o=k.get(oid)
    assert o["balance"]==0 and len(o["movements"])==3
    with pytest.raises(Invalid):k.cmd("pay",dict(order=oid,revision=3,method=1,amount="1"))
    k.cmd("state",dict(order=oid,revision=3,state="En preparación"))
    assert k.get(oid)["financial"]=="Pagado"

def test_payment_validation(k):
    oid=k.order()
    for v in ("0","-1","54000.01"):
        with pytest.raises(Invalid):k.cmd("pay",dict(order=oid,revision=1,method=1,amount=v))
    k.cmd("payment_methods",dict(id=1,name="Otro",active=False))
    with pytest.raises(Invalid):k.cmd("pay",dict(order=oid,revision=1,method=1,amount="1"))
    assert not k.get(oid)["movements"]

def test_financial_history(k):
    k.recipe("150000")
    oid=k.order("60000")
    report=lambda:k.db.read(lambda r:reports.finance(r,"2026-10-01","2026-11-01"))
    assert report()["period"]["sales"]==0 and report()["global"]["receivable"]==9000000
    k.cmd("deliver",dict(order=oid,revision=1))
    k.cmd("products",dict(id=1,name="Otro",unit="unidad"))
    k.cmd("payment_methods",dict(id=1,name="Otro"))
    result=report()
    assert result["by_product"]==[dict(name="Ponqué",sales=15000000)]
    assert result["by_method"]==[dict(name="Efectivo",incoming=6000000,outgoing=0)]
    assert result["global"]["receivable"]==9000000
    assert result["period"]["profit"]==11000000

def test_many_ingredients(k):
    value=dict(name="Prueba",qty="1",used="und",bought="und",price="0.01")
    recipe=k.cmd("recipes",dict(variant=1,labor="0",indirect="0",ingredients=[value]*120))
    assert recipe["base"]==120
    assert k.db.read(lambda r:r.sql("SELECT count(*) FROM ingredients WHERE recipe=?",[recipe["id"]]).scalar())==120

def test_edit_restart(k):
    oid=k.order()
    o=k.get(oid)
    saved=k.cmd("draft",dict(order=oid,revision=1,version=0,payload={"schema_version":1,"notes":"Prueba"}))
    d=Database(k.db.root);d.initialize()
    assert d.read(lambda r:orders.detail(r,oid))==o
    assert d.read(lambda r:r.one("SELECT revision FROM drafts"))["revision"]==1
    k.cmd("discard",dict(order=oid,**saved))
    assert k.get(oid)==o

def test_concurrent_same_key(k):
    d=k.payload()
    with ThreadPoolExecutor(2) as pool:
        receipts=list(pool.map(lambda _:k.cmd("create",d,"double"),range(2)))
    assert receipts[0]==receipts[1] and len(k.db.read(reports.listing))==1

def test_cents():
    assert cents("0.005")==1 and cents("1.004")==100
    assert unit_price(4000000,0,None,"35.1234")==5404936

def test_http_workflow(k):
    app=application(k.db,5511,"trusted")
    c=app.test_client()
    base="http://127.0.0.1:5511"
    args=dict(base_url=base)
    h={"Origin":base,"X-Milu-Bootstrap":"trusted"}
    csrf=c.post("/api/v1/session",headers=h,**args).json["csrf"]
    h={"Origin":base,"X-CSRF-Token":csrf}
    def post(path,d):
        h["Idempotency-Key"]=str(uuid4())
        result=c.post("/api/v1/"+path,json=d,headers=h,**args)
        assert result.status_code==200,result.json
        return result.json
    post("commands/settings",{"theme":"oscuro"})
    assert c.get("/api/v1/settings",**args).json["theme"]=="oscuro"
    lines=[dict(variant=1,qty=2)]
    quote=post("quote",{"lines":lines})
    receipt=post("commands/create",dict(lines=lines,quote=quote["quote"],scheduled="2026-12-01",client="Muestra"))
    assert receipt["total"]==10800000
    post("commands/pay",dict(order=receipt["id"],revision=1,method=1,amount="1.50"))
    url="/api/v1/orders/"+str(receipt["id"])
    assert c.get(url,**args).json["balance"]==10799850
    assert c.get("/api/v1/orders?upcoming=1",**args).json[0]["financial"]=="Abonado"
    assert c.get("/api/v1/orders?page=-1",**args).status_code==422
    assert c.get(url,base_url="http://localhost:5511").status_code==403
    h.pop("Origin")
    assert c.post("/api/v1/quote",json={},headers=h,**args).status_code==403

def test_checksum(k):
    from backend.milu.backups import manifest
    p=k.db.backup()
    import json
    meta=json.loads(manifest(p).read_text())
    meta["sha256"]="0"*64
    manifest(p).write_text(json.dumps(meta))
    with pytest.raises(Invalid):restore(k.db,p)
    assert len(k.db.read(reports.listing))==0

def test_restore_recovery(k,monkeypatch):
    from backend.milu import store
    k.order()
    copy=k.db.backup()
    k.order()
    verify=store.verify
    calls=[]
    def injected(conn):
        calls.append(1)
        if len(calls)==3: raise Invalid("Fallo de prueba luego del reemplazo")
        verify(conn)
    monkeypatch.setattr(store,"verify",injected)
    with pytest.raises(Invalid):restore(k.db,copy)
    assert len(k.db.read(reports.listing))==2 and len(calls)==4

def test_new_quote_after_override(k):
    for p,cost,expected in [("Ponqué","10000",6750000),("Donita","800",5508000),("Cupcake",None,5670000)]:
        if p=="Ponqué":pid=vid=1
        else:
            pid=k.cmd("products",dict(name=p,unit="unidad"))["id"]
            vid=k.cmd("variants",dict(product=pid,flavor=1))["id"]
            k.cmd("recipes",dict(variant=vid,labor="40000",indirect="0",ingredients=[dict(name="Prueba",qty="1",used="und",bought="und",price="0")]))
        if cost is not None:k.cmd("overrides",dict(product=pid,topping=1,cost=cost,available=True))
        lines=[dict(variant=vid,qty=1,toppings=[1])]
        assert k.db.read(lambda r:orders.plan(r,dict(lines=lines)))["total"]==expected
    for bad in ("0","-1","texto","0.001"):
        with pytest.raises(Invalid):k.cmd("overrides",dict(product=1,topping=1,cost=bad,available=True))

def test_historical_quantity(k):
    k.recipe("50000")
    oid=k.cmd("create",k.payload([dict(variant=1,qty=2)]))["id"]
    k.recipe("60000")
    lid=k.get(oid)["lines"][0]["id"]
    k.cmd("edit",k.payload([dict(id=lid,qty=3)],oid))
    assert k.get(oid)["total"]==15000000

def test_discard_stale_confirmation(k):
    saved=k.cmd("draft",dict(version=0,payload={}))
    d=dict(k.payload(),draft_version=saved["version"])
    k.cmd("discard",saved)
    replacement=k.cmd("draft",dict(version=0,payload={"client":"Otro ejemplo"}))
    with pytest.raises(Conflict):k.cmd("create",d)
    with pytest.raises(Conflict):k.cmd("discard",saved)
    assert k.db.read(lambda r:r.one("SELECT version FROM drafts"))==replacement

def test_schema_validation(k):
    with pytest.raises(IntegrityError):k.cmd("variants",dict(product=1,flavor=900))
    d=k.payload()
    for patch in [dict(client=" "),dict(scheduled="2026-02-30")]:
        with pytest.raises(Invalid):k.cmd("create",dict(d,**patch))
    k.cmd("create",d)
    o=k.get(1)
    assert o["phone"]=="" and o["registered"]==k.time

def test_recipe_versions(k):
    k.recipe("0.01")
    recipes=k.db.read(lambda r:r.rows("SELECT id,base FROM recipes ORDER BY version"))
    assert [v["base"] for v in recipes]==[4000000,4000000]
    assert k.db.read(lambda r:r.sql("SELECT qty FROM ingredients WHERE recipe=?",[recipes[0]["id"]]).scalar())=="5"

def test_quote_markup_round_trip(k):
    lines={"lines":[dict(variant=1,qty=1)]}
    def total():return k.db.read(lambda r:orders.plan(r,lines))["total"]
    oid=k.order()
    k.cmd("markup",dict(value="40"))
    assert total()==5600000 and k.get(oid)["total"]==5400000
    k.cmd("markup",dict(value="35"))
    assert total()==5400000

def test_waitress_loopback(k):
    server=pytest.importorskip("waitress",reason="Waitress no disponible en el entorno offline")
    import socket
    from threading import Thread
    from urllib.request import Request,urlopen
    try:
        sock=socket.socket()
        sock.bind(("127.0.0.1",0))
    except PermissionError:
        pytest.skip("Socket loopback restringido por el entorno")
    with sock:
        sock.listen()
        host,port=sock.getsockname()
        base=f"http://{host}:{port}"
        app=application(k.db,port,"prueba")
        http=server.create_server(app,sockets=[sock])
        thread=Thread(target=http.run,daemon=True);thread.start()
        try:
            req=Request(base+"/api/v1/session",method="POST",headers={"Origin":base,"X-Milu-Bootstrap":"prueba"},data=b"")
            with urlopen(req,timeout=3) as response:
                assert response.status==200 and "HttpOnly" in response.headers["Set-Cookie"]
        finally:
            http.close()
            thread.join(timeout=3)

def test_declined_disk_write(k):
    from sqlalchemy.exc import OperationalError
    oid=k.order()
    def full(r,t):
        pages=r.sql("PRAGMA page_count").scalar()
        r.sql(f"PRAGMA max_page_count={pages}")
        r.sql("INSERT INTO settings VALUES('prueba',hex(zeroblob(8000000)))")
        return {}
    with pytest.raises(OperationalError) as error:k.db.write("fault",{},"disk",full)
    assert error.value.orig.sqlite_errorcode==sqlite3.SQLITE_FULL
    assert k.get(oid)["financial"]=="Sin pagar"
    assert not k.db.read(lambda r:r.rows("SELECT key FROM settings WHERE key='prueba'"))

def test_removed_line_audit(k):
    oid=k.cmd("create",k.payload([dict(variant=1,qty=2,toppings=[1]),dict(variant=1,qty=1)]))["id"]
    old=k.get(oid)["lines"]
    k.cmd("edit",k.payload([dict(id=old[1]["id"],qty=1)],oid))
    import json
    snapshot=k.db.read(lambda r:r.one("SELECT before_json FROM history WHERE action='edit'"))
    assert json.loads(snapshot["before_json"])["lines"][0]["toppings"]==old[0]["toppings"]
    with pytest.raises(Invalid):k.payload([],oid,2)

def test_response_retry_with_deposit(k):
    d=dict(k.payload(),advance=dict(amount="5",method=1))
    k.cmd("create",d,"lost")
    receipt=k.cmd("create",d,"lost")
    assert len(k.get(receipt["id"])["movements"])==len(k.db.read(reports.listing))==1

def test_snapshot_date_groups(k):
    oid=k.order("10000")
    k.time="2026-11-02T12:00:00.000000+00:00"
    k.cmd("deliver",dict(order=oid,revision=1))
    for month,next_month,want in [(10,11,(0,1000000,0)),(11,12,(5400000,0,0))]:
        report=k.db.read(lambda r:reports.finance(r,f"2026-{month}-01",f"2026-{next_month}-01"))
        assert (report["period"]["sales"],report["period"]["net"],len(report["scheduled"]))==want
    dec=k.db.read(lambda r:reports.finance(r,"2026-12-01","2027-01-01"))
    assert dec["scheduled"]==[dict(state="Entregado",orders=1)]

def test_frozen_payment_method(k):
    oid=k.order("10000")
    k.cmd("payment_methods",dict(id=1,name="Otro",active=False))
    k.cmd("cancel",dict(order=oid,revision=1,refunded=True))
    assert [m["name"] for m in k.get(oid)["movements"]]==["Efectivo","Efectivo"]
