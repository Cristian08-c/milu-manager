# Fase 2.1 · Correcciones entregadas para auditoría

El backend pasó 113 pruebas en Linux, incluidas 30 regresiones nuevas de publicación, retención y rescate. La autorización de fase 3 está pendiente. [Informe técnico](docs/fase-2.1/INFORME.md) · [Contratos pendientes](docs/fase-2.1/INTEGRACION.md) · [ZIP de fase 2.1](docs/evidencia/Milu-Manager_Fase-2.1_Auditoria-Tecnica.zip)

# Fase 2 · Entrega para auditoría técnica, 27 de noviembre de 2026

83 pruebas del motor aprobadas, matriz de 85 escenarios y medición hasta 50.000 pedidos. El historial de esta página conserva las evidencias previas al corte y su reanudación. [Informe técnico](docs/fase-2/INFORME.md) · [Paquete de auditoría](docs/evidencia/Milu-Manager_Fase-2_Auditoria-Tecnica.zip)

## Antecedente · Fase 1.1

**26 de noviembre de 2026 · Refinamiento visual terminado y pendiente de aprobación.** La auditoría externa de las 44 capturas de la fase 1 calificó el prototipo con 8,4/10 y aprobó la dirección artística. Esta entrega conserva la marca, la paleta y las cinco secciones. La valoración corresponde a la entrega anterior.

[Abrir el prototipo local](prototipo/Milu-Manager.html) · [Descargar el ZIP de auditoría](docs/evidencia/Milu-Manager_Fase-1.1_Capturas.zip) · [Consultar los resultados de las pruebas](docs/evidencia/fase-1.1/resultados.json)

## Cambios que se pueden revisar

| Área | Qué cambió |
|---|---|
| Recetas | Cada ingrediente ocupa una fila editable con cantidad, unidades de uso y compra, precio y costo calculado. La tabla tiene desplazamiento propio y encabezados fijos. Al agregar una fila, el foco pasa al nombre. Una combinación incompatible se indica en la misma fila. El panel lateral mantiene visibles costo, precio y utilidad al recorrer el formulario. |
| Pedidos | Un solo selector busca por producto o sabor, admite búsquedas sin tildes y permite elegir con flechas e Intro o cerrar con Escape. El pedido conserva su resumen lateral. El indicador distingue un formulario sin cambios, un borrador guardado y uno recuperado. La lista permite continuar el borrador nuevo. |
| Gestión desde la ficha | La revisión de edición muestra el total anterior, las líneas propuestas, los abonos y el saldo resultante. Cada confirmación de abono, entrega y cancelación identifica la acción. Cancelar exige reconocer la devolución completa si hubo pagos. Descartar el borrador, cambiar de escenario y simular una restauración tienen confirmaciones diferenciadas. |
| Fechas, cifras e idioma | Fechas de pedidos en día/mes/año, punto de miles, coma decimal y moneda COP. Los valores monetarios con fracción muestran dos cifras decimales. Se revisaron cabeceras, asistente, ajustes, nombres ficticios y textos de los módulos para usar «repostería», «negocio» y la marca según el contexto. |
| Listado y finanzas | La búsqueda de pedidos se combina con estado, entrega programada de hoy, del mes o de un rango y orden por registro, entrega o saldo. Inicio separa ventas, utilidad y caja del período de la cartera y los pedidos activos globales. |
| Toppings | La lista por producto muestra el costo universal heredado, el personalizado o la incompatibilidad mediante texto e iconos. Un producto bloqueado lleva un guion en la columna de costo. La edición identifica el producto general al que se aplica la excepción. |
| Exportaciones y respaldos | La vista previa de Excel permite elegir modalidad, informe, período cuando aplica y carpeta simulada. El consolidado indica que incluye todos los períodos. Si se repite un destino en la vista de exportación, aparece la confirmación de reemplazo. Asistente y Ajustes representan la carpeta externa opcional, la retención prevista y la ubicación local. Ajustes muestra la última simulación y explica la copia previa a una restauración. |
| Accesibilidad | Ambos temas tienen bordes de campo más visibles, foco en la navegación lateral, foco interior en pestañas y celdas, nombres accesibles por fila y retorno al control de origen tras cerrar un diálogo. El asistente lleva el foco al título de cada nuevo paso. |

