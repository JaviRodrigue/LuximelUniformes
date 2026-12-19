import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ExportDialog, type ExportColumna } from "@/components/ExportDialog";
import { Pill, PrimaryButton, Section, StatCard, Table } from "@/components/ui-kit";
import { money, pedidos, resumenPedido, ventasMensuales } from "@/lib/pedidos-data";

const PERIODOS = [
  { id: "hoy", label: "Hoy" },
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mes" },
  { id: "trimestre", label: "Trimestre" },
  { id: "personalizado", label: "Personalizado" },
] as const;

type PeriodoId = (typeof PERIODOS)[number]["id"];

function parseFecha(f: string) {
  const [d, m, y] = f.split("/");
  return new Date(Number(y), Number(m) - 1, Number(d));
}

function aISO(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function aDate(s: string) {
  const [y, m, d] = s.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d));
}

function subDias(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() - n);
  return x;
}

function finDelDia(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

const compacto = (n: number) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(".", ",")}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
};

type FilaTop = { producto: string; unidades: number; facturado: number; pct: string };
const COLUMNAS_TOP: ExportColumna<FilaTop>[] = [
  { key: "producto", label: "Producto", valor: (f) => f.producto },
  { key: "unidades", label: "Unidades", valor: (f) => String(f.unidades) },
  { key: "facturado", label: "Facturado", valor: (f) => money(f.facturado) },
  { key: "pct", label: "% de ventas", valor: (f) => f.pct },
];

type FilaEvolucion = { etiqueta: string; monto: number };
const COLUMNAS_EVOLUCION: ExportColumna<FilaEvolucion>[] = [
  { key: "etiqueta", label: "Período", valor: (f) => f.etiqueta },
  { key: "monto", label: "Facturado", valor: (f) => money(f.monto) },
];

type FilaMedio = { medio: string; monto: number; pct: number };
const COLUMNAS_MEDIOS: ExportColumna<FilaMedio>[] = [
  { key: "medio", label: "Medio de pago", valor: (f) => f.medio },
  { key: "monto", label: "Monto", valor: (f) => money(f.monto) },
  { key: "pct", label: "Participación", valor: (f) => `${f.pct}%` },
];

const COLORES_MEDIOS = ["bg-primary", "bg-lavender", "bg-accent", "bg-mint", "bg-secondary"];

