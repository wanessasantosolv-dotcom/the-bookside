export const eventosAnalytics = ["login", "sign_up", "tour_complete"] as const;
export type EventoAnalytics = typeof eventosAnalytics[number];
export type EscolhaAnalytics = "aceito" | "recusado";
export const chaveConsentimento = "bookside-analytics-consent-v1";
const chaveCliente = "bookside-analytics-client-v1";
export const eventoConsentimento = "bookside-analytics-consent";

export const analyticsConfigurado =
  process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true" &&
  process.env.NEXT_PUBLIC_VERCEL_ENV !== "preview";

let recusadoNestaPagina = false;

export function lerConsentimento(): EscolhaAnalytics | null {
  if (recusadoNestaPagina) return "recusado";
  try {
    const v = window.localStorage.getItem(chaveConsentimento);
    return v === "aceito" || v === "recusado" ? v : null;
  } catch { return null; }
}

export function alterarConsentimento(escolha: EscolhaAnalytics) {
  recusadoNestaPagina = false;
  try {
    window.localStorage.setItem(chaveConsentimento, escolha);
    if (escolha === "recusado") window.localStorage.removeItem(chaveCliente);
  } catch { recusadoNestaPagina = true; }
  window.dispatchEvent(new Event(eventoConsentimento));
}

export function clienteValido(v: unknown): v is string {
  return typeof v === "string" && /^\d{1,10}\.\d{1,10}$/.test(v);
}

export function identificadorAnalytics(): string | null {
  if (!analyticsConfigurado || lerConsentimento() !== "aceito") return null;
  try {
    const existente = window.localStorage.getItem(chaveCliente);
    if (clienteValido(existente)) return existente;
    const numeros = crypto.getRandomValues(new Uint32Array(2));
    const novo = numeros.join(".");
    window.localStorage.setItem(chaveCliente, novo);
    return novo;
  } catch { return null; }
}

export function eventoValido(v: unknown): v is EventoAnalytics {
  return eventosAnalytics.some(e => e === v);
}
