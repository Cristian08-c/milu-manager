"""Regresiones de la estabilización posterior a la revisión visual."""
import logging
import sqlite3
from contextlib import closing
import pytest
from backend.milu import backups, intents
from backend.milu.desktop_files import DesktopFiles
from backend.milu.domain import Invalid
from backend.milu.store import Database, restore


def make(root):
    db = Database(root)
    db.initialize()
    db.write('settings', {}, 'inicial', lambda r, ts: {'ok': True})
    return db


def test_copias_aplazadas_con_intencion(tmp_path):
    db = make(tmp_path / 'datos')
    logger = logging.getLogger(__name__)
    assert set(backups.automatic(db, logger).values()) == {'creada'}
    previous = set((db.root / 'backups').rglob('*.sqlite'))
    assert len(previous) == 2
    body = {'order': 1, 'amount': '1000', 'method': 1, 'revision': 1}
    intent = dict(action='pay', body=body, key='cobro')
    intents.change(db, intent)
    # Simula un recibo persistido cuya respuesta aún no ha llegado a la UI.
    db.write('pay', body, 'cobro', lambda r, ts: {'id': 1})
    assert set(backups.automatic(db, logger).values()) == {'aplazada'}
    assert set((db.root / 'backups').rglob('*.sqlite')) == previous
    manual = tmp_path / 'manual.sqlite'
    with pytest.raises(Invalid, match='pendiente'):
        db.backup(manual)
    assert not manual.exists() and not manual.with_suffix('.json').exists()
    intents.change(db, {'key':'cobro'}, release=True)
    assert set(backups.automatic(db, logger).values()) == {'creada'}
    latest = set((db.root / 'backups').rglob('*.sqlite'))
    assert len(latest) == 2 and not previous & latest
    for copy in latest:
        with closing(sqlite3.connect(copy)) as conn:
            assert not conn.execute("SELECT 1 FROM settings WHERE key='_desktop_financial_intent'").fetchone()
        backups.validate(copy)
    restore(db, next(iter(latest)))


@pytest.mark.parametrize('value', ['{', '[]', '42', '"relativa"', 'true'])
def test_config_externa_danada_permite_reparacion(tmp_path, value):
    db = make(tmp_path / 'datos')
    folder = tmp_path / 'externa'; folder.mkdir()
    files = DesktopFiles(db, lambda purpose: folder)
    files.config.write_text(value, encoding='utf-8')
    files.automatic(logging.getLogger(__name__))
    status = files.status()
    assert status['invalid_location'] and status['groups']['externa'] == 'fallida'
    assert status['warnings'] and not status['location']
    assert files.perform('clear', {})['ok']
    assert not files.status()['invalid_location']
    selection = files.perform('select', {'purpose':'folder'})
    files.perform('folder', {'selection':selection['selection']})
    assert files.status()['location'] == str(folder)
    files.automatic(logging.getLogger(__name__))
    assert files.status()['groups']['externa diarias'] == 'creada'
