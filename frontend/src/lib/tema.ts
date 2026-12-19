/** Tema claro/oscuro: se guarda en el navegador y se aplica como clase `dark` en <html>. */

export type Tema = "claro" | "oscuro";

const STORAGE_KEY = "luximel:tema";

export function leerTema(): Tema {
  if (typeof window === "undefined") return "claro";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "oscuro" ? "oscuro" : "claro";
  } catch {
    return "claro";
  }
}

export function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "oscuro");
  document.documentElement.style.colorScheme = tema === "oscuro" ? "dark" : "light";
}

export function guardarTema(tema: Tema) {
  try {
    window.localStorage.setItem(STORAGE_KEY, tema);
  } catch {
    /* el tema igual se aplica en esta sesión */
  }
  aplicarTema(tema);
}
