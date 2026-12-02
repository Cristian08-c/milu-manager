# Estabilización 01 · Milú Manager

**Candidata a regresión y empaquetado; no certificada para producción.** Base: tar.gz del proyecto 3C y los cinco archivos de la actualización visual aprobada por el usuario. El paquete no incluye ni toca bases de datos del negocio, entorno virtual ni Git. No modifica las fórmulas financieras, esquema, migración o aspecto general aprobado.

## Hallazgos y correcciones

- Respaldo automático: una intención financiera persistida (por ejemplo un pago confirmado en SQLite cuya respuesta se perdió) hacía posible publicar y retener una copia que el propio restaurador rechazaría. Se aplaza el respaldo automático mientras haya intención; se rechaza el manual con aviso explícito y se verifica el snapshot también para cubrir la carrera entre comprobación y escritura. No se podan copias válidas en este caso. Se revisan generaciones anteriores con intención pendiente y se reemplazan únicamente después de producir una válida. No se altera la contabilidad ni el acuse.
- Configuración externa: JSON truncado o de tipo erróneo podía romper la consulta del panel. Se valida tipo y ruta absoluta externa; se informa el problema y permite quitar o reconfigurar la carpeta. No se elimina automáticamente la configuración ni las copias.
- Lanzador: preparación de rutas de recursos congelados (`_MEIPASS`), diálogos `FileDialog` de pywebview 6.2.1, registro rotativo del backend en datos de usuario, mensaje de fallo de inicio/cierre en Windows, conservación de `run_js` con CSP estricta. El CLI de rescate carga Flask solo para servir; las operaciones de mantenimiento no requieren el transporte HTTP.
- Catálogo: índices Map memoizados para productos, sabores y última receta; evita recorridos anidados por cada fila sin tocar los cálculos del backend. Se muestra aviso de precio manual inferior al costo, después del cálculo oficial al guardar y en resumen. No hay cotización previa de receta; queda como limitación de UX.
- Pruebas de navegador 3A adaptadas a asistente de cuatro pasos, catálogo y diálogos; 3B y 3C actualizan el selector de fieldset. La prueba de duplicados, cálculo, persistencia, errores y deactivación se conserva. Falta ejecutar los nuevos recorridos reales con Firefox y Waitress.

## Evidencia actual

- **120 pruebas aprobadas, 10 omitidas, 0 fallidas**, en Python 3.13.5/Linux. Incluye 6 pruebas nuevas (5 variantes de configuración dañada y una prueba de intención/copia/restauración). Las pruebas HTTP no se ejecutaron: Flask y Waitress no están instalados y no hay descarga de dependencias disponible. En una copia temporal exclusiva de pruebas se convirtió el import de `application` en import diferido con `pytest.importorskip`; los tests productivos no se alteraron para omitir resultados. Los casos omitidos se enumeran en `regresion-linux.txt` (7 HTTP, 3 Waitress). El CLI de mantenimiento sí se pudo probar sin Flask.
- Se volvió a recorrer el HTML autocontenido en Chromium usando respuestas ficticias representativas del contrato API, no un backend HTTP. 34 peticiones de fixture, 0 errores JS, 20 capturas (incluidas dos de antes); ambas apariencias y anchos 830/1366/1920. Se conserva el HTML de producción con `fetch` real y huella CSP verificada. No equivale a una regresión integrada. Transpilación TypeScript 5.8.3 sin diagnósticos sintácticos; compilación estricta con 6.0.3 y tipos fijados sigue pendiente.
- `node --check` en los tres recorridos actualizados y compilación sintáctica de Python/spec. No se dispone de PowerShell, Inno Setup, PyInstaller para Windows o Qt/WebView2 nativos en este entorno.
- Medición sintética actual en Intel Xeon Platinum 8370C del contenedor, 50.000 pedidos y 99.999 líneas/movimientos: p95 página 3,796 ms, búsqueda 28,902 ms, informe financiero 302,977 ms, alta 17,837 ms. Base ~30,4 MiB y pico del proceso de medición ~129,5 MiB. No es la RAM de la app ni un ensayo comparable con el portátil de la fase 2; no afirmar mejora porcentual. Se conservan los datos de 100 y 5.000 pedidos en JSON.

## Instalador: preparado, no compilado

Se incluyen icono derivado del logo, spec onedir, requisitos de build separados sin Qt/pytest, script PowerShell e Inno Setup en español, acceso directo, instalación por usuario y opción de runtime WebView2 offline oficial. El tamaño no está medido. El objetivo pequeño de 50/100 MB es aspiracional, no motivo para sacrificar dependencias. Los límites originales de docs/02 son más amplios. El runtime offline opcional aumenta el tamaño. No hay firma comercial; falta generar inventario de licencias completo y verificarlo en build. Se consultó documentación de PyInstaller (https://pyinstaller.org/en/stable/runtime-information.html) y Microsoft (https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution).

## Puertas pendientes de entrega

1. Ejecutar `scripts/verificar_integracion.sh` en CachyOS con dependencias existentes y TypeScript exacto, guardar salida y corregir cualquier fallo sin cambiar el diseño aprobado. Asegurar que las pruebas no reduzcan aserciones.
2. Cerrar los escenarios P18, S13, S16, U02–U06 y revisar C06/C08, búsqueda con tildes y límites técnicos; ver matriz 85. No se declara auditoría completa de seguridad ni aceptación final.
3. Medir arranque, RAM/CPU del árbol completo, navegación y cierre (advertencias Qt), especialmente Windows nativo; verificar diálogos, respaldo externo, restauración y datos tras reapertura. No confundir métricas de servicios con app.
4. Compilar y probar EXE Windows con ruta temporal, luego crear instalador, verificar W01–W06, actualización, desinstalación/reinstalación, WebView2 presente/ausente y datos conservados. No entregar EXE sin estas pruebas.
5. Cerrar manual ilustrado definitivo después de validar la versión instalada. Se incluye guía rápida provisional de uso y guía técnica de compilación.
