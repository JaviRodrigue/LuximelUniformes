import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Sparkles, Download, Eye, FileText, History, MessageCircle, Pencil, Plus, Trash2, UserRound, X } from "lucide-react";
import { PdfPreview, type PdfJob } from "@/components/PdfPreview";
import { ExportDialog } from "@/components/ExportDialog";
import { WhatsAppDialog } from "@/components/WhatsAppDialog";
import { COLUMNAS_ITEMS } from "@/pages/PedidosPage";
import { docPedido } from "@/lib/pdf";
import { AppLayout } from "@/components/AppLayout";
import { CircularProgress } from "@/components/CircularProgress";
import {
  DetallesItemDialog,
  VerDescripcionIndicacionDialog,
  VerDetallesItemDialog,
  NotasPedidoDialog,
  AgregarProductoDialog,
  AsignarClienteDialog,
  ConfirmarBorradoDialog,
  EditarPagoDialog,
  RegistrarPagoDialog,
} from "@/components/PedidoDialogs";
import { ListaEventos } from "@/components/HistorialPedidos";
import { useScrollLock } from "@/hooks/useScrollLock";
import { usePedidosVersion } from "@/hooks/usePedidos";
import { Pill, Section, StatCard, Table } from "@/components/ui-kit";
import {
  ESTADOS_PEDIDO,
  actualizarIndicaciones,
  cambiarEstadoPedido,
  eliminarItem,
  eliminarPago,
  eventosDelPedido,
  getPedido,
  marcarItemTerminado,
  money,
  resumenPedido,
  toneEstado,
  type EstadoPedido,
  type Pedido,
} from "@/lib/pedidos-data";
import { puedeEnviarWA } from "@/lib/whatsapp";

const iconBtn =
  "rounded-full border border-border bg-card p-2 text-muted-foreground transition-colors hover:border-primary hover:text-primary";

const btnSecundario =
  "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted";

const btnPrimarioSm =
  "inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground";

export function PedidoDetallePage() {
  const { pedidoId = "" } = useParams();
  usePedidosVersion();
  const pedido = getPedido(pedidoId);

  if (!pedido) {
    return (
      <AppLayout title="Pedido no encontrado" subtitle="Verificá el número de pedido">
        <Link to="/pedidos" className="text-sm text-primary underline">
          Volver a pedidos
        </Link>
      </AppLayout>
    );
  }

  return <DetallePedido pedido={pedido} />;
}

