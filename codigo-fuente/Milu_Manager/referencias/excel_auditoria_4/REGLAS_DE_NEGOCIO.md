# La magia de Milú — reglas para revisión

**Tercera edición de auditoría, no de producción.** Fuente: decisiones aprobadas en la conversación con el desarrollador. Moneda COP.

## Pedidos y precios
- Fecha de registro automática; fecha programada elegida por usuario. Teléfono opcional. Varios productos por pedido, cantidad entera y varios toppings compatibles por línea; sin topping permitido.
- Cada variante producto/sabor tiene costo de materia prima (cantidad por valor unitario), mano de obra e indirectos. Topping: costo directo universal editable en el catálogo; costo especial opcional por producto, no por sabor. El especial prevalece sobre el universal. Campo especial vacío vuelve al universal. No se admite costo cero ni negativo (después de redondear a dos decimales). Un topping inicial sin costo universal no se ofrece en pedidos hasta configurarlo. Los toppings activos y configurados se consideran compatibles por defecto, salvo excepción marcada No; las excepciones no requieren llenar todas las combinaciones. Catálogos extensibles y disponibilidad editable.
- Recargo sobre costo configurable, inicialmente 35 %. No confundir con margen sobre ventas.
- Sin precio manual: (costo base + suma de costos de toppings) × (1 + recargo). Con manual: precio manual base + suma de costos de toppings × (1 + recargo). Utilidad esperada = precio final − costo total. No aplicar recargo otra vez al precio manual. Redondeo monetario a dos decimales.
- Congelar variante, cantidades, costos, precios, nombres, toppings y recargo en cada línea. Cambios de catálogo no alteran históricos. No inventar precios de ejemplo en maestro.
- No descuentos, alertas de mora, gestión de inventario ni rendimientos de receta. No almacenar desglose histórico de ingredientes; sí totales históricos de pedido.

## Estados, cobros y cancelaciones
- Operativo: Pendiente, En preparación, Listo para entregar, Entregado, Cancelado. Financiero: Sin pagar, Abonado, Pagado. No existe estado Reembolsado. En un pedido cancelado se muestra estado financiero vacío (no aplica), saldo 0.
- Abonos independientes, método manual. Abono positivo, no excede saldo. Al cancelar, devolución completa efectivamente realizada por la encargada; Excel registra la devolución, no ejecuta transferencias. No eliminar abonos originales. No nuevos pagos sobre pedidos cancelados. Históricos originales preservados; cero venta, costo reconocido y ganancia/pérdida. No contabilizar insumos gastados.
- Venta y utilidad reconocidas solamente al entregar, incluso si queda saldo. Fecha real de entrega automática. Caja neta por fecha de cada pago/devolución; un mes puede tener caja neta negativa. Resumen mensual de pedidos por entrega programada; utilidad realizada únicamente si Entregado (cero para pendientes, en preparación, listos y cancelados). Cancelados visibles con importes de informe cero. Detalle mensual conserva la etiqueta explícita Estimada/Realizada/No aplica; resultados financieros reales por fecha real de entrega. Los gráficos de productos usan el nombre histórico, no el catálogo actual. Costos/precios originales se consultan en históricos. El saldo del panel corresponde a pedidos del período programado, no a cartera global.

## Cierre de libro y decisiones técnicas
- Cancelación y entrega terminales, no se cancela después de entregar (aprobado).
- Avisar al intentar cerrar Excel con formularios editados sin guardar; No mantiene el libro abierto, Sí permite cerrar y descartar borradores al reabrir. No es recuperación ante fallos ni autoguardado de borradores.
- Se adopta compatibilidad por defecto para todos los toppings activos con costo universal, con excepción de bloqueo por producto. Revisar esa interpretación en auditoría.
- Registrar una devolución negativa por cada abono original, copiando el método histórico (se presupone devolución por el mismo método). Si el negocio devuelve por otro canal, definir cómo capturarlo antes de producción.
- Confirmación previa a cancelar; la usuaria confirma que ya devolvió el dinero. La reversión de un error informático no revierte una transferencia real.
- Mantener diseño, tablas y posiciones de formularios anteriores. Entrega final requerida: único XLSM con código integrado y probado, sin dependencias externas de uso. Esta entrega es XLSX + código separado exclusivamente para auditoría.
