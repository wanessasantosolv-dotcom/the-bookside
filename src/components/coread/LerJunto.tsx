"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { FileiraLeituras } from "./FileiraLeituras";
import Link from "next/link";
import { useState } from "react";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { ErroOuFalta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { aceitarConvite, minhasLeiturasJuntas, recadosGuardados, recadosRecentes, recusarConvite, vistoEm } from "@/lib/lerjunto";
import { convitesPendentes, nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { recontarNovidades } from "@/components/social/AvisoNovidades";
import { Ceu, NOITE, SeloDoCeu } from "./Ceu";
import { useCompartilharConvite } from "./Convite";
import { encerrada, naLeitura, pctDe, totalDe, type Coread } from "./calculos";

/*
 * A tela das leituras a dois: cada uma é um céu com a constelação de quem lê;
 * recados à frente viram cartas, convites viram cartões de embarque e
 * leituras guardadas viram selos.
 */

const lista = (n: string[]) => (n.length < 2 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} e ${n.at(-1)}`);
const botao = "inline-flex min-h-10 items-center justify-center rounded-full px-4 text-[13px] font-semibold";

function Envelope() {
  return (
    <svg aria-hidden viewBox="0 0 70 50" className="w-[62px] flex-none">
      <rect width="70" height="50" rx="6" fill="#f1dfa0" />
      <path d="M0 3l35 24 35-24" fill="none" stroke={NOITE} strokeOpacity=".3" />
      <circle cx="35" cy="28" r="12" fill={NOITE} />
      <polygon points="35,21 36.7,24.6 40.7,23.7 38.9,27.4 42.1,29.9 38.1,30.8 38.1,34.9 35,32.3 31.9,34.9 31.9,30.8 27.9,29.9 31.1,27.4 29.3,23.7 33.3,24.6" fill="#f1dfa0" />
    </svg>
  );
}

type Guardado = { pagina: number; quantas: number };

function Andamento({ l, eu, guardados, novos }: { l: Coread; eu: string; guardados: Guardado[]; novos: number }) {
  const total = totalDe(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const outras = naLeitura(l).filter((p) => p.usuario_id !== eu);
  const nomes = outras.map((p) => nomeDe(p.pessoa).split(" ")[0]);
  const diferenca = outras.length === 1 ? outras[0].pagina - minha.pagina : null;
  const onde =
    diferenca === null ? "" : diferenca === 0 ? " · vocês estão na mesma página" : diferenca > 0 ? ` · está ${diferenca} ${diferenca === 1 ? "página" : "páginas"} na frente` : ` · você está ${-diferenca} ${diferenca === -1 ? "página" : "páginas"} na frente`;
  const carta = [...guardados].sort((a, b) => a.pagina - b.pagina)[0];
  const quantas = guardados.reduce((s, g) => s + g.quantas, 0);
  const href = `/co-read/${l.id}`;
  return (
    <li className="overflow-hidden rounded-[20px] text-[#f6f0e5]" style={{ background: NOITE }}>
      <Link href={href} className="block px-1 pt-4">
        <span className="block px-4">
          <span className="line-clamp-2 font-revista text-[22px] leading-tight italic">{l.nome || l.livro.titulo}</span>
          <span className="mt-1 block text-[12px] text-[#e9a9b8]">
            com {lista(nomes)}
            {onde}
            {novos ? ` · ${novos} ${novos === 1 ? "recado novo" : "recados novos"}` : ""}
          </span>
        </span>
        <Ceu semente={l.id} pessoas={[{ nome: "você", pct: pctDe(minha, total) }, ...outras.map((p, i) => ({ nome: nomes[i], pct: pctDe(p, total) }))]} />
      </Link>
      {carta ? (
        <div className="mx-2.5 mb-2.5 flex flex-wrap items-center gap-3 rounded-[14px] bg-creme-quente p-3 text-tinta">
          <Envelope />
          <div className="min-w-[180px] flex-1">
            <p className="font-revista text-[17px] leading-snug text-bordo italic">{outras.length === 1 ? `de ${nomes[0]}, pra você` : "um recado pra você"}</p>
            <p className="text-[12.5px] text-cinza">
              acende quando você chegar na pág. {carta.pagina}
              {quantas > 1 ? ` · mais ${quantas - 1} à frente` : ""}
            </p>
          </div>
          <Link href={href} className={`${botao} ml-auto bg-bordo text-creme`}>marcar pág.</Link>
        </div>
      ) : (
        <div className="flex justify-end px-3 pb-3">
          <Link href={href} className={`${botao} gap-1.5 bg-[#f6f0e5] text-[#2c1f3d]`}>
            <Estrela className="size-3" />
            marcar pág.
          </Link>
        </div>
      )}
    </li>
  );
}

