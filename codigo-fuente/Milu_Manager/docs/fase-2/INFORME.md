# Fase 2 · Informe técnico para auditoría

**Antecedente de la entrega 2.1.** La política vigente de copias y rescate y el generador del nuevo ZIP figuran en el [informe de correcciones](../fase-2.1/INFORME.md). Para reproducir el ZIP histórico de fase 2 se debe usar su propia extracción.

El motor abre una base vacía, migra su esquema y conserva pedidos, catálogo, abonos y borradores al reabrirla. La fase 1.1 continúa como prototipo independiente. El 27 de noviembre se verificaron en Linux la sesión HTTP con Waitress 3.0.2, el arranque y cierre del servicio y la liberación del bloqueo de instancia. La entrega queda disponible para auditoría técnica externa.

## Estructura y modelo

| Ubicación | Responsabilidad |
|---|---|
| backend/milu/domain.py, models.py | Validación estricta, cantidades decimales, conversiones, redondeo por ingrediente y unidad final, recargo, precio manual y estado financiero derivado. |
| backend/milu/store.py, backups.py | SQLAlchemy Core, repositorio parametrizado, unidad de trabajo, migración, idempotencia, copia online y restauración. |
| backend/milu/catalog.py, configuration.py | Catálogos, desactivación, nueva versión de receta, excepciones por producto y preferencias. |
| backend/milu/orders.py, reports.py | Cotizaciones, snapshots, historial, borradores, transiciones, conteos y agregados. |
| backend/milu/api.py, __main__.py | Contratos Flask, errores, sesión en memoria, bloqueo de instancia, arranque Waitress y mantenimiento local. |
| backend/migrations | Migración Alembic milu_001 y esquema SQL versionado. |
| tests/backend | Pruebas de dominio, integración, API, recuperación, concurrencia y programa de medición. |
| docs/fase-2/resultados | Salida pytest, informe JUnit, regresión visual y mediciones sintéticas. |

El DDL de la migración es el modelo físico definitivo de esta entrega. Sus 16 tablas de negocio usan SQLite STRICT, además de alembic_version. Los alias físicos y decisiones frente al modelo lógico de 03 son los siguientes.

- products y flavors identifican variants por pareja única. recipes se versiona por variante. La versión máxima identifica la vigente. ingredients conserva posición y desglose por versión. toppings y overrides configuran la regla universal, el valor especial y el bloqueo.
- orders usa INTEGER PRIMARY KEY AUTOINCREMENT. La asignación transaccional de SQLite y el formato PED- con al menos cuatro dígitos implementan la secuencia pública. items conserva identidad, posición, receta y snapshots unitarios. extras conserva origen y costo efectivos. Los totales de línea se derivan de cantidad y valores unitarios.
- payment_methods se puede desactivar. movements enlaza cada devolución con un único abono original. Restricciones y triggers validan signo, método, pedido, valor y correspondencia. history conserva estados antes/después y la operación. operations registra huella y recibo dentro de la misma transacción. drafts identifica el nuevo pedido o la edición y conserva payload y revisión. settings guarda preferencias locales.
- BEGIN IMMEDIATE serializa las escrituras antes de comprobar el saldo y la revisión. WAL, foreign_keys, synchronous FULL y busy_timeout se configuran en la capa de almacenamiento. Las consultas compuestas leen una instantánea. El dinero se calcula con Decimal y se almacena en enteros de 64 bits. Los agregados SQL conservan el límite de representación de SQLite.
- El registro, la entrega y la caja tienen instantes UTC independientes. Los períodos financieros se convierten desde Bogotá. En el ejemplo de prueba de medianoche una entrega a las 04:59 UTC todavía pertenece al día anterior en Colombia.
- Cada respaldo consta de archivo .sqlite y manifiesto .json con fecha, última operación y SHA-256. El manifiesto permite detectar alteraciones accidentales. La restauración verifica esquema, integridad, claves foráneas y manifiesto antes de aplicar el reemplazo con la API transaccional de SQLite. Conserva una copia previa. En arranque y cierre del servidor se consideran las copias automáticas cuando hubo actividad. Se conservan siete diarias y cuatro semanales. Las copias manuales y previas quedan fuera de esa rotación.

