"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { avisar } from "@/lib/aviso";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { CitacaoManual } from "@/components/perfil/CitacaoManual";
import { Titulo } from "@/components/ui/Titulo";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { ehCarta, nomeDaCarta } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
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
import { metas, pilhasDeGostos, temas } from "@/lib/dados";
import { reduzirImagem } from "@/lib/imagem";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import { ehTemaLegado, temaApp, type EstiloEstante } from "@/lib/temas";
import { SeletorDeTema } from "@/components/ui/SeletorDeTema";
import { usePerfil, type Perfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Topo } from "@/components/ui/Topo";

const LIMITE_FRASE = 120;
const rotulo = "mb-2 block text-[11px] leading-[14px] font-semibold tracking-[.12em] text-bordo uppercase";
const caixa =
  "h-11 w-full rounded-[8px] border border-bege bg-creme-quente px-4 text-[15px] text-ameixa outline-none focus:border-bordo focus:ring-1 focus:ring-bordo";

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
  | "favoritos"
  | "citacaoPerfil"
  | "gostos"
> & { metaProximoAno?: number | null; cadernoPublico: boolean };
/** o que foi editado e ainda não salvo fica no aparelho: recarregar ou fechar o app não perde nada */
type Guardado = { r?: Partial<Rascunho>; pessoa?: Partial<DadosPessoais>; textoMeta?: string; textoProximo?: string };
const chaveDoRascunho = () => `bookside-rascunho-perfil:${useNuvem.getState().usuario?.id ?? "aparelho"}`;
function lerRascunho(): Guardado | null {
  try { return JSON.parse(localStorage.getItem(chaveDoRascunho()) ?? "null"); } catch { return null; }
}
function guardarRascunho(g: Guardado | null) {
  try {
    if (g) localStorage.setItem(chaveDoRascunho(), JSON.stringify(g));
    else localStorage.removeItem(chaveDoRascunho());
  } catch {} // sem espaço (imagem grande): segue sem rascunho
}
/** só os campos que mudaram em relação à base */
const mudancas = (r: Rascunho, base: Rascunho) =>
  Object.fromEntries(Object.entries(r).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k as keyof Rascunho]))) as Partial<Rascunho>;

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
  const [guardado] = useState(lerRascunho);
  const [recuperado, setRecuperado] = useState(!!guardado);
  const [r, setR] = useState<Rascunho>({ ...inicial, ...guardado?.r });
  const metaSolta = (m: Rascunho["meta"]) => (typeof m === "number" && !metas.some((x) => x.valor === m) ? String(m) : "");
  const [textoProximo, setTextoProximo] = useState(guardado?.textoProximo ?? (inicial.metaProximoAno == null ? "" : String(inicial.metaProximoAno)));
  const [textoMeta, setTextoMeta] = useState(() => guardado?.textoMeta ?? metaSolta(inicial.meta));
  // a conta pode chegar depois da tela abrir: sem nada editado, o formulário acompanha
  const [base, setBase] = useState(inicial);
  const assinatura = JSON.stringify(inicial);
  if (assinatura !== JSON.stringify(base)) {
    const meus = mudancas(r, base);
    if (Object.keys(meus).length) setR({ ...inicial, ...meus });
    else {
      setR(inicial);
      setTextoMeta(metaSolta(inicial.meta));
      setTextoProximo(inicial.metaProximoAno == null ? "" : String(inicial.metaProximoAno));
    }
    setBase(inicial);
  }
  // privado: fica na conta, fora do rascunho do perfil
  const [pessoaMudou, setPessoaMudou] = useState<Partial<DadosPessoais>>(guardado?.pessoa ?? {});
  const pessoa = { ...dadosDaConta(useNuvem((s) => s.usuario)), ...pessoaMudou };
  const [erroPessoa, setErroPessoa] = useState(false);
  // links antigos (?aba=…) descem direto para a parte certa
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("aba");
    const alvo = { identidade: "sec-tema", aparencia: "sec-tema", leitura: "sec-leitura", privacidade: "sec-privacidade" }[c ?? ""];
    if (alvo) requestAnimationFrame(() => document.getElementById(alvo)?.scrollIntoView());
  }, []);
  const fotoRef = useRef<HTMLInputElement>(null);
  const [fotoParaAjustar, setFotoParaAjustar] = useState<string | null>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const [capaParaAjustar, setCapaParaAjustar] = useState<string | null>(null);
  const [imagemOcupada,setImagemOcupada]=useState(false);
  const [menuImagem, setMenuImagem] = useState(false);
  const [folha, setFolha] = useState<null | "favoritos" | "citacao" | "generos">(null);
  const livrosDaEstante = usePerfil((x) => x.livros);
  const [erroImagem,setErroImagem]=useState<string|null>(null);
  async function selecionarImagem(f:File, tipo:"foto"|"capa"="foto"){
    setErroImagem(null);setImagemOcupada(true);
    try {if(tipo==="foto")setFotoParaAjustar(await reduzirImagem(f,1600,0.9));else setCapaParaAjustar(await reduzirImagem(f,3000,0.92))}
    catch {setErroImagem("Não foi possível abrir essa imagem. Escolha outro arquivo, como JPG ou PNG.")}
    finally {setImagemOcupada(false)}
  }
  const mudar = (d: Partial<Rascunho>) => setR((x) => ({ ...x, ...d }));
  const [situacaoUsuario, setSituacaoUsuario] = useState<SituacaoUsuario>("verificando");
  const usuarioAntigo = inicial.usuario;
  const usuarioOk = r.usuario === usuarioAntigo || situacaoUsuario === "ok" || situacaoUsuario === "sem_internet";
  const valido = !!(r.nome.trim() && r.usuario.trim() && usuarioOk && (!pessoa.nascimento || !erroNoNascimento(pessoa.nascimento)));
  const escuro = useEscuroDe(usePerfil.getState().aparencia ?? "claro");
  const mudou = JSON.stringify(r) !== JSON.stringify(inicial) || Object.keys(pessoaMudou).length > 0;
  useEffect(() => {
    guardarRascunho(mudou ? { r: mudancas(r, inicial), pessoa: pessoaMudou, textoMeta, textoProximo } : null);
  });
  const descartar = () => {
    guardarRascunho(null);
    setRecuperado(false);
    setR(inicial);
    setPessoaMudou({});
    setTextoMeta(metaSolta(inicial.meta));
    setTextoProximo(inicial.metaProximoAno == null ? "" : String(inicial.metaProximoAno));
  };

  // com mudança pendente, qualquer link do app (voltar, menu, favoritos) pede confirmação antes de sair
  useEffect(() => {
    if (!mudou) return;
    let liberado = false;
    const aoClicar = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("href")?.startsWith("#") || link.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey) return;
      if (liberado) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmar("sair sem salvar? suas alterações serão perdidas.", { sim: "sair sem salvar", nao: "continuar editando", perigo: true }).then((ok) => {
        if (!ok) return;
        liberado = true;
        guardarRascunho(null);
        (link as HTMLElement).click();
      });
    };
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, [mudou]);

  async function salvar() {
    if (!valido || imagemOcupada || fotoParaAjustar || capaParaAjustar) return;
    const forma = pessoaMudou.genero ? formaDoGenero(pessoaMudou.genero) : null;
    const { metaProximoAno, cadernoPublico, ...campos } = r;
    const atual = usePerfil.getState();
    const ano = new Date().getFullYear();
    const metasPorAno = { ...(atual.metasPorAno ?? {}) };
    if (campos.meta !== inicial.meta) metasPorAno[ano] = campos.meta;
    if (metaProximoAno !== inicial.metaProximoAno && metaProximoAno !== undefined) metasPorAno[ano + 1] = metaProximoAno;
    atualizar({
      ...campos,
      ...(campos.meta !== inicial.meta ? { metaAno: ano } : {}),
      ...(campos.meta !== inicial.meta || metaProximoAno !== inicial.metaProximoAno ? { metasPorAno } : {}),
      ...(cadernoPublico !== inicial.cadernoPublico ? { caderno: { ...atual.caderno, publico: cadernoPublico } } : {}),
      nome: r.nome.trim(),
      frase: r.frase.trim(),
      ...(forma ? { tratamento: forma, cartaLiteraria: r.cartaLiteraria ? { ...r.cartaLiteraria, forma } : null } : {}),
    });
    if (Object.keys(pessoaMudou).length) {
      setErroPessoa(false);
      if (!(await guardarDadosPessoais(pessoaMudou))) return setErroPessoa(true);
    }
    guardarRascunho(null);
    avisar("perfil salvo");
    router.push("/perfil");
  }

  const cores = coresDaCarteirinha(r.tema, escuro).frente;
  const favoritosEscolhidos = r.favoritos.map((id) => livrosDaEstante.find((l) => l.id === id)).filter((l): l is NonNullable<typeof l> => !!l).slice(0, 4);
  const atual = temaApp(r.tema);
  const legado = ehTemaLegado(r.tema) ? temas.find((t) => t.id === r.tema) : undefined;
  const meta = typeof r.meta === "number" ? r.meta : null;
  const outra = textoMeta !== "" && meta === Number(textoMeta);
  const ocupada = imagemOcupada || !!fotoParaAjustar || !!capaParaAjustar;
  const linhaCampo = "block h-11 w-full border-b border-dashed border-current/35 bg-transparent text-center outline-none placeholder:opacity-55 focus:border-solid focus:border-current";
  const abrirFoto = () => { setErroImagem(null); fotoRef.current?.click(); };
  const abrirCapa = () => { setErroImagem(null); capaRef.current?.click(); };
  const acaoImagem = "min-h-10 text-[13px] font-semibold underline underline-offset-4 disabled:opacity-50";

  return (
    <AppShell aba="perfil" menuCelular={false}>
      <div className="largura-app">
      <div className="mx-auto w-full max-w-[720px] px-6 pt-4 pb-10 lg:mx-0 lg:max-w-[1000px] lg:px-0 lg:pt-8">
        <Topo padrao="/perfil" rotulo="perfil">editar perfil</Topo>
        {recuperado && mudou ? (
          <p role="status" className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-2xl border border-linha bg-creme-quente px-4 pt-3 pb-1 text-[13px] text-ameixa">
            recuperamos o que você não tinha salvado.
            <button type="button" onClick={descartar} className="min-h-10 font-semibold text-bordo underline underline-offset-4">descartar</button>
          </p>
        ) : null}

        <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-10">
        {/* a carteirinha como vai ficar: cada parte se toca para mudar */}
        <div className="lg:sticky lg:top-24">
        <div className="relative overflow-hidden rounded-[16px]" style={{ background: cores.fundo, color: cores.texto }}>
          {/* capa: tocar abre as opções dela */}
          <button type="button" onClick={() => setMenuImagem((v) => !v)} aria-expanded={menuImagem} aria-label="capa e foto do perfil"
            className={`block w-full ${r.capaImagem ? "h-24 bg-cover" : "h-10"}`} style={r.capaImagem ? { backgroundImage: `url("${r.capaImagem}")`, backgroundPosition: `center ${r.capaPosY ?? 50}%` } : undefined}>
            <span className="absolute top-2.5 right-2.5 z-10 grid size-8 place-items-center rounded-full bg-black/40 text-white">
              <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10zM14 7l3 3" /></svg>
            </span>
          </button>
          <div className="flex flex-col items-center px-5 pb-3">
            <button type="button" onClick={abrirFoto} disabled={imagemOcupada} aria-label={r.foto ? "Trocar foto de perfil" : "Adicionar foto de perfil"} className={`relative size-[92px] rounded-full disabled:opacity-60 ${r.capaImagem ? "-mt-12" : "-mt-3"}`}>
              <span className="grid size-full place-items-center overflow-hidden rounded-full border-4 border-creme bg-papel text-ameixa">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.foto ? <img src={r.foto} alt="" className="size-full object-cover object-[50%_30%]" /> : <IconeImagem tipo="pessoa" />}
              </span>
              <span className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full bg-[#FFFCF6] text-[#3C1420] shadow"><IconeImagem tipo="foto" /></span>
            </button>
            {menuImagem ? (
              <div role="menu" className="mt-2 flex flex-wrap justify-center gap-2">
                {[
                  [r.foto ? "trocar foto" : "pôr foto", abrirFoto, true],
                  ["ajustar foto", () => setFotoParaAjustar(r.foto), !!r.foto],
                  ["tirar foto", () => mudar({ foto: null }), !!r.foto],
                  [r.capaImagem ? "trocar capa" : "pôr uma capa", abrirCapa, true],
                  ["ajustar capa", () => setCapaParaAjustar(r.capaImagem), !!r.capaImagem],
                  ["tirar capa", () => mudar({ capaImagem: null, capaPosY: 50 }), !!r.capaImagem],
                ].filter((x) => x[2]).map(([nome, fn]) => (
                  <button key={String(nome)} type="button" role="menuitem" disabled={imagemOcupada} onClick={() => { setMenuImagem(false); (fn as () => void)(); }} className="min-h-9 rounded-pill bg-white/60 px-4 text-[13px] font-semibold text-[#3b2a2f] disabled:opacity-50">{String(nome)}</button>
                ))}
              </div>
            ) : null}
            <input aria-label="Nome de exibição" value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} placeholder="seu nome" className={`${linhaCampo} mt-2 text-[20px] font-bold`} />
            <input aria-label="Frase do perfil" value={r.frase} maxLength={LIMITE_FRASE} onChange={(e) => mudar({ frase: e.target.value })} placeholder="escreva sua bio" className={`${linhaCampo} font-sans text-[15px]`} />
            {/* favoritos: tocar abre a escolha */}
            <button type="button" onClick={() => setFolha("favoritos")} aria-label="escolher os favoritos do perfil" className="mt-3 flex w-full justify-center gap-2 border-t pt-3" style={{ borderColor: `${cores.texto}1f` }}>
              {Array.from({ length: 4 }, (_, k) => {
                const l = favoritosEscolhidos[k];
                return l
                  ? <span key={l.id} className="w-[46px]"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>
                  : <span key={`vazio-${k}`} className="grid h-[69px] w-[46px] place-items-center rounded-[4px] border-[1.5px] border-dashed text-[17px]" style={{ borderColor: `${cores.texto}55`, color: `${cores.texto}88` }}>+</span>;
              })}
            </button>
            <button type="button" onClick={() => setFolha("citacao")} className="mt-3 flex min-h-9 items-center gap-2 self-end rounded-pill px-3 text-[12px] font-semibold" style={{ background: `${cores.texto}14` }}>
              <span aria-hidden>↻</span> {r.citacaoPerfil ? "citação do verso" : "pôr uma citação"}
            </button>
          </div>
        </div>
        <p className="mt-2 text-center text-[12px] text-cinza">toque na foto, na capa, no nome, na bio ou nos favoritos para mudar.</p>
        {erroImagem ? <p role="alert" className="mt-2 text-[13px] text-erro">{erroImagem}</p> : null}
        </div>

        <div>
        <Bloco id="sec-tema" titulo="o tema">
          <SeletorDeTema valor={atual?.id} escuro={escuro} aoMudar={(tema) => mudar({ tema })} rotulo="Tema do perfil" />
          {legado ? <p className="mt-2 text-[13px] text-cinza">você está usando {legado.nome}, de uma coleção anterior. ele vale até você escolher outro.</p> : null}
        </Bloco>

        <Bloco titulo="seu @">
          <CampoUsuario valor={r.usuario} nome={r.nome} onChange={(u) => mudar({ usuario: u })} onSituacao={setSituacaoUsuario} />
          <p className="mt-2 text-[13px] text-cinza">
            {r.usuario !== usuarioAntigo ? <>seu link vai mudar para <b className="text-ameixa">/u/{r.usuario || "…"}</b>, e você passa a entrar com o @ novo.</> : <>seu perfil: <b className="text-ameixa">/u/{r.usuario}</b></>}
          </p>
        </Bloco>

        <Bloco id="sec-leitura" titulo="sua leitura">
          <div className="divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
            <fieldset className="py-4">
              <legend className="float-left w-full text-[15px] font-semibold text-ameixa">meta de {new Date().getFullYear()}</legend>
              <div className="clear-both flex flex-wrap gap-2 pt-2">
                {metas.map((m) => (
                  <button key={String(m.valor)} type="button" aria-pressed={r.meta === m.valor} onClick={() => { setTextoMeta(""); mudar({ meta: m.valor }); }} className={`h-10 min-w-12 rounded-pill px-4 text-[13px] font-semibold ${r.meta === m.valor && !outra ? "bg-bordo text-creme" : "bg-linha/60 text-cinza"}`}>
                    {m.valor ?? "sem meta"}
                  </button>
                ))}
              </div>
              <label className="mt-3 block text-xs font-semibold text-ameixa">Ou digite outra quantidade
                <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} placeholder="ex.: 27" value={textoMeta} aria-label="Meta personalizada: quantos livros"
                  onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setTextoMeta(v); mudar({ meta: Number(v) > 0 ? Number(v) : null }); }}
                  className="mt-1 h-11 w-full rounded-xl border border-campo bg-creme px-3 text-base text-ameixa" />
              </label>
            </fieldset>
            <fieldset className="py-4">
              <legend className="float-left w-full text-[15px] font-semibold text-ameixa">meta de {new Date().getFullYear() + 1}</legend>
              <div className="clear-both flex flex-wrap gap-2 pt-2">
                <label className="flex-1 text-xs text-cinza">Quantidade de livros<input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} placeholder="ex.: 27" value={textoProximo} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setTextoProximo(v); mudar({ metaProximoAno: Number(v) > 0 ? Number(v) : null }); }} className="mt-1 block h-11 w-full rounded-xl border border-campo bg-creme px-3 text-base text-ameixa" /></label>
                <button type="button" aria-pressed={r.metaProximoAno === null} onClick={() => { setTextoProximo(""); mudar({ metaProximoAno: null }); }} className={`self-end h-11 rounded-full px-4 text-sm font-semibold ${r.metaProximoAno === null ? "bg-bordo text-creme" : "border border-linha text-cinza"}`}>sem meta</button>
              </div>
              <p className="mt-2 text-xs text-cinza">Válida a partir de 1º de janeiro do próximo ano.</p>
            </fieldset>
            <button type="button" onClick={() => setFolha("generos")} className="flex min-h-14 w-full items-center gap-3 py-3 text-left">
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-ameixa">gêneros favoritos</span><span className="block truncate text-[13px] text-cinza">{r.gostos.length ? r.gostos.join(" · ") : "nenhum escolhido"}</span></span>
              <span aria-hidden className="text-bordo/60">›</span>
            </button>
          </div>
        </Bloco>

        <Bloco id="sec-caderno" titulo="seu caderninho">
          <button type="button" role="switch" aria-label="Mostrar no meu perfil" aria-checked={r.cadernoPublico} onClick={() => mudar({ cadernoPublico: !r.cadernoPublico })} className="flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-linha bg-creme-quente p-4 text-left"><span><span className="block text-sm font-semibold">Mostrar no meu perfil</span><span className="block text-xs text-cinza">{r.cadernoPublico ? "Outros leitores podem folhear as páginas." : "Só você pode ver."}</span></span><span className={`rounded-full px-3 py-2 text-xs font-semibold ${r.cadernoPublico ? "bg-bordo text-creme" : "bg-linha text-ameixa"}`}>{r.cadernoPublico ? "visível" : "privado"}</span></button>
        </Bloco>
        <Bloco id="sec-privacidade" titulo="só seu">
          <details className="rounded-2xl border border-linha bg-creme-quente px-4 [&[open]>summary>span:last-child]:rotate-90">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3">
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-ameixa">dados pessoais</span><span className="block text-[13px] text-cinza">gênero e nascimento · ficam na sua conta, fora do perfil público</span></span>
              <span aria-hidden className="text-bordo/60 transition-transform">›</span>
            </summary>
            <div className="space-y-4 pb-4">
              <CamposPessoais valor={pessoa} mudar={(d) => setPessoaMudou((x) => ({ ...x, ...d }))} classeRotulo={rotulo} classeCampo={`${caixa} block`} />
              <CartaVisivel r={r} mudar={mudar} />
            </div>
          </details>
          {erroPessoa ? <p role="alert" ref={(el) => el?.scrollIntoView({ block: "center" })} className="mt-2 text-[13px] text-erro">não conseguimos salvar seus dados pessoais. tente salvar de novo.</p> : null}
        </Bloco>
        </div>
        </div>

        {folha === "favoritos" ? <FolhaFavoritos escolhidos={r.favoritos} mudar={(favoritos) => mudar({ favoritos })} fechar={() => setFolha(null)} /> : null}
        {folha === "citacao" ? <FolhaCitacao atual={r.citacaoPerfil ?? null} mudar={(citacaoPerfil) => mudar({ citacaoPerfil })} fechar={() => setFolha(null)} /> : null}
        {folha === "generos" ? <FolhaGeneros gostos={r.gostos} mudar={(gostos) => mudar({ gostos })} fechar={() => setFolha(null)} /> : null}

        {/* um salvar para tudo, só quando há o que salvar */}
        {mudou ? (
          <div className="sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 mt-6">
            <button type="button" onClick={salvar} disabled={!valido || ocupada} className="min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme shadow-lg disabled:opacity-60">
              salvar
            </button>
          </div>
        ) : null}
      </div>

      <input
        ref={fotoRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) await selecionarImagem(f);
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
          if (f) await selecionarImagem(f, "capa");
        }}
      />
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
      </div>
    </AppShell>
  );
}

