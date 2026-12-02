# Milú Manager

![Milú Manager — presentación del proyecto](assets/portada.svg)

**Sistema de escritorio para la gestión de pedidos, producción y finanzas de pequeños negocios de repostería.**

`v1.0.0` · `Windows` · `Local-first` · `Caso de estudio de portafolio`

## El proyecto

Una pequeña empresa necesita controlar sus pedidos, calcular costos de elaboración, registrar anticipos y conocer su utilidad sin depender de registros dispersos. Milú Manager centraliza estos procesos en una aplicación independiente de Microsoft Excel, con almacenamiento local y una interfaz adaptada al trabajo diario.

## Funcionalidades

| Módulo | Capacidades |
| --- | --- |
| Pedidos | Cotizaciones, múltiples productos y adicionales, estados, entregas y cancelaciones. |
| Catálogo y recetas | Productos, sabores, ingredientes, costos, mano de obra, indirectos y versiones de recetas. |
| Precios | Recargo configurable, precio manual y conservación de precios históricos. |
| Pagos | Anticipos, abonos parciales, saldos pendientes y registro de devoluciones. |
| Finanzas | Indicadores, utilidad de pedidos entregados, flujo de caja e informes exportables a XLSX. |
| Ajustes | Personalización visual, temas claro y oscuro, métodos de pago y respaldos. |

## Demostración visual

![Recorrido visual por seis pantallas de Milú Manager](assets/recorrido.gif)

Evidencias de desarrollo con datos ficticios (fases 3A–3C), recortadas para excluir la identidad visual comercial. El GIF es una secuencia de capturas reales, no una grabación de interacción.

[Ver galería completa de capturas](docs/galeria.md)

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Interfaz | React, TypeScript y CSS |
| Escritorio | Python, pywebview y WebView2 |
| API local | Flask y Waitress |
| Persistencia | SQLite, SQLAlchemy y Alembic |
| Exportación | XlsxWriter |
| Distribución | PyInstaller e Inno Setup |
| Pruebas | pytest y recorridos automatizados de navegador |

## Arquitectura

```mermaid
flowchart TD
    U[Usuario] --> W[Ventana de escritorio]
    W --> F[React + TypeScript]
    F -->|HTTP local| A[Flask + Waitress]
    A --> S[Servicios y reglas de negocio]
    S --> D[(SQLite)]
    S --> E[Exportaciones XLSX]
    D --> B[Respaldos y restauración]
```

La aplicación opera localmente, sin necesidad de un servidor remoto para sus funciones principales. El backend valida las operaciones y centraliza los cálculos financieros; la interfaz no accede directamente a la base de datos.

## Decisiones técnicas destacadas

- Importes almacenados en unidades monetarias mínimas enteras y cálculos con precisión decimal.
- Versionado de recetas y conservación de costos y precios de pedidos históricos.
- Transacciones para registrar operaciones relacionadas de forma consistente.
- Idempotencia y control de revisiones para reducir duplicados y conflictos.
- Respaldos verificables y recuperación de borradores.
- API limitada a la interfaz de loopback, con controles de sesión y origen.

## Calidad y estado

La documentación de mantenimiento de la versión 1.0.0 registra **136 pruebas de backend aprobadas y 2 omitidas en Windows** tras la personalización visual. El instalador fue probado por el desarrollador. La compilación estricta de TypeScript posterior a esa personalización quedó pendiente de repetir; esto no constituye una certificación de seguridad ni de producción.

## Documentación del portafolio

- [Arquitectura y decisiones de ingeniería](docs/arquitectura.md)
- [Modelo de datos conceptual](docs/modelo-de-datos.md)

## Equipo del proyecto

Proyecto de desarrollo de software orientado a una necesidad empresarial real.

- **Desarrollador principal:** [Cristian08-c](https://github.com/Cristian08-c).
- **Colaborador:** [Juan (JuanK07100)](https://github.com/JuanK07100).

## Alcance de este repositorio

Este repositorio presenta el proyecto y su [código fuente](codigo-fuente/Milu_Manager). La publicación del código no concede por sí sola una licencia para utilizarlo o redistribuirlo. Se mantienen las licencias de terceros incluidas en el proyecto.
