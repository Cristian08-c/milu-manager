import tempfile,subprocess,socket,sys,runpy
from pathlib import Path

service=runpy.run_path('desktop/Milu_Manager.pyw')['service']
with tempfile.TemporaryDirectory() as temp:
    for pass_no in [1,2]:
        with service(Path(temp)/'datos') as (origin,secret):
            profile=Path(temp)/('profile'+str(pass_no));profile.mkdir()
            with socket.socket() as sock:
                sock.bind(('127.0.0.1',0));remote=sock.getsockname()[1]
            browser=subprocess.Popen(['firefox','--headless','--no-remote','--profile',str(profile),'--remote-debugging-port',str(remote),'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            try:subprocess.run(['node','tests/ui/escritorio_3a.mjs',str(remote),origin,secret,str(pass_no)],check=True,timeout=50)
            finally:browser.terminate();browser.wait(timeout=10)
