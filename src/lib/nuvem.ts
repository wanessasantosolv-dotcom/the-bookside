"use client";

import { desligarAvisos } from "@/lib/avisos";
import { esquecerGuardados } from "@/lib/estantes-publicas";
import { semEmbutidas, temEmbutida } from "@/lib/armazenamento";
import type { User } from "@supabase/supabase-js";
import { create } from "zustand";
import { perfilInicial, usePerfil, type Perfil } from "@/lib/perfil-store";
import { mesclarPerfis } from "@/lib/mesclar";
import { supabase } from "@/lib/supabase";
import { PERFIL_LOCAL_GRAVADO } from "@/lib/perfil-storage";

/**
 * Sincronização do perfil com o Supabase.
 * O app continua lendo e escrevendo no store local (rápido e funciona offline);
 * com uma conta, cada mudança é copiada para a tabela `perfis` (campo `dados`).
 */

export type EstadoNuvem = "desligada" | "sem-conta" | "carregando" | "salvando" | "salvo" | "erro";

type Nuvem = { estado: EstadoNuvem; usuario: User | null; erro: string | null };
export const useNuvem = create<Nuvem>(() => ({
  estado: supabase ? "carregando" : "desligada",
  usuario: null,
  erro: null,
}));

/** campos sem valor inicial: precisam ser citados, senão nunca sobem para a nuvem (era o caso das metas de cada ano) */
const SEM_VALOR_INICIAL = ["metaAno", "metasPorAno", "fichaPadrao"] as const satisfies readonly (keyof Perfil)[];
const CAMPOS = [...Object.keys(perfilInicial).filter((k) => k !== "email"), ...SEM_VALOR_INICIAL] as (keyof Perfil)[];
/** o perfil em branco, para trocar de conta: também esvazia o que não tem valor inicial */
const EM_BRANCO: Partial<Perfil> = { ...perfilInicial, metaAno: undefined, metasPorAno: undefined, fichaPadrao: undefined };

function dadosDoStore(): Partial<Perfil> {
  const s = usePerfil.getState();
  return Object.fromEntries(CAMPOS.map((k) => [k, s[k]])) as Partial<Perfil>;
}

let carregado = false;
let revisaoCarga = 0;
/** o app está aplicando o perfil que veio da nuvem (não é mudança da pessoa) */
let aplicandoNuvem = false;

/**
 * Mudanças feitas aqui que ainda não chegaram à nuvem (quais campos e quando).
 * Assim, ao abrir de novo ou ao outro aparelho salvar, nada daqui se perde e
 * nada de lá é atropelado: os dois são juntados (ver mesclar.ts).
 */
const PENDENTE = "bookside-perfil-pendente";
const DONO = "bookside-perfil-dono";
// O dono do store em memória não muda só porque outra aba alterou o localStorage.
let donoEmMemoria: string | null | undefined;

function donoLocal() {
  try {
    return localStorage.getItem(DONO) ?? pendente()?.usuario ?? null;
  } catch {
    return null;
  }
}

function vincularPerfil(id: string) {
  donoEmMemoria = id;
  try {
    localStorage.setItem(DONO, id);
  } catch {
    /* armazenamento indisponível */
  }
}

const contaAtual = (id: string) => useNuvem.getState().usuario?.id === id;
type Pendente = { usuario: string | null; em: string; campos: string[] };
let pendenteSemEspaco: Pendente | null = null;
function pendente(): Pendente | null {
  try {
    const p = JSON.parse(localStorage.getItem(PENDENTE) ?? "null");
    if (pendenteSemEspaco && (!p || p.em <= pendenteSemEspaco.em)) return pendenteSemEspaco;
    return p ? { campos: [], ...p } : null;
  } catch {
    return pendenteSemEspaco;
  }
}
function persistirPendente() {
  if (!pendenteSemEspaco) return;
  try {
    localStorage.setItem(PENDENTE, JSON.stringify(pendenteSemEspaco));
    pendenteSemEspaco = null;
  } catch { /* tenta novamente quando o perfil liberar espaço */ }
}
function marcarPendente(usuarioId: string | null, campos: string[]) {
  const anterior = pendente();
  const antes = anterior?.usuario === usuarioId ? anterior : null;
  pendenteSemEspaco = {
    usuario: usuarioId,
    em: new Date().toISOString(),
    campos: [...new Set([...(antes?.campos ?? []), ...campos])],
  };
  persistirPendente();
}
function removerPendente() {
  pendenteSemEspaco = null;
  localStorage.removeItem(PENDENTE);
}

