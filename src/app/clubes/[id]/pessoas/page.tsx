"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useMemo, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ranking, useDadosDoClube, type LinhaRanking } from "@/components/clube/Conquistas";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { DesenhoDoPremio } from "@/components/clube/DesenhoDoPremio";
import { extrasDosPremios, premiosDe } from "@/components/clube/premios";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, linkDeConvite, mudarPapel, novoCodigo, tirarMembro, type Membro } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

function Convite() {
  const { clube, organizo, recarregar } = useClube();
  const [copiado, setCopiado] = useState(false);
  const vencido = conviteVencido(clube);
  async function compartilhar() {
    const url = linkDeConvite(clube.codigo);
    const texto = `Vem ler com a gente no ${clube.nome}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: clube.nome, text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2500);
      }
    } catch {
      /* a pessoa fechou o compartilhar */
    }
  }
  return (
    <section className="rounded-2xl border border-linha bg-creme-quente p-5">
      <p className="font-revista text-[20px] text-ameixa">Chamar alguém</p>
      {vencido ? (
        <>
          <p className="mt-1 text-[13px] text-cinza">O convite venceu.</p>
          {organizo ? (
            <button
              type="button"
              onClick={async () => {
                await novoCodigo(clube.id).catch(() => {});
                recarregar();
              }}
              className="mt-3 min-h-11 w-full rounded-pill bg-bordo text-[14px] font-semibold text-creme"
            >
              Gerar convite novo
            </button>
          ) : null}
        </>
      ) : (
        <>
          <p className="mt-1 text-[13px] text-cinza">Mande o link ou passe o código.</p>
          <p className="mt-3 rounded-xl bg-creme py-3 text-center font-mono text-[22px] tracking-[.3em] text-bordo" aria-label={`Código ${clube.codigo}`}>
            {clube.codigo}
          </p>
          <button type="button" onClick={compartilhar} className="mt-3 min-h-11 w-full rounded-pill bg-bordo text-[14px] font-semibold text-creme">
            {copiado ? "Link copiado" : "Compartilhar convite"}
          </button>
        </>
      )}
    </section>
  );
}

function Pessoa({ m, linha }: { m: Membro; linha?: LinhaRanking }) {
  const { clube, progresso, lendo, eu, organizo, recarregar } = useClube();
  const [aberto, setAberto] = useState(false);
  const p = progresso.find((x) => x.usuario_id === m.usuario_id);
  const total = lendo?.livro.paginas;
  const status = !lendo
    ? null
    : p?.status === "terminei"
      ? "terminou"
      : p?.numero
        ? total
          ? `lendo: ${Math.min(100, Math.round((p.numero / total) * 100))}%`
          : `lendo: pág. ${p.numero}`
        : "não começou";
  const cargo = m.papel === "membro" ? null : m.papel === "moderadora" ? "Moderação" : "Organiza";
  const resumo = [status, linha?.leituras ? `${linha.leituras} ${linha.leituras === 1 ? "livro" : "livros"}` : null, linha?.fichas ? `${linha.fichas} ${linha.fichas === 1 ? "ficha" : "fichas"}` : null].filter(Boolean).join(" · ");
  const podeMexer = organizo && m.usuario_id !== eu && m.usuario_id !== clube.criado_por;
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <Avatar pessoa={m.pessoa} tamanho={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-tinta">
            {m.usuario_id === eu ? "Você" : m.pessoa.nome || m.pessoa.usuario || "Alguém"}
            {cargo ? <span className="ml-2 rounded-pill bg-rosa-fundo px-2 py-0.5 text-[11px] font-semibold text-bordo">{cargo}</span> : null}
          </p>
          {resumo ? <p className="truncate text-[12px] text-cinza">{resumo}</p> : null}
        </div>
        {podeMexer ? (
          <button
            type="button"
            aria-expanded={aberto}
            aria-label={`Opções para ${nomeCurto(m.pessoa.nome) || "esta pessoa"}`}
            onClick={() => setAberto(!aberto)}
            className="grid size-10 place-items-center rounded-full text-bordo"
          >
            ⋯
          </button>
        ) : null}
      </div>
      {aberto ? (
        <div className="mt-2 ml-[52px] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              await mudarPapel(clube.id, m.usuario_id, m.papel === "membro" ? "organizadora" : "membro").catch(() => {});
              setAberto(false);
              recarregar();
            }}
            className="min-h-10 rounded-pill border border-bordo/40 px-4 text-[13px] font-semibold text-bordo"
          >
            {m.papel === "membro" ? "Pode organizar" : "Tirar da organização"}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm(`Tirar ${nomeCurto(m.pessoa.nome) || "esta pessoa"} do clube?`)) return;
              await tirarMembro(clube.id, m.usuario_id).catch(() => {});
              recarregar();
            }}
            className="min-h-10 rounded-pill px-4 text-[13px] font-semibold text-erro"
          >
            Tirar do clube
          </button>
        </div>
      ) : null}
    </li>
  );
}

export default function PessoasPage() {
  const { clube, membros, livros, eu } = useClube();
  const d = useDadosDoClube();
  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(() => new Date().getFullYear());
  const disputa = membros.length > 1;
  const linhas = useMemo(() => (d ? ranking(membros, livros, d, ano) : []), [d, membros, livros, ano]);
  const extras = useConsulta(() => (disputa ? extrasDosPremios(clube.id, membros, livros, ano) : Promise.resolve(null)), [clube.id, membros.length, livros.length, ano, disputa]);
  const premios = useMemo(() => (d && disputa && extras.dados ? premiosDe(membros, livros, d, extras.dados, ano) : []), [d, disputa, extras.dados, membros, livros, ano]);
  // eu primeiro, depois quem organiza
  const ordem = [...membros].sort(
    (a, b) =>
      Number(b.usuario_id === eu) - Number(a.usuario_id === eu) ||
      Number(b.papel !== "membro") - Number(a.papel !== "membro") ||
      a.entrou_em.localeCompare(b.entrou_em),
  );
  const nome = (m: Membro) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém");
  return (
    <div className="px-6 pt-5 pb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 lg:px-0">
      <div>
        <div className="flex items-center justify-between gap-3">
          <Titulo>
            quem está no clube <span className="text-[15px] text-cinza">· {membros.length}</span>
          </Titulo>
          {disputa ? <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} /> : null}
        </div>
        <ul className="mt-1 divide-y divide-linha">
          {ordem.map((m) => (
            <Pessoa key={m.usuario_id} m={m} linha={disputa ? linhas.find((l) => l.m.usuario_id === m.usuario_id) : undefined} />
          ))}
        </ul>
        {premios.length ? (
          <>
            <Titulo className="mt-7">{ano === null ? "prêmios do clube" : `prêmios de ${ano}`}</Titulo>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {premios.map((p) => (
                <li key={p.id} className="flex flex-col items-center rounded-2xl border border-linha bg-creme-quente px-3 py-4 text-center">
                  <DesenhoDoPremio id={p.id} className="size-20" />
                  <p className="mt-2.5 font-revista text-[19px] leading-tight text-bordo italic">{p.nome}</p>
                  <p className="text-[12px] text-cinza">{p.porque}</p>
                  <p className="mt-2 flex -space-x-2">
                    {p.quem.slice(0, 3).map((m) => (
                      <Avatar key={m.usuario_id} pessoa={m.pessoa} tamanho={28} />
                    ))}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-tinta">{p.quem.length > 2 ? `${nome(p.quem[0])} e +${p.quem.length - 1}` : p.quem.map(nome).join(" e ")}</p>
                  <p className="text-[12px] text-cinza">{p.detalhe}</p>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <div className="mt-7 lg:sticky lg:top-[calc(var(--topo)+16px)] lg:mt-0">
        <Convite />
      </div>
    </div>
  );
}
