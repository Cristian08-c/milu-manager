# Contrato de la API local v1

Prefijo `/api/v1`. Respuestas JSON UTF-8. Todas las mutaciones de negocio usan POST, un objeto JSON y la cabecera `Idempotency-Key` de 1 a 128 caracteres. El cliente genera una clave por intención, la conserva hasta conocer el resultado y la reutiliza con el mismo contenido si se pierde la respuesta. El recibo se guarda junto con la transacción. Una clave con otro comando o contenido devuelve 409.

## Sesión y errores

El anfitrión de escritorio podrá crear la aplicación con `application(db, puerto, secreto)`. Genera un secreto aleatorio por ejecución y lo conserva en memoria. El intercambio inicial requiere POST a `/session`, `X-Milu-Bootstrap` y el Origin exacto `http://127.0.0.1:<puerto>`. La respuesta devuelve `{"csrf":"…"}` y una cookie de sesión HttpOnly y SameSite=Strict. Las solicitudes posteriores llevan esa cookie. Cada POST requiere además el Origin y `X-CSRF-Token`. En GET se rechaza un Origin ajeno. Se validan Host con puerto y dirección remota. El adaptador que entrega las credenciales al WebView corresponde a la fase 3.

| HTTP | Interpretación |
|---|---|
| 200 | Consulta, cotización, recibo confirmado o repetición del recibo original. |
| 400, 413, 415 | Solicitud inválida, demasiado grande (límite de 1 MiB) o tipo de contenido incorrecto. |
| 403 | Sesión, origen, host, dirección remota o token inválidos. |
| 409 | Clave reutilizada, revisión o cotización desactualizada, conflicto de unicidad o integridad. |
| 422 | Campos desconocidos, datos faltantes, valor o acción comercial inválida. |
| 500, 503 | Error interno o de almacenamiento. El identificador técnico permite correlacionar el registro. Consultar la ficha y reintentar con la misma clave. Si la devolución real ya ocurrió, verificar el registro antes de tomar cualquier acción sobre el dinero. |

Los errores incluyen `error` y, cuando corresponde, `message` o `requestId`. Los campos monetarios de entrada aceptan texto en COP con punto decimal o enteros en pesos. Los importes de salida son **centavos enteros**. Las cantidades comerciales son enteros positivos. Las fechas programadas usan AAAA-MM-DD. Los instantes de registro, movimiento y entrega se generan en el backend, en UTC.

## Consultas

| Método y ruta | Resultado |
|---|---|
| GET /settings | Nombre comercial, contacto, tema y configuración inicial. |
| GET /catalog | Catálogos, variantes, versiones, ingredientes, excepciones y ajustes. Incluye inactivos para administración. La última versión de cada variante es la vigente. |
| GET /orders?page=1&size=25&q=texto&upcoming=0 | Filas con número, cliente, fecha, estado operativo, financiero, total, abonos y saldo. Tamaño de 1 a 200. Busca por número, texto de cliente o teléfono. Con upcoming=1 lista pendientes de entrega en orden programado, incluidos atrasados. |
| GET /orders/{id} | Cabecera, líneas y toppings históricos, movimientos, saldo y eventos de cambio. before_json y after_json contienen los documentos históricos serializados. |
| GET /drafts/nuevo o /drafts/{id} | Objeto draft con versión de escritura y payload, o null. Consultar no crea registros. |
| GET /finance?start=2026-11-01&end=2026-12-01 | Inicio inclusivo y fin exclusivo en Bogotá. period contiene sales, cost, profit, incoming, outgoing (negativo) y net. global contiene receivable y active. by_product y by_method usan nombres históricos. scheduled cuenta pedidos por estado y fecha programada. |
| POST /quote | Recibe lines y, en edición, order y revision. Devuelve líneas con snapshots de cálculo, total y quote. Es una lectura sin efecto contable. |

## Escrituras

Prefijo de cada comando en la tabla: `POST /commands/`. Los campos con interrogación son opcionales. Los atributos no enumerados se rechazan en los comandos tipados.