function limparPendente(desde: string) {
  try {
    // só limpa se nada mudou enquanto salvava
    if (pendente()?.em === desde) removerPendente();
  } catch {
    /* nada */
  }
}

/** a versão da nuvem que este aparelho viu por último */
let ultimaVersao: string | null = null;

/** o banco devolve a mesma hora escrita de outro jeito ("+00:00" no lugar de "Z"): compara a hora, não o texto */
const mesmaVersao = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && Date.parse(a) === Date.parse(b);

/*
 * Para não baixar o perfil inteiro a cada abertura: guarda qual versão da nuvem está neste
 * aparelho e uma marca do conteúdo. Se as duas batem, não há o que baixar. Qualquer diferença
 * (outro aparelho, outra aba, armazenamento cheio) volta ao caminho normal, e uma vez por dia
 * ele é conferido inteiro de qualquer jeito.
 */
const EM_DIA = "bookside-perfil-em-dia";
function marcaDoPerfil(dados: Partial<Perfil>) {
  const t = JSON.stringify(dados);
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = ((a * 33) ^ c) >>> 0;
    b = (Math.imul(b, 31) + c) >>> 0;
  }
  return `${t.length}-${a}-${b}`;
}
function anotarEmDia(id: string, versao: string, dados: Partial<Perfil>, conferidoEm = Date.now()) {
  try {
    localStorage.setItem(EM_DIA, JSON.stringify({ id, versao, marca: marcaDoPerfil(dados), conferidoEm }));
  } catch {
    esquecerEmDia();
  }
}
function emDia(): { id: string; versao: string; marca: string; conferidoEm: number } | null {
  try {
    return JSON.parse(localStorage.getItem(EM_DIA) ?? "null");
  } catch {
    return null;
  }
}
function esquecerEmDia() {
  try {
    localStorage.removeItem(EM_DIA);
  } catch {
    /* armazenamento indisponível */
  }
}

/** O perfil da nuvem já foi carregado (antes disso, mudanças no store não são da pessoa). */
export function nuvemPronta() {
  return carregado;
}

function aplicar(dados: Partial<Perfil>) {
  aplicandoNuvem = true;
  try {
    usePerfil.setState(dados);
  } finally {
    aplicandoNuvem = false;
  }
}

/** junta a versão da nuvem com as mudanças daqui (se outro aparelho salvou no meio tempo) */
function juntarCom(remoto: Partial<Perfil>) {
  const p = pendente();
  const mudados = new Set(p?.usuario === donoLocal() ? p?.campos ?? [] : []);
  aplicar(mesclarPerfis(remoto, dadosDoStore(), mudados, CAMPOS));
}

/**
 * Imagens embutidas (foto, capa, capas de livros enviadas, cópias na revista) sobem para o
 * Storage e o perfil passa a guardar só os links. Se o envio falhar, fica como estava.
 */
