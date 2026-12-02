"""Comprobaciones de cierre de los escenarios de aceptación en una base sintética."""
import sqlite3

import pytest
from sqlalchemy.exc import IntegrityError

from backend.milu import orders, reports
from backend.milu.api import application
from backend.milu.domain import Conflict, Invalid
from backend.milu.store import Database
from .test_motor import Kitchen


@pytest.fixture
def kitchen(tmp_path):
    return Kitchen(tmp_path)


def test_catalogo_extenso_reapertura(kitchen):
    k = kitchen
    for n in range(45):
        p = k.cmd("products", {"name": f"Producto {n}", "unit": "unidad"})
        f = k.cmd("flavors", {"name": f"Sabor {n}"})
        k.cmd("variants", {"product": p["id"], "flavor": f["id"]})
    reopened = Database(k.db.root)
    reopened.initialize()
    assert reopened.read(lambda r: r.sql("SELECT count(*) FROM variants").scalar()) == 46
    assert reopened.read(lambda r: r.one("SELECT name FROM products WHERE normalized=?", ["producto 44"]))["name"] == "Producto 44"


def test_excepciones_independientes(kitchen):
    k = kitchen
    variants = [1]
    for name in ("Donita", "Cupcake"):
        product = k.cmd("products", {"name": name, "unit": "unidad"})
        variant = k.cmd("variants", {"product": product["id"], "flavor": 1})
        variants.append(variant["id"])
        k.cmd("recipes", {"variant": variant["id"], "labor": "0", "indirect": "0",
                           "ingredients": [{"name": "Ejemplo", "qty": "1", "used": "und",
                                            "bought": "und", "price": "40000"}]})
    lines = [{"variant": v, "qty": 1, "toppings": [1]} for v in variants]

    def prices():
        plan = k.db.read(lambda r: orders.plan(r, {"lines": lines}))
        return [line["price"] for line in plan["lines"]]

    assert prices() == [5670000] * 3
    k.cmd("overrides", {"product": 1, "topping": 1, "available": True, "cost": "10000"})
    k.cmd("overrides", {"product": 2, "topping": 1, "available": True, "cost": "800"})
    oid = k.cmd("create", k.payload(lines))["id"]
    k.cmd("toppings", {"id": 1, "name": "Otro nombre", "cost": "3000"})
    k.cmd("overrides", {"product": 1, "topping": 1, "available": True, "cost": None})
    assert prices() == [5805000, 5508000, 5805000]
    assert [line["price"] for line in k.get(oid)["lines"]] == [6750000, 5508000, 5670000]


def test_saldo_al_editar_y_borrador_obsoleto(kitchen):
    k = kitchen
    k.recipe("50000")
    oid = k.cmd("create", dict(k.payload([{"variant": 1, "qty": 2}]),
                               advance={"amount": "80000", "method": 1}))["id"]
    original = k.get(oid)
    k.recipe("60000")
    with pytest.raises(Invalid):
        k.payload([{"variant": 1, "qty": 1}], oid)
    assert k.get(oid) == original
    k.recipe("80000")
    k.cmd("edit", dict(k.payload([{"variant": 1, "qty": 1}], oid), client="Muestra dos"))
    current = k.get(oid)
    assert current["financial"] == "Pagado" and current["client"] == "Muestra dos"
    assert current["movements"] == original["movements"]
    saved = k.cmd("draft", {"order": oid, "revision": 2, "version": 0, "payload": {"notes": "Prueba"}})
    k.cmd("state", {"order": oid, "revision": 2, "state": "En preparación"})
    with pytest.raises(Conflict):
        k.cmd("edit", dict(k.payload([{"variant": 1, "qty": 1}], oid, 3), draft_version=saved["version"]))
    assert k.db.read(lambda r: r.one("SELECT version FROM drafts")) == saved


