import tempfile,subprocess,socket,sys,runpy
from pathlib import Path

service=runpy.run_path('desktop/Milu_Manager.pyw')['service']
with tempfile.TemporaryDirectory() as temp:
    from tests.backend.test_motor import Kitchen
    from backend.milu.configuration import configure
    kitchen = Kitchen(Path(temp)/'datos')
    kitchen.cmd("products", dict(name="Torta de ensayo",unit="unidad"))
    kitchen.cmd("variants", dict(product=2,flavor=1))
    kitchen.cmd("recipes", dict(variant=2,labor="12000",indirect="4000",ingredients=[
        dict(name="Cacao de prueba",qty="250",used="g",bought="kg",price="40000")]))
    kitchen.db.write("settings", {}, "fixture", lambda r,ts:configure(r,dict(setup_completed="true")))
    for pass_no in [1,2,3]:
        with service(Path(temp)/'datos') as (origin,secret):
            profile=Path(temp)/('profile'+str(pass_no));profile.mkdir()
            with socket.socket() as sock:
                sock.bind(('127.0.0.1',0));remote=sock.getsockname()[1]
            browser=subprocess.Popen(['firefox','--headless','--no-remote','--profile',str(profile),'--remote-debugging-port',str(remote),'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            try:subprocess.run(['node','tests/ui/pedidos_3b.mjs',str(remote),origin,secret,str(pass_no)],check=True,timeout=50)
            finally:browser.terminate();browser.wait(timeout=10)
