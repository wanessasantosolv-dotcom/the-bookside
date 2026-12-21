import { diaDaData } from "@/lib/datas";
import type { LivroSalvo } from "@/lib/perfil-store";

/** último dia possível da leitura: o dia, o fim do mês ou o fim do ano, conforme o que a pessoa informou */
export function fimDaLeitura(l: Pick<LivroSalvo, "lidoEm" | "lidoSoAno" | "lidoSoMes">) {
  const dia = diaDaData(l.lidoEm);
  return dia && (l.lidoSoAno ? `${dia.slice(0, 4)}-12-31` : l.lidoSoMes ? `${dia.slice(0, 7)}-31` : dia);
}

/** registrar hoje um livro terminado antes não é ler hoje: os dias depois do fim saem */
function semDiasDepoisDoFim(l: LivroSalvo): LivroSalvo {
  const fim = l.status === "lido" ? fimDaLeitura(l) : undefined;
  return fim && l.diasLeitura?.some((d) => d > fim) ? { ...l, diasLeitura: l.diasLeitura.filter((d) => d <= fim) } : l;
}

export function registrosUnicos(livros: LivroSalvo[]): LivroSalvo[] {
  const registros = new Map<string, LivroSalvo>();
  const revisao = (livro: LivroSalvo) => livro.atualizadoEm ?? livro.adicionadoEm ?? "";
  for (const livro of livros) {
    const anterior = registros.get(livro.id);
    if (!anterior || revisao(livro) >= revisao(anterior)) registros.set(livro.id, livro);
  }
  return [...registros.values()].map(semDiasDepoisDoFim);
}

export function leiturasConcluidas(livros: LivroSalvo[]): LivroSalvo[] {
  return registrosUnicos(livros).flatMap((livro) => [
    ...(livro.releituras ?? []).map((anterior) => ({
      ...livro,
      status: "lido" as const,
      iniciadoEm: anterior.iniciadoEm,
      lidoEm: anterior.lidoEm,
      lidoSoAno: anterior.lidoSoAno,
      lidoSoMes: anterior.lidoSoMes,
      nota: anterior.nota,
      formato: anterior.formato,
      sessoes: undefined,
      releituras: undefined,
    })),
    ...(livro.status === "lido" ? [livro] : []),
  ]);
}

export function concluidasNoAno(livros: LivroSalvo[], ano: number) {
  return leiturasConcluidas(livros).filter((l) => diaDaData(l.lidoEm)?.startsWith(`${ano}-`));
}

/** A data conhecida precisa caber inteira no período do desafio. */
export function conclusaoNoPeriodo(livro: LivroSalvo, inicio: string, fim: string) {
  const dia = diaDaData(livro.lidoEm);
  if (!dia || livro.status !== "lido") return false;
  const ano = dia.slice(0, 4);
  if (livro.lidoSoAno) return inicio <= `${ano}-01-01` && fim >= `${ano}-12-31`;
  if (livro.lidoSoMes) {
    const mes = dia.slice(0, 7);
    const ultimo = new Date(Date.UTC(Number(ano), Number(mes.slice(5)), 0)).getUTCDate();
    return inicio <= `${mes}-01` && fim >= `${mes}-${ultimo}`;
  }
  return inicio <= dia && dia <= fim;
}

/** Uma conclusão pertence ao histórico mesmo enquanto existe outra leitura em andamento. */
export function retratoDaConclusao(livro: LivroSalvo): NonNullable<LivroSalvo["releituras"]>[number] {
  const { iniciadoEm, lidoEm, lidoSoAno, lidoSoMes, nota, formato, paginaAtual, capituloAtual, minutosOuvidos, percentualAtual, unidadeProgresso } = livro;
  return { iniciadoEm, lidoEm, lidoSoAno, lidoSoMes, nota, formato, progresso: { paginaAtual, capituloAtual, minutosOuvidos, percentualAtual, unidadeProgresso } };
}

export function temReleituraAberta(livro: LivroSalvo) {
  return livro.status !== "lido" && !!livro.releituras?.length;
}

