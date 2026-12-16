"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { desenhoDaReacao } from "@/components/clube/Mensagem";
import type { Conversa } from "@/components/clube/dadosDasConquistas";
import { diasDeLeitura } from "@/components/clube/selos";
import { Avatar } from "@/components/social/Pessoas";
import type { LivroDoClube } from "@/lib/clubes";
import { generoGenerico, useClassificacoes } from "@/lib/generos";
import type { Pais } from "@/lib/nacionalidade";
import type { LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const semGeneroBase = () => undefined;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const media = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;

function Bloco({ rotulo, largo, className = "bg-creme-quente", children }: { rotulo: string; largo?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 rounded-[18px] p-3.5 ${largo ? "col-span-2" : ""} ${className}`}>
      <p className="mb-1.5 text-[11px] text-cinza">{rotulo}</p>
      {children}
    </div>
  );
}
const grande = "font-revista text-[19px] leading-tight break-words text-ameixa line-clamp-2";
const detalhe = "mt-0.5 text-[12px] text-bordo";

/** o resumo do ano em blocos; bloco sem dado não aparece */
export function MosaicoDoClube({ lidos, notas, paises, conversa, ano, encontros }: {
  lidos: LivroDoClube[];
  notas: Map<string, Map<string, number>>;
  paises: Map<string, Pais>;
  conversa: Conversa | null;
  ano: number | null;
  encontros: number;
}) {
  const { clube, membros, eu } = useClube();
  const classificacaoDe = useClassificacoes(lidos.map((l) => l.livro as LivroSalvo), semGeneroBase);
  const nome = (id: string) => (id === eu ? "você" : (nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém").toLowerCase());
  const pessoa = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const href = (l: LivroDoClube) => `/clubes/${clube.id}/livro/${l.id}`;
  const rostos = (ids: string[], tamanho = 26) => (
    <span className="flex">
      {ids.map((id, i) => <span key={id} className={`rounded-full border-2 border-creme-quente ${i ? "-ml-2" : ""}`}><Avatar pessoa={pessoa(id)} tamanho={tamanho} /></span>)}
    </span>
  );

  const comNota = lidos
    .map((l) => ({ l, n: [...(notas.get(l.id) ?? [])] }))
    .filter((x) => x.n.length > 1)
    .map((x) => ({ ...x, media: media(x.n.map(([, v]) => v)), distancia: Math.max(...x.n.map(([, v]) => v)) - Math.min(...x.n.map(([, v]) => v)) }));
  const amado = [...comNota].sort((a, b) => b.media - a.media)[0];

  // o recado com mais reações, só de livro já encerrado (nada de spoiler da leitura atual)
  const idsLidos = new Map(lidos.map((l) => [l.livro.id, l]));
  const reacoesDe = (id: string) => (conversa?.reacoes ?? []).filter((r) => r.atividade_id === id);
  const recado = (conversa?.recados ?? [])
    .filter((r) => r.livro && idsLidos.has(r.livro) && r.texto.trim())
    .map((r) => ({ r, reacoes: reacoesDe(r.id) }))
    .filter((x) => x.reacoes.length)
    .sort((a, b) => b.reacoes.length - a.reacoes.length)[0];

  // quem dá nota mais parecida e quem é mais exigente
  const pares: { a: string; b: string; juntos: number; distancia: number }[] = [];
  membros.forEach((a, i) =>
    membros.slice(i + 1).forEach((b) => {
      const difs = lidos.flatMap((l) => {
        const x = notas.get(l.id)?.get(a.usuario_id);
        const y = notas.get(l.id)?.get(b.usuario_id);
        return x && y ? [Math.abs(x - y)] : [];
      });
      if (difs.length > 1) pares.push({ a: a.usuario_id, b: b.usuario_id, juntos: difs.length, distancia: media(difs) });
    }),
  );
  const parecidos = pares.sort((a, b) => a.distancia - b.distancia || b.juntos - a.juntos)[0];
  const medias = membros
    .map((m) => ({ id: m.usuario_id, ns: lidos.flatMap((l) => notas.get(l.id)?.get(m.usuario_id) ?? []) }))
    .filter((x) => x.ns.length > 1)
    .map((x) => ({ id: x.id, media: media(x.ns) }))
    .sort((a, b) => a.media - b.media);

  const comDias = lidos.flatMap((l) => {
    const dias = diasDeLeitura(l);
    return dias ? [{ l, dias }] : [];
  }).sort((a, b) => a.dias - b.dias);
  const comPaginas = lidos.filter((l) => l.livro.paginas).sort((a, b) => a.livro.paginas! - b.livro.paginas!);
  // empate entre o primeiro e o último não é recorde
  const variouDias = comDias.length > 1 && comDias[0].dias !== comDias[comDias.length - 1].dias;
  const variouPaginas = comPaginas.length > 1 && comPaginas[0].livro.paginas !== comPaginas[comPaginas.length - 1].livro.paginas;
  const recordes = [
    variouDias ? { rotulo: "o mais rápido", l: comDias[0].l, valor: `${comDias[0].dias} ${comDias[0].dias === 1 ? "dia" : "dias"}` } : null,
    variouDias ? { rotulo: "o mais demorado", l: comDias[comDias.length - 1].l, valor: `${comDias[comDias.length - 1].dias} dias` } : null,
    variouPaginas ? { rotulo: "o maior", l: comPaginas[comPaginas.length - 1], valor: `${comPaginas[comPaginas.length - 1].livro.paginas} páginas` } : null,
    variouPaginas ? { rotulo: "o mais curtinho", l: comPaginas[0], valor: `${comPaginas[0].livro.paginas} páginas` } : null,
  ].filter((x) => !!x);

  const doAno = (iso: string) => ano === null || new Date(iso).getFullYear() === ano;
  const recados = (conversa?.recados ?? []).filter((r) => doAno(r.criado_em));
  const idsRecados = new Set(recados.map((r) => r.id));
  const reacoes = (conversa?.reacoes ?? []).filter((r) => idsRecados.has(r.atividade_id));
  const porEmoji = new Map<string, number>();
  for (const r of reacoes) porEmoji.set(r.emoji, (porEmoji.get(r.emoji) ?? 0) + 1);
  const emoji = [...porEmoji].sort((a, b) => b[1] - a[1])[0]?.[0];

  const porMes = MESES.map((_, m) => lidos.filter((l) => new Date(l.encerrado_em ?? l.criado_em).getMonth() === m).length);
  const maisCheio = Math.max(0, ...porMes);
  const generos = new Map<string, number>();
  for (const l of lidos) {
    const g = classificacaoDe(l.livro as LivroSalvo).genero?.toLowerCase();
    if (g && !generoGenerico(g)) generos.set(g, (generos.get(g) ?? 0) + 1);
  }
  const genero = [...generos].sort((a, b) => b[1] - a[1])[0];
  const lugares = new Map<string, number>();
  for (const l of lidos) {
    const p = paises.get(l.id);
    if (p) lugares.set(p.nome, (lugares.get(p.nome) ?? 0) + 1);
  }

  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      {amado ? (
        <Bloco rotulo="o mais amado" largo>
          <Link href={href(amado.l)} className="flex gap-3">
            <CapaAuto livro={amado.l.livro} className="h-[105px] w-[70px] flex-none rounded-[4px] shadow-sm" />
            <span className="min-w-0">
              <span className={grande}>{amado.l.livro.titulo}</span>
              <span className={`block ${detalhe}`}>{num(amado.media)} ★</span>
              <span className="mt-2 block">{rostos(amado.n.map(([id]) => id))}</span>
            </span>
          </Link>
        </Bloco>
      ) : null}
      {recado ? (
        <Bloco rotulo="o recado mais amado" largo className="bg-[color-mix(in_srgb,var(--color-bordo)_10%,var(--color-creme-quente))]">
          <p className="line-clamp-4 font-revista text-[18px] leading-snug text-ameixa">“{recado.r.texto}”</p>
          <p className="mt-2 flex items-center gap-2 text-[12px] text-cinza">
            <Avatar pessoa={pessoa(recado.r.autor)} tamanho={24} />
            <span className="min-w-0 flex-1 truncate">{nome(recado.r.autor)}, em {idsLidos.get(recado.r.livro!)!.livro.titulo}</span>
            <span>{[...new Set(recado.reacoes.map((x) => desenhoDaReacao(x.emoji)))].join(" ")} {recado.reacoes.length}</span>
          </p>
        </Bloco>
      ) : null}
      {comNota.length > 1 ? (
        <Bloco rotulo="as notas lado a lado" largo>
          <ul>
            {comNota.slice(-8).map((x) => (
              <li key={x.l.id} className="flex h-7 items-center gap-3">
                <Link href={href(x.l)} className="w-[96px] flex-none truncate text-[12px] text-tinta">{tituloLimpo(x.l.livro.titulo)}</Link>
                <span className="relative h-full flex-1">
                  <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-linha" />
                  {x.n.map(([id, v], i) => (
                    <span key={id} title={`${nome(id)}: ${num(v)} ★`} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-creme-quente" style={{ left: `${(v / 5) * 100}%`, marginLeft: x.n.slice(0, i).filter(([, o]) => o === v).length * -7 }}>
                      <Avatar pessoa={pessoa(id)} tamanho={19} />
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between pl-[108px] text-[10px] text-cinza"><span>0 ★</span><span>5 ★</span></p>
        </Bloco>
      ) : null}
      {parecidos ? (
        <Bloco rotulo="gosto parecido">
          {rostos([parecidos.a, parecidos.b], 36)}
          <p className={`mt-1.5 ${grande}`}>{nome(parecidos.a)} e {nome(parecidos.b)}</p>
          <p className={detalhe}>em {parecidos.juntos} livros, {num(parecidos.distancia)} ★ de diferença</p>
        </Bloco>
      ) : null}
      {medias.length > 1 ? (
        <Bloco rotulo="a mais exigente">
          <Avatar pessoa={pessoa(medias[0].id)} tamanho={36} />
          <p className={`mt-1.5 ${grande}`}>{nome(medias[0].id)}</p>
          <p className={detalhe}>média {num(medias[0].media)} ★</p>
        </Bloco>
      ) : null}
      {recordes.map((r) => (
        <Bloco key={r.rotulo} rotulo={r.rotulo}>
          <Link href={href(r.l)} className="flex gap-2.5">
            <CapaAuto livro={r.l.livro} className="h-[51px] w-[34px] flex-none rounded-[3px]" />
            <span className="min-w-0">
              <span className="line-clamp-2 font-revista text-[15px] leading-tight text-ameixa">{r.l.livro.titulo}</span>
              <span className={`block ${detalhe}`}>{r.valor}</span>
            </span>
          </Link>
        </Bloco>
      ))}
      {recados.length || encontros ? (
        <Bloco rotulo="a nossa conversa" largo>
          <p className="flex text-center">
            {([[recados.length, recados.length === 1 ? "recado" : "recados"], [reacoes.length, reacoes.length === 1 ? "reação" : "reações"], ...(emoji ? [[desenhoDaReacao(emoji), "o mais usado"] as const] : []), [encontros, encontros === 1 ? "encontro" : "encontros"]] as const).map(([n, r]) => (
              <span key={r} className="flex-1">
                <span className="block font-revista text-[26px] text-bordo">{n}</span>
                <span className="block text-[11px] text-cinza">{r}</span>
              </span>
            ))}
          </p>
        </Bloco>
      ) : null}
      {maisCheio > 1 ? (
        <Bloco rotulo="mês mais cheio">
          <p className={grande}>{MESES[porMes.indexOf(maisCheio)]}</p>
          <div aria-hidden className="mt-2 flex h-9 items-end gap-[3px]">
            {porMes.map((q, m) => <span key={m} style={{ height: q ? `${(q / maisCheio) * 100}%` : 2 }} className={`flex-1 rounded-[2px] ${q === maisCheio ? "bg-bordo" : q ? "bg-bordo/40" : "bg-linha"}`} />)}
          </div>
        </Bloco>
      ) : null}
      {genero && genero[1] > 1 ? (
        <Bloco rotulo="gênero mais lido">
          <p className={grande}>{genero[0]}</p>
          <p className={detalhe}>{genero[1]} de {lidos.length} livros</p>
        </Bloco>
      ) : null}
      {lugares.size ? (
        <Bloco rotulo="por onde andamos" largo>
          <p className="flex flex-wrap gap-1.5">
            {[...lugares].sort((a, b) => b[1] - a[1]).map(([p, q]) => <span key={p} className="rounded-pill border border-linha px-3 py-1 text-[12px] text-bordo">{p} {q}</span>)}
          </p>
        </Bloco>
      ) : null}
    </div>
  );
}
