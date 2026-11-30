# Arquitectura y decisiones de ingeniería

## Objetivo

Aplicación de escritorio de operación local, distribuible en Windows, con separación entre interfaz, lógica de negocio y almacenamiento.

## Componentes implementados

| Componente | Responsabilidad |
| --- | --- |
| Frontend React / TypeScript | Formularios, navegación, cotizaciones, indicadores y preferencias. |
| Lanzador Python / pywebview | Ciclo de vida de la ventana y del servicio local. |
| Flask / Waitress | Transporte HTTP local y validación de solicitudes. |
| Servicios Python | Catálogo, pedidos, pagos, configuración, informes y reglas financieras. |
| SQLAlchemy / SQLite | Unidad de trabajo, consultas y persistencia transaccional. |
| Alembic | Evolución controlada del esquema. |
| XlsxWriter | Exportación de informes a libros de Excel. |
| PyInstaller / Inno Setup | Empaquetado de la distribución Windows. |

## Flujo de una operación

```mermaid
sequenceDiagram
    actor U as Usuario
    participant F as Interfaz
    participant A as API local
    participant S as Servicio
    participant D as SQLite
    U->>F: Confirmar pedido
    F->>A: Solicitud con datos y token de operación
    A->>S: Validar y procesar
    S->>D: Transacción de escritura
    D-->>S: Confirmación
    S-->>A: Resultado
    A-->>F: Identificador y datos confirmados
    F-->>U: Mostrar confirmación
```

## Consistencia financiera

La lógica autoritativa se mantiene en el backend. Los importes se representan como enteros en la persistencia y se calculan con precisión decimal. Las versiones de recetas y las instantáneas económicas de los pedidos permiten conservar el historial al cambiar el catálogo.

Se distinguen tres momentos: fecha programada del pedido, entrega efectiva y fecha del movimiento monetario. Por ello, utilidad de ventas y flujo de caja no son equivalentes.

## Integridad y recuperación

- Transacciones cortas para operaciones relacionadas.
- Identificadores de operación para manejar reintentos.
- Control de revisión frente a modificaciones concurrentes.
- Respaldos automáticos y manuales, con validación de integridad.
- Recuperación de borradores y restauración controlada.

## Seguridad y límites

La API está vinculada a la interfaz de loopback. Se aplican controles de sesión, origen y CSRF a las operaciones correspondientes. La solución no depende de un servicio en la nube para las funciones centrales. No se afirma cifrado de la base de datos en reposo ni una certificación de seguridad independiente.

## Validación

La documentación de entrega registra 136 pruebas aprobadas y 2 omitidas en Windows para la versión personalizada. También documenta pruebas de instalación, operación sin conexión, exportación y persistencia tras reinstalar. La compilación estricta de TypeScript tras la personalización está pendiente de nueva comprobación.

Este documento describe la arquitectura a alto nivel; no contiene implementación ni configuración privada.
