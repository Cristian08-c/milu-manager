"""Bloqueo de instancia compartido por el servicio y el mantenimiento."""
from contextlib import contextmanager
import os

class InstanceBusy(OSError):
    pass

@contextmanager
def exclusive(root):
    root.mkdir(exist_ok=True,parents=True)
    with (root/"instance.lock").open("a+b") as lock:
        if os.name=="nt":
            import msvcrt
            if not lock.tell(): lock.write(b"0");lock.flush()
            lock.seek(0)
            try:
                msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
            except PermissionError as exc:
                raise InstanceBusy("Otra instancia está usando estos datos.") from exc
        else:
            import fcntl
            try:
                fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError as exc:
                raise InstanceBusy("Otra instancia está usando estos datos.") from exc
        yield

