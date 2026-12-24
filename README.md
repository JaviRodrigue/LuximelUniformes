# Sistema de gestión · Luximel Uniformes (frontend)

Frontend de la aplicación de gestión de ventas (dashboard, clientes, productos,
pedidos, reportes y configuración), portado desde `dashboard-dash-dreams`
(TanStack Start) a **Vite + React + TypeScript + Tailwind CSS v4**.

> Solo frontend: los datos viven en memoria (mock) y se pierden al recargar,
> igual que en el proyecto original. El umbral de stock crítico y las plantillas
> de WhatsApp se guardan en `localStorage`.

## Cómo correrlo

```bash
npm install   # solo la primera vez
npm run dev   # desarrollo → http://localhost:5173
npm run build # typecheck + build de producción (dist/)
npm run preview
```

## Stack

| Pieza | Tecnología |
| --- | --- |
| Bundler / dev server | Vite 8 |
| UI | React 19 |
| Ruteo | React Router DOM v7 (rutas `/`, `/clientes`, `/productos`, `/pedidos`, `/pedidos/:id`, `/reportes`, `/configuracion`) |
| Estilos | Tailwind CSS v4 (plugin `@tailwindcss/vite`, tema en `src/styles.css`) |
| Íconos | lucide-react |
| PDF | jsPDF + jspdf-autotable (carga diferida, con vista previa) |
| Exportación | CSV generado en el navegador |

## Estructura

```
src/
  main.tsx                 # entrada: BrowserRouter + App
  App.tsx                  # definición de rutas
  styles.css               # tema Tailwind v4 (tokens del diseño original)
  components/
    AppLayout.tsx          # sidebar + header + navegación
    ui-kit.tsx             # Section, Pill, StatCard, Table, Paginador
    PedidoDialogs.tsx      # diálogos de pedidos (crear, pagos, cliente, notas…)
    ExportDialog.tsx       # exportar a CSV/PDF eligiendo columnas
    PdfPreview.tsx         # vista previa del PDF antes de descargar
    HistorialPedidos.tsx   # bitácora de eventos de pedidos
    WhatsAppDialog.tsx     # envío por WhatsApp con plantillas
    SelectorProducto.tsx   # buscador de productos del catálogo
    CircularProgress.tsx   # progreso de preparación del pedido
  pages/
    DashboardPage.tsx      # resumen, deudores, ventas de la semana, stock crítico
    ClientesPage.tsx       # CRUD de clientes, detalle con pedidos e historial
    ProductosPage.tsx      # catálogo, variantes por talle, historial de cambios
    PedidosPage.tsx        # listado con filtros, búsqueda y paginación
    PedidoDetallePage.tsx  # productos, pagos, indicaciones, historial
    ReportesPage.tsx       # facturación por período, medios de pago, top productos
    ConfiguracionPage.tsx  # datos del negocio, umbral de stock, plantillas WA
  lib/
    pedidos-data.ts        # tipos + estado en memoria con suscripción (useSyncExternalStore)
    productos-data.ts      # catálogo inicial + store de productos
    whatsapp.ts            # plantillas, render de variables y links wa.me
    pdf.ts                 # generación de documentos PDF
    contacto.ts            # normalización de teléfono/redes sociales
    config.ts              # umbral de stock crítico (localStorage)
    utils.ts               # cn() y normalizarTexto()
  hooks/
    usePedidos.ts / useProductos.ts
public/
  favicon.svg              # degradé de marca con la "L"
```

## Notas de la migración

- TanStack Router / Start → **React Router** (mismas rutas y pantallas).
- El layout dejó de mostrar un spinner de 400 ms por navegación (era un
  artefacto del prototipo) y usa `NavLink` para el estado activo.
- El logo remoto del proyecto original se reemplazó por un monograma con el
  degradé de marca (el asset era una URL temporal de Lovable).
- Las fuentes (Fraunces + Manrope) se cargan desde Google Fonts en `index.html`.
- Sin backend: un próximo paso natural es reemplazar `src/lib/*-data.ts` por
  llamadas a una API manteniendo los mismos tipos y funciones.

## Idioma

- **Código en inglés:** nombres de variables, funciones, clases, componentes, paquetes, archivos, commits, ramas, comentarios técnicos y la documentación de desarrollo.
- **Excepciones en español:** los códigos de error y los enums (por ejemplo `PENDIENTE`, `DEBITO`, `PAGO_SUPERA_SALDO`) se mantienen en español, igual que en la carpeta `Plan/`.
- **Mensajes para el cliente en español:** textos de la interfaz, avisos, validaciones que ve el usuario, mensajes de error mostrados en pantalla y respuestas del asistente de WhatsApp.
