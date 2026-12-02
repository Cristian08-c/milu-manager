from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo
from .models import Account
from .domain import day, integer, require

def boundary(value):
    local=datetime.combine(date.fromisoformat(day(value)), time.min, ZoneInfo("America/Bogota"))
    return local.astimezone(timezone.utc).isoformat(timespec="microseconds")

def finance(r,start,end):
    a,b=boundary(start),boundary(end)
    require(a<b,"Período inválido.")
    sales=r.one("""SELECT coalesce(sum(i.qty*i.price),0) sales,coalesce(sum(i.qty*i.cost),0) cost
        FROM orders o JOIN items i ON i.ord=o.id WHERE o.delivered>=? AND o.delivered<?""",[a,b])
    cash=r.one("""SELECT coalesce(sum(CASE WHEN amount>0 THEN amount ELSE 0 END),0) incoming,
        coalesce(sum(CASE WHEN amount<0 THEN amount ELSE 0 END),0) outgoing FROM movements WHERE occurred>=? AND occurred<?""",[a,b])
    global_=r.one("""SELECT coalesce(sum((SELECT sum(qty*price) FROM items WHERE ord=o.id)-
        coalesce((SELECT sum(amount) FROM movements WHERE ord=o.id),0)),0) receivable,
        count(CASE WHEN delivered IS NULL THEN 1 END) active FROM orders o WHERE cancelled IS NULL""")
    products=r.rows("""SELECT i.product_name name,sum(i.price*i.qty) sales FROM items i JOIN orders o ON o.id=i.ord
        WHERE o.delivered>=? AND o.delivered<? GROUP BY i.product_name ORDER BY sales DESC""",[a,b])
    methods=r.rows("""SELECT name,sum(CASE WHEN amount>0 THEN amount ELSE 0 END) incoming,
        sum(CASE WHEN amount<0 THEN amount ELSE 0 END) outgoing FROM movements
        WHERE occurred>=? AND occurred<? GROUP BY name ORDER BY name""",[a,b])
    scheduled=r.rows("SELECT state,count(*) orders FROM orders WHERE scheduled>=? AND scheduled<? GROUP BY state",[start,end])
    return {"scheduled":scheduled,"by_product":products,"by_method":methods,"period":dict(sales,profit=sales["sales"]-sales["cost"],**cash,net=cash["incoming"]+cash["outgoing"]),
            "global":global_}

def listing(r,page=1,size=25,q="",upcoming=False, filters=None):
    integer(page);integer(size)
    require(size<=200 and page<=2**31,"Página fuera de rango.")
    number=q.removeprefix("PED-")
    oid=int(number) if number.isascii() and number.isdigit() and len(number)<19 else 0
    where=" WHERE 1=1"
    args=[]
    if q:
        where+=" AND (id=? OR instr(lower(client),lower(?))>0 OR instr(phone,?)>0)"
        args.extend([oid,q,q])
    if upcoming:
        where+=" AND state IN ('Pendiente','En preparación','Listo para entregar')"
    sort="scheduled,id" if upcoming else "id DESC"
    if filters is not None:
        states = {"active": "delivered IS NULL AND cancelled IS NULL", "delivered": "delivered IS NOT NULL",
                  "cancelled": "cancelled IS NOT NULL", "all": "1=1"}
        state = filters.get("state", "all")
        require(state in states, "Estado inválido.")
        where += " AND " + states[state]
        for key, operator in [("scheduled_from", ">="), ("scheduled_to", "<=")]:
            if filters.get(key):
                where += " AND scheduled" + operator + "?"
                args.append(day(filters[key]))
        require(not filters.get("scheduled_from") or not filters.get("scheduled_to")
                or filters["scheduled_from"] <= filters["scheduled_to"], "Rango de fechas inválido.")
        sorts = {"recent": "id DESC", "scheduled": "scheduled,id", "balance": "CASE WHEN state='Cancelado' THEN 0 ELSE (SELECT sum(price*qty) FROM items WHERE ord=o.id)-coalesce((SELECT sum(amount) FROM movements WHERE ord=o.id),0) END DESC,id DESC"}
        order = filters.get("sort", "recent")
        require(order in sorts, "Orden inválido.")
        sort = sorts[order]
        total = r.sql("SELECT count(*) FROM orders" + where, args).scalar_one()
    rows=r.rows("""SELECT id,client,scheduled,state,(SELECT sum(price*qty) FROM items WHERE ord=o.id) total,
        coalesce((SELECT sum(amount) FROM movements WHERE ord=o.id),0) paid FROM orders o"""+
        where+" ORDER BY "+sort+" LIMIT ? OFFSET ?",args+[size,(page-1)*size])

    for row in rows:
        account = Account(row["total"], row["paid"], row["state"]=="Cancelado")
        row.update(balance=account.balance,financial=account.status)
        row["number"] = f"PED-{row['id']:04d}"
    return rows if filters is None else dict(items=rows,total=total,page=page,size=size)


