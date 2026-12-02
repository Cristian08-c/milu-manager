# Matriz de trazabilidad · fases 2 y 2.1

Los 85 identificadores corresponden a las filas del [plan de aceptación](../07_PRUEBAS_DE_ACEPTACION.md). Cada prueba de pytest contiene la preparación, la acción y las aserciones sobre el resultado. Usa una base temporal por caso. Las fechas y los pagos de ejemplo se controlan desde la fixture Kitchen. En la columna de evidencia, los nombres cortos identifican funciones con prefijo `test_` en [la suite inicial](../../tests/backend/test_motor.py) y [la suite de cierre](../../tests/backend/test_cierre.py). El [JUnit de cierre](resultados/cierre.xml) registra cada ejecución, incluidos los parámetros. La [regresión visual](resultados/regresion-visual.json) corresponde al prototipo aislado en Firefox sobre Linux.

La revisión 2.1 volvió a ejecutar las 83 pruebas de fase 2 y añadió 30 regresiones. El informe JUnit registra 113 casos aprobados con transporte local real. Los contratos pendientes para las pantallas de fase 1.1 se detallan en el documento de integración. [Pruebas de auditoría](../../tests/backend/test_auditoria_21.py) · [JUnit 2.1](../fase-2.1/resultados/pytest.xml) · [Contratos de fase 3](../fase-2.1/INTEGRACION.md)

**Motor** indica que la aserción de negocio se ejecutó en el backend de fase 2. **Parcial** identifica la parte verificada y la comprobación que falta. **Posterior** identifica un escenario cuyo resultado final depende de otra fase. La numeración de los escenarios y el número de ejecuciones pytest son independientes.

