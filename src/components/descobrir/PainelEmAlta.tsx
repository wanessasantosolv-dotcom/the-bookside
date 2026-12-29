"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { usePintura } from "@/components/comunidade/cores";
import { ListasEmAlta } from "@/components/descobrir/ListasEmAlta";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { chaveTitulo, lembrarLivros } from "@/lib/catalogo";
import { painelEmAlta } from "@/lib/em-alta";
import { chaveDeTitulo, livrosDe } from "@/lib/estantes-publicas";
import { useProtecao } from "@/lib/spoilers";
import { feedDeTodos, nomeDe, pessoasPorId, useConsulta, useMeuId, type Atividade, type PessoaResumo } from "@/lib/social";
import { pareceSpoiler } from "@/lib/spoilers";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** as resenhas mais curtidas que não foram marcadas como spoiler na estante de quem escreveu */
async function semSpoiler(candidatas: Atividade[]) {
  if (!candidatas.length) return [];
  const estantes = await livrosDe(candidatas.map((a) => a.autor), {
    campos: ["id", "titulo", "resenhaSpoiler"],
    livros: candidatas.map((a) => ({ id: a.livro.id, titulo: a.livro.titulo })),
  });
  return candidatas.filter((a) => {
    const meu = estantes.get(a.autor)?.find((l) => l.id === a.livro.id || chaveDeTitulo(l.titulo ?? "") === chaveDeTitulo(a.livro.titulo));
    // sem o livro na estante não dá para saber se tem spoiler: fica de fora
    return !!meu && !meu.resenhaSpoiler && !pareceSpoiler(a.texto);
  });
}

/** não mostra a resenha quando o app a cobriria (marca, aviso de leitor ou texto que conta a história) */
function SemEntregar({ resenha, children }: { resenha: Atividade; children: ReactNode }) {
  const { coberta } = useProtecao({ autor: resenha.autor, livro: resenha.livro, marcada: resenha.livro.spoiler, texto: resenha.texto });
  return coberta ? null : children;
}

async function montar() {
  const lista = await feedDeTodos(500);
  const periodos = { semana: painelEmAlta(lista, 7), mes: painelEmAlta(lista, 30) };
  const limpo = async (p: typeof periodos.semana) => {
    const [primeiro] = p.livros;
    const doDestaque = primeiro ? p.resenhas.filter((a) => chaveTitulo(a.livro.titulo) === chaveTitulo(primeiro.livro.titulo)).slice(0, 4) : [];
    const candidatas = [...new Set([...doDestaque, ...p.resenhas.slice(0, 8)])];
    const boas = await semSpoiler(candidatas).catch(() => [] as Atividade[]);
    const frase = boas.find((a) => doDestaque.includes(a));
    return { livros: p.livros, frase, curtida: boas.find((a) => a !== frase) };
  };
  const [semana, mes] = await Promise.all([limpo(periodos.semana), limpo(periodos.mes)]);
  const ids = [semana, mes].flatMap((p) => [...(p.livros[0]?.gente.slice(0, 4) ?? []), ...(p.frase ? [p.frase.autor] : []), ...(p.curtida ? [p.curtida.autor] : [])]);
  return { semana, mes, pessoas: await pessoasPorId(ids) };
}

type EmAlta = Awaited<ReturnType<typeof montar>>["semana"];
/** o livro mais lido do período, nas cores da própria capa */
function Destaque({ destaque, frase, periodo, pessoa }: { destaque: EmAlta["livros"][number]; frase: EmAlta["frase"]; periodo: "semana" | "mes"; pessoa: (id: string) => PessoaResumo }) {
  return (
    <section aria-labelledby="destaque-em-alta" style={{ background: "var(--fundo)", color: "var(--tinta)", ...usePintura(destaque.livro) }} className="min-w-0 rounded-3xl p-4">
      <p className="text-[13px] font-semibold opacity-75">o livro {periodo === "semana" ? "da semana" : "do mês"} ✦</p>
      <div className="mt-3 flex items-start gap-4">
        <Link href={`/livro/${destaque.livro.id}`} onClick={() => lembrarLivros([destaque.livro])} aria-label={tituloLimpo(destaque.livro.titulo)} className="w-[92px] flex-none -rotate-3 sm:w-[132px]">
          <CapaAuto livro={destaque.livro} className="w-full shadow-[0_14px_22px_-12px_rgba(40,8,18,.65)] [&>span:last-child]:hidden" />
        </Link>
        <div className="min-w-0 flex-1">
          <h2 id="destaque-em-alta" className="font-revista !text-[20px] !leading-snug !text-inherit [overflow-wrap:anywhere] sm:!text-[28px]"><Link href={`/livro/${destaque.livro.id}`} onClick={() => lembrarLivros([destaque.livro])}>{tituloLimpo(destaque.livro.titulo)}</Link></h2>
          <p className="mt-1 text-[13px] opacity-80">{destaque.livro.autor}</p>
          <div className="mt-3 flex -space-x-4">
            {destaque.gente.slice(0, 4).map((id) => { const p = pessoa(id); const av = <span className="block rounded-full ring-2 ring-white/60"><Avatar pessoa={p} tamanho={28} /></span>; return p.usuario ? <Link key={id} href={`/u/${p.usuario}`} aria-label={`perfil de ${nomeDe(p)}`} className="relative flex size-11 -m-[7px] items-center justify-center rounded-full">{av}</Link> : <span key={id}>{av}</span>; })}
          </div>
          <p className="mt-2 text-[13px]">{destaque.gente.length} {destaque.gente.length === 1 ? "pessoa" : "pessoas"}{destaque.nota ? ` · ★ ${destaque.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}` : ""}</p>
        </div>
      </div>
      {frase ? (
        <SemEntregar resenha={frase}>
        <Link href={`/atividade/${frase.id}`} className="mt-4 block rounded-2xl bg-white/50 p-3 [[data-modo=escuro]_&]:bg-white/15">
          <p className="line-clamp-3 text-[13px] leading-normal">“{frase.texto}”</p>
          <p className="mt-1 text-[12px] opacity-75">{nomeDe(pessoa(frase.autor))}</p>
        </Link>
        </SemEntregar>
      ) : null}
    </section>
  );
}

