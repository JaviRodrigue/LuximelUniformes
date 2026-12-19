import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Download, Eye, History, MessageCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ExportDialog, type ExportColumna } from "@/components/ExportDialog";
import { NuevoPedidoDialog } from "@/components/PedidoDialogs";
import { HistorialPedidosDialog } from "@/components/HistorialPedidos";
import { WhatsAppDialog } from "@/components/WhatsAppDialog";
import { Pill, Paginador, PrimaryButton } from "@/components/ui-kit";
import { usePedidosVersion } from "@/hooks/usePedidos";
import { money, pedidos, resumenPedido, toneEstado, type ItemPedido, type Pedido } from "@/lib/pedidos-data";
import { puedeEnviarWA } from "@/lib/whatsapp";
import { normalizarTexto } from "@/lib/utils";

/** "08/08/2026" -> "2026-08-08" */
function toISO(fecha: string) {
  const [d, m, y] = fecha.split("/");
  return `${y}-${m}-${d}`;
}

const fieldClass =
  "w-full appearance-none rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm font-medium text-foreground outline-none transition-colors hover:border-primary/50 focus:border-primary focus:bg-card";

const POR_PAGINA = 6;

function FilterField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} pr-9`}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </label>
  );
}

export const COLUMNAS_PEDIDOS: ExportColumna<Pedido>[] = [
  { key: "numero", label: "Pedido", valor: (p) => p.numero },
  { key: "cliente", label: "Cliente", valor: (p) => p.cliente ?? "Sin cliente" },
  { key: "telefono", label: "Teléfono", valor: (p) => p.telefono ?? "—" },
  { key: "fecha", label: "Fecha", valor: (p) => p.fecha },
  { key: "estado", label: "Estado", valor: (p) => p.estado },
  { key: "unidades", label: "Unidades", valor: (p) => String(resumenPedido(p).unidades) },
  { key: "total", label: "Total", valor: (p) => money(resumenPedido(p).total) },
  { key: "abonado", label: "Abonado", valor: (p) => money(resumenPedido(p).abonado) },
  { key: "restante", label: "Restante", valor: (p) => money(resumenPedido(p).restante) },
  { key: "progreso", label: "Preparación", valor: (p) => `${resumenPedido(p).progreso}%` },
];

export const COLUMNAS_ITEMS: ExportColumna<ItemPedido>[] = [
  { key: "producto", label: "Producto", valor: (i) => i.producto },
  { key: "variante", label: "Variante", valor: (i) => i.variante },
  { key: "cantidad", label: "Cant.", valor: (i) => String(i.cantidad) },
  { key: "precio", label: "Precio", valor: (i) => money(i.precio) },
  { key: "subtotal", label: "Subtotal", valor: (i) => money(i.precio * i.cantidad) },
  { key: "estado", label: "Estado", valor: (i) => (i.terminado ? "Terminado" : "En proceso") },
];

const iconBtnCls =
  "rounded-full border border-border bg-card p-2.5 text-muted-foreground transition-colors hover:border-primary hover:text-primary";

export function PedidosPage() {
  const navigate = useNavigate();
  const v = usePedidosVersion();
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [q, setQ] = useState("");
  const [pago, setPago] = useState("todos");
  const [prep, setPrep] = useState("todos");
  const [orden, setOrden] = useState("fecha-desc");
  const [openExport, setOpenExport] = useState(false);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [exportPedido, setExportPedido] = useState<Pedido | null>(null);
  const [waPedido, setWaPedido] = useState<Pedido | null>(null);
  const [pagina, setPagina] = useState(1);

  const resumenes = useMemo(() => {
    const term = normalizarTexto(q);
    const lista = pedidos
      .map((p) => ({ pedido: p, r: resumenPedido(p) }))
      .filter(({ pedido, r }) => {
        if (term) {
          const hay = normalizarTexto(
            `${pedido.numero} ${pedido.cliente ?? ""} ${(pedido.indicaciones ?? []).map((i) => i.nombreBordar).join(" ")}`,
          );
          if (!hay.includes(term)) return false;
        }

        if (pago === "pagados" && !(r.abonado > 0 && r.restante === 0)) return false;
        if (pago === "senados" && !(r.abonado > 0 && r.restante > 0)) return false;
        if (pago === "sin-pagar" && r.abonado !== 0) return false;

        if (prep === "terminados" && r.progreso !== 100) return false;
        if (prep === "pendientes" && r.progreso === 100) return false;
        return true;
      });

    return lista.sort((a, b) => {
      if (orden === "numero") return a.pedido.numero.localeCompare(b.pedido.numero, "es", { numeric: true });
      const ia = toISO(a.pedido.fecha);
      const ib = toISO(b.pedido.fecha);
      return orden === "fecha-asc" ? ia.localeCompare(ib) : ib.localeCompare(ia);
    });
  }, [q, pago, prep, orden, v]);

  const totalPaginas = Math.max(1, Math.ceil(resumenes.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = resumenes.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  useEffect(() => {
    setPagina(1);
  }, [q, pago, prep, orden]);

  const limpiar = () => {
    setQ("");
    setPago("todos");
    setPrep("todos");
    setOrden("fecha-desc");
    setPagina(1);
  };

  const hayFiltros = q !== "" || pago !== "todos" || prep !== "todos" || orden !== "fecha-desc";

  return (
    <AppLayout
      title="Pedidos"
      subtitle="Totales, pagos registrados y avance de preparación"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setHistorialAbierto(true)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <History className="size-4" /> Historial
          </button>
          <button
            onClick={() => setOpenExport(true)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <Download className="size-4" /> Exportar
          </button>
          <PrimaryButton onClick={() => setNuevoAbierto(true)}>Nuevo pedido</PrimaryButton>
        </div>
      }
    >
      <section className="card-soft overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/30 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <SlidersHorizontal className="size-4 text-primary" strokeWidth={2} />
            Filtros
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-primary/12 px-2.5 py-1 text-xs font-medium text-primary">
              {resumenes.length} de {pedidos.length} pedidos
            </span>
            {hayFiltros ? (
              <button
                onClick={limpiar}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <X className="size-3.5" /> Limpiar
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
          <label className="block md:col-span-2 xl:col-span-1">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Buscar</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nombre, número o nombre a bordar"
                aria-label="Buscar pedidos por nombre, número o nombre a bordar"
                className={`${fieldClass} pl-9`}
              />
            </div>
          </label>

          <FilterField
            label="Estado de pago"
            value={pago}
            onChange={setPago}
            options={[
              { value: "todos", label: "Todos" },
              { value: "pagados", label: "Pagados" },
              { value: "senados", label: "Señados" },
              { value: "sin-pagar", label: "Sin pagar" },
            ]}
          />

          <FilterField
            label="Preparación"
            value={prep}
            onChange={setPrep}
            options={[
              { value: "todos", label: "Todos" },
              { value: "terminados", label: "Terminados" },
              { value: "pendientes", label: "No terminados" },
            ]}
          />

          <FilterField
            label="Ordenar por"
            value={orden}
            onChange={setOrden}
            options={[
              { value: "fecha-desc", label: "Fecha (más reciente)" },
              { value: "fecha-asc", label: "Fecha (más antigua)" },
              { value: "numero", label: "Número de pedido" },
            ]}
          />
        </div>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {visibles.map(({ pedido, r }) => (
          <article key={pedido.id} className="card-soft p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-xl text-foreground">{pedido.numero}</p>
                <p className="mt-0.5 truncate text-sm font-medium text-foreground/90">
                  {pedido.cliente ?? "Sin cliente asignado"}
                </p>
                <p className="text-xs text-muted-foreground">{pedido.telefono ?? "Sin teléfono"}</p>
                {pedido.indicaciones?.length ? (
                  <p className="mt-0.5 text-xs font-medium text-primary">
                    Bordado: {pedido.indicaciones.map((i) => i.nombreBordar).join(", ")}
                  </p>
                ) : null}
                <div className="mt-2">
                  <Pill tone={toneEstado[pedido.estado]}>{pedido.estado}</Pill>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Fecha</p>
                  <p className="text-sm font-medium text-foreground">{pedido.fecha}</p>
                </div>
                <div className="flex items-center gap-2">
                  {puedeEnviarWA(pedido) ? (
                    <button
                      onClick={() => setWaPedido(pedido)}
                      aria-label={`Enviar WhatsApp del pedido ${pedido.numero}`}
                      className={iconBtnCls}
                    >
                      <MessageCircle className="size-4.5" strokeWidth={1.9} />
                    </button>
                  ) : null}
                  <button
                    onClick={() => setExportPedido(pedido)}
                    aria-label={`Exportar pedido ${pedido.numero}`}
                    className={iconBtnCls}
                  >
                    <Download className="size-4.5" strokeWidth={1.9} />
                  </button>
                  <Link
                    to={`/pedidos/${pedido.id}`}
                    aria-label={`Ver detalle del pedido ${pedido.numero}`}
                    className={iconBtnCls}
                  >
                    <Eye className="size-4.5" strokeWidth={1.9} />
                  </Link>
                </div>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-muted/60 px-2 py-2.5">
                <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</dt>
                <dd className="mt-0.5 text-sm font-semibold text-foreground">{money(r.total)}</dd>
              </div>
              <div className="rounded-xl bg-secondary/50 px-2 py-2.5">
                <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Abonado</dt>
                <dd className="mt-0.5 text-sm font-semibold text-foreground">{money(r.abonado)}</dd>
              </div>
              <div className="rounded-xl bg-accent/25 px-2 py-2.5">
                <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Restante</dt>
                <dd className="mt-0.5 text-sm font-semibold text-foreground">{money(r.restante)}</dd>
              </div>
            </dl>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Productos terminados</span>
                <span className="font-medium text-foreground">
                  {r.progreso}% · {r.unidadesListas}/{r.unidades} u.
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full brand-gradient" style={{ width: `${r.progreso}%` }} />
              </div>
            </div>
          </article>
        ))}

        {resumenes.length === 0 ? (
          <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground lg:col-span-2">
            No hay pedidos que coincidan con los filtros.
          </p>
        ) : null}
      </div>

      <Paginador total={resumenes.length} pagActual={paginaActual} porPagina={POR_PAGINA} onCambio={setPagina} />

      <ExportDialog
        open={openExport}
        onClose={() => setOpenExport(false)}
        titulo="Exportar pedidos"
        subtitulo={`${resumenes.length} pedido(s) con los filtros aplicados`}
        columnas={COLUMNAS_PEDIDOS}
        datos={resumenes.map((x) => x.pedido)}
        archivo="pedidos-luximel"
      />

      <ExportDialog
        open={Boolean(exportPedido)}
        onClose={() => setExportPedido(null)}
        titulo={`Exportar pedido ${exportPedido?.numero ?? ""}`}
        subtitulo={`${exportPedido?.cliente ?? "Sin cliente"} · ${exportPedido?.fecha ?? ""}`}
        columnas={COLUMNAS_ITEMS}
        datos={exportPedido?.items ?? []}
        archivo={`pedido-${(exportPedido?.numero ?? "").replace("#", "")}`}
        orientation="portrait"
      />

      <NuevoPedidoDialog
        open={nuevoAbierto}
        onClose={() => setNuevoAbierto(false)}
        onCreado={(p) => navigate(`/pedidos/${p.id}`)}
      />

      <WhatsAppDialog pedido={waPedido} onClose={() => setWaPedido(null)} />

      <HistorialPedidosDialog open={historialAbierto} onClose={() => setHistorialAbierto(false)} />
    </AppLayout>
  );
}
