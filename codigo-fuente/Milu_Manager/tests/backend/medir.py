"""Ejecutar desde la raíz con python -m tests.backend.medir (Linux)."""
import json
import platform
import resource
import sqlite3
import statistics
import tempfile
import time
from pathlib import Path
from tests.backend.test_motor import Kitchen
from backend.milu.reports import listing, finance

def measure(fn):
    ms=[]
    for _ in range(20):
        t=time.perf_counter_ns()
        fn()
        ms.append((time.perf_counter_ns()-t)/1000000)
    return dict(p50_ms=round(statistics.median(ms),3),p95_ms=round(sorted(ms)[18],3))

def run(n):
    with tempfile.TemporaryDirectory() as root:
        k=Kitchen(root)
        oid=k.order("10000")
        with k.db.engine.begin() as conn:
            conn.exec_driver_sql("BEGIN IMMEDIATE")
            conn.exec_driver_sql("CREATE TEMP TABLE nums(n INTEGER PRIMARY KEY)")
            conn.exec_driver_sql("WITH RECURSIVE s(i) AS (SELECT 2 UNION ALL SELECT i+1 FROM s WHERE i<?) INSERT INTO nums SELECT i FROM s",(n,))
            conn.exec_driver_sql("""INSERT INTO orders SELECT n,'Ejemplo '||n,'','','2026-10-10T12:00:00+00:00','2026-10-20',
                CASE WHEN n%2=0 THEN '2026-10-20T12:00:00+00:00' END,NULL,
                CASE WHEN n%2=0 THEN 'Entregado' ELSE 'Pendiente' END,1 FROM nums""")
            conn.exec_driver_sql("""INSERT INTO items(ord,variant,recipe,product_name,flavor_name,unit,qty,base,rate,cost,price)
                SELECT n,1,1,'Ponqué','Vainilla','docena',qty,4000000,'35',4000000,5400000 FROM nums
                CROSS JOIN (SELECT 1 qty UNION ALL SELECT 2)""")
            conn.exec_driver_sql("""INSERT INTO movements(ord,amount,method,name,occurred,token)
                SELECT n,val,1,'Efectivo','2026-10-15T12:00:00+00:00',(SELECT token FROM operations LIMIT 1)
                FROM nums CROSS JOIN (SELECT 500000 val UNION ALL SELECT 1000000)""")
        result=dict(orders=n,lines=2*n-1,movements=2*n-1)
        cpu=time.process_time()
        result["page"]=measure(lambda:k.db.read(lambda r:listing(r,2,25)))
        result["search"]=measure(lambda:k.db.read(lambda r:listing(r,q=str(n-1))))
        result["finance"]=measure(lambda:k.db.read(lambda r:finance(r,"2026-10-01","2026-11-01")))
        result["write_order"]=measure(lambda:k.order("100"))
        result["plan"]=k.db.read(lambda r:r.rows("EXPLAIN QUERY PLAN SELECT i.qty*i.price FROM orders o JOIN items i ON i.ord=o.id WHERE o.delivered>=? AND o.delivered<?",["2026-10","2026-11"]))
        result["cpu_seconds_80_operations"]=round(time.process_time()-cpu,3)
        result["database_bytes_after_writes"]=k.db.path.stat().st_size
        result["process_peak_rss_kib"]=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return result

if __name__=="__main__":
    print(json.dumps(dict(system=platform.platform(),python=platform.python_version(),sqlite=sqlite3.sqlite_version,
         cpu=next((s.split(":",1)[1].strip() for s in Path("/proc/cpuinfo").read_text().splitlines() if s.startswith("model name")),""),
         runs=[run(n) for n in (100,5000,50000)]),indent=2))
