# Modelo de datos conceptual

La persistencia utiliza SQLite con claves foráneas y restricciones de integridad. Este diagrama resume las entidades principales y sus relaciones; no reproduce el esquema físico completo ni el SQL propietario.

```mermaid
erDiagram
    PRODUCTO ||--o{ VARIANTE : tiene
    SABOR ||--o{ VARIANTE : define
    VARIANTE ||--o{ RECETA : versiona
    RECETA ||--o{ INGREDIENTE : contiene
    PRODUCTO ||--o{ EXCEPCION : admite
    TOPPING ||--o{ EXCEPCION : configura
    PEDIDO ||--o{ LINEA : contiene
    VARIANTE ||--o{ LINEA : identifica
    RECETA ||--o{ LINEA : referencia
    LINEA ||--o{ ADICIONAL : incluye
    TOPPING ||--o{ ADICIONAL : identifica
    PEDIDO ||--o{ MOVIMIENTO : registra
    METODO_PAGO ||--o{ MOVIMIENTO : clasifica
    PEDIDO ||--o{ HISTORIAL : conserva
```

## Grupos de entidades

| Grupo | Función |
| --- | --- |
| Catálogo | Productos, sabores, variantes, toppings y excepciones de precios o disponibilidad. |
| Producción | Recetas versionadas e ingredientes asociados. |
| Operación | Pedidos, líneas, adicionales e historial. |
| Finanzas | Movimientos, métodos de pago y referencias para devoluciones. |
| Soporte | Configuración, operaciones idempotentes y borradores. |

## Reglas principales

- Una variante corresponde a una combinación de producto y sabor.
- Una variante puede tener varias versiones de receta.
- Las líneas guardan referencias e información económica histórica.
- Cada pago pertenece a un pedido y a un método de pago.
- La cancelación conserva el historial y registra las devoluciones aplicables.
- Los datos históricos no deben recalcularse con precios actuales del catálogo.

Las cardinalidades representan relaciones de persistencia, no todas las restricciones del flujo de negocio; por ejemplo, un pedido confirmado debe satisfacer las validaciones de sus líneas.