async function tirarImagensDoPerfil(id: string, revisao: number) {
  const s = usePerfil.getState() as unknown as Record<string, unknown>;
  const mudou: Record<string, unknown> = {};
  for (const k of CAMPOS) {
    const v = s[k as string];
    if (!temEmbutida(v)) continue;
    if (!contaAtual(id) || revisao !== revisaoCarga) return;
    const novo = await semEmbutidas(v, 0, id);
    if (novo !== v) mudou[k as string] = novo;
  }
  // grava no aparelho sem disparar outro salvamento pelo meio (este já está em andamento)
  if (contaAtual(id) && revisao === revisaoCarga && donoLocal() === id && Object.keys(mudou).length) usePerfil.setState(mudou as Partial<Perfil>);
}

/** Copia o perfil local para a nuvem (juntando antes, se outro aparelho mudou algo). */
let salvando: Promise<void> | null = null;
export async function salvarPerfil(id: string) {
  if (!supabase) return;
  // um salvamento de cada vez
  while (salvando) await salvando;
  if (!contaAtual(id) || donoEmMemoria !== id || donoLocal() !== id) return;
  let fim!: () => void;
  salvando = new Promise((ok) => (fim = ok));
  try {
    useNuvem.setState({ estado: "salvando" });
    const revisao = revisaoCarga;
    await tirarImagensDoPerfil(id, revisao);
    if (!contaAtual(id) || revisao !== revisaoCarga || donoLocal() !== id) return;
    const marcado = pendente()?.em;
    // primeiro só a versão (poucos bytes); os dados inteiros só descem se outro aparelho mudou algo
    const { data: atual, error: erroLeitura } = await supabase
      .from("perfis")
      .select("atualizado_em")
      .eq("id", id)
      .maybeSingle();
    if (!contaAtual(id) || revisao !== revisaoCarga || donoLocal() !== id) return;
    if (erroLeitura) {
      useNuvem.setState({ estado: "erro", erro: "não conseguimos conferir a versão na nuvem." });
      return;
    }
    if (atual && !mesmaVersao(atual.atualizado_em, ultimaVersao)) {
      const { data: outro } = await supabase.from("perfis").select("dados").eq("id", id).maybeSingle();
      if (!contaAtual(id) || revisao !== revisaoCarga || donoLocal() !== id) return;
      if (outro?.dados && Object.keys(outro.dados).length) juntarCom(outro.dados as Partial<Perfil>);
    }
    const s = usePerfil.getState();
    const agora = new Date().toISOString();
    const perfil = {
      id,
      usuario: s.usuario || null,
      nome: s.nome || null,
      dados: dadosDoStore(),
      atualizado_em: agora,
    };
    const tabela = supabase.from("perfis");
    const { data: gravado, error } = atual
      ? await tabela.update(perfil).eq("id", id).eq("atualizado_em", atual.atualizado_em).select("id").maybeSingle()
      : await tabela.insert(perfil).select("id").maybeSingle();
    if (!contaAtual(id) || revisao !== revisaoCarga || donoLocal() !== id) return;
    if (!error && !gravado) {
      useNuvem.setState({ estado: "erro", erro: "o perfil mudou em outro aparelho. vamos tentar sincronizar novamente." });
      return;
    }
    if (error) {
      const msg =
        error.code === "23505"
          ? "esse @usuário já está em uso. troque em editar perfil."
          : "não conseguimos salvar na nuvem agora.";
      useNuvem.setState({ estado: "erro", erro: msg });
    } else {
      ultimaVersao = agora;
      anotarEmDia(id, agora, perfil.dados, emDia()?.conferidoEm ?? 0);
      if (marcado) limparPendente(marcado);
      useNuvem.setState({ estado: "salvo", erro: null });
    }
  } finally {
    salvando = null;
    fim();
  }
}

/**
 * Traz o que outro aparelho salvou (ao voltar para o app, ao focar a janela e
 * de tempos em tempos). Com mudanças daqui ainda não salvas, junta e salva.
 */
