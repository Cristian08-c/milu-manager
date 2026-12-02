from datetime import datetime
import logging
from pathlib import Path
import sqlite3
from zipfile import ZipFile

import pytest

from backend.milu import exports, intents, reports
from backend.milu.api import application
from backend.milu.desktop_files import DesktopFiles
from backend.milu.domain import Invalid
from backend.milu.store import Database, restore
from tests.backend.test_motor import Kitchen


def scenario(root):
    k=Kitchen(root)
    k.time="2026-11-01T04:59:59.000000+00:00"
    sold=k.order("15000.50")
    cancelled=k.order("18000")
    k.time="2026-11-01T05:00:00.000000+00:00"
    k.cmd("deliver",dict(order=sold,revision=1))
    k.cmd("cancel",dict(order=cancelled,revision=1,refunded=True))
    return k


def test_periodos_contra_sqlite(tmp_path):
    k=scenario(tmp_path)
    def report(first,last):
        summary=k.db.read(lambda r:reports.dashboard(r,first,last))
        assert summary["period"]==k.db.read(lambda r:reports.finance(r,first,last))["period"]
        return summary
    octo=report("2026-10-01","2026-11-01")
    nov=report("2026-11-01","2026-12-01")
    assert octo["period"]["sales"]==0 and octo["period"]["net"]==3300050
    assert nov["period"]==dict(sales=5400000,cost=4000000,profit=1400000,incoming=0,outgoing=-1800000,net=-1800000)
    with sqlite3.connect(k.db.path) as conn:
        assert nov["period"]["sales"]==conn.execute("SELECT sum(price*qty) FROM items WHERE ord=1").fetchone()[0]
    assert nov["global"]==octo["global"]==dict(active=0,receivable=3899950)
    assert nov["series"][-1]["profit"]==1400000 and len(nov["activity"])==4
    debt=k.db.read(lambda r:reports.details(r,"receivables","2026-10-01","2026-11-01",1))
    assert debt["items"][0]["balance"]==3899950


@pytest.mark.parametrize("kind", sorted(exports.KINDS))
def test_xlsx_independiente(tmp_path,kind):
    from openpyxl import load_workbook
    k=scenario(tmp_path/"datos")
    k.cmd("products",dict(name="=1+1",unit="unidad"))
    file=tmp_path/(kind+".xlsx")
    start,end=("2026-12-01","2027-01-01") if kind=="orders" else ("2026-11-01","2026-12-01")
    exports.export(k.db,file,kind,start,end)
    with ZipFile(file) as archive:
        assert archive.testzip() is None and not any("vba" in s.lower() for s in archive.namelist())
    book=load_workbook(file)
    if kind in ("sales","all"):
        row=book["Ventas y utilidad"][5]
        assert [c.value for c in row[2:]]==[datetime(2026,11,1),54000,40000,14000]
        assert book["Totales"]["B5"].value==54000
    if kind in ("orders","all"):
        assert book["Pedidos"]["H5"].value==38999.5
        assert book["Pedidos"]["D5"].value==datetime(2026,12,1)
        assert book["Detalle de pedidos"]["B5"].value=="Ponqué"
    if kind in ("movements","all"):
        rows=list(book["Abonos y devoluciones"].values)[4:]
        assert rows[-1][5:]==("Devolución",-18000,2)
        assert len(rows)==(3 if kind=="all" else 1)
    if kind in ("catalog","all"):
        assert book["Productos"]["A6"].data_type=="s" and book["Productos"]["A6"].value=="=1+1"
        assert book["Variantes y costos"]["I5"].value==54000
    book.close()


def test_restauracion_y_archivos(tmp_path):
    k=scenario(tmp_path/"datos")
    copy=tmp_path/"respaldo.sqlite"
    folder=tmp_path/"externa";folder.mkdir()
    choices=dict(manual=copy,source=copy,folder=folder)
    files=DesktopFiles(k.db,lambda p:choices[p])
    def perform(p,**kwargs):
        return files.perform(p,dict(selection=files.select(p)["selection"],**kwargs))
    perform("manual")
    perform("folder")
    files.automatic(logging.getLogger(__name__))
    assert files.status()["groups"]["externa diarias"]=="creada"
    assert len(list(folder.rglob("*.sqlite")))==2
    data=dict(key="cobro",action="pay",body=dict(order=1,revision=2,amount="500",method=1))
    intents.change(k.db,data)
    with pytest.raises(Invalid,match="pendiente"): perform("source",confirmed=True)
    k.cmd("pay",data["body"],"cobro")
    intents.change(k.db,{"key":"cobro"},release=True)
    result=perform("source",confirmed=True)
    assert (k.db.root/"backups"/result["previous"]).is_file()
    reopened=Database(k.db.root);reopened.initialize()
    assert reopened.read(lambda r:r.sql("SELECT count(*) FROM movements").scalar_one())==3
    with pytest.raises(FileExistsError):perform("manual")
    missing=tmp_path/"ausente"
    files.config.write_text('"'+str(missing)+'"')
    files.automatic(logging.getLogger(__name__))
    assert files.status()["groups"]["externa"]=="fallida"