@pytest.mark.parametrize("table", ["orders", "items"])
def test_fallo_durante_alta(kitchen, table):
    k = kitchen
    saved = k.cmd("draft", {"version": 0, "payload": {"client": "Ejemplo"}})
    with k.db.engine.begin() as conn:
        conn.exec_driver_sql(f"CREATE TRIGGER fault AFTER INSERT ON {table} BEGIN SELECT raise(ABORT,'prueba'); END")
    data = dict(k.payload(), draft_version=saved["version"], advance={"method": 1, "amount": "50"})
    with pytest.raises(IntegrityError):
        k.cmd("create", data, "reintento")
    assert k.db.read(lambda r: [r.sql(f"SELECT count(*) FROM {t}").scalar()
                                for t in ("orders", "items", "history", "movements")]) == [0] * 4
    assert k.db.read(lambda r: r.one("SELECT version FROM drafts")) == saved
    with k.db.engine.begin() as conn:
        conn.exec_driver_sql("DROP TRIGGER fault")
    assert k.cmd("create", data, "reintento")["number"] == "PED-0001"


def test_finanzas_en_todos_los_estados(kitchen):
    k = kitchen
    k.cmd("recipes", {"variant": 1, "manual": "150000", "labor": "0", "indirect": "0",
                       "ingredients": [{"name": "Prueba", "qty": "1", "used": "und",
                                        "bought": "und", "price": "100000"}]})
    data = k.payload([{"variant": 1, "qty": 1}, {"variant": 1, "qty": 1}])
    oid = k.cmd("create", dict(data, advance={"amount": "50000", "method": 1}))["id"]
    k.cmd("pay", {"order": oid, "revision": 1, "amount": "30000", "method": 1})
    other = k.order("60000")

    def report():
        return k.db.read(lambda r: reports.finance(r, "2026-10-01", "2026-11-01"))

    for revision, state in enumerate(("En preparación", "Listo para entregar"), 2):
        assert report()["period"]["sales"] == report()["period"]["profit"] == 0
        k.cmd("state", {"order": oid, "revision": revision, "state": state})
    assert report()["period"]["cost"] == 0
    k.cmd("deliver", {"order": other, "revision": 1})
    assert report()["period"]["sales"] == 15000000 and report()["period"]["profit"] == 5000000
    assert report()["global"]["receivable"] == 31000000
    k.time = "2026-11-01T12:00:00.000000+00:00"
    k.cmd("cancel", {"order": oid, "revision": 4, "refunded": True})
    assert report()["global"] == {"active": 0, "receivable": 9000000}
    assert report()["period"]["net"] == 14000000
    nov = k.db.read(lambda r: reports.finance(r, "2026-11-01", "2026-12-01"))
    assert nov["period"] == dict(sales=0, cost=0, profit=0, incoming=0, outgoing=-8000000, net=-8000000)
    for action, fields in (("pay", {"method": 1, "amount": "1"}), ("state", {"state": "Pendiente"}),
                           ("cancel", {"refunded": True})):
        with pytest.raises(Invalid):
            k.cmd(action, dict(order=oid, revision=5, **fields))
    with pytest.raises(Invalid):
        k.payload(oid=oid, rev=5)


def test_rechazos_y_consulta_sin_borrador(kitchen):
    k = kitchen
    oid = k.order()
    client = application(k.db, 5511, "prueba").test_client()
    origin = "http://127.0.0.1:5511"
    session = client.post("/api/v1/session", base_url=origin,
                          headers={"Origin": origin, "X-Milu-Bootstrap": "prueba"})
    path = f"/api/v1/orders/{oid}"
    assert client.get(path, base_url=origin, environ_overrides={"REMOTE_ADDR": "192.0.2.1"}).status_code == 403
    assert client.get(path, base_url=origin).status_code == 200
    assert client.get(f"/api/v1/drafts/{oid}", base_url=origin).json == {"draft": None}
    headers = {"Origin": origin, "X-CSRF-Token": session.json["csrf"], "Idempotency-Key": "sin-metodo"}
    res = client.post("/api/v1/commands/pay", base_url=origin, headers=headers,
                      json={"order": oid, "revision": 1, "amount": 1000})
    assert res.status_code == 422 and not k.get(oid)["movements"]


