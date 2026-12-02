from pathlib import Path
from sqlite3 import complete_statement
from alembic import op

revision = "milu_001"
down_revision = None

def upgrade():
    source = Path(__file__).with_name("schema_v1.sql").read_text(encoding="utf-8")
    statement = ""
    for line in source.splitlines(keepends=True):
        statement += line
        if complete_statement(statement):
            op.get_bind().exec_driver_sql(statement.strip())
            statement = ""
    if statement.strip():
        raise RuntimeError("Migración SQL incompleta.")

def downgrade():
    raise RuntimeError("La reversión del esquema inicial requiere restaurar la copia previa.")
