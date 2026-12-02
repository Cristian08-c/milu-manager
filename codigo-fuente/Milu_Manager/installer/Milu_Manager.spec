# Plantilla de empaquetado Windows x64. Ejecutar desde build.ps1.
from pathlib import Path
from PyInstaller.utils.hooks import collect_data_files, collect_dynamic_libs, collect_submodules, copy_metadata
root = Path(SPECPATH).resolve().parent
migrations = root / 'backend' / 'migrations'
datas = [(str(root / 'desktop' / 'Milu-Manager.html'), 'desktop'),
         (str(migrations / 'env.py'), 'migrations'),
         (str(migrations / 'versions' / 'v1.py'), 'migrations/versions'),
         (str(migrations / 'versions' / 'schema_v1.sql'), 'migrations/versions'),
         (str(root / 'frontend' / 'vendor' / 'LICENSE.txt'), 'licencias')]
datas += collect_data_files('webview') + collect_data_files('tzdata')
for package in ('pywebview','Flask','SQLAlchemy','alembic','waitress','XlsxWriter','tzdata','pythonnet'):
    datas += copy_metadata(package)
a = Analysis([str(root / 'desktop' / 'Milu_Manager.pyw')],
    pathex=[str(root / 'backend')], binaries=collect_dynamic_libs('webview'), datas=datas,
    hiddenimports=['webview.platforms.winforms','webview.platforms.edgechromium','clr','clr_loader',
                   'sqlalchemy.dialects.sqlite','alembic.ddl.sqlite','xlsxwriter','waitress.wasyncore'] + collect_submodules('clr_loader'),
    excludes=['PyQt5','PyQt6','PySide2','PySide6','gi','pytest','openpyxl','numpy','pandas','matplotlib','tkinter'],
    noarchive=False)
pyz = PYZ(a.pure)
exe = EXE(pyz,a.scripts,[],exclude_binaries=True,name='Milu_Manager',console=False,
          debug=False,strip=False,upx=False,icon=str(root / 'installer' / 'milu.ico'))
coll = COLLECT(exe,a.binaries,a.datas,strip=False,upx=False,name='Milu_Manager')
