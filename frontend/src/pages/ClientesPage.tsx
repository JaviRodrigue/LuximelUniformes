import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Pill, Section, StatCard, Table } from "@/components/ui-kit";
import { PdfPreview, type PdfJob } from "@/components/PdfPreview";
import { docClientes, docPedido, docPedidosCliente } from "@/lib/pdf";
import { money, pedidos as pedidosData, resumenPedido, toneEstado } from "@/lib/pedidos-data";
import { normalizarTelefono, normalizarUsuarioRed } from "@/lib/contacto";
import { normalizarTexto } from "@/lib/utils";
import { useScrollLock } from "@/hooks/useScrollLock";

type ContactoKey = "telefono" | "facebook" | "instagram";

type Cliente = {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  facebook: string;
  instagram: string;
  /** Resumen de los contactos cargados, usado en la tabla, búsqueda y exportación. */
  contacto: string;
  colegio: string;
  pedidos: number;
  saldo: string;
};

const contactoDe = (c: Pick<Cliente, ContactoKey>) =>
  [c.telefono, c.facebook, c.instagram].filter(Boolean).join(" · ");

const clientesIniciales: Cliente[] = [
  { id: "c1", nombre: "Marina", apellido: "López", telefono: "11 5544-1122", facebook: "", instagram: "", contacto: "11 5544-1122", colegio: "Santa María", pedidos: 6, saldo: "$12.400" },
  { id: "c2", nombre: "Julián", apellido: "Pérez", telefono: "11 3322-8890", facebook: "", instagram: "", contacto: "11 3322-8890", colegio: "San José", pedidos: 2, saldo: "$0" },
  { id: "c3", nombre: "Carla", apellido: "Gómez", telefono: "11 6677-4410", facebook: "", instagram: "", contacto: "11 6677-4410", colegio: "Belgrano", pedidos: 9, saldo: "$28.900" },
  { id: "c4", nombre: "Ana", apellido: "Ruiz", telefono: "11 2211-7788", facebook: "", instagram: "", contacto: "11 2211-7788", colegio: "Santa María", pedidos: 1, saldo: "$0" },
  { id: "c5", nombre: "Sofía", apellido: "Díaz", telefono: "", facebook: "", instagram: "@sofidiaz", contacto: "@sofidiaz", colegio: "San José", pedidos: 4, saldo: "$5.200" },
];

const emptyForm = { nombre: "", apellido: "", telefono: "", facebook: "", instagram: "", colegio: "" };
type FormState = typeof emptyForm;
type Errores = Partial<Record<keyof FormState, string>>;

const CAMPOS_CONTACTO: { key: ContactoKey; label: string; placeholder: string }[] = [
  { key: "telefono", label: "Teléfono", placeholder: "11 5544-1122" },
  { key: "facebook", label: "Facebook", placeholder: "usuario o facebook.com/usuario" },
  { key: "instagram", label: "Instagram", placeholder: "@usuario o instagram.com/usuario" },
];

const claveCampo = (k: ContactoKey, v: string) => (k === "telefono" ? v.replace(/\D/g, "").slice(-8) : v.toLowerCase());

