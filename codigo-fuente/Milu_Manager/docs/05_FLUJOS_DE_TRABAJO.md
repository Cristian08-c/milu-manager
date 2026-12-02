# 05 · Flujos operativos

## Preparación inicial
Instalar → abrir → asistente → Inicio vacío → crear producto, sabor y receta → configurar toppings universales si los usa → excepciones solo cuando se necesitan → registrar primer pedido. No obligar a configurar todos los catálogos antes de entrar al programa. Si falta método de pago, permitir crear en Ajustes o acción contextual sin perder borrador.

## Nuevo pedido
1. Abrir Nuevo pedido, recuperar borrador si corresponde o iniciar uno nuevo. Capturar cliente, teléfono opcional, fecha programada. El registro definitivo fija fecha de creación automáticamente.
2. Seleccionar producto y variante activa; cargar toppings efectivos. Añadir cantidad entera positiva y cero o más toppings; calcular precio con reglas vigentes. Agregar línea y repetir. Quitar o modificar antes de confirmar.
3. Mostrar total, costos solo en vista interna, anticipo opcional, método y saldo. Validar campos y mostrar vista previa. Autoguardar el borrador con debounce acotado (p. ej. 500 ms) y vaciar cola antes de cambiar de pantalla/salir. Indicar guardado/error del borrador.
4. Confirmar con token idempotente y transacción: validar versión de cotización/catálogo, crear pedido, líneas, snapshots, anticipo si existe, historial y retirar borrador. No persistir parcialmente. Si el precio vigente cambió, informar y pedir confirmación de diferencia, no cambiar silenciosamente.
5. Tras commit mostrar pedido confirmado y número, navegar a ficha; si falla solo la UI, comunicar «Pedido guardado» y permitir consultar, no invitar a repetir. Si no se confirmó, conservar borrador. Si respuesta se perdió, consultar/reintentar con mismo token.

## Gestionar y editar
Buscar → abrir ficha → ver información histórica. Editar únicamente activo; inicializar borrador con revisión vigente. Cantidades de líneas existentes preservan costo/precio unitario; líneas nuevas cotizan vigentes. Cambios de toppings según doc 01/08. Mostrar total previo, nuevo y saldo, bloquear si nuevo total inferior a abonos. Verificar revisión antes de confirmar; no borrar pagos, guardar antes/después, retirar borrador. Descartar borrador no cambia pedido confirmado. Cambiar fecha programada activo; fecha real automática e inmutable al entregar. Si usuario intenta salir con borrador que no se pudo guardar, advertir y ofrecer reintentar/descartar explícitamente.

## Cobrar
Ficha → Registrar abono → saldo actual, importe y método → validar positivo <= saldo → confirmar con token idempotente → movimiento independiente y actualización de saldo/estado. Pedido entregado con saldo admite pago. Cancelado/saldado no. Fecha del movimiento automática. No sobrescribir anticipo ni crear pago cero.

## Estado y entrega
Ficha → actualizar estado activo o marcar Entregado → confirmación → guardar fecha real y estado, registrar historial, recalcular consultas. Entrega con saldo permitida. Repetir entrega no genera nueva venta. No modificar terminales.

## Cancelación
Ficha activa → Cancelar → mostrar pagos por método y total a devolver; explicar que la devolución se hace fuera del sistema. Confirmar explícitamente que se realizó → transacción única crea devoluciones negativas vinculadas, marca Cancelado, registra historial, elimina borrador de edición si existiera. Si no había pagos, no crear movimiento ficticio. Mostrar saldo 0, historial intacto; venta/costo/utilidad reconocidos 0. Si falla persistencia después de devolución real, indicar que el dinero puede haberse devuelto fuera del programa y que debe verificar/reintentar registro, no pagar otra vez.

## Productos y toppings
Productos → crear o elegir variante → introducir receta completa, mano de obra, indirectos → comparar costo/precio sugerido/manual → confirmar nueva versión. Si cambia recargo general se recalculan cotizaciones nuevas; pedidos históricos intactos. Toppings → configurar costo universal positivo → automáticamente disponible en productos activos compatibles → añadir excepción opcional → bloquear, restaurar universal o desactivar global. Nunca exigir pares innecesarios. Desactivar catálogos usados no cambia pedidos existentes; editar cantidades históricas de una línea existente sigue permitido sin reactivar catálogo.

## Finanzas y exportación
Inicio o Finanzas → seleccionar informe/período → mostrar alcance y totales. Pedidos por fecha programada; ventas/utilidad por fecha real; caja por movimiento; cartera global o filtro identificado. Exportar individual o consolidado → diálogo de guardado → generar desde una lectura consistente → confirmar ruta y resultado. No cambiar base, no abrir Excel obligatoriamente.

## Respaldos y recuperación
Ajustes → Crear respaldo → mostrar ubicación/fecha/resultado; automático diario si hubo cambios. Restaurar → validar archivo, esquema, integridad y compatibilidad → explicar reemplazo y crear respaldo pre-restauración → detener escrituras y cerrar conexiones → reemplazar de manera segura, reabrir y verificar → si falla recuperar archivo anterior o bloquear y guiar al usuario. No borrar respaldos manuales automáticamente. Al actualizar o desinstalar, datos no se eliminan por defecto.