[DDL completo](../../backend/migrations/versions/schema_v1.sql) · [Contrato HTTP](API.md) · [Trazabilidad de los 85 casos](MATRIZ.md)

## Ejecución y reproducción

Desde la raíz, usar Python con las dependencias de backend/requirements.txt. El entorno ensayado fue Python 3.14.10 en Linux, con SQLite 3.54.1. SQLite debe admitir tablas STRICT. Para aprovisionar un entorno sin red se necesita un directorio de ruedas compatibles, incluida Waitress. En Windows se requiere una fuente de zonas IANA, cubierta por tzdata en los requisitos.

```sh
python -m pip install --no-index --find-links /ruta/a/ruedas -r backend/requirements-linux.lock
python -m backend.milu init --root /tmp/milu-evaluacion
python -m backend.milu serve --root /tmp/milu-evaluacion
```

El servidor usa un socket reservado en 127.0.0.1 con puerto dinámico y secretos internos por ejecución. El comando serve requiere Waitress. En esta fase el cliente de pruebas establece el intercambio de credenciales en memoria. Para el cliente final, el arranque y el traspaso al WebView corresponden a la integración posterior. No se imprime el secreto. Los comandos de mantenimiento requieren que el servicio esté cerrado.

```sh
python -m backend.milu backup --root /tmp/milu-evaluacion
python -m backend.milu restore --root /tmp/milu-evaluacion --copy /ruta/a/copia.sqlite
python -m pytest tests/backend -v -rs
python -m tests.backend.medir
```

Usar un directorio de evaluación propio. Para transportar una copia se deben conservar juntos el archivo .sqlite y su .json. La ruta normal de datos es %LOCALAPPDATA%/MiluManager/data/milu.db en Windows. El archivo de bloqueo y los logs viven bajo la raíz de datos. Las pruebas crean raíces temporales independientes y nunca abren el maestro del negocio.

## Resultados y límites

La salida de pytest identifica cada prueba aprobada o saltada. Se ejecutó la regresión de interfaz sobre una copia temporal del HTML de fase 1.1 y sus guiones, en Firefox headless. Se conservaron los resultados por recorrido. El prototipo aprobado sigue funcionando con sus ejemplos. Esa regresión todavía no constituye una prueba de integración frontend/backend.

La medición usa 100, 5.000 y 50.000 pedidos. La carga masiva es una fixture SQL separada, con dos líneas y dos abonos por pedido salvo el primero. Alterna entregados y activos. Para medir escrituras reales se crean otros veinte pedidos con cotización, anticipo, historial e idempotencia por los servicios. Se toman veinte muestras de cada operación y se informa mediana y percentil 95 observado. El informe financiero incluye agregados por producto, método y estado programado. El JSON conserva plataforma, CPU, SQLite, tamaño final de archivo, CPU de proceso durante las operaciones, RSS máximo acumulado del proceso de ensayo y plan de consulta. Estas mediciones excluyen HTTP real, WebView y tiempo de interacción de usuario.

[Mediciones por tamaño y plan de índices](resultados/rendimiento.json) · [Pruebas del motor](resultados/pytest.txt) · [Regresión del prototipo](resultados/regresion-visual.json)

## Verificación de cierre · 27 de noviembre de 2026

Se ejecutaron **83 casos de pytest**, todos aprobados, en Linux x86_64, Python 3.14.10 y SQLite 3.54.1. La primera evidencia guardada al interrumpirse la sesión registraba 62 aprobados y una omisión. Las pruebas nuevas incluyen el registro de un pedido que falla después de la cabecera o la primera línea, recibos y borradores después de un reintento, un lector que mantiene abierto el WAL durante el respaldo, rechazo de esquemas incompatibles y una restauración cuyo intento de recuperación también falla. Los permisos de loopback se habilitaron para la prueba de transporte. La prueba de proceso usó la ruta de arranque real del CLI, comprobó el rechazo sin sesión, el bloqueo de una segunda instancia, la salida con SIGINT y la reapertura de los datos. [Salida final](resultados/cierre.txt) · [JUnit final](resultados/cierre.xml)

