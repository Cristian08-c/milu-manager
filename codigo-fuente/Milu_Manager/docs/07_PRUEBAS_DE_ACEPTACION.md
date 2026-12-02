# 07 · Plan de pruebas de aceptación

Todos los casos están **pendientes de implementación y ejecución**. Usar una DB temporal separada, fixtures sintéticos y reloj controlable. Cada caso debe tener preparación, acción, resultado esperado, evidencia, entorno y estado (aprobado/fallido/no ejecutado). pytest para dominio/DB/API, pruebas UI para interacción, Windows real para empaquetado. El código antiguo de Excel no demuestra que estos casos pasan. No usar datos reales.

## Costos y catálogo
| ID | Escenario | Resultado esperado |
|---|---|---|
| C01 | Materia prima 25.000 + mano de obra 10.000 + indirectos 5.000, 35 % | Costo 40.000; precio 54.000. |
| C02 | Harina 250 g a 5.000/kg; leche 250 ml a 4.200/L | 1.250 y 1.050; inversas kg/g, L/ml también correctas. |
| C03 | g con L, cantidad cero/negativa, unidad desconocida, texto inválido | Rechazar sin persistir. |
| C04 | Receta guardada, modificar ingrediente | Nueva versión y desglose recuperable, histórico anterior intacto. |
| C05 | Docena como unidad comercial con costo calculado para una docena | Cantidad 2 multiplica por 2, no por 24. |
| C06 | Producto/sabor repetido; sabor no existente; desactivar variante | Rechazar duplicado/inválido; no ofrecer inactivos. |
| C07 | Cambiar recargo a 40 %, volver a 35 % | Cotizaciones nuevas correctas; pedidos anteriores no cambian. |
| C08 | Precio manual menor al costo | Advertir pérdida, respetar decisión provisional; precio final >0. |
| C09 | Decimal con medio centavo y valores límite | HALF_UP consistente; sin float, desbordamiento rechazado. |
| C10 | Alta de muchos productos/sabores/ingredientes | Sin límite artificial, búsqueda y persistencia. |

## Toppings y precios
| ID | Escenario | Resultado esperado |
|---|---|---|
| T01 | Base 40.000, topping 10.000, 35 % | Costo 50.000, precio 67.500, utilidad 17.500. |
| T02 | Base 40.000, toppings 5.000 + 3.000 | Precio 64.800, costo 48.000. |
| T03 | Manual base 55.000, topping 10.000 | Precio 68.500; no doble recargo. |
| T04 | Manual 60.000, toppings 10.000 + 5.000 | Precio 80.250, costo 55.000, utilidad 25.250. |
| T05 | Sin toppings, sin manual | 54.000. |
| T06 | Arequipe universal 2.000 sin excepciones | Disponible en ponqué, donita y cupcake; adicional 2.700. |
| T07 | Excepciones ponqué 10.000, donita 800 | Costos 10.000/800/2.000, adicionales 13.500/1.080/2.700. |
| T08 | Cambiar universal a 3.000, quitar excepción ponqué | Excepción donita intacta, ponqué y cupcake usan 3.000, históricos intactos. |
| T09 | Bloquear pareja, rehabilitar sin excepción, desactivar global | No ofrecer/rechazar forzado; vuelve universal; inactivo prevalece. |
| T10 | Universal/especial cero, negativo, texto, 0,001; especial vacío | Rechazar inválidos; especial vacío hereda; universal sin configurar no disponible. |
| T11 | Varios toppings distintos y envío de duplicado | Aceptar distintos, rechazar duplicado; conservar snapshots. |
| T12 | Cambiar nombre, costo y recargo tras pedido | No alterar nombres/costos históricos ni gráficos de venta previa. |

