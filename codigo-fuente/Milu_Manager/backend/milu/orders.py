"""Cotización, edición y transiciones bajo la unidad de trabajo del repositorio."""
import hashlib
from .models import Account
from .catalog import new_line, topping
from .domain import Conflict, cents, day, fields, integer, require, text, unit_price
from .store import encode

ACTIVE=("Pendiente","En preparación","Listo para entregar")

def detail(r, oid):
    o=r.one("SELECT * FROM orders WHERE id=?",[integer(oid)])
    lines=r.rows("SELECT * FROM items WHERE ord=? ORDER BY position,id",[oid])
    for line in lines:
        line["toppings"]=r.rows("SELECT topping,name,cost,source FROM extras WHERE item=? ORDER BY topping",[line["id"]])
    moves=r.rows("SELECT * FROM movements WHERE ord=? ORDER BY id",[oid])
    total=sum(x["qty"]*x["price"] for x in lines)
    paid=sum(x["amount"] for x in moves)
    account=Account(total,paid,o["state"]=="Cancelado")
    return dict(o,number=f"PED-{oid:04d}",lines=lines,movements=moves,total=total,paid=paid,
                balance=account.balance,financial=account.status)

def revision(o, value):
    if integer(value)!=o["revision"]:
        raise Conflict("La ficha cambió. Actualiza antes de continuar.")

def draft_key(oid):
    return "nuevo" if oid is None else str(integer(oid))

def plan(r,d):
    fields(d,["lines"],["order","revision"])
    old={}
    if "order" in d:
        o=detail(r,d["order"])
        require(o["state"] in ACTIVE,"Pedido cerrado.")
        revision(o,d.get("revision"))
        old={line["id"]:line for line in o["lines"]}
    require(isinstance(d["lines"],list) and d["lines"],"Agrega al menos una línea.")
    lines=[]
    for entry in d["lines"]:
        fields(entry,["qty"],["id","variant","toppings"])
        qty=integer(entry["qty"])
        retained={}
        if "id" in entry:
            require("variant" not in entry,"Sustituye la línea para cambiar la variante.")
            lid=integer(entry["id"])
            require(lid in old,"Línea inválida o repetida.")
            source=old.pop(lid)
            line={k:source[k] for k in ("id","variant","product_name","flavor_name","unit","recipe","base","manual","rate")}
            product=r.one("SELECT product FROM variants WHERE id=?",[line["variant"]])["product"]
            retained={t["topping"]:t for t in source["toppings"]}
        else:
            line=new_line(r,entry.get("variant"))
            product=line.pop("product")
        ids=entry.get("toppings",list(retained))
        require(isinstance(ids,list),"Lista de toppings inválida.")
        ids=[integer(t) for t in ids]
        require(len(set(ids))==len(ids),"Topping repetido.")
        extras=[retained.get(t) or topping(r,t,product) for t in sorted(ids)]
        add=sum(t["cost"] for t in extras)
        cost=integer(line["base"]+add,0)
        price=integer(unit_price(line["base"],add,line["manual"],line["rate"]))
        lines.append(dict(line,qty=qty,cost=cost,price=price,toppings=extras))
    gross=integer(sum(x["qty"]*x["price"] for x in lines))
    integer(sum(x["qty"]*x["cost"] for x in lines),0)
    if "order" in d:
        require(gross>=o["paid"],"El total es inferior a los abonos.")
    return {"lines":lines,"total":gross,"quote":hashlib.sha256(encode([d,lines]).encode()).hexdigest()}

def payment(r,oid,data,balance,ts,token):
    fields(data,["amount","method"])
    amount=integer(cents(data["amount"]))
    require(amount<=balance,"El abono supera el saldo.")
    method=r.one("SELECT id,name FROM payment_methods WHERE id=? AND active",[integer(data["method"])])
    r.insert("movements",dict(ord=oid,amount=amount,method=method["id"],name=method["name"],occurred=ts,token=token))

