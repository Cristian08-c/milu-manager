# 04 · Diseño y experiencia de usuario

## Dirección artística
Repostería artesanal premium, cálida y profesional. Logo original `assets/logo_original.png`, lema «Un hechizo dulce». No dashboard genérico, ni interfaz de Excel con muchas páginas, ni exceso de degradados, sombras o animaciones. Aplicación de escritorio: composición amplia, tipografía legible y espacio bien aprovechado. Diseñar estados vacíos reales, no solo capturas llenas de ejemplos.

### Sistema visual
| Token | Claro | Oscuro |
|---|---|---|
| Fondo | #F7F3EE | #19161E |
| Superficie | #FFFFFF | #29232F |
| Texto principal | #39243F | #F3EAF5 |
| Texto secundario | #6F6273 | #BDB0C4 |
| Navegación | #39243F | #211B27 |
| Marca/acción | #805096 | #B78BCD (texto oscuro si procede) |
| Lavanda | #DDC7E8 | #45344F |
| Dorado | #C9A367 | #D9B77F |
| Rosa suave | #F0DCE5 | #4E3444 |
Usar colores semánticos para estados, con etiquetas e iconos (no depender solo del color). Validar contraste WCAG AA en ambos temas. Fuente Segoe UI o tipografía local empaquetada y licenciada; tamaños de cuerpo 14–16 px, títulos 22–30, KPI 26–36, iconos Lucide. Márgenes base 8 px, espacios 16/24/32. Botones de acción distinguibles, estados hover/focus/disabled; mensajes de error junto al campo. Evitar navegación basada en texto que parece botón pero no lo es.

## Ventana y layout
Barra personalizada de Windows, icono de aplicación derivado del logo, minimizar/maximizar/restaurar/cerrar reales, arrastrar, resize, teclado y alta densidad DPI (100/125/150 %). No capturar clics de controles como arrastre. Probar Alt+F4, barra de tareas, maximización, ajuste a bordes; si la biblioteca limita una característica, usar fallback nativo y explicarlo. Menú lateral persistente de cinco módulos; colapsable cuando falte ancho, indicar sección activa. Preferencia de tema y tamaño guardada. Contenido se adapta a 1366×768 y 1920×1080; scroll dentro de paneles, sin cortar acciones o forzar desplazamiento horizontal general. Confirmación de cierre si no se pudo persistir borrador; si persistió, puede salir y recuperar después.

## Pantallas
**Inicio**: periodo mes/año, tarjetas ventas realizadas, utilidad realizada, caja neta del período, saldo global (etiquetado), pedidos activos, acción prominente Nuevo pedido. Gráficos de ventas/costos/utilidad mensual, estado operativo, productos históricos, movimientos por método (distinguir negativos); no inventar datos ni tendencias. Próximas entregas en tabla/lista ordenada por fecha, sin calendario. Clic abre pedido. Si no hay catálogo, CTA «Registrar primer producto» y explicación; si no hay pedidos, cero y estado vacío. No usar KPI de ingresos en pedidos como utilidad realizada.

**Pedidos**: tabla de escritorio con número, cliente, fecha programada, estado operativo/financiero, total, saldo; búsqueda por número/nombre/teléfono, filtros todos/activos/entregados/cancelados y fecha, paginación. Nuevo pedido y acceso a borrador. Formulario de una pantalla o secciones dentro de misma pantalla: datos cliente/fecha; selector buscable producto/sabor, cantidad, toppings compatibles (costo de venta adicional visible); carrito editable con subtotales; resumen fijo o visible al desplazarse, anticipo y método, total/saldo, Guardar y Descartar. Campo de nombre no dispara recálculo global. El precio se previsualiza al cambiar únicamente campos de costo. Si no hay variantes válidas, enlace a productos. Ficha de pedido con encabezado cliente/fecha/estado, líneas y toppings históricos, total/abonado/saldo, botones contextuales «Registrar abono», «Editar», «Cambiar estado», «Marcar como entregado», «Cancelar», historial financiero y de modificaciones; no volver a buscar el pedido. Modal pequeño para pago y confirmaciones destructivas; después del commit, mostrar número/resultado y actualizar solo la ficha. Bloquear acciones no aplicables y explicar por qué. Cancelado muestra historial y no aplica financiero. Entregado puede tener saldo y permitir abonos. Sin imágenes de productos.

**Productos**: lista de productos/variantes con búsqueda, filtros activo/inactivo y costos/precios. Crear producto/sabor inline sin perder formulario; editor de receta con filas dinámicas de ingredientes, cantidades y unidad de compra/uso, costo calculado, mano de obra e indirectos, resumen costo/precio sugerido/manual/utilidad. Guardar versión, desactivar sin borrar. Subpestaña Toppings: catálogo universal editable; por topping o producto, panel de excepciones opcionales con indicador «Universal/Personalizado/No disponible», buscar producto, crear/editar/quitar excepción, bloquear/rehabilitar. No obligar a llenar matriz. Los cambios se aplican a operaciones nuevas, informar que históricos no cambian.

**Finanzas**: selector período, tabs Ventas y utilidad, Caja, Cuentas por cobrar, Informes/exportaciones. Distinguir explícitamente fecha real de entrega, fecha movimiento y fecha programada. Tablas paginadas, filtros y totales; negativos visibles; saldo global o filtro identificado. Botón Exportar Excel con modalidad individual/consolidada, ruta y confirmación de sobreescritura; no congelar UI al generar.

**Ajustes**: información del negocio, recargo general editable, métodos de pago, apariencia, respaldos y restauración, versión y ayuda. Separar acciones destructivas; restauración exige confirmación y respaldo previo. No login ni módulo de usuarios.

## Primera apertura
Asistente breve solo si setup_completed=false: bienvenida; nombre comercial prellenado, datos de contacto opcionales; recargo inicial 35 % y métodos de pago configurables (no forzar precios ni catálogo); tema; explicación de copias y ruta externa opcional; Finalizar. Puede retroceder sin pérdida de campos. Marcar completado tras confirmar configuración, no antes. Abrir Inicio después. Reabrir en Inicio y recuperar borrador si hay. Ajustes siempre permite cambios.

## Validación visual
Capturas reales de prototipo a ambas resoluciones y temas: Inicio vacío y demo; lista y ficha de pedido; nuevo pedido mixto; receta y excepciones; finanzas/exportar; ajustes/asistente. Revisar textos largos, foco teclado, contraste, campos inválidos, contenido vacío, zoom y redimensionamiento. Datos ficticios solo en demo separada. No considerar una imagen de maqueta como prueba de interacción.