function IconeImagem({tipo}:{tipo:"foto"|"pessoa"}){return <svg aria-hidden width={tipo==="pessoa"?27:16} height={tipo==="pessoa"?27:16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{tipo==="foto"?<><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/></>:<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>}</svg>}

const ESTANTES: [EstiloEstante, string][] = [
  ["auto", "automático"],
  ["clara", "madeira clara"],
  ["escura", "madeira escura"],
  ["tema", "cor do tema"],
  ["minimalista", "minimalista"],
];
function Bloco({ id, titulo, children }: { id?: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-6">
      <Titulo>{titulo}</Titulo>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Linha({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex min-h-12 items-center justify-between text-[15px] font-semibold text-ameixa">
      {children} <span aria-hidden className="text-bordo">›</span>
    </Link>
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
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[8px] border border-linha px-4 py-3">
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-ameixa">Mostrar meu arquétipo literário</span>
        <span className="mt-1 block text-[12px] text-cinza">✧ {nomeDaCarta(carta, tratamento)}, abaixo do seu @. Respostas e pontos nunca aparecem.</span>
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
  if (!hidratado) return <AppShell aba="perfil"><Carregamento painel texto="abrindo seus dados…" forma="ficha"/></AppShell>;
  return (
    <Formulario
      inicial={{
        nome: p.nome,
        usuario: p.usuario,
        frase: p.frase,
        meta: p.meta,
        metaProximoAno: p.metasPorAno?.[new Date().getFullYear() + 1],
        cadernoPublico: !!p.caderno && p.caderno.publico !== false,
        tema: p.tema,
        foto: p.foto,
        capa: p.capa,
        capaImagem: p.capaImagem,
        capaPosY: p.capaPosY ?? 50,
        estiloEstante: p.estiloEstante ?? "auto",
        decoracao: p.decoracao ?? null,
        cartaLiteraria: p.cartaLiteraria ?? null,
        favoritos: p.favoritos ?? [],
        citacaoPerfil: p.citacaoPerfil ?? null,
        gostos: p.gostos ?? [],
      }}
    />
  );
}


const semAcentoE = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** a folha que sobe de baixo (no computador, no meio da tela) */
function Folha({ titulo, destaque, fechar, children }: { titulo: string; destaque: string; fechar: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [fechar]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`${titulo} ${destaque}`} className="fixed inset-0 z-50 flex items-end justify-center bg-[#38252c]/45 sm:items-center" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="flex max-h-[85dvh] w-full max-w-[560px] flex-col rounded-t-[24px] bg-creme-quente px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[16px]">
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-linha sm:hidden" />
        <p className="text-[17px] font-extrabold text-bordo">{titulo} <i className="font-normal" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{destaque}</i></p>
        <div className="mt-1 min-h-0 flex-1 overflow-y-auto">{children}</div>
        <button type="button" onClick={fechar} className="mt-4 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme">pronto</button>
      </div>
    </div>
  );
}

/** até 4 favoritos, escolhidos da estante de favoritos (livros com coração) */
function FolhaFavoritos({ escolhidos, mudar, fechar }: { escolhidos: string[]; mudar: (ids: string[]) => void; fechar: () => void }) {
  const livros = usePerfil((x) => x.livros);
  const [termo, setTermo] = useState("");
  const MAX = 4;
  const ids = escolhidos.filter((id) => livros.some((l) => l.id === id)).slice(0, MAX);
  const daEstante = livros.filter((l) => l.amei);
  const limpo = semAcentoE(termo.trim());
  const lista = livros.filter((l) => l.amei || ids.includes(l.id))
    .sort((a, b) => Number(ids.includes(b.id)) - Number(ids.includes(a.id)) || (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(a.lidoEm ?? a.adicionadoEm ?? ""))
    .filter((l) => !limpo || semAcentoE(`${tituloLimpo(l.titulo)} ${l.autor}`).includes(limpo));
  const alternar = (id: string) => mudar(ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < MAX ? [...ids, id] : ids);
  return (
    <Folha titulo="seus" destaque="favoritos" fechar={fechar}>
      {!daEstante.length && !ids.length ? (
        <div className="py-2 text-[13.5px] leading-snug text-ameixa">
          <p className="font-semibold">você ainda não tem livros na estante de favoritos.</p>
          <p className="mt-2 text-cinza">para favoritar, abra a página de um livro e toque no coração ♡ (ou marque o coração quando der a nota na ficha). os favoritos aparecem aqui para você escolher até 4.</p>
          <Link href="/estantes" className="mt-3 inline-flex min-h-10 items-center rounded-full border border-bordo/40 px-4 text-[13px] font-semibold text-bordo">ir para as estantes</Link>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-cinza">{ids.length >= MAX ? "já tem 4: toque num escolhido para tirar e trocar." : `escolha até 4 da sua estante de favoritos · ${ids.length} de 4`}</p>
          {daEstante.length > 8 ? <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="procurar nos seus favoritos" aria-label="procurar nos seus favoritos" className="mt-3 h-10 w-full rounded-pill border border-campo bg-creme px-4 text-[16px] outline-none focus:border-bordo" /> : null}
          <ul className="mt-3 grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-5">
            {lista.map((l) => {
              const on = ids.includes(l.id);
              const cheio = !on && ids.length >= MAX;
              return (
                <li key={l.id}>
                  <button type="button" disabled={cheio} aria-pressed={on} onClick={() => alternar(l.id)} className="relative block w-full text-left disabled:opacity-40">
                    <span className={`block rounded-[4px] ${on ? "outline-2 outline-offset-2 outline-bordo" : ""}`}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>
                    {on ? <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-creme-quente bg-bordo text-[12px] text-creme">✓</span> : null}
                    <span className="mt-1 block truncate text-[11px] text-ameixa">{tituloLimpo(l.titulo)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Folha>
  );
}

/** a citação do verso da carteirinha, entre os trechos já guardados */
function FolhaCitacao({ atual, mudar, fechar }: { atual: Rascunho["citacaoPerfil"]; mudar: (c: Rascunho["citacaoPerfil"]) => void; fechar: () => void }) {
  const livros = usePerfil((x) => x.livros);
  const opcoes = livros.flatMap((l) => [
    ...(l.citacao?.trim() ? [{ texto: l.citacao.trim(), livro: l.titulo, autor: l.autor, livroId: l.id }] : []),
    ...(l.trechos ?? []).filter((t) => t.texto?.trim()).map((t) => ({ texto: t.texto.trim(), livro: l.titulo, autor: l.autor, livroId: l.id })),
  ]);
  return (
    <Folha titulo="a" destaque="citação" fechar={fechar}>
      <p className="text-[13px] text-cinza">aparece no verso da sua carteirinha.</p>
      {atual?.texto ? (
        <figure className="mt-3 rounded-[20px] bg-bordo px-5 py-5 text-creme">
          <span aria-hidden className="block font-revista text-[40px] leading-[.6] text-manteiga">“</span>
          <blockquote className="mt-1 font-revista text-[19px] leading-[1.35] italic">{atual.texto}</blockquote>
          {atual.autor || atual.livro ? <figcaption className="mt-3 text-[12px] opacity-80">{[atual.autor, atual.livro && tituloLimpo(atual.livro)].filter(Boolean).join(" · ")}</figcaption> : null}
          <button type="button" onClick={() => mudar(null)} className="mt-3 min-h-9 text-[13px] font-semibold text-manteiga">tirar da carteirinha</button>
        </figure>
      ) : null}
      <CitacaoManual key={`${atual?.texto ?? ""}|${atual?.autor ?? ""}`} atual={atual} onSalvar={(c) => { mudar(c); fechar(); }} />
      {opcoes.length ? (
        <>
          <p className="mt-5 mb-2 text-[12px] font-bold tracking-wide text-cinza uppercase">dos seus trechos</p>
          <ul className="grid gap-2 pb-1">
            {opcoes.slice(0, 80).map((o, i) => {
              const on = atual?.texto === o.texto;
              return (
                <li key={i}>
                  <button type="button" aria-pressed={on} onClick={() => mudar(on ? null : o)} className={`flex w-full items-start gap-3 rounded-[16px] border p-4 text-left transition-colors ${on ? "border-bordo bg-rosa-fundo" : "border-linha bg-creme"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-4 block font-revista text-[16px] leading-[1.4] text-ameixa italic">“{o.texto}”</span>
                      <span className="mt-2 block truncate text-[12px] text-cinza">{o.autor} · {tituloLimpo(o.livro)}</span>
                    </span>
                    <span aria-hidden className={`mt-0.5 grid size-6 flex-none place-items-center rounded-full border text-[13px] ${on ? "border-bordo bg-bordo text-creme" : "border-bege text-transparent"}`}>✓</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-[13.5px] leading-snug text-cinza">você ainda não guardou trechos. marque um trecho na ficha de um livro (ou importe os destaques do Kindle) e ele aparece aqui.</p>
      )}
    </Folha>
  );
}

/** os gêneros favoritos */
function FolhaGeneros({ gostos, mudar, fechar }: { gostos: string[]; mudar: (g: string[]) => void; fechar: () => void }) {
  return (
    <Folha titulo="gêneros" destaque="favoritos" fechar={fechar}>
      <div className="mt-2 flex flex-wrap gap-2">
        {pilhasDeGostos.flat().map((g) => {
          const on = gostos.includes(g.nome);
          return <button key={g.nome} type="button" aria-pressed={on} onClick={() => mudar(on ? gostos.filter((x) => x !== g.nome) : [...gostos, g.nome])} className={`min-h-9 rounded-pill px-4 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "bg-creme text-ameixa"}`}>{g.nome}</button>;
        })}
      </div>
    </Folha>
  );
}

