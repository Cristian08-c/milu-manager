# Bloque 3A · Integración local

El lanzador desktop/Milu_Manager.pyw abre la página autocontenida desktop/Milu-Manager.html en pywebview. El proceso reserva un puerto de loopback, bloquea la instancia y abre SQLite antes de mostrar la ventana. Evalúa las copias automáticas al abrir y cerrar. El cliente conserva CSRF en memoria. El prototipo de revisión mantiene su entrada independiente. Inicio, Pedidos y Finanzas aparecen deshabilitados en el escritorio integrado.

## Contratos

- POST /api/v1/session exige el origen local exacto. Consume el secreto en el primer intercambio y permite renovar CSRF desde una ventana con la cookie vigente. Cada ejecución crea nuevas credenciales.
- GET /api/v1/catalog/workspace devuelve las colecciones de catálogo y el precio sugerido en centavos de cada versión de receta calculado con el recargo vigente. La tabla muestra la última versión por variante.
- POST /api/v1/commands/workspace_settings recibe preferences (nombre, contacto, tema y finalización según /settings), markup y methods (lista de nombres activos). Una transacción conserva los identificadores de los métodos existentes, desactiva los retirados y aplica las preferencias.
- Productos, sabores, variantes, ingredientes de receta, toppings y excepciones usan los comandos documentados en docs/fase-2/API.md. Las escrituras requieren cookie, origen, CSRF y clave de idempotencia. La receta devuelve costo base y precio sugerido. La edición publica una versión nueva.

## Verificación

Compilación con node frontend/construir.cjs --desktop. Doce casos dirigidos aprobados. El recorrido tests/ui/escritorio_3a.py abrió dos veces el servicio del lanzador sobre el mismo directorio temporal. Firefox usó perfiles independientes y el HTML compilado. El recorrido verificó el asistente, claro y oscuro, alta, edición, desactivación, sabores, variante, topping con excepción, conversión de 250 g desde precio por kg, mano de obra, indirectos y precio mostrado. Para los datos de prueba, el costo base fue $400 y el precio automático $540. La interfaz comunicó el conflicto por nombre duplicado y la interrupción de conexión inducida en el navegador. Se inspeccionaron dos capturas.

## Limitaciones

La prueba de escritorio usó Firefox headless como ventana y Waitress 3.0.2 instalado temporalmente en /tmp. Pendientes la ventana nativa pywebview/WebView2, el cierre desde Windows 11 y la validación de DPI y teclado físico. La consulta del catálogo utiliza una instantánea completa. La elección de una ubicación externa de respaldos corresponde al contrato de archivos pendiente. No se ejecutó una regresión visual exhaustiva del prototipo ni la suite completa. El bloque 3B requiere autorización.
