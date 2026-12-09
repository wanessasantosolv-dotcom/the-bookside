"use client";

import { ehCarta, nomeDaCarta } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { CamposPessoais } from "@/components/conta/CamposPessoais";
import { dadosDaConta, erroNoNascimento, formaDoGenero, guardarDadosPessoais, type DadosPessoais } from "@/lib/dados-pessoais";
import { useNuvem } from "@/lib/nuvem";
import { CampoUsuario } from "@/components/CampoUsuario";
import type { SituacaoUsuario } from "@/lib/usuario";
import { useHidratado } from "@/components/PerfilHidratacao";
import { metas, temas } from "@/lib/dados";
import { reduzirImagem } from "@/lib/imagem";
import { TemaSimbolo } from "@/components/TemaSimbolo";
import { MiniaturaTema, PreviaTema } from "@/components/perfil/PreviaTema";
import { TEMAS_APP, corDaEstanteApp, ehTemaLegado, temaApp, type Decoracao, type EstiloEstante } from "@/lib/temas";
import { usePerfil, type Perfil } from "@/lib/perfil-store";
import { estiloDoPerfil } from "@/lib/tema";

const LIMITE_FRASE = 120;
const rotulo = "mb-1.5 block text-[11px] leading-[14px] font-semibold tracking-[.12em] text-bordo uppercase";
const caixa =
  "h-11 w-full rounded-[6px] border border-bege bg-creme-quente px-3.5 text-[15px] text-ameixa outline-none focus:border-bordo focus:ring-1 focus:ring-bordo";
const tituloSecao = "font-revista text-[20px] leading-tight text-ameixa lg:text-[22px]";

type Aparencia = Perfil["aparencia"];
type Rascunho = Pick<
  Perfil,
  | "nome"
  | "usuario"
  | "frase"
  | "meta"
  | "tema"
  | "foto"
  | "capa"
  | "capaImagem"
  | "capaPosY"
  | "estiloEstante"
  | "decoracao"
  | "cartaLiteraria"
>;
/** atalhos da página única (âncoras, não abas) */
const SECOES: [string, string][] = [
  ["sec-informacoes", "Foto e informações"],
  ["sec-identidade", "Identidade visual"],
];

/** o modo escuro que vale para uma escolha de aparência (sistema: o do aparelho) */
function useEscuroDe(aparencia: Aparencia) {
  const [doSistema, setDoSistema] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const ler = () => setDoSistema(mq.matches);
    ler();
    mq.addEventListener("change", ler);
    return () => mq.removeEventListener("change", ler);
  }, []);
  return aparencia === "escuro" || (aparencia === "sistema" && doSistema);
}