function validar(
  form: FormState,
  clientes: Cliente[],
  editandoId?: string,
): { errores: Errores; contactos: Record<ContactoKey, string> } {
  const errores: Errores = {};
  const nombre = form.nombre.trim();
  const apellido = form.apellido.trim();
  const colegio = form.colegio.trim();

  if (!nombre) errores.nombre = "El nombre es obligatorio.";
  else if (nombre.length > 60) errores.nombre = "Máximo 60 caracteres.";
  if (apellido.length > 60) errores.apellido = "Máximo 60 caracteres.";
  if (colegio.length > 80) errores.colegio = "Máximo 80 caracteres.";

  const resultados = {
    telefono: normalizarTelefono(form.telefono),
    facebook: normalizarUsuarioRed(form.facebook, "facebook"),
    instagram: normalizarUsuarioRed(form.instagram, "instagram"),
  };
  const contactos: Record<ContactoKey, string> = { telefono: "", facebook: "", instagram: "" };

  for (const { key } of CAMPOS_CONTACTO) {
    const res = resultados[key];
    if (!res.ok) {
      errores[key] = res.error;
      continue;
    }
    contactos[key] = res.valor;
    if (!res.valor) continue;
    const clave = claveCampo(key, res.valor);
    const dup = clientes.find((c) => c.id !== editandoId && c[key] && claveCampo(key, c[key]) === clave);
    if (dup) {
      const etiqueta = CAMPOS_CONTACTO.find((x) => x.key === key)!.label;
      errores[key] = `Ya existe un cliente con ese ${etiqueta.toLowerCase()}: ${`${dup.nombre} ${dup.apellido}`.trim()} (${dup[key]}).`;
    }
  }

  const hayContacto = CAMPOS_CONTACTO.some(({ key }) => form[key].trim());
  if (!hayContacto) errores.telefono = "Completá al menos un teléfono, Facebook o Instagram.";

  return { errores, contactos };
}

type CampoCambiado = { campo: string; antes: string; despues: string };

type CambioCliente = {
  id: string;
  fecha: string;
  campos: CampoCambiado[];
};

const etiquetaCampo: Record<keyof FormState, string> = {
  nombre: "Nombre",
  apellido: "Apellido",
  telefono: "Teléfono",
  facebook: "Facebook",
  instagram: "Instagram",
  colegio: "Colegio",
};

const POR_PAGINA = 10;

const COLUMNAS = [
  { key: "nombre", label: "Nombre" },
  { key: "apellido", label: "Apellido" },
  { key: "contacto", label: "Contacto" },
  { key: "colegio", label: "Colegio" },
  { key: "pedidos", label: "Pedidos" },
  { key: "saldo", label: "Saldo" },
] as const;

type ColumnaKey = (typeof COLUMNAS)[number]["key"];

const ORDENES = [
  { key: "nombre-asc", label: "Nombre (A-Z)" },
  { key: "nombre-desc", label: "Nombre (Z-A)" },
  { key: "pedidos-desc", label: "Más pedidos" },
  { key: "pedidos-asc", label: "Menos pedidos" },
  { key: "saldo-desc", label: "Mayor saldo" },
] as const;

type OrdenKey = (typeof ORDENES)[number]["key"];

const saldoNum = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;

function pedidosDe(c: Cliente) {
  const full = normalizarTexto(`${c.nombre} ${c.apellido}`);
  return pedidosData.filter((p) => normalizarTexto(p.cliente ?? "") === full);
}

const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";
const fieldError = "w-full rounded-xl border border-destructive bg-background px-3 py-2 text-sm outline-none";

