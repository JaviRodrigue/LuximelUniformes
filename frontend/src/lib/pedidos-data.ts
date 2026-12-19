export type EstadoPedido = "Pendiente" | "En preparación" | "Listo" | "Entregado";

export type ItemPedido = {
  id: string;
  producto: string;
  variante: string;
  cantidad: number;
  precio: number;
  terminado: boolean;
  detalles?: string | undefined;
};

/** Una indicación independiente: un nene con su color de sala, su nombre a bordar y su descripción. */
export type IndicacionPedido = {
  nombreNene: string;
  colorSala: string;
  nombreBordar: string;
  descripcion?: string;
};

export type PagoPedido = {
  id: string;
  fecha: string;
  medio: string;
  monto: number;
};

export type Pedido = {
  id: string;
  numero: string;
  cliente: string | null;
  telefono: string | null;
  fecha: string;
  estado: EstadoPedido;
  items: ItemPedido[];
  pagos: PagoPedido[];
  indicaciones?: IndicacionPedido[] | undefined;
};

export const pedidos: Pedido[] = [
  {
    id: "1042",
    numero: "#1042",
    cliente: "Marina López",
    telefono: "+54 9 351 555-0142",
    fecha: "08/08/2026",
    estado: "Pendiente",
    items: [
      { id: "i1", producto: "Chomba piqué", variante: "T12 · Celeste", cantidad: 2, precio: 14900, terminado: true },
      { id: "i2", producto: "Pantalón deportivo", variante: "T12 · Azul", cantidad: 1, precio: 19800, terminado: false },
      { id: "i3", producto: "Cuaderno A4 rayado", variante: "Único", cantidad: 1, precio: 4200, terminado: false },
    ],
    pagos: [{ id: "p1", fecha: "05/08/2026", medio: "Mercado Pago", monto: 10000 }],
  },
  {
    id: "1044",
    numero: "#1044",
    cliente: "Sofía Díaz",
    telefono: "+54 9 351 555-0188",
    fecha: "09/08/2026",
    estado: "Pendiente",
    items: [
      { id: "i1", producto: "Remera educación física", variante: "T10 · Blanca", cantidad: 2, precio: 9600, terminado: true },
    ],
    pagos: [],
  },
  {
    id: "1045",
    numero: "#1045",
    cliente: null,
    telefono: null,
    fecha: "09/08/2026",
    estado: "Pendiente",
    items: [{ id: "i1", producto: "Buzo escolar", variante: "T14 · Gris", cantidad: 1, precio: 27600, terminado: false }],
    pagos: [{ id: "p1", fecha: "09/08/2026", medio: "Efectivo", monto: 5000 }],
  },
  {
    id: "1041",
    numero: "#1041",
    cliente: "Julián Pérez",
    telefono: "+54 9 351 555-0110",
    fecha: "07/08/2026",
    estado: "En preparación",
    items: [
      { id: "i1", producto: "Camisa manga larga", variante: "T8 · Blanca", cantidad: 1, precio: 12900, terminado: true },
      { id: "i2", producto: "Corbata colegial", variante: "Único", cantidad: 1, precio: 6000, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "07/08/2026", medio: "Transferencia bancaria", monto: 18900 }],
  },
  {
    id: "1038",
    numero: "#1038",
    cliente: "Lucía Molina",
    telefono: "+54 9 351 555-0177",
    fecha: "04/08/2026",
    estado: "En preparación",
    items: [
      { id: "i1", producto: "Kit uniforme completo", variante: "T10 · Institucional", cantidad: 2, precio: 21050, terminado: true },
    ],
    pagos: [
      { id: "p1", fecha: "04/08/2026", medio: "Mercado Pago", monto: 20000 },
      { id: "p2", fecha: "05/08/2026", medio: "Débito", monto: 10000 },
    ],
  },
  {
    id: "1040",
    numero: "#1040",
    cliente: "Carla Gómez",
    telefono: "+54 9 351 555-0163",
    fecha: "06/08/2026",
    estado: "Listo",
    items: [
      { id: "i1", producto: "Kit uniforme completo", variante: "T12 · Institucional", cantidad: 2, precio: 27100, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "06/08/2026", medio: "Efectivo", monto: 54200 }],
  },
  {
    id: "1036",
    numero: "#1036",
    cliente: "Nadia Ríos",
    telefono: "+54 9 351 555-0121",
    fecha: "02/08/2026",
    estado: "Listo",
    items: [{ id: "i1", producto: "Cartuchera escolar", variante: "Rosa", cantidad: 1, precio: 8300, terminado: true }],
    pagos: [],
  },
  {
    id: "1039",
    numero: "#1039",
    cliente: "Ana Ruiz",
    telefono: "+54 9 351 555-0134",
    fecha: "05/08/2026",
    estado: "Entregado",
    items: [
      { id: "i1", producto: "Cuaderno A4 rayado", variante: "Único", cantidad: 1, precio: 4200, terminado: true },
      { id: "i2", producto: "Set de lápices", variante: "12 colores", cantidad: 1, precio: 5500, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "05/08/2026", medio: "Mercado Pago", monto: 9700 }],
  },
  {
    id: "1030",
    numero: "#1030",
    cliente: "Paula Sosa",
    telefono: "+54 9 351 555-0190",
    fecha: "12/03/2026",
    estado: "Entregado",
    items: [{ id: "i1", producto: "Chomba piqué", variante: "T10 · Blanco", cantidad: 2, precio: 14900, terminado: true }],
    pagos: [{ id: "p1", fecha: "12/03/2026", medio: "Mercado Pago", monto: 29800 }],
  },
  {
    id: "1031",
    numero: "#1031",
    cliente: "Ramiro Vera",
    telefono: "+54 9 351 555-0191",
    fecha: "05/04/2026",
    estado: "Entregado",
    items: [
      { id: "i1", producto: "Pantalón gabardina", variante: "T10 · Azul", cantidad: 1, precio: 21500, terminado: true },
      { id: "i2", producto: "Cuaderno A4 rayado", variante: "Único", cantidad: 2, precio: 4200, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "05/04/2026", medio: "Transferencia bancaria", monto: 29900 }],
  },
  {
    id: "1032",
    numero: "#1032",
    cliente: "Cecilia Núñez",
    telefono: "+54 9 351 555-0192",
    fecha: "18/05/2026",
    estado: "Entregado",
    items: [{ id: "i1", producto: "Buzo Santa María", variante: "T12 · Gris", cantidad: 1, precio: 30500, terminado: true }],
    pagos: [{ id: "p1", fecha: "18/05/2026", medio: "Efectivo", monto: 30500 }],
  },
  {
    id: "1033",
    numero: "#1033",
    cliente: "Tomás Bravo",
    telefono: "+54 9 351 555-0193",
    fecha: "22/06/2026",
    estado: "Entregado",
    items: [
      { id: "i1", producto: "Kit uniforme completo", variante: "T10 · Institucional", cantidad: 1, precio: 21050, terminado: true },
      { id: "i2", producto: "Cartuchera escolar", variante: "Rosa", cantidad: 1, precio: 8300, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "22/06/2026", medio: "Mercado Pago", monto: 29350 }],
  },
  {
    id: "1034",
    numero: "#1034",
    cliente: "Lucía Molina",
    telefono: "+54 9 351 555-0177",
    fecha: "03/07/2026",
    estado: "Entregado",
    items: [{ id: "i1", producto: "Chomba piqué", variante: "T14 · Celeste", cantidad: 3, precio: 18400, terminado: true }],
    pagos: [{ id: "p1", fecha: "03/07/2026", medio: "Transferencia bancaria", monto: 55200 }],
  },
  {
    id: "1035",
    numero: "#1035",
    cliente: "Federico Luna",
    telefono: "+54 9 351 555-0194",
    fecha: "20/07/2026",
    estado: "Entregado",
    items: [
      { id: "i1", producto: "Remera educación física", variante: "T10 · Blanca", cantidad: 3, precio: 9600, terminado: true },
      { id: "i2", producto: "Set de lápices", variante: "12 colores", cantidad: 2, precio: 5500, terminado: true },
    ],
    pagos: [{ id: "p1", fecha: "20/07/2026", medio: "Efectivo", monto: 39800 }],
  },
];