export function ReportesPage() {
  const fechas = pedidos.map((p) => parseFecha(p.fecha));
  const ultima = new Date(Math.max(...fechas.map((d) => d.getTime())));
  const primera = new Date(Math.min(...fechas.map((d) => d.getTime())));

  const [periodo, setPeriodo] = useState<PeriodoId>("mes");
  const [desdePerso, setDesdePerso] = useState(() => aISO(subDias(ultima, 30)));
  const [hastaPerso, setHastaPerso] = useState(() => aISO(ultima));
  const [exportar, setExportar] = useState<"top" | "evolucion" | "medios" | null>(null);

  const rango = useMemo((): { desde: Date; hasta: Date } => {
    switch (periodo) {
      case "hoy": {
        const d = new Date(ultima);
        return { desde: d, hasta: finDelDia(d) };
      }
      case "semana":
        return { desde: subDias(ultima, 6), hasta: finDelDia(ultima) };
      case "mes": {
        const desde = new Date(ultima.getFullYear(), ultima.getMonth(), 1);
        const hasta = new Date(ultima.getFullYear(), ultima.getMonth() + 1, 0, 23, 59, 59, 999);
        return { desde, hasta };
      }
      case "trimestre": {
        const desde = new Date(ultima);
        desde.setMonth(desde.getMonth() - 3);
        return { desde, hasta: finDelDia(ultima) };
      }
      case "personalizado":
        if (!desdePerso || !hastaPerso) return { desde: primera, hasta: finDelDia(ultima) };
        return { desde: aDate(desdePerso), hasta: finDelDia(aDate(hastaPerso)) };
    }
  }, [periodo, desdePerso, hastaPerso, ultima, primera]);

  const pedidosPeriodo = useMemo(
    () =>
      pedidos.filter((p) => {
        const d = parseFecha(p.fecha);
        return d >= rango.desde && d <= rango.hasta;
      }),
    [rango],
  );

  const stats = useMemo(() => {
    const acc = pedidosPeriodo.reduce(
      (a, p) => {
        const r = resumenPedido(p);
        return {
          facturado: a.facturado + r.total,
          abonado: a.abonado + r.abonado,
          restante: a.restante + r.restante,
          pagos: a.pagos + p.pagos.length,
          unidades: a.unidades + r.unidades,
        };
      },
      { facturado: 0, abonado: 0, restante: 0, pagos: 0, unidades: 0 },
    );
    const operaciones = pedidosPeriodo.length;
    return { ...acc, operaciones, ticket: operaciones ? Math.round(acc.facturado / operaciones) : 0 };
  }, [pedidosPeriodo]);

  const topProductos = useMemo(() => {
    const mapa = new Map<string, { unidades: number; facturado: number }>();
    for (const p of pedidosPeriodo) {
      for (const i of p.items) {
        const actual = mapa.get(i.producto) ?? { unidades: 0, facturado: 0 };
        actual.unidades += i.cantidad;
        actual.facturado += i.precio * i.cantidad;
        mapa.set(i.producto, actual);
      }
    }
    const total = [...mapa.values()].reduce((s, x) => s + x.facturado, 0) || 1;
    return [...mapa.entries()]
      .sort((a, b) => b[1].facturado - a[1].facturado)
      .slice(0, 5)
      .map(([producto, d]) => ({
        producto,
        unidades: d.unidades,
        facturado: d.facturado,
        pct: `${Math.round((d.facturado / total) * 100)}%`,
      }));
  }, [pedidosPeriodo]);

  const mediosDePago = useMemo(() => {
    const mapa = new Map<string, number>();
    let total = 0;
    for (const p of pedidosPeriodo) {
      for (const pg of p.pagos) {
        mapa.set(pg.medio, (mapa.get(pg.medio) ?? 0) + pg.monto);
        total += pg.monto;
      }
    }
    return [...mapa.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([medio, monto]) => ({ medio, monto, pct: total ? Math.round((monto / total) * 100) : 0 }));
  }, [pedidosPeriodo]);

  const dias = Math.round((rango.hasta.getTime() - rango.desde.getTime()) / 86_400_000) + 1;
  const porDia = dias <= 45;

  const evolucion = useMemo(() => {
    if (porDia) {
      const map = new Map<string, number>();
      for (const p of pedidosPeriodo) {
        map.set(p.fecha, (map.get(p.fecha) ?? 0) + resumenPedido(p).total);
      }
      return [...map.entries()]
        .sort((a, b) => parseFecha(a[0]).getTime() - parseFecha(b[0]).getTime())
        .map(([fecha, monto]) => ({ etiqueta: fecha, monto }));
    }
    return ventasMensuales()
      .slice(-6)
      .map((m) => ({ etiqueta: m.etiqueta, monto: m.total }));
  }, [pedidosPeriodo, porDia]);

  const maxEvol = Math.max(...evolucion.map((e) => e.monto), 0);
  const labelPeriodo = PERIODOS.find((p) => p.id === periodo)?.label ?? "Período";
  const btn =
    "inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted";
  const fieldDate =
    "rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:bg-card";

  return (
    <AppLayout
      title="Reportes"
      subtitle="Análisis del negocio · período seleccionable"
      actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setExportar("top")} className={`${btn} px-4 py-2 text-sm`}>
            <Download className="size-4" /> Exportar
          </button>
          <PrimaryButton>Nuevo reporte</PrimaryButton>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {PERIODOS.map((f) => (
          <button
            key={f.id}
            onClick={() => setPeriodo(f.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              periodo === f.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {periodo === "personalizado" ? (
        <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Desde</span>
            <input type="date" name="desde" value={desdePerso} onChange={(e) => setDesdePerso(e.target.value)} className={fieldDate} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Hasta</span>
            <input type="date" name="hasta" value={hastaPerso} onChange={(e) => setHastaPerso(e.target.value)} className={fieldDate} />
          </label>
          <span className="text-xs text-muted-foreground">{pedidosPeriodo.length} pedido(s) en el rango</span>
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full bg-primary/12 px-2.5 py-1 font-medium text-primary">{pedidosPeriodo.length} pedido(s)</span>
          {porDia ? <span>Evolución diaria</span> : <span>Evolución mensual</span>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Facturación" value={money(stats.facturado)} hint={`${stats.operaciones} pedidos en el período`} tone="primary" />
        <StatCard label="Ticket promedio" value={money(stats.ticket)} hint={`${stats.unidades} unidades vendidas`} tone="mint" />
        <StatCard label="Total abonado" value={money(stats.abonado)} hint={`${stats.pagos} pagos registrados`} tone="lavender" />
        <StatCard label="Por cobrar" value={money(stats.restante)} hint="Saldo pendiente del período" tone="accent" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section
          title="Evolución de ventas"
          action={
            <button onClick={() => setExportar("evolucion")} className={btn}>
              <Download className="size-3.5" /> Exportar
            </button>
          }
          className="lg:col-span-2"
        >
          {evolucion.length === 0 ? (
            <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">Sin ventas en el período seleccionado.</p>
          ) : (
            <div className="flex h-56 items-end gap-3 overflow-x-auto pb-1">
              {evolucion.map((e) => (
                <div key={e.etiqueta} className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2">
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{compacto(e.monto)}</span>
                  <div
                    className="w-full max-w-16 shrink-0 rounded-t-xl bg-primary/85"
                    style={{ height: `${maxEvol ? Math.max((e.monto / maxEvol) * 165, 4) : 4}px` }}
                  />
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{e.etiqueta}</span>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section
          title="Medios de pago"
          action={
            <button onClick={() => setExportar("medios")} className={btn}>
              <Download className="size-3.5" /> Exportar
            </button>
          }
        >
          {mediosDePago.length === 0 ? (
            <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
              Sin pagos registrados en el período.
            </p>
          ) : (
            <ul className="space-y-3 text-sm">
              {mediosDePago.map((m, i) => (
                <li key={m.medio}>
                  <div className="flex justify-between">
                    <span className="text-foreground/85">{m.medio}</span>
                    <span className="text-muted-foreground">
                      {m.pct}% · {money(m.monto)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-muted">
                    <div className={`h-2 rounded-full ${COLORES_MEDIOS[i % COLORES_MEDIOS.length]}`} style={{ width: `${m.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Productos más vendidos"
        action={
          <button onClick={() => setExportar("top")} className={btn}>
            <Download className="size-3.5" /> Exportar
          </button>
        }
        className="mt-5"
      >
        {topProductos.length === 0 ? (
          <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
            Sin ventas en el período seleccionado.
          </p>
        ) : (
          <Table
            head={["Producto", "Unidades", "Facturado", "% de ventas"]}
            rows={topProductos.map((f) => [
              f.producto,
              <Pill tone="primary">{f.unidades} u.</Pill>,
              <span className="font-medium">{money(f.facturado)}</span>,
              <Pill tone={f.pct.startsWith("-") ? "accent" : "mint"}>{f.pct}</Pill>,
            ])}
          />
        )}
      </Section>

      <Section title="Ventas mensuales" action="Total · Abonado · Restante" className="mt-5">
        <Table
          head={["Mes", "Pedidos", "Total", "Abonado", "Restante"]}
          rows={ventasMensuales().map((m) => [
            m.etiqueta,
            <Pill tone="primary">{m.pedidos}</Pill>,
            <span className="font-medium">{money(m.total)}</span>,
            <span className="text-secondary-foreground">{money(m.abonado)}</span>,
            m.restante > 0 ? <Pill tone="accent">{money(m.restante)}</Pill> : <Pill tone="mint">Pagado</Pill>,
          ])}
        />
        {(() => {
          const meses = ventasMensuales();
          const totales = meses.reduce(
            (acc, m) => ({
              pedidos: acc.pedidos + m.pedidos,
              total: acc.total + m.total,
              abonado: acc.abonado + m.abonado,
              restante: acc.restante + m.restante,
            }),
            { pedidos: 0, total: 0, abonado: 0, restante: 0 },
          );
          return (
            <div className="mt-4 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 text-sm">
              <span className="text-muted-foreground">
                Total: <strong className="text-foreground">{totales.pedidos} pedidos</strong>
              </span>
              <span className="text-muted-foreground">
                Facturado: <strong className="text-foreground">{money(totales.total)}</strong>
              </span>
              <span className="text-muted-foreground">
                Abonado: <strong className="text-foreground">{money(totales.abonado)}</strong>
              </span>
              <span className="text-muted-foreground">
                Por cobrar: <strong className="text-foreground">{money(totales.restante)}</strong>
              </span>
            </div>
          );
        })()}
      </Section>

      <ExportDialog
        open={exportar === "top"}
        onClose={() => setExportar(null)}
        titulo="Exportar productos más vendidos"
        subtitulo={labelPeriodo}
        columnas={COLUMNAS_TOP}
        datos={topProductos}
        archivo="reporte-productos"
      />
      <ExportDialog
        open={exportar === "evolucion"}
        onClose={() => setExportar(null)}
        titulo="Exportar evolución de ventas"
        subtitulo={`${labelPeriodo} · ${porDia ? "diaria" : "mensual"}`}
        columnas={COLUMNAS_EVOLUCION}
        datos={evolucion}
        archivo="reporte-evolucion"
        orientation="portrait"
      />
      <ExportDialog
        open={exportar === "medios"}
        onClose={() => setExportar(null)}
        titulo="Exportar medios de pago"
        subtitulo={labelPeriodo}
        columnas={COLUMNAS_MEDIOS}
        datos={mediosDePago}
        archivo="reporte-medios-pago"
        orientation="portrait"
      />
    </AppLayout>
  );
}
