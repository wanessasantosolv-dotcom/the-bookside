import { notaFinal, soComNota, type ValoresDaFicha } from "@/components/ficha/valores";
import { type Ficha, type LivroDoClube, type RespostaDaFicha, salvarFicha, apagarFicha } from "@/lib/clubes";
import { diaDaData } from "@/lib/datas";
import { mesmaObra } from "@/lib/mesma-obra";
import type { LivroSalvo } from "@/lib/perfil-store";
import { meuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { invalidarReviewsDoClube } from "@/lib/review-clube";

export type VinculoFicha = { l: LivroDoClube; nome: string; perguntas: string[]; ficha?: Ficha };

export async function vinculosDaFicha(obra: LivroSalvo): Promise<VinculoFicha[]> {
  const eu = meuId();
  if (!supabase || !eu) return [];
  const membros = await supabase.from("membros").select("clube_id").eq("usuario_id", eu);
  if (membros.error) throw membros.error;
  const ids = (membros.data ?? []).map((m) => m.clube_id);
  if (!ids.length) return [];
  const { data, error } = await supabase.from("clube_livros").select("*,clubes!clube_id(nome,perguntas)").in("clube_id", ids).in("estado", ["lendo", "lido"]);
  if (error) throw error;
  type Linha = LivroDoClube & { clubes: { nome: string; perguntas?: string[] } | null };
  const livros = ((data ?? []) as unknown as Linha[]).filter((l) => obra.idsAlternativos?.includes(l.livro.id) || mesmaObra(obra, l.livro));
  if (!livros.length) return [];
  const fichas = await supabase.from("fichas").select("*").eq("autor", eu).in("clube_livro_id", livros.map(l => l.id)).order("criado_em", { ascending: false });
  if (fichas.error) throw fichas.error;
  return livros.map((l) => ({ l, nome: l.clubes?.nome ?? "Clube", perguntas: l.clubes?.perguntas ?? [], ficha: (fichas.data as Ficha[] | null)?.find(f => f.clube_livro_id === l.id) }));
}

/** A ficha pessoal é a fonte principal. Dados antigos do clube completam lacunas uma única vez. */
export function completarFicha(base: ValoresDaFicha, vinculos: VinculoFicha[], unificada: boolean, semTexto = false): ValoresDaFicha {
  if (unificada) return base;
  let v = { ...base, notas: { ...base.notas }, trechos: [...base.trechos] };
  for (const { ficha: f, l } of vinculos) {
    if (!f) continue;
    const notas = soComNota(f.notas);
    v = { ...v, nota: v.nota || Number(f.nota) || 0, notas: { ...notas, ...soComNota(v.notas) },
      texto: v.texto || (semTexto ? "" : f.texto || ""), spoiler: v.texto ? v.spoiler : !semTexto && f.spoiler,
      personagem: v.personagem || f.personagem || "" };
    if (f.citacao && !v.trechos.some(t => t.texto.trim() === f.citacao!.trim() || t.texto.trim().slice(0, 400) === f.citacao!.trim())) v.trechos.push({ texto: f.citacao, naFicha: true });
    if (!v.fim && l.encerrado_em) v = { ...v, quando: "dia", fim: diaDaData(l.encerrado_em) ?? "" };
  }
  return v;
}

export function conflitosFicha(v: ValoresDaFicha, f: Ficha) {
  return Boolean((v.nota && f.nota && Number(f.nota) !== v.nota) ||
    (v.texto.trim() && f.texto?.trim() && v.texto.trim().slice(0, 4000) !== f.texto.trim()) ||
    (v.personagem.trim() && f.personagem?.trim() && v.personagem.trim().slice(0, 80) !== f.personagem.trim()) ||
    Object.entries(soComNota(f.notas)).some(([k, n]) => !!v.notas[k as keyof typeof v.notas] && v.notas[k as keyof typeof v.notas] !== n));
}
export function usarFichaDoClube(v: ValoresDaFicha, f: Ficha): ValoresDaFicha {
  return { ...v, nota: Number(f.nota) || v.nota, texto: f.texto || v.texto, spoiler: f.texto ? f.spoiler : v.spoiler,
    personagem: f.personagem || v.personagem, notas: { ...v.notas, ...soComNota(f.notas) } };
}

export function projetarFicha(v: ValoresDaFicha, compartilhar: boolean, detalhes: boolean, respostas: RespostaDaFicha[]) {
  const texto = compartilhar ? v.texto.trim().slice(0, 4000) : "";
  return { notas: soComNota(v.notas), nota: notaFinal(v) || null,
    personagem: detalhes ? v.personagem.trim().slice(0, 80) || null : null,
    citacao: detalhes ? v.trechos[0]?.texto.trim().slice(0, 400) || null : null,
    texto: texto || null, spoiler: !!texto && v.spoiler,
    respostas: respostas.filter(r => r.resposta.trim()).map(r => ({ ...r, resposta: r.resposta.trim() })) };
}

/** Sem escolha guardada: aparece na leitura atual do clube, onde já existe ficha e quando se veio do clube. */
export const mostrarNoClube = ({ l, ficha }: VinculoFicha, escolhas?: Record<string, boolean>, contexto?: string) =>
  escolhas?.[l.id] ?? (!!ficha || l.estado === "lendo" || l.id === contexto);

export async function sincronizarFicha(v: ValoresDaFicha, vinculos: VinculoFicha[], noClube: Record<string, boolean>, preferencias: Record<string, boolean>, detalhes: Record<string, boolean>, respostas: Record<string, RespostaDaFicha[]>, eu: string | null) {
  for (const { l, ficha } of vinculos) {
    if (meuId() !== eu || !eu) throw new Error("Conta alterada");
    if (!noClube[l.id]) {
      if (ficha) await apagarFicha(l);
      continue;
    }
    const dados = projetarFicha(v, !!preferencias[l.id], !!detalhes[l.id], respostas[l.id] ?? ficha?.respostas ?? []);
    if (!ficha && !dados.nota && !dados.texto && !dados.citacao && !dados.personagem && !dados.respostas.length) continue;
    await salvarFicha(l, dados, !!ficha);
  }
  invalidarReviewsDoClube();
}


/** Apagar a resenha na estante apaga também a cópia que está nos clubes. */
export async function retirarResenhaDosClubes(livro: LivroSalvo) {
  const eu = meuId();
  for (const { l, ficha } of await vinculosDaFicha(livro)) {
    if (meuId() !== eu) throw new Error("Conta alterada");
    if (!ficha?.texto) continue;
    const { notas, nota, personagem, citacao, respostas } = ficha;
    await salvarFicha(l, { notas, nota, personagem, citacao, respostas, texto: null, spoiler: false }, true);
  }
  invalidarReviewsDoClube();
}

export async function apagarFichaUnificada(livro: LivroSalvo) {
  const eu = meuId();
  for (const { l, ficha } of await vinculosDaFicha(livro)) {
    if (meuId() !== eu) throw new Error("Conta alterada");
    if (ficha) await apagarFicha(l);
  }
  invalidarReviewsDoClube();
}