export const money = (n: number) => "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 0 });

export function resumenPedido(p: Pedido) {
  const total = p.items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const abonado = p.pagos.reduce((s, i) => s + i.monto, 0);
  const unidades = p.items.reduce((s, i) => s + i.cantidad, 0);
  const unidadesListas = p.items.reduce((s, i) => s + (i.terminado ? i.cantidad : 0), 0);
  return {
    total,
    abonado,
    restante: Math.max(total - abonado, 0),
    unidades,
    unidadesListas,
    progreso: unidades ? Math.round((unidadesListas / unidades) * 100) : 0,
  };
}

export const toneEstado: Record<EstadoPedido, "accent" | "primary" | "lavender" | "mint"> = {
  Pendiente: "accent",
  "En preparación": "primary",
  Listo: "lavender",
  Entregado: "mint",
};

export function getPedido(id: string) {
  return pedidos.find((p) => p.id === id || p.numero === `#${id}`);
}

const MESES_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export type VentaMes = {
  mes: string;
  etiqueta: string;
  pedidos: number;
  total: number;
  abonado: number;
  restante: number;
};

export function ventasMensuales(): VentaMes[] {
  const map = new Map<string, VentaMes>();
  for (const p of pedidos) {
    const [, mm, yyyy] = p.fecha.split("/");
    const key = `${yyyy}-${mm}`;
    const etiqueta = `${MESES_ES[Number(mm) - 1]!} ${yyyy}`;
    const r = resumenPedido(p);
    const actual = map.get(key) ?? { mes: key, etiqueta, pedidos: 0, total: 0, abonado: 0, restante: 0 };
    actual.pedidos += 1;
    actual.total += r.total;
    actual.abonado += r.abonado;
    actual.restante += r.restante;
    map.set(key, actual);
  }
  return [...map.values()].sort((a, b) => a.mes.localeCompare(b.mes));
}

