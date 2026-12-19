import { useEffect, useState, type ReactNode } from "react";
import { MessageCircle, Plus, Save, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Pill, PrimaryButton, Section } from "@/components/ui-kit";
import {
  STOCK_CRITICO_DEFAULT,
  STOCK_CRITICO_MAX,
  STOCK_CRITICO_MIN,
  guardarStockCritico,
  leerStockCritico,
} from "@/lib/config";
import { PLANTILLAS_DEFAULT, VARIABLES, guardarPlantillas, leerPlantillas, type PlantillaWA } from "@/lib/whatsapp";

/** Umbral de stock crítico editable por el administrador. */
function UmbralStockCritico({ umbral, onChange }: { umbral: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-3">
      <div>
        <p className="text-sm font-medium text-foreground">Alertas de stock mínimo</p>
        <p className="text-xs text-muted-foreground">
          Umbral: {umbral} {umbral === 1 ? "unidad" : "unidades"} · las variantes con menos se marcan como críticas
        </p>
      </div>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="umbral-stock">
          Umbral de stock crítico
        </label>
        <input
          id="umbral-stock"
          type="number"
          inputMode="numeric"
          min={STOCK_CRITICO_MIN}
          max={STOCK_CRITICO_MAX}
          value={umbral}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-24 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:border-primary/50 focus:border-primary focus:bg-card"
        />
        <span className="text-xs text-muted-foreground">
          {STOCK_CRITICO_MIN}–{STOCK_CRITICO_MAX}
        </span>
      </div>
    </div>
  );
}