def test_copia_con_wal_sin_checkpoint(kitchen):
    k = kitchen
    with sqlite3.connect(k.db.path) as reader:
        reader.execute("BEGIN")
        reader.execute("SELECT count(*) FROM orders").fetchone()
        oid = k.order("20000")
        assert k.db.path.with_name("milu.db-wal").stat().st_size > 0
        backup = k.db.backup()
        assert reader.execute("SELECT count(*) FROM orders").fetchone() == (0,)
    from backend.milu.store import restore
    k.order()
    restore(k.db, backup)
    assert len(k.db.read(reports.listing)) == 1 and k.get(oid)["paid"] == 2000000


@pytest.mark.parametrize("manual,costs,price,cost", [
    (None, [10000], 67500, 50000), (None, [5000, 3000], 64800, 48000),
    ("55000", [10000], 68500, 50000), ("60000", [10000, 5000], 80250, 55000),
    (None, [], 54000, 40000),
])
def test_precio_costo_y_utilidad_por_entrega(kitchen, manual, costs, price, cost):
    k = kitchen
    k.recipe(manual)
    toppings = [k.cmd("toppings", {"name": f"Extra {i}", "cost": amount})["id"]
                for i, amount in enumerate(costs)]
    oid = k.cmd("create", k.payload([{"variant": 1, "qty": 1, "toppings": toppings}]))["id"]
    line = k.get(oid)["lines"][0]
    assert (line["cost"], line["price"]) == (100 * cost, 100 * price)
    k.cmd("deliver", {"order": oid, "revision": 1})
    result = k.db.read(lambda r: reports.finance(r, "2026-10-01", "2026-11-01"))
    assert result["period"]["profit"] == 100 * (price - cost)


def test_entregado_con_varias_lineas_y_abonos(kitchen):
    k = kitchen
    data = k.payload([{"variant": 1, "qty": 2}, {"variant": 1, "qty": 3}])
    oid = k.cmd("create", dict(data, advance={"amount": "10000", "method": 1}))["id"]
    k.cmd("pay", {"order": oid, "revision": 1, "method": 1, "amount": "30000"})
    k.cmd("deliver", {"order": oid, "revision": 2})
    result = k.db.read(lambda r: reports.finance(r, "2026-10-01", "2026-11-01"))
    assert result["period"] == dict(sales=27000000, cost=20000000, profit=7000000,
                                    incoming=4000000, outgoing=0, net=4000000)
    assert result["global"]["receivable"] == 23000000


