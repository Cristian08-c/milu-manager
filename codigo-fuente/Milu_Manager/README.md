# Milú Manager — paquete maestro de desarrollo

## Estado actual · Estabilización 01

3A–3C implementados; recuperación visual aprobada por el usuario en CachyOS. Regresión local 120 aprobados y 10 omitidos por dependencias HTTP. Pendientes compilación estricta, recorridos reales, auditoría nativa y build Windows. [Informe](docs/estabilizacion/INFORME.md) · [Matriz de 85 escenarios](docs/estabilizacion/MATRIZ_85.md). Los apartados siguientes son históricos.

## Fase 2.1 disponible para auditoría

El backend pasó 113 pruebas en Linux, incluidas 30 regresiones nuevas de publicación, retención y rescate. La autorización de fase 3 está pendiente. [Informe técnico](docs/fase-2.1/INFORME.md) · [Contratos pendientes](docs/fase-2.1/INTEGRACION.md) · [ZIP de fase 2.1](docs/evidencia/Milu-Manager_Fase-2.1_Auditoria-Tecnica.zip)

## Fase 2 disponible para auditoría técnica

El backend local de costos, pedidos, pagos y respaldos pasó 83 pruebas en Linux. La matriz relaciona los 85 escenarios de aceptación con sus evidencias y pendientes. [Informe técnico](docs/fase-2/INFORME.md) · [Matriz](docs/fase-2/MATRIZ.md) · [ZIP de auditoría](docs/evidencia/Milu-Manager_Fase-2_Auditoria-Tecnica.zip)

## Prototipo visual disponible para revisión

La fase 1.1 está disponible para auditoría visual con datos ficticios. Incluye el prototipo navegable y 112 capturas en ambos temas y resoluciones. [Progreso y resultados](PROGRESO.md) · [ZIP de capturas](docs/evidencia/Milu-Manager_Fase-1.1_Capturas.zip) · [Abrir el prototipo](prototipo/Milu-Manager.html)

## Descripción del paquete de partida


**Estado del paquete inicial:** especificación de partida antes de las entregas de desarrollo. No contiene un ejecutable ni código de producción. El desarrollo lo realizará Codex por fases. Marca: La Magia de Milú · Un hechizo dulce.

## Empezar
1. Extraer el ZIP. Debe aparecer una única carpeta `Milu_Manager/`.
2. Abrir una terminal dentro de esa carpeta (Windows o Linux), o abrirla como proyecto en el editor.
3. Si Codex CLI ya está instalado y configurado, ejecutar `codex`.
4. Pegar: **Lee AGENTS.md, PROMPT_MAESTRO.md y todos los documentos de docs/. Inspecciona referencias sin modificarlas. Presenta el plan y desarrolla únicamente la fase 1, prototipo visual navegable; no avances al motor hasta mi aprobación.**

No es necesario extraer otros ZIP ni buscar documentos de conversaciones anteriores. `assets/logo_original.png` es el logo suministrado; `referencias/` contiene material histórico. Se puede desarrollar el frontend y backend en Linux; la generación y prueba del instalador Windows requiere entorno Windows apropiado (local o CI autorizada).

## Mapa
- `AGENTS.md`: instrucciones persistentes para Codex.
- `PROMPT_MAESTRO.md`: encargo y puertas de aprobación.
- `docs/01_REGLAS_DE_NEGOCIO.md`: alcance y reglas finales.
- `docs/02_ARQUITECTURA.md`: stack, API, seguridad, rendimiento.
- `docs/03_BASE_DE_DATOS.md`: modelo detallado e invariantes.
- `docs/04_DISENO_UI_UX.md`: diseño y componentes.
- `docs/05_FLUJOS_DE_TRABAJO.md`: comportamiento funcional.
- `docs/06_INSTALACION_Y_RESPALDOS.md`: empaquetado, datos y distribución.
- `docs/07_PRUEBAS_DE_ACEPTACION.md`: casos pendientes de ejecución.
- `docs/08_DECISIONES_Y_ALCANCE.md`: decisiones técnicas adoptadas y cuestiones que no deben resolverse implícitamente.
- `referencias/LEEME.md`: jerarquía y limitaciones de las referencias.

**Prioridad:** aplicación local fácil de usar, estable, rápida y con datos fiables. No repetir el problema de Excel de múltiples pantallas dispersas, parpadeo y configuración manual por el cliente.
