"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CapaLivro } from "@/components/CapaLivro";
import { FundoDaTela } from "@/components/FundoDaTela";
import { LoginSocial } from "@/components/conta/LoginSocial";
import { useBuscaLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { erroNoNascimento } from "@/lib/dados-pessoais";
import { carregarPerfil } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { anoDaMeta, guardarRascunho, LIMITE_QUERO, RASCUNHO_VAZIO, rascunhoGuardado, type Rascunho } from "@/lib/rascunho-boas-vindas";
import { mensagemDeErro, supabase } from "@/lib/supabase";
import { tituloLimpo } from "@/lib/titulo-limpo";
import css from "./BoasVindas.module.css";
import { Filme } from "./Filme";
import { imagemDaTela, TELAS, telasDoFilme } from "./filmes";
import { LIVROS, paraEscolher, type LivroDaEscolha } from "./livros";
import { Moldura } from "./Moldura";

const LENDO = TELAS.length + 1, COMECA = LENDO + 1, CONTA = COMECA + 1;
const GOSTOS = ["romance", "drama", "fantasia", "suspense", "clássicos", "terror", "humor", "poesia"];
const META_PADRAO = 12;

const Capa = ({ l, className }: { l: LivroDaEscolha; className: string }) => (
  <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={`${className} [&>span:last-child]:hidden`} />
);

/** traz as telas do próximo vídeo enquanto a pessoa vê o atual */
function usePrebusca(i: number) {
  useEffect(() => {
    const proxima = TELAS[i];
    if (!proxima) return;
    const t = setTimeout(() => telasDoFilme(proxima.filme).forEach((n) => { new Image().src = imagemDaTela(n); }), i ? 1200 : 200);
    return () => clearTimeout(t);
  }, [i]);
}

function Explicacao({ i }: { i: number }) {
  const t = TELAS[i];
  return (
    <>
      <div key={i} className={css.fala}>
        <h1 className={css.titulo}>{t.titulo} <em>{t.destaque}</em></h1>
        <p className={css.texto}>{t.texto}</p>
      </div>
      <Filme key={`filme-${i}`} filme={t.filme} descricao={`vídeo do app: ${t.texto}`} />
    </>
  );
}

/** as explicações de novo, para quem já tem conta (configurações → como usar) */
export function ComoUsar() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const sair = () => router.push("/configuracoes");
  usePrebusca(i + 1);
  return (
    <Moldura cores={TELAS[i].cores} pontos={[i, TELAS.length]} aoVoltar={() => (i ? setI(i - 1) : sair())} aoPular={sair}
      rodape={<button type="button" className={css.cheio} onClick={() => (i < TELAS.length - 1 ? setI(i + 1) : router.push("/inicio"))}>{i < TELAS.length - 1 ? "continuar" : "ir para o início"}</button>}>
      <Explicacao i={i} />
    </Moldura>
  );
}

