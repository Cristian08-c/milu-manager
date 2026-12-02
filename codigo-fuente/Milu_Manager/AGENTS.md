# AGENTS.md — Milú Manager

## Mandato
Construir una aplicación de escritorio local de gestión de repostería para La Magia de Milú, Windows 11 x64 prioritario, en español (Colombia). NO es un Excel con macros, sitio web público, SaaS ni un servidor que el cliente deba administrar. Excel solo es referencia y formato de exportación. No modificar archivos de `referencias/` ni `assets/logo_original.png`.

## Antes de trabajar
1. Leer `PROMPT_MAESTRO.md`, `README.md` y todos los documentos en `docs/`. La especificación nueva prevalece sobre el Excel y sus antiguas reglas. `docs/01_REGLAS_DE_NEGOCIO.md` es la autoridad funcional; las decisiones técnicas se explican en 02–07. Las referencias no son código aprobado para reutilización automática.
2. Inspeccionar entorno, herramientas, versiones y dependencias; reportar limitaciones. No asumir Windows disponible por estar desarrollando en Linux. Proponer estructura, dependencias, plan y riesgos. El primer entregable autorizado es el prototipo visual navegable con datos ficticios, no el motor completo. Esperar aprobación antes de pasar al siguiente hito; no esperar para corregir errores del hito vigente.
3. Crear un registro `docs/DECISIONES_DESARROLLO.md` y `docs/ESTADO.md` cuando comience el desarrollo. Registrar supuestos, cambios, resultados, comandos, entorno y pruebas pendientes. Si se detecta conflicto que cambia una regla comercial, pedir resolución concreta; decisiones puramente técnicas reversibles pueden documentarse y ejecutarse.

## Reglas innegociables
- Un solo equipo, una instancia, acceso directo sin cuentas ni contraseña, offline. Sin calendario, PDF de comprobantes, fotos, sincronización, inventario, facturación fiscal ni catálogo independiente de clientes.
- Python/Flask/Waitress/SQLAlchemy/Alembic/SQLite + React/TypeScript/Vite/Tailwind/shadcn/ui/Lucide/Recharts + pywebview (WebView2). Empaquetado PyInstaller onedir e Inno Setup. No introducir tecnología alternativa sin justificar y aprobar si cambia la distribución.
- Ninguna llamada de red externa en uso normal; recursos empaquetados. API solo loopback, autenticación de sesión interna, protección contra CSRF/origen ajeno; no habilitar CORS comodín. No utilizar Flask debug/reloader en producción. No exponer comandos de sistema ni rutas arbitrarias a la UI.
- Dinero en centavos enteros; Decimal en Python; redondeo HALF_UP a 2 decimales. Backend es autoridad; nunca confiar en precio enviado por cliente. Transacciones atómicas, claves foráneas, restricciones e idempotencia persistente; no reportar fallo de guardado tras commit correcto. No prometer recuperación absoluta.
- Los históricos y pagos no se sobrescriben al cambiar catálogo. Ventas y utilidad por entrega real; caja por movimientos; cancelación devuelve todo y no reconoce costos ni utilidad. No cancelar/editar entregados, sí cobrar su saldo. No usar la etiqueta Cancelado para pago.
- No inventar costos ni pedidos en el maestro. Demo y tests en base aislada. No introducir datos personales reales en tests, logs o capturas. No ejecutar macros de los Excel de referencia.
- UI sin reconstrucción global al escribir, accesible por teclado, temas claro/oscuro, adaptativa, acciones comprensibles; no sacrificar integridad por velocidad. No declarar resultados financieros o pruebas que no existan.
- El usuario final recibe instalador probado, no repositorio, comandos ni Python/Node por separado. En Linux, generar y probar lo que corresponda y declarar explícitamente pendiente el build/instalación Windows si no se ejecuta allí. Nunca fabricar un EXE ni renombrar un ZIP.

## Calidad y trabajo
- Separar dominio, servicios, persistencia, API y UI. Tipos, validaciones, migraciones, logs sin datos sensibles y pruebas. Mantener lockfiles. Usar Git si está disponible (no publicar ni enviar datos sin autorización). No borrar ni sobreescribir archivos previos sin respaldo.
- Cada fase: implementar, ejecutar pruebas relevantes, inspeccionar capturas reales si aplica, informar archivos afectados y limitaciones. No marcar un caso como aprobado sin evidencia. Conservar regresiones de fases anteriores.
- Para cambios de estructura de datos: migraciones reversibles cuando sea viable, copia previa y comprobación; nunca resetear datos reales automáticamente.
- No añadir funcionalidades fuera del alcance. No optimizar prematuramente mediante microservicios, contenedores o nube. Evitar una sucesión de diálogos innecesarios; una sola pantalla de gestión por pedido.

## Continuidad entre sesiones y puntos de restauración

- Al iniciar o retomar el trabajo, leer `PROGRESO.md`, revisar la última entrada, sus evidencias y el estado de Git. Contrastar con los archivos presentes para continuar desde el último avance verificable.
- Actualizar `PROGRESO.md` después de cada avance significativo, incluida una corrección, prueba relevante, decisión o bloqueo, y antes de dejar trabajo incompleto. Mantener un resumen vigente y entradas fechadas. Conservar la documentación y los resultados anteriores.
- Registrar fase actual, tareas completadas y pendientes, decisiones técnicas, archivos modificados, pruebas ejecutadas y resultados, errores conocidos, dependencias pendientes y próximo paso concreto. Identificar las pruebas sin ejecutar y las aprobaciones pendientes.
- Al completar una etapa funcional, revisar los cambios, ejecutar las pruebas pertinentes y crear un commit local descriptivo que incluya el registro actualizado. Seleccionar los archivos de la etapa y respetar cambios ajenos. Conservar el historial existente. Si se comprueba que el proyecto carece de repositorio y la ruta lo permite, inicializarlo en la raíz. Si los metadatos son inaccesibles, registrar el bloqueo y dejar pendiente el commit para una sesión con acceso al historial.
