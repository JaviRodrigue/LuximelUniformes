import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Save, Send, Star, Trash2, X } from "lucide-react";
import { useScrollLock } from "@/hooks/useScrollLock";
import type { Pedido } from "@/lib/pedidos-data";
import {
  borrarPlantillaCliente,
  guardarPlantillaCliente,
  leerPlantillaCliente,
  leerPlantillas,
  linkWhatsApp,
  renderPlantilla,
  telefonoWA,
  type PlantillaWA,
} from "@/lib/whatsapp";

const CLIENTE_ID = "__cliente__";

/** Modal para elegir una plantilla guardada y enviarla por WhatsApp. */
export function WhatsAppDialog({ pedido, onClose }: { pedido: Pedido | null; onClose: () => void }) {
  const [plantillas, setPlantillas] = useState<PlantillaWA[]>([]);
  const [plantillaCliente, setPlantillaCliente] = useState<string | null>(null);
  const [sel, setSel] = useState<string>("");
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!pedido) return;
    const lista = leerPlantillas();
    const propia = leerPlantillaCliente(pedido.cliente);
    setPlantillas(lista);
    setPlantillaCliente(propia);
    setAviso("");
    if (propia) {
      setSel(CLIENTE_ID);
      setTexto(renderPlantilla(propia, pedido));
    } else {
      const primera = lista[0];
      setSel(primera?.id ?? "");
      setTexto(primera ? renderPlantilla(primera.texto, pedido) : "");
    }
  }, [pedido]);

  const link = useMemo(() => (pedido ? linkWhatsApp(pedido.telefono, texto) : null), [pedido, texto]);

  useScrollLock(pedido !== null);

  if (!pedido) return null;

  const elegir = (id: string) => {
    setSel(id);
    if (id === CLIENTE_ID && plantillaCliente) {
      setTexto(renderPlantilla(plantillaCliente, pedido));
      return;
    }
    const p = plantillas.find((x) => x.id === id);
    if (p) setTexto(renderPlantilla(p.texto, pedido));
  };

  const guardarParaCliente = () => {
    if (!pedido.cliente) return;
    guardarPlantillaCliente(pedido.cliente, texto);
    setPlantillaCliente(texto);
    setSel(CLIENTE_ID);
    setAviso(`Guardado como plantilla de ${pedido.cliente}`);
  };

  const borrarParaCliente = () => {
    if (!pedido.cliente) return;
    borrarPlantillaCliente(pedido.cliente);
    setPlantillaCliente(null);
    setAviso("Se eliminó la plantilla personalizada");
    const primera = plantillas[0];
    setSel(primera?.id ?? "");
    setTexto(primera ? renderPlantilla(primera.texto, pedido) : "");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="card-soft flex max-h-[88vh] w-full max-w-lg flex-col bg-card p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
              <MessageCircle className="size-5 text-primary" /> Enviar por WhatsApp
            </h2>
            <p className="text-xs text-muted-foreground">
              {pedido.numero} · {pedido.cliente ?? "Sin cliente"} · {pedido.telefono ?? "Sin teléfono"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Cerrar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        {!telefonoWA(pedido.telefono) ? (
          <p className="rounded-xl bg-accent/25 px-4 py-3 text-sm text-foreground">
            Este pedido no tiene un cliente con número de teléfono válido.
          </p>
        ) : (
          <>
            <p className="mb-2 text-sm font-medium text-foreground">Mensaje guardado</p>
            <div className="flex flex-wrap gap-2">
              {plantillaCliente && pedido.cliente ? (
                <button
                  onClick={() => elegir(CLIENTE_ID)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    sel === CLIENTE_ID
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Star className="size-3.5 text-primary" /> Plantilla de {pedido.cliente}
                </button>
              ) : null}
              {plantillas.map((p) => (
                <button
                  key={p.id}
                  onClick={() => elegir(p.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    p.id === sel
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {p.nombre}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-4 text-sm font-medium text-foreground">Vista previa del mensaje</p>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={9}
              className="w-full flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:bg-card"
            />

            {pedido.cliente ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={guardarParaCliente}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                >
                  <Save className="size-3.5" /> Guardar como plantilla de {pedido.cliente}
                </button>
                {plantillaCliente ? (
                  <button
                    onClick={borrarParaCliente}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <Trash2 className="size-3.5" /> Quitar personalizada
                  </button>
                ) : null}
                {aviso ? <span className="text-xs text-primary">{aviso}</span> : null}
              </div>
            ) : null}
          </>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground">
            Cancelar
          </button>
          <a
            href={link ?? undefined}
            target="_blank"
            rel="noreferrer"
            onClick={() => link && onClose()}
            aria-disabled={!link}
            className={`inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground ${
              link ? "hover:opacity-90" : "pointer-events-none opacity-40"
            }`}
          >
            <Send className="size-4" /> Enviar mensaje
          </a>
        </div>
      </div>
    </div>
  );
}
