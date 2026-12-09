"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { AppShell } from "@/components/AppShell";
import { escolhaDoJeito, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { EscolherEncontros, EscolherJeito } from "@/components/clube/EscolherJeito";
import { useVestirPagina } from "@/components/clube/Pele";
import { Cores, Fundo, Letras, Temas } from "@/components/clube/TemaECor";
import { ComConta } from "@/components/social/Estados";
import { clube as buscarClube, criarClube, editarClube, linkDeConvite } from "@/lib/clubes";
import { comCor, corDoClube, CORES_CLUBE, emblemaDe, estiloDaIdentidade, fundoEscuro, paletaDe, type Identidade } from "@/lib/identidade";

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

/** o topo do clube como ele vai ficar: capa (do tema ou a foto), selo ou foto, e o nome na letra escolhida */
function CapaPronta({ id, nome, foto, capa, aoTocarCapa, aoTocarFoto }: { id: Identidade; nome: string; foto?: string | null; capa?: string | null; aoTocarCapa?: () => void; aoTocarFoto?: () => void }) {
  const Capa = aoTocarCapa ? "button" : "div";
  const Foto = aoTocarFoto ? "button" : "div";
  return (
    <div className="overflow-hidden rounded-2xl border border-linha bg-creme-quente">
      <Capa {...(aoTocarCapa ? { type: "button" as const, onClick: aoTocarCapa, "aria-label": capa ? "Trocar a foto de capa" : "Pôr uma foto de capa" } : {})} className="relative block h-32 w-full" style={{ background: "var(--club-banner)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {capa ? <img src={capa} alt="" className="size-full object-cover" /> : null}
        {aoTocarCapa ? <Mais /> : null}
      </Capa>
      <div className="flex items-end gap-3 px-4 pb-4">
        <Foto {...(aoTocarFoto ? { type: "button" as const, onClick: aoTocarFoto, "aria-label": foto ? "Trocar a foto do clube" : "Pôr uma foto do clube" } : {})} className="relative -mt-7 block flex-none">
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt="" className="block size-[76px] rounded-full border-4 border-creme-quente object-cover" />
          ) : (
            <Emblema e={emblemaDe(id, nome)} paleta={paletaDe(id)} tamanho={76} className="block" />
          )}
          {aoTocarFoto ? <Mais pequeno /> : null}
        </Foto>
        <p className="line-clamp-2 min-w-0 pb-1 font-revista text-[24px] leading-tight break-words text-ameixa" style={{ fontStyle: "var(--club-heading-style)" as never, fontWeight: "var(--club-heading-weight)" as never }}>{nome}</p>
      </div>
    </div>
  );
}

function Mais({ pequeno = false }: { pequeno?: boolean }) {
  return (
    <span aria-hidden className={`absolute grid size-[30px] place-items-center rounded-full bg-[#fffefa] text-[18px] leading-none text-[#272725] shadow-md ${pequeno ? "-right-1 -bottom-0.5" : "right-3 bottom-3"}`}>
      +
    </span>
  );
}

/** Criar um clube: uma decisão por tela, e do tema em diante a página já veste a cara do clube. */
function Criar() {
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState("");
  const [ident, setIdent] = useState<Identidade>({ v: 1, tema: "capitulo-um", modo: "tema" });
  const [jeito, setJeito] = useState<Jeito>("votacao");
  const [encontros, setEncontros] = useState<ModoEncontro>("as_vezes");
  const [id, setId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [capa, setCapa] = useState<string | null>(null);
  const [ajustando, setAjustando] = useState<{ src: string; qual: "foto" | "capa" } | null>(null);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const escolherCapa = useRef<HTMLInputElement>(null);
  const estilo = useMemo(() => (passo > 1 ? estiloDaIdentidade(ident) : null), [passo, ident]);
  useVestirPagina(estilo);

  async function criar() {
    setOcupado(true);
    setErro(false);
    try {
      // se o clube nasceu mas as escolhas não foram salvas, tentar de novo não cria outro
      const novo = id ?? (await criarClube(nome.trim(), "", null));
      setId(novo);
      await editarClube(novo, { nome: nome.trim(), escolha: escolhaDoJeito(jeito), identidade: ident, metas: { encontros }, ...(foto ? { foto } : {}), ...(capa ? { capa } : {}) });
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
          <Cabeca titulo="agora, a cara do clube">Toque na capa ou no selo para pôr fotos de vocês. Tudo isso dá para mudar depois.</Cabeca>
          <div className="sticky top-0 z-10 -mx-6 mt-5 bg-creme px-6 pt-1 pb-3">
            <CapaPronta id={ident} nome={nome.trim()} foto={foto} capa={capa} aoTocarCapa={() => escolherCapa.current?.click()} aoTocarFoto={() => escolherFoto.current?.click()} />
            {foto || capa ? (
              <div className="mt-1 flex gap-4">
                {capa ? (
                  <button type="button" onClick={() => setCapa(null)} className="min-h-11 text-[13px] font-semibold text-cinza">
                    tirar a foto da capa
                  </button>
                ) : null}
                {foto ? (
                  <button type="button" onClick={() => setFoto(null)} className="min-h-11 text-[13px] font-semibold text-cinza">
                    voltar ao selo
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
          <h2 className="mt-4 mb-2.5 text-[14px] font-semibold text-ameixa">1. o tema</h2>
          <Temas id={ident} aoMudar={(tema) => setIdent({ ...ident, tema, tipografia: undefined })} limite={8} className="grid grid-cols-4 gap-2.5" />
          <div className="mt-5 mb-2 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-ameixa">2. a cor e o fundo</h2>
            <Fundo escuro={fundoEscuro(ident)} aoMudar={(escuro) => setIdent({ ...ident, ...comCor(corDoClube(ident) ?? CORES_CLUBE[0], escuro) })} />
          </div>
          <Cores id={ident} aoMudar={(c) => setIdent({ ...ident, ...comCor(c, fundoEscuro(ident)) })} />
          <h2 className="mt-5 mb-2.5 text-[14px] font-semibold text-ameixa">3. a letra dos títulos</h2>
          <Letras id={ident} amostra={nome.trim()} aoMudar={(tipografia) => setIdent({ ...ident, tipografia })} />
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-7`}>
            Continuar
          </button>
          {(["foto", "capa"] as const).map((qual) => (
            <input
              key={qual}
              ref={qual === "foto" ? escolherFoto : escolherCapa}
              type="file"
              accept="image/*"
              tabIndex={-1}
              className="sr-only"
              aria-label={qual === "foto" ? "Foto do clube" : "Foto de capa do clube"}
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) setAjustando({ src: URL.createObjectURL(f), qual });
                ev.target.value = "";
              }}
            />
          ))}
          {ajustando ? (
            <AjustarFoto
              src={ajustando.src}
              formato={ajustando.qual === "foto" ? "foto" : "clube"}
              onCancelar={() => {
                URL.revokeObjectURL(ajustando.src);
                setAjustando(null);
              }}
              onPronto={(url) => {
                if (ajustando.qual === "foto") setFoto(url);
                else setCapa(url);
                URL.revokeObjectURL(ajustando.src);
                setAjustando(null);
              }}
            />
          ) : null}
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
            <CapaPronta id={ident} nome={nome.trim()} foto={foto} capa={capa} />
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