/** A chegada ao app: o gato, cinco vídeos curtos, o livro, por onde começar e a conta. */
export function BoasVindas() {
  const router = useRouter();
  const pedido = Number(useSearchParams().get("passo")) || 0;
  const passo = Math.min(CONTA, Math.max(0, Math.trunc(pedido)));
  const [r, setR] = useState<Rascunho>(RASCUNHO_VAZIO);
  const lido = useRef(false);
  useEffect(() => { const g = rascunhoGuardado(); if (g) setR(g); lido.current = true; }, []);
  const mudar = (m: Partial<Rascunho>) => setR((a) => { const novo = { ...a, ...m }; guardarRascunho(novo); return novo; });
  const ir = (p: number) => window.history.pushState(null, "", p ? `/entrar?passo=${p}` : "/entrar");
  usePrebusca(passo);

  if (!passo) return (
    <>
      <FundoDaTela cor="#f7f4ee" />
      <Moldura cores={["#f3d3d8", "#fbe3a6"]}
        inteira={
          <div className={css.cena}>
            <div className={css.arte} role="img" aria-label="o gato do bookside caminhando com uma estrela no colo" style={{ backgroundImage: "url(/passeio/boas-vindas-cena.webp)" }} />
            <span className={css.marca} role="img" aria-label="bookside" style={{ backgroundImage: "url(/brand/wordmark-bordo.png)" }} />
            {[[14, 22, 0, 20], [80, 30, 1.2, 26], [68, 13, 2.1, 16], [9, 44, 1.7, 15]].map(([x, y, d, w]) => <svg key={x} aria-hidden viewBox="0 0 24 24" fill="currentColor" className={css.brilho} style={{ left: `${x}%`, top: `${y}%`, width: w, animationDelay: `${d}s` }}><path d="M12 0l2.3 9.7L24 12l-9.7 2.3L12 24l-2.300-9.700L0 12l9.700-2.300z" /></svg>)}
            <div className={css.folha}>
              <h1 className={css.titulo}>a estante<br /><em>ao lado</em> da cama</h1>
              <p className={css.texto}>guarde o que você lê e encontre com quem ler.</p>
            </div>
          </div>
        }
        rodape={<><button type="button" className={css.cheio} onClick={() => ir(1)}>começar</button><Link href="/entrar/conta" className={css.leve}>já tenho conta</Link></>} />
    </>
  );

  if (passo <= TELAS.length) return (
    <Moldura cores={TELAS[passo - 1].cores} pontos={[passo - 1, TELAS.length]} aoVoltar={() => ir(passo - 1)} aoPular={() => ir(LENDO)}
      rodape={<button type="button" className={css.cheio} onClick={() => ir(passo + 1)}>continuar</button>}>
      <Explicacao i={passo - 1} />
    </Moldura>
  );

  if (passo === LENDO) return (
    <Moldura cores={["#dde6bd", "#fbe3a6"]} aoVoltar={() => ir(passo - 1)}
      rodape={<><button type="button" className={css.cheio} disabled={!r.livro} onClick={() => ir(COMECA)}>continuar</button><button type="button" className={css.leve} onClick={() => { mudar({ livro: undefined, pagina: undefined }); ir(COMECA); }}>não estou lendo nada agora</button></>}>
      <Lendo r={r} mudar={mudar} />
    </Moldura>
  );

  if (passo === COMECA) return (
    <Moldura cores={["#f8dcc0", "#dde6bd"]} aoVoltar={() => ir(passo - 1)} aoPular={() => ir(CONTA)}
      rodape={<button type="button" className={css.cheio} onClick={() => { mudar({ meta: r.meta ?? META_PADRAO }); ir(CONTA); }}>continuar</button>}>
      <Comeca r={r} mudar={mudar} />
    </Moldura>
  );

  return <Conta r={r} mudar={mudar} aoVoltar={() => ir(COMECA)} aoCriar={(destino) => router.push(destino)} />;
}

type Mexer = { r: Rascunho; mudar: (m: Partial<Rascunho>) => void };

