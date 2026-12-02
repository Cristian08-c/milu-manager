# Fase 2.1 · Informe de correcciones de auditoría

El ZIP de referencia es la fase 2 con SHA-256 `f335507fd6d9a9cb63a29af988e38596565b97656550dcff3a00db319c1893df`. La auditoría externa le asignó 8,8/10. Antes de editar se reprodujeron en una base sintética la omisión de cambios del día y la excepción JSONDecodeError causada por un manifiesto truncado. El esquema sigue en milu_001. Los cambios afectan las copias, el mantenimiento exclusivo y la documentación de los contratos pendientes.

## Arranque, cierre y retención

Cada llamada a automatic consulta la última operación confirmada, examina las copias reconocidas y devuelve un resultado por grupo: creada, vigente, sin actividad o fallida. Un error de copia se registra en logs/backend.log y se comunica por el logger del servicio. El grupo semanal puede completarse aunque falle el diario. El servicio sigue atendiendo si su base está operativa. En fase 3 Ajustes deberá presentar el aviso y la fecha de la última copia realmente verificada.

La instantánea se toma con SQLite Online Backup y se cierra como archivo autónomo. Se comprueban integridad y claves foráneas. Cada generación tiene nombre propio, por ejemplo 2026-11-27_<identificador>.sqlite, y un manifiesto JSON con SHA-256, fecha y última operación. Los archivos se abren con creación exclusiva. El motor sincroniza el archivo SQLite, escribe y sincroniza el manifiesto, verifica la huella publicada y solo después retira las generaciones sustituidas. En POSIX también sincroniza los directorios. Una pareja parcial nunca sirve para restaurar. Después de un corte, la siguiente ejecución repara o depura esa pareja tras disponer de una generación válida. Los nombres por período usados por fase 2 se reconocen sin conversión previa.

Con nuevas operaciones se actualizan tanto la copia diaria como la semanal, aunque ya existan copias del período. Con la misma última operación y copias válidas, se reutiliza la generación disponible. Tras una pasada correcta se conserva una generación por período, hasta siete días y cuatro semanas con actividad. La retención se limita a nombres gestionados en sus dos carpetas reservadas. Las copias manuales, las previas a la restauración y los originales preservados se mantienen fuera de esa poda. Una comprobación lee el contenido de las copias retenidas para verificar sus huellas; el tiempo de arranque con copias grandes dependerá del disco.

## Recuperación operativa

Estos comandos son de mantenimiento técnico. Se debe cerrar el servicio y disponer del archivo de copia y su manifiesto con el mismo nombre base. Las rutas de ejemplo se sustituyen por las seleccionadas para el equipo. El bloqueo de instancia se adquiere antes de validar la fuente y se mantiene hasta finalizar la verificación.

```sh
python -m backend.milu backup --root /ruta/al/negocio --copy /ruta/externa/copia-nueva.sqlite
python -m backend.milu restore --root /ruta/al/negocio --copy /ruta/externa/copia-nueva.sqlite
```

Una copia manual exige destino libre, incluido el nombre del manifiesto y los auxiliares SQLite. Se rechazan la base activa, sus alias, las carpetas internas y las reservadas para la retención. Sin --copy el motor usa un nombre único bajo backups/. La restauración normal verifica una instantánea privada del origen, su manifiesto, última operación, versión, esquema, integridad y claves foráneas. Antes del reemplazo genera una copia de la principal. Si el almacenamiento impide hacer esa copia, la operación termina en ese punto.

**Si la principal está dañada o ausente**, utilizar directamente el modo de rescate. Este comando evita inicializar o abrir los originales mediante SQLite.

```sh
python -m backend.milu restore --recover-damaged --root /ruta/al/negocio --copy /ruta/externa/copia-nueva.sqlite
```

1. Se verifica la fuente en un archivo privado del mismo volumen del destino. Un origen ausente, dañado o incompatible se rechaza antes de mover los originales.
2. El motor crea una carpeta única bajo recuperacion/ y publica una marca persistente. Mueve allí milu.db y, si existen, milu.db-wal, milu.db-shm y milu.db-journal. La ausencia del principal permite preservar igualmente los auxiliares existentes.
3. Se instala la copia validada. Se compara la huella del destino, se reabre SQLite y se comprueban integridad, claves foráneas y versión. Solo entonces se retira la marca y el comando comunica el directorio de preservación.
4. Si se interrumpe el rescate, conservar dicha carpeta y data/restauracion-pendiente. Repetir el mismo comando con una copia que tenga la misma huella. El proceso continúa la preservación interrumpida y separa los archivos de un intento anterior si ya llegó a instalarse. Si la marca de una restauración ordinaria contiene un nombre de archivo, seleccionar esa copia previa de backups/ para recuperarla. Si también la principal está dañada, usar ese mismo archivo con --recover-damaged.

Una marca ilegible o la pérdida de la carpeta de rescate requiere revisión técnica. Borrar la marca manualmente elimina la protección de escritura. Guardar una copia en otro medio sigue siendo necesario frente a la pérdida del disco. La comprobación de fallos por procesos interrumpidos en Linux no sustituye un ensayo de corte eléctrico o de almacenamiento defectuoso en un equipo real.

