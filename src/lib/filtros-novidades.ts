/** Classificação pelo destino real da novidade, sem depender do nome livre do clube. */
export type CategoriaNovidade = "todas" | "interacoes" | "juntos" | "pessoas";
export type TipoNovidade = "convite" | "curtida" | "comentario" | "resposta" | "mencao" | "seguidor" | "encontro" | "spoiler";
type Item = { id: string; href: string; etiqueta: string; texto: string; quando: string; contexto?: "juntos" };

export function tipoDaNovidade(n: Item): TipoNovidade {
  if (n.id.startsWith("j-") || n.etiqueta === "convite") return "convite";
  if (n.id.startsWith("p-")) return "spoiler";
  if (n.id.startsWith("e-")) return "encontro";
  if (n.etiqueta === "pessoas" || n.id.startsWith("s-")) return "seguidor";
  if (n.etiqueta === "resposta" || n.texto.startsWith("respondeu")) return "resposta";
  if (n.etiqueta === "menção" || n.texto.startsWith("mencionou")) return "mencao";
  if (n.etiqueta === "curtida" || /^(curtiu|reagiu)/.test(n.texto)) return "curtida";
  return "comentario";
}

export function categoriaDaNovidade(n: Item): Exclude<CategoriaNovidade, "todas"> {
  const tipo = tipoDaNovidade(n);
  if (n.contexto === "juntos" || tipo === "convite" || tipo === "encontro" || /^\/(clubes|co-read|juntos|desafios)(\/|#|\?|$)/.test(n.href)) return "juntos";
  if (tipo === "seguidor") return "pessoas";
  return "interacoes";
}

export function grupoDaNovidade(iso: string, agora = new Date()) {
  const data = new Date(iso);
  const hoje = new Date(agora);
  hoje.setHours(0, 0, 0, 0);
  const ontem = new Date(hoje);
  ontem.setDate(ontem.getDate() - 1);
  const semana = new Date(hoje);
  semana.setDate(semana.getDate() - 6);
  if (data >= hoje) return "hoje";
  if (data >= ontem) return "ontem";
  if (data >= semana) return "nos últimos 7 dias";
  return "anteriores";
}

type Curtida = { id: string; href: string; curtido?: string; pessoa: { id: string } | null };
/** Quem curtiu a mesma coisa aparece num aviso só, no lugar da curtida mais recente. */
export function juntarCurtidas<N extends Curtida>(itens: N[]): { n: N; pessoas: N["pessoa"][] }[] {
  const saida: { n: N; pessoas: N["pessoa"][] }[] = [];
  const porAlvo = new Map<string, (typeof saida)[number]>();
  for (const n of itens) {
    const alvo = n.curtido ? `${n.href}|${n.curtido}` : "";
    const ja = alvo ? porAlvo.get(alvo) : undefined;
    if (ja) {
      if (!ja.pessoas.some((p) => p?.id === n.pessoa?.id)) ja.pessoas.push(n.pessoa);
      continue;
    }
    const novo = { n, pessoas: [n.pessoa] };
    saida.push(novo);
    if (alvo) porAlvo.set(alvo, novo);
  }
  return saida;
}
