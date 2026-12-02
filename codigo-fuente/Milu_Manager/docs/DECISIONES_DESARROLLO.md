# Decisiones de desarrollo de Milú Manager

## Alcance del 26 de noviembre de 2026

La aprobación solicitada es visual. La demo mantiene pedidos, líneas, costos, toppings, pagos y borradores en memoria. Un perfil local con el prefijo `milu.visual.v1.` conserva la preferencia de tema, el escenario elegido, la configuración ficticia y la finalización del asistente cuando el visor admite almacenamiento. La geometría de la ventana tiene un archivo de preferencias independiente en `MiluManagerPrototipo`. La demo puede reiniciarse desde Ajustes.

Los ejemplos usan el jueves 26 de noviembre de 2026 como reloj fijo para reproducir las capturas. Los nombres de clientes son ficticios. Los gráficos, los totales, las tablas y los cobros de la ficha provienen de las mismas líneas y movimientos ilustrativos. Los botones de exportación, copia y restauración enseñan el flujo previsto. La ruta de copia en el asistente es un campo ilustrativo.

## Lectura de las referencias

Se revisaron las instrucciones del proyecto y los ocho documentos de especificación. Los tres formatos escaneados del PDF describen control de pedidos, costos y ventas/utilidades. Se inspeccionaron la vista de Inicio, la documentación histórica y la estructura de módulos VBA como texto. La inspección de los contenedores Office encontró 29 hojas y cinco gráficos en cada libro, con proyecto VBA en los dos XLSM. Se compararon las sumas SHA-256 de los 18 archivos de referencia y del logo antes y después del trabajo. Los archivos coincidieron. No se ejecutaron macros ni se incorporaron registros del Excel.

Las reglas para las futuras operaciones proceden de 01 y las decisiones explícitas de 08. Por ejemplo, una entrega reconoce venta y utilidad aunque quede saldo, un pago pertenece a la fecha del movimiento y una cancelación conserva su historial. La demo muestra esas distinciones. Los ejemplos de costos sirven exclusivamente para revisar formularios.

## Diseño y estructura

| Área | Decisión para la revisión |
|---|---|
| `frontend/src` | Componentes React con TypeScript estricto. Un archivo de datos sintéticos separado y componentes por pantalla. Edición local al formulario para conservar el foco. El estado general cambia al navegar o confirmar una simulación. |
| Marca | Dos derivados del logo original para cabecera y sello. Colores ciruela, lavanda y dorado con superficies propias de cada tema. Títulos editoriales y controles en tipografía del sistema. Se recortó la zona del número de contacto en los derivados. |
| Navegación | Cinco módulos y ficha única con acciones contextuales. Un selector de período admite mes y año. Scroll dentro de la zona de trabajo y de tablas anchas. El formulario conserva su borrador al cambiar de pantalla durante la sesión. |
| `frontend/vendor` | React y React DOM 16.8.6 procedentes de los recursos ya instalados de Firefox DevTools. Se adaptó el envoltorio de módulos para que el archivo local pueda cargarlos. Licencia, procedencia y huellas en la misma carpeta. Versión circunscrita al prototipo. |
| Construcción | El compilador local TypeScript 6.0.3 realiza la comprobación estricta y genera el recurso de revisión con CSS, imágenes y scripts embebidos. El lock de npm fija los tipos disponibles en la caché. La política de contenido del visor limita los scripts por hash y bloquea conexiones de red. |
| Dependencias previstas | El registro npm devolvió `EAI_AGAIN`. Vite, Tailwind, shadcn/ui, Lucide y Recharts quedaron pendientes de integración. Para poder revisar las pantallas se usaron CSS, iconos de trazo locales, controles HTML accesibles y gráficos propios. Esto afecta los materiales de revisión. El stack y la distribución de producción siguen siendo los especificados en 02 y 06. |
| `prototipo` y `desktop` | Recurso autocontenido y lanzador de desarrollo. Ruta Windows preparada para pywebview/WebView2. En Linux se incluye un visor GTK/WebKitGTK para revisión en una sesión gráfica. Se delegan los controles de ventana al sistema durante este hito. |
| `tests/ui` | Firefox renderiza una copia temporal de la compilación y un guion de interacción. Cada caso usa un perfil independiente. La compilación entregada conserva su propia política y carece del guion de pruebas. |

