"use client";

import { capasPendentes, souAdminDasCapas } from "@/lib/capas-comunidade";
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
import { situacaoDosAvisos } from "@/lib/avisos";
import { bloqueados, desbloquearPessoa, reativarPessoa, silenciados, useBloqueios } from "@/lib/bloqueios";
import { pessoasPorId, nomeDe, type PessoaResumo } from "@/lib/social";
import { useHidratado } from "@/components/PerfilHidratacao";
import { sairDaConta, useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { apagarMinhasAtividades } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { useTeste } from "@/lib/teste-store";
import { Topo } from "@/components/ui/Topo";

export type Secao = "conta" | "privacidade" | "bloqueios" | "notificacoes" | "aparencia" | "app" | "dados" | "ajuda";

const ICONES = {
  usuario: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c.8-4 4-6 8-6s7.2 2 8 6",
  escudo: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z",
  sino: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.7 21a2 2 0 0 1-3.4 0",
  sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5",
  celular: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2",
  importar: "M12 16V4 M7 9l5-5 5 5 M5 20h14",
  baixar: "M12 4v11 M7 10l5 5 5-5 M5 20h14",
  bussola: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15.5 8.5l-2 5-5 2 2-5z",
  arquivo: "M7 3h7l4 4v14H7z M14 3v4h4 M9.5 13h5 M9.5 16.5h5",
  bloquear: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M5.6 5.6l12.8 12.8",
  ajuda: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5 M12 17h.01",
  sair: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3 M10 8l-4 4 4 4 M6 12h10",
};

const NOMES: Record<Secao, string> = {
  conta: "E-mail, usuário e senha",
  privacidade: "Privacidade",
  bloqueios: "Bloqueadas e silenciadas",
  ajuda: "Fale com a gente",
  notificacoes: "Notificações",
  aparencia: "Aparência",
  app: "Instalar o app",
  dados: "Baixar uma cópia",
};

const Ic = ({ d }: { d: string }) => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d.split(" M").map((p, i) => (
      <path key={i} d={i ? `M${p}` : p} />
    ))}
  </svg>
);
const linha = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-linha py-4";
const MODOS: Record<string, string> = { claro: "Claro", escuro: "Escuro", sistema: "Sistema" };

type Item = { id?: Secao; href?: string; acao?: "passeio"; nome: string; sub?: string; valor?: string; icone: string };

/** uma linha da lista: leva a outra tela, ou faz uma ação direta */
function Linha44({ item, ativo, aoClicar }: { item: Item; ativo: boolean; aoClicar?: () => void }) {
  const dentro = (
    <>
      <span className={ativo ? "text-bordo" : "text-tinta-suave"}><Ic d={item.icone} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{item.nome}</span>
        {item.sub ? <span className="block text-[13px] text-cinza">{item.sub}</span> : null}
      </span>
      {item.valor ? <span className="flex-none text-[13px] text-cinza">{item.valor}</span> : null}
      <span aria-hidden className="text-cinza">›</span>
    </>
  );
  const cls = `flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left ${ativo ? "bg-papel text-bordo" : "text-ameixa hover:bg-papel"}`;
  if (item.acao) return <button type="button" onClick={aoClicar} className={cls}>{dentro}</button>;
  return <Link href={item.href ?? `/configuracoes/${item.id}`} aria-current={ativo ? "page" : undefined} className={cls}>{dentro}</Link>;
}