SALES = """SELECT o.id,o.client,o.delivered,sum(i.qty*i.price) sales,
 sum(i.qty*i.cost) cost,sum(i.qty*(i.price-i.cost)) profit
 FROM orders o JOIN items i ON i.ord=o.id"""
MOVEMENTS = """SELECT o.id,o.client,m.id movement,m.occurred,m.name,
 CASE WHEN m.amount>0 THEN 'Abono' ELSE 'Devolución' END kind,m.amount,m.original
 FROM movements m JOIN orders o ON o.id=m.ord"""
BALANCES = """SELECT id,client,scheduled,state,
 (SELECT sum(qty*price) FROM items WHERE ord=o.id)-
 coalesce((SELECT sum(amount) FROM movements WHERE ord=o.id),0) balance
 FROM orders o WHERE cancelled IS NULL"""


def details(r, kind, start, end, page, q=""):
    integer(page)
    require(page <= 2**31, "Página fuera de rango.")
    a, b = boundary(start), boundary(end)
    require(a < b, "Período inválido.")
    if kind == "sales":
        query, args, sort = SALES + " WHERE delivered>=? AND delivered<? GROUP BY o.id", [a,b], "delivered DESC,id DESC"
    elif kind == "movements":
        query, args, sort = MOVEMENTS + " WHERE occurred>=? AND occurred<?", [a,b], "occurred DESC,movement DESC"
    else:
        require(kind == "receivables", "Informe inválido.")
        query, args, sort = "SELECT * FROM ("+BALANCES+") WHERE balance>0", [], "balance DESC,id DESC"
    filtered = " FROM (" + query + ") WHERE instr(lower(client),lower(?)) OR instr(printf('PED-%04d',id),upper(?))"
    args.extend([q,q])
    return dict(items=r.rows("SELECT *"+filtered+" ORDER BY "+sort+" LIMIT 12 OFFSET ?",[*args,(page-1)*12]),
                total=r.sql("SELECT count(*)"+filtered,args).scalar_one())


def dashboard(r, start, end):
    result = finance(r,start,end)
    result["upcoming"] = listing(r,1,6,upcoming=True)
    result["activity"] = r.rows("""SELECT h.ord id,o.client,h.action,h.occurred FROM history h
        JOIN orders o ON o.id=h.ord ORDER BY h.occurred DESC,h.id DESC LIMIT 6""")
    anchor = date.fromisoformat(start)
    series = []
    for offset in range(-5,1):
        index = anchor.year*12 + anchor.month-1 + offset
        left = date(index//12,index%12+1,1)
        right = date((index+1)//12,(index+1)%12+1,1)
        point = r.one("""SELECT coalesce(sum(qty*price),0) sales,coalesce(sum(qty*cost),0) cost,
          coalesce(sum(qty*(price-cost)),0) profit FROM items JOIN orders ON orders.id=items.ord
          WHERE delivered>=? AND delivered<?""",[boundary(left.isoformat()),boundary(right.isoformat())])
        series.append(dict(month=left.isoformat()[:7],**point))
    return dict(result,series=series)