La suite visual recibida registra **118 recorridos aprobados**. Se cotejaron sus resultados con los del ZIP de 112 capturas de fase 1.1 y se comprobó que el HTML y los guiones coinciden con la etiqueta Git aprobada. Los recorridos corresponden al prototipo en Firefox. Se conservaron sus evidencias y se incluye en el paquete el HTML necesario para reproducirlos.

### Medición final con datos sintéticos

Percentiles 95 en milisegundos, veinte muestras por operación. Equipo Intel i5-12500H, SQLite local en Linux. El tamaño indicado es el inicial para las lecturas. En cada tamaño se crean veinte pedidos adicionales durante la prueba de escritura.

| Pedidos | Página de 25 | Búsqueda | Informe financiero | Alta con anticipo |
|---:|---:|---:|---:|---:|
| 100 | 0,483 | 0,429 | 0,894 | 1,892 |
| 5.000 | 0,607 | 1,136 | 13,300 | 2,830 |
| 50.000 | 0,700 | 9,944 | 138,862 | 6,398 |

El plan de entrega por período utilizó los índices delivered_orders y order_lines. Los JSON registran también p50, CPU, RSS y tamaño del archivo principal. Los objetivos de arranque, memoria conjunta y navegación de Windows se evalúan con el escritorio integrado. [Mediciones de cierre](resultados/rendimiento-cierre.json) · [Mediciones anteriores](resultados/rendimiento.json)

### Recuperación y límites

Durante una restauración se conserva el nombre de la copia previa en data/restauracion-pendiente. Una interrupción o fallo que impida verificar también la recuperación bloquea el inicio y las escrituras. Con la instancia cerrada, leer ese nombre y ejecutar el comando restore documentado arriba con el archivo correspondiente de backups/. Mantener juntos la copia previa y su manifiesto. El motor valida ambos y retira la marca después de verificar el destino. La pérdida física del disco o el daño simultáneo de todas las copias siguen siendo límites de recuperación.

La rueda de Waitress 3.0.2 se descargó de PyPI para esta evaluación y se instaló temporalmente. En un entorno nuevo hay que aprovisionar las dependencias fijadas, o llevar las ruedas para la instalación offline. La ejecución normal es local. Quedan para sus fases el traspaso de sesión a WebView2, la UI conectada, exportaciones XLSX, DPI nativo, instalador y ensayos en Windows 11 x64. También se mantiene pendiente la validación de las dependencias de frontend Vite, Tailwind CSS, shadcn/ui, Lucide y Recharts. La rotación se probó con reloj controlado en 35 fechas. Un proceso abierto ininterrumpidamente durante varios días solo evalúa las copias al abrir y cerrar en esta fase.

### Archivos y punto de restauración

El trabajo de fase 2 se basa en main en el commit 9cbd056 (etiqueta fase-1.1). El montaje de .git se verificó de solo lectura. Queda pendiente un commit local desde ese punto con backend/, tests/__init__.py, tests/backend/, scripts/auditoria_fase2.py, docs/fase-2/, README.md, PROGRESO.md, docs/ESTADO.md y docs/DECISIONES_DESARROLLO.md. El ZIP en docs/evidencia/ es un entregable local excluido de Git según .gitignore. Los datos de demostración, la interfaz aprobada, los originales de referencia y el logo conservan su estado previo. El siguiente hito requiere aprobación explícita.

### Reproducción del paquete técnico

Desde la raíz del proyecto, `python scripts/auditoria_fase2.py` construye el ZIP bajo docs/evidencia/ y comprueba los archivos contra el manifiesto y los originales. Después de extraer el ZIP, ingresar a Milu_Manager/ y ejecutar `sha256sum -c SHA256SUMS`. Reproducir los casos con `python -m pytest tests/backend -v -rs` y las mediciones con `python -m tests.backend.medir`. Para repetir por separado los recorridos del prototipo, usar Linux con Firefox headless y ejecutar `python tests/ui/capturar.py`. Los requisitos de la interfaz de producción e instalación se verifican en los hitos posteriores.
