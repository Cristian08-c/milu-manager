# La magia de Milú — tercera auditoría técnica

Esta edición responde a la segunda revisión independiente. El XLSX se conserva **idéntico byte a byte** al de Auditoría 2 (solo cambia el nombre), porque los hallazgos afectan al código VBA. No se cambia diseño, posiciones, fórmulas, reglas de precios, compatibilidades ni devoluciones.

## Archivos
- `La_Magia_de_Milu_Auditoria_4.xlsx`: libro preparado, sin macros incorporadas.
- `VBA/`: cinco módulos completos y eventos de ThisWorkbook, Windows-1252.
- `REGLAS_DE_NEGOCIO.md`: reglas vigentes, sin cambios funcionales.
- `INTEGRACION.txt`: instalación para desarrolladores en Excel Windows.
- `ACEPTACION.txt`: 47 escenarios, los 36 originales más 11 nuevos.
- `CAMBIOS_Y_VERIFICACION.txt`: cambios, comprobaciones y limitaciones.

## Encargo al auditor
Revisar `ConfirmarCambio`, `RevertirCambio`, `RestaurarEntrada`, `PasoRecuperacion`, `EjecutarMilu`, `FirmaEdicion`, `HayBorradores` y eventos de ThisWorkbook. Comprobar las siete operaciones de guardado y los escenarios 16, 17, 23, 33–35 y 37–47. Validar especialmente que los errores después de Save no induzcan a duplicar registros, que la recuperación no silencie errores y que una consulta no genere falsas advertencias. No confundir comprobación estática con ejecución.

Compilar en Excel de escritorio Windows e instalar en una copia local. Ejecutar los 47 casos, registrar evidencia y conservar una copia previa al ensayo. No usar macros directas de guardado: el flujo soportado es el botón que llama a EjecutarMilu. Mantener eventos habilitados para la apertura, cierre y guardado manual; el dispatcher los deshabilita temporalmente durante las operaciones. Las inyecciones de fallos solo se hacen en copias desechables.

No se añade una forma nueva de devolución: sigue siendo por el método original. El precio unitario histórico del detalle cancelado permanece visible tal como en la edición previa. No se cambió la presentación por petición expresa de la auditoría.

**No es entrega de producción.** Falta compilar, ejecutar las pruebas, comprobar recuperación real y producir un XLSM integrado. El bloqueo y diario son de sesión VBA, no protección durable frente a un reinicio del proyecto, apagado forzoso, macros/eventos desactivados ni corrupción del disco. Ante una recuperación dudosa, cerrar sin guardar y revisar el archivo y el respaldo antes de continuar. El cliente no debe ensamblar módulos.


## Edición 4 — navegación
Auditar especialmente los 22 enlaces del menú Inicio, los retornos, la barra de pestañas y los eventos de apertura/instalación. Se mantienen las reglas y casos 01–47. Casos 48–53 agregados. Las macros todavía requieren integración y ejecución en Excel.