/** Editor de mensajes predefinidos de WhatsApp para pedidos. */
function PlantillasWhatsApp() {
  const [lista, setLista] = useState<PlantillaWA[]>(PLANTILLAS_DEFAULT);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    setLista(leerPlantillas());
  }, []);

  const actualizar = (id: string, campo: "nombre" | "texto", valor: string) =>
    setLista((prev) => prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)));

  const agregar = () =>
    setLista((prev) => [
      ...prev,
      { id: `pl-${Date.now()}`, nombre: "Nuevo mensaje", texto: "Hola {cliente}! Tu pedido {numero} suma {total}." },
    ]);

  const eliminar = (id: string) => setLista((prev) => prev.filter((p) => p.id !== id));

  const guardar = () => {
    guardarPlantillas(lista.filter((p) => p.nombre.trim() && p.texto.trim()));
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
  };

  return (
    <Section
      title="Mensajes de WhatsApp"
      action={
        <div className="flex items-center gap-2">
          {guardado ? <span className="text-xs text-primary">Mensajes guardados</span> : null}
          <button
            onClick={agregar}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <Plus className="size-3.5" /> Nuevo mensaje
          </button>
          <button
            onClick={guardar}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
          >
            <Save className="size-3.5" /> Guardar
          </button>
        </div>
      }
    >
      <p className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
        <MessageCircle className="size-4 text-primary" />
        Estos mensajes aparecen al enviar un pedido por WhatsApp a un cliente con teléfono cargado.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {VARIABLES.map((v) => (
          <Pill key={v.clave} tone="lavender">
            <span title={v.descripcion} className="font-mono text-[11px]">
              {v.clave}
            </span>
          </Pill>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {lista.map((p) => (
          <div key={p.id} className="rounded-xl border border-border/70 p-3">
            <div className="flex items-center gap-2">
              <input
                value={p.nombre}
                onChange={(e) => actualizar(p.id, "nombre", e.target.value)}
                aria-label="Nombre del mensaje"
                className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm font-medium text-foreground outline-none focus:border-primary focus:bg-card"
              />
              <button
                onClick={() => eliminar(p.id)}
                aria-label={`Eliminar ${p.nombre}`}
                className="rounded-full border border-border p-2 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            <textarea
              value={p.texto}
              onChange={(e) => actualizar(p.id, "texto", e.target.value)}
              rows={6}
              aria-label={`Texto de ${p.nombre}`}
              className="mt-2 w-full resize-none rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:bg-card"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="mt-1.5 rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground/90">{value}</div>
    </div>
  );
}

function Toggle({ label, hint, on }: { label: string; hint: string; on: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 px-3 py-3">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <span className={`mt-1 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 ${on ? "bg-primary" : "bg-muted"}`}>
        <span className={`size-5 rounded-full bg-card shadow transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </div>
  );
}

const COLEGIOS: string[] = [
  "Santa María",
  "San José",
  "Belgrano",
  "Sagrado Corazón",
  "Del Sol",
  "Newbery",
  "La Salle",
  "Mariano Moreno",
  "Almafuerte",
];

export function ConfiguracionPage() {
  const [umbral, setUmbral] = useState(STOCK_CRITICO_DEFAULT);
  const [guardadoUmbral, setGuardadoUmbral] = useState(false);

  useEffect(() => {
    setUmbral(leerStockCritico());
  }, []);

  const setUmbralInput = (n: number) => {
    if (!Number.isFinite(n)) return;
    setUmbral(Math.min(STOCK_CRITICO_MAX, Math.max(STOCK_CRITICO_MIN, Math.round(n))));
  };

  const guardarUmbral = () => {
    guardarStockCritico(umbral);
    setUmbral(leerStockCritico());
    setGuardadoUmbral(true);
    setTimeout(() => setGuardadoUmbral(false), 2500);
  };

  const guardadoLabel: ReactNode = guardadoUmbral ? <span className="text-xs text-primary">Umbral guardado</span> : null;

  return (
    <AppLayout title="Configuración" subtitle="Datos del negocio, catálogos y preferencias del sistema" actions={<PrimaryButton>Guardar cambios</PrimaryButton>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Datos del negocio">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" value="Luximel Uniformes" />
            <Field label="CUIT" value="30-71234567-4" />
            <Field label="Teléfono" value="11 5544-1122" />
            <Field label="Email" value="ventas@luximel.com.ar" />
            <div className="sm:col-span-2">
              <Field label="Dirección" value="Av. Mitre 1240, Buenos Aires" />
            </div>
          </div>
        </Section>

        <Section title="Medios de pago habilitados">
          <div className="space-y-3">
            <Toggle label="Transferencia bancaria" hint="Alias: luximel.uniformes" on />
            <Toggle label="Cuenta DNI" hint="Descuento aplicable los miércoles" on />
            <Toggle label="Efectivo" hint="Registra movimiento de caja" on />
            <Toggle label="Mercado Pago" hint="Link de pago y QR" on />
          </div>
        </Section>

        <Section title="Colegios" action={`${COLEGIOS.length} activos`}>
          <div className="flex flex-wrap gap-2">
            {COLEGIOS.map((c) => (
              <Pill key={c} tone="mint">
                {c}
              </Pill>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Categorías" value="Indumentaria · Librería · Accesorios" />
            <Field label="Talles" value="6 / 8 / 10 / 12 / 14 / 16 / S / M / L" />
          </div>
        </Section>

        <Section
          title="Sistema"
          action={
            <div className="flex items-center gap-2">
              {guardadoLabel}
              <button
                onClick={guardarUmbral}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
              >
                <Save className="size-3.5" /> Guardar
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <Toggle label="Notificaciones de pedidos" hint="Avisar cuando un pedido está listo" on />
            <UmbralStockCritico umbral={umbral} onChange={setUmbralInput} />
            <Toggle label="Backup automático" hint="Diario a las 22:00 hs" on />
            <Toggle label="Lector de código de barras" hint="Aún no configurado" on={false} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Usuario" value="Administrador" />
            <Field label="Último backup" value="10/08/2026 · 22:00" />
          </div>
        </Section>

        <div className="lg:col-span-2">
          <PlantillasWhatsApp />
        </div>
      </div>
    </AppLayout>
  );
}