def apply(r,ts,token,action,d):
    before=None
    if action in ("create","edit"):
        editing=action=="edit"
        fields(d,["client","scheduled","lines","quote",*(["order","revision"] if editing else [])],
               ["phone","notes","draft_version",*([] if editing else ["advance"])])
        preview=plan(r,{k:d[k] for k in ("lines","order","revision") if k in d})
        if preview["quote"]!=d["quote"]:
            raise Conflict("La cotización cambió. Revisa los importes.")
        client,scheduled=text(d["client"]),day(d["scheduled"])
        phone,notes=d.get("phone",""),d.get("notes","")
        require(isinstance(phone,str) and isinstance(notes,str),"Contacto o notas inválidos.")
        key=draft_key(d.get("order"))
        draft=r.rows("SELECT version,revision FROM drafts WHERE key=?",[key])
        expected_version=integer(d["draft_version"]) if "draft_version" in d else None
        if (draft[0]["version"] if draft else None)!=expected_version:
            raise Conflict("Hay una versión distinta del borrador.")
        if editing and draft and draft[0]["revision"]!=d["revision"]:
            raise Conflict("La ficha cambió desde que se guardó el borrador.")
        if editing:
            oid=d["order"]
            before=detail(r,oid)
            r.sql("UPDATE orders SET client=?,scheduled=?,phone=?,notes=?,revision=revision+1 WHERE id=?",[client,scheduled,phone,notes,oid])
            kept={x["id"] for x in preview["lines"] if "id" in x}
            for old in before["lines"]:
                if old["id"] not in kept:
                    r.sql("DELETE FROM items WHERE id=?",[old["id"]])
        else:
            oid=r.insert("orders",dict(client=client,phone=phone,notes=notes,registered=ts,scheduled=scheduled,state="Pendiente",revision=1))
        for position,line in enumerate(preview["lines"]):
            values=line.copy()
            extras=values.pop("toppings")
            if "id" in values:
                item=values["id"]
                old=next(x for x in before["lines"] if x["id"]==item)
                if (position,values["qty"],values["cost"],values["price"])!=(old["position"],old["qty"],old["cost"],old["price"]):
                    r.sql("UPDATE items SET position=?,qty=?,cost=?,price=? WHERE id=?",[position,values["qty"],values["cost"],values["price"],item])
                if extras==old["toppings"]:
                    continue
                retained={t["topping"] for t in extras}
                for t in old["toppings"]:
                    if t["topping"] not in retained:
                        r.sql("DELETE FROM extras WHERE item=? AND topping=?",[item,t["topping"]])
                previous={t["topping"] for t in old["toppings"]}
                extras=[t for t in extras if t["topping"] not in previous]
            else:
                item=r.insert("items",dict(ord=oid,position=position,**values))
            for t in extras:
                r.insert("extras",dict(item=item,**t))
        if "advance" in d:
            payment(r,oid,d["advance"],preview["total"],ts,token)
        r.sql("DELETE FROM drafts WHERE key=?",[key])
    else:
        extra={"pay":["amount","method"],"state":["state"],"deliver":[],"cancel":["refunded"]}
        require(action in extra,"Operación desconocida.")
        fields(d,["order","revision",*extra[action]])
        oid=integer(d["order"])
        before=detail(r,oid)
        revision(before,d["revision"])
        state=before["state"]
        if action=="pay":
            require(state!="Cancelado","Pedido cancelado.")
            payment(r,oid,{k:d[k] for k in extra[action]},before["balance"],ts,token)
        else:
            require(state in ACTIVE,"Pedido cerrado.")
            if action=="state":
                state=d["state"]
                require(state in ACTIVE,"Estado inválido.")
            if action=="deliver":
                state="Entregado"
            if action=="cancel":
                require(d["refunded"] is True,"Confirma la devolución completa.")
                state="Cancelado"
                for m in before["movements"]:
                    r.insert("movements",dict(ord=oid,amount=-m["amount"],method=m["method"],name=m["name"],
                                              original=m["id"],occurred=ts,token=token))
            r.sql("UPDATE orders SET state=?,delivered=?,cancelled=? WHERE id=?",
                  [state,ts if state=="Entregado" else None,ts if state=="Cancelado" else None,oid])
            if state not in ACTIVE:
                r.sql("DELETE FROM drafts WHERE ord=?",[oid])
        r.sql("UPDATE orders SET revision=revision+1 WHERE id=?",[oid])
    after=detail(r,oid)
    r.insert("history",dict(ord=oid,action=action,occurred=ts,token=token,
                            before_json=encode(before) if before else None,after_json=encode(after)))
    return {"id":oid,"number":after["number"],"revision":after["revision"],"total":after["total"],"balance":after["balance"]}

def draft(r,ts,d,discard=False):
    fields(d,["version"] if discard else ["version","payload"],["order","revision"])
    key=draft_key(d.get("order"))
    version=integer(d["version"],0)
    current=r.sql("SELECT version FROM drafts WHERE key=?",[key]).scalar() or 0
    if version!=current:
        raise Conflict("Borrador desactualizado.")
    if discard:
        r.sql("DELETE FROM drafts WHERE key=?",[key])
        return {"discarded":True}
    if "order" in d:
        o=detail(r,d["order"])
        require(o["state"] in ACTIVE,"Pedido cerrado.")
        revision(o,d.get("revision"))
    require(isinstance(d["payload"],dict),"Borrador inválido.")
    schema=integer(d["payload"].get("schema_version",1))
    require(schema==1,"Versión de borrador incompatible.")
    payload=dict(d["payload"],schema_version=schema)
    # Cada escritura agrega un recibo bajo el mismo bloqueo. Una versión retirada
    # por descarte o confirmación nunca vuelve a identificar un borrador nuevo.
    next_version=r.sql("SELECT coalesce(max(rowid),0)+1 FROM operations").scalar_one()
    r.sql("INSERT INTO drafts VALUES(?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,saved=excluded.saved,revision=excluded.revision,version=excluded.version",
          [key,d.get("order"),d.get("revision"),encode(payload),ts,next_version])
    return {"version":next_version}
