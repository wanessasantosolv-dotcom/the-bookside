"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { CapaLivro } from "@/components/CapaLivro";
import { paletaDe, type IdCor } from "@/components/compartilhar/paletas";
import { useHidratado } from "@/components/PerfilHidratacao";
import { contar, Estrela } from "@/components/numeros/jornada/Pecas";
import { Voltar } from "@/components/Voltar";
import { corDoLivro } from "@/lib/cores";
import { estadoDaEdicao, lerChave, livrosDoMes, mesesComLeitura, MESES, chaveDoMes } from "@/lib/journal";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const CORES: IdCor[] = ["azul", "oliva", "areia", "amarelo"];

/** as retrospectivas: a do ano em destaque e as dos meses */
function Colecao() {
  const livros = usePerfil((s) => s.livros);
  const edicoes = usePerfil((s) => s.edicoes);
  const escuro = useModoEscuro();
  const atual = new Date().getFullYear();
  const chaveAtual = chaveDoMes(atual, new Date().getMonth());
  const meses = useMemo(() => [...new Set([chaveAtual, ...mesesComLeitura(livros), ...Object.keys(edicoes ?? {}).filter(m => lerChave(m) && m <= chaveAtual)])].sort().reverse(), [livros, edicoes, chaveAtual]);
  const anos = useMemo(() => [...new Set([atual, ...meses.map(m => Number(m.slice(0, 4))), ...livros.flatMap(l => [l.lidoEm, ...(l.releituras ?? []).map(r => r.lidoEm)].flatMap(d => d ? [Number(d.slice(0, 4))] : []))])].filter(a => a >= 1900 && a <= atual).sort((a,b) => b-a), [meses, livros, atual]);
  const [ano, setAno] = useState(atual);
  useEffect(() => {
    const escolhido = Number(new URLSearchParams(window.location.search).get("ano"));
    if (anos.includes(escolhido)) setAno(escolhido);
  }, [anos]);
  const total = useMemo(() => concluidasNoAno(livros, ano).length, [livros, ano]);
  const doAno = meses.filter((m) => m.startsWith(String(ano)));

  const cartaz = (
    <>
      <span>
        <span className="block text-[64px] leading-[.9] font-medium tracking-[-.05em] lg:text-[96px]">{ano}</span>
        <span className="mt-3 block text-[16px]">{ano === atual ? "seu ano até agora" : "seu ano em livros"}</span>
      </span>
      <span className="flex items-end justify-between gap-4 text-[14px]">
        <span className="flex-none">{contar(total)}{ano === atual ? " até agora" : ""}</span>
        <span aria-hidden className="flex max-w-[200px] flex-wrap justify-end gap-1 text-[#f1dfa0]">{Array.from({ length: Math.min(30, total) }, (_, i) => <Estrela key={i} className="size-[14px]" />)}</span>
      </span>
      <span className="flex min-h-11 items-center justify-between rounded-full bg-[#f1dfa0] px-4 text-[14px] font-semibold text-[#75132c]">ver retrospectiva e criar story <span aria-hidden>→</span></span>
    </>
  );
  const classeCartaz = "inverso flex min-h-[236px] flex-col justify-between gap-6 rounded-lg bg-[#75132c] px-5 py-6 text-[#f6f0e5] lg:sticky lg:top-[calc(var(--topo)+32px)] lg:min-h-[420px] lg:p-8";

  return (
    <>
      <header className="mb-3 flex h-12 items-center justify-between gap-3">
        <Titulo nivel="tela">retrospectivas</Titulo>
        {anos.length > 1 ? (
          <select aria-label="Ano das retrospectivas" value={ano} onChange={(e) => setAno(Number(e.target.value))} className="h-11 bg-creme text-[16px] font-semibold text-bordo lg:bg-jornal">
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        ) : null}
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <Link href={`/retrospectivas/${ano}`} className={classeCartaz}>{cartaz}</Link>
        <section aria-labelledby="t-meses">
          <Titulo id="t-meses" className="mb-3">mês a mês</Titulo>
          {doAno.length ? (
            <ul className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
              {doAno.map((chave) => {
                const { mes } = lerChave(chave)!;
                const previa = estadoDaEdicao(chave) === "previa";
                // a edição fechada fica como foi guardada
                const todos = (!previa && edicoes?.[chave]?.livros) || livrosDoMes(livros, chave);
                const lidos = todos.filter((l) => l.concluido);
                const capas = (lidos.length ? lidos : todos).slice(0, 4);
                const pal = paletaDe(CORES[mes % CORES.length], escuro ? "escuro" : "claro");
                return (
                  <li key={chave}>
                    <Link href={`/retrospectivas/${chave}`} className="group flex h-[132px] flex-col justify-between overflow-hidden rounded-lg px-4 pt-3.5" style={{ background: pal.fundo, color: pal.texto }}>
                      <span>
                        <span className="block text-[19px] leading-tight font-semibold">{MESES[mes].toLowerCase()}</span>
                        <span className="text-[13px]">{lidos.length ? contar(lidos.length) : todos.length ? `${todos.length} em andamento` : "sem leituras"}{previa ? ", prévia" : ""}</span>
                      </span>
                      <span className="-mb-5 flex transition-transform group-hover:-translate-y-1 motion-reduce:transition-none">
                        {capas.map((l, i) => <CapaLivro key={`${l.id}-${i}`} titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={`w-12 ${i ? "-ml-4" : ""}`} />)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[15px] leading-relaxed text-cinza">Nenhuma leitura registrada nos meses deste ano.</p>
          )}
        </section>
      </div>
    </>
  );
}

export default function RetrospectivasPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="jornada">
      <div className="flex flex-1 flex-col font-sans lg:bg-jornal">
        <div className="largura-app mx-auto w-full max-w-[1180px] px-5 pt-1 pb-24 lg:px-12 lg:pt-6 lg:pb-16">
          <Voltar padrao="/numeros" rotulo="jornada" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
          {hidratado ? <Colecao /> : null}
        </div>
      </div>
    </AppShell>
  );
}