function DetallePedido({ pedido }: { pedido: Pedido }) {
  const r = resumenPedido(pedido);
  const [pdfJob, setPdfJob] = useState<PdfJob | null>(null);
  const [openExport, setOpenExport] = useState(false);
  const [waAbierto, setWaAbierto] = useState(false);
  const [agregarAbierto, setAgregarAbierto] = useState(false);
  const [pagoAbierto, setPagoAbierto] = useState(false);
  const [clienteAbierto, setClienteAbierto] = useState(false);
  const [nuevaIndicacionAbierta, setNuevaIndicacionAbierta] = useState(false);
  const [indicacionAEditar, setIndicacionAEditar] = useState<number | null>(null);
  const [quitarIndicacion, setQuitarIndicacion] = useState<number | null>(null);
  const [verDescripcionIndicacion, setVerDescripcionIndicacion] = useState<number | null>(null);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  useScrollLock(historialAbierto);
  const [detalleItem, setDetalleItem] = useState<string | null>(null);
  const [verItem, setVerItem] = useState<string | null>(null);
  const [editarPago, setEditarPago] = useState<string | null>(null);
  const [quitarItem, setQuitarItem] = useState<{ id: string; texto: string } | null>(null);
  const [quitarPago, setQuitarPago] = useState<{ id: string; texto: string } | null>(null);
  const eventos = eventosDelPedido(pedido.id);

  return (
    <AppLayout
      title={`Pedido ${pedido.numero}`}
      subtitle={`${pedido.cliente ?? "Sin cliente asignado"} · ${pedido.fecha}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {puedeEnviarWA(pedido) ? (
            <button onClick={() => setWaAbierto(true)} className={btnSecundario}>
              <MessageCircle className="size-4" /> WhatsApp
            </button>
          ) : null}
          <button onClick={() => setOpenExport(true)} className={btnSecundario}>
            <Download className="size-4" /> Exportar productos
          </button>
          <button
            onClick={() =>
              setPdfJob({
                titulo: `Vista previa · Pedido ${pedido.numero}`,
                descripcion: `${pedido.cliente ?? "Sin cliente asignado"} · ${pedido.fecha}`,
                build: () => docPedido(pedido),
              })
            }
            className={btnSecundario}
          >
            <FileText className="size-4" /> PDF completo
          </button>
          <button onClick={() => setClienteAbierto(true)} className={btnSecundario}>
            <UserRound className="size-4" /> {pedido.cliente ? "Cambiar cliente" : "Asignar cliente"}
          </button>
          <button onClick={() => setHistorialAbierto(true)} className={btnSecundario}>
            <History className="size-4" /> Historial{eventos.length ? ` (${eventos.length})` : ""}
          </button>
        </div>
      }
    >
      <Link to="/pedidos" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Volver a pedidos
      </Link>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_2fr]">
        <div className="card-soft flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Cliente</p>
            <p className="mt-1 font-display text-2xl text-foreground">{pedido.cliente ?? "Sin cliente asignado"}</p>
            <p className="text-sm text-muted-foreground">{pedido.telefono ?? "Sin teléfono"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Pill tone="primary">{pedido.numero}</Pill>
              <Pill tone={toneEstado[pedido.estado]}>{pedido.estado}</Pill>
            </div>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Estado del pedido
              </span>
              <select
                value={pedido.estado}
                onChange={(e) => cambiarEstadoPedido(pedido.id, e.target.value as EstadoPedido)}
                className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:border-primary/50 focus:border-primary focus:bg-card"
              >
                {ESTADOS_PEDIDO.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <CircularProgress value={r.progreso} size={84} stroke={7} label="Productos terminados" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total del pedido" value={money(r.total)} hint={`${r.unidades} unidades`} tone="primary" />
          <StatCard label="Total abonado" value={money(r.abonado)} hint={`${pedido.pagos.length} pagos`} tone="mint" />
          <StatCard label="Restante" value={money(r.restante)} hint="Saldo por cobrar" tone="accent" />
        </div>
      </div>

      <Section
        title="Indicaciones del pedido"
        action={
          <button onClick={() => setNuevaIndicacionAbierta(true)} className={btnPrimarioSm}>
            <Plus className="size-3.5" /> Agregar indicación
          </button>
        }
        className="mt-5"
      >
        {pedido.indicaciones?.length ? (
          <Table
            head={["Indicación", "Nombre del nene", "Color de sala", "Nombre a bordar", "Descripción", "Acciones"]}
            rows={pedido.indicaciones.map((indicacion, i) => [
              <span className="font-medium text-foreground">{i + 1}</span>,
              indicacion.nombreNene,
              indicacion.colorSala,
              indicacion.nombreBordar,
              indicacion.descripcion ? (
                <button
                  type="button"
                  onClick={() => setVerDescripcionIndicacion(i)}
                  aria-label={`Ver descripción de la indicación ${i + 1} de ${indicacion.nombreNene}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent/30 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent/50"
                >
                  <Eye className="size-3.5 shrink-0" /> Ver descripción
                </button>
              ) : (
                <span className="text-muted-foreground">—</span>
              ),
              <div className="flex gap-2">
                <button
                  onClick={() => setIndicacionAEditar(i)}
                  className={iconBtn}
                  aria-label={`Editar indicación ${i + 1} de ${indicacion.nombreNene}`}
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  onClick={() => setQuitarIndicacion(i)}
                  className={`${iconBtn} hover:border-destructive hover:text-destructive`}
                  aria-label={`Eliminar indicación ${i + 1} de ${indicacion.nombreNene}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>,
            ])}
          />
        ) : (
          <p className="rounded-xl bg-muted/60 px-4 py-4 text-center text-sm text-muted-foreground">
            Sin indicaciones generales (bordados, colores, modificaciones...).
          </p>
        )}
      </Section>

      <Section
        title="Productos del pedido"
        action={
          <div className="flex items-center gap-3">
            <span>{`${pedido.items.length} líneas · ${r.unidades} unidades`}</span>
            <button onClick={() => setAgregarAbierto(true)} className={btnPrimarioSm}>
              <Plus className="size-3.5" /> Agregar producto
            </button>
          </div>
        }
        className="mt-5"
      >
        <Table
          head={["Listo", "Producto", "Variante", "Cant.", "Precio", "Subtotal", "Estado", "Acciones"]}
          rows={pedido.items.map((i) => [
            <input
              type="checkbox"
              checked={i.terminado}
              onChange={(e) => marcarItemTerminado(pedido.id, i.id, e.target.checked)}
              aria-label={`Marcar ${i.producto} como listo`}
              className="size-4 accent-[var(--color-primary)]"
            />,
            <div className="min-w-0">
              <p className="break-words">{i.producto}</p>
              {i.detalles ? (
                <button
                  type="button"
                  onClick={() => setVerItem(i.id)}
                  aria-label={`Ver descripción de ${i.producto}`}
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent/30 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent/50"
                >
                  <Eye className="size-3.5 shrink-0" /> Ver descripción
                </button>
              ) : null}
            </div>,
            i.variante,
            String(i.cantidad),
            money(i.precio),
            money(i.precio * i.cantidad),
            <Pill tone={i.terminado ? "mint" : "accent"}>{i.terminado ? "Terminado" : "En proceso"}</Pill>,
            <div className="flex gap-2">
              <button
                onClick={() => setDetalleItem(i.id)}
                className={iconBtn}
                aria-label={`Detalles de ${i.producto}`}
                title="Bordado, colores, extras"
              >
                <Sparkles className="size-4" />
              </button>
              <button className={iconBtn} aria-label={`Modificar ${i.producto}`}>
                <Pencil className="size-4" />
              </button>
              <button
                onClick={() => setQuitarItem({ id: i.id, texto: `${i.cantidad} × ${i.producto} · ${i.variante}` })}
                className={`${iconBtn} hover:border-destructive hover:text-destructive`}
                aria-label={`Quitar ${i.producto}`}
              >
                <Trash2 className="size-4" />
              </button>
            </div>,
          ])}
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/50 px-4 py-3 text-sm">
          <span className="text-secondary-foreground">Total de productos: {r.unidades} unidades</span>
          <span className="font-semibold text-foreground">Total a pagar: {money(r.total)}</span>
        </div>
      </Section>

      <Section
        title="Pagos registrados"
        action={
          <button onClick={() => setPagoAbierto(true)} className={btnPrimarioSm}>
            <Plus className="size-3.5" /> Registrar pago
          </button>
        }
        className="mt-5"
      >
        {pedido.pagos.length === 0 ? (
          <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
            Todavía no hay pagos registrados para este pedido.
          </p>
        ) : (
          <Table
            head={["Fecha", "Medio de pago", "Monto", "Acciones"]}
            rows={pedido.pagos.map((p) => [
              p.fecha,
              p.medio,
              money(p.monto),
              <div className="flex gap-2">
                <button
                  onClick={() => setEditarPago(p.id)}
                  className={iconBtn}
                  aria-label={`Modificar pago ${p.medio} de ${money(p.monto)}`}
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  onClick={() => setQuitarPago({ id: p.id, texto: `${p.medio} · ${money(p.monto)}` })}
                  className={`${iconBtn} hover:border-destructive hover:text-destructive`}
                  aria-label={`Eliminar pago ${p.medio} de ${money(p.monto)}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>,
            ])}
          />
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/50 px-4 py-3 text-sm">
          <span className="text-secondary-foreground">Abonado: {money(r.abonado)}</span>
          <span className="font-semibold text-foreground">Restante: {money(r.restante)}</span>
        </div>
      </Section>

      <PdfPreview job={pdfJob} onClose={() => setPdfJob(null)} />
      <ExportDialog
        open={openExport}
        onClose={() => setOpenExport(false)}
        titulo={`Exportar pedido ${pedido.numero}`}
        subtitulo={`${pedido.cliente ?? "Sin cliente asignado"} · ${pedido.fecha} · ${pedido.items.length} línea(s)`}
        columnas={COLUMNAS_ITEMS}
        datos={pedido.items}
        archivo={`pedido-${pedido.numero.replace("#", "")}`}
        orientation="portrait"
      />
      <AgregarProductoDialog
        key={agregarAbierto ? "agregar-producto" : "cerrar-producto"}
        pedido={agregarAbierto ? pedido : null}
        onClose={() => setAgregarAbierto(false)}
      />
      <AsignarClienteDialog pedido={clienteAbierto ? pedido : null} onClose={() => setClienteAbierto(false)} />
      <RegistrarPagoDialog pedido={pagoAbierto ? pedido : null} restante={r.restante} onClose={() => setPagoAbierto(false)} />
      <NotasPedidoDialog
        key={nuevaIndicacionAbierta ? "nueva" : indicacionAEditar !== null ? `editar-${indicacionAEditar}` : "cerrada"}
        pedido={nuevaIndicacionAbierta || indicacionAEditar !== null ? pedido : null}
        indice={indicacionAEditar}
        onClose={() => {
          setNuevaIndicacionAbierta(false);
          setIndicacionAEditar(null);
        }}
      />
      <EditarPagoDialog
        key={editarPago ? "editar-pago" : "cerrar-pago"}
        pedido={pedido}
        pagoId={editarPago}
        onClose={() => setEditarPago(null)}
      />
      {quitarItem || quitarPago ? (
        <ConfirmarBorradoDialog
          titulo={quitarItem ? "Quitar producto" : "Eliminar pago"}
          mensaje={
            quitarItem
              ? `Se va a quitar ${quitarItem.texto} del pedido ${pedido.numero}. Queda registrado en el historial.`
              : `Se va a eliminar el pago de ${quitarPago?.texto}. Queda registrado en el historial.`
          }
          textoConfirmar={quitarItem ? "Quitar" : "Eliminar"}
          onConfirmar={() => {
            if (quitarItem) eliminarItem(pedido.id, quitarItem.id);
            if (quitarPago) eliminarPago(pedido.id, quitarPago.id);
            setQuitarItem(null);
            setQuitarPago(null);
          }}
          onClose={() => {
            setQuitarItem(null);
            setQuitarPago(null);
          }}
        />
      ) : null}
      {quitarIndicacion !== null ? (
        <ConfirmarBorradoDialog
          titulo="Eliminar indicación"
          mensaje={`Se va a eliminar la indicación ${quitarIndicacion + 1}${
            pedido.indicaciones?.[quitarIndicacion]
              ? ` (${pedido.indicaciones[quitarIndicacion].nombreNene} · sala ${pedido.indicaciones[quitarIndicacion].colorSala} · bordar "${pedido.indicaciones[quitarIndicacion].nombreBordar}")`
              : ""
          } del pedido ${pedido.numero}. Queda registrado en el historial.`}
          textoConfirmar="Eliminar"
          onConfirmar={() => {
            actualizarIndicaciones(
              pedido.id,
              (pedido.indicaciones ?? []).filter((_, idx) => idx !== quitarIndicacion),
            );
            setQuitarIndicacion(null);
          }}
          onClose={() => setQuitarIndicacion(null)}
        />
      ) : null}
      <VerDescripcionIndicacionDialog
        pedido={pedido}
        indice={verDescripcionIndicacion}
        onClose={() => setVerDescripcionIndicacion(null)}
      />
      <DetallesItemDialog pedido={pedido} itemId={detalleItem} onClose={() => setDetalleItem(null)} />
      <VerDetallesItemDialog
        pedido={pedido}
        itemId={verItem}
        onClose={() => setVerItem(null)}
        onEditar={() => {
          const id = verItem;
          setVerItem(null);
          setDetalleItem(id);
        }}
      />
      <WhatsAppDialog pedido={waAbierto ? pedido : null} onClose={() => setWaAbierto(false)} />
      {historialAbierto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="card-soft flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden bg-card p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-foreground">Historial del pedido</h2>
                <p className="text-xs text-muted-foreground">
                  {pedido.numero} · {pedido.cliente ?? "Sin cliente asignado"} ·{" "}
                  {eventos.length ? `${eventos.length} movimiento${eventos.length === 1 ? "" : "s"}` : "Sin movimientos"}
                </p>
              </div>
              <button onClick={() => setHistorialAbierto(false)} aria-label="Cerrar historial">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>
            <ListaEventos eventos={eventos} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  );
}
