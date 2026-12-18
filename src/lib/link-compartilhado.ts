// Guarda somente destinos internos de compartilhamento, na aba atual.
const CHAVE = "bookside-link-compartilhado";
const LIMITE_MS = 60 * 60 * 1000;

export function destinoCompartilhadoValido(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 2048 || !raw.startsWith("/") || raw.startsWith("//") || /[\\\x00-\x20]/.test(raw)) return null;
  try {
    const url = new URL(raw, "https://bookside.invalid");
    if (url.origin !== "https://bookside.invalid" || /%2f|%5c|%00/i.test(url.pathname)) return null;
    if (!/^\/(?:u|livro|livros|clubes|desafios|ler-junto)\/[a-zA-Z0-9._%/-]+$/.test(url.pathname)) return null;
    // Descarta sequências percentuais malformadas antes de devolver o endereço ao roteador.
    decodeURIComponent(url.pathname);
    return url.pathname + url.search;
  } catch { return null; }
}

export function guardarDestinoCompartilhado(raw: string) {
  const destino = destinoCompartilhadoValido(raw);
  if (!destino) return;
  try { sessionStorage.setItem(CHAVE, JSON.stringify({ destino, ate: Date.now() + LIMITE_MS })); } catch { /* navegação sem armazenamento */ }
}

export function consumirDestinoCompartilhado() {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE) ?? "null");
    sessionStorage.removeItem(CHAVE);
    return salvo && typeof salvo.ate === "number" && salvo.ate > Date.now() ? destinoCompartilhadoValido(salvo.destino) : null;
  } catch { return null; }
}