function quemChamou(l: Coread, eu: string) {
  const m = l.pessoas.find((p) => p.usuario_id === eu);
  const p = l.pessoas.find((x) => x.usuario_id === (m?.convidada_por ?? l.criado_por))?.pessoa;
  return p ? nomeDe(p).split(" ")[0] : "alguém";
}

/** o convite é um cartão de embarque noturno: destino é o livro, o canhoto é a ação */
function Embarque({ href, de, para, livro, nota, children }: { href?: string; de: string; para: string; livro: string; nota: string; children: React.ReactNode }) {
  const furo = "absolute -top-2 size-4 rounded-full bg-creme";
  const corpo = (
    <>
      <p className="flex items-center justify-between gap-2 text-[11px] tracking-wide text-[#e9a9b8]">
        <span>cartão de embarque</span>
        <span>ler junto</span>
      </p>
      <p className="mt-2.5 flex items-center gap-2 text-[15px] font-bold">
        <span className="max-w-[38%] truncate">{de}</span>
        <Estrela className="size-3.5 flex-none text-[#f1dfa0]" />
        <span aria-hidden className="flex-1 border-t-[1.5px] border-dashed border-[#f6f0e5]/35" />
        <Estrela className="size-3.5 flex-none text-[#f1dfa0] opacity-40" />
        <span className="max-w-[38%] truncate">{para}</span>
      </p>
      <p className="mt-3 text-[11px] opacity-60">destino</p>
      <p className="line-clamp-2 font-revista text-[21px] leading-tight italic">{livro}</p>
    </>
  );
  return (
    <li className="overflow-hidden rounded-[20px] text-[#f6f0e5]" style={{ background: NOITE }}>
      {href ? <Link href={href} className="block px-4 pt-4 pb-3">{corpo}</Link> : <div className="px-4 pt-4 pb-3">{corpo}</div>}
      <div aria-hidden className="relative border-t-[1.5px] border-dashed border-[#f6f0e5]/35">
        <span className={`${furo} -left-2`} />
        <span className={`${furo} -right-2`} />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <p className="min-w-[130px] flex-1 text-[12.5px] opacity-75">{nota}</p>
        <span className="ml-auto flex gap-1">{children}</span>
      </div>
    </li>
  );
}

const canhoto = `${botao} gap-1.5 bg-[#f1dfa0] text-[#2c1f3d] disabled:opacity-50`;

