import { useMemo, useState } from "react";
import { Check, FileSpreadsheet, FileText, X } from "lucide-react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { PdfPreview, type PdfJob } from "@/components/PdfPreview";
import { docTabla } from "@/lib/pdf";

export type ExportColumna<T> = {
  key: string;
  label: string;
  valor: (row: T) => string;
};

const hoy = () => new Date().toISOString().slice(0, 10);

/** Diálogo reutilizable: elegir columnas y exportar a CSV o PDF con vista previa. */
export function ExportDialog<T>({
  open,
  onClose,
  titulo,
  subtitulo,
  columnas,
  datos,
  archivo,
  orientation = "landscape",
}: {
  open: boolean;
  onClose: () => void;
  titulo: string;
  subtitulo: string;
  columnas: ExportColumna<T>[];
  datos: T[];
  archivo: string;
  orientation?: "portrait" | "landscape";
}) {
  const [cols, setCols] = useState<string[]>(columnas.map((c) => c.key));
  const [pdfJob, setPdfJob] = useState<PdfJob | null>(null);

  const elegidas = useMemo(() => columnas.filter((c) => cols.includes(c.key)), [columnas, cols]);

  useScrollLock(open);

  if (!open && !pdfJob) return null;

  const head = elegidas.map((c) => c.label);
  const body = datos.map((row) => elegidas.map((c) => c.valor(row)));

  const exportarCSV = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + [head, ...body].map((f) => f.map(esc).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${archivo}-${hoy()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  const exportarPDF = () => {
    setPdfJob({
      titulo: `Vista previa · ${titulo}`,
      descripcion: `${subtitulo} · Columnas: ${head.join(", ")}`,
      build: () => docTabla(titulo, subtitulo, head, body, `${archivo}-${hoy()}.pdf`, orientation),
    });
    onClose();
  };

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
          <div className="card-soft w-full max-w-md bg-card p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-foreground">{titulo}</h2>
                <p className="text-xs text-muted-foreground">{subtitulo}</p>
              </div>
              <button onClick={onClose} aria-label="Cerrar">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>

            <p className="mb-2 text-sm font-medium text-foreground">Columnas a incluir</p>
            <div className="grid grid-cols-2 gap-2">
              {columnas.map((col) => {
                const activa = cols.includes(col.key);
                return (
                  <button
                    key={col.key}
                    onClick={() =>
                      setCols((prev) => (activa ? prev.filter((k) => k !== col.key) : [...prev, col.key]))
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                      activa
                        ? "border-primary bg-primary/10 font-medium text-foreground"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <span
                      className={`flex size-4 shrink-0 items-center justify-center rounded-[6px] border ${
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
            {!elegidas.length ? <p className="mt-2 text-xs text-destructive">Elegí al menos una columna.</p> : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={onClose}
                className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground"
              >
                Cancelar
              </button>
              <button
                onClick={exportarCSV}
                disabled={!elegidas.length}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <FileSpreadsheet className="size-4" /> CSV
              </button>
              <button
                onClick={exportarPDF}
                disabled={!elegidas.length}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <FileText className="size-4" /> PDF
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <PdfPreview job={pdfJob} onClose={() => setPdfJob(null)} />
    </>
  );
}