export async function buscarDaNuvem() {
  const usuario = useNuvem.getState().usuario;
  if (!supabase || !carregado || !usuario || salvando) return;
  const revisao = revisaoCarga;
  // conferir é barato (só a versão); o perfil inteiro, com as imagens, só desce quando mudou
  const { data: versao } = await supabase
    .from("perfis")
    .select("atualizado_em")
    .eq("id", usuario.id)
    .maybeSingle();
  if (!contaAtual(usuario.id) || revisao !== revisaoCarga || donoLocal() !== usuario.id || salvando) return;
  const local = pendente();
  if (local && local.usuario === usuario.id) return salvarPerfil(usuario.id);
  if (!versao || mesmaVersao(versao.atualizado_em, ultimaVersao)) return;
  const { data } = await supabase.from("perfis").select("dados,atualizado_em").eq("id", usuario.id).maybeSingle();
  if (!contaAtual(usuario.id) || revisao !== revisaoCarga || donoLocal() !== usuario.id || salvando || !data?.dados) return;
  aplicar(mesclarPerfis(data.dados as Partial<Perfil>, dadosDoStore(), new Set(), CAMPOS));
  ultimaVersao = data.atualizado_em;
  esquecerEmDia();
}

/**
 * Depois do login: junta o perfil da nuvem com o que houver aqui ainda não salvo;
 * uma conta nova nunca herda informações locais sem proprietário confirmado.
 */
export async function carregarPerfil(user: User): Promise<Perfil> {
  if (!supabase) return usePerfil.getState();
  const revisao = ++revisaoCarga;
  carregado = false;
  ultimaVersao = null;
  useNuvem.setState({ estado: "carregando", usuario: user, erro: null });
  const dono = donoEmMemoria === undefined ? donoLocal() : donoEmMemoria;
  if (dono !== user.id) {
    try {
      const local = pendente();
      if (dono && local && local.usuario === dono) {
        localStorage.setItem(`bookside-perfil-anterior-${dono}`, JSON.stringify({
          dados: dadosDoStore(), pendente: local,
        }));
        removerPendente();
      } else if (local) removerPendente();
    } catch {
      // Ainda assim esconde os dados anteriores: nunca os entrega à outra conta.
      try { aplicar({ ...EM_BRANCO }); } catch { /* store em memória já foi limpo */ }
      useNuvem.setState({ estado: "erro", erro: "não conseguimos preservar o perfil anterior neste navegador." });
      return usePerfil.getState();
    }
    aplicar({ ...EM_BRANCO });
  }
  // este aparelho já tem a versão que está na nuvem? então basta perguntar a versão (poucos bytes)
  const anotado = emDia();
  if (dono === user.id && donoLocal() === user.id && anotado?.id === user.id && !pendente() && Date.now() - anotado.conferidoEm < 86_400_000 && !localStorage.getItem(`bookside-perfil-anterior-${user.id}`) && anotado.marca === marcaDoPerfil(dadosDoStore())) {
    const { data: versao } = await supabase.from("perfis").select("atualizado_em").eq("id", user.id).maybeSingle();
    if (!contaAtual(user.id) || revisao !== revisaoCarga) return usePerfil.getState();
    if (versao && mesmaVersao(versao.atualizado_em, anotado.versao) && !pendente() && anotado.marca === marcaDoPerfil(dadosDoStore())) {
      vincularPerfil(user.id);
      aplicar({ email: user.email ?? null });
      ultimaVersao = versao.atualizado_em;
      carregado = true;
      useNuvem.setState({ estado: "salvo" });
      return usePerfil.getState();
    }
  }
  vincularPerfil(user.id);
  try {
    const chave = `bookside-perfil-anterior-${user.id}`;
    const copia = JSON.parse(localStorage.getItem(chave) ?? "null");
    if (copia?.pendente?.usuario === user.id) {
      aplicar({ ...EM_BRANCO, ...copia.dados });
      localStorage.setItem(PENDENTE, JSON.stringify(copia.pendente));
      localStorage.removeItem(chave);
    }
  } catch {
    /* a sincronização pode continuar com o estado atual */
  }
  const { data, error } = await supabase
    .from("perfis")
    .select("dados,atualizado_em")
    .eq("id", user.id)
    .maybeSingle();
  if (!contaAtual(user.id) || revisao !== revisaoCarga) return usePerfil.getState();
  const local = pendente();
  const tenhoMudancas = !!local && local.usuario === user.id;
  if (error) {
    useNuvem.setState({ estado: "erro", erro: "não conseguimos abrir seu perfil na nuvem." });
    return usePerfil.getState();
  } else if (data?.dados && Object.keys(data.dados).length) {
    const remoto = { ...perfilInicial, ...(data.dados as Partial<Perfil>) };
    if (tenhoMudancas) {
      // mudanças daqui que não tinham subido: junta com a nuvem e sobe
      aplicar({
        ...mesclarPerfis(remoto, dadosDoStore(), new Set(local!.campos), CAMPOS),
        email: user.email ?? null,
      });
      ultimaVersao = data.atualizado_em;
      carregado = true;
      await salvarPerfil(user.id);
    } else {
      aplicar({ ...remoto, email: user.email ?? null });
      ultimaVersao = data.atualizado_em;
      anotarEmDia(user.id, data.atualizado_em, dadosDoStore());
      useNuvem.setState({ estado: "salvo" });
    }
  } else {
    // conta nova (por e-mail, Google ou Apple): aproveita o nome que veio do login
    const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
    const nomeDoLogin = (meta?.full_name || meta?.name || "").split(" ")[0]?.toLowerCase();
    usePerfil.setState((s) => ({ email: user.email ?? null, nome: s.nome || nomeDoLogin || "" }));
    await salvarPerfil(user.id);
  }
  if (contaAtual(user.id) && revisao === revisaoCarga) carregado = true;
  // perfil antigo com imagens dentro dos dados: leva para o Storage já na entrada
  if (carregado && CAMPOS.some((k) => temEmbutida((usePerfil.getState() as unknown as Record<string, unknown>)[k as string]))) void salvarPerfil(user.id);
  return usePerfil.getState();
}

