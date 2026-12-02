from uuid import uuid4
from backend.milu.api import application
from backend.milu.store import Database
from tests.backend.test_motor import Kitchen


def session(root):
    db = Database(root)
    db.initialize()
    app = application(db, 5501, "prueba")
    client = app.test_client()
    origin = "http://127.0.0.1:5501"
    headers = {"Origin": origin, "X-Milu-Bootstrap": "prueba"}
    headers["X-CSRF-Token"] = client.post("/api/v1/session", base_url=origin, headers=headers).json["csrf"]
    def request(path, data=None, token=None):
        return client.open("/api/v1/" + path, method="GET" if data is None else "POST",
                           json=data, base_url=origin, headers={**headers, "Idempotency-Key": token or str(uuid4())})
    return request


def test_respuesta_perdida_reinicio(tmp_path):
    k = Kitchen(tmp_path)
    oid = k.order()
    call = session(tmp_path)
    data = dict(order=oid, revision=1, amount="12000.50", method=1)
    intent = dict(key="pago-unico", action="pay", body=data)
    assert call("intent", intent).status_code == 200
    assert call("intent/ack", {"key":intent["key"]}).status_code == 409
    receipt = call("commands/pay", data, intent["key"]).json
    call = session(tmp_path)
    assert call("intent").json["pending"] == intent
    assert call("intent", {**intent,"key":"nuevo"}).status_code == 409
    assert call("commands/pay", {**data,"revision":2}, "otro").status_code == 409
    assert call("commands/pay", data, intent["key"]).json == receipt
    assert call("intent/ack", {"key":intent["key"]}).status_code == 200
    assert call("intent").json["pending"] is None
    assert len(call("orders/"+str(oid)).json["movements"]) == 1
    bad = {**data,"amount":"99999999","revision":2}
    assert call("intent", dict(action="pay", key="rechazo", body=bad)).status_code == 200
    assert call("commands/pay", bad, "rechazo").status_code == 422
    assert call("intent").json["pending"] is None


def test_busqueda_paginada(tmp_path):
    k = Kitchen(tmp_path)
    for _ in range(3):
        k.order()
    call = session(tmp_path)
    result = call("orders/search?page=2&size=1&q=Ejemplo&state=active&sort=balance&scheduled_from=2026-12-01&scheduled_to=2026-12-01").json
    assert result["total"] == 3 and result["items"][0]["id"] == 2
    assert call("orders/search?state=delivered").json["total"] == 0
    assert call("orders/search?scheduled_from=2026-02-31").status_code == 422


def test_edicion_historica_y_cotizacion_vencida(tmp_path):
    k = Kitchen(tmp_path)
    call = session(tmp_path)
    oid = k.order("50000")
    line = k.get(oid)["lines"][0]
    k.recipe("60000")
    mix = [dict(id=line["id"], qty=1), dict(variant=1, qty=1)]
    shape = dict(order=oid, revision=1, lines=mix)
    preview = call("quote", shape).json
    assert [l["price"] for l in preview["lines"]] == [5400000, 6000000]
    payload = dict(**shape, client="Ensayo", scheduled="2026-12-01", quote=preview["quote"])
    k.recipe("65000")
    assert call("intent", dict(action="edit", body=payload, key="caducada")).status_code == 200
    assert call("commands/edit", payload, "caducada").status_code == 409
    assert call("intent").json["pending"] is None
    payload["quote"] = call("quote", shape).json["quote"]
    assert call("commands/edit", payload).status_code == 200
    assert call("commands/pay", dict(order=oid, revision=1, amount="12000", method=1)).status_code == 409
    k.recipe("35000")
    low = call("quote", dict(order=oid,revision=2,lines=[dict(variant=1,qty=1)]))
    assert low.status_code == 422 and "inferior" in low.json["message"]
    after = call("orders/"+str(oid)).json
    assert [l["price"] for l in after["lines"]] == [5400000,6500000]
    assert after["paid"] == 5000000