## Evidencia

Se ejecutaron las **83 pruebas de fase 2 y 30 regresiones nuevas** en Linux x86_64, Python 3.14.10, SQLite 3.54.1, pytest 9.2.0 y Waitress 3.0.2. Los 113 casos pasaron, sin fallos ni omisiones. Las tres pruebas TCP usaron permiso de loopback. La prueba de arranque con manifiesto dañado lanzó el proceso real, comprobó una respuesta HTTP de sesión requerida, verificó el aviso en el log, detuvo el servicio y abrió la copia reparada. [Salida de pytest](resultados/pytest.txt) · [JUnit](resultados/pytest.xml)

| Hallazgo o riesgo | Comprobación ejecutada |
|---|---|
| Última copia dañada o incompleta | Siete variantes de daño, incluida ausencia de uno de los archivos, fecha inválida y discrepancia de operación. Recuperación desde el formato de fase 2 y arranque real con Waitress. |
| Cambios sucesivos por día y por semana | Dos actualizaciones el mismo día, nueva llamada sin cambios, cambio de día y semana en Bogotá. La prueba heredada de 35 fechas conserva siete diarias, cuatro semanales y una manual. |
| Interrupción de publicación | Procesos hijos terminaron antes de crear el manifiesto, después de escribirlo parcialmente y tras completar el par antes de la poda. Se comprobó la lectura de la generación anterior y la limpieza tras reintentar. |
| Fallo de escritura | Inyección de ENOSPC en las fases de datos y manifiesto, falta de permiso durante reparación y falta de espacio para la copia previa. Se verificaron por separado resultado, log y recuperación de los datos. |
| Principal dañada o ausente | CLI real con auxiliares sintéticos preservados byte por byte, principal ausente sin auxiliares y rechazo de fuente ausente o incompatible. |
| Fallo durante el rescate | Fallos al mover un auxiliar, instalar y verificar; terminación real de un hijo tras mover el primer original. Reapertura bloqueada, rechazo de otra copia y reintento desde la copia autorizada. |
| Destinos y exclusión | Archivo ocupado, manifiesto existente, enlace al archivo activo, rutas internas y bloqueo de una segunda instancia. |

La [matriz de los 85 escenarios](../fase-2/MATRIZ.md) conserva la evidencia previa y relaciona S05–S09 con las regresiones añadidas. El [contrato de integración](INTEGRACION.md) cubre pedidos, catálogo, finanzas, XLSX, Ajustes, la sesión de la WebView y la conexión futura del respaldo al cambio de día y a la reanudación del equipo.

## Reproducción y límites

Con las dependencias de backend/requirements-linux.lock instaladas, ejecutar desde Milu_Manager/ después de extraer el ZIP:

```sh
sha256sum -c SHA256SUMS
python -m pytest tests/backend -v -rs
python scripts/auditoria_fase2.py
```

Para un entorno Linux sin Internet se necesitan las ruedas correspondientes al lock. La versión fijada de Waitress estaba disponible en el directorio temporal de pruebas. No se añadieron dependencias. El generador verifica el inventario, los CRC y la igualdad con los archivos fuente. Una regeneración con evidencia distinta requiere un nombre o destino libre para conservar el entregable anterior.

La regresión visual de 118 recorridos y las mediciones de 50.000 pedidos son evidencia histórica de fase 2. Esta revisión no modificó el frontend ni repitió esos ensayos. Siguen pendientes la integración con pywebview/WebView2, el trabajador de respaldo en el ciclo del escritorio abierto varios días, las comprobaciones de Windows 11 en NTFS y medios externos y las pruebas del instalador. La auditoría no simula pérdida física de almacenamiento ni certifica durabilidad frente a fallos del controlador de disco.

## Git y archivos para el commit local

main apunta a `9cbd056e5a4242727e1b4ec6fe42d39f206862a8` y .git continúa montado en solo lectura. Frente a la entrega auditada se modificaron backend/milu/backups.py, store.py y __main__.py. Se añadieron backend/milu/instance.py y recovery.py, y tests/backend/test_auditoria_21.py. Se actualizaron scripts/auditoria_fase2.py, docs/fase-2/API.md, INFORME.md y MATRIZ.md, README.md, PROGRESO.md, docs/DECISIONES_DESARROLLO.md y docs/ESTADO.md. Los nuevos contratos, informe y salidas de pytest se encuentran bajo docs/fase-2.1/.

El commit manual desde 9cbd056 debe incluir también la fase 2 pendiente. Seleccionar backend/, tests/__init__.py, tests/backend/, scripts/auditoria_fase2.py, docs/fase-2/, docs/fase-2.1/, README.md, PROGRESO.md, docs/DECISIONES_DESARROLLO.md y docs/ESTADO.md. Los ZIP de auditoría se distribuyen desde docs/evidencia/, excluida de Git por el proyecto. La siguiente decisión corresponde a la revisión externa de 2.1 y la autorización expresa de fase 3.