## Plan de implementación y puertas de aprobación

| Fase | Entrega | Condición de salida |
|---|---|---|
| 0 · Inspección | Especificaciones, referencias, entorno, dependencias, estructura y riesgos | Registro de decisiones y alcance de las pruebas. |
| 1 · Interfaz | Asistente, talleres vacío y de ejemplo, Inicio, Pedidos, Productos, Finanzas y Ajustes | Revisión del usuario de navegación, legibilidad y ambos temas. |
| 2 · Motor local | Dominio y servicios Python, repositorios SQLAlchemy, SQLite, migraciones Alembic y pruebas aisladas | Evidencia de snapshots, redondeo Decimal/HALF_UP, estados, idempotencia y atomicidad. |
| 3 · Integración | Flask/Waitress en loopback, sesión interna, protección de origen y CSRF, frontend aprobado, ventana pywebview, borradores duraderos, XLSX y respaldos | Recorridos de extremo a extremo con persistencia y recuperación verificadas. |
| 4 · Auditoría | Revisión independiente, errores provocados, regresión y mediciones con 50.000 pedidos sintéticos | Hallazgos críticos resueltos y resultados documentados. |
| 5 · Instalación | PyInstaller onedir, Inno Setup x64 y WebView2 disponible offline | Prueba de instalación, operación, actualización y desinstalación en Windows 11 limpio. |
| 6 · Entrega | Instalador probado, manual en español, guía de recuperación e informe de pruebas | Entrega de usuario final y materiales de desarrollo separados. |

Cada fase posterior requiere aprobación. Los directorios de dominio, persistencia, API, migraciones e instalador se crearán en su hito. Antes de conectar el prototipo habrá que verificar versiones compatibles del stack completo, repetir la matriz visual en WebView2 y probar los controles nativos con DPI de Windows. La compatibilidad de los cálculos ilustrativos con unas muestras visuales deja pendientes las pruebas de autoridad del backend.

## Riesgos que condicionan los hitos siguientes

- Las fuentes, el renderizado, las ventanas y los diálogos cambian entre Firefox, GTK y WebView2. La prueba Windows debe cubrir escalas de pantalla, teclado, arrastre, maximización, cierre y relanzamiento.
- Los pagos y las devoluciones reales requieren transacciones, snapshots e idempotencia persistente. Las simulaciones de la ficha solo permiten revisar el lenguaje y el orden de las acciones.
- Antes del esquema definitivo deben revisarse con el negocio las propuestas de 08, en particular el método de devolución y la valoración de toppings nuevos en líneas históricas editadas.
- La recuperación, la exportación consistente, el rendimiento y la instalación offline requieren pruebas específicas en sus hitos respectivos.

## Fase 1.1 · Refinamiento visual

La auditoría aprobó la identidad artística. El trabajo se concentró en controles existentes y en las decisiones que la encargada debe revisar antes de confirmar un pedido o reemplazar datos. [Resultado, evidencia y limitaciones](../PROGRESO.md)

| Archivos afectados | Decisión |
|---|---|
| `frontend/src/productos.tsx`, `taller.css` | Una tabla editable conserva su cabecera mientras se recorren los ingredientes. Las claves de fila y el destino del foco se mantienen al agregar o quitar ingredientes. El resumen lateral tiene altura acotada y desplazamiento propio cuando hace falta. La lista de excepciones indica el origen efectivo por producto mediante texto, icono e importe. |
| `frontend/src/demo.ts`, `ui.tsx` | Formateadores colombianos y entradas decimales con coma para la vista previa. La tabla de 5 ingredientes usa el mismo costo base ficticio del ejemplo anterior. Las recetas de 15 y 30 se construyen desde los controles en un perfil de prueba. Se implementaron un selector de variantes accesible y un control compartido de carpetas ilustrativas. |
| `frontend/src/pedidos.tsx`, `app.tsx` | El borrador de sesión incluye la selección de la línea en preparación. La lista y el editor indican cuándo se puede continuar. Las acciones terminales descartan el borrador de edición de ese pedido. El filtro temporal usa la entrega programada, con límites inclusivos cuando se elige un rango. |
| `frontend/src/inicio.tsx`, `finanzas.tsx` | Se agruparon los indicadores según su alcance. La exportación individual muestra su criterio de fecha y el consolidado abarca todos los períodos. Para revisar la confirmación de reemplazo se recuerdan los destinos ya simulados mientras está abierta la sección Finanzas. |
| `frontend/src/ajustes.tsx` | El asistente indica el paso actual y enfoca el título al avanzar o retroceder. La carpeta por fuera del equipo se representa con rutas de ejemplo. La última simulación de copia dura la sesión. La restauración anticipa el reemplazo y explica la validación y la copia previa. |
| `tests/ui/capturar.py`, `recorridos.js`, `prototipo/Milu-Manager.html` | Se amplió el recorrido anterior, se regeneró el prototipo autocontenido y se separó la evidencia en `docs/evidencia/fase-1.1/`. El empaquetado completo verifica el ZIP antes de publicarlo en el directorio de evidencia local. |
| `PROGRESO.md`, `README.md`, `docs/ESTADO.md` | Punto de acceso a la revisión vigente. Las capturas y resultados de la fase 1 siguen disponibles como línea de base. |