function Formulario({ inicial }: { inicial: Rascunho }) {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const livros = usePerfil((s) => s.livros);
  const favoritosIds = usePerfil((s) => s.favoritos);
  const [r, setR] = useState<Rascunho>(inicial);
  // privado: fica na conta, fora do rascunho do perfil
  const [pessoaMudou, setPessoaMudou] = useState<Partial<DadosPessoais>>({});
  const pessoa = { ...dadosDaConta(useNuvem((s) => s.usuario)), ...pessoaMudou };
  const [erroPessoa, setErroPessoa] = useState(false);
  // links antigos (?aba=identidade) descem direto para a identidade visual
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("aba");
    if (c === "identidade" || c === "aparencia") requestAnimationFrame(() => document.getElementById("sec-identidade")?.scrollIntoView());
    if (c === "imagens") requestAnimationFrame(() => document.getElementById("t-visual")?.scrollIntoView({block:"start"}));
  }, []);
  const [previaAberta, setPreviaAberta] = useState(false);
  const fotoRef = useRef<HTMLInputElement>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const [fotoParaAjustar, setFotoParaAjustar] = useState<string | null>(null);
  const [capaParaAjustar, setCapaParaAjustar] = useState<string | null>(null);
  const [imagemOcupada,setImagemOcupada]=useState<"foto"|"capa"|null>(null);
  const [erroImagem,setErroImagem]=useState<string|null>(null);
  async function selecionarImagem(f:File, tipo:"foto"|"capa"){
    setErroImagem(null);setImagemOcupada(tipo);
    try {const src=await reduzirImagem(f,tipo==="foto"?1600:3000,tipo==="foto"?0.9:0.92);if(tipo==="foto")setFotoParaAjustar(src);else setCapaParaAjustar(src)}
    catch {setErroImagem("Não foi possível abrir essa imagem. Escolha outro arquivo, como JPG ou PNG.")}
    finally {setImagemOcupada(null)}
  }
  const mudar = (d: Partial<Rascunho>) => setR((x) => ({ ...x, ...d }));
  const [situacaoUsuario, setSituacaoUsuario] = useState<SituacaoUsuario>("verificando");
  const usuarioAntigo = inicial.usuario;
  const usuarioOk = r.usuario === usuarioAntigo || situacaoUsuario === "ok" || situacaoUsuario === "sem_internet";
  const valido = !!(r.nome.trim() && r.usuario.trim() && usuarioOk && (!pessoa.nascimento || !erroNoNascimento(pessoa.nascimento)));
  // a prévia pode mostrar claro ou escuro sem mudar a preferência do app
  const escuroDoApp = useEscuroDe(usePerfil.getState().aparencia ?? "claro");
  const [escuroPrevia, setEscuroPrevia] = useState<boolean | null>(null);
  const escuro = escuroPrevia ?? escuroDoApp;
  const mudou = JSON.stringify(r) !== JSON.stringify(inicial) || Object.keys(pessoaMudou).length > 0;
  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (mudou) e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [mudou]);

  async function salvar() {
    if (!valido || imagemOcupada || fotoParaAjustar || capaParaAjustar) return;
    const forma = pessoaMudou.genero ? formaDoGenero(pessoaMudou.genero) : null;
    atualizar({
      ...r,
      nome: r.nome.trim(),
      frase: r.frase.trim(),
      ...(forma ? { tratamento: forma, cartaLiteraria: r.cartaLiteraria ? { ...r.cartaLiteraria, forma } : null } : {}),
    });
    if (Object.keys(pessoaMudou).length) {
      const dados = { ...pessoaMudou, ...(pessoaMudou.cidade === undefined ? {} : { cidade: pessoaMudou.cidade.trim() }) };
      setErroPessoa(false);
      if (!(await guardarDadosPessoais(dados))) return setErroPessoa(true);
    }
    router.push("/perfil");
  }

  function restaurarAparencia() {
    mudar({ tema: "the-original", estiloEstante: "auto", decoracao: null });
  }


  const favoritos = favoritosIds.map((id) => livros.find((l) => l.id === id)).filter((l) => l !== undefined).slice(0, 4);
  const lendo = livros.find((l) => !l.status || l.status === "lendo");
  const previa = (
    <PreviaTema
      tema={r.tema}
      escuro={escuro}
      estiloEstante={r.estiloEstante ?? "auto"}
      decoracao={r.decoracao ?? null}
      nome={r.nome}
      usuario={r.usuario}
      frase={r.frase}
      foto={r.foto}
      capa={r.capa}
      capaImagem={r.capaImagem}
      capaPosY={r.capaPosY ?? 50}
      favoritos={favoritos}
      lendo={lendo}
    />
  );

  return (
    <AppShell aba="perfil" menuCelular={false}>
      <div className="mx-auto w-full max-w-[1160px] px-4 pt-2 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
        <header className="flex items-center justify-between gap-3">
          <Voltar padrao="/perfil" rotulo="perfil" className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo" />
          <h1 className="font-revista text-[18px] text-ameixa lg:hidden">Editar perfil</h1>
          <button type="button" onClick={salvar} disabled={!valido || !!imagemOcupada || !!fotoParaAjustar || !!capaParaAjustar} className="-mr-2 min-h-11 px-2 text-[13px] font-semibold text-bordo disabled:opacity-40 lg:hidden">
            salvar
          </button>
        </header>
        <h1 className="mt-2 hidden font-revista text-[30px] leading-tight text-ameixa lg:block">Editar perfil</h1>

        <div className="mt-5 lg:mt-8 lg:grid lg:grid-cols-[150px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[150px_minmax(0,1fr)_330px]">
          <nav aria-label="seções" className="hidden lg:block">
            <ul className="sticky top-[calc(var(--topo)+32px)] space-y-1 border-l border-linha">
              {SECOES.map(([id, nome]) => (
                <li key={id}>
                  <a href={`#${id}`} className="-ml-px block min-h-9 border-l-2 border-transparent py-1.5 pl-4 text-[14px] text-tinta-suave hover:border-bordo hover:text-ameixa">
                    {nome}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 max-w-[680px]">
            <div id="sec-informacoes" className="scroll-mt-6">
              <MeuPerfil
                r={r}
                mudar={mudar}
                pessoa={pessoa}
                mudarPessoa={(d) => setPessoaMudou((x) => ({ ...x, ...d }))}
                erroPessoa={erroPessoa}
                usuarioAntigo={usuarioAntigo}
                onSituacao={setSituacaoUsuario}
                escuro={escuroDoApp}
                imagemOcupada={imagemOcupada}
                erroImagem={erroImagem}
                abrirFoto={() => {setErroImagem(null);fotoRef.current?.click()}}
                ajustarFoto={() => setFotoParaAjustar(r.foto)}
                abrirCapa={() => {setErroImagem(null);capaRef.current?.click()}}
                ajustarCapa={() => setCapaParaAjustar(r.capaImagem)}
              />
            </div>
            <div id="sec-identidade" className="mt-12 scroll-mt-6 border-t border-linha pt-8">
              <AparenciaSecao r={r} mudar={mudar} escuro={escuro} onEscuro={setEscuroPrevia} abrirPrevia={() => setPreviaAberta(true)} />
            </div>

            {/* ações */}
            <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-linha bg-creme/95 px-4 py-3 backdrop-blur-sm lg:static lg:mt-10 lg:border-t lg:bg-transparent lg:px-0 lg:pt-6 lg:backdrop-blur-none">
              <button
                type="button"
                onClick={salvar}
                disabled={!valido || !!imagemOcupada || !!fotoParaAjustar || !!capaParaAjustar}
                className="h-10 flex-1 rounded-[6px] bg-bordo px-5 text-[14px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-45 lg:flex-none"
              >
                salvar alterações
              </button>
              <Link href="/perfil" className="flex h-10 items-center rounded-[6px] border border-bege px-4 text-[14px] font-semibold text-ameixa">
                cancelar
              </Link>
              <button type="button" onClick={restaurarAparencia} className="ml-auto hidden h-10 px-2 text-[13px] font-semibold text-tinta-suave underline-offset-4 hover:underline sm:block">
                restaurar visual padrão
              </button>
            </div>
          </div>

          {/* prévia lateral (aparência e perfil, quando há espaço) */}
          <aside aria-label="prévia" className="hidden xl:block">
            <div className="sticky top-[calc(var(--topo)+32px)]">
              <p className="mb-2 text-[11px] font-semibold tracking-[.14em] text-cinza uppercase">prévia</p>
              {previa}
              <p className="mt-2 text-[11px] text-cinza">só você vê até salvar.</p>
            </div>
          </aside>
        </div>
      </div>

      {/* prévia sob demanda (celular e telas médias) */}
      {previaAberta ? (
        <div role="dialog" aria-modal="true" aria-label="prévia do perfil" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setPreviaAberta(false)}>
          <div className="max-h-[92dvh] w-full max-w-[420px] overflow-y-auto rounded-t-[12px] bg-creme p-4 sm:rounded-[12px]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-revista text-[18px] text-ameixa">prévia</p>
              <button type="button" onClick={() => setPreviaAberta(false)} className="min-h-11 px-2 text-[13px] font-semibold text-bordo">
                fechar
              </button>
            </div>
            {previa}
          </div>
        </div>
      ) : null}

      <input
        ref={fotoRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) await selecionarImagem(f,"foto");
        }}
      />
      <input
        ref={capaRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) await selecionarImagem(f,"capa");
        }}
      />
      {fotoParaAjustar ? (
        <AjustarFoto
          src={fotoParaAjustar}
          onCancelar={() => setFotoParaAjustar(null)}
          onPronto={(dataUrl) => {
            mudar({ foto: dataUrl });
            setFotoParaAjustar(null);
          }}
        />
      ) : null}
      {capaParaAjustar ? (
        <AjustarFoto
          src={capaParaAjustar}
          formato="capa"
          posY={capaParaAjustar === r.capaImagem ? (r.capaPosY ?? 50) : 50}
          onCancelar={() => setCapaParaAjustar(null)}
          onPronto={(dataUrl, posY) => {
            mudar({ capaImagem: dataUrl, capaPosY: posY ?? 50 });
            setCapaParaAjustar(null);
          }}
        />
      ) : null}
    </AppShell>
  );
}

