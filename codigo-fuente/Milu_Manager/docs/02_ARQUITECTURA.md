# 02 · Arquitectura técnica

## Stack y separación
Python 3 (versión compatible con dependencias, fijar al iniciar), Flask con Waitress para producción local, SQLAlchemy 2 y Alembic; SQLite; React + TypeScript + Vite + Tailwind + shadcn/ui + Lucide + Recharts; pywebview con WebView2 en Windows; PyInstaller onedir; Inno Setup; pytest, Vitest y pruebas de navegador (Playwright u otro equivalente). Fijar versiones y lockfiles después de comprobar compatibilidad; no imponer versiones no verificadas.

Estructura sugerida (crear en fase correspondiente):
```
backend/milu/{domain,services,repositories,api,models}/
backend/migrations/
frontend/src/{app,components,features,lib,styles}/
desktop/                 # launcher, ventana, ciclo de vida, puente limitado
installer/               # .spec, .iss, build y verificación Windows
tests/                  # unitarias, integración, e2e, rendimiento, fixtures
assets/                  # logo original y derivados
 docs/                   # especificaciones y resultados
 referencias/            # solo lectura
```
El dominio no depende de Flask ni UI. Servicios controlan transacciones, validaciones y permisos. Repositorios usan sesiones acotadas. API DTO tipados y validación estricta. Frontend consume API, no abre SQLite directamente. No replicar lógica monetaria autoritativa en JS: vista previa inmediata con enteros/decimales precisos o respuesta de cotización del backend; backend vuelve a calcular y valida al confirmar, mostrar diferencias y pedir confirmación si precio vigente cambió desde la vista previa. Para históricos editados usar snapshots.

## API propuesta (no contrato externo)
Versionar `/api/v1`: salud, configuración, catálogo de productos/sabores/variantes, recetas, toppings/excepciones, pedidos (listar paginado, detalle, preview, crear, editar, cambiar estado, cancelar), pagos, borradores, informes, exportación, respaldos. Operaciones mutantes con POST/PATCH según semántica, identificador idempotente y revisión optimista cuando corresponda. Error estructurado `{code, message, fieldErrors, requestId}`; nunca exponer traceback al usuario. HTTP 409 para versión/conflicto de idempotencia. Devolver identificador confirmado antes de limpiar interfaz. Doble clic deshabilitado mientras hay solicitud; token persistente en servidor para reintentos.

## Ciclo de vida local
Una instancia por usuario/equipo (mutex Windows; mecanismo de desarrollo equivalente). Inicializar directorios, validar DB/migraciones, arrancar Waitress en 127.0.0.1 puerto dinámico sin abrir LAN. Esperar salud antes de crear ventana pywebview, cargar URL local de mismo origen. Si falla inicio, mensaje útil y log, no pantalla en blanco. Detener servidor, cerrar conexiones y liberar lock al salir. No dejar procesos huérfanos. No exponer puerto fijo ni obligar a firewall abierto.

## Seguridad
El acceso directo sin contraseña es decisión de UX, no permiso para que otros sitios accedan a datos. Token aleatorio de sesión por ejecución no persistido ni registrado; inicialización mediante canal local controlado y cookie HttpOnly/SameSite estricta o mecanismo equivalente, CSRF para mutaciones, validar Host y Origin (incluido puerto), rechazar solicitudes ajenas/ausentes según contrato y limitar navegación de WebView al origen propio. Probar ataques desde origen externo. No CORS amplio, debug, reloader, sockets LAN ni APIs de archivos arbitrarios. CSP con recursos empaquetados, sin eval ni CDN salvo necesidad justificada en dev. Sanitizar nombres y texto (XSS y fórmulas inyectadas al exportar); consultas parametrizadas. UI puede solicitar diálogos nativos de ruta con operaciones acotadas; no enviar secretos por URL/logs. Proteger directorios con permisos de usuario Windows; sin prometer cifrado en reposo (SQLite normal no lo incluye). No telemetría. Logs rotativos, identificadores técnicos y error, sin nombres/teléfonos completos ni montos sensibles cuando no sean necesarios.

## SQLite y concurrencia
Activar foreign_keys en cada conexión; WAL local, busy_timeout acotado, synchronous FULL como punto de partida para durabilidad. Un escritor lógico, transacciones cortas, sesiones por solicitud, no mantener transacción abierta por confirmaciones del usuario. Escrituras de pedido, líneas, pagos, devolución, historial y borrador se confirman juntas. Usar bloqueo/BEGIN IMMEDIATE o estrategia equivalente para evitar carreras. Índices para fecha real/programada, estado, cliente/búsqueda, FK, movimientos, catálogo y combinación única. Backups con SQLite Online Backup API; no copiar archivo principal ignorando WAL. Probar integridad y recuperación, no afirmar garantía frente a hardware defectuoso.

## Rendimiento y medición
Objetivos preliminares Windows 11 x64, 4 GB RAM mínimo/8 recomendado, SSD preferido, 1366×768 mínimo: inicio <5 s en SSD; navegación <200 ms; confirmar pedido típico <500 ms; RAM habitual <500 MB incluyendo procesos WebView2; CPU en reposo <1 % como objetivo; medir en equipo identificado, datos sintéticos hasta 50.000 pedidos, reportar p50/p95, arranque frío/caliente, memoria total del árbol de procesos. No son garantías. Instalador sin runtime WebView2 objetivo 80–200 MB, instalación 150–400 MB (medir); reservar al menos 1 GB inicialmente y margen adicional para runtime y copias. No imponer límites comerciales de registros.
- Paginación del servidor, consultas selectivas, búsqueda con debounce, cache invalidada por operación exitosa, gráficos agregados en SQL; no recargar todo al teclear. Sin loops de polling innecesarios. Exportaciones, respaldos y tareas largas con worker acotado y progreso; no bloquear hilo UI, no permitir escrituras conflictivas. Cancelar tareas de lectura cuando se abandona pantalla. Sin procesos persistentes tras cerrar.