La compilación usó Node 26.13.1, npm 12.2.3, el compilador TypeScript 6.0.3 y los recursos de React/React DOM 16.8.6 ya fijados para la revisión. El lock mantiene los tipos disponibles. Vite, Tailwind CSS, shadcn/ui, Lucide y Recharts siguen pendientes de acceso al registro y de comprobación de compatibilidad. La consulta de Vite en modo offline devolvió `ENOTCACHED`. El proyecto conserva la arquitectura de los documentos 02 y 06.

Comandos de reproducción desde la raíz con las dependencias locales de la fase 1 instaladas.

```sh
npm --prefix frontend run build
python tests/ui/capturar.py
```

El segundo comando usa Firefox headless y Python 3.14.10. Genera los PNG, el registro por caso y el ZIP completo tras una ejecución sin fallos. El modo `--vista receta-30` permite revisar una sola vista en las cuatro combinaciones. El entorno carece de metadatos Git utilizables y de una sesión Windows. Se tomó una copia de trabajo temporal antes de editar y se compararon las huellas de los originales protegidos al terminar.

## Fase 2 · Motor y cierre del 27 de noviembre de 2026

El motor usa SQLAlchemy Core, SQLite STRICT y la migración inicial milu_001. Se eligió BEGIN IMMEDIATE para que la comprobación de revisión o saldo y la escritura compartan la reserva del escritor. Cada recibo de idempotencia se confirma junto con el cambio que identifica. El cálculo conserva centavos enteros y los informes toman los importes de los snapshots. [Decisiones de modelo y reproducción](fase-2/INFORME.md)

Se corrigió la reutilización de la versión de un borrador después del descarte. El servidor asigna la siguiente posición del registro de operaciones, que crece bajo el mismo bloqueo y se conserva entre aperturas. El cliente trata la versión como opaca. Se añadió un bloqueo persistente durante la restauración para que una recuperación sin verificar requiera restaurar la copia previa antes de volver a escribir. Son decisiones de control de concurrencia y recuperación, aplicables al esquema recibido.

La evidencia anterior al corte se conserva junto al JUnit final. Se usó la versión fijada de Waitress en un directorio temporal. El ZIP se construye mediante una lista de fuentes, documentos y resultados permitidos. Incluye los hashes SHA-256 internos. La evidencia de Firefox se reutilizó después de cotejar los resultados con el prototipo aprobado. [Trazabilidad](fase-2/MATRIZ.md)

## Fase 2.1 · Publicación y recuperación

Las copias diarias y semanales usan generaciones con nombres distintos y aceptan la nomenclatura previa para lectura y retención. Se publica el manifiesto al final y se poda únicamente tras verificar la generación conservada. Ambas frecuencias actualizan su período cuando cambia la última operación. El CLI devuelve y registra el estado por grupo en el servicio de copias. El escritorio deberá conectar cambio de día, reanudación y presentación de avisos en fase 3.

Se separó el bloqueo de instancia del lanzador para poder aplicarlo en la propia entrada de restauración. La restauración ordinaria exige copia previa válida. La decisión técnica para la principal dañada o ausente fue un modo de rescate explícito, con archivo fuente privado verificado, originales preservados por generación, marca persistente e instalación en el mismo volumen. Los destinos de respaldo exigen creación exclusiva. Se conserva milu_001, el motor comercial y el prototipo aprobado. [Informe y procedimiento](fase-2.1/INFORME.md)
