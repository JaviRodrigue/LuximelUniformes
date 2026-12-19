/** Umbral configurable desde Configuración: a partir de qué stock se considera crítico. */

export const STOCK_CRITICO_DEFAULT = 5;
export const STOCK_CRITICO_MIN = 1;
export const STOCK_CRITICO_MAX = 50;

const STORAGE_KEY = "luximel:stock-critico";

const acotar = (n: number) => Math.min(STOCK_CRITICO_MAX, Math.max(STOCK_CRITICO_MIN, Math.round(n)));

export function leerStockCritico(): number {
  if (typeof window === "undefined") return STOCK_CRITICO_DEFAULT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return STOCK_CRITICO_DEFAULT;
    const n = Number(raw);
    return Number.isFinite(n) ? acotar(n) : STOCK_CRITICO_DEFAULT;
  } catch {
    return STOCK_CRITICO_DEFAULT;
  }
}

export function guardarStockCritico(n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, String(acotar(n)));
}

/** Crítico = stock por debajo del umbral ("menos de N unidades"). */
export const esStockCritico = (stock: number, umbral: number) => stock < umbral;
