import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Download, History, Info, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ExportDialog, type ExportColumna } from "@/components/ExportDialog";
import { Pill, Paginador, PrimaryButton, Section, StatCard, Table } from "@/components/ui-kit";
import { STOCK_CRITICO_DEFAULT, esStockCritico, leerStockCritico } from "@/lib/config";
import { money } from "@/lib/pedidos-data";
import {
  CATEGORIAS,
  TALLES_ORDEN,
  actualizarProducto,
  agregarProducto,
  ordenarVariantes,
  productos,
  stockDeProducto,
  type Producto,
  type Variante,
} from "@/lib/productos-data";
import { useProductosVersion } from "@/hooks/useProductos";
import { normalizarTexto } from "@/lib/utils";
import { useScrollLock } from "@/hooks/useScrollLock";

const MAX_NOMBRE = 40;
const MAX_HISTORIAL = 50;
const POR_PAGINA = 10;

type FiltroCategoria = "Todas" | Producto["categoria"];

type CampoCambiado = { campo: string; antes: string; despues: string };

type CambioProducto = {
  id: string;
  fecha: string;
  accion: "alta" | "edicion";
  producto: string;
  codigo: string;
  campos: CampoCambiado[];
};

const ETIQUETA_CAMPO = {
  nombre: "Nombre",
  categoria: "Categoría",
  variantes: "Variantes",
};

const ahoraTexto = () =>
  new Date().toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function cambiosVariantes(antes: Variante[], despues: Variante[]): CampoCambiado[] {
  const cambios: CampoCambiado[] = [];
  const antesOrdenados = ordenarVariantes(antes);
  const despuesOrdenados = ordenarVariantes(despues);
  const tallesAntes = new Set(antesOrdenados.map((v) => v.talle));
  const tallesDespues = new Set(despuesOrdenados.map((v) => v.talle));

  for (const t of tallesDespues) {
    if (tallesAntes.has(t)) continue;
    cambios.push({ campo: `Talle ${t}`, antes: "—", despues: "agregado" });
  }
  for (const t of tallesAntes) {
    if (tallesDespues.has(t)) continue;
    cambios.push({ campo: `Talle ${t}`, antes: "agregado", despues: "eliminado" });
  }

  for (const d of despuesOrdenados) {
    const a = antesOrdenados.find((v) => v.talle === d.talle);
    if (!a) continue;
    if (a.precio !== d.precio) {
      cambios.push({ campo: `Precio talle ${d.talle}`, antes: money(a.precio), despues: money(d.precio) });
    }
    if (a.precioTarjeta !== d.precioTarjeta) {
      cambios.push({
        campo: `Precio lista talle ${d.talle}`,
        antes: money(a.precioTarjeta),
        despues: money(d.precioTarjeta),
      });
    }
    if (a.stock !== d.stock) {
      cambios.push({ campo: `Stock talle ${d.talle}`, antes: `${a.stock} u.`, despues: `${d.stock} u.` });
    }
  }

  return cambios;
}

type FilaVariante = Producto & { v: Variante };

const columnasProductos = (umbral: number): ExportColumna<FilaVariante>[] => [
  { key: "codigo", label: "Código", valor: (f) => f.codigo },
  { key: "nombre", label: "Producto", valor: (f) => f.nombre },
  { key: "categoria", label: "Categoría", valor: (f) => f.categoria },
  { key: "talle", label: "Talle", valor: (f) => f.v.talle },
  { key: "precio", label: "Precio", valor: (f) => money(f.v.precio) },
  { key: "precioTarjeta", label: "Precio lista", valor: (f) => money(f.v.precioTarjeta) },
  { key: "stock", label: "Stock", valor: (f) => `${f.v.stock} u.` },
  {
    key: "estado",
    label: "Estado",
    valor: (f) => (f.v.stock === 0 ? "Sin stock" : esStockCritico(f.v.stock, umbral) ? "Crítico" : "Disponible"),
  },
];

