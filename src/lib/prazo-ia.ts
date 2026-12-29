/**
 * Divide o tempo de uma rota de IA (maxDuration = 30) para sempre sobrar espaço para a reserva.
 * Sem isso, um Gemini lento gastava os 30 segundos e a Vercel derrubava o pedido sem tentar o Groq.
 */
const TOTAL = 27_000;
const RESERVA = 10_000;
const POR_TENTATIVA = 14_000;
const MINIMO = 2_000;

export function prazoDaIA(inicio = Date.now()) {
  const fim = inicio + TOTAL;
  return {
    /** prazo da próxima tentativa no Gemini; null quando só resta o tempo da reserva */
    gemini(): AbortSignal | null {
      const resta = fim - RESERVA - Date.now();
      return resta < MINIMO ? null : AbortSignal.timeout(Math.min(POR_TENTATIVA, resta));
    },
    /** tudo o que sobrou, para o Groq */
    reserva: () => AbortSignal.timeout(Math.max(1, fim - Date.now())),
  };
}
