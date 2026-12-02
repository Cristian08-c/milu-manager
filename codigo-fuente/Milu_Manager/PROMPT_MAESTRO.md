# Encargo maestro — Milú Manager V1.0

Desarrolla una aplicación administrativa de escritorio para una repostería artesanal colombiana. El producto final debe abrirse como un programa de Windows, sin navegador externo, Internet, Excel, terminal ni configuración manual de dependencias por parte de la encargada. Debe poder registrar y gestionar pedidos, recetas, productos y toppings, pagos, cancelaciones, informes y exportaciones a Excel. Usa las reglas detalladas de `docs/01_REGLAS_DE_NEGOCIO.md`, no las antiguas de Excel cuando difieran.

## Método de desarrollo y entregas
| Fase | Entregable y condición de avance |
|---|---|
| 0 | Inspección de referencias y entorno, plan, riesgos, estructura y dependencias. Informar sin modificar referencias. |
| 1 | Prototipo visual funcional de navegación de las cinco secciones, asistente, formulario de pedido y ficha de pedido, editor de recetas/toppings, finanzas y ajustes, con ambos temas y datos de demo aislados. Capturas reales a 1366×768 y 1920×1080; revisar legibilidad. Sin lógica de producción fingida. Presentar y detener avance hasta aprobación visual. |
| 2 | Esquema SQLite, migraciones, servicios de dominio y pruebas unitarias/integración, cálculos y transacciones. Demostrar invariantes con pruebas y datos sintéticos. |
| 3 | API y frontend conectados, gestión centralizada, borradores, exportación, respaldos, manejo de errores. Probar casos end-to-end. Eliminar mocks de los flujos productivos. |
| 4 | Auditoría independiente, pruebas de errores provocados, regresiones y mediciones reales con 50.000 pedidos sintéticos. Corregir hallazgos antes de continuar. |
| 5 | Build Windows x64 PyInstaller onedir, instalador Inno Setup, WebView2 offline, pruebas en máquina limpia sin Python/Node/Excel, actualización y desinstalación conservando datos. |
| 6 | Entregar instalador, manual de usuario en español, informe de pruebas, guía de respaldo/restauración; repositorio técnico aparte. No declarar producción aprobada sin pruebas Windows. |

El usuario aprueba cada fase. Para el primer turno, realiza 0 y 1 solamente, según AGENTS.md. No desarrollar todo a la vez ni construir una web como producto final. El prototipo puede servirse temporalmente para desarrollo y revisión, pero debe dejar clara su condición y no contener datos reales.

## Criterios transversales
- Conserva identidad visual y logo real. Diseño debe aprobarse antes de implementar todos los flujos.
- Toda regla comercial y supuesto está documentado. Cuando un caso no previsto cambie precios, caja, historial o reconocimiento de ventas, no lo resuelvas a escondidas.
- Todo dato persistido debe mantenerse entre aperturas y actualizaciones. Los respaldos no son exportaciones Excel.
- Pruebas, código fuente y documentación forman parte de cada entrega. Indica comandos, resultados, plataforma y alcance real. Si falta Windows, no simules que el instalador se probó.
- Separar distribución de usuario final y materiales de desarrollo; no trasladar el ensamblaje de componentes al cliente.
