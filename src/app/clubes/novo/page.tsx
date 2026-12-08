"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { escolhaDoJeito, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { EscolherEncontros, EscolherJeito } from "@/components/clube/EscolherJeito";
import { useVestirPagina } from "@/components/clube/Pele";
import { ComConta } from "@/components/social/Estados";
import { clube as buscarClube, criarClube, editarClube, linkDeConvite } from "@/lib/clubes";
import { emblemaDe, estiloDaIdentidade, paletaDe, TEMAS_DA_CRIACAO, type Identidade } from "@/lib/identidade";

const botao = "min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50";
const TOTAL = 5;

function Cabeca({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="mt-6 font-revista text-ameixa">{titulo}</h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-cinza">{children}</p>
    </>
  );
}

/** o topo do clube como ele vai ficar: capa do tema, selo com as iniciais e nome */
function CapaPronta({ id, nome }: { id: Identidade; nome: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-linha bg-creme-quente">
      <div className="h-32" style={{ background: "var(--club-banner)" }} />
      <div className="flex items-end gap-3 px-4 pb-4">
        <Emblema e={emblemaDe(id, nome)} paleta={paletaDe(id)} tamanho={76} className="-mt-7 block flex-none" />
        <p className="line-clamp-2 min-w-0 pb-1 font-revista text-[24px] leading-tight break-words text-ameixa">{nome}</p>
      </div>
    </div>
  );
}

/** Criar um clube: uma decisão por tela, e do tema em diante a página já veste a cara do clube. */
function Criar() {
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState("");
  const [tema, setTema] = useState(TEMAS_DA_CRIACAO[0].id);
  const [jeito, setJeito] = useState<Jeito>("votacao");
  const [encontros, setEncontros] = useState<ModoEncontro>("as_vezes");
  const [id, setId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const ident = useMemo<Identidade>(() => ({ v: 1, tema, modo: "tema" }), [tema]);
  const estilo = useMemo(() => (passo > 1 ? estiloDaIdentidade(ident) : null), [passo, ident]);
  useVestirPagina(estilo);

  async function criar() {
    setOcupado(true);
    setErro(false);
    try {
      // se o clube nasceu mas as escolhas não foram salvas, tentar de novo não cria outro
      const novo = id ?? (await criarClube(nome.trim(), "", null));
      setId(novo);
      await editarClube(novo, { nome: nome.trim(), escolha: escolhaDoJeito(jeito), identidade: ident, metas: { encontros } });
      const c = await buscarClube(novo).catch(() => null);
      setCodigo(c?.codigo ?? "");
      setPasso(5);
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  async function compartilhar() {
    const url = linkDeConvite(codigo);
    const texto = `Vem ler com a gente no ${nome.trim()}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: nome.trim(), text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setCopiado(true);
      }
    } catch {
      /* fechou o compartilhar */
    }
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-6 pt-4 pb-10 lg:pt-10">
      {passo < TOTAL ? (
        <button type="button" disabled={ocupado} onClick={() => (passo === 1 ? router.back() : setPasso(passo - 1))} className="-ml-1 min-h-11 px-1 text-[14px] font-semibold text-bordo">
          ← voltar
        </button>
      ) : null}
      <div role="img" className="mt-2 flex items-center gap-2" aria-label={`Passo ${passo} de ${TOTAL}`}>
        {Array.from({ length: TOTAL }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < passo ? "bg-bordo" : "bg-linha"}`} />
        ))}
      </div>

      {passo === 1 ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (nome.trim()) setPasso(2);
          }}
        >
          <Cabeca titulo="primeiro, o nome do clube">Depois vocês escolhem um tema, combinam como vão ler juntos e chamam o pessoal.</Cabeca>
          <input
            autoFocus
            aria-label="Nome do clube"
            value={nome}
            maxLength={60}
            onChange={(e) => setNome(e.target.value)}
            placeholder="clube das quintas"
            className="mt-6 block w-full rounded-xl border border-linha bg-creme-quente px-4 py-3.5 text-[18px] outline-none placeholder:text-cinza/70 focus:border-bordo"
          />
          <button type="submit" disabled={!nome.trim()} className={`${botao} mt-6`}>
            Continuar
          </button>
        </form>
      ) : passo === 2 ? (
        <section>
          <Cabeca titulo="agora, um tema que combine com vocês">Ele veste o clube inteiro. Depois dá para mudar cor, letra e capa, ou usar uma foto de vocês.</Cabeca>
          <div className="mt-5">
            <CapaPronta id={ident} nome={nome.trim()} />
          </div>
          <div role="radiogroup" aria-label="Tema do clube" className="mt-5 grid grid-cols-4 gap-2.5">
            {TEMAS_DA_CRIACAO.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={tema === t.id} onClick={() => setTema(t.id)} className="min-w-0 text-center">
                <span className={`block aspect-square rounded-xl ${tema === t.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} style={{ background: t.banner.replace("82% 100% / auto 100%", "55% 100% / auto 62%") }} />
                <span className={`mt-2 block text-[12px] leading-tight ${tema === t.id ? "font-semibold text-ameixa" : "text-cinza"}`}>{t.nome.replace(/\.$/, "")}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-7`}>
            Continuar
          </button>
        </section>
      ) : passo === 3 ? (
        <section>
          <Cabeca titulo="como vocês escolhem os livros?">Todo mundo pode sugerir. Falta combinar como sai a próxima leitura.</Cabeca>
          <div className="mt-5">
            <EscolherJeito valor={jeito} aoMudar={setJeito} />
          </div>
          <button type="button" onClick={() => setPasso(4)} className={`${botao} mt-7`}>
            Continuar
          </button>
        </section>
      ) : passo === 4 ? (
        <section>
          <Cabeca titulo="vocês fazem encontros?">Pode ser num café, na casa de alguém ou por vídeo. Não precisa ter data agora.</Cabeca>
          <div className="mt-5">
            <EscolherEncontros valor={encontros} aoMudar={setEncontros} />
          </div>
          <button type="button" disabled={ocupado} onClick={criar} className={`${botao} mt-7`}>
            {ocupado ? "Criando…" : "Criar clube"}
          </button>
          {erro ? (
            <p role="alert" className="mt-3 text-[13px] text-erro">
              {id ? "O clube foi criado, mas as escolhas não foram salvas. Tente de novo." : "Não deu para criar agora. Tente de novo."}
            </p>
          ) : null}
        </section>
      ) : (
        <section>
          <Cabeca titulo="pronto, agora chame o pessoal">{codigo ? "Mande o link ou passe o código, que vale por 7 dias." : "O convite fica na aba Pessoas do clube."}</Cabeca>
          <div className="mt-5">
            <CapaPronta id={ident} nome={nome.trim()} />
          </div>
          {codigo ? (
            <>
              <p className="mt-4 text-center font-mono text-[24px] tracking-[.3em] text-bordo" aria-label={`Código ${codigo}`}>
                {codigo}
              </p>
              <button type="button" onClick={compartilhar} className={`${botao} mt-4`}>
                {copiado ? "Link copiado" : "Compartilhar convite"}
              </button>
            </>
          ) : null}
          <Link href={`/clubes/${id}/bem-vinda`} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 text-[15px] font-semibold text-bordo">
            Ver como o clube funciona
          </Link>
        </section>
      )}
    </div>
  );
}

export default function NovoClubePage() {
  return (
    <AppShell aba="clubes">
      <span data-rodape-acao hidden />
      <ComConta>
        <Criar />
      </ComConta>
    </AppShell>
  );
}
