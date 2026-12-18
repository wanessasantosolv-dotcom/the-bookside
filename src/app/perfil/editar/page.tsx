"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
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
import { metas, pilhasDeGostos, temas } from "@/lib/dados";
import { reduzirImagem } from "@/lib/imagem";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import { ehTemaLegado, temaApp, type EstiloEstante } from "@/lib/temas";
import { SeletorDeTema } from "@/components/ui/SeletorDeTema";
import { usePerfil, type Perfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const LIMITE_FRASE = 120;
const rotulo = "mb-1.5 block text-[11px] leading-[14px] font-semibold tracking-[.12em] text-bordo uppercase";
const caixa =
  "h-11 w-full rounded-[6px] border border-bege bg-creme-quente px-3.5 text-[15px] text-ameixa outline-none focus:border-bordo focus:ring-1 focus:ring-bordo";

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
  const [r, setR] = useState<Rascunho>(inicial);
  const metaSolta = (m: Rascunho["meta"]) => (typeof m === "number" && !metas.some((x) => x.valor === m) ? String(m) : "");
  const [textoMeta, setTextoMeta] = useState(() => metaSolta(inicial.meta));
  // a conta pode chegar depois da tela abrir: sem nada editado, o formulário acompanha
  const [base, setBase] = useState(inicial);
  const assinatura = JSON.stringify(inicial);
  if (assinatura !== JSON.stringify(base)) {
    if (JSON.stringify(r) === JSON.stringify(base)) {
      setR(inicial);
      setTextoMeta(metaSolta(inicial.meta));
    }
    setBase(inicial);
  }
  // privado: fica na conta, fora do rascunho do perfil
  const [pessoaMudou, setPessoaMudou] = useState<Partial<DadosPessoais>>({});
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
    const aviso = (e: BeforeUnloadEvent) => {
      if (mudou) e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [mudou]);

  // com mudança pendente, qualquer link do app (voltar, menu, favoritos) pede confirmação antes de sair
  useEffect(() => {
    if (!mudou) return;
    const aoClicar = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("href")?.startsWith("#") || link.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey) return;
      if (window.confirm("Sair sem salvar? Suas alterações serão perdidas.")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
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
      setErroPessoa(false);
      if (!(await guardarDadosPessoais(pessoaMudou))) return setErroPessoa(true);
    }
    router.push("/perfil");
  }

  const cores = coresDaCarteirinha(r.tema, escuro).frente;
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
      <div className="mx-auto w-full max-w-[720px] px-6 pt-4 pb-10 lg:mx-0 lg:px-0 lg:pt-8">
        <Voltar padrao="/perfil" rotulo="perfil" className="-ml-1 inline-flex min-h-11 items-center px-1 text-[14px] font-semibold text-bordo" />
        <Titulo nivel="tela" className="mt-1">editar perfil</Titulo>

        {/* a carteirinha como vai ficar: o nome e a frase mudam aqui mesmo */}
        <div className="relative mt-4 overflow-hidden rounded-[20px]" style={{ background: cores.fundo, color: cores.texto }}>
          <button type="button" aria-label="editar capa e foto" aria-expanded={menuImagem} onClick={() => setMenuImagem((v) => !v)} className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-black/40 text-white">
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10zM14 7l3 3" /></svg>
          </button>
          {r.capaImagem ? <div className="h-24 bg-cover" style={{ backgroundImage: `url("${r.capaImagem}")`, backgroundPosition: `center ${r.capaPosY ?? 50}%` }} /> : null}
          <div className="flex flex-col items-center px-5 pb-4">
            <button type="button" onClick={abrirFoto} disabled={imagemOcupada} aria-label={r.foto ? "Trocar foto de perfil" : "Adicionar foto de perfil"} className={`relative size-[96px] rounded-full disabled:opacity-60 ${r.capaImagem ? "-mt-12" : "mt-5"}`}>
              <span className="grid size-full place-items-center overflow-hidden rounded-full border-4 border-creme bg-papel text-ameixa">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.foto ? <img src={r.foto} alt="" className="size-full object-cover object-[50%_30%]" /> : <IconeImagem tipo="pessoa" />}
              </span>
              <span className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full bg-creme shadow" style={{ color: cores.acento }}><IconeImagem tipo="foto" /></span>
            </button>
            <input aria-label="Nome de exibição" value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} placeholder="seu nome" className={`${linhaCampo} mt-3 text-[22px] font-bold`} />
            <input aria-label="Frase do perfil" value={r.frase} maxLength={LIMITE_FRASE} onChange={(e) => mudar({ frase: e.target.value })} placeholder="uma frase sua" className={`${linhaCampo} font-sans text-[16px]`} />
            {menuImagem ? (
              <div role="menu" className="mt-2 flex flex-wrap justify-center gap-1.5">
                {[
                  [r.capaImagem ? "trocar capa" : "pôr uma capa", abrirCapa, true],
                  ["ajustar capa", () => setCapaParaAjustar(r.capaImagem), !!r.capaImagem],
                  ["tirar capa", () => mudar({ capaImagem: null, capaPosY: 50 }), !!r.capaImagem],
                  ["ajustar foto", () => setFotoParaAjustar(r.foto), !!r.foto],
                  ["tirar foto", () => mudar({ foto: null }), !!r.foto],
                ].filter((x) => x[2]).map(([nome, fn]) => (
                  <button key={String(nome)} type="button" role="menuitem" disabled={imagemOcupada} onClick={() => { setMenuImagem(false); (fn as () => void)(); }} className="min-h-9 rounded-pill bg-white/55 px-3.5 text-[12.5px] font-semibold disabled:opacity-50">{String(nome)}</button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {erroImagem ? <p role="alert" className="mt-2 text-[13px] text-erro">{erroImagem}</p> : null}

        <Bloco id="sec-tema" titulo="o tema">
          <SeletorDeTema valor={atual?.id} escuro={escuro} aoMudar={(tema) => mudar({ tema })} rotulo="Tema do perfil" />
          {legado ? <p className="mt-2 text-[12.5px] text-cinza">você está usando {legado.nome}, de uma coleção anterior. ele vale até você escolher outro.</p> : null}
        </Bloco>

        <Bloco titulo="seu @">
          <CampoUsuario valor={r.usuario} nome={r.nome} onChange={(u) => mudar({ usuario: u })} onSituacao={setSituacaoUsuario} />
          <p className="mt-1.5 text-[12.5px] text-cinza">
            {r.usuario !== usuarioAntigo ? <>seu link vai mudar para <b className="text-ameixa">/u/{r.usuario || "…"}</b>, e você passa a entrar com o @ novo.</> : <>seu perfil: <b className="text-ameixa">/u/{r.usuario}</b></>}
          </p>
        </Bloco>

        <Bloco id="sec-leitura" titulo="sua leitura">
          <div className="divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
            <fieldset className="py-3.5">
              <legend className="float-left w-full text-[14px] font-semibold text-ameixa">meta de {new Date().getFullYear()}</legend>
              <div className="clear-both flex flex-wrap gap-2 pt-2">
                {metas.map((m) => (
                  <button key={String(m.valor)} type="button" aria-pressed={r.meta === m.valor} onClick={() => { setTextoMeta(""); mudar({ meta: m.valor }); }} className={`h-10 min-w-12 rounded-pill px-3.5 text-[13px] font-semibold ${r.meta === m.valor && !outra ? "bg-bordo text-creme" : "bg-linha/60 text-cinza"}`}>
                    {m.valor ?? "sem meta"}
                  </button>
                ))}
                <input type="number" inputMode="numeric" min={1} max={999} placeholder="outra" value={textoMeta} aria-label="meta personalizada: quantos livros"
                  onChange={(e) => {
                    const n = Math.min(999, Math.round(Number(e.target.value)));
                    setTextoMeta(e.target.value === "" ? "" : String(n));
                    if (n > 0) mudar({ meta: n });
                  }}
                  className={`h-10 w-20 rounded-pill text-center text-[13px] font-semibold outline-none ${outra ? "bg-bordo text-creme" : "bg-linha/60 text-ameixa"}`} />
              </div>
            </fieldset>
            <FavoritosAqui />
            <CitacaoAqui />
            <GenerosAqui />
          </div>
        </Bloco>

        <Bloco id="sec-privacidade" titulo="só seu">
          <p className="mb-3 text-[13px] text-cinza">ficam na sua conta, fora do perfil público.</p>
          <div className="space-y-4">
            <CamposPessoais valor={pessoa} mudar={(d) => setPessoaMudou((x) => ({ ...x, ...d }))} classeRotulo={rotulo} classeCampo={`${caixa} block`} />
            {erroPessoa ? <p role="alert" ref={(el) => el?.scrollIntoView({ block: "center" })} className="text-[13px] text-erro">não conseguimos salvar gênero, nascimento e cidade. tente salvar de novo.</p> : null}
            <CartaVisivel r={r} mudar={mudar} />
          </div>
        </Bloco>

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
    <Link href={href} className="flex min-h-12 items-center justify-between text-[14px] font-semibold text-ameixa">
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
  if (!hidratado) return <AppShell aba="perfil"><Carregamento painel texto="abrindo seus dados…"/></AppShell>;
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


const semAcentoE = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** os favoritos do perfil, escolhidos aqui mesmo (salvam na hora) */
function FavoritosAqui() {
  const livros = usePerfil((x) => x.livros);
  const favoritos = usePerfil((x) => x.favoritos);
  const atualizar = usePerfil((x) => x.atualizar);
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const MAX = 4;
  const porId = new Map(livros.map((l) => [l.id, l]));
  const escolhidos = favoritos.filter((id) => porId.has(id));
  const limpo = semAcentoE(termo.trim());
  const daEstante = livros.filter((l) => l.amei);
  const lista = livros.filter((l) => l.amei || escolhidos.includes(l.id))
    .sort((a, b) => Number(b.status === "lido") - Number(a.status === "lido") || (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(a.lidoEm ?? a.adicionadoEm ?? ""))
    .filter((l) => !limpo || semAcentoE(`${tituloLimpo(l.titulo)} ${l.autor}`).includes(limpo))
    .slice(0, 40);
  const alternar = (id: string) =>
    atualizar({ favoritos: escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : escolhidos.length < MAX ? [...escolhidos, id] : escolhidos });
  return (
    <div className="py-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-ameixa">destaques do perfil <span className="font-normal text-cinza">· {escolhidos.length} de {MAX}</span></p>
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-9 text-[13px] font-semibold text-bordo">{aberto ? "pronto" : "escolher"}</button>
      </div>
      {escolhidos.length ? (
        <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-2">
          {escolhidos.map((id) => {
            const livro = porId.get(id)!;
            return (
              <li key={id} className="w-[64px] min-w-0 sm:w-[76px]">
                <button type="button" onClick={() => alternar(id)} aria-label={`tirar ${tituloLimpo(livro.titulo)} dos destaques`} title={tituloLimpo(livro.titulo)} className="block w-full rounded-[5px] text-left focus-visible:outline-2 focus-visible:outline-bordo">
                  <div className="relative">
                    <CapaLivro titulo={tituloLimpo(livro.titulo)} capa={livro.capa} cor={corDoLivro(id)} className="w-full" />
                    <span aria-hidden className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full border border-creme bg-bordo text-[16px] leading-none text-creme">×</span>
                  </div>
                  <span className="mt-1 block truncate text-[11px] leading-snug text-ameixa">{tituloLimpo(livro.titulo)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {aberto && !daEstante.length && !escolhidos.length ? (
        <div className="mt-3 rounded-2xl bg-creme p-4 text-[13.5px] leading-snug text-ameixa">
          <p className="font-semibold">você ainda não tem livros na estante de favoritos.</p>
          <p className="mt-1.5 text-cinza">para favoritar, abra a página de um livro e toque no coração ♡ (ou marque o coração quando der a nota na ficha). os favoritos aparecem aqui para você escolher até 4.</p>
          <Link href="/estantes" className="mt-2.5 inline-flex min-h-10 items-center rounded-full border border-bordo/40 px-4 text-[13px] font-semibold text-bordo">ir para as estantes</Link>
        </div>
      ) : aberto ? (
        <div className="mt-3">
          {escolhidos.length >= MAX ? <p className="mb-2 text-[12.5px] text-cinza">já tem 4 escolhidos: toque num deles para tirar e trocar.</p> : <p className="mb-2 text-[12.5px] text-cinza">da sua estante de favoritos ({daEstante.length})</p>}
          <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="procurar nos seus favoritos" aria-label="procurar nos seus favoritos" className="h-10 w-full rounded-pill border border-linha bg-creme px-4 text-[16px] outline-none focus:border-bordo" />
          <ul className="mt-2 max-h-64 divide-y divide-linha overflow-y-auto rounded-2xl bg-creme">
            {lista.length ? lista.map((l) => {
              const on = escolhidos.includes(l.id);
              const cheio = !on && escolhidos.length >= MAX;
              return (
                <li key={l.id}>
                  <button type="button" disabled={cheio} aria-pressed={on} onClick={() => alternar(l.id)} className="flex min-h-16 w-full items-center gap-3 px-3.5 py-2 text-left disabled:opacity-40">
                    <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-9" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold text-ameixa">{tituloLimpo(l.titulo)}</span><span className="block truncate text-[12px] text-cinza">{l.autor}</span></span>
                    <span aria-hidden className={`grid size-6 flex-none place-items-center rounded-full border text-[13px] ${on ? "border-bordo bg-bordo text-creme" : "border-linha text-transparent"}`}>✓</span>
                  </button>
                </li>
              );
            }) : <li className="px-3.5 py-4 text-[13px] text-cinza">nenhum favorito encontrado.</li>}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** a citação do verso da carteirinha, escolhida entre os trechos já guardados (salva na hora) */
function CitacaoAqui() {
  const livros = usePerfil((x) => x.livros);
  const citacao = usePerfil((x) => x.citacaoPerfil);
  const atualizar = usePerfil((x) => x.atualizar);
  const [aberto, setAberto] = useState(false);
  const opcoes = livros.flatMap((l) => [
    ...(l.citacao?.trim() ? [{ texto: l.citacao.trim(), livro: l.titulo, autor: l.autor, livroId: l.id }] : []),
    ...(l.trechos ?? []).filter((t) => t.texto?.trim()).map((t) => ({ texto: t.texto.trim(), livro: l.titulo, autor: l.autor, livroId: l.id })),
  ]);
  return (
    <div className="py-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-ameixa">citação do perfil</p>
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-9 text-[13px] font-semibold text-bordo">{aberto ? "pronto" : citacao ? "trocar" : "escolher"}</button>
      </div>
      {citacao ? (
        <div className="mt-2 rounded-2xl bg-creme px-4 py-3">
          <p className="line-clamp-3 text-[14px] leading-snug text-ameixa">“{citacao.texto}”</p>
          <p className="mt-1 text-[12px] text-cinza">{[citacao.autor, citacao.livro && tituloLimpo(citacao.livro)].filter(Boolean).join(" · ")}</p>
        </div>
      ) : <p className="mt-1 text-[12.5px] text-cinza">aparece no verso da sua carteirinha.</p>}
      {aberto ? (
        opcoes.length ? (
          <ul className="mt-2 max-h-64 divide-y divide-linha overflow-y-auto rounded-2xl bg-creme">
            {opcoes.slice(0, 80).map((o, i) => {
              const on = citacao?.texto === o.texto;
              return (
                <li key={i}>
                  <button type="button" aria-pressed={on} onClick={() => { atualizar({ citacaoPerfil: o }); setAberto(false); }} className="flex w-full items-start gap-3 px-3.5 py-3 text-left">
                    <span className="min-w-0 flex-1"><span className="line-clamp-2 block text-[13.5px] text-ameixa">“{o.texto}”</span><span className="mt-0.5 block truncate text-[11.5px] text-cinza">{o.autor} · {tituloLimpo(o.livro)}</span></span>
                    <span aria-hidden className={`mt-0.5 grid size-6 flex-none place-items-center rounded-full border text-[13px] ${on ? "border-bordo bg-bordo text-creme" : "border-linha text-transparent"}`}>✓</span>
                  </button>
                </li>
              );
            })}
            {citacao ? <li><button type="button" onClick={() => { atualizar({ citacaoPerfil: null }); setAberto(false); }} className="min-h-11 w-full px-3.5 text-left text-[13px] text-cinza">tirar a citação do perfil</button></li> : null}
          </ul>
        ) : (
          <p className="mt-2 rounded-2xl bg-creme p-4 text-[13px] leading-snug text-cinza">você ainda não guardou trechos. marque um trecho na ficha de um livro (ou importe os destaques do Kindle) e ele aparece aqui.</p>
        )
      ) : null}
    </div>
  );
}

/** os gêneros favoritos, escolhidos aqui mesmo (salvam na hora) */
function GenerosAqui() {
  const gostos = usePerfil((x) => x.gostos);
  const alternarGosto = usePerfil((x) => x.alternarGosto);
  const [aberto, setAberto] = useState(false);
  return (
    <div className="py-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-ameixa">gêneros favoritos <span className="font-normal text-cinza">· {gostos.length}</span></p>
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-9 text-[13px] font-semibold text-bordo">{aberto ? "pronto" : "escolher"}</button>
      </div>
      {aberto ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {pilhasDeGostos.flat().map((g) => {
            const on = gostos.includes(g.nome);
            return <button key={g.nome} type="button" aria-pressed={on} onClick={() => alternarGosto(g.nome)} className={`min-h-9 rounded-pill px-3.5 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "bg-creme text-ameixa"}`}>{g.nome}</button>;
          })}
        </div>
      ) : gostos.length ? (
        <p className="mt-1.5 text-[13px] text-cinza">{gostos.join(" · ")}</p>
      ) : null}
    </div>
  );
}
