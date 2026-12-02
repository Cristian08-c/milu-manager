# Milú Manager · Guía de uso provisional

La Magia de Milú — Un hechizo dulce. No usar datos comerciales hasta validar la versión instalada.

## Primera apertura y catálogo
Completa el asistente: nombre comercial, contacto opcional, recargo general inicial 35 %, métodos de pago, tema y copia externa opcional. En Productos pulsa Nueva variante; registra los productos y sabores que falten, crea la combinación y su receta. Ingresa cantidad usada y unidad (g/kg/ml/L/und), precio por unidad comprada, mano de obra y gastos indirectos. Guarda: el motor calcula el costo y el sugerido en COP. Si escribes un precio manual se usa como base; el precio sugerido sigue siendo una referencia. Registra toppings universales y excepciones por producto en la pestaña Toppings. Desactiva registros que ya no uses; los históricos se conservan.

## Pedidos y cobros
En Pedidos, Nuevo pedido: escribe cliente, fecha programada DD/MM/AAAA, agrega productos y toppings, cantidades y anticipo opcional. Revisa la cotización y confirma una vez. Consulta y cambia el estado en la ficha. Puedes editar un pedido activo sin alterar precios históricos de líneas existentes; si el total queda por debajo de los abonos, el programa rechaza el cambio. Registra cada pago por separado. Entregado puede conservar saldo pendiente. No registres otra vez una operación si la respuesta se perdió: entra a Pedidos y usa Consultar y reintentar. Cancelar solo un pedido activo: confirma la devolución real completa una sola vez; el sistema conserva pagos y registra los movimientos negativos. No confundir la operación contable con la devolución bancaria real.

## Ejemplo en COP
Ingredientes $25.000 + mano de obra $10.000 + indirectos $5.000 = costo $40.000. Con recargo del 35 %, precio $54.000. Un anticipo de $20.000 y abono de $15.000 dejan saldo $19.000. Antes de entregar no hay venta realizada; al confirmar entrega se reconocen $54.000 de venta y $14.000 de utilidad. Caja del período es dinero recibido menos devoluciones según fecha de movimiento. La cartera global incluye saldos de entregados.

## Finanzas y archivos
Inicio muestra resumen y próximas entregas. En Finanzas selecciona período: ventas/utilidad por entrega real, caja por movimiento y cartera global. Informes y exportaciones genera XLSX de pedidos, ventas, pagos, catálogo o consolidado. Los XLSX son consultas, no respaldos para importar.

En Ajustes crea respaldo manual y elige una carpeta externa preferiblemente en otro disco. La copia SQLite y su manifiesto JSON deben mantenerse juntos. Retención automática: 7 diarias y 4 semanales si hubo cambios. Si hay operación financiera pendiente, se aplaza la copia: resuélvela primero. Restaurar sustituye datos activos; comprueba fecha y origen de la copia, conserva la copia previa y verifica pedidos después. No copies únicamente milu.db mientras la app está abierta.

## Soporte
Cierra desde la ventana normal. Guarda una copia externa antes de actualizaciones. En Windows los datos están en `%LOCALAPPDATA%/MiluManager`, separados del programa. Si aparece error de apertura, no borres la carpeta de datos. Consulta logs y solicita soporte. No compartas bases, respaldos ni información de clientes sin autorización.
