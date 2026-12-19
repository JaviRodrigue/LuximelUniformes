import { ArrowRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Pill, type Tone } from "@/components/ui-kit";
import { useScrollLock } from "@/hooks/useScrollLock";
import { historialPedidos, type EventoPedido, type TipoEventoPedido } from "@/lib/pedidos-data";

const TIPO_META: Record<TipoEventoPedido, { etiqueta: string; tone: Tone }> = {
  "pedido-creado": { etiqueta: "Alta", tone: "mint" },
  estado: { etiqueta: "Estado", tone: "primary" },
  cliente: { etiqueta: "Cliente", tone: "lavender" },
  "producto-agregado": { etiqueta: "Producto", tone: "lavender" },
  "producto-quitado": { etiqueta: "Producto", tone: "accent" },
  preparacion: { etiqueta: "Preparación", tone: "mint" },
  detalles: { etiqueta: "Detalles", tone: "lavender" },
  indicaciones: { etiqueta: "Indicaciones", tone: "lavender" },
  pago: { etiqueta: "Pago", tone: "mint" },
  "pago-modificado": { etiqueta: "Pago", tone: "primary" },
  "pago-eliminado": { etiqueta: "Pago", tone: "accent" },
};

export function EventoItem({ evento, conLink = false }: { evento: EventoPedido; conLink?: boolean }) {
  const meta = TIPO_META[evento.tipo];
  return (
    <li className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={meta.tone}>{meta.etiqueta}</Pill>
          <span className="font-medium text-foreground">{evento.titulo}</span>
          {conLink ? (
            <Link
              to={`/pedidos/${evento.pedidoId}`}
              className="font-mono text-[11px] text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
            >
              {evento.pedidoNumero}
            </Link>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">{evento.pedidoNumero}</span>
          )}
        </div>
        <span className="text-muted-foreground">{evento.fecha}</span>
      </div>
      {evento.detalle ? <p className="mt-1.5 text-muted-foreground">{evento.detalle}</p> : null}
      {evento.cambios?.length ? (
        <ul className="mt-2 space-y-1.5">
          {evento.cambios.map((c) => (
            <li key={c.campo} className="flex flex-wrap items-center gap-1.5">
              <Pill tone="primary">{c.campo}</Pill>
              <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-destructive line-through">{c.antes}</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-medium text-foreground">{c.despues}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function ListaEventos({ eventos, conLink = false }: { eventos: EventoPedido[]; conLink?: boolean }) {
  if (!eventos.length) {
    return (
      <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
        Todavía no hay movimientos registrados.
      </p>
    );
  }
  return (
    <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
      {eventos.map((e) => (
        <EventoItem key={e.id} evento={e} conLink={conLink} />
      ))}
    </ul>
  );
}

export function HistorialPedidosDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  useScrollLock(open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="card-soft flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden bg-card p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-foreground">Bitácora de pedidos</h2>
            <p className="text-xs text-muted-foreground">
              {historialPedidos.length
                ? `${historialPedidos.length} movimiento${historialPedidos.length === 1 ? "" : "s"} · más reciente primero`
                : "Todos los movimientos registrados en esta sesión"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Cerrar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>
        <ListaEventos eventos={historialPedidos} conLink />
      </div>
    </div>
  );
}
