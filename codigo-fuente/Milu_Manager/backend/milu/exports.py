"""Libros de consulta desde una sola transacción de lectura SQLite."""
from datetime import datetime
from decimal import Decimal
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from zoneinfo import ZoneInfo

from . import catalog, reports
from .domain import require
from .backups import sync_dir

KINDS = {"orders", "sales", "movements", "catalog", "all"}
ZONE = ZoneInfo("America/Bogota")


def write_book(repo, target, kind, start=None, end=None):
    import xlsxwriter
    require(kind in KINDS, "Informe inválido.")
    filtered = kind not in ("all","catalog")
    if filtered:
        a,b = reports.boundary(start),reports.boundary(end)
        require(a<b,"Período inválido.")
    args = [a,b] if filtered else []
    scope = (f"Desde {datetime.fromisoformat(start):%d/%m/%Y} hasta antes del {datetime.fromisoformat(end):%d/%m/%Y} · Bogotá"
             if filtered else "Catálogo completo" if kind=="catalog" else "Libro completo · todos los períodos")
    with xlsxwriter.Workbook(target, {"constant_memory":True,"strings_to_formulas":False,"strings_to_urls":False}) as book:
        title=book.add_format({"bold":True,"font_size":15,"font_color":"#59325D"})
        header=book.add_format({"bold":True,"bg_color":"#583656","font_color":"white"})
        date_fmt=book.add_format({"num_format":"dd/mm/yyyy"})
        peso=[book.add_format({"num_format":fmt}) for fmt in ('"COP $" #,##0','"COP $" #,##0.00')]
        def sheet(name, headings, rows, cash=(), dates=()):
            ws=book.add_worksheet(name)
            ws.write(0,0,name,title);ws.write_string(1,0,scope)
            ws.write_row(3,0,headings,header);ws.freeze_panes(4,0)
            ws.set_column(0,len(headings)-1,24)
            last=3
            for last,row in enumerate(rows,4):
                require(last<1048576,"El informe excede la capacidad de una hoja de Excel.")
                for col,value in enumerate(row):
                    if value is None: continue
                    if col in cash:
                        require(abs(value)<10**15,"El importe excede la precisión numérica de Excel.")
                        ws.write_number(last,col,Decimal(value)/100,peso[bool(value%100)])
                    elif col in dates:
                        dt=datetime.fromisoformat(value)
                        if dt.tzinfo: dt=dt.astimezone(ZONE).replace(tzinfo=None)
                        ws.write_datetime(last,col,dt,date_fmt)
                    elif isinstance(value,str):
                        require(len(value)<=32767,"Un texto excede el límite de Excel.")
                        ws.write_string(last,col,value)
                    else: ws.write_number(last,col,value)
            ws.autofilter(3,0,last,len(headings)-1)
        if kind in ("sales","movements","all"):
            # El consolidado obtiene sus extremos de los datos históricos.
            bounds=repo.one("""SELECT min(ts) first,max(ts) last FROM (
                SELECT delivered ts FROM orders WHERE delivered IS NOT NULL UNION ALL SELECT occurred FROM movements)""")
            if filtered or bounds["first"]:
                from datetime import timedelta
                first=start if filtered else datetime.fromisoformat(bounds["first"]).astimezone(ZONE).date().isoformat()
                last=end if filtered else (datetime.fromisoformat(bounds["last"]).astimezone(ZONE).date()+timedelta(days=1)).isoformat()
                report=reports.finance(repo,first,last)["period"]
            else:
                report=dict.fromkeys(("sales","cost","profit","incoming","outgoing","net"),0)
            names={"sales":"Ventas por entrega real","cost":"Costos reconocidos","profit":"Utilidad realizada",
                   "incoming":"Abonos por movimiento","outgoing":"Devoluciones por movimiento","net":"Flujo neto"}
            keys=list(names) if kind=="all" else list(names)[:3] if kind=="sales" else list(names)[3:]
            sheet("Totales",["Indicador","Importe COP"],((names[k],report[k]) for k in keys),(1,))
        if kind in ("orders","all"):
            where=" WHERE scheduled>=? AND scheduled<?" if filtered else ""
            dates=[start,end] if filtered else []
            sheet("Pedidos",["Pedido","Cliente","Teléfono","Fecha programada","Estado","Total COP","Abonos netos COP","Saldo COP","Notas"],
                repo.sql("""SELECT printf('PED-%04d',id),client,phone,scheduled,state,total,paid,
                CASE WHEN cancelled IS NULL THEN total-paid ELSE 0 END,notes FROM
                (SELECT o.*,(SELECT sum(qty*price) FROM items WHERE ord=o.id) total,
                coalesce((SELECT sum(amount) FROM movements WHERE ord=o.id),0) paid FROM orders o)"""+where+" ORDER BY id",dates),(5,6,7),(3,))
            sheet("Detalle de pedidos",["Pedido","Producto histórico","Sabor","Unidad","Cantidad","Precio unitario COP","Costo unitario COP","Toppings históricos"],
                repo.sql("""SELECT printf('PED-%04d',o.id),product_name,flavor_name,unit,qty,price,cost,
                (SELECT group_concat(name,', ') FROM extras WHERE item=i.id) FROM items i JOIN orders o ON o.id=i.ord"""+where+" ORDER BY o.id,position",dates),(5,6))
        if kind in ("sales","all"):
            sheet("Ventas y utilidad",["Pedido","Cliente","Entrega real","Venta COP","Costo COP","Utilidad COP"],
                  repo.sql(reports.SALES+(" WHERE delivered>=? AND delivered<?" if filtered else " WHERE delivered IS NOT NULL")+" GROUP BY o.id ORDER BY delivered,o.id",args),(3,4,5),(2,))
        if kind in ("movements","all"):
            sheet("Abonos y devoluciones",["Pedido","Cliente","Movimiento","Fecha movimiento","Método histórico","Tipo","Importe COP","Movimiento original"],
                repo.sql(reports.MOVEMENTS+(" WHERE occurred>=? AND occurred<?" if filtered else "")+" ORDER BY occurred,m.id",args),(6,),(3,))
        if kind in ("catalog","all"):
            sheet("Productos",["Producto","Unidad comercial","Activo"],repo.sql("SELECT name,unit,active FROM products ORDER BY id"))
            sheet("Sabores",["Sabor","Activo"],repo.sql("SELECT name,active FROM flavors ORDER BY id"))
            rate=catalog.rate(repo)
            rows=repo.sql("""SELECT p.name,f.name,v.active,x.version,x.labor,x.indirect,x.base,x.manual FROM variants v
                JOIN products p ON p.id=v.product JOIN flavors f ON f.id=v.flavor LEFT JOIN recipes x ON x.id=
                (SELECT max(id) FROM recipes WHERE variant=v.id) ORDER BY v.id""")
            sheet("Variantes y costos",["Producto","Sabor","Activa","Receta vigente","Mano de obra COP","Indirectos COP","Costo base COP","Manual COP","Sugerido COP"],
                 ((*r,catalog.unit_price(r[6],0,None,rate) if r[6] is not None else None) for r in rows),(4,5,6,7,8))
            sheet("Ingredientes",["Producto","Sabor","Versión","Ingrediente","Cantidad","Unidad usada","Unidad comprada","Precio compra COP","Costo COP"],
                repo.sql("""SELECT p.name,f.name,x.version,i.name,cast(i.qty as real),i.used,i.bought,i.price,i.cost FROM ingredients i
                JOIN recipes x ON x.id=i.recipe JOIN variants v ON v.id=x.variant JOIN products p ON p.id=v.product JOIN flavors f ON f.id=v.flavor
                WHERE x.id=(SELECT max(id) FROM recipes WHERE variant=v.id) ORDER BY v.id,i.position"""),(7,8))
            sheet("Toppings",["Topping","Costo universal COP","Activo"],repo.sql("SELECT name,cost,active FROM toppings ORDER BY id"),(1,))
            sheet("Excepciones",["Producto","Topping","Disponible","Costo personalizado COP"],repo.sql("""SELECT p.name,t.name,o.available,o.cost
                 FROM overrides o JOIN products p ON p.id=o.product JOIN toppings t ON t.id=o.topping ORDER BY p.id,t.id"""),(3,))


def export(db, destination, kind, start, end, replace=False):
    target=Path(destination)
    require(target.suffix.lower()==".xlsx","Selecciona un archivo .xlsx.")
    require(not target.resolve().is_relative_to(db.root),"Selecciona un destino fuera de los datos internos.")
    with NamedTemporaryFile(dir=target.parent,suffix=".xlsx",delete=False) as tmp:
        staged=Path(tmp.name)
    try:
        db.read(lambda repo:write_book(repo,staged,kind,start,end))
        with staged.open("rb+") as stream: os.fsync(stream.fileno())
        if replace: os.replace(staged,target)
        else: os.link(staged,target)
        sync_dir(target.parent)
    finally:
        staged.unlink(missing_ok=True)
