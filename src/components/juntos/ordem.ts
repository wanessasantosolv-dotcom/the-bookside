import { diasAte, encerrada, naLeitura, pctDe, totalDe, ultimaAtividade, type Coread } from "@/components/coread/calculos";
import type { Progresso, ResumoClube } from "@/lib/clubes";
import type { PessoaResumo } from "@/lib/social";
import { nomeDe } from "@/lib/social";

export type Leitor = { id: string; pessoa: PessoaResumo | null; nome: string; pct: number | null; rotulo: string; souEu: boolean };
type Livro = { id: string; titulo: string; autor: string; capa?: string };

/** algo que está sendo lido agora com mais gente: uma leitura com amigos ou o livro de um clube */
export type Vivo = {
  id: string;
  tipo: "leitura" | "clube";
  href: string;
  livro: Livro;
  quem: string;
  aviso: string;
  /** espera por você: recado novo ou prazo chegando */
  chama: boolean;
  /** você já terminou ou pausou: vai para o fim */
  parado: boolean;
  quando: string;
  leitores: Leitor[];
  clube?: ResumoClube;
};

const primeiro = (p: PessoaResumo | null) => nomeDe(p).split(" ")[0];
const maisRecente = (...datas: (string | null | undefined)[]) => datas.filter((d): d is string => !!d).sort().at(-1) ?? "";

/** o que chama você vem antes; o que você já terminou ou pausou, por último; no meio, o que se mexeu há menos tempo */
export const porAtividade = (a: { chama: boolean; parado?: boolean; quando: string }, b: { chama: boolean; parado?: boolean; quando: string }) =>
  Number(b.chama) - Number(a.chama) || Number(!!a.parado) - Number(!!b.parado) || b.quando.localeCompare(a.quando);

function prazoEm(prazo: string | null, terminei: boolean, dataCurta: (d: string) => string) {
  if (!prazo) return { texto: "", perto: false };
  const dias = diasAte(prazo.slice(0, 10));
  const perto = !terminei && dias >= 0 && dias <= 3;
  return { texto: dias < 0 ? "o prazo passou" : perto ? (dias <= 1 ? "termina hoje" : `faltam ${dias} dias`) : `até ${dataCurta(prazo)}`, perto };
}

export function vivoDaLeitura(l: Coread, eu: string, recados: { autor: string; criado_em: string }[], novos: number, dataCurta: (d: string) => string): Vivo | null {
  const minha = l.pessoas.find((p) => p.usuario_id === eu);
  if (!minha || minha.estado === "convidada" || encerrada(l)) return null;
  const total = totalDe(l);
  const outras = naLeitura(l).filter((p) => p.usuario_id !== eu);
  const nomes = outras.map((p) => primeiro(p.pessoa));
  const prazo = prazoEm(l.prazo, minha.terminou, dataCurta);
  return {
    id: l.id,
    tipo: "leitura",
    href: `/co-read/${l.id}`,
    livro: l.livro,
    quem: !nomes.length ? "esperando companhia" : nomes.length === 1 ? `você e ${nomes[0]}` : nomes.length === 2 ? `você, ${nomes[0]} e ${nomes[1]}` : `você e mais ${nomes.length}`,
    aviso: novos ? `${novos} ${novos === 1 ? "recado" : "recados"}` : prazo.texto,
    chama: novos > 0 || prazo.perto,
    parado: minha.terminou || minha.estado === "pausou",
    quando: ultimaAtividade(l, recados),
    leitores: [minha, ...outras].map((p) => {
      const souEu = p.usuario_id === eu;
      const pct = p.terminou || total > 0 || p.pagina === 0 ? pctDe(p, total) : null;
      return { id: p.usuario_id, pessoa: p.pessoa, nome: souEu ? "você" : primeiro(p.pessoa), pct, souEu, rotulo: pct === null ? `p. ${p.pagina}` : `${pct}%` };
    }),
  };
}

export function vivoDoClube(c: ResumoClube, eu: string, marcas: Progresso[] | null, pessoas: Map<string, PessoaResumo>, dataCurta: (d: string) => string): Vivo | null {
  const atual = c.lendo;
  if (!atual) return null;
  const doLivro = (marcas ?? []).filter((m) => m.clube_livro_id === atual.id);
  const total = atual.livro.paginas ?? 0;
  const terminei = doLivro.find((m) => m.usuario_id === eu)?.status === "terminei";
  const prazo = prazoEm(atual.prazo, terminei, dataCurta);
  return {
    id: c.id,
    tipo: "clube",
    href: `/clubes/${c.id}`,
    livro: atual.livro,
    quem: c.nome,
    aviso: prazo.texto,
    chama: prazo.perto,
    parado: terminei,
    quando: maisRecente(atual.iniciado_em, atual.criado_em, ...doLivro.map((m) => m.atualizado_em)),
    // sem conseguir ler o progresso, melhor não mostrar todo mundo em 0%
    leitores: !marcas ? [] : c.membros
      .map((id) => {
        const p = doLivro.find((m) => m.usuario_id === id);
        const pct = p?.status === "terminei" ? 100 : !p || p.status === "nao_comecei" ? 0 : p.unidade === "pagina" && p.numero != null && total > 0 ? Math.max(0, Math.min(99, Math.round((p.numero / total) * 100))) : null;
        const pessoa = pessoas.get(id) ?? null;
        return { id, pessoa, nome: id === eu ? "você" : primeiro(pessoa), pct, souEu: id === eu, rotulo: pct !== null ? `${pct}%` : p?.numero != null ? `${p.unidade === "capitulo" ? "cap." : "p."} ${p.numero}` : "lendo" };
      })
      .sort((a, b) => Number(b.souEu) - Number(a.souEu) || (b.pct ?? -1) - (a.pct ?? -1)),
    clube: c,
  };
}

/** o que um clube está esperando enquanto não tem livro */
export function esperaDoClube(c: ResumoClube, eu: string) {
  const votei = c.sugeridos.some((l) => l.votos.some((v) => v.usuario_id === eu));
  const votando = c.escolha === "votacao" && c.sugestoes > 0;
  return {
    texto: votando ? (votei ? `${c.votaram} de ${c.membros.length} votaram` : "falta o seu voto") : c.sugestoes ? `${c.sugestoes} ${c.sugestoes === 1 ? "sugestão" : "sugestões"}` : "sem livro ainda",
    chama: votando && !votei,
    quando: maisRecente(c.criado_em, ...c.sugeridos.map((l) => l.criado_em)),
  };
}
