"use client";

import Link from "next/link";
import {CartaoConviteClube} from "@/components/clube/CartaoConviteClube";
import {ArteClube} from "@/components/clube/ArteClube";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import {
  botaoContorno,
  botaoPrincipal,
  Rodape,
  TopoForm,
} from "@/components/clube/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import {
  conviteVencido,
  linkDeConvite,
  novoCodigo,
  tirarMembro,
  organiza,
  cargos,
  mudarPapel,
  type Papel,
} from "@/lib/clubes";
import { nomeDe, useMeuId } from "@/lib/social";

function Convite() {
  const { clube, membros, papel, recarregar } = useClube();
  const eu = useMeuId();
  const novo = useSearchParams().get("novo") === "1";
  const [link, setLink] = useState("");
  const [copiado, setCopiado] = useState<"link" | "codigo" | null>(null);
  const [gerando, setGerando] = useState(false);
  const vencido = conviteVencido(clube);
  const vagas = clube.max_membros
    ? Math.max(0, clube.max_membros - membros.length)
    : null;

  const disponivel=!vencido&&vagas!==0&&!!clube.codigo;
  const [erroConvite,setErroConvite]=useState("");
  async function gerar() {
    if(gerando||(!vencido&&!confirm("Gerar um novo código? Os convites anteriores deixam de funcionar.")))return;
    setErroConvite("");setGerando(true);
    try {
      await novoCodigo(clube.id);
      recarregar();
    } catch {setErroConvite("Não foi possível renovar o convite.")} finally {
      setGerando(false);
    }
  }
  useEffect(() => setLink(linkDeConvite(clube.codigo)), [clube.codigo]);

  async function copiar(texto: string, qual: "link" | "codigo") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      /* sem permissão de copiar: a pessoa pode selecionar o texto */
    }
  }

  async function enviar() {
    if(!disponivel||!link)return;
    const texto = `você foi convidado para o clube ${clube.nome} no the bookside. código: ${clube.codigo}`;
    try {
      if (navigator.share)
        await navigator.share({ title: clube.nome, text: texto, url: link });
      else await copiar(`${texto}\n${link}`, "link");
    } catch {
      /* a pessoa cancelou */
    }
  }

  const [erroCargo, setErroCargo] = useState<string | null>(null);
  async function trocarCargo(id: string, nome: string, novo: Papel) {
    setErroCargo(null);
    try {
      await mudarPapel(clube.id, id, novo);
      recarregar();
    } catch (x) {
      const e = x as { message?: string; code?: string };
      setErroCargo(
        /moderadora/.test(e?.message ?? "")
          ? "o clube precisa de pelo menos uma pessoa na moderação. passe o cargo para outro membro antes."
          : e?.code === "PGRST202"
            ? "o banco do app precisa ser atualizado: rode de novo o arquivo supabase/social.sql no SQL Editor do Supabase."
            : `não foi possível mudar o cargo de ${nome} agora.`,
      );
    }
  }

  async function tirar(id: string, nome: string) {
    if (!confirm(`tirar ${nome} do clube?`)) return;
    setErroCargo(null);try{await tirarMembro(clube.id,id);recarregar()}catch{setErroCargo("Não foi possível remover este membro. Tente novamente.")}
  }

  const botao =
    "flex min-h-11 flex-1 items-center justify-center rounded-pill text-[13px] font-semibold";

  return (
    <div className="flex min-h-[70dvh] flex-col">
      <TopoForm
        voltar={{ href: `/clubes/${clube.id}`, r: clube.nome }}
        rotulo={novo ? "Etapa 4 de 4" : "Convidar"}
        titulo={novo ? "Quem vai ler com você?" : "Convites e membros"}
        frase={
          novo
            ? "Compartilhe o convite agora ou deixe para depois."
            : "Compartilhe um convite válido para que novos membros possam entrar."
        }
      />
      <div className="mt-6 space-y-6 px-6 lg:max-w-[960px] lg:px-0">{novo?<div className="flex items-center gap-4 rounded-xl bg-meta-suave p-3 sm:p-4"><ArteClube tipo="convite" className="h-20 w-24 shrink-0"/><div className="min-w-0"><p className="font-revista text-xl text-ameixa">Seu clube está criado</p><p className="mt-1 text-sm leading-relaxed text-cinza">Compartilhe o convite com quem vai ler com você ou entre agora para conhecer os primeiros passos.</p></div></div>:null}
        <div className="grid items-start gap-6 lg:grid-cols-2"><CartaoConviteClube link={link} disponivel={disponivel}/><div className="rounded-xl border border-linha bg-creme-quente p-4 lg:rounded-[4px] lg:border-fio lg:bg-transparent lg:p-5">
          <p className="text-[10px] font-semibold tracking-[.16em] text-cinza uppercase">
            link de convite
          </p>
          <p className="mt-2 rounded-md border border-linha bg-creme px-3 py-3 font-accent text-sm break-all italic text-cinza">
            {link || "…"}
          </p>
          <div className="mt-3 flex gap-2.5">
            <button
              type="button"
              disabled={!disponivel||!link} onClick={() => copiar(link, "link")}
              className={`${botao} bg-bordo text-creme`}
            >
              {copiado === "link" ? "link copiado" : "copiar link"}
            </button>
            <button
              type="button"
              disabled={!disponivel||!link} onClick={enviar}
              className={`${botao} border border-bordo text-bordo`}
            >
              enviar
            </button>
          </div>
          <p className="mt-4 text-[10px] font-semibold tracking-[.16em] text-cinza uppercase">
            ou o código
          </p>
          <button
            type="button"
            disabled={!disponivel} onClick={() => copiar(clube.codigo, "codigo")}
            aria-label={`código ${clube.codigo.split("").join(" ")}, tocar para copiar`}
            className="mt-2 flex gap-1.5"
          >
            {clube.codigo.split("").map((c, i) => (
              <span
                key={i}
                className="flex h-11 w-9 items-center justify-center rounded-md border border-linha bg-creme font-display text-xl font-semibold text-bordo"
              >
                {c}
              </span>
            ))}
          </button>
          <p className="mt-2 font-accent text-xs italic text-cinza">
            {copiado === "codigo"
              ? "código copiado"
              : "toque no código para copiar."}
          </p>
          <p
            className={`mt-3 text-xs ${vencido ? "font-semibold text-bordo" : "text-cinza"}`}
          >
            {vencido
              ? "este convite expirou."
              : clube.codigo_expira_em
                ? `vale até ${new Date(clube.codigo_expira_em).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
                : "sem prazo de validade"}
            {vagas !== null
              ? ` · ${vagas === 0 ? "sem vagas" : `${vagas} ${vagas === 1 ? "vaga" : "vagas"}`}`
              : ""}
          </p>
          {organiza(papel) ? (
            <button
              type="button"
              onClick={gerar}
              disabled={gerando}
              className="mt-2 min-h-9 text-xs font-semibold text-bordo underline underline-offset-4 disabled:opacity-50"
            >
              {gerando
                ? "gerando…"
                : vencido
                  ? "gerar novo convite"
                  : "gerar novo código (o atual deixa de valer)"}
            </button>
          ) : vencido ? (
            <p className="mt-1 text-xs text-cinza">
              peça para quem modera gerar um convite novo.
            </p>
          ) : null}
        </div>

        </div>{erroConvite?<p role="alert" className="text-sm text-bordo">{erroConvite}</p>:null}
        {!novo?<section id="gerenciar-membros" className="scroll-mt-28">
          <p className="text-[10px] font-semibold tracking-[.16em] text-bordo uppercase">
            membros · {membros.length}
          </p>
          <ul className="mt-2">
            {membros.map((m) => (
              <li
                key={m.usuario_id}
                className="flex items-center gap-3 border-t border-linha py-3 lg:border-fio"
              >
                <Link
                  href={
                    m.pessoa.usuario
                      ? `/u/${m.pessoa.usuario}`
                      : "#"
                  }
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <Avatar pessoa={m.pessoa} tamanho={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {m.usuario_id === eu ? "você" : nomeDe(m.pessoa)}
                    </span>
                    {m.pessoa.usuario ? (
                      <span className="block truncate text-xs text-cinza">
                        @{m.pessoa.usuario}
                      </span>
                    ) : null}
                  </span>
                </Link>
                {papel === "moderadora" ? (
                  <label className="flex-none">
                    <span className="sr-only">cargo de {nomeDe(m.pessoa)}</span>
                    <select
                      value={m.papel}
                      onChange={(e) =>
                        trocarCargo(
                          m.usuario_id,
                          nomeDe(m.pessoa),
                          e.target.value as Papel,
                        )
                      }
                      className="h-9 rounded-pill border border-bege bg-creme-quente px-3 text-xs font-semibold text-ameixa outline-none focus:border-bordo"
                    >
                      {cargos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span
                    className={`text-[10px] font-semibold tracking-[.12em] uppercase ${m.papel === "membro" ? "text-cinza" : "text-bordo"}`}
                  >
                    {m.papel}
                  </span>
                )}
                {m.usuario_id !== eu &&
                (papel === "moderadora" ||
                  (papel === "organizadora" && m.papel === "membro")) ? (
                  <button
                    type="button"
                    onClick={() => tirar(m.usuario_id, nomeDe(m.pessoa))}
                    className="min-h-9 px-1 text-xs text-cinza underline underline-offset-2 hover:text-bordo"
                  >
                    remover
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          <details className="mt-4 rounded-[12px] border border-linha p-4 text-[13px] lg:rounded-[4px]">
            <summary className="cursor-pointer font-semibold text-bordo">
              o que cada cargo pode fazer?
            </summary>
            <ul className="mt-3 space-y-2">
              {cargos.map((c) => (
                <li key={c.id}>
                  <b className="font-semibold text-ameixa">{c.nome}</b>
                  <span className="text-cinza"> — {c.descricao}</span>
                </li>
              ))}
            </ul>
            {papel === "moderadora" ? (
              <p className="mt-3 font-accent text-sm italic text-cinza">
                para mudar o cargo de alguém, escolha na lista acima.
              </p>
            ) : null}
          </details>
          {erroCargo ? (
            <p role="alert" className="mt-3 text-[13px] text-bordo">
              {erroCargo}
            </p>
          ) : null}
        </section>:null}
      </div>
      <Rodape>
        {novo && organiza(papel) ? (
          <>
            <Link
              href={`/clubes/${clube.id}`}
              className={`${botaoPrincipal} lg:max-w-[360px]`}
            >
              Entrar no meu clube →
            </Link>
            <Link href={`/clubes/${clube.id}`} className={botaoContorno}>
              Convidar depois
            </Link>
          </>
        ) : (
          <Link
            href={`/clubes/${clube.id}/membros`}
            className={`${botaoContorno} flex-1 lg:max-w-[640px]`}
          >
            Voltar aos membros
          </Link>
        )}
      </Rodape>
    </div>
  );
}

export default function ConvidarPage() {
  return (
    <Suspense>
      <Convite />
    </Suspense>
  );
}