function limparSessaoLocal() {
  esquecerEmDia();
  esquecerGuardados();
  carregado = false;
  ultimaVersao = null;
  revisaoCarga++;
  const dono = donoEmMemoria === undefined ? donoLocal() : donoEmMemoria;
  donoEmMemoria = null;
  const local = pendente();
  try {
    if (dono && local?.usuario === dono) {
      localStorage.setItem(`bookside-perfil-anterior-${dono}`, JSON.stringify({
        dados: dadosDoStore(), pendente: local,
      }));
    }
    removerPendente();
    localStorage.removeItem(DONO);
    aplicar({ ...EM_BRANCO });
  } catch {
    // Mesmo que o armazenamento esteja cheio, não exponha o perfil após sair.
    try { aplicar({ ...EM_BRANCO }); } catch { /* memória já limpa */ }
    useNuvem.setState({ estado: "erro", usuario: null, erro: "não conseguimos arquivar as mudanças deste navegador." });
    return;
  }
  useNuvem.setState({ estado: supabase ? "sem-conta" : "desligada", usuario: null, erro: null });
}

/** Sair normalmente encerra só a sessão deste aparelho. A exclusão da conta pede todas. */
export async function sairDaConta(escopo: "local" | "global" = "local") {
  if (supabase) {
    // quem saiu deste aparelho não deve continuar recebendo os avisos dele
    await Promise.race([desligarAvisos().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    const { error } = await supabase.auth.signOut({ scope: escopo });
    if (error) {
      useNuvem.setState({ estado: "erro", erro: "não conseguimos encerrar sua sessão agora." });
      return;
    }
  }
  if (useNuvem.getState().usuario || !supabase) limparSessaoLocal();
}

/** Liga a sincronização (chamado uma vez, no layout). Devolve a função de desligar. */
export function iniciarNuvem() {
  if (!supabase) return () => {};
  if (donoEmMemoria === undefined) donoEmMemoria = donoLocal();
  let espera: ReturnType<typeof setTimeout> | undefined;
  let novaSessao: ReturnType<typeof setTimeout> | undefined;
  let ativo = true;

  // pede ao navegador para não apagar os dados do app quando o disco aperta (isso desloga a pessoa sem aviso)
  const guardarParaSempre = () => { try { void navigator.storage?.persist?.(); } catch { /* sem suporte: segue */ } };

  supabase.auth.getSession().then(({ data, error }) => {
    if (!ativo) return;
    if (data.session) guardarParaSempre();
    if (error && !useNuvem.getState().usuario) {
      useNuvem.setState({ estado: "erro", erro: "não conseguimos recuperar sua sessão." });
      return;
    }
    if (data.session && !contaAtual(data.session.user.id)) return carregarPerfil(data.session.user).then(() => undefined);
    else if (!data.session && !useNuvem.getState().usuario) {
      if (donoLocal()) limparSessaoLocal();
      else useNuvem.setState({ estado: "sem-conta" });
    }
  }).catch(() => {
    if (ativo && useNuvem.getState().estado === "carregando") useNuvem.setState({ estado: "erro", erro: "não conseguimos recuperar sua sessão." });
  });

  const { data: assinatura } = supabase.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "SIGNED_OUT") {
      clearTimeout(espera);
      clearTimeout(novaSessao);
      limparSessaoLocal();
    } else if (sessao && contaAtual(sessao.user.id)) {
      useNuvem.setState({ usuario: sessao.user });
    } else if (sessao && evento === "SIGNED_IN") {
      // Fora do callback do Supabase: a leitura do perfil também usa a sessão.
      clearTimeout(novaSessao);
      novaSessao = setTimeout(() => {
        if (useNuvem.getState().usuario?.id !== sessao.user.id) void carregarPerfil(sessao.user);
      }, 0);
    }
  });

  const pararStore = usePerfil.subscribe((novo, antigo) => {
    if (aplicandoNuvem) return;
    // só o que a nuvem guarda conta como mudança (ex.: não o e-mail)
    const mudados = CAMPOS.filter((k) => novo[k] !== antigo[k]);
    if (!mudados.length) return;
    const usuario = useNuvem.getState().usuario;
    if (!carregado || !usuario) return;
    marcarPendente(usuario.id, mudados);
    clearTimeout(espera);
    espera = setTimeout(() => void salvarPerfil(usuario.id), 1200);
  });

  // a internet voltou: manda o que mudou enquanto estava sem conexão
  const voltou = () => {
    const usuario = useNuvem.getState().usuario;
    if (carregado && usuario) void salvarPerfil(usuario.id);
  };
  window.addEventListener("online", voltou);
  window.addEventListener(PERFIL_LOCAL_GRAVADO, persistirPendente);

  // voltou para o app / para a aba: traz o que mudou no outro aparelho
  // (voltar dispara dois avisos seguidos: uma conferida basta)
  let conferido = 0;
  const visivel = () => {
    if (document.visibilityState !== "visible" || Date.now() - conferido < 15_000) return;
    conferido = Date.now();
    void buscarDaNuvem();
  };
  document.addEventListener("visibilitychange", visivel);
  window.addEventListener("focus", visivel);
  const periodico = setInterval(visivel, 180_000);

  return () => {
    ativo = false;
    clearTimeout(novaSessao);
    document.removeEventListener("visibilitychange", visivel);
    window.removeEventListener("focus", visivel);
    clearInterval(periodico);
    clearTimeout(espera);
    assinatura.subscription.unsubscribe();
    pararStore();
    window.removeEventListener("online", voltou);
    window.removeEventListener(PERFIL_LOCAL_GRAVADO, persistirPendente);
  };
}