/* ---------- Estado en memoria (mock) con suscripción ---------- */

let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  listeners.forEach((l) => l());
};

export function subscribePedidos(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export const getPedidosVersion = () => version;
export const getPedidosVersionServer = () => 0;

export const MEDIOS_PAGO = ["Efectivo", "Mercado Pago", "Transferencia bancaria", "Débito", "Crédito"];
export const MEDIOS_CON_TARJETA: string[] = ["Débito", "Crédito"];

export const medioTarjetaDelPedido = (p: Pedido) =>
  p.pagos.find((pago) => MEDIOS_CON_TARJETA.includes(pago.medio))?.medio;

const dosDigitos = (n: number) => String(n).padStart(2, "0");
const fechaCorta = (d: Date) => `${dosDigitos(d.getDate())}/${dosDigitos(d.getMonth() + 1)}/${d.getFullYear()}`;

export const fechaHoy = () => fechaCorta(new Date());

export const ahoraTexto = () => {
  const d = new Date();
  return `${fechaCorta(d)} ${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;
};

export function siguienteNumeroPedido() {
  const max = pedidos.reduce((m, p) => Math.max(m, Number(p.id) || 0), 1000);
  return String(max + 1);
}

export const ESTADOS_PEDIDO: EstadoPedido[] = ["Pendiente", "En preparación", "Listo", "Entregado"];

export const numeroPedidoDisponible = (numero: string) =>
  !pedidos.some((p) => p.id === numero || p.numero === `#${numero}`);

export function crearPedido(datos: {
  numero?: string;
  cliente: string | null;
  telefono: string | null;
  fecha: string;
  estado: EstadoPedido;
}): Pedido {
  const id = datos.numero?.trim() || siguienteNumeroPedido();
  const pedido: Pedido = {
    id,
    numero: `#${id}`,
    cliente: datos.cliente,
    telefono: datos.telefono,
    fecha: datos.fecha,
    estado: datos.estado,
    items: [],
    pagos: [],
  };
  pedidos.unshift(pedido);
  registrarEvento(pedido, "pedido-creado", "Pedido creado", {
    detalle: pedido.cliente ?? "Sin cliente asignado",
    cambios: [{ campo: "Estado", antes: "—", despues: pedido.estado }],
  });
  emit();
  return pedido;
}

export function agregarItem(pedidoId: string, item: Omit<ItemPedido, "id">) {
  const p = getPedido(pedidoId);
  if (!p) return;
  p.items.push({ ...item, id: `i${Date.now()}` });
  registrarEvento(p, "producto-agregado", "Producto agregado al pedido", {
    detalle: `${item.cantidad} × ${item.producto} · ${item.variante} · ${money(item.precio)} c/u · ${money(item.precio * item.cantidad)} subtotal`,
  });
  emit();
}

export function registrarPago(pedidoId: string, pago: Omit<PagoPedido, "id">) {
  const p = getPedido(pedidoId);
  if (!p) return;
  p.pagos.push({ ...pago, id: `p${Date.now()}` });
  registrarEvento(p, "pago", "Pago registrado", {
    detalle: `${pago.medio} · ${money(pago.monto)} · Saldo restante: ${money(resumenPedido(p).restante)}`,
  });
  emit();
}

export function actualizarPago(pedidoId: string, pagoId: string, datos: Omit<PagoPedido, "id">) {
  const p = getPedido(pedidoId);
  const pago = p?.pagos.find((x) => x.id === pagoId);
  if (!p || !pago) return;
  const antes = { ...pago };
  Object.assign(pago, datos);
  const cambios: CambioEvento[] = [
    ...(antes.medio !== pago.medio ? [{ campo: "Medio de pago", antes: antes.medio, despues: pago.medio }] : []),
    ...(antes.monto !== pago.monto ? [{ campo: "Monto", antes: money(antes.monto), despues: money(pago.monto) }] : []),
    ...(antes.fecha !== pago.fecha ? [{ campo: "Fecha", antes: antes.fecha, despues: pago.fecha }] : []),
  ];
  if (cambios.length) {
    registrarEvento(p, "pago-modificado", "Pago modificado", {
      cambios,
      detalle: `Saldo restante: ${money(resumenPedido(p).restante)}`,
    });
  }
  emit();
}

export function eliminarPago(pedidoId: string, pagoId: string) {
  const p = getPedido(pedidoId);
  const pago = p?.pagos.find((x) => x.id === pagoId);
  if (!p || !pago) return;
  p.pagos = p.pagos.filter((x) => x.id !== pagoId);
  registrarEvento(p, "pago-eliminado", "Pago eliminado", {
    detalle: `${pago.medio} · ${money(pago.monto)} · Nuevo saldo restante: ${money(resumenPedido(p).restante)}`,
  });
  emit();
}

export function marcarItemTerminado(pedidoId: string, itemId: string, terminado: boolean) {
  const p = getPedido(pedidoId);
  const item = p?.items.find((i) => i.id === itemId);
  if (!p || !item) return;
  item.terminado = terminado;
  registrarEvento(p, "preparacion", terminado ? "Producto marcado como terminado" : "Producto marcado como en proceso", {
    detalle: `${item.producto} · ${item.variante}`,
  });
  emit();
}

export function cambiarEstadoPedido(pedidoId: string, estado: EstadoPedido) {
  const p = getPedido(pedidoId);
  if (!p) return;
  const antes = p.estado;
  p.estado = estado;
  registrarEvento(p, "estado", "Estado del pedido actualizado", {
    cambios: [{ campo: "Estado", antes, despues: estado }],
  });
  emit();
}

export function asignarCliente(pedidoId: string, cliente: string | null, telefono: string | null) {
  const p = getPedido(pedidoId);
  if (!p) return;
  const antes = p.cliente;
  p.cliente = cliente;
  p.telefono = telefono;
  registrarEvento(p, "cliente", cliente ? "Cliente asignado" : "Cliente desasignado", {
    cambios: [{ campo: "Cliente", antes: antes ?? "—", despues: cliente ?? "—" }],
    ...(telefono ? { detalle: telefono } : {}),
  });
  emit();
}

/** Clientes conocidos a partir de los pedidos cargados. */
export function clientesConocidos() {
  const map = new Map<string, { cliente: string; telefono: string | null }>();
  for (const p of pedidos) {
    if (!p.cliente) continue;
    if (!map.has(p.cliente)) map.set(p.cliente, { cliente: p.cliente, telefono: p.telefono });
  }
  return [...map.values()].sort((a, b) => a.cliente.localeCompare(b.cliente, "es"));
}

export function actualizarDetallesItem(pedidoId: string, itemId: string, detalles: string) {
  const p = getPedido(pedidoId);
  const item = p?.items.find((i) => i.id === itemId);
  if (!p || !item) return;
  const antes = item.detalles;
  item.detalles = detalles.trim() || undefined;
  if (antes !== item.detalles) {
    registrarEvento(p, "detalles", "Descripción del producto actualizada", {
      detalle: `${item.producto} · ${item.variante}`,
      cambios: [
        { campo: "Descripción", antes: antes ? recortar(antes) : "—", despues: item.detalles ? recortar(item.detalles) : "—" },
      ],
    });
  }
  emit();
}

export function actualizarIndicaciones(pedidoId: string, indicaciones: IndicacionPedido[]) {
  const p = getPedido(pedidoId);
  if (!p) return;
  const antes = p.indicaciones;
  const normalizadas: IndicacionPedido[] = indicaciones
    .map((i) => {
      const descripcion = i.descripcion?.trim();
      return {
        nombreNene: i.nombreNene.trim(),
        colorSala: i.colorSala.trim(),
        nombreBordar: i.nombreBordar.trim(),
        ...(descripcion ? { descripcion } : {}),
      };
    })
    .filter((i) => i.nombreNene && i.colorSala && i.nombreBordar);
  p.indicaciones = normalizadas.length ? normalizadas : undefined;
  if (JSON.stringify(antes) !== JSON.stringify(p.indicaciones)) {
    const resumen = (lista: IndicacionPedido[]) =>
      lista.map((i) => `${i.nombreNene} · sala ${i.colorSala} · bordar "${i.nombreBordar}"`).join(" | ");
    registrarEvento(
      p,
      "indicaciones",
      p.indicaciones ? "Indicaciones guardadas" : "Indicaciones eliminadas",
      p.indicaciones
        ? { detalle: resumen(p.indicaciones) }
        : { detalle: `Antes: ${antes?.length ? resumen(antes) : "—"}` },
    );
  }
  emit();
}

export function eliminarItem(pedidoId: string, itemId: string) {
  const p = getPedido(pedidoId);
  const item = p?.items.find((i) => i.id === itemId);
  if (!p || !item) return;
  p.items = p.items.filter((i) => i.id !== itemId);
  registrarEvento(p, "producto-quitado", "Producto quitado del pedido", {
    detalle: `${item.cantidad} × ${item.producto} · ${item.variante} · ${money(item.precio * item.cantidad)} subtotal · Nuevo total: ${money(resumenPedido(p).total)}`,
  });
  emit();
}

/* ---------- Bitácora de auditoría ---------- */

export type TipoEventoPedido =
  | "pedido-creado"
  | "estado"
  | "cliente"
  | "producto-agregado"
  | "producto-quitado"
  | "preparacion"
  | "detalles"
  | "indicaciones"
  | "pago"
  | "pago-modificado"
  | "pago-eliminado";

export type CambioEvento = { campo: string; antes: string; despues: string };

export type EventoPedido = {
  id: string;
  pedidoId: string;
  pedidoNumero: string;
  fecha: string;
  tipo: TipoEventoPedido;
  titulo: string;
  detalle?: string;
  cambios?: CambioEvento[];
};

const MAX_EVENTOS = 200;
let secuenciaEvento = 0;

/** Eventos más reciente primero. Se llena desde las mutaciones de esta misma tabla. */
export const historialPedidos: EventoPedido[] = [];

const recortar = (texto: string, largo = 70) => (texto.length > largo ? `${texto.slice(0, largo)}…` : texto);

function registrarEvento(
  pedido: Pedido,
  tipo: TipoEventoPedido,
  titulo: string,
  extra?: { detalle?: string; cambios?: CambioEvento[] },
) {
  historialPedidos.unshift({
    id: `e${++secuenciaEvento}`,
    pedidoId: pedido.id,
    pedidoNumero: pedido.numero,
    fecha: ahoraTexto(),
    tipo,
    titulo,
    ...(extra?.detalle ? { detalle: extra.detalle } : {}),
    ...(extra?.cambios?.length ? { cambios: extra.cambios } : {}),
  });
  if (historialPedidos.length > MAX_EVENTOS) historialPedidos.length = MAX_EVENTOS;
}

export const eventosDelPedido = (pedidoId: string) => historialPedidos.filter((e) => e.pedidoId === pedidoId);
