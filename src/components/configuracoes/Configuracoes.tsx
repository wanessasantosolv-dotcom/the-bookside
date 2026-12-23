"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { Avisos } from "@/components/configuracoes/Avisos";
import { PreferenciaAnalytics } from "@/components/configuracoes/PreferenciaAnalytics";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { SeletorQuemVe } from "@/components/privacidade/QuemVe";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { InstalarApp } from "@/components/InstalarApp";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { sairDaConta, useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { apagarMinhasAtividades } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { useTeste } from "@/lib/teste-store";

export type Secao = "app" | "conta" | "privacidade" | "dados";

const GRUPOS: { nome: string; itens: { id: Secao; nome: string; sub: string; icone: string }[] }[] = [
  {
    nome: "Preferências",
    itens: [
      { id: "app", nome: "App no celular", sub: "instalar o app e rever o passeio", icone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2" },
    ],
  },
  {
    nome: "Conta",
    itens: [
      { id: "conta", nome: "Dados da conta e segurança", sub: "e-mail, usuário e senha", icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c.8-4 4-6 8-6s7.2 2 8 6" },
      { id: "privacidade", nome: "Privacidade", sub: "estantes visíveis e métricas de utilização", icone: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" },
      { id: "dados", nome: "Seus dados", sub: "baixar uma cópia ou esvaziar a estante", icone: "M12 4v11 M7 10l5 5 5-5 M5 20h14" },
    ],
  },
];

const Ic = ({ d }: { d: string }) => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d.split(" M").map((p, i) => (
      <path key={i} d={i ? `M${p}` : p} />
    ))}
  </svg>
);
const linha = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-linha py-3.5";

/** Configurações: como você usa o app (separado da identidade pública do perfil). */
export function Configuracoes({ secao }: { secao?: Secao }) {
  const hidratado = useHidratado();
  const router = useRouter();
  const nuvem = useNuvem((s) => s.estado);
  useEffect(() => {
    if (hidratado && !secao && window.location.hash === "#publicacoes") {
      document.getElementById("publicacoes")?.scrollIntoView();
    }
  }, [hidratado, secao]);
  if (!hidratado) return <AppShell aba="perfil"><Carregamento painel texto="abrindo configurações…"/></AppShell>;

  async function sair() {
    if (!(await confirmar("sair da conta neste aparelho?", { sim: "sair" }))) return;
    await sairDaConta();
    useTeste.getState().recomecar();
    router.push("/entrar");
  }

  const sairBotao = (
    <div className="mt-8">
      <button type="button" onClick={sair} className="flex min-h-11 items-center gap-2.5 text-[14px] font-semibold text-tinta-suave hover:text-bordo">
        <Ic d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3 M10 8l-4 4 4 4 M6 12h10" />
        Sair da conta
      </button>
      <p className="text-[11px] text-cinza">{nuvem === "desligada" ? "sem conta na nuvem, sair apaga o perfil salvo neste navegador." : "seus dados continuam guardados na sua conta."}</p>
    </div>
  );

  const lista = (
    <nav aria-label="configurações" className="space-y-6">
      {GRUPOS.map((g) => (
        <div key={g.nome}>
          <p className="mb-1 text-[11px] font-semibold tracking-[.14em] text-cinza uppercase">{g.nome}</p>
          {/* controles simples ficam aqui mesmo, sem abrir outra página */}
          {g.nome === "Preferências" ? (
            <>
              <ModoDireto />
            </>
          ) : null}
          {g.nome === "Conta" ? <div id="publicacoes" className="scroll-mt-20"><FeedDireto /></div> : null}
          <ul className="border-t border-linha">
            {g.itens.map((i) => (
              <li key={i.id}>
                <Link
                  href={`/configuracoes/${i.id}`}
                  aria-current={secao === i.id ? "page" : undefined}
                  className={`flex min-h-14 items-center gap-3 border-b border-linha py-2.5 ${secao === i.id ? "text-bordo" : "text-ameixa hover:text-bordo"}`}
                >
                  <span className={secao === i.id ? "text-bordo" : "text-tinta-suave"}>
                    <Ic d={i.icone} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{i.nome}</span>
                    <span className="block truncate text-[12px] text-cinza">{i.sub}</span>
                  </span>
                  <span aria-hidden className="text-cinza">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <AppShell aba="perfil">
      <div className="largura-app mx-auto w-full max-w-[1000px] px-4 pt-2 pb-16 sm:px-6 lg:px-10 lg:pt-8">
        <header className="flex items-center gap-2">
          <Voltar padrao={secao ? "/configuracoes" : "/perfil"} className="-ml-2 grid size-11 place-items-center text-bordo">
            <span className="sr-only">voltar</span>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Voltar>
          <Titulo nivel="tela">
            {secao ? GRUPOS.flatMap((g) => g.itens).find((i) => i.id === secao)?.nome : "configurações"}
          </Titulo>
        </header>

        <div className="mt-6 max-w-[640px] lg:max-w-none">
          {secao ? (
            <>
              {secao === "app" ? <AppCelular /> : null}
              {secao === "conta" ? <Conta /> : null}
              {secao === "privacidade" ? <Privacidade /> : null}
              {secao === "dados" ? <Dados /> : null}
            </>
          ) : (
            <>
              {lista}
              {sairBotao}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

/* ───────── aparência: direto na lista ───────── */
function ModoDireto() {
  const aparencia = usePerfil((s) => s.aparencia ?? "claro");
  const atualizar = usePerfil((s) => s.atualizar);
  const segmento = (on: boolean) =>
    `flex min-h-9 flex-1 items-center justify-center rounded-[5px] text-[13px] font-semibold ${on ? "bg-creme text-ameixa shadow-[0_1px_3px_rgba(0,0,0,.12)]" : "text-tinta-suave hover:text-ameixa"}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-linha py-3">
      <span>
        <span id="c-modo" className="block text-[14px] font-semibold text-ameixa">Aparência</span>
        <span className="block text-[12px] text-cinza">
          o tema do seu perfil fica em{" "}
          <Link href="/perfil/editar?aba=identidade" className="text-bordo hover:underline">
            editar perfil
          </Link>
        </span>
      </span>
      <div role="radiogroup" aria-labelledby="c-modo" className="flex w-full max-w-[280px] gap-1 rounded-[7px] bg-papel p-1">
        {(
          [
            ["claro", "Claro"],
            ["escuro", "Escuro"],
            ["sistema", "Sistema"],
          ] as const
        ).map(([id, nome]) => (
          <button key={id} type="button" role="radio" aria-checked={aparencia === id} onClick={() => atualizar({ aparencia: id })} className={segmento(aparencia === id)}>
            {nome}
          </button>
        ))}
      </div>
    </div>
  );
}

function FeedDireto() {
  const publicarNoFeed = usePerfil((s) => s.publicarNoFeed ?? true);
  const atualizar = usePerfil((s) => s.atualizar);
  return (
    <div className="border-t border-linha">
      <Interruptor
        ligado={publicarNoFeed}
        onChange={(v) => atualizar({ publicarNoFeed: v })}
        titulo="Mostrar minhas leituras no feed"
        texto="quem te segue vê quando você começa, termina ou avalia um livro."
      />
    </div>
  );
}

/* ───────── app no celular ───────── */
function AppCelular() {
  const atualizar = usePerfil((s) => s.atualizar);
  const router = useRouter();
  return (
    <div className="space-y-6">
      <section>
        <Titulo>app no celular</Titulo>
        <div className="mt-3">
          <InstalarApp />
        </div>
      </section>
      <section>
        <Titulo>notificações</Titulo>
        <div className="mt-3">
          <Avisos />
        </div>
      </section>
      <button
        type="button"
        onClick={() => {
          atualizar({ tourVisto: false });
          router.push("/bem-vinda/como-usar");
        }}
        className="min-h-10 text-[13px] font-semibold text-bordo"
      >
        Rever o passeio pelo app
      </button>
    </div>
  );
}

/* ───────── conta e segurança ───────── */
function Conta() {
  const email = usePerfil((s) => s.email);
  const usuario = usePerfil((s) => s.usuario);
  const nuvem = useNuvem((s) => s.estado);
  const erroNuvem = useNuvem((s) => s.erro);
  const [aviso, setAviso] = useState<string | null>(null);
  async function trocarSenha() {
    if (!email || !supabase) return;
    if (!(await confirmar(`mandar um link de troca de senha para ${email}?`, { sim: "mandar link" }))) return;
    setAviso("enviando…");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nova-senha` });
    setAviso(error ? "não deu para mandar agora. tente de novo em alguns minutos." : `mandamos um link para ${email}. abra o e-mail para criar a senha nova.`);
  }
  const estadoNuvem: Record<string, string> = { desligada: "só neste navegador", "sem-conta": "só neste navegador", carregando: "abrindo…", salvando: "salvando…", salvo: "salvos ✓", erro: erroNuvem ?? "erro ao salvar" };
  return (
    <div className="space-y-8">
      <section>
        <Titulo>dados da conta</Titulo>
        <dl className="mt-2">
          <Linha t="E-mail" d={email ?? "sem conta conectada"} />
          <Linha
            t="Nome de usuário"
            d={
              <>
                {usuario ? `@${usuario}` : "—"}{" "}
                <Link href="/perfil/editar" className="ml-2 font-semibold text-bordo">
                  alterar no perfil
                </Link>
              </>
            }
          />
          <Linha t="Seus dados na nuvem" d={estadoNuvem[nuvem] ?? nuvem} />
        </dl>
      </section>
      <section>
        <Titulo>segurança</Titulo>
        <div className={linha}>
          <span>
            <span className="block text-[14px] font-semibold">Senha</span>
            <span className="block text-[12px] text-cinza">você entra com o e-mail ou com o @usuário.</span>
          </span>
          <button type="button" onClick={trocarSenha} disabled={!email} className="min-h-10 text-[13px] font-semibold text-bordo disabled:text-cinza">
            trocar senha
          </button>
          {aviso ? <p className="w-full text-[12px] text-cinza">{aviso}</p> : null}
        </div>
      </section>
      <ExcluirConta />
    </div>
  );
}

/** apaga a conta e tudo que é dela (estantes, leituras, atividades, perfil). é irreversível, por isso pede a palavra "excluir". */
function ExcluirConta() {
  const router = useRouter();
  const email = usePerfil((s) => s.email);
  const [aberto, setAberto] = useState(false);
  const [digitado, setDigitado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const confirmado = digitado.trim().toLowerCase() === "excluir";

  async function excluir() {
    if (!confirmado || !supabase) return;
    setEnviando(true);
    setErro(null);
    const { error } = await supabase.rpc("excluir_minha_conta");
    if (error) {
      setEnviando(false);
      setErro("não conseguimos excluir sua conta agora. tente de novo em alguns minutos.");
      return;
    }
    await sairDaConta("global").catch(() => {});
    useTeste.getState().recomecar();
    router.push("/entrar");
  }

  return (
    <section className="rounded-[6px] border border-bordo/40 p-4">
      <h2 className="text-[14px] font-semibold text-bordo">Excluir conta</h2>
      <p className="mt-1 text-[12px] text-tinta-suave">
        apaga sua conta{email ? ` (${email})` : ""}, suas estantes, leituras, resenhas e perfil. não dá para desfazer.
      </p>
      {!aberto ? (
        <button type="button" onClick={() => setAberto(true)} disabled={!supabase} className="mt-3 h-10 rounded-[6px] border border-bordo px-4 text-[13px] font-semibold text-bordo disabled:opacity-40">
          excluir minha conta
        </button>
      ) : (
        <div className="mt-3 space-y-3">
          <label className="block text-[12px] text-tinta-suave">
            para confirmar, digite <b className="text-bordo">excluir</b> abaixo:
            <input
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
              autoComplete="off"
              className="mt-1 h-10 w-full rounded-[6px] border border-linha bg-creme-quente px-3 text-[14px] text-ameixa"
            />
          </label>
          {erro ? <p className="text-[12px] text-erro">{erro}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={excluir}
              disabled={!confirmado || enviando}
              className="h-10 rounded-[6px] bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-40"
            >
              {enviando ? "excluindo…" : "excluir conta para sempre"}
            </button>
            <button type="button" onClick={() => { setAberto(false); setDigitado(""); setErro(null); }} disabled={enviando} className="h-10 px-4 text-[13px] font-semibold text-cinza">
              cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Linha({ t, d }: { t: string; d: ReactNode }) {
  return (
    <div className={linha}>
      <dt className="text-[14px] font-semibold">{t}</dt>
      <dd className="text-[13px] text-tinta-suave">{d}</dd>
    </div>
  );
}

/* ───────── privacidade ───────── */
function Privacidade() {
  const proprias = usePerfil((s) => s.estantesProprias ?? []);
  const usuario = usePerfil((s) => s.usuario);
  const atualizar = usePerfil((s) => s.atualizar);
  const ligaPessoal = usePerfil((s) => s.ligaPessoal !== false);
  const soEu = usePerfil((s) => s.soEu === true);
  return (
    <div className="space-y-8">
      <section>
        <Titulo>quem vê seu perfil</Titulo>
        <div className="mt-3"><SeletorQuemVe /></div>
      </section>
      <section>
        <Titulo>clubes</Titulo>
        <Interruptor
          ligado={ligaPessoal}
          onChange={(v) => atualizar({ ligaPessoal: v })}
          titulo="Participar da liga dos leitores com minhas leituras pessoais"
          texto={ligaPessoal ? "livros concluídos, páginas, resenhas, autores e gêneros das suas estantes públicas entram na classificação dos seus clubes" : "nos clubes, só contam as atividades feitas no próprio clube"}
        />
      </section>
      <section>
        <Titulo>estantes</Titulo>
        {proprias.length ? (
          <ul className="mt-2">
            {proprias.map((e) => (
              <li key={e.id}>
                <Interruptor
                  ligado={e.publica}
                  onChange={(v) => atualizar({ estantesProprias: proprias.map((x) => (x.id === e.id ? { ...x, publica: v } : x)) })}
                  titulo={e.nome}
                  texto={e.publica ? "aparece no seu perfil" : "só você vê"}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-cinza">você ainda não criou estantes próprias. lidos, lendo e quero ler aparecem no seu perfil.</p>
        )}
      </section>
      <section>
        <Titulo>métricas de utilização</Titulo>
        <PreferenciaAnalytics />
        <Link href="/privacidade" className="text-sm underline">Política de privacidade</Link>
      </section>
      <p className="text-[12px] text-cinza">{soEu ? "seu perfil está em modo só eu: ninguém te encontra nem vê seu perfil." : `seu perfil (@${usuario || "…"}) pode ser encontrado pelo nome e pelo @. as estantes privadas não aparecem para ninguém.`}</p>
    </div>
  );
}

function Interruptor({ ligado, onChange, titulo, texto }: { ligado: boolean; onChange: (v: boolean) => void; titulo: string; texto: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 border-b border-linha py-3.5">
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold">{titulo}</span>
        <span className="mt-0.5 block text-[12px] text-cinza">{texto}</span>
      </span>
      <input type="checkbox" role="switch" checked={ligado} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={`relative mt-0.5 h-6 w-11 flex-none rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-bordo ${ligado ? "bg-bordo" : "bg-bege"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-creme shadow transition-all ${ligado ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </label>
  );
}

/* ───────── seus dados ───────── */
function Dados() {
  const router = useRouter();
  const quantos = usePerfil((s) => s.livros.length);
  const esvaziarEstante = usePerfil((s) => s.esvaziarEstante);
  function baixar() {
    const p = usePerfil.getState();
    const dados = { exportado_em: new Date().toISOString(), nome: p.nome, usuario: p.usuario, frase: p.frase, meta: p.meta, tema: p.tema, favoritos: p.favoritos, estantes: p.estantesProprias, livros: p.livros };
    const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-bookside-${p.usuario || "meus-dados"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  /** planilha (abre no Excel, Numbers e Google Planilhas): uma linha por livro, com tudo que o app guarda dele */
  function baixarPlanilha() {
    const p = usePerfil.getState();
    const nomesDasListas = (l: (typeof p.livros)[number]) =>
      p.estantesProprias
        .filter((e) => l.estantes?.includes(e.id))
        .map((e) => e.nome)
        .join("; ");
    const data = (iso?: string, soAno?: boolean, soMes?: boolean) => (!iso ? "" : soAno ? iso.slice(0, 4) : soMes ? iso.slice(0, 7) : iso.slice(0, 10));
    const STATUS: Record<string, string> = { lido: "lido", lendo: "lendo", quero: "quero ler", parado: "pausado", abandonado: "abandonado" };
    const colunas: [string, (l: (typeof p.livros)[number]) => unknown][] = [
      ["título", (l) => l.titulo],
      ["autoria", (l) => l.autor],
      ["status", (l) => STATUS[l.status ?? ""] ?? l.status ?? ""],
      ["nota", (l) => l.nota ?? ""],
      ["favorito", (l) => (l.amei ? "sim" : "")],
      ["formato", (l) => l.formato ?? ""],
      ["gênero", (l) => l.genero ?? ""],
      ["páginas", (l) => l.paginas ?? ""],
      ["página atual", (l) => l.paginaAtual ?? ""],
      ["início", (l) => data(l.iniciadoEm)],
      ["conclusão", (l) => data(l.lidoEm, l.lidoSoAno, l.lidoSoMes)],
      ["releituras", (l) => l.releituras?.length || ""],
      ["listas", nomesDasListas],
      ["adicionado em", (l) => data(l.adicionadoEm)],
      ["resenha", (l) => l.resenha ?? ""],
      ["citação favorita", (l) => l.citacao ?? ""],
      ["anotações", (l) => l.anotacao ?? ""],
    ];
    const celula = (v: unknown) => {
      const t = String(v ?? "").replace(/\r?\n/g, " ");
      return /[",;\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const csv = [colunas.map(([c]) => c).join(","), ...p.livros.map((l) => colunas.map(([, f]) => celula(f(l))).join(","))].join("\r\n");
    // o BOM faz o Excel abrir com acentos certos
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-bookside-livros-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function esvaziar() {
    if (!quantos) return;
    if (!(await confirmar(`tirar ${quantos === 1 ? "o livro" : `os ${quantos} livros`} da sua estante? as notas, resenhas e o progresso de leitura deles somem junto. as fichas dos clubes continuam. não dá para desfazer.`, { sim: "tirar da estante", perigo: true }))) return;
    esvaziarEstante();
    await apagarMinhasAtividades().catch(() => {});
    router.push("/estantes");
  }
  return (
    <div className="space-y-8">
      <section>
        <Titulo>seus dados</Titulo>
        <div className={linha}>
          <span>
            <span className="block text-[14px] font-semibold">Exportar meus livros</span>
            <span className="block text-[12px] text-cinza">
              {quantos} {quantos === 1 ? "livro" : "livros"} numa planilha: status, notas, datas, páginas, listas, resenhas e citações.
            </span>
          </span>
          <button type="button" onClick={baixarPlanilha} disabled={!quantos} className="min-h-10 text-[13px] font-semibold text-bordo disabled:opacity-40">
            baixar planilha (.csv)
          </button>
        </div>
        <div className={linha}>
          <span>
            <span className="block text-[14px] font-semibold">Cópia completa</span>
            <span className="block text-[12px] text-cinza">tudo da conta (livros com sessões de leitura, fichas, estantes, meta e perfil), para guardar ou importar.</span>
          </span>
          <button type="button" onClick={baixar} className="min-h-10 text-[13px] font-semibold text-bordo">
            baixar (.json)
          </button>
        </div>
      </section>
      {/* ação destrutiva separada e bem identificada */}
      <section className="rounded-[6px] border border-bordo/40 p-4">
        <h2 className="text-[14px] font-semibold text-bordo">Esvaziar a estante</h2>
        <p className="mt-1 text-[12px] text-tinta-suave">
          {quantos ? `${quantos} ${quantos === 1 ? "livro" : "livros"} na estante.` : "a estante está vazia."} tira todos os livros, notas e resenhas. não dá para desfazer.
        </p>
        <button type="button" onClick={esvaziar} disabled={!quantos} className="mt-3 h-10 rounded-[6px] border border-bordo px-4 text-[13px] font-semibold text-bordo disabled:opacity-40">
          esvaziar a estante
        </button>
      </section>
    </div>
  );
}