## Pedidos y edición
| ID | Escenario | Resultado esperado |
|---|---|---|
| P01 | 2 ponqués a 67.500 + 12 cupcakes a 5.400 | Un pedido, 2 líneas, total 199.800. |
| P02 | Fecha automática, programada elegida, teléfono vacío | Guardar correctamente; nombre obligatorio. |
| P03 | Pedido sin líneas, cantidad decimal/cero, manipular precio API | Rechazo; backend calcula precio. |
| P04 | Cambia catálogo entre preview y confirmar | Informar diferencia, no aceptar silenciosamente. |
| P05 | Guardar 2 ponqués a 50.000, precio sube a 60.000, cantidad cambia a 3 | Total 150.000, unidad histórica intacta; historial. |
| P06 | Añadir línea nueva después de cambio de catálogo | Línea nueva vigente; anteriores intactas. |
| P07 | Total 100.000, abono 80.000, reducir total a 60.000 | Rechazo, sin cambios ni devolución. |
| P08 | Reducir total exactamente a lo abonado | Aceptar y derivar Pagado. |
| P09 | Cambiar fecha programada y datos cliente activos | Historial antes/después; no cambiar fecha registro. |
| P10 | Quitar línea con toppings, conservar snapshot en historial | No perder datos anteriores; no quitar última línea. |
| P11 | Añadir/quitar toppings de línea existente | Conservados históricos; nuevos al costo actual, recargo histórico; verificar doc 08. |
| P12 | Editar entregado/cancelado, reactivar o cancelar entregado | Rechazo; sí cobrar entregado con saldo. |
| P13 | Doble clic Guardar, reintentar mismo token después de perder respuesta | Un pedido y un anticipo; mismo resultado. |
| P14 | Mismo token con datos distintos, revisión obsoleta | Conflicto; sin sobrescritura. |
| P15 | Error tras encabezado o tras primera línea | Rollback completo, borrador conservado. |
| P16 | Commit correcto y fallo al limpiar UI | Confirmar que guardó; no duplicar. |
| P17 | Cerrar/reabrir borrador nuevo/edición | Recuperar campos sin afectar pedidos/pagos; descartar explícito. |
| P18 | Error de autoguardado al cerrar, o borrador obsoleto | Advertencia y recuperación/control de revisión, no sobrescritura silenciosa. |
| P19 | Solo consultar pedido | No crear borrador ni aviso falso. |

## Finanzas, pagos, devoluciones
| ID | Escenario | Resultado esperado |
|---|---|---|
| F01 | 150.000 con pagos 50.000 + 30.000 + 70.000 | Tres movimientos, saldo cero, Pagado. |
| F02 | Pago cero/negativo/excede saldo/sin método/inactivo | Rechazar sin movimiento. |
| F03 | Cambiar estado operativo a preparación después de pagar | Sigue Pagado. |
| F04 | Pedido 150.000 costo 100.000, pago 60.000, entregar | Antes: venta/utilidad cero; después venta 150.000, utilidad 50.000, saldo 90.000. |
| F05 | Entrega repetida y pago posterior | Fecha real inmutable, sin duplicar venta; abono válido si saldo. |
| F06 | Cancelar activo sin pagos | Historial, saldo cero, financiero no aplica, sin movimientos cero. |
| F07 | Cancelar con pagos 50.000 + 30.000 | Dos negativos vinculados, neto cero, saldo cero, históricos conservados. |
| F08 | Cancelar completamente pagado, repetir acción, intentar abonar | Una devolución por pago; bloquear pagos/cancelación repetida. |
| F09 | Rechazar confirmación de cancelación | Ningún cambio. |
| F10 | Pago 80.000 mes A y devolución mes B | Caja A +80.000, B −80.000, acumulado cero; ventas/costos/utilidad cero. |
| F11 | Error tras primera devolución o antes de cambiar estado | Rollback; mostrar que fallo informático no revierte dinero real; reintento idempotente. |
| F12 | Entrega programada en A, real en B, pago en C | Resumen A, venta/utilidad B, caja C. |
| F13 | Pendiente/preparación/listo/entregado/cancelado | Solo entregado tiene utilidad realizada; cancelado importes reconocidos cero. |
| F14 | Varios pagos y líneas en mismo pedido | Sin multiplicar importes por joins. |
| F15 | Renombrar producto y método de pago después de venta | Gráficos y movimientos históricos conservan nombres. |
| F16 | Cartera global incluye entregados con deuda; cancelar activo | Saldo correcto; filtro programado identificado. |

