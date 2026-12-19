import { useEffect, useState } from "react";
import { FileText, Loader2, X } from "lucide-react";
import { useScrollLock } from "@/hooks/useScrollLock";
import type { DocResultado } from "@/lib/pdf";

export type PdfJob = {
  titulo: string;
  descripcion?: string;
  build: () => Promise<DocResultado>;
};

/** Modal que renderiza una vista previa del PDF y permite confirmar la descarga. */
export function PdfPreview({ job, onClose }: { job: PdfJob | null; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [doc, setDoc] = useState<DocResultado | null>(null);

  useEffect(() => {
    let vivo = true;
    let creado: string | null = null;
    setUrl(null);
    setDoc(null);
    if (job) {
      job.build().then((res) => {
        if (!vivo) return;
        creado = res.doc.output("bloburl") as unknown as string;
        setDoc(res);
        setUrl(String(creado));
      });
    }
    return () => {
      vivo = false;
      if (creado) URL.revokeObjectURL(String(creado));
    };
  }, [job]);

  useScrollLock(job !== null);

  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="card-soft flex h-[85vh] w-full max-w-4xl flex-col bg-card p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
              <FileText className="size-5 text-primary" /> {job.titulo}
            </h2>
            {job.descripcion ? <p className="text-sm text-muted-foreground">{job.descripcion}</p> : null}
          </div>
          <button onClick={onClose} aria-label="Cerrar vista previa">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden rounded-xl border border-border bg-muted/40">
          {url ? (
            <iframe title="Vista previa del PDF" src={url} className="size-full" />
          ) : (
            <div className="flex size-full items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Generando vista previa…
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted"
          >
            Cancelar
          </button>
          <button
            disabled={!doc}
            onClick={() => {
              doc?.doc.save(doc.nombre);
              onClose();
            }}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-40"
          >
            Confirmar y descargar
          </button>
        </div>
      </div>
    </div>
  );
}