/** Configurações: como você usa o app (separado da identidade pública do perfil). */
export function Configuracoes({ secao }: { secao?: Secao }) {
  const hidratado = useHidratado();
  const router = useRouter();
  const nuvem = useNuvem((s) => s.estado);
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const foto = usePerfil((s) => s.foto);
  const soEu = usePerfil((s) => s.soEu === true);
  const aparencia = usePerfil((s) => s.aparencia ?? "claro");
  const atualizar = usePerfil((s) => s.atualizar);
  const eu = useNuvem((s) => s.usuario?.id);
  // só quem aprova vê a fila (null = não é da administração)
  const [capas, setCapas] = useState<number | null>(null);
  useEffect(() => {
    if (!eu) return;
    void souAdminDasCapas().then(async (sou) => setCapas(sou ? (await capasPendentes()).length : null)).catch(() => {});
  }, [eu]);
  const [avisosLigados, setAvisosLigados] = useState<string>("");
  useEffect(() => {
    void situacaoDosAvisos().then((r) => setAvisosLigados(r.situacao === "ligado" ? "ligadas" : r.situacao === "desligado" ? "desligadas" : "")).catch(() => {});
  }, []);
  useEffect(() => {
    if (hidratado && secao === "privacidade" && window.location.hash === "#publicacoes") {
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
  function passeio() {
    atualizar({ tourVisto: false });
    router.push("/bem-vinda/como-usar");
  }

  const grupos: { nome: string; itens: Item[] }[] = [
    {
      nome: "Conta",
      itens: [
        { id: "conta", nome: NOMES.conta, sub: "e-mail, senha e excluir conta", icone: ICONES.usuario },
        { id: "privacidade", nome: NOMES.privacidade, valor: soEu ? "só eu" : "aberto", icone: ICONES.escudo },
        { id: "bloqueios", nome: NOMES.bloqueios, icone: ICONES.bloquear },
      ],
    },
    {
      nome: "No app",
      itens: [
        { id: "notificacoes", nome: NOMES.notificacoes, valor: avisosLigados, icone: ICONES.sino },
        { id: "aparencia", nome: NOMES.aparencia, valor: MODOS[aparencia], icone: ICONES.sol },
        { id: "app", nome: NOMES.app, sub: "abrir direto da tela de início", icone: ICONES.celular },
      ],
    },
    {
      nome: "Seus livros e dados",
      itens: [
        { href: "/estantes/importar", nome: "Importar de outro app", sub: "Goodreads, StoryGraph ou planilha", icone: ICONES.importar },
        { id: "dados", nome: NOMES.dados, sub: "planilha, cópia completa ou esvaziar a estante", icone: ICONES.baixar },
      ],
    },
    {
      nome: "Ajuda",
      itens: [
        { id: "ajuda", nome: NOMES.ajuda, sub: "dúvidas, problemas e sugestões", icone: ICONES.ajuda },
        { acao: "passeio", nome: "Rever o passeio pelo app", icone: ICONES.bussola },
        { href: "/privacidade", nome: "Política de privacidade", icone: ICONES.arquivo },
      ],
    },
  ];

  if (capas !== null) grupos.unshift({ nome: "Administração", itens: [{ href: "/capas-sugeridas", nome: "Capas sugeridas", valor: capas ? String(capas) : "", icone: ICONES.importar }] });

  const lista = (
    <nav aria-label="configurações" className="space-y-5">
      <Link href="/perfil/editar" className="flex min-h-16 items-center gap-3 rounded-xl border border-linha bg-creme-quente px-4 py-3 hover:bg-papel">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" className="size-12 flex-none rounded-full object-cover" />
        ) : (
          <span aria-hidden className="flex size-12 flex-none items-center justify-center rounded-full bg-papel text-[17px] font-semibold text-bordo">{(nome || usuario || "?").slice(0, 1).toUpperCase()}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold text-ameixa">{nome || "seu perfil"}</span>
          <span className="block truncate text-[13px] text-cinza">{usuario ? `@${usuario} · ` : ""}editar perfil</span>
        </span>
        <span aria-hidden className="text-cinza">›</span>
      </Link>
      {grupos.map((g) => (
        <div key={g.nome}>
          <h2 className="mb-2 px-1 text-[13px] font-semibold text-cinza">{g.nome}</h2>
          <ul className="divide-y divide-linha overflow-hidden rounded-xl border border-linha bg-creme-quente">
            {g.itens.map((i) => (
              <li key={i.nome}>
                <Linha44 item={i} ativo={!!i.id && i.id === secao} aoClicar={i.acao === "passeio" ? passeio : undefined} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div>
        <button type="button" onClick={sair} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-linha bg-creme-quente text-[15px] font-semibold text-erro hover:bg-papel">
          <Ic d={ICONES.sair} />
          Sair da conta
        </button>
        <p className="mt-2 px-1 text-[13px] text-cinza">{nuvem === "desligada" ? "sem conta na nuvem, sair apaga o perfil salvo neste navegador." : "seus dados continuam guardados na sua conta."}</p>
      </div>
    </nav>
  );

  // no computador a lista fica ao lado e abre "conta" por padrão; no celular cada tela é uma página
  const aberta: Secao = secao ?? "conta";
  return (
    <AppShell aba="perfil">
      <div className="largura-app mx-auto w-full max-w-[1000px] px-4 pt-2 pb-16 sm:px-6 lg:px-10 lg:pt-8">
        <header className="flex items-center gap-2">
          <Topo padrao={secao ? "/configuracoes" : "/perfil"}>{secao ? NOMES[secao] : "configurações"}</Topo>
        </header>

        <div className="mt-6 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
          <div className={`max-w-[640px] ${secao ? "hidden lg:block" : ""}`}>{lista}</div>
          <div className={`max-w-[640px] ${secao ? "" : "hidden lg:block"}`}>
            {aberta === "conta" ? <Conta /> : null}
            {aberta === "privacidade" ? <Privacidade /> : null}
            {aberta === "bloqueios" ? <Bloqueios /> : null}
            {aberta === "ajuda" ? <Ajuda /> : null}
            {aberta === "notificacoes" ? <Notificacoes /> : null}
            {aberta === "aparencia" ? <Aparencia /> : null}
            {aberta === "app" ? <AppCelular /> : null}
            {aberta === "dados" ? <Dados /> : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* ───────── aparência ───────── */
function Aparencia() {
  const aparencia = usePerfil((s) => s.aparencia ?? "claro");
  const atualizar = usePerfil((s) => s.atualizar);
  const segmento = (on: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-lg text-[15px] font-semibold ${on ? "bg-creme text-ameixa shadow-[0_1px_3px_rgba(0,0,0,.12)]" : "text-tinta-suave hover:text-ameixa"}`;
  return (
    <div className="space-y-6">
      <section>
        <Titulo>modo do app</Titulo>
        <div role="radiogroup" aria-label="modo do app" className="mt-3 flex gap-1 rounded-xl bg-papel p-1">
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
        <p className="mt-2 text-[13px] text-cinza">a opção sistema segue o modo claro ou escuro do seu aparelho.</p>
      </section>
      <section>
        <Titulo>tema do perfil</Titulo>
        <p className="mt-2 text-[13px] text-cinza">as cores e o estilo do seu perfil público ficam em <Link href="/perfil/editar?aba=identidade" className="font-semibold text-bordo hover:underline">editar perfil</Link>.</p>
      </section>
    </div>
  );
}

function Notificacoes() {
  return (
    <section>
      <Titulo>notificações</Titulo>
      <div className="mt-3"><Avisos /></div>
    </section>
  );
}

function FeedDireto() {
  const publicarNoFeed = usePerfil((s) => s.publicarNoFeed ?? true);
  const atualizar = usePerfil((s) => s.atualizar);
  return (
    <Interruptor
      ligado={publicarNoFeed}
      onChange={(v) => atualizar({ publicarNoFeed: v })}
      titulo="Mostrar minhas leituras no feed"
      texto="quem te segue vê quando você começa, termina ou avalia um livro."
    />
  );
}

/* ───────── app no celular ───────── */
function AppCelular() {
  return (
    <section>
      <Titulo>instalar o app</Titulo>
      <div className="mt-3">
        <InstalarApp />
      </div>
    </section>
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
            <span className="block text-[15px] font-semibold">Senha</span>
            <span className="block text-[12px] text-cinza">você entra com o e-mail ou com o @usuário.</span>
          </span>
          <button type="button" onClick={trocarSenha} disabled={!email} className="min-h-10 text-[13px] font-semibold text-bordo disabled:text-cinza">
            trocar senha
          </button>
          {aviso ? <p className="w-full text-[12px] text-cinza">{aviso}</p> : null}
        </div>
      </section>
      <Sessoes />
      <ExcluirConta />
    </div>
  );
}

/** sair em outros aparelhos (perdeu o celular, usou um computador emprestado…) */
function Sessoes() {
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function sairDosOutros(escopo: "others" | "global") {
    if (!supabase) return;
    const msg = escopo === "others" ? "sair da conta em todos os outros aparelhos? aqui você continua conectada." : "sair da conta em todos os aparelhos, inclusive este?";
    if (!(await confirmar(msg, { sim: "sair", perigo: true }))) return;
    setOcupado(true);
    setAviso(null);
    if (escopo === "global") {
      await sairDaConta("global");
      useTeste.getState().recomecar();
      window.location.href = "/entrar";
      return;
    }
    const { error } = await supabase.auth.signOut({ scope: "others" });
    setOcupado(false);
    setAviso(error ? "não deu para sair agora. tente de novo em alguns minutos." : "pronto: os outros aparelhos foram desconectados.");
  }
  return (
    <section>
      <Titulo>aparelhos conectados</Titulo>
      <div className={linha}>
        <span>
          <span className="block text-[15px] font-semibold">Sair dos outros aparelhos</span>
          <span className="block text-[13px] text-cinza">use se perdeu o celular ou entrou num computador que não é seu.</span>
        </span>
        <button type="button" disabled={ocupado} onClick={() => void sairDosOutros("others")} className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-60">sair dos outros</button>
      </div>
      <div className={linha}>
        <span>
          <span className="block text-[15px] font-semibold">Sair de todos os aparelhos</span>
          <span className="block text-[13px] text-cinza">inclui este.</span>
        </span>
        <button type="button" disabled={ocupado} onClick={() => void sairDosOutros("global")} className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-60">sair de todos</button>
      </div>
      {aviso ? <p role="status" className="mt-2 text-[13px] text-cinza">{aviso}</p> : null}
    </section>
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
    <section className="rounded-[8px] border border-bordo/40 p-4">
      <h2 className="text-[15px] font-semibold text-bordo">Excluir conta</h2>
      <p className="mt-1 text-[12px] text-tinta-suave">
        apaga sua conta{email ? ` (${email})` : ""}, suas estantes, leituras, resenhas e perfil. não dá para desfazer.
      </p>
      {!aberto ? (
        <button type="button" onClick={() => setAberto(true)} disabled={!supabase} className="mt-3 h-10 rounded-[8px] border border-bordo px-4 text-[13px] font-semibold text-bordo disabled:opacity-40">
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
              className="mt-1 h-10 w-full rounded-[8px] border border-campo bg-creme-quente px-3 text-[15px] text-ameixa"
            />
          </label>
          {erro ? <p className="text-[12px] text-erro">{erro}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={excluir}
              disabled={!confirmado || enviando}
              className="h-10 rounded-[8px] bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-40"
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
      <dt className="text-[15px] font-semibold">{t}</dt>
      <dd className="text-[13px] text-tinta-suave">{d}</dd>
    </div>
  );
}

/* ───────── contas bloqueadas ───────── */
function Bloqueios() {
  const ids = useBloqueios((s) => s.ids);
  const [pessoas, setPessoas] = useState<PessoaResumo[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let vivo = true;
    void bloqueados().then(async (b) => {
      // o perfil de quem eu bloqueei fica escondido; o banco devolve só o nome para esta lista
      const r = await supabase?.rpc("meus_bloqueados");
      if (!r?.error && r?.data) {
        if (vivo) setPessoas((r.data as { id: string; usuario: string | null; nome: string | null }[]).map((x) => ({ ...x, foto: null })));
        return;
      }
      const mapa = await pessoasPorId([...b]).catch(() => new Map<string, PessoaResumo>());
      if (vivo) setPessoas([...b].map((id) => mapa.get(id)!).filter(Boolean));
    });
    return () => { vivo = false; };
  }, []);
  async function desbloquear(id: string) {
    setErro("");
    try {
      await desbloquearPessoa(id);
      setPessoas((l) => (l ?? []).filter((p) => p.id !== id));
    } catch {
      setErro("não deu para desbloquear agora. tente de novo.");
    }
  }
  const lista = (pessoas ?? []).filter((p) => ids.has(p.id));
  const mudos = useBloqueios((s) => s.mudos);
  const [silenciadas, setSilenciadas] = useState<PessoaResumo[] | null>(null);
  useEffect(() => {
    let vivo = true;
    void silenciados().then(async (m) => {
      const mapa = await pessoasPorId([...m]).catch(() => new Map<string, PessoaResumo>());
      if (vivo) setSilenciadas([...m].map((id) => mapa.get(id)!).filter(Boolean));
    });
    return () => { vivo = false; };
  }, []);
  const listaMudas = (silenciadas ?? []).filter((p) => mudos.has(p.id));
  return (
    <div className="space-y-8">
    <section>
      <Titulo>contas bloqueadas</Titulo>
      <p className="mt-2 text-[13px] text-cinza">quem você bloqueia deixa de aparecer no seu feed, nos comentários e na busca, e vocês deixam de se seguir. a pessoa não é avisada. para bloquear, abra o perfil dela e toque no ⋯ no topo.</p>
      {pessoas === null ? null : lista.length ? (
        <ul className="mt-3 divide-y divide-linha rounded-xl border border-linha bg-creme-quente">
          {lista.map((p) => (
            <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{nomeDe(p)}</span>
                {p.usuario ? <span className="block truncate text-[13px] text-cinza">@{p.usuario}</span> : null}
              </span>
              <button type="button" onClick={() => void desbloquear(p.id)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">desbloquear</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[15px] text-cinza">você não bloqueou ninguém.</p>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </section>
    <section>
      <Titulo>contas silenciadas</Titulo>
      <p className="mt-2 text-[13px] text-cinza">quem você silencia some do seu feed e dos comentários, mas vocês continuam se seguindo e a pessoa não sabe. para silenciar, toque no ⋯ no topo do perfil.</p>
      {silenciadas === null ? null : listaMudas.length ? (
        <ul className="mt-3 divide-y divide-linha rounded-xl border border-linha bg-creme-quente">
          {listaMudas.map((p) => (
            <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{nomeDe(p)}</span>
                {p.usuario ? <span className="block truncate text-[13px] text-cinza">@{p.usuario}</span> : null}
              </span>
              <button type="button" onClick={() => void reativarPessoa(p.id)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">reativar</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[15px] text-cinza">você não silenciou ninguém.</p>
      )}
    </section>
    </div>
  );
}

/* ───────── fale com a gente ───────── */
const DUVIDAS: { p: string; r: string }[] = [
  { p: "Meus livros sumiram ou não aparecem em outro aparelho", r: "entre com o mesmo e-mail nos dois aparelhos e espere o aviso “salvos ✓” em Conta. se o livro foi adicionado sem internet, ele sobe quando o sinal voltar." },
  { p: "Como importo meus livros do Goodreads ou StoryGraph?", r: "em Seus livros e dados, toque em Importar de outro app e escolha o arquivo exportado (.csv)." },
  { p: "Como deixo meu perfil privado?", r: "em Privacidade, escolha “só eu” para ninguém te encontrar, ou escolha quais estantes aparecem." },
  { p: "As notificações não chegam", r: "veja em Notificações se estão ligadas neste aparelho e se o horário de silêncio não está cobrindo o momento. no iPhone, o app precisa estar na tela de início." },
  { p: "Como apago minha conta?", r: "em E-mail, usuário e senha, no fim da página, toque em excluir minha conta." },
];
const EMAIL_AJUDA = "thebooksideapp@gmail.com";

function Ajuda() {
  const email = usePerfil((s) => s.email);
  const usuario = usePerfil((s) => s.usuario);
  function escrever(assunto: string) {
    const corpo = `\n\n---\nconta: ${usuario ? `@${usuario}` : email ?? "—"}\naparelho: ${navigator.userAgent}`;
    window.location.href = `mailto:${EMAIL_AJUDA}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  }
  return (
    <div className="space-y-8">
      <section>
        <Titulo>dúvidas comuns</Titulo>
        <div className="mt-2 divide-y divide-linha border-y border-linha">
          {DUVIDAS.map((d) => (
            <details key={d.p} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">
                {d.p}
                <span aria-hidden className="text-cinza transition-transform group-open:rotate-90">›</span>
              </summary>
              <p className="pb-3 text-[13px] leading-relaxed text-cinza">{d.r}</p>
            </details>
          ))}
        </div>
      </section>
      <section>
        <Titulo>falar com a gente</Titulo>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => escrever("the bookside: encontrei um problema")} className="min-h-11 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">reportar um problema</button>
          <button type="button" onClick={() => escrever("the bookside: tenho uma sugestão")} className="min-h-11 rounded-full border border-campo px-5 text-[15px] font-semibold text-ameixa">mandar uma sugestão</button>
        </div>
        <p className="mt-2 text-[13px] text-cinza">abre o seu e-mail já com o nome da conta e o aparelho, para ajudar a achar o problema.</p>
      </section>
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
      <section id="publicacoes" className="scroll-mt-20">
        <Titulo>feed</Titulo>
        <FeedDireto />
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
    <label className="flex cursor-pointer items-start justify-between gap-4 border-b border-linha py-4">
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">{titulo}</span>
        <span className="mt-1 block text-[12px] text-cinza">{texto}</span>
      </span>
      <input type="checkbox" role="switch" checked={ligado} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={`relative mt-1 h-6 w-11 flex-none rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-bordo ${ligado ? "bg-bordo" : "bg-bege"}`}>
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
            <span className="block text-[15px] font-semibold">Exportar meus livros</span>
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
            <span className="block text-[15px] font-semibold">Cópia completa</span>
            <span className="block text-[12px] text-cinza">tudo da conta (livros com sessões de leitura, fichas, estantes, meta e perfil), para guardar ou importar.</span>
          </span>
          <button type="button" onClick={baixar} className="min-h-10 text-[13px] font-semibold text-bordo">
            baixar (.json)
          </button>
        </div>
      </section>
      {/* ação destrutiva separada e bem identificada */}
      <section className="rounded-[8px] border border-bordo/40 p-4">
        <h2 className="text-[15px] font-semibold text-bordo">Esvaziar a estante</h2>
        <p className="mt-1 text-[12px] text-tinta-suave">
          {quantos ? `${quantos} ${quantos === 1 ? "livro" : "livros"} na estante.` : "a estante está vazia."} tira todos os livros, notas e resenhas. não dá para desfazer.
        </p>
        <button type="button" onClick={esvaziar} disabled={!quantos} className="mt-3 h-10 rounded-[8px] border border-bordo px-4 text-[13px] font-semibold text-bordo disabled:opacity-40">
          esvaziar a estante
        </button>
      </section>
    </div>
  );
}