| ID | Regla o escenario | Alcance y evidencia |
|---|---|---|
| C01 | Costo 40.000 y sugerido 54.000 | Motor · recipe_versions, quote_markup_round_trip, precio_costo_y_utilidad_por_entrega |
| C02 | Conversión masa y volumen en ambos sentidos | Motor · conversion |
| C03 | Dimensiones incompatibles, cantidad inválida, sin persistencia | Motor · invalid_unit, invalid_money, receta_invalida_conserva_version |
| C04 | Versionar receta y conservar ingredientes | Motor · recipe_versions, many_ingredients, history |
| C05 | Cantidad de docenas según unidad comercial | Motor · documented_order, historical_quantity |
| C06 | Identidad por pareja, FK y desactivación | Motor · invalid_catalog, schema_validation, empty_restart. El comando de variantes actualiza una pareja existente. La selección visual de opciones productivas corresponde a la integración. |
| C07 | Cambiar y revertir recargo | Motor · quote_markup_round_trip |
| C08 | Manual bajo costo y advertencia | Motor · invalid_catalog comprueba below_cost. La presentación productiva queda para la interfaz. |
| C09 | HALF_UP, tipos y límite en centavos | Motor · cents, invalid_money, conversion |
| C10 | Catálogos extensos y muchos ingredientes | Parcial · catalogo_extenso_reapertura, many_ingredients verifican 46 variantes y 120 ingredientes. La búsqueda interactiva sobre el catálogo persistido queda para fase 3. |
| T01 | Base con topping de 10.000 | Motor · precio_costo_y_utilidad_por_entrega, markup |
| T02 | Dos toppings de 5.000 y 3.000 | Motor · precio_costo_y_utilidad_por_entrega |
| T03 | Manual de 55.000 con topping | Motor · precio_costo_y_utilidad_por_entrega |
| T04 | Manual de 60.000 con dos toppings, costo y utilidad | Motor · precio_costo_y_utilidad_por_entrega |
| T05 | Sin topping ni manual | Motor · precio_costo_y_utilidad_por_entrega |
| T06 | Universal de 2.000 en tres productos | Motor · excepciones_independientes |
| T07 | Especiales por producto e importe adicional | Motor · new_quote_after_override, excepciones_independientes |
| T08 | Cambio universal, retirar excepción e históricos | Motor · excepciones_independientes |
| T09 | Bloqueo local, rehabilitación e inactividad global | Motor · exceptions |
| T10 | Costos inválidos y especial vacío | Motor · invalid_catalog, new_quote_after_override, excepciones_independientes. En JSON el campo vacío se representa con null u omisión. |
| T11 | Toppings distintos y duplicados | Motor · invalid_lines, history, precio_costo_y_utilidad_por_entrega |
| T12 | Nombres e importes congelados | Motor · history, financial_history, excepciones_independientes |
| P01 | Pedido mixto de 199.800 | Motor · documented_order |
| P02 | Registro automático, fecha programada, nombre y teléfono | Motor · schema_validation |
| P03 | Líneas y cantidades inválidas o precio enviado por cliente | Motor · invalid_lines |
| P04 | Catálogo cambia después de la cotización | Motor · invalid_lines, quote_markup_round_trip |
| P05 | Editar cantidad con precio histórico | Motor · historical_quantity |
| P06 | Añadir línea a precios vigentes | Motor · history |
| P07 | Rechazar total menor a lo abonado | Motor · saldo_al_editar_y_borrador_obsoleto |
| P08 | Reducir total exactamente al valor abonado | Motor · saldo_al_editar_y_borrador_obsoleto |
| P09 | Editar cliente y fecha conservando registro | Motor · saldo_al_editar_y_borrador_obsoleto, edit_payment_floor, history |
| P10 | Eliminar línea con snapshot y conservar última línea | Motor · removed_line_audit |
| P11 | Añadir, conservar y retirar toppings históricos | Motor · history, retirar_topping_conserva_base_y_otros_costos |
| P12 | Cierres terminales y cobro posterior a entrega | Motor · delivered, finanzas_en_todos_los_estados |
| P13 | Repetición de un alta con anticipo | Motor · concurrent_same_key, response_retry_with_deposit |
| P14 | Token reutilizado y revisión desactualizada | Motor · history, edit_payment_floor, concurrent |
| P15 | Error tras cabecera o línea | Motor · fallo_durante_alta (dos puntos de inyección), atomic_draft |
| P16 | Commit correcto y fallo de limpieza en interfaz | Parcial · response_retry_with_deposit comprueba el recibo tras perder la respuesta. Falta provocar el fallo de limpieza en el frontend integrado. |
| P17 | Recuperar y descartar borrador nuevo o de edición | Motor · atomic_draft, edit_restart, discard_stale_confirmation |
| P18 | Autoguardado fallido al cerrar o ficha desactualizada | Parcial · draft_conflict, saldo_al_editar_y_borrador_obsoleto, discard_stale_confirmation. Pendiente el aviso de cierre del escritorio. |
| P19 | Consulta sin crear borrador | Motor · rechazos_y_consulta_sin_borrador |
| F01 | Tres abonos liquidan el saldo | Motor · lifecycle |
| F02 | Rechazar sobrepago, cero, negativo o método inválido | Motor · payment_validation, rechazos_y_consulta_sin_borrador |
| F03 | Cambio operativo conserva estado financiero | Motor · lifecycle |
| F04 | Entrega con saldo y reconocimiento por entrega | Motor · financial_history, finanzas_en_todos_los_estados |
| F05 | Entrega repetida y pago posterior | Motor · delivered |
| F06 | Cancelación sin pagos | Motor · cancel sin anticipo |
| F07 | Devolución exacta por abono original | Motor · cancel, finanzas_en_todos_los_estados, frozen_payment_method |
| F08 | Cancelar pagado, impedir doble cancelación y cobros | Motor · cancel con anticipo, finanzas_en_todos_los_estados |
| F09 | Rechazar confirmación de cancelación | Motor · cancel con refunded=false |
| F10 | Caja en dos meses distintos por pago y devolución | Motor · cancel, finanzas_en_todos_los_estados |
| F11 | Fallo durante devoluciones y reintento | Parcial · interrupted_refund demuestra rollback y reintento. Falta comprobar el aviso a la operadora en la ficha integrada. |
| F12 | Programación, entrega y caja por fechas independientes | Motor · snapshot_date_groups, delivered |
| F13 | Solo entrega reconoce utilidad | Motor · finanzas_en_todos_los_estados, cancel |
| F14 | Varias líneas y varios pagos sin doble conteo | Motor · entregado_con_varias_lineas_y_abonos |
| F15 | Agrupar por nombres históricos | Motor · financial_history, frozen_payment_method |
| F16 | Cartera con entregados y baja al cancelar | Motor · finanzas_en_todos_los_estados, snapshot_date_groups |
| S01 | Persistencia al reabrir y borrador retirado al confirmar | Motor · empty_restart, edit_restart, atomic_draft, response_retry_with_deposit |
| S02 | Escrituras simultáneas | Motor · concurrent, concurrent_same_key |
| S03 | Espacio insuficiente y fallo de commit | Motor · declined_disk_write provoca SQLITE_FULL; commit_failure provoca rechazo al confirmar. |
| S04 | Cierre forzado a mitad de transacción | Motor · process_crash termina un proceso hijo y comprueba integridad al reabrir. |
| S05 | Respaldo manual y automático con WAL | Motor · copia_con_wal_sin_checkpoint mantiene un lector abierto. rotation y cli_serve_cierre_linux ejercitan copias automáticas. Regresiones 2.1 · cierre_actualiza_solo_con_cambios, fallo_escritura_conserva_generacion, interrupcion_real_publicacion, arranque_y_cierre_real_con_respaldo_danado |
| S06 | Restauración válida, corrupta e incompatible | Motor · backup, checksum, restauracion_incompatible. Regresiones 2.1 · danada_y_formato_anterior, fuente_invalida_intacta_antes_de_rescate, rescate_cli_preserva_originales_y_auxiliares, principal_ausente_sin_auxiliares |
| S07 | Recuperación ante fallo de migración o restauración | Motor · migration_error, restore_recovery, bloqueo_si_falla_recuperacion. Regresiones 2.1 · rescate_fallido_se_reanuda, rescate_interrumpido_en_otro_proceso, fallo_copia_previa_no_reemplaza_base_sana |
| S08 | Retención diaria/semanal y copia manual | Motor · rotation simula actividad en 35 fechas. Pendiente observación prolongada en escritorio. Regresiones 2.1 · legacy_vigente_y_cambio_de_periodo, recuperacion_fallida_mantiene_ultima_valida, destino_exclusivo_y_rutas_reservadas |
| S09 | Segunda instancia | Parcial · instance, cli_serve_cierre_linux verifican contención, mensaje y liberación en Linux. Falta Windows. Regresiones 2.1 · cli_rescate_rechaza_segunda_instancia |
| S10 | Acceso local, host, origen, sesión y CSRF | Motor · api, http_workflow, rechazos_y_consulta_sin_borrador y waitress_loopback. El origen remoto se simula en Flask. El intercambio autorizado usa TCP real en loopback. |
| S11 | Texto en UI y fórmulas en Excel | Posterior · pendiente renderizado de datos persistidos y exportador XLSX en fase 3. |
| S12 | Exportaciones individuales y consolidado | Posterior · pendiente el exportador de fase 3 y la comparación con la API. |
| S13 | Error de exportación o cancelación de ruta | Posterior · pendiente archivo y selector de destino reales. |
| S14 | Uso habitual sin red | Parcial · suite local, activos empaquetados y prototipo desde disco. Pendiente ejecutar el aplicativo integrado con red externa bloqueada. |
| S15 | Carga de 50.000 pedidos | Parcial · medir.py y rendimiento-cierre.json cubren SQL, índices y escrituras de servicios en Linux. Faltan arranque, navegación y recursos de todo el escritorio Windows. |
| S16 | Copia o exportación grande durante navegación | Posterior · concurrencia con la UI y progreso requieren integración. |
| U01 | Asistente inicial y persistencia | Parcial · http_workflow verifica preferencias; regresión visual del asistente de cuatro pasos. Pendiente primera y segunda apertura integradas. |
| U02 | Temas, resoluciones y DPI | Parcial · 118 recorridos visuales, dos temas y tamaños, zoom CSS. Pendiente DPI nativo con WebView2. |
| U03 | Marco nativo, teclado y gestión de ventana | Posterior · pendiente prueba de controles de ventana reales en Windows. |
| U04 | Pedido mixto y gestión desde ficha | Parcial · regresión visual, documented_order y http_workflow. Falta un recorrido integrado. |
| U05 | Maestro vacío y errores en pantalla | Parcial · empty_restart y regresión inicio-vacio. Falta comprobar juntos interfaz y persistencia. |
| U06 | Escritura sin perder foco | Parcial · recorrido de escritura en Firefox. Pendiente UI conectada en WebView2. |
| W01 | Instalación Windows limpia y offline | Posterior · fase 5, pendiente Windows 11 x64. |
| W02 | WebView2 ausente | Posterior · fase 5, pendiente instalador offline y máquina de prueba. |
| W03 | Actualización con datos sintéticos existentes | Posterior · fase 5, pendiente actualización del producto instalado. |
| W04 | Desinstalar y reinstalar conservando datos | Posterior · fase 5, pendiente instalador. |
| W05 | Cierre sin procesos huérfanos en Windows | Posterior · fase 5. cli_serve_cierre_linux solo cubre backend Linux. |
| W06 | Ruta con espacios/acentos y cuenta estándar | Posterior · fase 5, pendiente instalación y uso en Windows. |