/** Cancela só a tentativa atual; devolve a última conclusão à ficha sem duplicá-la. */
export function dadosDeCancelarReleitura(livro: LivroSalvo): Partial<LivroSalvo> | null {
  if (!temReleituraAberta(livro)) return null;
  const anteriores = livro.releituras!;
  const { progresso, ...conclusao } = anteriores[anteriores.length - 1];
  return {
    ...conclusao,
    // registros importados antes deste ajuste podem não ter um retrato do progresso
    iniciadoEm: conclusao.iniciadoEm, lidoEm: conclusao.lidoEm, lidoSoAno: conclusao.lidoSoAno, lidoSoMes: conclusao.lidoSoMes,
    nota: conclusao.nota, formato: conclusao.formato ?? livro.formato,
    paginaAtual: progresso ? progresso.paginaAtual : livro.paginas,
    capituloAtual: progresso ? progresso.capituloAtual : livro.totalCapitulos,
    minutosOuvidos: progresso ? progresso.minutosOuvidos : livro.duracaoAudio,
    percentualAtual: progresso?.percentualAtual,
    unidadeProgresso: progresso?.unidadeProgresso,
    status: "lido", paradoEm: undefined,
    releituras: anteriores.slice(0, -1),
  };
}

/** Uma capa por obra nos Lidos, escolhendo a conclusão mais recente do filtro. */
export function livrosComConclusao(livros: LivroSalvo[], filtro?: string) {
  const porLivro = new Map<string, LivroSalvo>();
  for (const l of leiturasConcluidas(livros)) {
    if (filtro === "sem-data" && l.lidoEm) continue;
    if (filtro && /^\d{4}$/.test(filtro) && !l.lidoEm?.startsWith(filtro)) continue;
    const anterior = porLivro.get(l.id);
    if (!anterior || (l.lidoEm ?? "") >= (anterior.lidoEm ?? "")) porLivro.set(l.id, l);
  }
  return [...porLivro.values()];
}

/**
 * O que uma mudança de status precisa acertar, em qualquer tela:
 * - uma conclusão nunca é sobrescrita: voltar a ler um livro já lido é releitura, e a anterior vai para o histórico
 *   (quem marcou "lido" por engano manda `releituras` junto, e nada é arquivado);
 * - retomar ou terminar tira a marca de abandono.
 */
export function ajusteDeStatus(antigo: LivroSalvo | undefined, dados: Partial<LivroSalvo>, agora: string): Partial<LivroSalvo> {
  if (!antigo || !dados.status || dados.status === antigo.status) return {};
  const ajuste: Partial<LivroSalvo> = {};
  if (dados.status !== "lendo" && dados.status !== "lido" && !(dados.status === "quero" && antigo.status === "lido")) return ajuste;
  ajuste.paradoEm = undefined;
  if (antigo.reacao === "abandonei" && !dados.reacao) ajuste.reacao = undefined;
  if ("releituras" in dados) return ajuste;
  const { iniciadoEm, lidoEm } = antigo;
  const releituras = [...(antigo.releituras ?? []), retratoDaConclusao(antigo)];
  if ((dados.status === "quero" && antigo.status === "lido") || (dados.status === "lendo" && (antigo.status === "lido" || lidoEm)))
    return {
      ...ajuste,
      releituras,
      iniciadoEm: dados.status === "quero" ? undefined : dados.iniciadoEm && dados.iniciadoEm !== iniciadoEm ? dados.iniciadoEm : agora,
      lidoEm: undefined,
      lidoSoAno: undefined,
      lidoSoMes: undefined,
      nota: dados.nota,
      paginaAtual: dados.paginaAtual ?? 0,
      capituloAtual: dados.capituloAtual ?? 0,
      minutosOuvidos: dados.minutosOuvidos ?? 0,
      percentualAtual: dados.percentualAtual,
      unidadeProgresso: dados.unidadeProgresso ?? (antigo.unidadeProgresso === "percentual" ? undefined : antigo.unidadeProgresso),
    };
  if (dados.status === "lendo" && antigo.status === "quero" && temReleituraAberta(antigo)) {
    const ultima = antigo.releituras!.at(-1)!;
    // versões antigas arquivavam a conclusão ao responder "sim", mas deixavam
    // os dados da leitura terminada no registro de Quero ler.
    const legado = antigo.historicoStatus?.at(-1)?.de === "lido" && !!antigo.iniciadoEm && antigo.iniciadoEm === ultima.iniciadoEm;
    if (legado) return { ...ajuste, iniciadoEm: agora, nota: undefined, paginaAtual: 0, capituloAtual: 0, minutosOuvidos: 0, percentualAtual: undefined };
    if (!antigo.iniciadoEm && !dados.iniciadoEm) return { ...ajuste, iniciadoEm: agora };
  }
  // quem já tinha voltado para "lendo" antes desta regra ainda guarda a conclusão antiga
  if (dados.status === "lido" && antigo.status === "lendo" && lidoEm && "lidoEm" in dados && diaDaData(dados.lidoEm) !== diaDaData(lidoEm))
    return { ...ajuste, releituras };
  return ajuste;
}