## Índice para la auditoría externa

El ZIP contiene **112 PNG**, organizados en cuatro carpetas por resolución y tema, y el archivo `resultados.json`. Cada carpeta contiene las mismas 28 vistas. Los nombres identifican el flujo representado.

| Flujo | Nombres de las capturas dentro de cada carpeta |
|---|---|
| Primera apertura | `asistente` (paso 1), `asistente-2`, `asistente-3`, `asistente-4` |
| Inicio | `inicio`, `inicio-vacio` |
| Alta y búsqueda de pedidos | `pedidos`, `filtros-pedidos`, `selector`, `nuevo-mixto`, `confirmar-pedido` |
| Gestión de un pedido | `ficha`, `abono`, `editar`, `confirmar-edicion`, `confirmar-entrega`, `cancelacion` |
| Catálogo y recetas | `catalogo`, `receta` (5 ingredientes), `receta-15`, `receta-30`, `excepciones` |
| Finanzas y archivos | `finanzas`, `exportar`, `exportar-consolidado`, `ajustes`, `respaldos`, `restaurar` |

[Receta de 30 ingredientes en 1366 × 768](docs/evidencia/fase-1.1/receta-30-1366x768-claro.png) · [Confirmación de edición en tema oscuro](docs/evidencia/fase-1.1/confirmar-edicion-1920x1080-oscuro.png) · [Comparación de excepciones](docs/evidencia/fase-1.1/excepciones-1366x768-claro.png)

## Verificación realizada

- Compilación TypeScript estricta y verificación de las huellas de los recursos React. Apertura del HTML local en perfiles aislados de Firefox 161.0 sobre Linux x86_64.
- **118 ejecuciones aprobadas**. Las 28 vistas se probaron en claro y oscuro a 1366 × 768 y 1920 × 1080. Seis recorridos adicionales de regresión usaron zoom CSS de 100 %, 125 % y 150 % en ambos temas a 1366 × 768.
- Se comprobaron el rango inclusivo y el orden de saldos, el selector con Intro, el foco al escribir y al agregar ingredientes, el rechazo de unidades incompatibles, la recuperación del borrador y el retorno de foco desde la confirmación. El recorrido incluye abono con centavos, entrega con saldo, cancelación con devolución, herencia del costo universal, cambio de año, estado vacío y confirmación de reemplazo en una exportación simulada.
- Se comprobó que el resumen económico quedaba en pantalla durante el desplazamiento de recetas largas y del pedido mixto en ambas resoluciones. Las cuatro combinaciones pasaron la comprobación de desbordamiento horizontal general. El contraste mínimo medido para el texto muestreado fue **5,18:1 en claro y 5,69:1 en oscuro**.
- Se inspeccionaron capturas renderizadas, se verificaron las dimensiones de cada PNG, la integridad del ZIP y la coincidencia de sus archivos con la evidencia original. Las huellas SHA-256 del logo y de los 18 archivos de referencia coincidieron antes y después.
- ZIP de esta entrega, SHA-256 `0d329fb403e3f827c3a9f354e269c656c22dfc32104aa5bd8f73c4191b5f810b`.

## Alcance y pendientes

El prototipo utiliza datos ficticios y un reloj de demostración fijado al 26/11/2026. Los borradores se recuperan al navegar dentro de la sesión. La elección de carpetas utiliza ubicaciones de ejemplo. Los diálogos de Excel, copia y restauración permiten revisar las decisiones que tomaría la encargada sin escribir archivos de negocio.

El registro npm resultó inaccesible en la fase anterior. En esta revisión, la consulta offline de Vite devolvió `ENOTCACHED`. Siguen pendientes Vite, Tailwind CSS, shadcn/ui, Lucide y Recharts, junto con la validación de sus versiones compatibles. Se conservó el mecanismo de revisión local ya documentado y la arquitectura aprobada para la integración.

