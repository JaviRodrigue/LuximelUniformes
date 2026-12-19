import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Eye } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Pill, PrimaryButton, Section, StatCard, Table } from "@/components/ui-kit";
import { STOCK_CRITICO_DEFAULT, esStockCritico, leerStockCritico } from "@/lib/config";
import { money, pedidos, resumenPedido, toneEstado } from "@/lib/pedidos-data";
import { productos } from "@/lib/productos-data";
import { usePedidosVersion } from "@/hooks/usePedidos";
import { useProductosVersion } from "@/hooks/useProductos";

const ventas = [
  { dia: "Lun", v: 42 },
  { dia: "Mar", v: 68 },
  { dia: "Mié", v: 55 },
  { dia: "Jue", v: 81 },
  { dia: "Vie", v: 96 },
  { dia: "Sáb", v: 74 },
  { dia: "Dom", v: 28 },
];

/** "08/08/2026" -> "2026-08-08" */
function toISO(fecha: string) {
  const [d, m, y] = fecha.split("/");
  return `${y}-${m}-${d}`;
}

const ULTIMOS_PEDIDOS = 4;
const MAX_CRITICOS = 5;

export function DashboardPage() {
  const pedidosVersion = usePedidosVersion();
  const productosVersion = useProductosVersion();
  const [umbral, setUmbral] = useState(STOCK_CRITICO_DEFAULT);
  const max = Math.max(...ventas.map((d) => d.v));

  useEffect(() => {
    setUmbral(leerStockCritico());
  }, []);

  const deudores = useMemo(
    () =>
      pedidos
        .map((p) => ({ p, r: resumenPedido(p) }))
        .filter((x) => x.r.restante > 0)
        .sort((a, b) => b.r.restante - a.r.restante),
    [pedidosVersion],
  );
  const totalRestante = deudores.reduce((s, x) => s + x.r.restante, 0);

  const ultimos = useMemo(
    () =>
      [...pedidos]
        .sort((a, b) => {
          const porFecha = toISO(b.fecha).localeCompare(toISO(a.fecha));
          return porFecha !== 0 ? porFecha : b.numero.localeCompare(a.numero, "es", { numeric: true });
        })
        .slice(0, ULTIMOS_PEDIDOS),
    [pedidosVersion],
  );

  const criticos = useMemo(
    () =>
      productos
        .flatMap((p) => p.variantes.map((v) => ({ p, v })))
        .filter(({ v }) => esStockCritico(v.stock, umbral))
        .sort((a, b) => a.v.stock - b.v.stock || a.p.nombre.localeCompare(b.p.nombre, "es")),
    [productosVersion, umbral],
  );

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Resumen general del negocio · 10 de agosto"
      actions={<PrimaryButton>Nueva venta</PrimaryButton>}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ventas del día" value="$248.500" hint="+12% vs ayer" tone="primary" />
        <StatCard label="Pedidos activos" value="34" hint="8 listos para entregar" tone="accent" />
        <StatCard
          label="Stock crítico"
          value={String(criticos.length)}
          hint={criticos.length > 0 ? `Menos de ${umbral} unidades` : "Todo por encima del umbral"}
          tone="lavender"
        />
        <StatCard label="Clientes nuevos" value="17" hint="Este mes" tone="mint" />
      </div>

      {deudores.length > 0 && (
        <section className="card-soft mt-5 border border-warning/40 bg-warning/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg text-foreground">
              <AlertTriangle className="size-5 text-warning" />
              {deudores.length} pedido(s) con saldo pendiente
            </h2>
            <span className="text-sm text-muted-foreground">
              Total por cobrar: <strong className="text-foreground">{money(totalRestante)}</strong>
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {deudores.map(({ p, r }) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {p.numero} · {p.cliente ?? "Sin cliente"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total {money(r.total)} · Abonado {money(r.abonado)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Pill tone={toneEstado[p.estado]}>{p.estado}</Pill>
                  <span className="text-sm font-semibold text-foreground">Resta {money(r.restante)}</span>
                  <Link
                    to={`/pedidos/${p.id}`}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    Ver pedido
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section title="Ventas de la semana" action="Últimos 7 días" className="lg:col-span-2">
          <div className="flex h-52 items-end gap-3">
            {ventas.map((d) => (
              <div
                key={d.dia}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                title={`${d.dia}: ${d.v} ventas`}
                aria-label={`${d.dia}: ${d.v} ventas`}
              >
                <span className="text-xs font-medium text-foreground tabular-nums">{d.v}</span>
                <div
                  className="w-full shrink-0 rounded-t-xl brand-gradient"
                  style={{ height: `${Math.round((d.v / max) * 170)}px` }}
                />
                <span className="text-xs text-muted-foreground">{d.dia}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Pedidos por estado">
          <ul className="space-y-3">
            {[
              { label: "Pendientes", n: 12, pct: 35, tone: "bg-warning" },
              { label: "En preparación", n: 9, pct: 26, tone: "bg-primary" },
              { label: "Listos", n: 8, pct: 24, tone: "bg-lavender" },
              { label: "Entregados", n: 5, pct: 15, tone: "bg-success" },
            ].map((s) => (
              <li key={s.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/85">{s.label}</span>
                  <span className="text-muted-foreground">{s.n}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-muted">
                  <div className={`h-2 rounded-full ${s.tone}`} style={{ width: `${s.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section
          title="Últimos pedidos"
          action={
            <Link
              to="/pedidos"
              className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              Ver todos
            </Link>
          }
          className="lg:col-span-2"
        >
          <Table
            naturala
            head={["Pedido", "Cliente", "Fecha", "Total", "Estado", ""]}
            rows={ultimos.map((p) => [
              <span className="font-mono text-xs text-muted-foreground">{p.numero}</span>,
              <span className="truncate font-medium">{p.cliente ?? "Sin cliente"}</span>,
              <span className="text-muted-foreground">{p.fecha}</span>,
              <span className="font-medium">{money(resumenPedido(p).total)}</span>,
              <Pill tone={toneEstado[p.estado]}>{p.estado}</Pill>,
              <Link
                to={`/pedidos/${p.id}`}
                aria-label={`Ver pedido ${p.numero}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
              >
                <Eye className="size-3.5" />
                Ver
              </Link>,
            ])}
          />
        </Section>

        <Section title="Stock crítico">
          {criticos.length > 0 ? (
            <ul className="space-y-3 text-sm">
              {criticos.slice(0, MAX_CRITICOS).map(({ p, v }) => (
                <li
                  key={`${p.codigo}-${v.talle}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2.5"
                >
                  <span className="truncate text-foreground/85">
                    {p.nombre}
                    {v.talle === "Único" ? "" : ` · T${v.talle}`}
                  </span>
                  <Pill tone="accent">{v.stock} u.</Pill>
                </li>
              ))}
              {criticos.length > MAX_CRITICOS && (
                <li className="px-3 text-xs text-muted-foreground">
                  +{criticos.length - MAX_CRITICOS} variante(s) más en Productos
                </li>
              )}
            </ul>
          ) : (
            <p className="rounded-xl border border-border/70 px-3 py-4 text-sm text-muted-foreground">
              Ninguna variante por debajo del umbral de {umbral} u.
            </p>
          )}
        </Section>
      </div>
    </AppLayout>
  );
}
