import { useEffect, useSyncExternalStore } from "react";
import { usePerfil } from "@/lib/perfil-store";
import { meuId, useMeuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { tituloLimpo } from "@/lib/titulo-limpo";

const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// frases que contam o que acontece; "adorei o final" e "sem spoiler" não entram
const PISTAS = [
  /\b(ele|ela|eles|elas|protagonista|personagem|marido|esposa|mae|pai|filh[oa]|irma|irmao|amig[oa]|namorad[oa])s? (que )?(morre|morrem|morreu|se mata|se matou|se suicida|foi mort[oa]|e mort[oa]|e assassinad[oa])\b/,
  /\b(a morte|o assassinato|o suicidio) (d[ao]s? (?!(autor|escritor|livr))|de (?!(forma|modo|maneira|um|uma|jeito)\b))/,
  /\bno (final|fim)(,| do livro| da historia)? ?(ele|ela|eles|elas|descobr|revela|a gente descobre|ficam junt|terminam|acabam|o casal)/,
  /\b(era|e|foi) (o|a) (assassin[oa]|culpad[oa]|vilao|vila|traidor[a]?)\b/,
  /\b(assassin[oa]|culpad[oa]|vilao|vila) (era|e) [oae]/,
  /\b(quem matou|matou [oa] |mata [oa] )/,
  /\b(termin|acab)(a|am|ou|aram) (junt|separad|morrendo|mort|gravid|se casando)/,
  /\bdescobr(e|em|imos|iu) que (ele|ela|o|a|era|tudo|foi)\b/,
  /\bplot ?twist (e|foi|de|em) que\b/,
];
/** palpite pelo texto: serve para cobrir com cuidado e para lembrar quem escreve, nunca para bloquear */
export function pareceSpoiler(texto?: string | null) {
  const t = semAcento(texto ?? "");
  if (!t.trim()) return false;
  if (/\bspoilers?\b/.test(t.replace(/\b(sem|zero|nenhum|nao tem|nao contem|livre de|no)( \w+)? spoilers?\b/g, ""))) return true;
  return PISTAS.some((p) => p.test(t));
}

// ───────── avisos de leitores ─────────

type Avisos = Map<string, "leitor" | "autor">;
let avisos: Avisos = new Map();
let dono: string | null = null;
const ouvintes = new Set<() => void>();
const chave = (autor: string, livro: string) => `${autor}|${livro}`;
const mudou = (novo: Avisos) => { avisos = novo; ouvintes.forEach((f) => f()); };

async function carregar(eu: string) {
  if (!supabase || dono === eu) return;
  dono = eu;
  const [{ data, error }, marcadas] = await Promise.all([supabase.rpc("resenhas_com_aviso"), supabase.rpc("resenhas_marcadas")]);
  // banco ainda sem os avisos ou sem internet: vale só a marca de quem escreveu e o palpite
  if (error || meuId() !== eu) { if (dono === eu && error) dono = null; return; }
  type Linha = { autor: string; livro_id: string };
  mudou(new Map([
    ...((data ?? []) as Linha[]).map((a) => [chave(a.autor, a.livro_id), "leitor"] as const),
    ...((marcadas.data ?? []) as Linha[]).map((a) => [chave(a.autor, a.livro_id), "autor"] as const),
  ]));
}

export async function avisarSpoiler(autor: string, livro: string, sim: boolean) {
  if (!supabase || !meuId()) throw new Error("entre na sua conta");
  const { error } = await supabase.rpc("avisar_spoiler", { p_autor: autor, p_livro: livro, p_sim: sim });
  if (error) throw error;
  const novo = new Map(avisos);
  if (sim) novo.set(chave(autor, livro), "leitor");
  else novo.delete(chave(autor, livro));
  mudou(novo);
}

export type Protecao = { coberta: boolean; motivo: string; minha: boolean; avisada: boolean };
/** cobre a resenha para quem ainda não terminou o livro; quem escreveu e quem já leu veem aberta */
export function useProtecao({ autor, livro, marcada, texto }: { autor?: string | null; livro: { id: string; titulo: string }; marcada?: boolean; texto?: string | null }): Protecao {
  const eu = useMeuId();
  const mapa = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => avisos, () => avisos);
  const li = usePerfil((s) => s.livros.some((l) => l.status === "lido" && (l.id === livro.id || semAcento(tituloLimpo(l.titulo)) === semAcento(tituloLimpo(livro.titulo)))));
  useEffect(() => { if (eu) void carregar(eu).catch(() => { dono = null; }); }, [eu]);
  const minha = !!eu && autor === eu;
  const registro = autor ? mapa.get(chave(autor, livro.id)) : undefined;
  const avisada = registro === "leitor";
  const motivo = marcada || registro === "autor" ? "contém spoiler" : avisada ? "um leitor avisou que tem spoiler" : pareceSpoiler(texto) ? "pode ter spoiler" : "";
  return { coberta: !!motivo && !minha && !li, motivo, minha, avisada };
}
