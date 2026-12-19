import { money, resumenPedido, type Pedido } from "./pedidos-data";

export type PlantillaWA = {
  id: string;
  nombre: string;
  texto: string;
};

export const VARIABLES: { clave: string; descripcion: string }[] = [
  { clave: "{cliente}", descripcion: "Nombre del cliente" },
  { clave: "{numero}", descripcion: "Número de pedido" },
  { clave: "{fecha}", descripcion: "Fecha del pedido" },
  { clave: "{estado}", descripcion: "Estado del pedido" },
  { clave: "{total}", descripcion: "Total del pedido" },
  { clave: "{abonado}", descripcion: "Total abonado" },
  { clave: "{restante}", descripcion: "Saldo restante" },
  { clave: "{unidades}", descripcion: "Cantidad de unidades" },
  { clave: "{progreso}", descripcion: "% de productos terminados" },
  { clave: "{productos}", descripcion: "Listado de productos" },
];

export const PLANTILLAS_DEFAULT: PlantillaWA[] = [
  {
    id: "resumen",
    nombre: "Resumen del pedido",
    texto:
      "Hola {cliente}! 👋 Te paso el detalle de tu pedido {numero} ({fecha}).\n\n{productos}\n\nTotal: {total}\nAbonado: {abonado}\nRestante: {restante}\nEstado: {estado} · {progreso}% listo.\n\n¡Gracias por elegir Luximel Uniformes!",
  },
  {
    id: "listo",
    nombre: "Pedido listo para retirar",
    texto:
      "Hola {cliente}! Tu pedido {numero} ya está listo para retirar 🎉\nTotal: {total} · Restante a abonar: {restante}.\nTe esperamos en Luximel Uniformes.",
  },
  {
    id: "saldo",
    nombre: "Recordatorio de saldo",
    texto:
      "Hola {cliente}, te recordamos que el pedido {numero} tiene un saldo pendiente de {restante} (total {total}, abonado {abonado}).\n¡Gracias!",
  },
];

const STORAGE_KEY = "luximel:plantillas-whatsapp";

export function leerPlantillas(): PlantillaWA[] {
  if (typeof window === "undefined") return PLANTILLAS_DEFAULT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return PLANTILLAS_DEFAULT;
    const data = JSON.parse(raw) as PlantillaWA[];
    return Array.isArray(data) && data.length ? data : PLANTILLAS_DEFAULT;
  } catch {
    return PLANTILLAS_DEFAULT;
  }
}

export function guardarPlantillas(lista: PlantillaWA[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
}

/** Reemplaza las variables de la plantilla con los datos del pedido. */
export function renderPlantilla(texto: string, pedido: Pedido): string {
  const r = resumenPedido(pedido);
  const productos = pedido.items
    .map((i) => `• ${i.cantidad}x ${i.producto} (${i.variante}) — ${money(i.precio * i.cantidad)}`)
    .join("\n");

  const mapa: Record<string, string> = {
    "{cliente}": pedido.cliente ?? "cliente",
    "{numero}": pedido.numero,
    "{fecha}": pedido.fecha,
    "{estado}": pedido.estado,
    "{total}": money(r.total),
    "{abonado}": money(r.abonado),
    "{restante}": money(r.restante),
    "{unidades}": String(r.unidades),
    "{progreso}": String(r.progreso),
    "{productos}": productos || "Sin productos cargados",
  };

  return texto.replace(/\{[a-zA-Z]+\}/g, (m) => mapa[m] ?? m);
}

/** Deja solo dígitos y agrega el código de país argentino si falta. */
export function telefonoWA(telefono: string | null): string | null {
  if (!telefono) return null;
  let d = telefono.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("54")) d = `54${d.startsWith("9") ? "" : "9"}${d}`;
  return d.length >= 10 ? d : null;
}

export function linkWhatsApp(telefono: string | null, mensaje: string): string | null {
  const num = telefonoWA(telefono);
  if (!num) return null;
  return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
}

export function puedeEnviarWA(pedido: Pedido): boolean {
  return Boolean(pedido.cliente && telefonoWA(pedido.telefono));
}

const STORAGE_CLIENTES = "luximel:plantillas-whatsapp-clientes";

/** Plantillas personalizadas por cliente: { "Marina López": "texto..." } */
export function leerPlantillasClientes(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_CLIENTES);
    const data = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

export function leerPlantillaCliente(cliente: string | null): string | null {
  if (!cliente) return null;
  return leerPlantillasClientes()[cliente] ?? null;
}

export function guardarPlantillaCliente(cliente: string, texto: string) {
  if (typeof window === "undefined") return;
  const data = leerPlantillasClientes();
  data[cliente] = texto;
  window.localStorage.setItem(STORAGE_CLIENTES, JSON.stringify(data));
}

export function borrarPlantillaCliente(cliente: string) {
  if (typeof window === "undefined") return;
  const data = leerPlantillasClientes();
  delete data[cliente];
  window.localStorage.setItem(STORAGE_CLIENTES, JSON.stringify(data));
}