/** quem criou e ainda está só */
function ACaminho({ l, eu }: { l: Coread; eu: string }) {
  const { copiado, compartilhar, painel } = useCompartilharConvite(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const chamada = l.pessoas.find((p) => p.estado === "convidada");
  return (
    <Embarque
      href={`/co-read/${l.id}`}
      de="você"
      para={chamada?.pessoa ? nomeDe(chamada.pessoa).split(" ")[0] : "quem?"}
      livro={l.nome || l.livro.titulo}
      nota={`${chamada ? "esperando embarcar" : "convide mais leitores"} · você em ${pctDe(minha, totalDe(l))}%`}
    >
      <button type="button" onClick={compartilhar} className={canhoto}>
        <Estrela className="size-3" />
        {copiado ? "copiado" : chamada ? "reenviar" : "convidar"}
      </button>
      {painel}
    </Embarque>
  );
}

function Recebido({ l, quem, depois }: { l: Coread; quem: string; depois: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function responder(sim: boolean) {
    setOcupado(true);
    setErro(false);
    try {
      await (sim ? aceitarConvite(l.id) : recusarConvite(l.id));
      depois();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <Embarque de={quem} para="você" livro={l.nome || l.livro.titulo} nota={erro ? "não deu certo. tente de novo." : `${quem} te chamou pra ler`}>
      <button type="button" disabled={ocupado} onClick={() => responder(false)} className={`${botao} opacity-75`}>agora não</button>
      <button type="button" disabled={ocupado} onClick={() => responder(true)} className={canhoto}>
        <Estrela className="size-3" />
        aceitar
      </button>
    </Embarque>
  );
}

/** o convite também aparece no início, para não depender de abrir a comunidade */
export function ConvitesDoInicio({ className = "", horizontal = false }: { className?: string; horizontal?: boolean }) {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    if (!(await convitesPendentes()).length) return [];
    return (await minhasLeiturasJuntas()) as Coread[];
  }, [eu]);
  const chamados = (consulta.dados ?? []).filter((l) => !encerrada(l) && l.pessoas.some((p) => p.usuario_id === eu && p.estado === "convidada"));
  if (!chamados.length) return null;
  const depois = () => {
    consulta.recarregar();
    void recontarNovidades();
  };
  if (horizontal) return <FileiraLeituras label="Convites para ler junto" quantidade={chamados.length} className={className}>
    {chamados.map((l) => <Recebido key={l.id} l={l} quem={quemChamou(l, eu!)} depois={depois} />)}
  </FileiraLeituras>;
  return (
    <ul aria-label="convites para ler junto" className={`grid gap-3 ${className}`}>
      {chamados.map((l) => <Recebido key={l.id} l={l} quem={quemChamou(l, eu!)} depois={depois} />)}
    </ul>
  );
}

export function LerJunto({ semTitulo = false, aoMudar }: { semTitulo?: boolean; aoMudar?: () => void }) {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const todas = (await minhasLeiturasJuntas()) as Coread[];
    const abertas = todas.filter((l) => !encerrada(l));
    const [guardados, recados] = await Promise.all([
      Promise.all(abertas.map(async (l) => [l.id, await recadosGuardados(l.id).catch(() => [])] as const)),
      recadosRecentes(abertas.map((l) => l.id)).catch(() => []),
    ]);
    return { todas, guardados: new Map(guardados), recados };
  }, [eu]);

  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const dados = consulta.dados;
  const minhas = (dados?.todas ?? []).filter((l) => l.pessoas.some((p) => p.usuario_id === eu));
  const estado = (l: Coread) => l.pessoas.find((p) => p.usuario_id === eu)!.estado;
  const recebidos = minhas.filter((l) => estado(l) === "convidada" && !encerrada(l));
  const abertas = minhas.filter((l) => estado(l) !== "convidada" && !encerrada(l));
  const acompanhadas = abertas.filter((l) => naLeitura(l).length > 1);
  const sozinhas = abertas.filter((l) => naLeitura(l).length <= 1);
  const guardadas = minhas.filter((l) => estado(l) !== "convidada" && encerrada(l));
  const depois = () => {
    consulta.recarregar();
    aoMudar?.();
  };
  const novos = (id: string) => {
    const visto = vistoEm(id);
    return (dados?.recados ?? []).filter((m) => m.leitura_id === id && m.autor !== eu && (!visto || m.criado_em > visto)).length;
  };
  return (
    <section aria-label="ler junto">
      {semTitulo ? null : (
        <div className="mb-3 flex items-center justify-between gap-3">
          <Titulo>ler junto</Titulo>
          <Link href="/co-read/novo" className={`${botao} gap-1.5 bg-bordo text-creme`}>
            <Estrela className="size-3" />
            nova leitura
          </Link>
        </div>
      )}
      {!dados || !eu ? (
        <Carregamento texto="buscando suas leituras…" />
      ) : (
        <>
          {recebidos.length || sozinhas.length ? (
            <ul className="mb-3 grid gap-3 lg:grid-cols-2">
              {recebidos.map((l) => <Recebido key={l.id} l={l} quem={quemChamou(l, eu!)} depois={depois} />)}
              {sozinhas.map((l) => <ACaminho key={l.id} l={l} eu={eu} />)}
            </ul>
          ) : null}
          {acompanhadas.length ? (
            <ul className="grid items-start gap-3 lg:grid-cols-2">
              {acompanhadas.map((l) => <Andamento key={l.id} l={l} eu={eu} guardados={dados.guardados.get(l.id) ?? []} novos={novos(l.id)} />)}
            </ul>
          ) : !abertas.length && !recebidos.length ? (
            <div className="rounded-[20px] px-6 py-7 text-center text-[#f6f0e5]" style={{ background: NOITE }}>
              <p aria-hidden className="flex justify-center gap-6 text-[#f1dfa0]">
                <Estrela className="size-4 translate-y-3 opacity-40" />
                <Estrela className="size-7" />
                <Estrela className="size-4 translate-y-1 opacity-40" />
              </p>
              <p className="mt-3 font-revista text-[22px] italic">o céu está esperando</p>
              <p className="mt-1 text-[13px] opacity-75">chame alguém e acendam a primeira constelação.</p>
              <Link href="/co-read/novo" className={`${botao} mt-4 bg-[#f1dfa0] text-[#2c1f3d]`}>ler com amigos</Link>
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-dashed border-cinza/35 pt-4">
            <Link href="/co-read?aba=nossas" className="flex min-w-0 flex-1 items-center gap-3">
              <span aria-hidden className="flex flex-none gap-2">
                {guardadas.length ? (
                  guardadas.slice(0, 3).map((l, i) => <SeloDoCeu key={l.id} semente={l.id} cor={i % 2 ? "#75132c" : NOITE} className="w-[46px]" />)
                ) : (
                  <span className="grid h-[54px] w-[46px] place-items-center rounded-[3px] border-[1.5px] border-dashed border-cinza/45 text-cinza/50"><Estrela className="size-4" /></span>
                )}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-revista text-[16px] text-bordo italic">o nosso céu</span>
                <span className="mt-0.5 block text-[12.5px] text-cinza">
                  {guardadas.length ? `${guardadas.length} ${guardadas.length === 1 ? "leitura guardada" : "leituras guardadas"} →` : "cada leitura terminada vira um selo"}
                </span>
              </span>
            </Link>
            <Link href="/co-read?aba=convites" className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo">tenho um código</Link>
          </div>
        </>
      )}
    </section>
  );
}
