from uuid import uuid4
from backend.milu.api import application
from backend.milu.store import Database


def test_catalogo_reapertura(tmp_path):
    origin = "http://127.0.0.1:5210"
    def open_session():
        db = Database(tmp_path)
        db.initialize()
        app = application(db, 5210, "prueba")
        client = app.test_client()
        session = client.post("/api/v1/session", base_url=origin,
                              headers={"Origin": origin, "X-Milu-Bootstrap": "prueba"})
        assert app.test_client().post("/api/v1/session", base_url=origin, headers={"Origin": origin, "X-Milu-Bootstrap":"prueba"}).status_code == 403
        return client, {"Origin": origin, "X-CSRF-Token": session.json["csrf"]}
    client, headers = open_session()
    def write(action, **data):
        response = client.post("/api/v1/commands/" + action, base_url=origin, json=data,
                               headers={**headers, "Idempotency-Key": str(uuid4())})
        assert response.status_code == 200, response.json
        return response.json
    for theme in ["oscuro", "claro"]:
        assert write("settings", theme=theme, setup_completed="true")["theme"] == theme
    p = write("products", name="Prueba A", unit="unidad")["id"]
    f = write("flavors", name="Prueba B")["id"]
    v = write("variants", product=p, flavor=f)["id"]
    recipe = write("recipes", variant=v, ingredients=[dict(name="Prueba C", qty="250", used="g", bought="kg", price="1000")], labor="100", indirect="50")
    assert recipe["base"] == 40000 and recipe["suggested"] == 54000
    t = write("toppings", name="Prueba D", cost="200")["id"]
    write("overrides", product=p, topping=t, available=False)
    write("products", id=p, name="Prueba E", unit="unidad", active=False)
    client, headers = open_session()
    result = client.get("/api/v1/catalog/workspace", base_url=origin).json
    assert result["products"][0]["name"] == "Prueba E" and not result["products"][0]["active"]
    assert result["recipes"][0]["base"] == 40000
    assert result["recipes"][0]["suggested"] == 54000
    assert not result["overrides"][0]["available"]
    assert client.get("/api/v1/settings", base_url=origin).json["theme"] == "claro"