La evidencia cubre Firefox headless y eventos de interfaz automatizados. Quedan pendientes las pruebas en Windows 11/WebView2, DPI nativo, teclado físico y lector de pantalla. El motor SQLite y la fase 2 requieren aprobación expresa.

[Decisiones, archivos afectados y reproducción](docs/DECISIONES_DESARROLLO.md#fase-11--refinamiento-visual) · [Estado del proyecto](docs/ESTADO.md)

## Relevo de sesión · 26 de noviembre de 2026

| Campo | Estado al cerrar este avance |
|---|---|
| Fase actual | Fase 1.1 terminada, pendiente de aprobación visual. |
| Tareas completadas | Entrega visual y ZIP descritos arriba. Se registró la metodología de continuidad en las instrucciones del proyecto. |
| Tareas pendientes | Obtener la decisión sobre la fase 1.1 y registrar un punto de restauración Git de la entrega. |
| Decisiones técnicas | Actualizar este registro tras cada avance significativo. Crear un commit local por etapa funcional verificada y respetar el historial existente. |
| Archivos modificados en este avance | `AGENTS.md` y `PROGRESO.md`. |
| Pruebas y resultados | Se comprobó que ambos documentos conservan íntegro su contenido previo. Las últimas pruebas funcionales corresponden a las 118 ejecuciones aprobadas de la fase 1.1. Este cambio documental no requirió repetirlas. |
| Errores conocidos y bloqueos | Git 2.56.1 está instalado. En esta sesión, la ruta protegida `.git` aparece vacía y de solo lectura. `git status` no reconoce un repositorio. El historial real queda por verificar en un entorno con acceso. |
| Dependencias pendientes | Vite, Tailwind CSS, shadcn/ui, Lucide y Recharts. La validación nativa requiere Windows 11 y WebView2. |
| Próximo paso | En una sesión con acceso a los metadatos Git, revisar historial y cambios y crear el commit de la etapa. Para el desarrollo funcional, esperar la aprobación de la fase 1.1. |

## Fase 2 · Apertura

La auditoría externa aprobó la fase 1.1 con 9,2/10. Git confirmó el punto de restauración 9cbd056 en main con árbol limpio. Etapas autorizadas: esquema y migración, servicios y transacciones, API local y recuperación, pruebas y mediciones. La interfaz continúa usando la simulación aprobada. Python del entorno Agent dispone de Flask, SQLAlchemy, Alembic y pytest. Se comprobará por separado la disponibilidad de Waitress. El acceso de escritura a .git está restringido en esta sesión.

**Persistencia y costos.** Se añadieron backend/milu/{domain,store,catalog}.py, requisitos y migración milu_001. Una prueba en directorio temporal ejecutó inicialización doble, copia online y restauración con verificación. Próximo paso: transacciones de pedidos y pruebas de invariantes. El montaje de .git es ro; checkpoint pendiente desde 9cbd056.

**Operaciones y transporte.** Se agregaron orders.py, reports.py, api.py y __main__.py. La escritura adquiere BEGIN IMMEDIATE antes de validar revisión, saldo e idempotencia. La API acepta cotizaciones con huella y verifica sesión, origen y CSRF. Los controladores están separados de los servicios. Pendientes al registrar este avance: ejecutar las pruebas y medir el comportamiento con datos sintéticos.

**Verificación intermedia.** Las 32 primeras pruebas del motor pasaron. La ampliación detectó un import incorrecto en la prueba de retención; tras corregir el propio test pasaron las 40 pruebas. La regresión visual se volvió a ejecutar en una copia temporal del prototipo. Se midieron consultas y escrituras sobre 100, 5.000 y 50.000 pedidos. La descarga de Waitress no encontró una distribución accesible; quedan pendientes el arranque del servidor real y sus pruebas de socket.

## 27 de noviembre de 2026 · Reanudación de la fase 2

Git sitúa la base en `9cbd056` (main, etiqueta fase-1.1). El corte verificable quedó después de escribir el informe y el contrato HTTP a las 22:45 del 26/11. El JUnit de las 22:43 contiene 63 casos, 62 aprobados y uno omitido por falta de Waitress. El JSON visual conserva 118 recorridos aprobados y el de rendimiento, tres tamaños hasta 50.000 pedidos. Se verificó que el prototipo y los originales coinciden con la etiqueta. Faltaban la matriz enlazada por el informe, el paquete de auditoría y el relevo de cierre. Se conservó una copia temporal de los archivos recibidos antes de editarlos.

Se obtuvo la rueda de Waitress 3.0.2 y se instaló únicamente en un directorio de prueba temporal. La suite recibida reprodujo los 62 aprobados en el aislamiento. Con permiso para abrir un socket en 127.0.0.1 también pasó `test_waitress_loopback`. El montaje de .git continúa en modo ro. Próximo paso de esta fase, completar la trazabilidad, comprobar casos pendientes del motor y verificar el ZIP desde una extracción independiente.

**Verificación de borradores.** Al contrastar P17 y P18 apareció una colisión reproducible. Un borrador descartado y su reemplazo podían recibir la misma versión y una confirmación atrasada podía consumir el reemplazo. Se corrigió la asignación en la transacción y se añadió la comprobación de revisión de la ficha al confirmar una edición recuperada. Se especificó UTF-8 en la lectura del DDL para conservar los literales en español en plataformas con otra codificación. La primera ampliación pasó 70 pruebas en el aislamiento y omitió el socket. El siguiente paso es ejecutar la suite ampliada con transporte y registrar el resultado definitivo.

**Pruebas de recuperación y transporte.** Se añadió una marca de restauración persistente con el nombre de la copia previa. Si fallan tanto el reemplazo como su recuperación, el servicio bloquea las escrituras al reabrir y permite recuperar la copia previa verificada mediante el comando de mantenimiento. Se comprobó el rechazo de copias con versión o esquema incompatibles y se verificó la liberación del bloqueo de instancia al cerrar Waitress. El JUnit final contiene 83 ejecuciones aprobadas en Linux, sin fallos ni omisiones. Se mantuvieron los informes de la ejecución interrumpida. [Resultados de cierre](docs/fase-2/resultados/cierre.txt)

**Entregables de auditoría.** La matriz contiene los 85 escenarios de 07, con evidencia del motor, alcance parcial o fase futura según corresponde. Se actualizaron el contrato, informe, README, estado y decisiones, y se añadió el generador del ZIP. Se repitió la medición sobre bases aisladas de 100, 5.000 y 50.000 pedidos. A 50.000 se observaron p95 de 0,700 ms en página, 9,944 ms en búsqueda, 138,862 ms en informe y 6,398 ms en alta con anticipo. El tiempo se midió a nivel de servicios en Linux. [Medición final](docs/fase-2/resultados/rendimiento-cierre.json)

**Punto de restauración y entrega.** El ZIP local docs/evidencia/Milu-Manager_Fase-2_Auditoria-Tecnica.zip contiene 46 archivos más SHA256SUMS. Su SHA-256 es `f335507fd6d9a9cb63a29af988e38596565b97656550dcff3a00db319c1893df`. Se verificaron el CRC, cada huella, la igualdad con las fuentes y los enlaces del informe, contrato y matriz. Una extracción independiente pasó la comprobación del manifiesto y las 83 pruebas (3,87 s, sin omisiones). Los 85 identificadores coinciden en orden con el plan de aceptación. Git no detectó cambios respecto a fase-1.1 en referencias, logo, interfaz, lanzador ni pruebas visuales.

El checkpoint local pendiente parte de `9cbd056e5a4242727e1b4ec6fe42d39f206862a8` en main. El montaje de .git es de solo lectura. Seleccionar backend/, tests/__init__.py, tests/backend/, scripts/auditoria_fase2.py, docs/fase-2/, README.md, PROGRESO.md, docs/ESTADO.md y docs/DECISIONES_DESARROLLO.md cuando se disponga de escritura en Git. Las dependencias de frontend, el escritorio y el instalador Windows siguen pendientes en sus hitos. Próximo paso funcional, auditoría técnica externa y decisión expresa del usuario sobre fase 3.

## 27 de noviembre de 2026 · Apertura de fase 2.1

Se verificó el ZIP auditado, con SHA-256 f335507fd6d9a9cb63a29af988e38596565b97656550dcff3a00db319c1893df. En una base temporal se reprodujeron los dos problemas de copias automáticas. Una operación posterior en el mismo día dejó la copia sin actualizar, y un manifiesto truncado propagó JSONDecodeError. Git permanece en main, 9cbd056, con .git montado en solo lectura. Se conservó una copia de los archivos de trabajo. La fase autorizada comprende respaldos, recuperación, contratos documentales, regresión y un ZIP independiente.

**Implementación 2.1.** Las copias automáticas se publican por generación con creación exclusiva, sincronización y validación antes de podar. El arranque y cierre registran los errores por grupo. El comando de recuperación explícita verifica primero la fuente privada y conserva originales y auxiliares bajo bloqueo de instancia. La primera regresión detectó que una protección de destino también impedía leer una fuente de prueba en la raíz. Se separaron las reglas de lectura y escritura. En el aislamiento pasaron 81 de los 83 casos originales y quedaron omitidos los dos que requieren TCP local. Pendientes la suite ampliada con loopback, los contratos y el paquete 2.1.

**Regresión y entrega 2.1.** El JUnit registra 113 aprobados, 83 heredados y 30 nuevos, sin omisiones, incluidos tres recorridos con socket real en Linux. Se verificaron fallos de escritura, tres cortes de publicación en procesos hijos, rescate de principal dañada o ausente y reanudación tras interrumpir la preservación. Se actualizaron la matriz de 85 escenarios y los contratos pendientes por pantalla. El informe 2.1 contiene las limitaciones, la política para sesiones abiertas varios días, el procedimiento de rescate y los archivos para el commit manual. [Ejecución completa](docs/fase-2.1/resultados/pytest.txt)

## Fase 3A · 27 de noviembre de 2026

Fase 2.1 aprobada. Se inicia la integración local del catálogo. El prototipo conserva su entrada aislada. Git está en main, etiqueta fase-2.1, commit 3a7881f. El entorno Python de pruebas dispone de Flask y SQLAlchemy y carece de Waitress y pywebview.

Cliente central, entrada React de escritorio y lanzador local implementados. Compilación TypeScript estricta aprobada. Se inicia la verificación con base temporal.

**Evidencia 3A.** Compilación estricta de escritorio y 12 casos dirigidos aprobados. Firefox recorrió el asistente y el catálogo real con dos aperturas de Waitress 3.0.2 en perfiles independientes y la misma base temporal. Se verificaron ambos temas, edición, desactivación, conversión, costo, precio y errores de conexión y validación. Las dos capturas, los contratos y los resultados están en docs/fase-3a/. El paquete es docs/evidencia/Milu-Manager_Fase-3A_Evidencia.zip. Pendientes la comprobación nativa Windows/WebView2 y la revisión del bloque por el usuario. El montaje Git observado es de solo lectura. Punto de partida confirmado en 3a7881f, etiqueta fase-2.1.

## Bloque 3B · apertura
3A aprobado en 0f9b332, árbol limpio. Se reutilizan las transacciones de pedidos y sus recibos. La intención pendiente se conservará en SQLite antes de ejecutar el comando, independiente del puerto del escritorio y del perfil de la WebView.

**Integración.** Pedidos ya consume búsqueda paginada, ficha, cotización, borradores versionados y comandos del motor. Se incorporaron reserva y acuse de intención en SQLite, recuperación al abrir Pedidos y la tabla compacta de ingredientes. La compilación del escritorio verifica los tipos. Comienza la validación en bases temporales.

**Cierre de 3B.** En Linux, 16 pruebas dirigidas aprobadas (50 casos ajenos a la selección). Tres aperturas de Firefox y Waitress sobre SQLite temporal comprobaron borrador, alta con dos productos y toppings, anticipo, respuesta descartada después del commit, recuperación, dos abonos, entrega real con saldo, edición y cancelación con devolución completa. Se comprobó la edición histórica tras cambiar precios, el rechazo por abonos superiores al nuevo total y los conflictos de cotización y revisión. El recorrido de Productos confirmó el guardado con el editor compacto. Se corrigió una espera del recorrido para verificar el estado visible de la cancelación antes de leer SQLite.

El listado, la ficha, el editor y las confirmaciones usan COP y fechas colombianas. Para el pedido mixto ficticio el backend confirmó $94.500, abonos netos de $30.000,50 y saldo de $64.499,50 después de entregar. En un segundo pedido se confirmó una devolución de $40.000. Se inspeccionaron tres capturas. Resultados en docs/fase-3b/ y paquete docs/evidencia/Milu-Manager_Fase-3B_Evidencia.zip. Contrato actualizado en docs/fase-2/API.md. Base Git 0f9b332. Pendientes WebView2 y DPI nativo en Windows 11, regresión completa en 3D y autorización para 3C. Se mantiene el alcance de gráficos y exportaciones para sus propios bloques.

## Bloque 3C · apertura
3B aprobado, main en 3e4c48d y árbol limpio. Se reutilizan reports.finance, las instantáneas históricas y las copias SQLite verificadas. XlsxWriter se fija para producir libros sin macros. La lectura independiente de pruebas usa openpyxl temporal.

**Servicios 3C.** Consultas de Inicio y Finanzas en transacciones de lectura, generador XLSX y operaciones de archivos con selecciones nativas ligadas a la sesión. La restauración reutiliza el motor bajo exclusión y renueva la sesión. La tarea periódica comprueba respaldos locales y externos cada 15 minutos y al abrir y cerrar.

**Validación de datos.** Pasaron las 14 pruebas dirigidas iniciales, incluidos límites UTC de Bogotá, saldo al entregar, devolución en el mes siguiente, cinco libros abiertos con un lector independiente y bloqueo de restauración por intención financiera. Falta el recorrido final de interfaz.

## 27 de noviembre de 2026 · Revisión visual y estabilización externa 01

El recorrido 3C previo consta en `docs/fase-3c/recorrido.txt` y capturas. La recuperación visual externa fue aplicada y aprobada por el usuario en CachyOS; la ventana abrió y el usuario la cerró voluntariamente. Esta revisión parte de esa interfaz. Se corrigen publicación de copias con intención financiera pendiente y recuperación de configuración externa dañada; se prepara empaquetado Windows, se actualizan selectores de recorridos, se optimiza búsqueda de catálogo y se añade advertencia de precio manual inferior al costo. No se cambian esquema ni fórmulas financieras. **Regresión local de servicios: 120 aprobados, 10 omitidos por dependencias HTTP; recorrido Chromium con fixture: 0 errores JS.** La compilación estricta, regresión HTTP/UI y pruebas Windows siguen pendientes. No declarar 3D/4/5 cerradas. Ver `docs/estabilizacion/INFORME.md`, `MATRIZ_85.md` e `installer/LEEME.md`.

## 27 de noviembre de 2026 · Corrección puntual de toppings y medición

El usuario reportó 134/134 pruebas del backend sin omisiones, compilación estricta y recorridos Firefox 3A/3B/3C aprobados antes de esta corrección. La captura comparativa mostró que Pedidos integrado omitía las tarjetas, recargos y precio unitario del prototipo. Se recupera ese bloque usando catálogo real y aritmética existente `withMarkup` (centavos/BigInt), incluyendo costo personalizado, disponibilidad, receta vigente, precio manual y recargo histórico de líneas retenidas. La cotización definitiva sigue siendo exclusivamente del backend; no se cambia SQLite ni el motor. Prueba visual Chromium con transporte simulado y SQLite real: seis precios comparados con `orders.plan`, toppings incompatibles/inactivos ocultos, selección/deselección y cotización de línea, sin errores JS. HTML transpilado con TS 5.8.3 disponible en este entorno, CSP validada; compilación estricta 6.0.3 y regresión HTTP/Firefox pendientes de repetir en CachyOS. Se adaptó el recorrido 3B al selector nuevo y se añadieron aserciones de precio. El medidor externo incorpora PSS/USS y detección de respuesta HTTP 200 de Inicio en una copia instrumentada, no de render completo. No se modifica la arquitectura antes de medir WebView2 nativo. Git no incluido en el archivo fuente recibido.
