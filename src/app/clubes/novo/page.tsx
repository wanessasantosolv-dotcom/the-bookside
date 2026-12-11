"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { AppShell } from "@/components/AppShell";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { escolhaDoJeito, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { EscolherEstampa, EscolherSelo } from "@/components/clube/EscolherArtes";
import { EscolherEncontros, EscolherJeito } from "@/components/clube/EscolherJeito";
import { useVestirPagina } from "@/components/clube/Pele";
import { SeloDoTema } from "@/components/clube/SeloDoTema";
import { Temas } from "@/components/clube/TemaECor";
import { ComConta } from "@/components/social/Estados";
import { clube as buscarClube, criarClube, editarClube } from "@/lib/clubes";
import { estampaDo } from "@/lib/clube-artes";
import { estiloDaIdentidade, type Identidade } from "@/lib/identidade";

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

/** o topo do clube como ele vai ficar: o cartão no tom do tema, com selo ou foto e o nome na letra dele */
function CapaPronta({ id, nome, foto, aoTocarFoto }: { id: Identidade; nome: string; foto?: string | null; aoTocarFoto?: () => void }) {
  const Foto = aoTocarFoto ? "button" : "div";
  return (
    <div style={estiloDaIdentidade(id)} className="overflow-hidden rounded-[22px] border border-linha bg-creme-quente text-ameixa">
      <div aria-hidden className="h-[48px] bg-[length:180px]" style={{ backgroundImage: `url(${estampaDo(id.tema, id.estampa)})` }} />
      <div className="flex items-start gap-3 px-4 pb-3">
        <Foto {...(aoTocarFoto ? { type: "button" as const, onClick: aoTocarFoto, "aria-label": foto ? "Trocar a foto do clube" : "Pôr uma foto do clube" } : {})} className="relative -mt-6 block flex-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)]">
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt="" className="block size-[76px] rounded-full border-4 border-creme object-cover" />
          ) : (
            <SeloDoTema tema={id.tema} n={id.selo} nome={nome} tamanho={76} />
          )}
          {aoTocarFoto ? <Mais pequeno /> : null}
        </Foto>
        <p className="nome-do-clube line-clamp-2 min-w-0 self-center pt-2 text-[22px] leading-tight break-words">{nome}</p>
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
  const [ident, setIdent] = useState<Identidade>({ v: 1, tema: "the-original", modo: "tema" });
  const [jeito, setJeito] = useState<Jeito>("votacao");
  const [encontros, setEncontros] = useState<ModoEncontro>("as_vezes");
  const [id, setId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [convidando, setConvidando] = useState(false);
  const fecharConvite = useCallback(() => setConvidando(false), []);
  const [foto, setFoto] = useState<string | null>(null);
  const [ajustando, setAjustando] = useState<string | null>(null);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const estilo = useMemo(() => (passo > 1 ? estiloDaIdentidade(ident) : null), [passo, ident]);
  useVestirPagina(estilo);

  async function criar() {
    setOcupado(true);
    setErro(false);
    try {
      // se o clube nasceu mas as escolhas não foram salvas, tentar de novo não cria outro
      const novo = id ?? (await criarClube(nome.trim(), "", null));
      setId(novo);
      await editarClube(novo, { nome: nome.trim(), escolha: escolhaDoJeito(jeito), identidade: ident, metas: { encontros }, ...(foto ? { foto } : {}) });
      const c = await buscarClube(novo).catch(() => null);
      setCodigo(c?.codigo ?? "");
      setPasso(5);
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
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
          <Cabeca titulo="agora, a cara do clube">Toque no selo para pôr uma foto de vocês. Tudo isso dá para mudar depois.</Cabeca>
          <div className="sticky top-0 z-10 -mx-6 mt-5 bg-creme px-6 pt-1 pb-3">
            <CapaPronta id={ident} nome={nome.trim()} foto={foto} aoTocarFoto={() => escolherFoto.current?.click()} />
            {foto ? (
              <button type="button" onClick={() => setAjustando(foto)} className="min-h-11 text-[13px] font-semibold text-bordo">
                ajustar o tamanho
              </button>
            ) : null}
            {foto ? (
              <button type="button" onClick={() => setFoto(null)} className="min-h-11 text-[13px] font-semibold text-cinza">
                voltar ao selo
              </button>
            ) : null}
          </div>
          <h2 className="mt-4 mb-2.5 text-[14px] font-semibold text-ameixa">o tema</h2>
          <Temas id={ident} aoMudar={(tema) => setIdent({ ...ident, tema })} />
          <h2 className="mt-5 mb-2.5 text-[14px] font-semibold text-ameixa">a estampa</h2>
          <EscolherEstampa tema={ident.tema} valor={ident.estampa} aoMudar={(estampa) => setIdent({ ...ident, estampa })} />
          <h2 className="mt-5 mb-2.5 text-[14px] font-semibold text-ameixa">o selo</h2>
          <EscolherSelo
            tema={ident.tema}
            nome={nome.trim()}
            valor={foto ? undefined : (ident.selo ?? 1)}
            aoMudar={(selo) => {
              setIdent({ ...ident, selo });
              setFoto(null);
            }}
          />
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-7`}>
            Continuar
          </button>
          <input
            ref={escolherFoto}
            type="file"
            accept="image/*"
            tabIndex={-1}
            className="sr-only"
            aria-label="Foto do clube"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              if (f) setAjustando(URL.createObjectURL(f));
              ev.target.value = "";
            }}
          />
          {ajustando ? (
            <AjustarFoto
              src={ajustando}
              formato="fotoDoClube"
              onCancelar={() => {
                URL.revokeObjectURL(ajustando);
                setAjustando(null);
              }}
              onPronto={(url) => {
                setFoto(url);
                URL.revokeObjectURL(ajustando);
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
          <Cabeca titulo="pronto, agora chame o pessoal">{codigo ? "Mande o convite ou passe o código, que vale por 7 dias." : "O convite fica na aba Pessoas do clube."}</Cabeca>
          <div className="mt-5">
            <CapaPronta id={ident} nome={nome.trim()} foto={foto} />
          </div>
          {codigo ? (
            <>
              <p className="mt-4 text-center font-mono text-[24px] tracking-[.3em] text-bordo" aria-label={`Código ${codigo}`}>
                {codigo}
              </p>
              <button type="button" onClick={() => setConvidando(true)} className={`${botao} mt-4`}>
                Fazer o convite
              </button>
              {convidando ? <ConviteDoClube nome={nome.trim()} codigo={codigo} fechar={fecharConvite} /> : null}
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
