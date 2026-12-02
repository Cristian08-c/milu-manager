from .domain import cents, decimal, fields, flag, ingredient, integer, markup, require, text, unit_price

NAMED = {"products","flavors","toppings","payment_methods"}

def catalog(r, ts, kind, d):
    if kind in NAMED:
        extra = {"products":["unit"],"toppings":["cost"]}.get(kind,[])
        fields(d, ["name",*extra], ["id","active"])
        name = text(d["name"])
        values = dict(name=name,normalized=name.casefold(),active=flag(d.get("active",True)))
        if kind=="products":
            require(d["unit"] in ("unidad","docena","evento"),"Unidad comercial inválida.")
            values["unit"]=d["unit"]
        if kind=="toppings":
            values["cost"]=integer(cents(d["cost"]))
        if "id" in d:
            rid=integer(d["id"])
            require(r.sql(f"UPDATE {kind} SET "+",".join(k+"=?" for k in values)+" WHERE id=?",[*values.values(),rid]).rowcount==1,"Registro inexistente.")
        else:
            rid=r.insert(kind,values)
        return {"id":rid}
    if kind=="variants":
        fields(d,["product","flavor"],["active"])
        args=[integer(d["product"]),integer(d["flavor"]),flag(d.get("active",True))]
        return {"id":r.sql("INSERT INTO variants(product,flavor,active) VALUES(?,?,?) ON CONFLICT(product,flavor) DO UPDATE SET active=excluded.active RETURNING id",args).scalar_one()}
    if kind=="overrides":
        fields(d,["product","topping","available"],["cost"])
        p,t=integer(d["product"]),integer(d["topping"])
        av=flag(d["available"])
        cost=None if d.get("cost") is None else integer(cents(d["cost"]))
        if av and cost is None:
            r.sql("DELETE FROM overrides WHERE product=? AND topping=?",[p,t])
        else:
            r.sql("INSERT INTO overrides VALUES(?,?,?,?) ON CONFLICT(product,topping) DO UPDATE SET cost=excluded.cost,available=excluded.available",[p,t,cost,av])
        return {"product":p,"topping":t}
    if kind=="markup":
        fields(d,["value"])
        value=markup(d["value"])
        r.sql("INSERT INTO settings VALUES('markup',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[value])
        return {"value":value}
    require(kind=="recipes","Operación desconocida.")
    fields(d,["variant","ingredients","labor","indirect"],["manual"])
    variant=integer(d["variant"])
    labor,indirect=cents(d["labor"]),cents(d["indirect"])
    manual=None if d.get("manual") is None else integer(cents(d["manual"]))
    require(isinstance(d["ingredients"],list) and d["ingredients"],"Faltan ingredientes.")
    entries=[]
    for pos,i in enumerate(d["ingredients"]):
        fields(i,["name","qty","used","bought","price"])
        price=cents(i["price"])
        cost=ingredient(i["qty"],i["used"],i["bought"],price)
        entries.append(dict(position=pos,name=text(i["name"]),qty=format(decimal(i["qty"]),"f"),used=i["used"],bought=i["bought"],price=price,cost=cost))
    base=integer(sum(i["cost"] for i in entries)+labor+indirect,0)
    version=r.sql("SELECT coalesce(max(version),0)+1 FROM recipes WHERE variant=?",[variant]).scalar_one()
    rid=r.insert("recipes",dict(variant=variant,version=version,labor=labor,indirect=indirect,base=base,manual=manual,created=ts))
    for i in entries:
        r.insert("ingredients",dict(recipe=rid,**i))
    return {"id":rid,"base":base,"version":version,"suggested":unit_price(base,0,None,rate(r)), "below_cost":manual is not None and manual<base}

def rate(r):
    return r.sql("SELECT value FROM settings WHERE key='markup'").scalar() or "35"

def new_line(r, variant):
    line=r.one("""SELECT v.id variant,v.product,p.name product_name,f.name flavor_name,p.unit,
        x.id recipe,x.base,x.manual FROM variants v JOIN products p ON p.id=v.product
        JOIN flavors f ON f.id=v.flavor JOIN recipes x ON x.variant=v.id
        WHERE v.id=? AND v.active AND p.active AND f.active ORDER BY x.version DESC LIMIT 1""",[integer(variant)])
    require((line["manual"] or unit_price(line["base"],0,None,rate(r)))>0,"Precio base inválido.")
    return dict(line,rate=rate(r))

def topping(r, tid, product):
    return r.one("""SELECT t.id topping,t.name,coalesce(o.cost,t.cost) cost,
      CASE WHEN o.cost IS NULL THEN 'Universal' ELSE 'Personalizado' END source
      FROM toppings t LEFT JOIN overrides o ON o.topping=t.id AND o.product=?
      WHERE t.id=? AND t.active AND coalesce(o.available,1)""",[product,integer(tid)])
