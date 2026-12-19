export type ContactoNormalizado = {
  valor: string;
  tipo: "telefono" | "facebook" | "instagram";
};

const soloDigitos = (s: string) => s.replace(/\D/g, "");

function formatearTelefonoAR(digits: string) {
  let d = digits;
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("9")) d = d.slice(1);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length < 8 || d.length > 11) return null;
  const area = d.length > 10 ? d.slice(0, 4) : d.length === 10 ? d.slice(0, 3) : d.slice(0, 2);
  const resto = d.slice(area.length);
  if (resto.length < 6) return null;
  const mitad = Math.ceil(resto.length / 2);
  return `${area} ${resto.slice(0, mitad)}-${resto.slice(mitad)}`;
}

/**
 * Valida y normaliza teléfono, usuario/URL de Facebook o Instagram.
 */
export function normalizarContacto(
  input: string,
): { ok: true; data: ContactoNormalizado } | { ok: false; error: string } {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Ingresá un teléfono, Facebook o Instagram." };
  if (raw.length > 120) return { ok: false, error: "El contacto es demasiado largo." };

  const lower = raw.toLowerCase();

  // URLs de redes
  const urlMatch = lower.match(
    /^(?:https?:\/\/)?(?:www\.)?(instagram\.com|facebook\.com|fb\.com|m\.facebook\.com)\/([a-z0-9._-]{2,50})\/?/,
  );
  if (urlMatch) {
    const esIg = (urlMatch[1] ?? "").includes("instagram");
    return {
      ok: true,
      data: { tipo: esIg ? "instagram" : "facebook", valor: `${esIg ? "@" : "fb/"}${urlMatch[2]}` },
    };
  }

  // Usuario tipo @handle
  if (raw.startsWith("@")) {
    const user = raw.slice(1);
    if (!/^[A-Za-z0-9._]{2,30}$/.test(user)) {
      return { ok: false, error: "Usuario inválido: usá 2-30 letras, números, punto o guion bajo." };
    }
    return { ok: true, data: { tipo: "instagram", valor: `@${user.toLowerCase()}` } };
  }

  // Teléfono
  const digits = soloDigitos(raw);
  if (digits.length >= 6 && /^[\d\s()+\-.]+$/.test(raw)) {
    const tel = formatearTelefonoAR(digits);
    if (!tel) return { ok: false, error: "Teléfono inválido: debe tener entre 8 y 11 dígitos." };
    return { ok: true, data: { tipo: "telefono", valor: tel } };
  }

  return {
    ok: false,
    error: "Formato no reconocido. Usá un teléfono, @usuario o el link de Facebook/Instagram.",
  };
}

/** Teléfono opcional: vacío es válido. */
export function normalizarTelefono(input: string): { ok: true; valor: string } | { ok: false; error: string } {
  const raw = input.trim();
  if (!raw) return { ok: true, valor: "" };
  if (!/^[\d\s()+\-.]+$/.test(raw)) {
    return { ok: false, error: "El teléfono solo puede tener números, espacios y guiones." };
  }
  const tel = formatearTelefonoAR(soloDigitos(raw));
  if (!tel) return { ok: false, error: "Teléfono inválido: debe tener entre 8 y 11 dígitos." };
  return { ok: true, valor: tel };
}

const URL_RED = /^(?:https?:\/\/)?(?:www\.|m\.)?(facebook\.com|fb\.com|instagram\.com)\/([^/?#\s]+)/i;

/** Usuario de Facebook o Instagram opcional (acepta @usuario o el link). Vacío es válido. */
export function normalizarUsuarioRed(
  input: string,
  red: "facebook" | "instagram",
): { ok: true; valor: string } | { ok: false; error: string } {
  const raw = input.trim();
  if (!raw) return { ok: true, valor: "" };
  const etiqueta = red === "facebook" ? "Facebook" : "Instagram";
  const url = raw.match(URL_RED);
  if (url) {
    const esIg = url[1]!.toLowerCase().includes("instagram");
    if (esIg !== (red === "instagram")) return { ok: false, error: `Ese link no es de ${etiqueta}.` };
  }
  const handle = url ? url[2]! : raw.replace(/^@/, "");
  if (!/^[a-z0-9._]{2,50}$/i.test(handle)) {
    return { ok: false, error: `Usuario de ${etiqueta} inválido: usá letras, números, punto o guion bajo.` };
  }
  const usuario = handle.toLowerCase();
  return { ok: true, valor: red === "facebook" ? `fb/${usuario}` : `@${usuario}` };
}

/**
 * Clave canónica para comparar contactos (detección de duplicados).
 * Teléfonos: últimos 8 dígitos. Redes: handle en minúsculas.
 */
export function claveContacto(valor: string): string {
  const raw = (valor ?? "").trim();
  if (!raw) return "";
  const res = normalizarContacto(raw);
  const v = res.ok ? res.data.valor : raw;
  const tipo = res.ok ? res.data.tipo : null;
  if (tipo === "telefono") return `tel:${soloDigitos(v).slice(-8)}`;
  const digits = soloDigitos(v);
  if (!tipo && digits.length >= 8) return `tel:${digits.slice(-8)}`;
  return `red:${v.toLowerCase().replace(/^fb\//, "").replace(/^@/, "")}`;
}
