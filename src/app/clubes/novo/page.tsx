"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { AppShell } from "@/components/AppShell";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { escolhaDoJeito, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { SeletorDeTema } from "@/components/ui/SeletorDeTema";
import { EscolherEncontros, EscolherJeito } from "@/components/clube/EscolherJeito";
import { IconeDoClube } from "@/components/clube/Topo";
import { ComConta } from "@/components/social/Estados";
import { clube as buscarClube, criarClube, editarClube } from "@/lib/clubes";
import { escolherTemaDoClube, estiloDaIdentidade, type Identidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";
import { CLASSE_VOLTAR, SetaVoltar } from "@/components/Voltar";

const botao = "min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50";
const TOTAL = 5;

function Cabeca({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="mt-6 font-revista text-ameixa">{titulo}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-cinza">{children}</p>
    </>
  );
}

/** o topo do clube como ele vai ficar: na cor escolhida, com a foto (ou a inicial) e o nome */
function CapaPronta({ id, nome, foto, aoTocarFoto }: { id: Identidade; nome: string; foto?: string | null; aoTocarFoto?: () => void }) {
  const Foto = aoTocarFoto ? "button" : "div";
  const escuro = useModoEscuro();
  return (
    <div style={estiloDaIdentidade(id, escuro)} className="flex flex-col items-center rounded-[24px] bg-[var(--club-claro)] px-4 py-5 text-center text-ameixa">
      <Foto {...(aoTocarFoto ? { type: "button" as const, onClick: aoTocarFoto, "aria-label": foto ? "Trocar a foto do clube" : "Pôr uma foto do clube" } : {})} className="relative block flex-none rounded-full">
        <IconeDoClube foto={foto} nome={nome} tamanho={76} />
        {aoTocarFoto ? <Mais pequeno /> : null}
      </Foto>
      <p className="nome-do-clube mt-3 line-clamp-2 min-w-0 text-[20px] leading-tight break-words">{nome}</p>
    </div>
  );
}

function Mais({ pequeno = false }: { pequeno?: boolean }) {
  return (
    <span aria-hidden className={`absolute grid size-[30px] place-items-center rounded-full bg-[#fffefa] text-[17px] leading-none text-[#272725] shadow-md ${pequeno ? "-right-1 -bottom-0.5" : "right-3 bottom-3"}`}>
      +
    </span>
  );
}

/** Criar um clube: uma decisão por tela, e do tema em diante a página já veste a cara do clube. */
function Criar() {
  const router = useRouter();
  const escuro = useModoEscuro();
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState("");
  const [ident, setIdent] = useState<Identidade>({ v: 1, tema: "the-original", modo: "tema", temaPerfil: true });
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
    <div data-sem-mais className="mx-auto w-full max-w-[520px] px-6 pt-4 pb-10 lg:pt-10">
      {passo < TOTAL ? (
        <button type="button" disabled={ocupado} onClick={() => (passo === 1 ? router.back() : setPasso(passo - 1))} aria-label="voltar" className={`${CLASSE_VOLTAR} text-ameixa`}>
          <SetaVoltar />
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
            className="mt-6 block w-full rounded-xl border border-campo bg-creme-quente px-4 py-4 text-[17px] outline-none placeholder:text-cinza/70 focus:border-bordo"
          />
          <button type="submit" disabled={!nome.trim()} className={`${botao} mt-6`}>
            Continuar
          </button>
        </form>
      ) : passo === 2 ? (
        <section>
          <Cabeca titulo="agora, a cara do clube">Escolham um tema e, se quiserem, uma foto. Tudo isso dá para mudar depois.</Cabeca>
          <div className="sticky top-0 z-10 -mx-6 mt-5 bg-creme px-6 pt-1 pb-3">
            <CapaPronta id={ident} nome={nome.trim()} foto={foto} aoTocarFoto={() => escolherFoto.current?.click()} />
            {foto ? (
              <button type="button" onClick={() => setAjustando(foto)} className="min-h-11 text-[13px] font-semibold text-bordo">
                ajustar o tamanho
              </button>
            ) : null}
            {foto ? (
              <button type="button" onClick={() => setFoto(null)} className="min-h-11 text-[13px] font-semibold text-cinza">
                tirar a foto
              </button>
            ) : null}
          </div>
          <h2 className="mt-4 mb-3 text-[15px] font-semibold text-ameixa">o tema</h2>
          <SeletorDeTema valor={ident.tema} escuro={escuro} aoMudar={(tema) => setIdent((atual) => escolherTemaDoClube(atual, tema))} rotulo="Tema do clube" />
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-8`}>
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
          <button type="button" onClick={() => setPasso(4)} className={`${botao} mt-8`}>
            Continuar
          </button>
        </section>
      ) : passo === 4 ? (
        <section>
          <Cabeca titulo="vocês fazem encontros?">Pode ser num café, na casa de alguém ou por vídeo. Não precisa ter data agora.</Cabeca>
          <div className="mt-5">
            <EscolherEncontros valor={encontros} aoMudar={setEncontros} />
          </div>
          <button type="button" disabled={ocupado} onClick={criar} className={`${botao} mt-8`}>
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
              <p className="mt-4 text-center font-mono text-[22px] tracking-[.3em] text-bordo" aria-label={`Código ${codigo}`}>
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
      <span data-rodape-acao data-sem-mais hidden />
      <ComConta>
        <Criar />
      </ComConta>
    </AppShell>
  );
}