export function ClientesPage() {
  const [clientes, setClientes] = useState(clientesIniciales);
  const [openForm, setOpenForm] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errores, setErrores] = useState<Errores>({});
  const [detalle, setDetalle] = useState<Cliente | null>(null);
  const [query, setQuery] = useState("");
  const [pagina, setPagina] = useState(1);
  const [aEliminar, setAEliminar] = useState<Cliente | null>(null);
  const [historial, setHistorial] = useState<Record<string, CambioCliente[]>>({});
  const [orden, setOrden] = useState<OrdenKey>("nombre-asc");
  const [openExport, setOpenExport] = useState(false);
  const [cols, setCols] = useState<ColumnaKey[]>(COLUMNAS.map((c) => c.key));
  const [pdfJob, setPdfJob] = useState<PdfJob | null>(null);
  useScrollLock(openForm);
  useScrollLock(detalle !== null);
  useScrollLock(aEliminar !== null);
  useScrollLock(openExport);

  const filtrados = useMemo(() => {
    const q = normalizarTexto(query);
    const qDigits = q.replace(/\D/g, "");
    const base = !q
      ? clientes
      : clientes.filter((c) => {
          const texto = normalizarTexto(`${c.nombre} ${c.apellido} ${c.contacto}`);
          if (texto.includes(q)) return true;
          const contactoDigits = c.contacto.replace(/\D/g, "");
          return qDigits.length >= 3 && contactoDigits.includes(qDigits);
        });

    const arr = [...base];
    arr.sort((a, b) => {
      switch (orden) {
        case "nombre-desc":
          return `${b.nombre} ${b.apellido}`.localeCompare(`${a.nombre} ${a.apellido}`, "es");
        case "pedidos-desc":
          return b.pedidos - a.pedidos;
        case "pedidos-asc":
          return a.pedidos - b.pedidos;
        case "saldo-desc":
          return saldoNum(b.saldo) - saldoNum(a.saldo);
        default:
          return `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`, "es");
      }
    });
    return arr;
  }, [clientes, query, orden]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const pedidosCliente = useMemo(() => (detalle ? pedidosDe(detalle) : []), [detalle]);

  const abrirNuevo = () => {
    setEditando(null);
    setForm(emptyForm);
    setErrores({});
    setOpenForm(true);
  };

  const abrirEdicion = (c: Cliente) => {
    setEditando(c);
    setForm({
      nombre: c.nombre,
      apellido: c.apellido,
      telefono: c.telefono,
      facebook: c.facebook,
      instagram: c.instagram,
      colegio: c.colegio,
    });
    setErrores({});
    setOpenForm(true);
  };

  const cerrar = () => {
    setOpenForm(false);
    setEditando(null);
    setErrores({});
  };

  const eliminar = (c: Cliente) => {
    setClientes((prev) => prev.filter((x) => x.id !== c.id));
    setHistorial((prev) => {
      const { [c.id]: _omit, ...rest } = prev;
      return rest;
    });
    setAEliminar(null);
    setDetalle((d) => (d && d.id === c.id ? null : d));
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const { errores: errs, contactos } = validar(form, clientes, editando?.id);
    setErrores(errs);
    if (Object.keys(errs).length) return;

    const datos = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      telefono: contactos.telefono,
      facebook: contactos.facebook,
      instagram: contactos.instagram,
      colegio: form.colegio.trim(),
    };
    const contacto = contactoDe(datos);

    if (editando) {
      const previo = editando;
      const ahora = new Date().toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const campos: CampoCambiado[] = (Object.keys(datos) as (keyof typeof datos)[])
        .filter((k) => previo[k] !== datos[k])
        .map((k) => ({
          campo: etiquetaCampo[k],
          antes: previo[k] || "—",
          despues: datos[k] || "—",
        }));

      if (campos.length) {
        const entrada: CambioCliente = { id: `${Date.now()}`, fecha: ahora, campos };
        setHistorial((prev) => ({ ...prev, [previo.id]: [entrada, ...(prev[previo.id] ?? [])] }));
      }

      setClientes((prev) => prev.map((c) => (c.id === previo.id ? { ...c, ...datos, contacto } : c)));
      setDetalle((d) => (d && d.id === previo.id ? { ...d, ...datos, contacto } : d));
    } else {
      setClientes((prev) => [{ id: `c${Date.now()}`, ...datos, contacto, pedidos: 0, saldo: "$0" }, ...prev]);
    }
    setForm(emptyForm);
    cerrar();
  };

  const columnasElegidas = COLUMNAS.filter((c) => cols.includes(c.key));

  const valorCol = (c: Cliente, key: ColumnaKey) => String(c[key]);

  const exportarCSV = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const filas = [
      columnasElegidas.map((c) => c.label),
      ...filtrados.map((c) => columnasElegidas.map((col) => valorCol(c, col.key))),
    ];
    const csv = "\uFEFF" + filas.map((f) => f.map(esc).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `clientes-luximel-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenExport(false);
  };

  const exportarPDF = () => {
    const subtitulo = `${filtrados.length} cliente(s) · Orden: ${ORDENES.find((o) => o.key === orden)?.label}${
      query.trim() ? ` · Búsqueda: "${query.trim()}"` : ""
    }`;
    setPdfJob({
      titulo: "Vista previa · Clientes",
      descripcion: `${subtitulo} · Columnas: ${columnasElegidas.map((c) => c.label).join(", ")}`,
      build: () =>
        docClientes(
          columnasElegidas.map((c) => c.label),
          filtrados.map((c) => columnasElegidas.map((col) => valorCol(c, col.key))),
          subtitulo,
        ),
    });
    setOpenExport(false);
  };

  return (
    <AppLayout
      title="Clientes"
      subtitle="Administración de clientes y cuentas corrientes"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpenExport(true)}
            disabled={!filtrados.length}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
          >
            <Download className="size-4" /> Exportar
          </button>
          <button
            onClick={abrirNuevo}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" /> Registrar cliente
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Clientes activos" value={String(clientes.length)} hint="+17 este mes" tone="primary" />
        <StatCard label="Con saldo pendiente" value="26" hint="$186.300 por cobrar" tone="accent" />
        <StatCard label="Colegios asociados" value="9" hint="Convenios vigentes" tone="lavender" />
      </div>

      <Section
        title="Listado de clientes"
        action={`${filtrados.length} resultado${filtrados.length === 1 ? "" : "s"}`}
        className="mt-5"
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar por nombre, apellido o contacto"
              aria-label="Buscar clientes"
              className="w-full rounded-xl border border-border bg-muted/40 py-2.5 pl-9 pr-9 text-sm outline-none transition-colors focus:border-primary focus:bg-card"
            />
            {query ? (
              <button
                onClick={() => {
                  setQuery("");
                  setPagina(1);
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Ordenar por
            <select
              value={orden}
              onChange={(e) => {
                setOrden(e.target.value as OrdenKey);
                setPagina(1);
              }}
              className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            >
              {ORDENES.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visibles.length ? (
          <Table
            head={["Cliente", "Contacto", "Colegio", "Pedidos", "Saldo", "Acciones"]}
            rows={visibles.map((c) => [
              <span className="font-medium">{`${c.nombre} ${c.apellido}`.trim()}</span>,
              c.contacto,
              <Pill tone="mint">{c.colegio}</Pill>,
              c.pedidos,
              c.saldo === "$0" ? <Pill tone="muted">Sin deuda</Pill> : <Pill tone="accent">{c.saldo}</Pill>,
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => abrirEdicion(c)}
                  aria-label={`Editar a ${c.nombre}`}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  onClick={() => setDetalle(c)}
                  aria-label={`Ver pedidos de ${c.nombre}`}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border text-primary transition-colors hover:bg-primary/10"
                >
                  <Eye className="size-4" />
                </button>
                <button
                  onClick={() => setAEliminar(c)}
                  aria-label={`Eliminar a ${c.nombre}`}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive transition-colors hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>,
            ])}
          />
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">No se encontraron clientes para “{query}”.</p>
        )}

        {filtrados.length > POR_PAGINA ? (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Página {paginaActual} de {totalPaginas}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPagina(Math.max(1, paginaActual - 1))}
                disabled={paginaActual === 1}
                aria-label="Página anterior"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPagina(n)}
                  className={`size-9 rounded-full text-sm font-medium transition-colors ${
                    n === paginaActual ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setPagina(Math.min(totalPaginas, paginaActual + 1))}
                disabled={paginaActual === totalPaginas}
                aria-label="Página siguiente"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
      </Section>

      {openForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
          <form onSubmit={guardar} noValidate className="card-soft w-full max-w-md bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl text-foreground">{editando ? "Editar cliente" : "Registrar cliente"}</h2>
              <button type="button" onClick={cerrar} aria-label="Cerrar">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>
            <div className="grid gap-3">
              <label className="text-sm">
                <span className="mb-1 block text-muted-foreground">Nombre</span>
                <input
                  className={errores.nombre ? fieldError : field}
                  maxLength={60}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                />
                {errores.nombre ? <span className="mt-1 block text-xs text-destructive">{errores.nombre}</span> : null}
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-muted-foreground">Apellido</span>
                <input
                  className={errores.apellido ? fieldError : field}
                  maxLength={60}
                  value={form.apellido}
                  onChange={(e) => setForm({ ...form, apellido: e.target.value })}
                />
                {errores.apellido ? <span className="mt-1 block text-xs text-destructive">{errores.apellido}</span> : null}
              </label>
              {CAMPOS_CONTACTO.map(({ key, label, placeholder }) => (
                <label key={key} className="text-sm">
                  <span className="mb-1 block text-muted-foreground">{label}</span>
                  <input
                    className={errores[key] ? fieldError : field}
                    maxLength={120}
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    onBlur={() => {
                      const res = key === "telefono" ? normalizarTelefono(form[key]) : normalizarUsuarioRed(form[key], key);
                      if (res.ok) {
                        setForm((f) => ({ ...f, [key]: res.valor }));
                        setErrores(({ [key]: _x, ...rest }) => rest);
                      }
                    }}
                  />
                  {errores[key] ? <span className="mt-1 block text-xs text-destructive">{errores[key]}</span> : null}
                </label>
              ))}
              <span className="-mt-1 block text-xs text-muted-foreground">
                Son opcionales, pero completá al menos uno. Se normalizan al salir de cada campo.
              </span>
              <label className="text-sm">
                <span className="mb-1 block text-muted-foreground">Colegio</span>
                <input
                  className={errores.colegio ? fieldError : field}
                  maxLength={80}
                  value={form.colegio}
                  onChange={(e) => setForm({ ...form, colegio: e.target.value })}
                />
                {errores.colegio ? <span className="mt-1 block text-xs text-destructive">{errores.colegio}</span> : null}
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={cerrar} className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground">
                Cancelar
              </button>
              <button type="submit" className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                {editando ? "Guardar cambios" : "Guardar cliente"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {detalle ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
          <div className="card-soft w-full max-w-2xl bg-card p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-foreground">{`${detalle.nombre} ${detalle.apellido}`.trim()}</h2>
                <p className="text-sm text-muted-foreground">
                  {detalle.contacto} · {detalle.colegio}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {pedidosCliente.length ? (
                  <button
                    onClick={() =>
                      setPdfJob({
                        titulo: `Vista previa · Pedidos de ${`${detalle.nombre} ${detalle.apellido}`.trim()}`,
                        descripcion: `${pedidosCliente.length} pedido(s) del cliente`,
                        build: () => docPedidosCliente(`${detalle.nombre} ${detalle.apellido}`.trim(), pedidosCliente),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <FileText className="size-3.5" /> Exportar pedidos
                  </button>
                ) : null}
                <button onClick={() => setDetalle(null)} aria-label="Cerrar">
                  <X className="size-5 text-muted-foreground" />
                </button>
              </div>
            </div>
            {pedidosCliente.length ? (
              <Table
                head={["Pedido", "Fecha", "Estado", "Total", "Restante", "Acciones"]}
                rows={pedidosCliente.map((p) => {
                  const r = resumenPedido(p);
                  return [
                    <span className="font-medium">{p.numero}</span>,
                    p.fecha,
                    <Pill tone={toneEstado[p.estado]}>{p.estado}</Pill>,
                    money(r.total),
                    r.restante ? <Pill tone="accent">{money(r.restante)}</Pill> : <Pill tone="muted">Pagado</Pill>,
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() =>
                          setPdfJob({
                            titulo: `Vista previa · Pedido ${p.numero}`,
                            descripcion: `${p.cliente ?? "Sin cliente"} · ${p.fecha}`,
                            build: () => docPedido(p),
                          })
                        }
                        aria-label={`Exportar pedido ${p.numero}`}
                        className="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted"
                      >
                        <FileText className="size-3.5" />
                      </button>
                      <Link
                        to={`/pedidos/${p.id}`}
                        onClick={() => setDetalle(null)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        Ver pedido <ArrowRight className="size-3.5" />
                      </Link>
                    </div>,
                  ];
                })}
              />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">Este cliente todavía no tiene pedidos.</p>
            )}

            <div className="mt-6 border-t border-border pt-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <History className="size-4 text-primary" /> Historial de cambios
              </h3>
              {(historial[detalle.id] ?? []).length ? (
                <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {(historial[detalle.id] ?? []).map((h) => (
                    <li key={h.id} className="rounded-xl bg-muted/50 px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {h.campos.length} campo{h.campos.length === 1 ? "" : "s"} modificado
                          {h.campos.length === 1 ? "" : "s"}
                        </span>
                        <span className="text-muted-foreground">{h.fecha}</span>
                      </div>
                      <ul className="mt-2 space-y-1.5">
                        {h.campos.map((c) => (
                          <li key={c.campo} className="flex flex-wrap items-center gap-1.5">
                            <Pill tone="mint">{c.campo}</Pill>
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
                <p className="text-xs text-muted-foreground">Todavía no se registraron modificaciones.</p>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {aEliminar ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
          <div className="card-soft w-full max-w-sm bg-card p-6">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle className="size-5 text-destructive" />
              <h2 className="font-display text-lg text-foreground">Eliminar cliente</h2>
            </div>
            {pedidosDe(aEliminar).length ? (
              <p className="text-sm text-muted-foreground">
                No se puede eliminar a{" "}
                <span className="font-medium text-foreground">{`${aEliminar.nombre} ${aEliminar.apellido}`.trim()}</span>{" "}
                porque tiene {pedidosDe(aEliminar).length} pedido(s) asociado(s). Eliminá o reasigná esos pedidos primero.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                ¿Seguro que querés eliminar a{" "}
                <span className="font-medium text-foreground">{`${aEliminar.nombre} ${aEliminar.apellido}`.trim()}</span>? Esta
                acción no se puede deshacer.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setAEliminar(null)}
                className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground"
              >
                {pedidosDe(aEliminar).length ? "Entendido" : "Cancelar"}
              </button>
              {pedidosDe(aEliminar).length ? null : (
                <button
                  onClick={() => eliminar(aEliminar)}
                  className="rounded-full bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground"
                >
                  Eliminar
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {openExport ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
          <div className="card-soft w-full max-w-md bg-card p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-foreground">Exportar clientes</h2>
                <p className="text-xs text-muted-foreground">
                  {filtrados.length} registro(s) · {ORDENES.find((o) => o.key === orden)?.label}
                  {query.trim() ? ` · búsqueda “${query.trim()}”` : ""}
                </p>
              </div>
              <button onClick={() => setOpenExport(false)} aria-label="Cerrar">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>

            <p className="mb-2 text-sm font-medium text-foreground">Columnas a incluir</p>
            <div className="grid grid-cols-2 gap-2">
              {COLUMNAS.map((col) => {
                const activa = cols.includes(col.key);
                return (
                  <button
                    key={col.key}
                    onClick={() =>
                      setCols((prev) => (activa ? prev.filter((k) => k !== col.key) : [...prev, col.key]))
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                      activa
                        ? "border-primary bg-primary/10 font-medium text-foreground"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <span
                      className={`flex size-4 items-center justify-center rounded-[6px] border ${
                        activa ? "border-primary bg-primary text-primary-foreground" : "border-border"
                      }`}
                    >
                      {activa ? <Check className="size-3" /> : null}
                    </span>
                    {col.label}
                  </button>
                );
              })}
            </div>
            {!columnasElegidas.length ? <p className="mt-2 text-xs text-destructive">Elegí al menos una columna.</p> : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setOpenExport(false)}
                className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground"
              >
                Cancelar
              </button>
              <button
                onClick={exportarCSV}
                disabled={!columnasElegidas.length}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <FileSpreadsheet className="size-4" /> CSV
              </button>
              <button
                onClick={exportarPDF}
                disabled={!columnasElegidas.length}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <FileText className="size-4" /> PDF
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <PdfPreview job={pdfJob} onClose={() => setPdfJob(null)} />
    </AppLayout>
  );
}