function Lendo({ r, mudar }: Mexer) {
  const [busca, setBusca] = useState("");
  const { estado, resultados } = useBuscaLivros(busca, { sugerir: false });
  const digitou = busca.trim().length >= 2;
  const quadro = useRef<HTMLDivElement>(null);
  function escolher(l: LivroDaEscolha) {
    if (r.livro?.id === l.id) return;
    mudar({ livro: { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas, ano: l.ano, genero: l.genero }, pagina: 0, quero: r.quero.filter((q) => q.id !== l.id) });
    setBusca("");
    requestAnimationFrame(() => quadro.current?.scrollIntoView({ block: "end", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  }
  const daBusca = r.livro && !LIVROS.slice(0, 6).some((l) => l.id === r.livro!.id) ? r.livro : null;
  const vitrine: LivroDaEscolha[] = daBusca ? [daBusca, ...LIVROS.slice(0, 5)] : LIVROS.slice(0, 6);
  const total = r.livro?.paginas ?? 0, pagina = Math.min(r.pagina ?? 0, total || 20000);
  const numero = (t: string) => Math.min(20000, Number(t.replace(/\D/g, "")) || 0);
  return (
    <div className={css.rolo}>
      <h1 className={css.titulo}>o que você está <em>lendo?</em></h1>
      <input type="search" className={css.campo} style={{ marginTop: 18 }} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="buscar título ou autor" aria-label="buscar título ou autor" />
      {digitou ? (
        <div className={css.lista} aria-live="polite">
          {estado === "carregando" || estado === "sugestoes" ? <p className={css.nota} style={{ marginTop: 14 }}>procurando…</p>
            : resultados.length ? resultados.slice(0, 12).map((l) => (
              <button key={l.id} type="button" onClick={() => escolher(l)}>
                <Capa l={l} className="w-10 flex-none" />
                <span className="min-w-0"><b className="line-clamp-2 text-[15px] leading-tight font-semibold">{tituloLimpo(l.titulo)}</b><span className={`${css.nota} mt-1 block truncate`}>{l.autor}</span></span>
              </button>
            )) : <p className={css.nota} style={{ marginTop: 14 }}>não achamos esse. você pode cadastrar depois, dentro do app.</p>}
        </div>
      ) : (
        <>
          <div className={css.grade}>
            {vitrine.map((l) => <button key={l.id} type="button" aria-pressed={r.livro?.id === l.id} aria-label={`${l.titulo}, de ${l.autor}`} onClick={() => escolher(l)}><Capa l={l} className="w-full" /></button>)}
          </div>
          {r.livro ? (
            <div ref={quadro} key={r.livro.id} className={css.quadro}>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="bv-pagina" className="text-[15px] font-semibold">em que página você está?</label>
                <span className="text-[15px] whitespace-nowrap text-[#7a5a61]">de <input className={css.total} inputMode="numeric" aria-label="total de páginas" placeholder="?" value={total || ""} onChange={(e) => mudar({ livro: { ...r.livro!, paginas: numero(e.target.value) || undefined } })} /></span>
              </div>
              <input id="bv-pagina" className={css.numero} inputMode="numeric" value={pagina} onFocus={(e) => e.target.select()} onChange={(e) => mudar({ pagina: Math.min(numero(e.target.value), total || 20000) })} />
              {total ? <input type="range" className={css.barra} min={0} max={total} value={pagina} aria-label="página" onChange={(e) => mudar({ pagina: Number(e.target.value) })} style={{ "--v": `${(pagina / total) * 100}%` } as React.CSSProperties} /> : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Comeca({ r, mudar }: Mexer) {
  const alternar = <T,>(lista: T[], x: T) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x]);
  const lista = paraEscolher(r.gostos, r.livro?.id);
  const marcado = (id: string) => r.quero.some((q) => q.id === id);
  const meta = r.meta ?? META_PADRAO;
  const trazer = (d: "importar" | "foto") => mudar({ depois: r.depois === d ? undefined : d });
  return (
    <div className={css.rolo}>
      <h1 className={css.titulo} style={{ fontSize: 28 }}>por onde a gente <em>começa?</em></h1>
      <p className={css.texto}>tudo aqui é opcional.</p>
      <div className={css.gostos} role="group" aria-label="gêneros que você gosta">
        {GOSTOS.map((g) => <button key={g} type="button" className={css.pilula} aria-pressed={r.gostos.includes(g)} onClick={() => mudar({ gostos: alternar(r.gostos, g) })}>{g}</button>)}
      </div>
      <h2 className={css.sub}>quero <em>ler</em>{r.quero.length ? <span className="ml-2 text-[14px] font-normal tracking-normal">{r.quero.length} na estante</span> : null}</h2>
      <div className={css.fileira} key={r.gostos.join()}>
        {lista.map((l) => {
          const on = marcado(l.id);
          const { id, titulo, autor, capa, paginas, genero } = l;
          return <button key={id} type="button" aria-pressed={on} disabled={!on && r.quero.length >= LIMITE_QUERO} aria-label={`quero ler ${titulo}`} onClick={() => mudar({ quero: on ? r.quero.filter((q) => q.id !== id) : [...r.quero, { id, titulo, autor, capa, paginas, genero }] })}><Capa l={l} className="w-full" /><i aria-hidden>{on ? "✓" : "+"}</i></button>;
        })}
      </div>
      <div className={css.par}>
        <button type="button" aria-pressed={r.depois === "importar"} onClick={() => trazer("importar")} className={`${css.trazer} ${css.amarelo}`}><b>importar</b>Goodreads, StoryGraph ou planilha</button>
        <button type="button" aria-pressed={r.depois === "foto"} onClick={() => trazer("foto")} className={`${css.trazer} ${css.azul}`}><b>fotografar</b>sua estante de casa</button>
      </div>
      <p role="status" className={css.nota} style={{ minHeight: 20, marginTop: 8 }}>{r.depois ? `${r.depois === "foto" ? "a câmera" : "a importação"} abre assim que sua conta ficar pronta.` : ""}</p>
      <div className={css.meta}>
        <button type="button" aria-label="diminuir a meta" disabled={meta <= 1} onClick={() => mudar({ meta: meta - 1 })}>−</button>
        <span className="flex-1 text-[13px]" aria-live="polite"><b>{meta}</b>{meta === 1 ? "livro" : "livros"} em {anoDaMeta()}</span>
        <button type="button" aria-label="aumentar a meta" disabled={meta >= 365} onClick={() => mudar({ meta: meta + 1 })}>+</button>
      </div>
    </div>
  );
}

function Conta({ r, mudar, aoVoltar, aoCriar }: Mexer & { aoVoltar: () => void; aoCriar: (destino: string) => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const total = r.livro?.paginas, pagina = r.pagina ?? 0;

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const nome = r.nome?.trim() ?? "";
    if (!nome) return setErro("escreva seu nome.");
    const data = erroNoNascimento(r.nascimento ?? "");
    if (data) return setErro(data);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro("confira o e-mail.");
    if (senha.length < 8) return setErro("a senha precisa ter pelo menos 8 caracteres.");
    setErro("");
    const { atualizar } = usePerfil.getState();
    if (!supabase) {
      atualizar({ email: email.trim(), onboardingConcluido: false });
      return aoCriar("/criar-perfil/nome");
    }
    setEnviando(true);
    try {
      const { data: conta, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: { emailRedirectTo: `${window.location.origin}/entrar/retorno`, data: { nome, nascimento: r.nascimento, rascunho: r } },
      });
      if (error) return setErro(mensagemDeErro(error));
      atualizar({ email: email.trim(), onboardingConcluido: false });
      // sem confirmação de e-mail, a sessão já vem pronta; com ela, o link do e-mail volta por /entrar/retorno
      if (conta.session) await carregarPerfil(conta.session.user);
      aoCriar(conta.session ? "/criar-perfil/nome" : "/confirmar-email");
    } catch {
      setErro("não deu para criar agora. confira a internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Moldura cores={["#eac6dc", "#f8dcc0"]} aoVoltar={aoVoltar}
      rodape={<><button type="submit" form="bv-conta" className={css.cheio} disabled={enviando}>{enviando ? "criando…" : "criar conta"}</button><Link href="/entrar/conta" className={css.leve}>já tenho conta</Link></>}>
      <div className={css.rolo}>
        <h1 className={css.titulo}>{r.livro ? <>seu livro <em>já está aqui</em></> : <>crie a sua <em>conta</em></>}</h1>
        <p className={css.texto}>{r.livro ? "crie sua conta para guardar." : "leva um minuto."}</p>
        {r.livro ? (
          <div className={css.cartao}>
            <Capa l={r.livro} className="w-[76px] flex-none" />
            <div className="min-w-0 flex-1">
              <b className="line-clamp-2 text-[17px] leading-tight font-semibold">{tituloLimpo(r.livro.titulo)}</b>
              <span className="mt-1 block truncate text-[13px]">{r.livro.autor}</span>
              {total ? <div className={css.trilho}><i style={{ width: `${(pagina / total) * 100}%` }} /></div> : null}
              <span className="text-[13px]">{pagina ? `página ${pagina}${total ? ` de ${total}` : ""}` : "começando agora"}</span>
            </div>
          </div>
        ) : null}
        <LoginSocial texto="continuar" antes />
        <form id="bv-conta" onSubmit={criar} onChange={() => setErro("")} noValidate>
          <label className={css.rotulo}>nome<input className={css.campo} autoComplete="given-name" maxLength={80} value={r.nome ?? ""} onChange={(e) => mudar({ nome: e.target.value })} /></label>
          <label className={css.rotulo}>nascimento<input className={css.campo} type="date" autoComplete="bday" min="1900-01-01" value={r.nascimento ?? ""} onChange={(e) => mudar({ nascimento: e.target.value })} /></label>
          <label className={css.rotulo}>e-mail<input className={css.campo} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className={css.rotulo}>senha
            <span className="relative block">
              <input className={css.campo} style={{ paddingRight: 84 }} type={ver ? "text" : "password"} autoComplete="new-password" placeholder="mínimo de 8 caracteres" value={senha} onChange={(e) => setSenha(e.target.value)} />
              <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} className="absolute top-0 right-1 h-[52px] px-3 text-[13px] font-semibold">{ver ? "esconder" : "mostrar"}</button>
            </span>
          </label>
          <p role="alert" className={css.erro}>{erro}</p>
        </form>
        <p className={css.nota}>ao criar a conta, você confirma que tem 18 anos ou mais e aceita os <Link href="/termos" target="_blank" className="font-semibold underline">termos de uso</Link> e a <Link href="/privacidade" target="_blank" className="font-semibold underline">política de privacidade</Link>.</p>
      </div>
    </Moldura>
  );
}