// ───────── meu perfil ─────────

function IconeImagem({tipo}:{tipo:"foto"|"capa"|"pessoa"}){return <svg aria-hidden width={tipo==="pessoa"?27:16} height={tipo==="pessoa"?27:16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{tipo==="foto"?<><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/></>:tipo==="capa"?<><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 6-5 4 4 4-5 4 4"/></>:<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>}</svg>}

function MeuPerfil({
  r,
  mudar,
  pessoa,
  mudarPessoa,
  erroPessoa,
  usuarioAntigo,
  onSituacao,
  abrirFoto,
  ajustarFoto,
  abrirCapa,
  ajustarCapa,
  imagemOcupada,
  erroImagem,
  escuro,
}: {
  r: Rascunho;
  mudar: (d: Partial<Rascunho>) => void;
  pessoa: DadosPessoais;
  mudarPessoa: (d: Partial<DadosPessoais>) => void;
  erroPessoa: boolean;
  usuarioAntigo: string;
  onSituacao: (s: SituacaoUsuario) => void;
  abrirFoto: () => void;
  ajustarFoto: () => void;
  abrirCapa: () => void;
  ajustarCapa: () => void;
  imagemOcupada: "foto"|"capa"|null;
  erroImagem: string|null;
  escuro: boolean;
}) {
  const meta = typeof r.meta === "number" ? r.meta : null;
  const [textoMeta, setTextoMeta] = useState(() => (meta !== null && !metas.some((m) => m.valor === meta) ? String(meta) : ""));
  const metaPersonalizada = textoMeta !== "" && meta !== null && meta === Number(textoMeta);

  return (
    <div className="space-y-8">
      <section aria-labelledby="t-visual" className="scroll-mt-6">
        <h2 id="t-visual" className={tituloSecao}>Foto e capa</h2>
        <p className="mt-1 text-[13px] text-ameixa/75">Personalize as imagens do seu perfil</p>
        <div className="mt-4 overflow-hidden rounded-xl border border-linha bg-creme-quente">
          <div className="relative">
            <button type="button" onClick={abrirCapa} disabled={!!imagemOcupada} aria-label={r.capaImagem?"Trocar capa do perfil":"Adicionar capa do perfil"} className="group relative block h-[132px] w-full overflow-hidden text-left sm:h-[164px] disabled:opacity-60">
              <span aria-hidden className={`absolute inset-0 bg-cover bg-center ${r.capaImagem?"":`pat-${r.capa??"tema"}`}`} style={{...estiloDoPerfil(r.tema,escuro),...(r.capaImagem?{backgroundImage:`url("${r.capaImagem}")`,backgroundPosition:`center ${r.capaPosY??50}%`}:{})}}/>
              <span className="absolute top-3 right-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#fffdf8] px-3 text-xs font-semibold text-[#38252c] shadow-sm"><IconeImagem tipo="capa"/>{imagemOcupada==="capa"?"Abrindo…":r.capaImagem?"Trocar capa":"Adicionar capa"}</span>
            </button>
            <div className="relative flex min-w-0 items-end gap-3 px-4 pb-4">
              <button type="button" onClick={abrirFoto} disabled={!!imagemOcupada} aria-label={r.foto?"Trocar foto de perfil":"Adicionar foto de perfil"} className="relative -mt-10 size-[82px] shrink-0 rounded-full bg-creme-quente p-1 focus-visible:outline-2 focus-visible:outline-bordo disabled:opacity-60 sm:size-[92px]">
                <span className="grid size-full place-items-center overflow-hidden rounded-full bg-papel text-ameixa">
                  {r.foto?<img src={r.foto} alt="" className="size-full object-cover"/>:<IconeImagem tipo="pessoa"/>}
                </span>
                <span className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full border-2 border-creme-quente bg-bordo text-creme"><IconeImagem tipo="foto"/></span>
              </button>
              <div className="min-w-0 flex-1 pt-3"><p className="truncate font-revista text-lg leading-tight text-ameixa">{r.nome||"Seu nome"}</p><p className="mt-1 truncate text-xs text-ameixa/70">@{r.usuario||"usuario"}</p></div>
            </div>
          </div>
          <div className="grid gap-0 border-t border-linha sm:grid-cols-2 sm:divide-x sm:divide-linha">
            <div className="min-w-0 p-4">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ameixa"><IconeImagem tipo="foto"/>Foto de perfil</p>
              <button type="button" onClick={abrirFoto} disabled={!!imagemOcupada} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full border border-bordo px-3 text-[13px] font-semibold text-bordo disabled:opacity-50">{imagemOcupada==="foto"?"Abrindo…":r.foto?"Trocar foto":"Adicionar foto"}</button>
              {r.foto?<div className="mt-1 flex flex-wrap items-center justify-center gap-x-4"><button type="button" onClick={ajustarFoto} disabled={!!imagemOcupada} className="min-h-10 text-xs font-semibold text-ameixa">Ajustar foto</button><button type="button" onClick={()=>mudar({foto:null})} disabled={!!imagemOcupada} className="min-h-10 text-xs text-ameixa/75">Remover</button></div>:<p className="mt-2 text-xs text-ameixa/70">Escolha uma imagem da sua galeria.</p>}
            </div>
            <div className="min-w-0 border-t border-linha p-4 sm:border-t-0">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ameixa"><IconeImagem tipo="capa"/>Capa do perfil</p>
              <button type="button" onClick={abrirCapa} disabled={!!imagemOcupada} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full bg-bordo px-3 text-[13px] font-semibold text-creme disabled:opacity-50">{imagemOcupada==="capa"?"Abrindo…":r.capaImagem?"Trocar capa":"Adicionar capa"}</button>
              {r.capaImagem?<div className="mt-1 flex flex-wrap items-center justify-center gap-x-4"><button type="button" onClick={ajustarCapa} disabled={!!imagemOcupada} className="min-h-10 text-xs font-semibold text-ameixa">Ajustar capa</button><button type="button" onClick={()=>mudar({capaImagem:null,capa:"tema",capaPosY:50})} disabled={!!imagemOcupada} className="min-h-10 text-xs text-ameixa/75">Remover</button></div>:<p className="mt-2 text-xs text-ameixa/70">Envie uma imagem ou escolha um padrão abaixo.</p>}
            </div>
          </div>
        </div>
        <details className="mt-3 rounded-xl border border-linha bg-creme-quente px-4 py-2" open={!r.capaImagem}>
          <summary className="cursor-pointer py-2 text-[13px] font-semibold text-ameixa">Capas do Bookside</summary>
          <div className="grid grid-cols-3 gap-2.5 pb-2 sm:grid-cols-6">
            {([["tema","Meu tema"],["solida","Lisa"],["linhas","Listras"],["bolinhas","Bolinhas"],["ondas","Ondas"],["estrelas","Estrelas"]] as const).map(([id,nome])=><button key={id} type="button" disabled={!!imagemOcupada} aria-pressed={!r.capaImagem&&r.capa===id} onClick={()=>mudar({capa:id,capaImagem:null,capaPosY:50})} className={`min-w-0 rounded-lg border bg-creme p-1.5 text-[11px] font-medium text-ameixa ${!r.capaImagem&&r.capa===id?"border-bordo ring-1 ring-bordo":"border-linha"}`}><span aria-hidden className={`mb-1.5 block h-10 rounded-md pat-${id}`} style={estiloDoPerfil(r.tema,escuro)}/>{nome}</button>)}
          </div>
        </details>
        {imagemOcupada?<p role="status" className="mt-2 text-xs text-ameixa">Preparando imagem…</p>:null}
        {erroImagem?<p role="alert" className="mt-2 text-sm text-bordo">{erroImagem}</p>:null}
        <p className="mt-3 text-xs text-ameixa/70">As imagens são atualizadas quando você salva o perfil.</p>
      </section>

      {/* informações */}
      <section aria-labelledby="t-info" className="space-y-4">
        <h2 id="t-info" className={tituloSecao}>
          sobre você
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block min-w-0">
            <span className={rotulo}>nome de exibição</span>
            <input value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} placeholder="como você quer ser chamado" className={caixa} />
          </label>
          <div className="min-w-0">
            <span className={rotulo}>nome de usuário</span>
            <CampoUsuario valor={r.usuario} nome={r.nome} onChange={(u) => mudar({ usuario: u })} onSituacao={onSituacao} />
            <span className="mt-1 block text-[11px] text-cinza">
              {r.usuario !== usuarioAntigo ? (
                <>
                  seu link vai mudar para <b className="text-ameixa">/u/{r.usuario || "…"}</b>, e você passa a entrar com o @ novo.
                </>
              ) : (
                <>
                  seu perfil: <b className="text-ameixa">/u/{r.usuario}</b>
                </>
              )}
            </span>
          </div>
        </div>
        <CamposPessoais valor={pessoa} mudar={mudarPessoa} classeRotulo={rotulo} classeCampo={`${caixa} block`} />
        {erroPessoa ? (
          <p role="alert" ref={(el) => el?.scrollIntoView({ block: "center" })} className="text-[13px] text-erro">
            não conseguimos salvar gênero, nascimento e cidade. tente salvar de novo.
          </p>
        ) : null}
        <label className="block">
          <span className={rotulo}>frase do perfil</span>
          <textarea
            value={r.frase}
            maxLength={LIMITE_FRASE}
            rows={2}
            onChange={(e) => mudar({ frase: e.target.value })}
            placeholder="uma frase que tem a sua cara de leitor"
            className={`${caixa} !h-auto resize-none py-2.5 leading-[1.4]`}
          />
          <span className="mt-1 flex justify-between gap-3 text-[11px] text-cinza">
            <span>aparece logo abaixo do seu nome.</span>
            <span className="tabular-nums">
              {r.frase.length}/{LIMITE_FRASE}
            </span>
          </span>
        </label>
        <CartaVisivel r={r} mudar={mudar} />
        <p className="text-[12px] text-cinza">
          a citação favorita do perfil você escolhe entre os trechos salvos, na{" "}
          <Link href="/perfil" className="font-semibold text-bordo underline-offset-4 hover:underline">
            visão geral do perfil
          </Link>
          .
        </p>
      </section>

      <Link href="/criar-perfil/gostos" className="inline-flex min-h-11 items-center font-semibold text-bordo underline">
        Editar meus gêneros favoritos
      </Link>

      {/* meta */}
      <fieldset>
        <legend className={tituloSecao}>meta de {new Date().getFullYear()}</legend>
        <p className="mt-1 mb-3 text-[13px] text-cinza">quantos livros você quer ler este ano?</p>
        <div className="flex flex-wrap gap-2">
          {metas.map((m) => (
            <label
              key={String(m.valor)}
              className={`inline-flex min-h-10 min-w-12 cursor-pointer items-center justify-center rounded-[6px] border px-3.5 text-[13px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bordo ${
                r.meta === m.valor ? "border-bordo bg-bordo text-creme" : "border-linha text-ameixa"
              }`}
            >
              <input
                type="radio"
                name="meta"
                className="sr-only"
                checked={r.meta === m.valor}
                onChange={() => {
                  setTextoMeta("");
                  mudar({ meta: m.valor });
                }}
              />
              {m.valor ?? "sem meta"}
            </label>
          ))}
          <label className={`inline-flex min-h-10 items-center gap-2 rounded-[6px] border pr-1.5 pl-3.5 text-[13px] font-semibold ${metaPersonalizada ? "border-bordo bg-bordo text-creme" : "border-linha text-ameixa"}`}>
            outra
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              placeholder="nº"
              value={textoMeta}
              onChange={(e) => {
                const v = Math.min(999, Math.round(Number(e.target.value)));
                setTextoMeta(e.target.value === "" ? "" : String(v));
                if (v > 0) mudar({ meta: v });
              }}
              aria-label="meta personalizada: quantos livros"
              className="h-7 w-14 rounded-[4px] bg-creme px-2 text-center text-[13px] text-ameixa outline-none"
            />
          </label>
        </div>
      </fieldset>
    </div>
  );
}

// ───────── aparência ─────────

const ESTANTES: [EstiloEstante, string][] = [
  ["auto", "automático"],
  ["clara", "madeira clara"],
  ["escura", "madeira escura"],
  ["tema", "cor do tema"],
  ["minimalista", "minimalista"],
];
const DECORACOES: [Decoracao, string, string][] = [
  ["minimal", "minimal", "só o essencial"],
  ["editorial", "editorial", "equilíbrio"],
  ["expressive", "expressive", "mais presença"],
];

function AparenciaSecao({ r, mudar, escuro, onEscuro, abrirPrevia }: { r: Rascunho; mudar: (d: Partial<Rascunho>) => void; escuro: boolean; onEscuro: (v: boolean) => void; abrirPrevia: () => void }) {
  const atual = temaApp(r.tema);
  const legado = ehTemaLegado(r.tema) ? temas.find((t) => t.id === r.tema) : undefined;
  const nivel = r.decoracao ?? atual?.decoracao ?? "editorial";
  const segmento = (on: boolean) =>
    `flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[5px] text-[13px] font-semibold ${on ? "bg-creme text-ameixa shadow-[0_1px_3px_rgba(0,0,0,.12)]" : "text-tinta-suave hover:text-ameixa"}`;

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-revista text-[22px] leading-none text-ameixa italic">do seu jeito.</p>
          <p className="mt-1.5 text-[13px] text-cinza">A identidade visual do seu perfil.</p>
        </div>
        <button type="button" onClick={abrirPrevia} className="flex h-10 flex-none items-center rounded-[6px] border border-bege px-3.5 text-[13px] font-semibold text-bordo xl:hidden">
          ver prévia
        </button>
      </div>

      {/* só a prévia: claro ou escuro (a preferência do app fica em configurações) */}
      <div role="radiogroup" aria-label="ver a prévia em" className="flex max-w-[260px] gap-1 rounded-[7px] bg-papel p-1">
        {([[false, "prévia clara"], [true, "prévia escura"]] as const).map(([v, nome]) => (
          <button key={nome} type="button" role="radio" aria-checked={escuro === v} onClick={() => onEscuro(v)} className={segmento(escuro === v)}>
            {nome}
          </button>
        ))}
      </div>

      {/* os oito temas */}
      <section aria-labelledby="t-temas">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 id="t-temas" className={tituloSecao}>
            escolha seu tema
          </h2>
          {atual ? <span className="text-[12px] text-cinza">{atual.descricao}</span> : null}
        </div>
        <div role="radiogroup" aria-labelledby="t-temas" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {TEMAS_APP.map((t) => {
            const v = escuro ? t.escuro : t.claro;
            const on = atual?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${t.nome} — ${t.descricao}`}
                onClick={() => mudar({ tema: t.id })}
                className={`group relative flex h-[118px] flex-col overflow-hidden rounded-[6px] border text-left transition-colors ${on ? "border-bordo ring-1 ring-bordo" : "border-linha hover:border-bege"}`}
                style={{ background: v.fundo, color: v.texto }}
              >
                <MiniaturaTema id={t.id} escuro={escuro} />
                <span className="flex flex-1 flex-col justify-between px-2.5 pt-2 pb-2">
                  <span className="flex items-center gap-1.5">
                    <span style={{ color: v.primaria }}>
                      <TemaSimbolo simbolo={t.simbolo} tamanho={14} />
                    </span>
                    <span className="truncate text-[12px] font-semibold">{t.nome}</span>
                  </span>
                  <span className="flex gap-1">
                    {[v.primaria, v.secundaria, v.acento, v.acento2 ?? v.superficie].map((c, i) => (
                      <span key={i} className="size-3 rounded-full" style={{ background: c, boxShadow: `inset 0 0 0 1px ${v.borda}` }} />
                    ))}
                  </span>
                </span>
                {on ? (
                  <span aria-hidden className="absolute top-1.5 right-1.5 flex size-[18px] items-center justify-center rounded-full" style={{ background: v.primaria, color: v.sobrePrimaria }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        {legado ? (
          <p className="mt-3 rounded-[6px] border border-dashed border-bege px-3 py-2.5 text-[12px] text-tinta-suave">
            você está usando <b className="text-ameixa">{legado.nome}</b>, um tema da coleção anterior. ele continua valendo até você escolher um dos novos.
          </p>
        ) : null}
      </section>

      {/* estante */}
      <section aria-labelledby="t-estante">
        <h2 id="t-estante" className={tituloSecao}>
          estilo da estante
        </h2>
        <div role="radiogroup" aria-labelledby="t-estante" className="mt-3 flex flex-wrap gap-2">
          {ESTANTES.map(([id, nome]) => {
            const on = (r.estiloEstante ?? "auto") === id;
            const cor = id === "auto" ? (corDaEstanteApp("auto", atual, escuro) ?? "#9A6B43") : id === "clara" ? "#D8B98F" : (corDaEstanteApp(id, atual, escuro) ?? "#9A6B43");
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => mudar({ estiloEstante: id })}
                className={`inline-flex min-h-10 items-center gap-2 rounded-[6px] border px-3 text-[13px] font-semibold ${on ? "border-bordo bg-rosa-fundo text-bordo" : "border-linha text-tinta-suave hover:border-bege"}`}
              >
                <span aria-hidden className={id === "minimalista" ? "h-[2px] w-4" : "h-[6px] w-4 rounded-[1px]"} style={{ background: cor }} />
                {nome}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-cinza">muda só a aparência da estante; os livros continuam iguais.</p>
      </section>

      {/* decoração */}
      <section aria-labelledby="t-deco">
        <h2 id="t-deco" className={tituloSecao}>
          elementos decorativos
        </h2>
        <div role="radiogroup" aria-labelledby="t-deco" className="mt-3 flex max-w-[460px] gap-1 rounded-[7px] bg-papel p-1">
          {DECORACOES.map(([id, nome, sub]) => (
            <button key={id} type="button" role="radio" aria-checked={nivel === id} onClick={() => mudar({ decoracao: id })} className={`${segmento(nivel === id)} flex-col !gap-0 py-1.5`}>
              <span>{nome}</span>
              <span className="text-[10px] font-normal text-cinza">{sub}</span>
            </button>
          ))}
        </div>
      </section>

    </div>
  );
}

/** o arquétipo de nas entrelinhas: aparece (ou não) como uma linha discreta abaixo do @ */
function CartaVisivel({ r, mudar }: { r: Rascunho; mudar: (d: Partial<Rascunho>) => void }) {
  const resultado = useEntrelinhas((s) => s.resultado);
  const tratamento = usePerfil((s) => s.tratamento);
  const carta = r.cartaLiteraria?.carta ?? resultado?.carta;
  if (!ehCarta(carta)) return null;
  const visivel = !!r.cartaLiteraria;
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[6px] border border-linha px-3.5 py-3">
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold text-ameixa">Mostrar meu arquétipo literário</span>
        <span className="mt-0.5 block text-[12px] text-cinza">✧ {nomeDaCarta(carta, tratamento)}, abaixo do seu @. Respostas e pontos nunca aparecem.</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={visivel}
        onChange={(e) => mudar({ cartaLiteraria: e.target.checked ? { carta, em: new Date().toISOString(), forma: tratamento ?? undefined } : null })}
        className="mt-1 size-5 flex-none accent-[var(--color-bordo)]"
      />
    </label>
  );
}

export default function EditarPerfilPage() {
  const hidratado = useHidratado();
  const p = usePerfil();
  if (!hidratado) return <AppShell aba="perfil">{null}</AppShell>;
  return (
    <Formulario
      inicial={{
        nome: p.nome,
        usuario: p.usuario,
        frase: p.frase,
        meta: p.meta,
        tema: p.tema,
        foto: p.foto,
        capa: p.capa,
        capaImagem: p.capaImagem,
        capaPosY: p.capaPosY ?? 50,
        estiloEstante: p.estiloEstante ?? "auto",
        decoracao: p.decoracao ?? null,
        cartaLiteraria: p.cartaLiteraria ?? null,
      }}
    />
  );
}
