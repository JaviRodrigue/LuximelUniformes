import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const inputCls =
  "w-full rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:bg-card";

export function Section({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card-soft p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {action ? <div className="text-xs text-muted-foreground">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

const toneMap = {
  primary: "bg-primary/12 text-primary",
  accent: "bg-accent/40 text-accent-foreground",
  lavender: "bg-lavender/25 text-lavender-foreground",
  mint: "bg-mint/40 text-secondary-foreground",
  muted: "bg-muted text-muted-foreground",
} as const;

export type Tone = keyof typeof toneMap;

export function Pill({ tone = "muted", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${toneMap[tone]}`}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "primary",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: Tone;
}) {
  return (
    <div className="card-soft p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl text-foreground">{value}</p>
      <div className="mt-3">
        <Pill tone={tone}>{hint}</Pill>
      </div>
    </div>
  );
}

export function Table({
  head,
  rows,
  pie,
  ajustada = false,
  naturala = false,
}: {
  head: string[];
  rows: ReactNode[][];
  pie?: ReactNode;
  ajustada?: boolean;
  naturala?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className={`w-full border-collapse text-sm ${naturala ? "" : ajustada ? "table-fixed" : "min-w-[640px]"}`}
      >
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            {head.map((h, i) => (
              <th key={`${h}-${i}`} scope="col" className="px-3 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/60 last:border-0 hover:bg-muted/50">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-3 align-middle text-foreground/90">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {pie ? (
          <tfoot className="border-t-2 border-border bg-muted/40">
            <tr>{pie}</tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type ?? "button"}
      onClick={onClick}
      className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-opacity hover:opacity-90"
    >
      {children}
    </button>
  );
}

export function Paginador({
  total,
  pagActual,
  porPagina,
  onCambio,
  tope = 7,
}: {
  total: number;
  pagActual: number;
  porPagina: number;
  onCambio: (pagina: number) => void;
  tope?: number;
}) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(Math.max(1, Math.floor(pagActual)), totalPaginas);
  if (total <= porPagina) return null;

  const inicio = Math.max(1, Math.min(totalPaginas - tope + 1, actual - Math.floor(tope / 2)));
  const paginas = Array.from({ length: Math.min(tope, totalPaginas) }, (_, i) => inicio + i);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <p className="text-xs text-muted-foreground">
        Página {actual} de {totalPaginas}
      </p>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onCambio(Math.max(1, actual - 1))}
          disabled={actual === 1}
          aria-label="Página anterior"
          className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        {paginas.map((n) => (
          <button
            key={n}
            onClick={() => onCambio(n)}
            className={`size-9 rounded-full text-sm font-medium transition-colors ${
              n === actual ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => onCambio(Math.min(totalPaginas, actual + 1))}
          disabled={actual === totalPaginas}
          aria-label="Página siguiente"
          className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
