# Estado de Milú Manager

## Estado actual · Estabilización 01

3A–3C implementados; recuperación visual aprobada por el usuario en CachyOS. Regresión local 120 aprobados y 10 omitidos por dependencias HTTP. Pendientes compilación estricta, recorridos reales, auditoría nativa y build Windows. [Informe](estabilizacion/INFORME.md) · [Matriz de 85 escenarios](estabilizacion/MATRIZ_85.md). Los apartados siguientes son históricos.

## 27 de noviembre de 2026 · Revisión 2.1

El backend pasó 113 pruebas en Linux, incluidas 30 regresiones nuevas de publicación, retención y rescate. La autorización de fase 3 está pendiente. [Informe técnico](fase-2.1/INFORME.md) · [Contratos pendientes](fase-2.1/INTEGRACION.md) · [ZIP de fase 2.1](evidencia/Milu-Manager_Fase-2.1_Auditoria-Tecnica.zip)

**27 de noviembre de 2026 · Fase 2 entregada para revisión técnica.** El backend pasó 83 pruebas en Linux, incluida la sesión de Waitress por TCP local. La matriz identifica lo probado y lo pendiente en los 85 escenarios. La siguiente decisión corresponde a la auditoría externa y a la aprobación expresa de fase 3. [Informe](fase-2/INFORME.md) · [Matriz](fase-2/MATRIZ.md) · [ZIP](evidencia/Milu-Manager_Fase-2_Auditoria-Tecnica.zip)

## Estado anterior al desarrollo del motor

**26 de noviembre de 2026 · Fase 1.1 disponible para aprobación visual.**

La entrega vigente incluye 112 capturas y 118 ejecuciones aprobadas en Linux. El registro de progreso reúne los cambios, el índice de capturas y las limitaciones de la revisión. [Progreso de la fase 1.1](../PROGRESO.md) · [Descargar las capturas](evidencia/Milu-Manager_Fase-1.1_Capturas.zip)

## Antecedentes de la fase 1

El prototipo permite recorrer la operación de una repostería ficticia en español de Colombia. La puerta de aprobación está antes de SQLite, del backend y de la integración productiva. [Plan completo y decisiones](DECISIONES_DESARROLLO.md)

## Abrir la revisión

El punto de entrada de escritorio es [Milu_Manager.pyw](../desktop/Milu_Manager.pyw). En una sesión gráfica Linux con GTK 3, PyGObject y WebKitGTK 4.1, el comando de desarrollo es `python3 desktop/Milu_Manager.pyw`. Abre su propia ventana y carga recursos locales. En Windows el lanzador de desarrollo requiere Python, pywebview y WebView2. Esa ruta queda pendiente de prueba. La entrega final prevista para la encargada es el instalador gráfico de Windows 11 x64, que incluirá las dependencias.

El mismo [recurso interactivo de revisión](../prototipo/Milu-Manager.html) se puede abrir directamente desde disco para examinar las pantallas. Esta modalidad permitió automatizar la revisión en Linux sin servidor de desarrollo. En la primera apertura, el asistente permite elegir una repostería con ejemplos o una vacía. En Ajustes se puede volver al asistente o cambiar de escenario. Los pedidos y borradores de prueba duran hasta el cierre o reinicio del escenario.

**Recorrido sugerido.** En Inicio, selecciona una próxima entrega. Desde su ficha puedes revisar las líneas, cobrar saldo o simular una entrega. Después, crea un pedido con dos productos y un topping. En Productos prueba el costo universal de Arequipe y su excepción para Ponqué. El control de la barra superior cambia el tema en cualquier módulo.

## Capturas originales de la fase 1

| Vista | 1366×768 | 1920×1080 |
|---|---|---|
| Inicio con ejemplos | [Claro](evidencia/fase-1/inicio-1366x768-claro.png) · [Oscuro](evidencia/fase-1/inicio-1366x768-oscuro.png) | [Claro](evidencia/fase-1/inicio-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/inicio-1920x1080-oscuro.png) |
| Inicio vacío | [Claro](evidencia/fase-1/inicio-vacio-1366x768-claro.png) · [Oscuro](evidencia/fase-1/inicio-vacio-1366x768-oscuro.png) | [Claro](evidencia/fase-1/inicio-vacio-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/inicio-vacio-1920x1080-oscuro.png) |
| Lista de pedidos | [Claro](evidencia/fase-1/pedidos-1366x768-claro.png) · [Oscuro](evidencia/fase-1/pedidos-1366x768-oscuro.png) | [Claro](evidencia/fase-1/pedidos-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/pedidos-1920x1080-oscuro.png) |
| Ficha del pedido | [Claro](evidencia/fase-1/ficha-1366x768-claro.png) · [Oscuro](evidencia/fase-1/ficha-1366x768-oscuro.png) | [Claro](evidencia/fase-1/ficha-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/ficha-1920x1080-oscuro.png) |
| Pedido mixto con anticipo | [Claro](evidencia/fase-1/nuevo-mixto-1366x768-claro.png) · [Oscuro](evidencia/fase-1/nuevo-mixto-1366x768-oscuro.png) | [Claro](evidencia/fase-1/nuevo-mixto-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/nuevo-mixto-1920x1080-oscuro.png) |
| Editor de receta | [Claro](evidencia/fase-1/receta-1366x768-claro.png) · [Oscuro](evidencia/fase-1/receta-1366x768-oscuro.png) | [Claro](evidencia/fase-1/receta-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/receta-1920x1080-oscuro.png) |
| Excepciones de toppings | [Claro](evidencia/fase-1/excepciones-1366x768-claro.png) · [Oscuro](evidencia/fase-1/excepciones-1366x768-oscuro.png) | [Claro](evidencia/fase-1/excepciones-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/excepciones-1920x1080-oscuro.png) |
| Finanzas | [Claro](evidencia/fase-1/finanzas-1366x768-claro.png) · [Oscuro](evidencia/fase-1/finanzas-1366x768-oscuro.png) | [Claro](evidencia/fase-1/finanzas-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/finanzas-1920x1080-oscuro.png) |
| Exportación de muestra | [Claro](evidencia/fase-1/exportar-1366x768-claro.png) · [Oscuro](evidencia/fase-1/exportar-1366x768-oscuro.png) | [Claro](evidencia/fase-1/exportar-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/exportar-1920x1080-oscuro.png) |
| Ajustes | [Claro](evidencia/fase-1/ajustes-1366x768-claro.png) · [Oscuro](evidencia/fase-1/ajustes-1366x768-oscuro.png) | [Claro](evidencia/fase-1/ajustes-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/ajustes-1920x1080-oscuro.png) |
| Asistente inicial | [Claro](evidencia/fase-1/asistente-1366x768-claro.png) · [Oscuro](evidencia/fase-1/asistente-1366x768-oscuro.png) | [Claro](evidencia/fase-1/asistente-1920x1080-claro.png) · [Oscuro](evidencia/fase-1/asistente-1920x1080-oscuro.png) |