export function ProductosPage() {
  const v = useProductosVersion();
  const [umbral, setUmbral] = useState(STOCK_CRITICO_DEFAULT);
  const [editando, setEditando] = useState<Producto | null>(null);
  const [creando, setCreando] = useState(false);
  const [talles, setTalles] = useState<Record<string, string>>(() =>
    Object.fromEntries(productos.map((p) => [p.codigo, ordenarVariantes(p.variantes)[0]?.talle ?? ""])),
  );
  const [seleccionado, setSeleccionado] = useState(productos[0]!.codigo);
  const [openExport, setOpenExport] = useState<"todas" | "seleccion" | null>(null);
  const [openHistorial, setOpenHistorial] = useState(false);
  const [historial, setHistorial] = useState<CambioProducto[]>([]);
  const [pagina, setPagina] = useState(1);
  const [query, setQuery] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState<FiltroCategoria>("Todas");

  const producto = productos.find((p) => p.codigo === seleccionado) ?? productos[0]!;

  useEffect(() => {
    setUmbral(leerStockCritico());
  }, []);

  useEffect(() => {
    setTalles((prev) => {
      const siguiente = { ...prev };
      let cambio = false;
      for (const p of productos) {
        const guardado = siguiente[p.codigo];
        if (guardado && p.variantes.some((x) => x.talle === guardado)) continue;
        const primerTalle = ordenarVariantes(p.variantes)[0]?.talle;
        if (!primerTalle) continue;
        siguiente[p.codigo] = primerTalle;
        cambio = true;
      }
      return cambio ? siguiente : prev;
    });
  }, [v]);

  const q = normalizarTexto(query);
  const filtrados = useMemo(
    () =>
      productos
        .filter((p) => {
          if (categoriaFiltro !== "Todas" && p.categoria !== categoriaFiltro) return false;
          return !q || normalizarTexto(p.nombre).includes(q);
        })
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" })),
    [v, q, categoriaFiltro],
  );

  useEffect(() => {
    if ((q || categoriaFiltro !== "Todas") && filtrados.length > 0 && !filtrados.some((p) => p.codigo === seleccionado)) {
      setSeleccionado(filtrados[0]!.codigo);
    }
  }, [q, categoriaFiltro, filtrados, seleccionado]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const productosVisibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const registrarCambio = (cambio: Omit<CambioProducto, "id" | "fecha">) =>
    setHistorial((lista) => [{ ...cambio, id: `${Date.now()}`, fecha: ahoraTexto() }, ...lista].slice(0, MAX_HISTORIAL));

  const guardarProducto = (actualizado: Producto) => {
    const previo = productos.find((p) => p.codigo === actualizado.codigo);
    if (previo) {
      const campos: CampoCambiado[] = [];
      if (previo.nombre !== actualizado.nombre) {
        campos.push({ campo: ETIQUETA_CAMPO.nombre, antes: previo.nombre, despues: actualizado.nombre });
      }
      if (previo.categoria !== actualizado.categoria) {
        campos.push({ campo: ETIQUETA_CAMPO.categoria, antes: previo.categoria, despues: actualizado.categoria });
      }
      campos.push(...cambiosVariantes(previo.variantes, actualizado.variantes));
      if (campos.length) {
        registrarCambio({ accion: "edicion", producto: actualizado.nombre, codigo: actualizado.codigo, campos });
      }
    }
    actualizarProducto(actualizado);
    setEditando(null);
  };

  const crearProducto = (nuevo: Producto) => {
    registrarCambio({
      accion: "alta",
      producto: nuevo.nombre,
      codigo: nuevo.codigo,
      campos: [
        { campo: ETIQUETA_CAMPO.nombre, antes: "—", despues: nuevo.nombre },
        { campo: ETIQUETA_CAMPO.categoria, antes: "—", despues: nuevo.categoria },
        { campo: ETIQUETA_CAMPO.variantes, antes: "—", despues: `${nuevo.variantes.length} talle(s)` },
      ],
    });
    agregarProducto(nuevo);
    setSeleccionado(nuevo.codigo);
    setPagina(1);
    setCreando(false);
  };

  const totalStock = useMemo(() => productos.reduce((s, p) => s + stockDeProducto(p), 0), [v]);
  const criticos = useMemo(
    () => productos.reduce((s, p) => s + p.variantes.filter((x) => esStockCritico(x.stock, umbral)).length, 0),
    [v, umbral],
  );

  const filasTodas: FilaVariante[] = productos.flatMap((p) =>
    ordenarVariantes(p.variantes).map((variante) => ({ ...p, v: variante })),
  );
  const filasProducto: FilaVariante[] = ordenarVariantes(producto.variantes).map((variante) => ({
    ...producto,
    v: variante,
  }));
  const columnasExport = useMemo(() => columnasProductos(umbral), [umbral]);

  return (
    <AppLayout
      title="Productos"
      subtitle="Catálogo, variantes y stock disponible"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpenHistorial(true)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <History className="size-4" /> Historial
          </button>
          <button
            onClick={() => setOpenExport("todas")}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <Download className="size-4" /> Exportar
          </button>
          <PrimaryButton onClick={() => setCreando(true)}>Nuevo producto</PrimaryButton>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Productos" value={String(productos.length)} hint="Con variantes por talle" tone="primary" />
        <StatCard label="Unidades en stock" value={String(totalStock)} hint="Actualizado hoy" tone="mint" />
        <StatCard label="Variantes críticas" value={String(criticos)} hint={`Menos de ${umbral} unidades`} tone="accent" />
        <StatCard label="Reservado en pedidos" value="196" hint="No disponible" tone="lavender" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-9">
        <Section title="Catálogo" action="Tocá un producto para ver sus variantes" className="lg:col-span-4">
          <div className="mb-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                name="buscar-productos"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPagina(1);
                }}
                placeholder="Buscar por nombre de producto"
                aria-label="Buscar productos por nombre"
                className="w-full rounded-xl border border-border bg-muted/40 py-2.5 pl-9 pr-9 text-sm outline-none transition-colors focus:border-primary focus:bg-card"
              />
              {query ? (
                <button
                  onClick={() => {
                    setQuery("");
                    setPagina(1);
                  }}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
            <select
              value={categoriaFiltro}
              name="filtrar-categoria"
              onChange={(e) => {
                setCategoriaFiltro(e.target.value as FiltroCategoria);
                setPagina(1);
              }}
              aria-label="Filtrar por categoría"
              className="w-36 shrink-0 rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:bg-card"
            >
              <option value="Todas">Todas</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {filtrados.length === 0 ? (
            <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
              {q && categoriaFiltro !== "Todas"
                ? `No se encontraron productos con “${query}” en ${categoriaFiltro}.`
                : q
                  ? `No se encontraron productos con “${query}”.`
                  : `No hay productos en ${categoriaFiltro}.`}
            </p>
          ) : (
            <>
              <Table
                naturala
                head={["Código", "Producto", "Categoría", "Stock"]}
                rows={productosVisibles.map((p) => {
                  const stock = stockDeProducto(p);
                  return [
                    <span className="font-mono text-xs text-muted-foreground">{p.codigo}</span>,
                    <button
                      onClick={() => setSeleccionado(p.codigo)}
                      className={`text-left font-medium transition-colors hover:text-primary ${
                        p.codigo === seleccionado ? "text-primary" : ""
                      }`}
                    >
                      {p.nombre}
                    </button>,
                    <Pill tone={p.categoria === "Librería" ? "lavender" : "mint"}>{p.categoria}</Pill>,
                    stock === 0 ? <Pill tone="accent">Sin stock</Pill> : <span className="font-medium">{stock} u.</span>,
                  ];
                })}
              />
              <Paginador total={filtrados.length} pagActual={paginaActual} porPagina={POR_PAGINA} onCambio={setPagina} />
            </>
          )}
        </Section>

        <Section
          title="Detalle de variantes"
          className="lg:col-span-5"
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditando(producto)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
              >
                <Pencil className="size-3.5" /> Editar
              </button>
              <button
                onClick={() => setOpenExport("seleccion")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
              >
                <Download className="size-3.5" /> Exportar {producto.nombre}
              </button>
            </div>
          }
        >
          <Table
            ajustada
            head={["Talle", "Precio", "Precio lista", "Stock"]}
            rows={ordenarVariantes(producto.variantes).map((variante) => {
              const activo = variante.talle === talles[producto.codigo];
              return [
                <button
                  onClick={() => setTalles((t) => ({ ...t, [producto.codigo]: variante.talle }))}
                  aria-pressed={activo}
                  aria-label={`Ver talle ${variante.talle} de ${producto.nombre}`}
                  className={`flex items-center gap-2 text-left font-medium transition-colors hover:text-primary ${
                    activo ? "text-primary" : "text-foreground"
                  }`}
                >
                  {variante.talle}
                </button>,
                <span className="font-medium">{money(variante.precio)}</span>,
                <span className="text-muted-foreground">{money(variante.precioTarjeta)}</span>,
                variante.stock === 0 ? (
                  <Pill tone="accent">Sin stock</Pill>
                ) : esStockCritico(variante.stock, umbral) ? (
                  <Pill tone="accent">{variante.stock} u.</Pill>
                ) : (
                  `${variante.stock} u.`
                ),
              ];
            })}
            pie={
              <>
                <th scope="row" className="px-3 py-3 text-left text-sm font-semibold text-foreground">
                  Total
                </th>
                <td className="px-3 py-3 text-muted-foreground">—</td>
                <td className="px-3 py-3 text-muted-foreground">—</td>
                <td className="px-3 py-3 text-sm font-semibold text-foreground">
                  {producto.variantes.reduce((s, x) => s + x.stock, 0)} u.
                </td>
              </>
            }
          />
          <div className="mt-4 rounded-xl bg-secondary/50 p-3 text-xs text-secondary-foreground">
            El precio es lo que se cobra en efectivo y el precio de lista lo que se cobra con tarjeta (más caro por el recargo del
            medio de pago). El stock es el de cada talle; el total es la suma de todos los talles del producto.
          </div>
        </Section>
      </div>

      {editando ? (
        <ProductoDialog
          titulo="Editar producto"
          subtitulo={editando.codigo}
          textoGuardar="Guardar cambios"
          inicial={editando}
          onClose={() => setEditando(null)}
          onGuardar={(p) => guardarProducto({ ...editando, ...p })}
        />
      ) : null}

      {creando ? (
        <ProductoDialog
          titulo="Nuevo producto"
          subtitulo="Definí código, categoría y variantes por talle"
          textoGuardar="Crear producto"
          conCodigo
          codigosExistentes={productos.map((p) => p.codigo)}
          onClose={() => setCreando(false)}
          onGuardar={crearProducto}
        />
      ) : null}

      {openHistorial ? <HistorialProductosDialog historial={historial} onClose={() => setOpenHistorial(false)} /> : null}

      <ExportDialog
        open={openExport !== null}
        onClose={() => setOpenExport(null)}
        titulo={openExport === "seleccion" ? `Exportar ${producto.nombre}` : "Exportar catálogo"}
        subtitulo={
          openExport === "seleccion"
            ? `${producto.codigo} · ${producto.variantes.length} variante(s)`
            : `${productos.length} productos · ${filasTodas.length} variantes`
        }
        columnas={columnasExport}
        datos={openExport === "seleccion" ? filasProducto : filasTodas}
        archivo={openExport === "seleccion" ? `producto-${producto.codigo}` : "catalogo-luximel"}
      />
    </AppLayout>
  );
}

function HistorialProductosDialog({ historial, onClose }: { historial: CambioProducto[]; onClose: () => void }) {
  useScrollLock(true);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="card-soft flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden bg-card p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-foreground">Historial de cambios</h2>
            <p className="text-xs text-muted-foreground">
              {historial.length
                ? `${historial.length} cambio${historial.length === 1 ? "" : "s"} registrado${historial.length === 1 ? "" : "s"}`
                : "Altas y ediciones de productos"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Cerrar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        {historial.length ? (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {historial.map((h) => (
              <li key={h.id} className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Pill tone={h.accion === "alta" ? "mint" : "lavender"}>{h.accion === "alta" ? "Alta" : "Edición"}</Pill>
                    <span className="font-medium text-foreground">{h.producto}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{h.codigo}</span>
                  </div>
                  <span className="text-muted-foreground">{h.fecha}</span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {h.campos.map((c, i) => (
                    <li key={`${c.campo}-${i}`} className="flex flex-wrap items-center gap-1.5">
                      <Pill tone="primary">{c.campo}</Pill>
                      <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-destructive line-through">{c.antes}</span>
                      <ArrowRight className="size-3 text-muted-foreground" />
                      <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-medium text-foreground">{c.despues}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
            Todavía no se registraron cambios.
          </p>
        )}
      </div>
    </div>
  );
}

function ProductoDialog({
  titulo,
  subtitulo,
  textoGuardar,
  inicial,
  conCodigo = false,
  codigosExistentes = [],
  onClose,
  onGuardar,
}: {
  titulo: string;
  subtitulo: string;
  textoGuardar: string;
  inicial?: Producto;
  conCodigo?: boolean;
  codigosExistentes?: string[];
  onClose: () => void;
  onGuardar: (p: Producto) => void;
}) {
  useScrollLock(true);
  const [codigo, setCodigo] = useState("");
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [categoria, setCategoria] = useState<Producto["categoria"]>(inicial?.categoria ?? "Indumentaria");
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [variantes, setVariantes] = useState<Variante[]>(() => {
    if (!inicial) return [{ talle: "Único", precio: 0, precioTarjeta: 0, stock: 0 }];
    const base = inicial.variantes.map((x) => ({ ...x }));
    if (base.length === 1 && base[0]!.talle !== "Único") base[0]!.talle = "Único";
    return ordenarVariantes(base);
  });

  const cambiar = (i: number, patch: Partial<Variante>) =>
    setVariantes((lista) => {
      const siguiente = lista.map((x, idx) => (idx === i ? { ...x, ...patch } : x));
      // Al cambiar el talle, la fila se reubica del menor al mayor.
      return patch.talle !== undefined ? ordenarVariantes(siguiente) : siguiente;
    });

  const opcionesTalle = (i: number, lista: Variante[]) =>
    lista.length === 1
      ? ["Único"]
      : TALLES_ORDEN.filter((t) => t === lista[i]!.talle || !lista.some((x, k) => k !== i && x.talle === t));

  const agregarVariante = () =>
    setVariantes((lista) => {
      const nueva: Variante = { talle: "", precio: 0, precioTarjeta: 0, stock: 0 };
      if (lista.length === 1) {
        return ordenarVariantes([
          { ...lista[0]!, talle: TALLES_ORDEN[0]! },
          { ...nueva, talle: TALLES_ORDEN[1] ?? TALLES_ORDEN[0]! },
        ]);
      }
      const usados = new Set(lista.map((x) => x.talle));
      nueva.talle = TALLES_ORDEN.find((t) => !usados.has(t)) ?? TALLES_ORDEN[TALLES_ORDEN.length - 1]!;
      return ordenarVariantes([...lista, nueva]);
    });

  const eliminarVariante = (i: number) =>
    setVariantes((lista) => {
      const sin = lista.filter((_, idx) => idx !== i);
      if (sin.length === 1) sin[0]!.talle = "Único";
      return ordenarVariantes(sin);
    });

  const codigoNormalizado = codigo.trim().toUpperCase();
  const codigoDuplicado = conCodigo && codigoNormalizado.length > 0 && codigosExistentes.includes(codigoNormalizado);
  const valido =
    (!conCodigo || (codigoNormalizado.length > 0 && !codigoDuplicado)) &&
    nombre.trim().length > 0 &&
    nombre.trim().length <= MAX_NOMBRE &&
    variantes.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="card-soft flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden bg-card p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-foreground">{titulo}</h2>
            <p className="text-xs text-muted-foreground">{subtitulo}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        <div className={`grid gap-3 ${conCodigo ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {conCodigo ? (
            <label className="text-sm">
              <span className="mb-1 block font-medium text-foreground">Código</span>
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Ej. CH-002"
                className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 font-mono text-sm text-foreground outline-none focus:border-primary focus:bg-card"
              />
              {codigoDuplicado ? <span className="mt-1 block text-xs text-warning">Ese código ya existe</span> : null}
            </label>
          ) : null}
          <label className="text-sm">
            <span className="mb-1 flex items-baseline justify-between gap-2 font-medium text-foreground">
              Nombre
              <span className={`text-xs font-normal ${nombre.length >= MAX_NOMBRE ? "text-warning" : "text-muted-foreground"}`}>
                {nombre.length}/{MAX_NOMBRE}
              </span>
            </span>
            <input
              value={nombre}
              maxLength={MAX_NOMBRE}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={conCodigo ? "Ej. Chomba piqué" : undefined}
              className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:bg-card"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-foreground">Categoría</span>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as Producto["categoria"])}
              className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:bg-card"
            >
              <option value="Indumentaria">Indumentaria</option>
              <option value="Librería">Librería</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-foreground">Variantes por talle</p>
            {conCodigo ? (
              <button
                type="button"
                onClick={() => setMostrarGuia((v) => !v)}
                aria-expanded={mostrarGuia}
                aria-controls="guia-columnas"
                aria-label="Ver qué significa cada columna"
                title="Qué significa cada columna"
                className={`flex size-6 items-center justify-center rounded-full border transition-colors ${
                  mostrarGuia
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Info className="size-3.5" />
              </button>
            ) : null}
          </div>
          <button
            onClick={agregarVariante}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <Plus className="size-3.5" /> Agregar variante
          </button>
        </div>

        {conCodigo && mostrarGuia ? <GuiaColumnas /> : null}

        <div className="mt-2 flex-1 space-y-2 overflow-y-auto pr-1">
          <div className="hidden gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid sm:grid-cols-12">
            <span className="sm:col-span-3">Talle</span>
            <span className="sm:col-span-3">Precio</span>
            <span className="sm:col-span-3">Precio lista</span>
            <span className="sm:col-span-2">Stock</span>
            <span className="sm:col-span-1" />
          </div>
          {variantes.map((v, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 p-3 sm:grid-cols-12">
              <select
                value={v.talle}
                aria-label="Talle"
                disabled={variantes.length === 1}
                onChange={(e) => cambiar(i, { talle: e.target.value })}
                className="rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary sm:col-span-3"
              >
                {opcionesTalle(i, variantes).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                value={v.precio > 0 ? String(v.precio) : ""}
                aria-label="Precio efectivo"
                title="Se paga en efectivo"
                placeholder="Efectivo"
                onChange={(e) => cambiar(i, { precio: Number(e.target.value.replace(/\D/g, "")) })}
                className="rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary sm:col-span-3"
              />
              <input
                type="text"
                inputMode="numeric"
                value={v.precioTarjeta > 0 ? String(v.precioTarjeta) : ""}
                aria-label="Precio lista"
                title="Con tarjeta: incluye el recargo del medio de pago"
                placeholder="Tarjeta"
                onChange={(e) => cambiar(i, { precioTarjeta: Number(e.target.value.replace(/\D/g, "")) })}
                className="rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary sm:col-span-3"
              />
              <input
                type="number"
                value={v.stock}
                aria-label="Stock"
                onChange={(e) => cambiar(i, { stock: Number(e.target.value) })}
                className="rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary sm:col-span-2"
              />
              <button
                onClick={() => eliminarVariante(i)}
                aria-label={`Eliminar variante ${v.talle}`}
                disabled={variantes.length === 1}
                className="justify-self-end rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground">
            Cancelar
          </button>
          <button
            disabled={!valido}
            onClick={() =>
              onGuardar({
                codigo: conCodigo ? codigoNormalizado : (inicial?.codigo ?? ""),
                nombre: nombre.trim(),
                categoria,
                variantes: ordenarVariantes(variantes),
              })
            }
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-40"
          >
            {textoGuardar}
          </button>
        </div>
      </div>
    </div>
  );
}

function GuiaColumnas(): ReactNode {
  return (
    <div
      id="guia-columnas"
      className="mt-3 rounded-xl bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
    >
      <p className="font-medium text-foreground">Qué significa cada columna</p>
      <p className="mt-1">
        <span className="font-medium text-foreground">Talle:</span> medida de la prenda (o "Único" si no tiene talles).
      </p>
      <p>
        <span className="font-medium text-foreground">Precio:</span> lo que se cobra al pagar en efectivo.
      </p>
      <p>
        <span className="font-medium text-foreground">Precio lista:</span> lo que se cobra al pagar con tarjeta, ya incluye el recargo
        del medio de pago. Por eso es más caro.
      </p>
      <p>
        <span className="font-medium text-foreground">Stock:</span> unidades disponibles de ese talle.
      </p>
    </div>
  );
}
