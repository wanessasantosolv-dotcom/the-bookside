import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import type { LivroSalvo } from "@/lib/perfil-store";

export const chaveDoDia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** os livros de cada dia com leitura registrada: terminar num dia certo, avançar a leitura ou fazer uma sessão de foco */
export function livrosPorDia(livros: LivroSalvo[]) {
  const m = new Map<string, LivroSalvo[]>();
  const por = (k: string, l: LivroSalvo) => {
    const lista = m.get(k) ?? [];
    if (!lista.some((x) => x.id === l.id)) m.set(k, [...lista, l]);
  };
  for (const l of leiturasConcluidas(livros)) if (l.lidoEm && !l.lidoSoAno && !l.lidoSoMes) por(l.lidoEm.length === 10 ? l.lidoEm : chaveDoDia(new Date(l.lidoEm)), l);
  for (const l of registrosUnicos(livros)) {
    for (const d of l.diasLeitura ?? []) por(d, l);
    for (const s of l.sessoes ?? []) if (s.minutos >= 1 && Number.isFinite(Date.parse(s.em))) por(chaveDoDia(new Date(s.em)), l);
  }
  return m;
}

/** dias seguidos até hoje; se hoje ainda não teve leitura, vale a sequência que terminou ontem */
export function diasSeguidos(dias: { has: (dia: string) => boolean }, hoje = new Date()) {
  const leuHoje = dias.has(chaveDoDia(hoje));
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (leuHoje ? 0 : 1));
  let n = 0;
  while (dias.has(chaveDoDia(d))) { n++; d.setDate(d.getDate() - 1); }
  return { n, leuHoje };
}
