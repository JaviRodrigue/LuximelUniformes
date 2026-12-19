import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, Search } from "lucide-react";
import { inputCls } from "@/components/ui-kit";
import { productos, type Producto } from "@/lib/productos-data";
import { cn, normalizarTexto } from "@/lib/utils";

export const OPCION_MANUAL = "__otro__";

const coincide = (p: Producto, filtro: string) =>
  normalizarTexto(`${p.nombre} ${p.categoria} ${p.codigo}`).includes(filtro);

export function SelectorProducto({
  value,
  onChange,
  placeholder = "Buscar producto por nombre…",
}: {
  value: string;
  onChange: (codigo: string) => void;
  placeholder?: string;
}) {
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const esManual = value === OPCION_MANUAL;
  const nombreElegido = productos.find((p) => p.codigo === value)?.nombre ?? "";

  const textoFiltro = normalizarTexto(texto);
  // si el input muestra exactamente el producto elegido, el filtro se abre para mostrar todo el catálogo
  const filtro = normalizarTexto(nombreElegido) === textoFiltro ? "" : textoFiltro;
  // se calcula en cada render para incluir productos creados después de cargar la página
  const alfabeticos = [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));
  const filtrados = useMemo(
    () => (filtro ? alfabeticos.filter((p) => coincide(p, filtro)) : alfabeticos),
    [filtro, alfabeticos],
  );

  useEffect(() => {
    // con value === "" el usuario está escribiendo: no hay que pisarle el texto
    if (value === "") return;
    setTexto(productos.find((p) => p.codigo === value)?.nombre ?? "");
  }, [value]);

  useEffect(() => {
    setActivo(0);
  }, [filtro]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [abierto]);

  const elegir = (codigo: string) => {
    onChange(codigo);
    setAbierto(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setAbierto(true);
      if (filtrados.length === 0) return;
      setActivo((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + filtrados.length) % filtrados.length);
      return;
    }
    if (e.key === "Enter" && abierto) {
      const p = filtrados[activo];
      if (p) {
        e.preventDefault();
        elegir(p.codigo);
      }
      return;
    }
    if (e.key === "Escape") setAbierto(false);
  };

  return (
    <div className="relative" ref={ref}>
      <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        role="combobox"
        aria-expanded={abierto}
        aria-controls="lista-productos"
        aria-autocomplete="list"
        value={texto}
        readOnly={esManual}
        placeholder={esManual ? "Otro (carga manual)" : placeholder}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
          if (value) onChange("");
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={onKeyDown}
        className={cn(inputCls, "pl-9", esManual && "opacity-70")}
      />
      {abierto ? (
        <ul
          id="lista-productos"
          role="listbox"
          className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-[var(--shadow-soft)]"
        >
          {filtrados.map((p, i) => (
            <li key={p.codigo} role="option" aria-selected={p.codigo === value}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActivo(i)}
                onClick={() => elegir(p.codigo)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                  i === activo ? "bg-muted" : "hover:bg-muted",
                )}
              >
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  {p.codigo === value ? <Check className="size-4 shrink-0 text-primary" /> : null}
                  <span className="truncate">{p.nombre}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {p.variantes.length === 1 ? "único" : `${p.variantes.length} talles`} · {p.categoria}
                </span>
              </button>
            </li>
          ))}
          {filtrados.length === 0 ? (
            <li className="px-3 py-3 text-center text-xs text-muted-foreground">Sin resultados para “{texto.trim()}”</li>
          ) : null}
          <li className="mt-1 border-t border-border pt-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => elegir(OPCION_MANUAL)}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
            >
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                {esManual ? <Check className="size-4 shrink-0 text-primary" /> : null}
                <span>Otro (carga manual)…</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">texto libre</span>
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