def test_cli_serve_cierre_linux(kitchen):
    import os
    import re
    import selectors
    import signal
    import socket
    import subprocess
    import sys
    from urllib.error import HTTPError
    from urllib.request import urlopen

    if not sys.platform.startswith("linux"):
        pytest.skip("Esta prueba usa SIGINT y pipes de Linux")
    pytest.importorskip("waitress")
    try:
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
    except PermissionError:
        pytest.skip("Socket loopback restringido por el entorno")

    # Activa el mensaje de escucha para localizar el puerto efímero de esta prueba.
    bootstrap = ("import logging; logging.getLogger('waitress').setLevel(logging.INFO); "
                 "from backend.milu.__main__ import main; main()")
    root = kitchen.db.root
    cli = [sys.executable, "-m", "backend.milu"]
    with subprocess.Popen([sys.executable, "-c", bootstrap, "serve", "--root", str(root)],
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as proc:
        try:
            with selectors.DefaultSelector() as selector:
                selector.register(proc.stdout, selectors.EVENT_READ)
                assert selector.select(timeout=10), "No se anunció el puerto de escucha"
                line = proc.stdout.readline()
            url = re.search(r"http://127\.0\.0\.1:\d+", line)
            assert url, line
            with pytest.raises(HTTPError) as denied:
                urlopen(url[0] + "/api/v1/settings", timeout=3)
            assert denied.value.code == 403
            denied.value.close()
            other = subprocess.run([*cli, "init", "--root", str(root)], capture_output=True, timeout=5)
            assert other.returncode != 0 and b"Otra instancia" in other.stderr
            os.kill(proc.pid, signal.SIGINT)
            assert proc.wait(timeout=8) == 0
        finally:
            if proc.poll() is None:
                proc.kill()
    subprocess.run([*cli, "init", "--root", str(root)], check=True, timeout=5)
    assert list((root / "backups" / "diarias").glob("*.sqlite"))


def test_bloqueo_si_falla_recuperacion(kitchen, monkeypatch):
    import subprocess
    import sys
    from backend.milu import store

    k = kitchen
    old = k.db.backup()
    oid = k.order("20000")
    verify = store.verify
    calls = 0

    def fail_after_replace(conn):
        nonlocal calls
        calls += 1
        if calls >= 3:
            raise Invalid("Fallo sintético de comprobación del destino")
        verify(conn)

    monkeypatch.setattr(store, "verify", fail_after_replace)
    with pytest.raises(Invalid):
        store.restore(k.db, old)
    reopened = Database(k.db.root)
    with pytest.raises(Invalid, match="Restauración interrumpida"):
        reopened.initialize()
    with pytest.raises(Invalid, match="Restauración interrumpida"):
        k.cmd("markup", {"value": "51"})
    with pytest.raises(Invalid, match="copia previa"):
        store.restore(reopened, old)
    previous = reopened.root / "backups" / reopened.restore_marker.read_text(encoding="utf-8")
    subprocess.run([sys.executable, "-m", "backend.milu", "restore", "--root",
                    str(reopened.root), "--copy", str(previous)], check=True, timeout=10)
    reopened.initialize()
    assert k.get(oid)["paid"] == 2000000 and not reopened.restore_marker.exists()


@pytest.mark.parametrize("ddl", ["UPDATE alembic_version SET version_num='otra'", "DROP INDEX delivered_orders"])
def test_restauracion_incompatible(kitchen, ddl):
    from contextlib import closing
    from backend.milu.backups import publish
    from backend.milu.store import restore

    k = kitchen
    copy = k.db.backup()
    oid = k.order("1.50")
    with closing(sqlite3.connect(copy)) as conn:
        conn.execute(ddl)
        conn.commit()
    publish(copy, k.time, None)
    with pytest.raises(Invalid, match="incompatible"):
        restore(k.db, copy)
    assert k.get(oid)["paid"] == 150 and not k.db.restore_marker.exists()


def test_retirar_topping_conserva_base_y_otros_costos(kitchen):
    k = kitchen
    other = k.cmd("toppings", {"name": "Segundo", "cost": "5000"})["id"]
    oid = k.cmd("create", k.payload([{"variant": 1, "qty": 2, "toppings": [1, other]}]))["id"]
    source = k.get(oid)["lines"][0]
    k.cmd("toppings", {"id": other, "name": "Cambio", "cost": "10000", "active": False})
    k.recipe("120000")
    k.cmd("markup", {"value": "50"})
    k.cmd("edit", k.payload([{"id": source["id"], "qty": 2, "toppings": [other]}], oid))
    line = k.get(oid)["lines"][0]
    assert line["toppings"] == [source["toppings"][1]]
    assert line["base"] == source["base"] and line["price"] == 6075000


def test_receta_invalida_conserva_version(kitchen):
    k = kitchen
    data = {"variant": 1, "labor": "0", "indirect": "0", "ingredients": [
        {"name": "Ejemplo", "qty": "1", "used": "kg", "bought": "kg", "price": "10"},
        {"name": "Otro", "qty": "texto", "used": "kg", "bought": "L", "price": "10"}]}
    with pytest.raises(Invalid):
        k.cmd("recipes", data)
    assert k.db.read(lambda r: r.one("SELECT count(*) AS total FROM recipes"))["total"] == 1
    assert k.db.read(lambda r: r.one("SELECT count(*) AS total FROM ingredients"))["total"] == 1