/** a aba "em alta" do explorar */
export function PainelEmAlta() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => (eu ? montar() : null), [eu]);
  const [escolhido, setEscolhido] = useState<"semana" | "mes" | null>(null);

  if (!eu)
    return <p className="mt-6 text-[15px] text-cinza"><Link href="/entrar" className="font-semibold text-bordo underline underline-offset-4">entre na sua conta</Link> para ver o que está em alta no bookside.</p>;
  if (consulta.erro && !consulta.dados)
    return <p className="mt-6 text-[15px] text-cinza">não deu para carregar agora. <button type="button" onClick={consulta.recarregar} className="font-semibold text-bordo underline underline-offset-4">tentar de novo</button></p>;
  if (!consulta.dados)
    return <div aria-label="carregando" className="mt-4 animate-pulse space-y-4"><div className="h-[260px] rounded-[24px] bg-linha/70" /><div className="h-[140px] rounded-2xl bg-linha/50" /></div>;

  const dados = consulta.dados;
  // com menos de três livros não é "alta", é coincidência
  const periodo = escolhido ?? (dados.semana.livros.length >= 3 ? "semana" : "mes");
  const { livros, frase, curtida } = dados[periodo];
  const pessoa = (id: string): PessoaResumo => dados.pessoas.get(id) ?? { id, usuario: null, nome: null, foto: null };
  const [destaque, ...resto] = livros;
  const cheio = livros.length >= 3;

  return (
    <div className="mt-3 flex min-w-0 flex-col gap-6 lg:gap-8">
      <div role="group" aria-label="período" className="flex gap-2">
        {([["semana", "na semana"], ["mes", "no mês"]] as const).map(([id, nome]) => (
          <button key={id} type="button" aria-pressed={periodo === id} onClick={() => setEscolhido(id)} className={`min-h-9 rounded-full px-4 text-[13px] font-semibold ${periodo === id ? "bg-rosa-fundo text-bordo" : "text-cinza"}`}>{nome}</button>
        ))}
      </div>

      {!cheio ? (
        <p className="rounded-2xl border border-linha bg-creme-quente px-4 py-5 text-[15px] text-tinta-suave">
          {periodo === "semana" ? "a semana ainda está calma por aqui. veja o mês." : "ainda não tem movimento para montar o em alta. ele aparece quando mais gente publicar leituras."}
        </p>
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
            <Destaque destaque={destaque} frase={frase} periodo={periodo} pessoa={pessoa} />

            <div className="flex min-w-0 flex-col gap-6">
              <section aria-labelledby="logo-atras" className="min-w-0">
                <Titulo id="logo-atras">logo atrás</Titulo>
                <ol className="-mx-5 mt-2 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
                  {resto.map(({ livro, gente }, i) => (
                    <li key={livro.id} className="flex flex-none items-end">
                      <span aria-hidden className="w-9 font-revista text-[60px] leading-[.8] text-rosa-antigo italic">{i + 2}</span>
                      <Link href={`/livro/${livro.id}`} onClick={() => lembrarLivros([livro])} aria-label={`${i + 2}º, ${tituloLimpo(livro.titulo)}, ${gente.length} ${gente.length === 1 ? "pessoa" : "pessoas"}`} className="w-[76px]">
                        <CapaAuto livro={livro} className="w-full [&>span:last-child]:hidden" />
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>

              {curtida ? (
                <SemEntregar resenha={curtida}>
                <section aria-labelledby="resenha-curtida" className="min-w-0">
                  <Titulo id="resenha-curtida">{curtida.curtidas.length ? "resenha que o povo curtiu" : "resenha recente"}</Titulo>
                  <Link href={`/atividade/${curtida.id}`} className="mt-2 flex items-start gap-3 rounded-2xl border border-linha bg-creme-quente p-3">
                    <span className="w-12 flex-none"><CapaAuto livro={curtida.livro} className="w-full [&>span:last-child]:hidden" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] text-cinza"><b className="font-extrabold text-ameixa">{nomeDe(pessoa(curtida.autor))}</b> sobre {tituloLimpo(curtida.livro.titulo)}</span>
                      <span className="mt-1 line-clamp-3 text-[13px] leading-[1.5] text-tinta-suave">“{curtida.texto}”</span>
                      {curtida.curtidas.length || curtida.comentarios[0]?.count ? (
                        <span className="mt-1 block text-[12px] text-cinza">
                          {[curtida.curtidas.length ? `♡ ${curtida.curtidas.length}` : "", curtida.comentarios[0]?.count ? `${curtida.comentarios[0].count} ${curtida.comentarios[0].count === 1 ? "resposta" : "respostas"}` : ""].filter(Boolean).join(" · ")}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </section>
                </SemEntregar>
              ) : null}
            </div>
          </div>
        </>
      )}
      <ListasEmAlta />
    </div>
  );
}
