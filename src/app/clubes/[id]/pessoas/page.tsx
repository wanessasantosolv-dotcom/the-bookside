"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, linkDeConvite, mudarPapel, novoCodigo, tirarMembro, type Membro } from "@/lib/clubes";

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

function Pessoa({ m }: { m: Membro }) {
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
          ? `${Math.min(100, Math.round((p.numero / total) * 100))}%`
          : `pág. ${p.numero}`
        : "não começou";
  const cargo = m.papel === "membro" ? null : m.papel === "moderadora" ? "Moderação" : "Organiza";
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
          {status ? (
            <p className="truncate text-[12px] text-cinza">
              {lendo?.livro.titulo}: {status}
            </p>
          ) : null}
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
  const { membros, eu } = useClube();
  const ordem = [...membros].sort(
    (a, b) =>
      Number(b.usuario_id === eu) - Number(a.usuario_id === eu) ||
      Number(b.papel !== "membro") - Number(a.papel !== "membro") ||
      a.entrou_em.localeCompare(b.entrou_em),
  );
  return (
    <div className="px-6 pt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 lg:px-0">
      <div className="lg:order-2 lg:sticky lg:top-[calc(var(--topo)+16px)]">
        <Convite />
      </div>
      <div className="lg:order-1">
      <Titulo className="mt-7 lg:mt-0">
        quem está no clube <span className="text-[15px] text-cinza">· {membros.length}</span>
      </Titulo>
      <ul className="mt-1 divide-y divide-linha">
        {ordem.map((m) => (
          <Pessoa key={m.usuario_id} m={m} />
        ))}
      </ul>
      </div>
    </div>
  );
}
