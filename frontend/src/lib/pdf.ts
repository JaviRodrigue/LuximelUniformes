import type { Pedido } from "./pedidos-data";
import { money, resumenPedido } from "./pedidos-data";

const BRAND: [number, number, number] = [14, 165, 183];
const ALT: [number, number, number] = [245, 250, 251];

type Doc = any;
export type DocResultado = { doc: Doc; nombre: string };

async function nuevoDoc(orientation: "portrait" | "landscape" = "portrait") {
  const [{ jsPDF }, autoTableMod] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc: Doc = new jsPDF({ orientation });
  return { doc, autoTable: autoTableMod.default as any };
}

function encabezado(doc: Doc, titulo: string, subtitulo: string) {
  doc.setFontSize(16);
  doc.setTextColor(20);
  doc.text(titulo, 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(subtitulo, 14, 23);
  doc.setTextColor(20);
}

const hoy = () => new Date().toISOString().slice(0, 10);

/** Documento genérico de tabla con columnas configurables. */
export async function docTabla(
  titulo: string,
  subtitulo: string,
  head: string[],
  body: string[][],
  nombre: string,
  orientation: "portrait" | "landscape" = "landscape",
): Promise<DocResultado> {
  const { doc, autoTable } = await nuevoDoc(orientation);
  encabezado(doc, `${titulo} · Luximel Uniformes`, subtitulo);
  autoTable(doc, {
    startY: 28,
    head: [head],
    body,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: ALT },
  });
  return { doc, nombre };
}

/** Documento con la tabla de clientes según columnas/orden/filtros aplicados. */
export async function docClientes(head: string[], body: string[][], subtitulo: string): Promise<DocResultado> {
  const { doc, autoTable } = await nuevoDoc("landscape");
  encabezado(doc, "Clientes · Luximel Uniformes", subtitulo);
  autoTable(doc, {
    startY: 28,
    head: [head],
    body,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: ALT },
  });
  return { doc, nombre: `clientes-luximel-${hoy()}.pdf` };
}

/** Documento de un pedido: datos del cliente, productos y pagos. */
export async function docPedido(pedido: Pedido): Promise<DocResultado> {
  const { doc, autoTable } = await nuevoDoc("portrait");
  const r = resumenPedido(pedido);

  encabezado(
    doc,
    `Pedido ${pedido.numero} · Luximel Uniformes`,
    `${pedido.cliente ?? "Sin cliente asignado"}${pedido.telefono ? ` · ${pedido.telefono}` : ""} · ${pedido.fecha} · ${pedido.estado}`,
  );

  autoTable(doc, {
    startY: 30,
    head: [["Producto", "Variante", "Cant.", "Precio", "Subtotal", "Estado"]],
    body: pedido.items.map((i) => [
      i.producto,
      i.variante,
      String(i.cantidad),
      money(i.precio),
      money(i.precio * i.cantidad),
      i.terminado ? "Terminado" : "En proceso",
    ]),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: ALT },
  });

  let y = (doc as any).lastAutoTable.finalY + 8;
  doc.setFontSize(10);
  doc.text(`Total de productos: ${r.unidades} unidades · Preparación: ${r.progreso}%`, 14, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [["Fecha", "Medio de pago", "Monto"]],
    body: pedido.pagos.length
      ? pedido.pagos.map((p) => [p.fecha, p.medio, money(p.monto)])
      : [["—", "Sin pagos registrados", money(0)]],
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: ALT },
  });

  y = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.text(`Total del pedido: ${money(r.total)}`, 14, y);
  doc.text(`Abonado: ${money(r.abonado)}`, 14, y + 6);
  doc.text(`Restante: ${money(r.restante)}`, 14, y + 12);

  return { doc, nombre: `pedido-${pedido.numero.replace("#", "")}-luximel.pdf` };
}

/** Documento con todos los pedidos de un cliente. */
export async function docPedidosCliente(cliente: string, lista: Pedido[]): Promise<DocResultado> {
  const { doc, autoTable } = await nuevoDoc("landscape");
  const totales = lista.reduce(
    (acc, p) => {
      const r = resumenPedido(p);
      acc.total += r.total;
      acc.abonado += r.abonado;
      acc.restante += r.restante;
      return acc;
    },
    { total: 0, abonado: 0, restante: 0 },
  );

  encabezado(
    doc,
    `Pedidos de ${cliente} · Luximel Uniformes`,
    `${lista.length} pedido(s) · Emitido ${new Date().toLocaleDateString("es-AR")}`,
  );

  autoTable(doc, {
    startY: 28,
    head: [["Pedido", "Fecha", "Estado", "Unidades", "Total", "Abonado", "Restante", "Preparación"]],
    body: lista.map((p) => {
      const r = resumenPedido(p);
      return [
        p.numero,
        p.fecha,
        p.estado,
        String(r.unidades),
        money(r.total),
        money(r.abonado),
        money(r.restante),
        `${r.progreso}%`,
      ];
    }),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: ALT },
  });

  const y = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.text(
    `Total: ${money(totales.total)}  ·  Abonado: ${money(totales.abonado)}  ·  Restante: ${money(totales.restante)}`,
    14,
    y,
  );

  return {
    doc,
    nombre: `pedidos-${cliente.toLowerCase().replace(/\s+/g, "-")}-${hoy()}.pdf`,
  };
}
