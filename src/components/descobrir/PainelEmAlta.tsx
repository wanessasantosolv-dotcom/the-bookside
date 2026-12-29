"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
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
/** o número grande que fica ao lado da capa, um pouco por trás dela */
function Lugar({ n, primeiro = false }: { n: number; primeiro?: boolean }) {
  return <span aria-hidden className={`flex-none font-accent leading-[.75] tracking-tighter italic ${primeiro ? "text-current opacity-30 -mr-1 text-[148px] lg:-mr-1 lg:text-[232px]" : "mr-0.5 text-rosa-antigo text-[68px] lg:text-[84px]"}`}>{n}</span>;
}

/** o livro mais lido do período: o único cartão colorido da tela, na cor da própria capa */
function Destaque({ destaque, frase, periodo, pessoa }: { destaque: EmAlta["livros"][number]; frase: EmAlta["frase"]; periodo: "semana" | "mes"; pessoa: (id: string) => PessoaResumo }) {
  const abrir = () => lembrarLivros([destaque.livro]);
  return (
    <section aria-labelledby="destaque-em-alta" style={{ background: "var(--fundo)", color: "var(--tinta)", ...usePintura(destaque.livro) }} className="min-w-0 rounded-3xl p-6 lg:flex lg:items-center lg:gap-10 lg:p-8">
      <Link href={`/livro/${destaque.livro.id}`} onClick={abrir} aria-label={`1º, ${tituloLimpo(destaque.livro.titulo)}`} className="flex items-end justify-center lg:flex-none">
        <Lugar n={1} primeiro />
        <span className="relative w-36 lg:w-48"><CapaAuto livro={destaque.livro} className="w-full !shadow-[0_20px_32px_-16px_rgba(40,8,18,.6)] [&>span:last-child]:hidden" /></span>
      </Link>
      <div className="mt-5 min-w-0 flex-1 text-center lg:mt-0 lg:text-left">
        <p className="text-[13px]">o livro {periodo === "semana" ? "da semana" : "do mês"}</p>
        <h2 id="destaque-em-alta" className="mt-1 !text-[22px] !leading-tight !font-semibold tracking-tight !text-inherit [overflow-wrap:anywhere] lg:!text-[34px]"><Link href={`/livro/${destaque.livro.id}`} onClick={abrir}>{tituloLimpo(destaque.livro.titulo)}</Link></h2>
        <p className="mt-1 text-[13px] lg:text-[15px]">{destaque.livro.autor}</p>
        <div className="mt-3 flex items-center justify-center gap-3 text-[13px] lg:justify-start">
          <span className="flex -space-x-2">{destaque.gente.slice(0, 4).map((id) => { const p = pessoa(id), av = <span className="block rounded-full ring-2 ring-white/60"><Avatar pessoa={p} tamanho={32} /></span>; return p.usuario ? <Link key={id} href={`/u/${p.usuario}`} aria-label={`perfil de ${nomeDe(p)}`}>{av}</Link> : <span key={id}>{av}</span>; })}</span>
          <span>{destaque.gente.length} {destaque.gente.length === 1 ? "pessoa" : "pessoas"}</span>
          {destaque.nota ? <span className="flex items-center gap-1 font-semibold"><Estrela className="size-4" />{destaque.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> : null}
        </div>
        {frase ? (
          <SemEntregar resenha={frase}>
            <Link href={`/atividade/${frase.id}`} className="mt-5 block border-t border-current/20 pt-4 text-left">
              <p className="line-clamp-3 text-[15px] leading-normal">“{frase.texto}”</p>
              <p className="mt-1 text-[12px]">{nomeDe(pessoa(frase.autor))}</p>
            </Link>
          </SemEntregar>
        ) : null}
      </div>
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
            <Destaque destaque={destaque} frase={frase} periodo={periodo} pessoa={pessoa} />

              <section aria-labelledby="logo-atras" className="min-w-0">
                <Titulo id="logo-atras">logo atrás</Titulo>
                <ol className="-mx-5 mt-2 flex gap-4 overflow-x-auto px-5 pt-3 pb-4 [scrollbar-width:none] lg:mx-0 lg:justify-between lg:gap-2 lg:px-0">
                  {resto.map(({ livro, gente }, i) => (
                    <li key={livro.id} className="flex-none">
                      <Link href={`/livro/${livro.id}`} onClick={() => lembrarLivros([livro])} aria-label={`${i + 2}º, ${tituloLimpo(livro.titulo)}, ${gente.length} ${gente.length === 1 ? "pessoa" : "pessoas"}`} className="flex items-end transition-transform hover:-translate-y-1 motion-reduce:transition-none">
                        <Lugar n={i + 2} />
                        <span className="relative w-20 lg:w-24"><CapaAuto livro={livro} className="aspect-[2/3] w-full [&>span:last-child]:hidden" /></span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>

              <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-10">
              {curtida ? (
                <SemEntregar resenha={curtida}>
                <section aria-labelledby="resenha-curtida" className="min-w-0">
                  <Titulo id="resenha-curtida">{curtida.curtidas.length ? "resenha que o povo curtiu" : "resenha recente"}</Titulo>
                  <Link href={`/atividade/${curtida.id}`} className="mt-3 flex items-start gap-4">
                    <span className="w-12 flex-none lg:w-20"><CapaAuto livro={curtida.livro} className="w-full [&>span:last-child]:hidden" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] text-cinza"><b className="font-semibold text-ameixa">{nomeDe(pessoa(curtida.autor))}</b> sobre {tituloLimpo(curtida.livro.titulo)}</span>
                      <span className="mt-1 line-clamp-4 text-[13px] leading-normal text-tinta-suave">“{curtida.texto}”</span>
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
              <ListasEmAlta />
              </div>
        </>
      )}
      {cheio ? null : <ListasEmAlta />}
    </div>
  );
}
