"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { editarClube, modoDe, modosDeEscolha, organiza, tirarMembro } from "@/lib/clubes";
import { temas } from "@/lib/dados";
import { useMeuId } from "@/lib/social";

/**
 * Configurar clube: um lugar só para tudo o que se ajusta no clube.
 * Aparência rápida (tema) aqui mesmo; o resto leva aos editores de cada assunto.
 */
export default function ConfigurarClubePage() {
  const { clube, papel, recarregar } = useClube();
  const eu = useMeuId();
  const router = useRouter();
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const modera = papel === "moderadora";
  const cuida = organiza(papel);
  const base = `/clubes/${clube.id}`;
  const tema = temas.find((t) => t.id === clube.tema) ?? temas[0];
  const ano = String(new Date().getFullYear());
  const meta = Number((clube.metas as Record<string, number> | null | undefined)?.[ano]) || null;

  async function trocarTema(id: string) {
    setSalvando(id);
    setErro(null);
    try {
      await editarClube(clube.id, { tema: id });
      recarregar();
    } catch {
      setErro("Não foi possível salvar a aparência. Tente de novo.");
    } finally {
      setSalvando(null);
    }
  }

  async function sair() {
    if (!eu || !confirm(`Sair do clube ${clube.nome}?`)) return;
    await tirarMembro(clube.id, eu);
    router.push("/clubes");
  }

  const linha = "flex min-h-14 items-center justify-between gap-3 border-t border-linha text-[15px] text-ameixa hover:text-bordo";
  const valor = "text-[13px] text-cinza";

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pt-5 pb-12 sm:px-5 lg:px-0 lg:pt-6">
      <h1 className="font-revista text-[26px] leading-tight text-ameixa">Configurar clube</h1>

      {modera ? (
        <section aria-labelledby="t-aparencia" className="mt-5">
          <h2 id="t-aparencia" className="text-[15px] font-semibold text-ameixa">
            Aparência
          </h2>
          {/* prévia */}
          <div className="mt-2 flex h-24 items-end gap-3 overflow-hidden rounded-[16px] p-3" style={{ background: tema.fundo, color: tema.texto }}>
            {clube.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clube.foto} alt="" className="size-12 rounded-full border-2 object-cover" style={{ borderColor: tema.papel }} />
            ) : (
              <span className="grid size-12 place-items-center rounded-full font-revista text-[22px] italic" style={{ background: tema.papel, color: tema.destaque }}>
                {clube.nome.charAt(0).toLowerCase()}
              </span>
            )}
            <span className="pb-1 font-revista text-[19px] leading-tight">{clube.nome}</span>
          </div>
          <div role="radiogroup" aria-label="Tema do clube" className="mt-3 flex flex-wrap gap-2.5">
            {temas.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={tema.id === t.id}
                aria-label={t.nome}
                title={t.nome}
                disabled={!!salvando}
                onClick={() => trocarTema(t.id)}
                className={`relative size-10 rounded-full ${tema.id === t.id ? "outline-2 outline-offset-2 outline-ameixa" : ""}`}
                style={{ background: `linear-gradient(135deg, ${t.fundo} 55%, ${t.destaque} 55%)` }}
              >
                {salvando === t.id ? <span className="absolute inset-0 animate-pulse rounded-full bg-creme/50" /> : null}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-cinza">Tema: {tema.nome}. A identidade completa (cores próprias, padrões, emblema e textos) fica em Personalizar identidade.</p>
          {erro ? (
            <p role="alert" className="mt-2 text-[13px] font-semibold text-erro">
              {erro}
            </p>
          ) : null}
        </section>
      ) : null}

      <nav aria-label="Ajustes do clube" className="mt-6 border-b border-linha">
        {modera ? (
          <>
            <Link href={`${base}/studio`} className={linha}>
              Personalizar identidade <span className={valor}>Cores, padrão e emblema ›</span>
            </Link>
            <Link href={`${base}/editar`} className={linha}>
              Nome, descrição, foto e capa <span className={valor}>›</span>
            </Link>
            <Link href={`${base}/editar`} className={linha}>
              Como escolhemos livros <span className={`${valor} first-letter:uppercase`}>{modosDeEscolha.find((m) => m.id === modoDe(clube))?.nome} ›</span>
            </Link>
          </>
        ) : (
          <p className="flex min-h-14 items-center justify-between gap-3 border-t border-linha text-[15px] text-ameixa">
            Como escolhemos livros <span className={`${valor} first-letter:uppercase`}>{modosDeEscolha.find((m) => m.id === modoDe(clube))?.nome}</span>
          </p>
        )}
        <Link href={`${base}/jornada`} className={linha}>
          Meta do ano <span className={valor}>{meta ? `${meta} livros` : "Definir"} ›</span>
        </Link>
        <Link href={`${base}/convidar`} className={linha}>
          Convidar pessoas <span className={valor}>›</span>
        </Link>
        <Link href={`${base}/membros`} className={linha}>
          Membros e cargos <span className={valor}>›</span>
        </Link>
        {cuida ? (
          <Link href={`${base}/importar`} className={linha}>
            Importar histórico de leituras <span className={valor}>›</span>
          </Link>
        ) : null}
        <button type="button" onClick={sair} className={`${linha} w-full text-left text-erro`}>
          Sair do clube
        </button>
      </nav>
      {modera ? <p className="mt-3 text-[12px] text-cinza">Para apagar o clube, use Nome, descrição, foto e capa.</p> : null}
    </div>
  );
}