| Comando | Campos |
|---|---|
| products | name, unit (unidad, docena o evento), id?, active? |
| flavors, payment_methods | name, id?, active? |
| toppings | name, cost (costo universal positivo), id?, active? |
| variants | product, flavor, active?; una combinación identifica una variante. |
| recipes | variant, ingredients, labor, indirect, manual?; cada ingrediente incluye name, qty, used, bought y price. Unidades g, kg, ml, L, und. Devuelve id, version, base, suggested y below_cost. |
| overrides | product, topping, available, cost?; null o ausente hereda. Habilitar sin costo especial quita la excepción. |
| markup | value porcentual, por ejemplo "35.25". |
| settings | Uno o más de business_name, contact, theme (claro u oscuro) y setup_completed ("true" o "false"). |
| create | client, scheduled, lines, quote, phone?, notes?, advance?, draft_version?. advance contiene amount y method. Sin anticipo, omitir advance. |
| edit | order, revision, client, scheduled, lines, quote, phone?, notes?, draft_version?. Envía la composición completa propuesta. |
| pay | order, revision, amount, method. Disponible para activos y entregados con saldo. |
| state | order, revision, state. Admite Pendiente, En preparación y Listo para entregar. |
| deliver | order, revision. La venta se reconoce en esta entrega. |
| cancel | order, revision, refunded=true. Confirma la devolución completa fuera del aplicativo. Sin abonos, confirma el cierre sin devolución. |
| draft | version (0 al crear), payload, order? y revision? para edición. Devuelve la nueva versión. Payload es un objeto de formulario provisional; schema_version admite 1. |
| discard | version, order? para edición. |

Los catálogos con id actualizan su registro. Enviar el contenido completo, incluido active=false para desactivar. Los comandos de pedidos devuelven id, number, revision, total y balance. Una nueva línea incluye variant, qty y toppings? (lista de IDs). Para conservar una línea histórica, enviar su id y qty. Omitir toppings conserva los existentes, una lista explícita sustituye la selección. Cambiar variante equivale a retirar esa línea y añadir una nueva. Al confirmar un borrador recuperado se requiere su draft_version vigente.

## Ejemplo de alta

En una base de ensayo con la variante 1 configurada, solicitar primero la cotización.

```json
{"lines":[{"variant":1,"qty":2,"toppings":[]}]}
```

Enviar a create la misma selección y la huella devuelta por el servidor, junto con una nueva clave de idempotencia.

```json
{"client":"Ejemplo","scheduled":"2026-12-01","lines":[{"variant":1,"qty":2,"toppings":[]}],"quote":"<huella de /quote>"}
```

El ejemplo ejecutable completo, desde el intercambio de sesión hasta la consulta del saldo, está en test_http_workflow. [Pruebas del backend](../../tests/backend/test_motor.py)

La versión de borrador es un entero opaco devuelto por el servidor. Al guardar, descartar o confirmar, usar exactamente la versión recibida. Crear otro borrador después de descartar o confirmar asigna una versión distinta. Una edición pendiente conserva por separado la revisión del pedido sobre el que se inició. Si ésta cambió, la ficha requiere revisión antes de volver a guardar la propuesta.

## Preparación de fase 3

La revisión 2.1 añadió el procedimiento CLI de rescate. La interfaz HTTP implementada conserva las rutas anteriores. El contraste con las pantallas aprobadas identifica las ampliaciones propuestas y sus criterios de integración. [Contratos pendientes por pantalla](../fase-2.1/INTEGRACION.md)

## Escritorio · Pedidos (3B)

GET /orders/search devuelve items, total, page y size. Admite q, state (all, active, delivered, cancelled), scheduled_from y scheduled_to inclusivos y sort (recent, scheduled, balance). El total y la página se leen en una transacción. GET /orders conserva su forma original.

Antes de ejecutar create, edit, pay, state, deliver o cancel, el escritorio reserva en POST /intent un objeto con key, action y body. GET /intent devuelve pending con ese objeto o null. La reserva es exclusiva bajo bloqueo de escritura SQLite. Se ejecuta el comando con el body original e Idempotency-Key igual a key. Un resultado desconocido se consulta y reintenta con la misma reserva, incluso tras cerrar el proceso. El recibo se persiste junto con el cambio comercial. POST /intent/ack con key libera una reserva confirmada. Un rechazo definitivo del motor libera la reserva correspondiente y permite corregir la propuesta. La consulta del catálogo excluye el valor interno de la reserva.