## Persistencia, seguridad, exportaciones y rendimiento
| ID | Escenario | Resultado esperado |
|---|---|---|
| S01 | Cerrar/reabrir con datos confirmados | Persistencia, sin duplicados ni reaparición de borrador confirmado. |
| S02 | Dos escrituras simultáneas sobre mismo pedido | Restricciones/revisión/serialización impiden exceder saldo. |
| S03 | Disco lleno o fallo de commit | No confirmar guardado falso; estado consistente o error explícito. |
| S04 | Cierre forzado durante transacción controlada | Verificar DB al reabrir, sin escritura parcial; documentar límites. |
| S05 | Respaldo manual y automático con WAL activo | Archivo consistente, integridad/FK correctas, restaurable. |
| S06 | Restaurar copia válida y luego corrupta/incompatible | Válida restaura; inválida se rechaza sin tocar original. |
| S07 | Error en restauración/migración | Recuperar original verificable o bloquear y advertir. |
| S08 | Rotación diaria/semanal | Retener 7 diarios/4 semanales; preservar manuales y último válido. |
| S09 | Abrir segunda instancia | Activar primera o mensaje claro, no segundo escritor. |
| S10 | Acceso LAN/origen ajeno/token inválido/CSRF | Rechazar; local autorizado funciona. |
| S11 | Texto malicioso XSS y nombre =HYPERLINK(...) en exportación | Texto escapado, no ejecutar fórmula/script. |
| S12 | Exportar pedidos, ventas, pagos, catálogo con filtros y consolidado | XLSX abre, tipos numéricos, totales y fechas coinciden con API; sin macros. |
| S13 | Exportación falla o usuario cancela ruta | No alterar DB ni sobreescribir archivo previo. |
| S14 | Sin red, bloquear conexiones externas | Todas las funciones habituales operativas, sin recursos CDN. |
| S15 | 50.000 pedidos sintéticos, varias líneas/pagos | Medir inicio, búsquedas, navegación, consultas, memoria y CPU; objetivos doc 02. |
| S16 | Generar respaldo/exportar grande mientras se navega | UI responde y muestra progreso; datos consistentes. |

## UI e instalación real
| ID | Escenario | Resultado esperado |
|---|---|---|
| U01 | Asistente primera apertura y posteriores | Solo primera vez; configuración persiste. |
| U02 | Claro/oscuro, 1366×768/1920×1080, DPI 100/125/150 % | Sin solapamiento, contraste y foco legibles. |
| U03 | Ventana personalizada, teclado, resize/max/min/cerrar | Controles reales y accesibles. |
| U04 | Registrar pedido mixto y cobrar/cambiar estado desde ficha | Sin reingresar datos ni recorrer pantallas dispersas. |
| U05 | Maestro vacío y campos inválidos | Estados vacíos útiles, errores claros, sin datos ficticios. |
| U06 | Escribir nombre/cantidad sucesivamente | Sin parpadeo, pérdida de foco o recarga global. |
| W01 | Windows 11 limpio offline, sin Python/Node/Excel | Instalación, acceso directo, apertura y operaciones básicas correctas. |
| W02 | WebView2 ausente (entorno de prueba) | Instalador detecta/instala runtime offline y abre. |
| W03 | Actualizar versión con datos reales simulados | Datos conservados, migración y respaldo verificados. |
| W04 | Desinstalar/reinstalar | Datos y respaldos conservados; no reinicializar. |
| W05 | Cerrar aplicación | Sin servidor/procesos huérfanos, lock liberado. |
| W06 | Ejecutar desde ruta con espacios/acentos, cuenta estándar | Funciona sin escribir en carpeta protegida ni pedir admin innecesariamente. |

## Cierre
Antes de producción: todos los casos críticos de precio, transacción, edición, pago, cancelación, respaldo, seguridad e instalación deben aprobarse. Documentar cualquier prueba no ejecutada y su razón; no ocultar errores. Auditor independiente compara código, resultados y reglas. No entregar al negocio mientras falten pruebas funcionales Windows e instalador limpio.
