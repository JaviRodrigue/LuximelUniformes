# Backend

Carpeta reservada para el backend del sistema de gestión de Luximel Uniformes.

Por ahora el sistema funciona solo con datos de ejemplo en memoria en el frontend.

## Idioma

- **Código en inglés:** nombres de paquetes, clases, métodos, variables, tablas y columnas, endpoints, logs, tests y commits.
- **Enums y códigos de error en español:** se mantienen como en la carpeta `Plan/`. Por ejemplo, el enum `EstadoPedido` con valores `PENDIENTE`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`, y el código de error `PAGO_SUPERA_SALDO`.
- **Mensajes para el cliente en español:** los textos de error que llegan al usuario (campo `mensaje` de la respuesta), las respuestas del asistente de WhatsApp y los textos de las plantillas de mensajes.

### Glosario de términos

| Término del negocio | En el código | En la interfaz y mensajes |
|---|---|---|
| Pedido | `order` (paquete), `Order` (clase) | Pedido |
| Boleta (número de pedido) | `orderNumber` | Boleta / Pedido |
| Pago | `payment`, `Payment` | Pago |
| Producto | `product`, `Product` | Producto |
| Variante (talle) | `productVariant`, `ProductVariant` | Talle |
| Stock | `stock`, `Stock` | Stock |
| Cliente | `customer`, `Customer` | Cliente |
| Facturación ARCA | `invoicing`, `Invoicing` | Facturado en ARCA |
| Bitácora | `audit`, `Audit` | Bitácora |
| Asistente | `assistant`, `Assistant` | Asistente |

Regla: en el código el nombre del dominio siempre se escribe en inglés. El término en español solo aparece en la interfaz y en los mensajes para el cliente.