## Evidencia de verificación de la fase 1

- Compilación de TypeScript con comprobación estricta y verificación de las huellas de React y React DOM. El recurso de revisión contiene las imágenes y los scripts que utiliza.
- 44 capturas en Firefox headless. Once vistas por dos resoluciones y dos temas. Se comprobaron las dimensiones PNG, el tema activo y la ausencia de desbordamiento horizontal general en cada recorrido.
- Seis recorridos adicionales a 1366×768 comprobaron navegación y zoom CSS de 100, 125 y 150 % en ambos temas. Incluyen búsqueda, pedido mixto, escritura continua con conservación de foco, recuperación del borrador al navegar, confirmación, abono, entrega, cobro habilitado después de entregar, cancelación, devolución, edición de receta, herencia del costo universal, cambio de año, estados vacíos y validaciones. Estos recorridos simulan eventos sobre controles de la interfaz.
- Para los textos presentes en las vistas de prueba se midieron las parejas de colores de primer plano y fondo. Se aplicaron umbrales de 4,5:1 para texto normal y 3:1 para texto grande. Los mínimos observados fueron 5,18:1 en claro y 5,69:1 en oscuro. La prueba cubre el texto muestreado. Navegación física con teclado, lector de pantalla y contraste de todos los controles del sistema quedan para validación adicional.
- La prueba de escritura detectó una transferencia tardía de foco al panel principal. Se movió el enfoque al cambio de pantalla antes del pintado y se repitió el recorrido. También se revisaron en capturas la ficha, el pedido mixto con resumen durante el desplazamiento, la legibilidad de las etiquetas y los dos temas.
- La comprobación SHA-256 de los 18 archivos de referencias y del logo original coincidió con la lectura inicial. Los originales permanecen intactos.

Los casos individuales registran sus comprobaciones y los resultados de contraste. [Resultados de las 50 ejecuciones](evidencia/fase-1/resultados.json)

## Entorno y reproducción técnica

CachyOS Linux x86_64, Python 3.14.10, Node 26.13.1, npm 12.2.3, TypeScript 6.0.3 y Firefox 161.0. GTK 3.24.52 y WebKitGTK 2.54.3 están instalados. El entorno aislado carece de acceso a una pantalla gráfica y a Windows. La prueba de arranque del lanzador Linux llegó a la comprobación de pantalla y mostró su mensaje de diagnóstico. Git 2.56.1 está instalado. El directorio de trabajo carece de un repositorio Git utilizable y su ruta de metadatos está restringida.

Comandos ejecutados desde la raíz, para mantenimiento técnico del prototipo:

```sh
npm --prefix frontend ci --offline --ignore-scripts --no-audit --no-fund
npm --prefix frontend run build
python3 tests/ui/capturar.py
```

La instalación offline de los tipos requiere la caché de npm correspondiente al lock. Para recompilar en otro equipo, `MILU_TYPESCRIPT` puede señalar el archivo del compilador 6.0.3. En este entorno se utilizó el compilador instalado con el editor. El HTML compilado se incluye en la entrega de revisión.

## Límites y decisión pendiente

Se mantienen pendientes la validación interactiva de la ventana nativa, el DPI real de Windows, la barra de título personalizada, el empaquetado y la instalación en Windows limpio. También quedan para sus fases las pruebas transaccionales de 07, los borradores tras reabrir la aplicación, la seguridad de la API, los archivos de Excel, los respaldos y la medición con 50.000 pedidos. La versión visual presenta los diálogos de esas acciones y conserva los datos operativos exclusivamente en la sesión ficticia.

La aprobación que se solicita comprende identidad de marca, claro/oscuro, legibilidad a las dos resoluciones, navegación y gestión desde una sola ficha. El siguiente hito requiere autorización del usuario.
