# 08 · Decisiones y límites de la especificación

## Aprobado en conversación
- Aplicación local para un equipo, sin login, sin fotos; respaldos automáticos/manuales; SQLite, exportación XLSX individual y consolidada; instalación de Windows autosuficiente.
- Ventana personalizada, claro/oscuro, tamaño adaptable, asistente inicial; sin calendario ni comprobantes PDF; clientes manuales por pedido; borradores automáticos.
- Recetas completas editables, ingredientes individuales, conversión de unidades, sin rendimiento; desactivación de productos. Pedidos múltiples líneas/toppings; costos universales positivos con excepciones y bloqueos; recargo general 35 % inicial, precio manual base más recargo de toppings.
- Editar pedidos activos, cantidades conservan costo/precio, nuevas líneas precio vigente, impedir total menor a abonos, historial de cambios, modificar fecha programada. Entregados/cancelados no editables. Cancelación activa con devolución completa, sin ventas/costos/utilidad ni pérdidas reconocidas; no cancelar entregados. Venta por entrega real, caja por movimientos, utilidad mensual solo realizada.

## Decisiones técnicas adoptadas sin aprobación explícita individual
Estas son propuestas concretas para evitar ambigüedad durante desarrollo. No ampliarlas silenciosamente; revisarlas antes de implementar motor si el usuario discrepa.
1. Mantener devolución por método original del pago, heredada de Excel. Si el negocio devuelve por otro medio, consultar antes de producción; no inferir automáticamente. El operador confirma devolución real.
2. Toppings editados en línea existente: conservar snapshots de los existentes, nuevos costos vigentes con recargo histórico de esa línea; base y manual históricos. Sustitución de variante = nueva línea. Mostrar cambios antes de confirmar. No recalcular toda la orden.
3. Conservar versiones completas de recetas, no solo vigente; historial de pedidos y movimientos inmutable salvo nueva versión autorizada. Unidad comercial unidad/docena/evento según Excel previo; cantidad entera.
4. Redondear HALF_UP centavos por ingrediente y unidad final; multiplicar cantidades y sumar líneas. Si manual inferior al costo, advertir pérdida, no bloquear por defecto. Recargo hasta 4 decimales porcentuales; no fijar límite arbitrario sin justificación. Cero permitido para mano de obra/indirectos; toppings positivos obligatorios.
5. Borrador automático local: uno de creación y uno por pedido en edición, con recuperación y revisión. Advertencia solo si no se pudo guardar borrador; no contabilidad hasta confirmación. Guardar historial de transición de estados. Cambios entre estados activos permitidos; fecha real fija al entregar.
6. Cartera global por defecto, diferenciar explícitamente período de caja/venta/programación. Notas opcionales por pedido. Sin límite artificial de registros, pero validar rangos técnicos de SQLite.
7. Retención 7 diarios/4 semanales, copias manuales no rotadas. Instalación por usuario preferida, AppData local, sin datos en carpeta de ejecutable. Firma digital no presupuestada; advertencias deben documentarse.
8. Stack Flask + Waitress + React/TS + SQLite + pywebview, objetivos de rendimiento y compatibilidad, nombres de tablas/API y herramientas de prueba: decisiones de arquitectura propuestas; fijar dependencias tras verificar. Windows 11 prioritario, Windows 10 solo si probado. No se ha medido el consumo real.

## Exclusiones
No desarrollar inventario, POS de ventas sin pedido, descuentos, retenciones, devoluciones parciales por edición, reembolsos de entregados, contabilidad fiscal, fotografías, calendario, PDF comercial, catálogo de clientes, multiusuario, cuentas, servidor LAN, sincronización ni nube. Sin importación de datos Excel en V1. Los Excel antiguos son referencias, no bases de producción. No añadir funcionalidad por conveniencia del framework.

## Qué queda por hacer
Aprobar prototipo real, implementar esquema y motor, probar transacciones y reglas, integrar UI, auditar, medir recursos y probar instalador Windows limpio. Los archivos de este ZIP son documentación de desarrollo y referencias; no se ha implementado ni probado Milú Manager. No hay instalador todavía.
