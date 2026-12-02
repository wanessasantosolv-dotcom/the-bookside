"use client";

import Link from "next/link";
import {RegrasDoClube} from "@/components/clube/RegrasDoClube";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { editarClube, modoDe, modosDeEscolha, organiza, tirarMembro } from "@/lib/clubes";
import { temas } from "@/lib/dados";
import { SeletorDeTemas } from "@/components/perfil/SeletorDeTemas";
import { useModoEscuro } from "@/components/Aparencia";
import { TEMAS_APP, temaApp, bannerDoTema } from "@/lib/temas";
import { lerIdentidade } from "@/lib/identidade";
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
  const modoEscuro = useModoEscuro();
  const [previaEscura, setPreviaEscura] = useState<boolean | null>(null);
  const escuro = previaEscura ?? modoEscuro;
  const ident = lerIdentidade(clube.identidade);
  const atual = ident ? temaApp(ident.tema) : temaApp(clube.tema ?? "the-original");
  const selecionado = temaApp(salvando) ?? atual;
  const tema = selecionado ?? TEMAS_APP[0];
  const v = escuro ? tema.escuro : tema.claro;
  const legado = !atual ? (ident ? "identidade do ateliê" : temas.find((t) => t.id === clube.tema)?.nome) : null;
  const ano = String(new Date().getFullYear());
  const meta = Number((clube.metas as Record<string, number> | null | undefined)?.[ano]) || null;

  async function trocarTema(id: string) {
    if (salvando || !temaApp(id)) return;
    if (ident && ident.modo !== "tema" && !confirm("Aplicar as cores deste tema no lugar das cores personalizadas? A foto, capa, emblema e demais ajustes serão mantidos.")) return;
    setSalvando(id);
    setErro(null);
    try {
      const anterior = clube.identidade && typeof clube.identidade === "object" ? clube.identidade : {};
      await editarClube(clube.id, { tema: id, identidade: { ...anterior, v: 1, tema: id, modo: "tema", simples: undefined, cores: undefined } });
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
          <div role="group" aria-label="Modo da prévia" className="mt-3 flex max-w-[260px] gap-1 rounded-lg bg-papel p-1">
            {([[false, "Prévia clara"], [true, "Prévia escura"]] as const).map(([modo, nome]) => (
              <button key={nome} type="button" aria-pressed={escuro === modo} onClick={() => setPreviaEscura(modo)} className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold ${escuro === modo ? "bg-creme-quente text-bordo shadow-sm" : "text-cinza"}`}>{nome}</button>
            ))}
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border" style={{ background: v.fundo, color: v.texto, borderColor: v.borda }}>
            <div className="h-20 bg-cover bg-center" style={{ background: clube.capa ? `center / cover no-repeat url("${clube.capa}")` : bannerDoTema(tema, v) }} />
            <div className="flex items-start gap-3 px-3 pt-2 pb-4">
              {clube.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={clube.foto} alt="" className="relative -mt-7 size-12 shrink-0 rounded-full border-2 object-cover" style={{ borderColor: v.fundo }} />
              ) : (
                <span className="relative -mt-7 grid size-12 shrink-0 place-items-center rounded-full border-2 font-revista text-xl" style={{ borderColor: v.fundo, background: v.superficie, color: v.primaria }}>{clube.nome.charAt(0).toLowerCase()}</span>
              )}
              <div className="min-w-0 flex-1"><p className="truncate font-revista text-lg leading-tight" style={{ color: v.primaria }}>{clube.nome}</p><p className="mt-1 text-xs" style={{ color: v.texto }}>Prévia do tema {tema.nome.replace(/\.$/, "")}</p></div>
            </div>
          </div>
          <fieldset disabled={!!salvando} className="mt-3 min-w-0 disabled:opacity-70">
            <legend className="sr-only">Temas do clube</legend>
            <SeletorDeTemas valor={selecionado?.id} onChange={trocarTema} escuro={escuro} rotulo="Tema do clube" />
          </fieldset>
          <p aria-live="polite" className="mt-2 text-xs text-cinza">{salvando ? "Salvando tema…" : legado ? `Tema atual: ${legado}. Escolha um tema da coleção para atualizar.` : "O tema é aplicado somente a este clube. As imagens e os demais ajustes são mantidos."}</p>
          {erro ? (
            <p role="alert" className="mt-2 text-[13px] font-semibold text-erro">
              {erro}
            </p>
          ) : null}
        </section>
      ) : null}

      <RegrasDoClube/>
      <nav aria-label="Ajustes do clube" className="mt-6 border-b border-linha">
        {modera ? (
          <>
            <Link href={`${base}/studio`} className={linha}>
              Aparência do clube <span className={valor}>Tema e imagens ›</span>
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
