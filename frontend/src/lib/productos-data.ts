export type Categoria = "Indumentaria" | "Librería";

export const CATEGORIAS: Categoria[] = ["Indumentaria", "Librería"];

export type Variante = { talle: string; precio: number; precioTarjeta: number; stock: number };

export type Producto = {
  codigo: string;
  nombre: string;
  categoria: Categoria;
  variantes: Variante[];
};

export const TALLES_LETRA = ["S", "M", "L", "XL", "XXL"];
/** Orden de menor a mayor: primero los talles numéricos (2 a 18) y después los de letra (la S va luego del 18). */
export const TALLES_ORDEN = ["2", "4", "6", "8", "10", "12", "14", "16", "18", ...TALLES_LETRA];
export const TALLES = ["Único", ...TALLES_ORDEN];
/** Alias histórico: hoy incluye también los talles con letra, en el mismo orden. */
export const TALLES_NUM = TALLES_ORDEN;

function categoriaTalle(talle: string) {
  const texto = talle.trim().toUpperCase();
  if (/^\d+$/.test(texto)) return { grupo: 0, valor: Number(texto), texto };
  const indiceLetra = TALLES_LETRA.indexOf(texto);
  if (indiceLetra !== -1) return { grupo: 1, valor: indiceLetra, texto };
  if (texto === "ÚNICO") return { grupo: 2, valor: 0, texto };
  return { grupo: 3, valor: 0, texto };
}

/** Compara dos talles de menor a mayor: 2…18, luego S, M, L, XL, XXL. */
export function compararTalles(a: string, b: string): number {
  const ca = categoriaTalle(a);
  const cb = categoriaTalle(b);
  if (ca.grupo !== cb.grupo) return ca.grupo - cb.grupo;
  if (ca.valor !== cb.valor) return ca.valor - cb.valor;
  return ca.texto.localeCompare(cb.texto, "es");
}

/** Devuelve una copia de las variantes ordenadas del talle menor al mayor. */
export function ordenarVariantes(variantes: readonly Variante[]): Variante[] {
  return [...variantes].sort((x, y) => compararTalles(x.talle, y.talle));
}

export const PRODUCTOS_INICIALES: Producto[] = [
  {
    codigo: "CH-001",
    nombre: "Chomba piqué",
    categoria: "Indumentaria",
    variantes: [
      { talle: "8", precio: 14900, precioTarjeta: 18900, stock: 14 },
      { talle: "10", precio: 15900, precioTarjeta: 19900, stock: 11 },
      { talle: "12", precio: 16900, precioTarjeta: 21900, stock: 3 },
      { talle: "14", precio: 18400, precioTarjeta: 22900, stock: 20 },
    ],
  },
  {
    codigo: "PA-014",
    nombre: "Pantalón gabardina",
    categoria: "Indumentaria",
    variantes: [
      { talle: "8", precio: 21500, precioTarjeta: 26900, stock: 6 },
      { talle: "10", precio: 23200, precioTarjeta: 28900, stock: 4 },
      { talle: "12", precio: 24800, precioTarjeta: 30900, stock: 2 },
    ],
  },
  {
    codigo: "BZ-007",
    nombre: "Buzo Santa María",
    categoria: "Indumentaria",
    variantes: [
      { talle: "10", precio: 28900, precioTarjeta: 35900, stock: 1 },
      { talle: "12", precio: 30500, precioTarjeta: 37900, stock: 2 },
      { talle: "14", precio: 32400, precioTarjeta: 39900, stock: 0 },
      { talle: "16", precio: 34900, precioTarjeta: 42900, stock: 1 },
    ],
  },
  {
    codigo: "LB-101",
    nombre: "Cuaderno A4 rayado",
    categoria: "Librería",
    variantes: [{ talle: "Único", precio: 4200, precioTarjeta: 5200, stock: 63 }],
  },
  {
    codigo: "LB-133",
    nombre: "Taza personalizada",
    categoria: "Librería",
    variantes: [{ talle: "Único", precio: 7800, precioTarjeta: 9900, stock: 21 }],
  },
];

/* ---------- Estado en memoria (mock) con suscripción ---------- */

export const productos: Producto[] = PRODUCTOS_INICIALES.map((p) => ({
  ...p,
  variantes: ordenarVariantes(p.variantes.map((v) => ({ ...v }))),
}));

let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  listeners.forEach((l) => l());
};

export function subscribeProductos(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export const getProductosVersion = () => version;
export const getProductosVersionServer = () => 0;

export function getProducto(codigo: string) {
  return productos.find((p) => p.codigo === codigo);
}

export function agregarProducto(nuevo: Producto) {
  productos.push({ ...nuevo, variantes: ordenarVariantes(nuevo.variantes.map((v) => ({ ...v }))) });
  emit();
  return nuevo;
}

export function actualizarProducto(actualizado: Producto) {
  const i = productos.findIndex((p) => p.codigo === actualizado.codigo);
  if (i === -1) return;
  productos[i] = { ...actualizado, variantes: ordenarVariantes(actualizado.variantes.map((v) => ({ ...v }))) };
  emit();
}

export const stockDeProducto = (p: Producto) => p.variantes.reduce((s, v) => s + v.stock, 0);
