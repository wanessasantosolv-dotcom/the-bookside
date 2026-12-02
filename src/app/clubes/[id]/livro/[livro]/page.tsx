"use client";

import { CapaAuto } from "@/components/CapaAuto";
import { TrocarCapa } from "@/components/TrocarCapa";
import { Animacao } from "@/components/Animacao";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { botaoContorno, Rodape, TopoForm } from "@/components/clube/Pecas";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import {
  criterios,
  fichasComAntigas,
  fichasDe,
  pessoaDaFicha,
  livroDoClube,
  organiza,
  trocarCapaNoClube,
  media,
  virgula,
  type Ficha,
} from "@/lib/clubes";
import { estrelas } from "@/lib/estantes";
import { nomeDe, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

const rotuloFicha =
  "font-maquina text-[9px] font-semibold tracking-[.1em] text-bordo-suave uppercase";
const campoFicha = "rounded-[3px] border border-linha px-3 py-2";

/** selo circular com o nome do clube em curva, tipo carimbo de biblioteca */
function SeloFicha({ nota, nomeClube }: { nota: number; nomeClube: string }) {
  const id = "selo-curva";
  return (
    <svg
      viewBox="0 0 100 100"
      className="size-[66px] shrink-0 -rotate-[8deg]"
      aria-hidden
    >
      <defs>
        <path id={id} d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
      </defs>
      <circle
        cx="50"
        cy="50"
        r="37"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeDasharray="2.5 3.2"
      />
      <circle
        cx="50"
        cy="50"
        r="31"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        opacity={0.5}
      />
      <text
        fontFamily="var(--font-maquina)"
        fontSize="6.4"
        letterSpacing="2"
        fill="currentColor"
      >
        <textPath href={`#${id}`} startOffset="4">
          ★ {nomeClube.toUpperCase()} ★
        </textPath>
      </text>
      <text
        x="50"
        y="47"
        textAnchor="middle"
        fontFamily="var(--font-sans)"
        fontWeight="700"
        fontSize="21"
        fill="currentColor"
      >
        {virgula(nota)}
      </text>
      <text
        x="50"
        y="61"
        textAnchor="middle"
        fontFamily="var(--font-maquina)"
        fontSize="6.2"
        letterSpacing="1.5"
        fill="currentColor"
      >
        ESTRELAS
      </text>
    </svg>
  );
}

function CartaoFicha({
  f,
  pessoa,
  eu,
  clubeId,
  nomeClube,
}: {
  f: Ficha;
  pessoa: PessoaResumo | null;
  eu: string | null;
  clubeId: string;
  nomeClube: string;
}) {
  const [revelar, setRevelar] = useState(false);
  const visivel=!f.spoiler||f.autor===eu||revelar;
  const temCriterios=criterios.some(c=>!!f.notas[c]);
  return <li className="min-w-0 rounded-xl border border-linha bg-creme-quente p-4">
    <div className="flex items-center justify-between gap-3">
      <Link href={pessoa?.usuario?`/u/${pessoa.usuario}`:"#"} className="flex min-w-0 items-center gap-2.5"><Avatar pessoa={pessoa} tamanho={36}/><div className="min-w-0"><p className="truncate text-sm font-semibold text-ameixa">{f.autor===eu?"Você":nomeDe(pessoa)}</p><p className="text-[11px] text-cinza">{f.autor.startsWith("antiga:")?"Ficha histórica · ":""}{new Date(f.criado_em).toLocaleDateString("pt-BR")}</p></div></Link>
      {f.nota?<span className="shrink-0 font-revista text-xl text-bordo">{virgula(Number(f.nota))} <span className="text-sm">★</span></span>:<span className="text-xs text-cinza">Sem nota</span>}
    </div>
    {temCriterios?<details className="mt-3 border-t border-linha pt-2"><summary className="cursor-pointer text-xs font-semibold text-bordo">Notas por aspecto</summary><div className="mt-2 grid grid-cols-2 gap-2">{criterios.filter(c=>!!f.notas[c]).map(c=><div key={c}><p className="text-xs capitalize text-cinza">{c}</p><p className="text-sm text-bordo">{estrelas(f.notas[c])}</p></div>)}</div></details>:null}
    {visivel?<div className="mt-3 space-y-3">{f.personagem?<p className="text-sm text-ameixa"><span className="text-xs text-cinza">Personagem favorita: </span>{f.personagem}</p>:null}{f.citacao?<blockquote className="border-l-2 border-bordo pl-3 font-revista text-[15px] leading-relaxed text-ameixa">“{f.citacao}”</blockquote>:null}{f.texto?<p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ameixa">{f.texto}</p>:null}{f.spoiler&&f.autor!==eu?<button type="button" onClick={()=>setRevelar(false)} className="text-xs font-semibold text-bordo">Ocultar spoiler</button>:null}</div>:<button type="button" onClick={()=>setRevelar(true)} className="mt-4 min-h-11 w-full rounded-lg border border-dashed border-linha text-xs font-semibold text-bordo">Contém spoiler · Revelar ficha</button>}
  </li>;

}

export default function FichasDoLivroPage() {
  const { livro } = useParams<{ livro: string }>();
  const { clube, membros, papel } = useClube();
  const [trocandoCapa, setTrocandoCapa] = useState(false);
  const [ordem,setOrdem]=useState<"recentes"|"nota">("recentes");
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const [l, fichas] = await Promise.all([
      livroDoClube(livro),
      fichasDe(livro),
    ]);
    return l&&l.clube_id===clube.id ? { l, fichas } : null;
  }, [livro,clube.id]);

  if (consulta.carregando && !consulta.dados)
    return (
      <Animacao
        tipo="estrelas"
        titulo="calculando as notas do clube"
        sub="a partir das fichas de leitura"
      />
    );
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados)
    return (
      <Vazio
        className="mx-6 mt-6 lg:mx-0"
        titulo="esse livro não está no clube"
      />
    );
  // as fichas do app + as antigas (da revista) de quem ainda não escreveu aqui
  const fichas = fichasComAntigas(
    consulta.dados.l,
    consulta.dados.fichas,
    membros,
  );
  const { l } = consulta.dados;
  const m = media(fichas.map((f) => f.nota));
  const minha = fichas.find((f) => f.autor === eu);
  const pessoa = (id: string) => pessoaDaFicha(id, membros);
  const notas=fichas.filter(f=>typeof f.nota==="number"&&f.nota>0);
  const distribuicao=[5,4,3,2,1].map(n=>({n,total:notas.filter(f=>Math.ceil(f.nota!)===n).length}));
  const ordenadas=[...fichas].sort((a,b)=>(a.autor===eu?-1:b.autor===eu?1:0)||(ordem==="nota"?(b.nota??0)-(a.nota??0):0)||b.criado_em.localeCompare(a.criado_em));

  return (
    <div className="flex min-h-[70dvh] flex-col">
      {trocandoCapa ? (
        <TrocarCapa
          titulo={l.livro.titulo}
          autor={l.livro.autor}
          atual={l.livro.capa}
          onFechar={() => setTrocandoCapa(false)}
          onEscolher={async (capa) => {
            try {
              await trocarCapaNoClube(l, capa);
              consulta.recarregar();
            } catch {
              alert("não foi possível trocar a capa agora.");
            }
          }}
        />
      ) : null}
      <TopoForm
        voltar={{ href: `/clubes/${clube.id}/livros?ver=${l.estado==="lido"?"lidos":"proximas"}`, r: "Estante" }}
        rotulo={clube.nome}
        titulo=""
      />
      <div className="px-6 lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:px-0">
        <div>
          <div className="mt-4 flex gap-4 rounded-xl border border-linha bg-creme-quente p-4 lg:border-fio">
            <div className="flex w-[84px] flex-none flex-col items-center gap-1">
              <CapaAuto livro={l.livro} className="w-[84px] [&>span:last-child]:hidden" />
              {organiza(papel) || l.sugerido_por === eu ? (
                <button type="button" onClick={() => setTrocandoCapa(true)} className="min-h-9 text-[11px] font-semibold text-bordo">
                  trocar capa
                </button>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-semibold tracking-[.14em] text-bordo uppercase">
                {l.rodada ? `rodada ${l.rodada} · ` : ""}
                {l.estado === "lido"
                  ? "encerrada"
                  : l.estado === "lendo"
                    ? "leitura atual"
                    : "sugestão"}
              </p>
              <h1 className="mt-1 font-revista text-[24px] leading-tight text-ameixa">
                {l.livro.titulo}
              </h1>
              <p className="mt-1 text-[13px] text-cinza">
                {l.livro.autor}
                {l.livro.paginas ? ` · ${l.livro.paginas} páginas` : ""}
              </p>
              <p className="mt-2.5 flex items-baseline gap-2">
                <b className="font-display text-[28px] leading-none font-semibold text-bordo">
                  {virgula(m)}
                </b>
                <span className="text-[9px] font-semibold tracking-[.14em] text-cinza uppercase">
                  {notas.length ? `Média de ${notas.length} ${notas.length===1?"nota":"notas"}`:"Ainda sem notas"}
                </span>
              </p>
            </div>
          </div>

          {l.estado === "lido" ? (
            <Link
              href={`/clubes/${clube.id}/concluido/${l.id}`}
              className="mt-3 inline-flex min-h-11 items-center text-[13px] font-semibold text-bordo underline underline-offset-4"
            >
              Compartilhar leitura
            </Link>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="font-revista text-xl text-ameixa">Fichas de leitura</h2>{l.estado!=="sugerido"?<Link href={`/clubes/${clube.id}/ficha/${l.id}`} className="rounded-full bg-bordo px-4 py-2.5 text-xs font-semibold text-creme">{minha?"Editar minha ficha":"Preencher minha ficha"}</Link>:null}</div>
          {fichas.length ? (<><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-cinza">{fichas.length} {fichas.length===1?"ficha publicada":"fichas publicadas"} · Spoilers ocultos</p><label className="flex items-center gap-2 text-xs text-cinza">Ordenar<select value={ordem} onChange={e=>setOrdem(e.target.value as "recentes"|"nota")} className="min-h-9 rounded-lg border border-linha bg-creme px-2 text-ameixa"><option value="recentes">Recentes</option><option value="nota">Maior nota</option></select></label></div>
            <ul className="mt-3 grid grid-cols-1 gap-3">
              {ordenadas.map((f) => (
                <CartaoFicha
                  key={f.id}
                  f={f}
                  pessoa={pessoa(f.autor)}
                  eu={eu}
                  clubeId={clube.id}
                  nomeClube={clube.nome}
                />
              ))}
            </ul></>
          ) : (
            <Vazio
              className="mt-3"
              titulo="Nenhuma ficha publicada"
              texto="nenhuma ficha de leitura publicada ainda."
            />
          )}
        </div>

        {notas.length||criterios.some(c=>fichas.some(f=>!!f.notas[c])) ? (
          <aside className="mt-6 space-y-4 lg:mt-4">
            {notas.length?<section className="rounded-xl bg-creme-quente p-4"><h2 className="font-revista text-xl text-ameixa">Como o clube avaliou</h2><p className="mt-1 text-xs text-cinza">{notas.length} notas registradas · média {virgula(m)} ★</p><dl className="mt-4 space-y-2">{distribuicao.map(({n,total})=><div key={n} className="flex items-center gap-2"><dt className="w-16 shrink-0 text-xs text-cinza">{n===1?"0,5–1":`${n-0.5}–${n}`} ★</dt><dd className="flex-1 h-2 rounded-full bg-linha overflow-hidden"><span className="block h-full bg-bordo rounded-full" style={{width:total/notas.length*100+"%"}}/></dd><span className="w-5 text-right text-xs tabular-nums text-cinza">{total}</span></div>)}</dl></section>:null}
            {criterios.some(c=>fichas.some(f=>!!f.notas[c]))?<details className="rounded-xl border border-linha p-4"><summary className="cursor-pointer text-sm font-semibold text-ameixa">Médias por aspecto</summary>
            <div className="mt-3">
              <p className="text-[10px] font-semibold tracking-[.16em] text-cinza uppercase">
                média por critério
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
                {criterios.filter(c=>fichas.some(f=>!!f.notas[c])).map((c) => {
                  const v = media(fichas.map((f) => f.notas[c]));
                  return (
                    <div key={c}>
                      <dt className="flex justify-between text-xs text-cinza">
                        {c} <span>{virgula(v)}</span>
                      </dt>
                      <dd className="mt-1 h-1.5 rounded-full bg-rosa-fundo">
                        <i
                          className="block h-full rounded-full bg-rosa-antigo"
                          style={{ width: `${((v ?? 0) / 5) * 100}%` }}
                        />
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div></details>:null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
