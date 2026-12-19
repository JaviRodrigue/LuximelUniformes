import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Pencil, Search, Smile, X } from "lucide-react";
import type { Categories } from "emoji-picker-react";

/** Se carga al abrir el selector, para no sumar el set completo de emojis al bundle inicial. */
const EmojiPicker = lazy(() => import("emoji-picker-react"));
import { useScrollLock } from "@/hooks/useScrollLock";
import { Pill, inputCls } from "@/components/ui-kit";
import { OPCION_MANUAL, SelectorProducto } from "@/components/SelectorProducto";
import {
  MEDIOS_PAGO,
  actualizarDetallesItem,
  actualizarIndicaciones,
  actualizarPago,
  agregarItem,
  asignarCliente,
  clientesConocidos,
  crearPedido,
  fechaHoy,
  medioTarjetaDelPedido,
  money,
  numeroPedidoDisponible,
  registrarPago,
  siguienteNumeroPedido,
  type EstadoPedido,
  type IndicacionPedido,
  type Pedido,
} from "@/lib/pedidos-data";
import { productos, type Variante } from "@/lib/productos-data";
import { normalizarTexto } from "@/lib/utils";

const field = inputCls;
const labelCls = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

function Modal({
  titulo,
  subtitulo,
  ancho = "max-w-md",
  onClose,
  children,
}: {
  titulo: string;
  subtitulo: string;
  ancho?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useScrollLock(true);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-foreground/30 p-4">
      <div className={`card-soft w-full ${ancho} bg-card p-6`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-foreground">{titulo}</h2>
            <p className="text-xs text-muted-foreground">{subtitulo}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Acciones({ onClose, texto }: { onClose: () => void; texto: string }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button
        type="button"
        onClick={onClose}
        className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
      >
        Cancelar
      </button>
      <button
        type="submit"
        className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-opacity hover:opacity-90"
      >
        {texto}
      </button>
    </div>
  );
}

const ESTADOS: EstadoPedido[] = ["Pendiente", "En preparación", "Listo", "Entregado"];

export function NuevoPedidoDialog({
  open,
  onClose,
  onCreado,
}: {
  open: boolean;
  onClose: () => void;
  onCreado?: (p: Pedido) => void;
}) {
  const [paso, setPaso] = useState<1 | 2>(1);
  const [numero, setNumero] = useState("");
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState<EstadoPedido>("Pendiente");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setPaso(1);
      setNumero(siguienteNumeroPedido());
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const limpiar = () => {
    setCliente("");
    setTelefono("");
    setFecha("");
    setEstado("Pendiente");
    setError("");
  };

  const confirmarNumero = (e: FormEvent) => {
    e.preventDefault();
    const n = numero.trim().replace(/^#/, "");
    if (!/^\d{1,8}$/.test(n)) return setError("Ingresá un número de pedido válido (solo dígitos).");
    if (!numeroPedidoDisponible(n)) return setError(`El pedido #${n} ya existe.`);
    setNumero(n);
    setError("");
    setPaso(2);
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (telefono.trim() && !/^[\d\s+()-]{6,}$/.test(telefono.trim())) {
      setError("Revisá el número de teléfono.");
      return;
    }
    if (!numeroPedidoDisponible(numero)) return setError(`El pedido #${numero} ya existe.`);
    const p = crearPedido({
      numero,
      cliente: cliente.trim() || null,
      telefono: telefono.trim() || null,
      fecha: fecha.trim() || fechaHoy(),
      estado,
    });
    limpiar();
    onClose();
    onCreado?.(p);
  };

  if (paso === 1) {
    return (
      <Modal titulo="Nuevo pedido" subtitulo="Paso 1 de 2 · Número de pedido" onClose={onClose}>
        <form onSubmit={confirmarNumero} className="grid gap-3">
          <label className="block">
            <span className={labelCls}>Número de pedido</span>
            <input
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              className={field}
              placeholder={siguienteNumeroPedido()}
              autoFocus
            />
          </label>
          <p className="text-xs text-muted-foreground">Sugerido: #{siguienteNumeroPedido()}</p>
          {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
          <Acciones onClose={onClose} texto="Continuar" />
        </form>
      </Modal>
    );
  }

  return (
    <Modal titulo={`Nuevo pedido #${numero}`} subtitulo="Paso 2 de 2 · Datos del pedido" onClose={onClose}>
      <form onSubmit={enviar} className="grid gap-3">
        <label className="block">
          <span className={labelCls}>Cliente (opcional)</span>
          <input value={cliente} onChange={(e) => setCliente(e.target.value)} className={field} placeholder="Nombre y apellido" />
        </label>
        <label className="block">
          <span className={labelCls}>Teléfono (opcional)</span>
          <input value={telefono} onChange={(e) => setTelefono(e.target.value)} className={field} placeholder="+54 9 351 555-0100" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Fecha</span>
            <input value={fecha} onChange={(e) => setFecha(e.target.value)} className={field} placeholder={fechaHoy()} />
          </label>
          <label className="block">
            <span className={labelCls}>Estado</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoPedido)} className={field}>
              {ESTADOS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <div className="mt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPaso(1)}
            className="text-xs font-medium text-muted-foreground underline hover:text-primary"
          >
            Volver al número
          </button>
          <Acciones onClose={onClose} texto="Crear pedido" />
        </div>
      </form>
    </Modal>
  );
}

export function AsignarClienteDialog({ pedido, onClose }: { pedido: Pedido | null; onClose: () => void }) {
  const [seleccion, setSeleccion] = useState("");
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (pedido) {
      setSeleccion(pedido.cliente ?? "");
      setCliente(pedido.cliente ?? "");
      setTelefono(pedido.telefono ?? "");
      setBusqueda("");
      setError("");
    }
  }, [pedido]);

  if (!pedido) return null;

  const conocidos = clientesConocidos().filter((c) => c.cliente !== pedido.cliente);
  const b = normalizarTexto(busqueda);
  const resultados = b
    ? conocidos.filter((c) => normalizarTexto(c.cliente).includes(b) || normalizarTexto(c.telefono ?? "").includes(b))
    : conocidos;

  const elegir = (valor: string) => {
    setSeleccion(valor);
    const c = conocidos.find((x) => x.cliente === valor);
    if (c) {
      setCliente(c.cliente);
      setTelefono(c.telefono ?? "");
    }
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (telefono.trim() && !/^[\d\s+()-]{6,}$/.test(telefono.trim())) {
      return setError("Revisá el número de teléfono.");
    }
    asignarCliente(pedido.id, cliente.trim() || null, telefono.trim() || null);
    onClose();
  };

  return (
    <Modal titulo={pedido.cliente ? "Cambiar cliente" : "Asignar cliente"} subtitulo={`Pedido ${pedido.numero}`} onClose={onClose}>
      <form onSubmit={enviar} className="grid gap-3">
        <label className="block">
          <span className={labelCls}>Elegir cliente existente</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className={`${field} pl-9`}
              placeholder="Buscar cliente..."
              autoFocus
            />
          </div>
        </label>
        {resultados.length > 0 ? (
          <div className="max-h-44 overflow-y-auto rounded-xl border border-border bg-card">
            {resultados.map((c) => {
              const activo = seleccion === c.cliente;
              return (
                <button
                  key={c.cliente}
                  type="button"
                  onClick={() => elegir(c.cliente)}
                  className={`flex w-full items-center justify-between gap-2 border-b border-border/60 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-muted ${
                    activo ? "bg-primary/10" : ""
                  }`}
                >
                  <span className={activo ? "font-medium text-primary" : "text-foreground"}>{c.cliente}</span>
                  {c.telefono ? <span className="text-xs text-muted-foreground">{c.telefono}</span> : null}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
            No se encontró el cliente. Cargalo manualmente abajo.
          </p>
        )}
        <label className="block">
          <span className={labelCls}>Cliente</span>
          <input value={cliente} onChange={(e) => setCliente(e.target.value)} className={field} placeholder="Nombre y apellido" />
        </label>
        <label className="block">
          <span className={labelCls}>Teléfono</span>
          <input value={telefono} onChange={(e) => setTelefono(e.target.value)} className={field} placeholder="+54 9 351 555-0100" />
        </label>
        {pedido.cliente ? (
          <button
            type="button"
            onClick={() => {
              asignarCliente(pedido.id, null, null);
              onClose();
            }}
            className="justify-self-start text-xs font-medium text-destructive underline"
          >
            Quitar cliente asignado
          </button>
        ) : null}
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <Acciones onClose={onClose} texto="Guardar" />
      </form>
    </Modal>
  );
}

const talleEnTexto = (talle: string) => (/^\d+$/.test(talle) ? `T${talle}` : talle);

export function AgregarProductoDialog({ pedido, onClose }: { pedido: Pedido | null; onClose: () => void }) {
  const [seleccion, setSeleccion] = useState("");
  const [nombreManual, setNombreManual] = useState("");
  const [variante, setVariante] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [precio, setPrecio] = useState("");
  const [precioEditado, setPrecioEditado] = useState(false);
  const [detalles, setDetalles] = useState("");
  const [error, setError] = useState("");

  const medioTarjeta = pedido ? medioTarjetaDelPedido(pedido) : undefined;
  const producto = productos.find((p) => p.codigo === seleccion);
  const esManual = seleccion === OPCION_MANUAL;
  const variantes = producto?.variantes ?? [];
  const talleActual = variantes.find((v) => v.talle === variante);

  const completarPrecio = (v: Variante | undefined) => {
    setPrecio(v ? String(medioTarjeta ? v.precioTarjeta : v.precio) : "");
    setPrecioEditado(false);
  };

  const elegirProducto = (codigo: string) => {
    setSeleccion(codigo);
    setError("");
    const p = codigo === OPCION_MANUAL ? undefined : productos.find((x) => x.codigo === codigo);
    setVariante(p?.variantes[0]?.talle ?? "");
    completarPrecio(p?.variantes[0]);
  };

  const elegirTalle = (talle: string) => {
    setVariante(talle);
    completarPrecio(variantes.find((v) => v.talle === talle));
  };

  if (!pedido) return null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const cant = Number(cantidad);
    const pre = Number(precio);
    if (!seleccion) return setError("Elegí un producto del catálogo.");
    if (esManual && !nombreManual.trim()) return setError("Ingresá el nombre del producto.");
    if (!Number.isFinite(cant) || cant < 1) return setError("La cantidad debe ser al menos 1.");
    if (!Number.isFinite(pre) || pre <= 0) return setError("Ingresá un precio válido.");
    agregarItem(pedido.id, {
      producto: producto ? producto.nombre : nombreManual.trim(),
      variante: producto ? talleEnTexto(talleActual?.talle ?? "Único") : variante.trim() || "Único",
      cantidad: cant,
      precio: pre,
      terminado: false,
      detalles: detalles.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal titulo="Agregar producto" subtitulo={`Pedido ${pedido.numero}`} ancho="max-w-lg" onClose={onClose}>
      <form onSubmit={enviar} className="grid gap-3">
        <div>
          <span className={labelCls}>Producto</span>
          <SelectorProducto value={seleccion} onChange={elegirProducto} />
        </div>
        {esManual ? (
          <label className="block">
            <span className={labelCls}>Nombre del producto</span>
            <input value={nombreManual} onChange={(e) => setNombreManual(e.target.value)} className={field} placeholder="Camisa manga larga" />
          </label>
        ) : null}
        {producto ? (
          <label className="block">
            <span className={labelCls}>Talle</span>
            <select
              value={variante}
              onChange={(e) => elegirTalle(e.target.value)}
              disabled={variantes.length === 1}
              className={`${field} disabled:opacity-60`}
            >
              {variantes.map((v) => (
                <option key={v.talle} value={v.talle}>
                  {talleEnTexto(v.talle)}
                </option>
              ))}
            </select>
          </label>
        ) : esManual ? (
          <label className="block">
            <span className={labelCls}>Variante</span>
            <input value={variante} onChange={(e) => setVariante(e.target.value)} className={field} placeholder="T12 · Celeste" />
          </label>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Cantidad</span>
            <input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className={labelCls}>Precio unitario</span>
            <input
              type="number"
              min={0}
              value={precio}
              onChange={(e) => {
                setPrecio(e.target.value);
                setPrecioEditado(true);
              }}
              className={field}
              placeholder="14900"
            />
          </label>
        </div>
        {producto || esManual ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {esManual ? (
              <span>Carga manual: ingresá el precio.</span>
            ) : precioEditado ? (
              <Pill tone="muted">Precio modificado a mano</Pill>
            ) : medioTarjeta ? (
              <>
                <Pill tone="lavender">Precio de lista</Pill>
                <span>el pedido tiene pago con {medioTarjeta}</span>
                {talleActual ? <span className="text-muted-foreground/70">Precio normal: {money(talleActual.precio)}</span> : null}
              </>
            ) : (
              <>
                <Pill tone="mint">Precio normal</Pill>
                <span>del catálogo</span>
              </>
            )}
            {talleActual ? <span>Stock {talleEnTexto(talleActual.talle)}: {talleActual.stock} u.</span> : null}
          </div>
        ) : null}
        <label className="block">
          <span className={labelCls}>Detalles / personalización (opcional)</span>
          <textarea
            value={detalles}
            onChange={(e) => setDetalles(e.target.value)}
            rows={3}
            className={field}
            placeholder="Bordado con nombre, costuras rojas, tela azul marino..."
          />
        </label>
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <Acciones onClose={onClose} texto="Agregar" />
      </form>
    </Modal>
  );
}

export function RegistrarPagoDialog({
  pedido,
  restante,
  onClose,
}: {
  pedido: Pedido | null;
  restante: number;
  onClose: () => void;
}) {
  const [fecha, setFecha] = useState("");
  const [medio, setMedio] = useState(MEDIOS_PAGO[0]!);
  const [monto, setMonto] = useState("");
  const [error, setError] = useState("");

  if (!pedido) return null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(monto);
    if (!Number.isFinite(m) || m <= 0) return setError("Ingresá un monto válido.");
    registrarPago(pedido.id, { fecha: fecha.trim() || fechaHoy(), medio, monto: m });
    setFecha("");
    setMonto("");
    setError("");
    onClose();
  };

  return (
    <Modal
      titulo="Registrar pago"
      subtitulo={`Pedido ${pedido.numero} · Restante $${restante.toLocaleString("es-AR")}`}
      onClose={onClose}
    >
      <form onSubmit={enviar} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Fecha</span>
            <input value={fecha} onChange={(e) => setFecha(e.target.value)} className={field} placeholder={fechaHoy()} />
          </label>
          <label className="block">
            <span className={labelCls}>Medio de pago</span>
            <select value={medio} onChange={(e) => setMedio(e.target.value)} className={field}>
              {MEDIOS_PAGO.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className={labelCls}>Monto</span>
          <input type="number" min={0} value={monto} onChange={(e) => setMonto(e.target.value)} className={field} placeholder={String(restante || "")} />
        </label>
        {restante > 0 ? (
          <button
            type="button"
            onClick={() => setMonto(String(restante))}
            className="justify-self-start rounded-full bg-secondary/60 px-3 py-1.5 text-xs font-medium text-secondary-foreground"
          >
            Usar saldo restante
          </button>
        ) : null}
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <Acciones onClose={onClose} texto="Registrar" />
      </form>
    </Modal>
  );
}

export function EditarPagoDialog({
  pedido,
  pagoId,
  onClose,
}: {
  pedido: Pedido;
  pagoId: string | null;
  onClose: () => void;
}) {
  const pago = pedido.pagos.find((p) => p.id === pagoId);
  const [fecha, setFecha] = useState(pago?.fecha ?? "");
  const [medio, setMedio] = useState(pago?.medio ?? MEDIOS_PAGO[0]!);
  const [monto, setMonto] = useState(pago ? String(pago.monto) : "");
  const [error, setError] = useState("");

  if (!pago) return null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(monto);
    if (!Number.isFinite(m) || m <= 0) return setError("Ingresá un monto válido.");
    actualizarPago(pedido.id, pago.id, { fecha: fecha.trim() || fechaHoy(), medio, monto: m });
    setError("");
    onClose();
  };

  return (
    <Modal titulo="Modificar pago" subtitulo={`Pedido ${pedido.numero}`} onClose={onClose}>
      <form onSubmit={enviar} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Fecha</span>
            <input value={fecha} onChange={(e) => setFecha(e.target.value)} className={field} placeholder={fechaHoy()} />
          </label>
          <label className="block">
            <span className={labelCls}>Medio de pago</span>
            <select value={medio} onChange={(e) => setMedio(e.target.value)} className={field}>
              {MEDIOS_PAGO.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className={labelCls}>Monto</span>
          <input type="number" min={0} value={monto} onChange={(e) => setMonto(e.target.value)} className={field} autoFocus />
        </label>
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <Acciones onClose={onClose} texto="Guardar" />
      </form>
    </Modal>
  );
}

export function ConfirmarBorradoDialog({
  titulo,
  mensaje,
  textoConfirmar = "Quitar",
  onConfirmar,
  onClose,
}: {
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
  onConfirmar: () => void;
  onClose: () => void;
}) {
  return (
    <Modal titulo={titulo} subtitulo="Esta acción queda registrada en el historial" onClose={onClose}>
      <p className="text-sm text-foreground/90">{mensaje}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirmar}
          className="rounded-full bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-opacity hover:opacity-90"
        >
          {textoConfirmar}
        </button>
      </div>
    </Modal>
  );
}

const SUGERENCIAS = ["Bordado: ", "Color del bordado: ", "Color de costuras: ", "Color de tela: ", "Extra: ", "Modificación: "];

function EditorNotas({
  titulo,
  subtitulo,
  inicial,
  onGuardar,
  onClose,
}: {
  titulo: string;
  subtitulo: string;
  inicial: string;
  onGuardar: (t: string) => void;
  onClose: () => void;
}) {
  const [texto, setTexto] = useState(inicial);
  return (
    <Modal titulo={titulo} subtitulo={subtitulo} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onGuardar(texto);
          onClose();
        }}
        className="grid gap-3"
      >
        <div className="flex flex-wrap gap-1.5">
          {SUGERENCIAS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setTexto((t) => (t && !t.endsWith("\n") ? t + "\n" : t) + s)}
              className="rounded-full bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-secondary-foreground hover:bg-secondary"
            >
              + {s.replace(": ", "")}
            </button>
          ))}
        </div>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={6}
          className={field}
          placeholder="Bordado con nombre 'Sofía', costuras celestes, tela azul..."
          autoFocus
        />
        <Acciones onClose={onClose} texto="Guardar" />
      </form>
    </Modal>
  );
}

export function VerDetallesItemDialog({
  pedido,
  itemId,
  onClose,
  onEditar,
}: {
  pedido: Pedido;
  itemId: string | null;
  onClose: () => void;
  onEditar: () => void;
}) {
  const item = pedido.items.find((i) => i.id === itemId);
  if (!item?.detalles) return null;
  return (
    <Modal titulo="Descripción del producto" subtitulo={`${item.producto} · ${item.variante}`} ancho="max-w-2xl" onClose={onClose}>
      <p className="max-h-[55vh] overflow-y-auto whitespace-pre-line break-words rounded-xl bg-muted/40 px-4 py-3 text-sm text-foreground">
        {item.detalles}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
        >
          Cerrar
        </button>
        <button
          type="button"
          onClick={onEditar}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-opacity hover:opacity-90"
        >
          <Pencil className="size-4" /> Editar
        </button>
      </div>
    </Modal>
  );
}

export function VerDescripcionIndicacionDialog({
  pedido,
  indice,
  onClose,
}: {
  pedido: Pedido;
  indice: number | null;
  onClose: () => void;
}) {
  const indicacion = indice !== null ? pedido.indicaciones?.[indice] : undefined;
  if (!indicacion?.descripcion) return null;
  return (
    <Modal
      titulo="Descripción de la indicación"
      subtitulo={`Indicación ${(indice ?? 0) + 1} · ${indicacion.nombreNene} · sala ${indicacion.colorSala}`}
      ancho="max-w-2xl"
      onClose={onClose}
    >
      <p className="max-h-[55vh] overflow-y-auto whitespace-pre-line break-words rounded-xl bg-muted/40 px-4 py-3 text-sm text-foreground">
        {indicacion.descripcion}
      </p>
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
        >
          Cerrar
        </button>
      </div>
    </Modal>
  );
}

export function DetallesItemDialog({
  pedido,
  itemId,
  onClose,
}: {
  pedido: Pedido;
  itemId: string | null;
  onClose: () => void;
}) {
  const item = pedido.items.find((i) => i.id === itemId);
  if (!item) return null;
  return (
    <EditorNotas
      key={item.id}
      titulo="Detalles del producto"
      subtitulo={`${item.producto} · ${item.variante}`}
      inicial={item.detalles ?? ""}
      onGuardar={(t) => actualizarDetallesItem(pedido.id, item.id, t)}
      onClose={onClose}
    />
  );
}

const indicacionVacia = (): IndicacionPedido => ({
  nombreNene: "",
  colorSala: "",
  nombreBordar: "",
  descripcion: "",
});

/** Categorías del selector de emojis, con los nombres en español como en WhatsApp. */
const CATEGORIAS_EMOJIS = [
  { category: "suggested" as Categories, name: "Recientes" },
  { category: "smileys_people" as Categories, name: "Caritas y personas" },
  { category: "animals_nature" as Categories, name: "Animales y naturaleza" },
  { category: "food_drink" as Categories, name: "Comida y bebida" },
  { category: "travel_places" as Categories, name: "Viajes y lugares" },
  { category: "activities" as Categories, name: "Actividades" },
  { category: "objects" as Categories, name: "Objetos" },
  { category: "symbols" as Categories, name: "Símbolos" },
  { category: "flags" as Categories, name: "Banderas" },
];

export function NotasPedidoDialog({
  pedido,
  indice,
  onClose,
}: {
  pedido: Pedido | null;
  /** Índice de la indicación a editar; `null` crea una indicación nueva. */
  indice: number | null;
  onClose: () => void;
}) {
  const [indicacion, setIndicacion] = useState<IndicacionPedido>(indicacionVacia());
  const [error, setError] = useState("");
  const [emojisAbiertos, setEmojisAbiertos] = useState(false);
  const [emojisArriba, setEmojisArriba] = useState(false);
  const inputBordarRef = useRef<HTMLInputElement>(null);
  const selectorEmojisRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pedido) {
      const actual = indice !== null ? pedido.indicaciones?.[indice] : undefined;
      setIndicacion(actual ? { ...actual, descripcion: actual.descripcion ?? "" } : indicacionVacia());
      setError("");
      setEmojisAbiertos(false);
    }
  }, [pedido, indice]);

  useEffect(() => {
    if (!emojisAbiertos) return;
    const fuera = (e: MouseEvent) => {
      if (!selectorEmojisRef.current?.contains(e.target as Node)) setEmojisAbiertos(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEmojisAbiertos(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [emojisAbiertos]);

  if (!pedido) return null;

  const esEdicion = indice !== null;

  const cambiar = (patch: Partial<IndicacionPedido>) => setIndicacion((x) => ({ ...x, ...patch }));

  const alternarSelectorEmojis = () => {
    if (!emojisAbiertos) {
      const rect = selectorEmojisRef.current?.getBoundingClientRect();
      // Si no entra abajo pero sí arriba, el selector se abre hacia arriba.
      setEmojisArriba(!!rect && window.innerHeight - rect.bottom < 356 && rect.top >= 356);
    }
    setEmojisAbiertos((v) => !v);
  };

  const insertarEmoji = (emoji: string) => {
    const input = inputBordarRef.current;
    const actual = indicacion.nombreBordar;
    const inicio = input?.selectionStart ?? actual.length;
    const fin = input?.selectionEnd ?? inicio;
    cambiar({ nombreBordar: actual.slice(0, inicio) + emoji + actual.slice(fin) });
    setEmojisAbiertos(false);
    requestAnimationFrame(() => {
      input?.focus();
      const posicion = inicio + emoji.length;
      input?.setSelectionRange(posicion, posicion);
    });
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!indicacion.nombreNene.trim()) return setError("Ingresá el nombre del nene.");
    if (!indicacion.colorSala.trim()) return setError("Ingresá el color de sala.");
    if (!indicacion.nombreBordar.trim()) return setError("Ingresá el nombre a bordar.");
    const actuales = pedido.indicaciones ?? [];
    const nuevas = esEdicion
      ? actuales.map((x, idx) => (idx === indice ? indicacion : x))
      : [...actuales, indicacion];
    actualizarIndicaciones(pedido.id, nuevas);
    setError("");
    onClose();
  };

  const req = <span className="text-destructive"> *</span>;

  return (
    <Modal
      titulo={esEdicion ? "Editar indicación" : "Agregar indicación"}
      subtitulo={esEdicion ? `Pedido ${pedido.numero} · Indicación ${indice + 1}` : `Pedido ${pedido.numero}`}
      onClose={onClose}
    >
      <form onSubmit={enviar} className="grid gap-3">
        <label className="block">
          <span className={labelCls}>Nombre del nene{req}</span>
          <input
            value={indicacion.nombreNene}
            onChange={(e) => cambiar({ nombreNene: e.target.value })}
            className={field}
            placeholder="Nombre del nene"
            autoFocus
          />
        </label>
        <label className="block">
          <span className={labelCls}>Color de sala{req}</span>
          <input
            value={indicacion.colorSala}
            onChange={(e) => cambiar({ colorSala: e.target.value })}
            className={field}
            placeholder="Celeste"
          />
        </label>
        <div>
          <span className={labelCls}>Nombre a bordar{req}</span>
          <div className="relative" ref={selectorEmojisRef}>
            <div className="flex items-center gap-2">
              <input
                ref={inputBordarRef}
                value={indicacion.nombreBordar}
                onChange={(e) => cambiar({ nombreBordar: e.target.value })}
                className={field}
                placeholder="Sofía 🌸"
                aria-label="Nombre a bordar"
              />
              <button
                type="button"
                onClick={alternarSelectorEmojis}
                aria-expanded={emojisAbiertos}
                aria-controls="emojis-nombre-bordar"
                aria-label="Agregar emoji al nombre a bordar"
                title="Agregar emoji"
                className={`shrink-0 rounded-xl border p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${
                  emojisAbiertos ? "border-primary bg-primary/10 text-primary" : "border-border"
                }`}
              >
                <Smile className="size-4" />
              </button>
            </div>
            {emojisAbiertos ? (
              <div
                id="emojis-nombre-bordar"
                role="dialog"
                aria-label="Elegir emoji para el nombre a bordar"
                className={`absolute right-0 z-30 max-w-[calc(100vw-3rem)] ${
                  emojisArriba ? "bottom-full mb-2" : "top-full mt-2"
                }`}
              >
                <Suspense
                  fallback={
                    <div className="flex h-[340px] w-[min(320px,calc(100vw-3rem))] items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                      Cargando emojis…
                    </div>
                  }
                >
                  <EmojiPicker
                    onEmojiClick={(emojiData) => insertarEmoji(emojiData.emoji)}
                    width="min(320px, calc(100vw - 3rem))"
                    height={340}
                    emojiStyle="native"
                    colorScheme="light"
                    categories={CATEGORIAS_EMOJIS}
                    previewConfig={{ showPreview: false }}
                    autoFocusSearch={false}
                    labels={{
                      searchPlaceholder: "Buscar emoji",
                      searchLabel: "Buscar emoji",
                      searchClear: "Limpiar búsqueda",
                      searchResultsNone: "Sin resultados para tu búsqueda",
                    }}
                  />
                </Suspense>
              </div>
            ) : null}
          </div>
        </div>
        <label className="block">
          <span className={labelCls}>Descripción (opcional)</span>
          <textarea
            value={indicacion.descripcion ?? ""}
            onChange={(e) => cambiar({ descripcion: e.target.value })}
            rows={3}
            className={field}
            placeholder="Color de costuras, tela, modificaciones..."
          />
        </label>
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        <Acciones onClose={onClose} texto="Guardar" />
      </form>
    </Modal>
  );
}
