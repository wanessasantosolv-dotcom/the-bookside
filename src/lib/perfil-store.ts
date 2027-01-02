"use client";

import { diaLocal } from "@/lib/datas";
import { ajusteDeStatus, dadosDeCancelarReleitura, fimDaLeitura } from "@/lib/leituras";
import { mudancaDeProgresso } from "@/lib/jornada-leitura";
import { registroDoLivro, percentualDoLivro } from "@/lib/progresso-modelo";
import { terminoEmDuvida, useDuvidaDeTermino } from "@/lib/termino-duvida";
import { unirFichas } from "@/lib/duplicatas-livros";
import { livroNaEstante } from "@/lib/identidade-livro";
import { celebrar, celebrarAndamento, celebrarTermino } from "@/lib/celebrar";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { armazenamentoPerfil } from "@/lib/perfil-storage";

/**
 * Estado do perfil criado no onboarding.
 * Por enquanto fica salvo no navegador (localStorage).
 * Quando o Supabase entrar, este store passa a ler e gravar no banco.
 */

export type PadraoCapa = "linhas" | "bolinhas" | "ondas" | "estrelas" | "tema" | "solida" | `cor-${string}`;
export type EscolhaEstante = "lendo" | "quero" | "vazia" | "importar";

/** "tenho": a pessoa tem o exemplar e não pôs em nenhuma lista de leitura; só aparece em "meus livros" */
export type StatusLivro = "lendo" | "quero" | "lido" | "pausado" | "abandonado" | "tenho";
/** a reação da ficha: o "veredito" do livro */
export type Reacao = "favoritado" | "adorei" | "gostei" | "neutro" | "nao" | "abandonei";
export type FormatoLivro = "fisico" | "ebook" | "audio";
export type NotasDetalhe = {
  personagens: number;
  plot: number;
  escrita: number;
  final: number;
};

export type LivroSalvo = {
  idsAlternativos?: string[];
  id: string;
  titulo: string;
  autor: string;
  /** Identificadores bibliográficos da edição, independentes do histórico pessoal. */
  isbn?: string;
  asin?: string;
  idioma?: string;
  editora?: string;
  edicaoSeparada?: boolean;
  /** sinopse (escrita pela IA ou pela pessoa, nos livros cadastrados à mão) */
  sinopse?: string;
  status?: StatusLivro;
  /** como a pessoa leu: livro físico, e-book (Kindle etc.) ou audiolivro */
  formato?: FormatoLivro;
  /** URL da capa (Open Library) */
  capa?: string;
  /** a pessoa escolheu ou enviou esta capa: o app não troca sozinho */
  capaEscolhida?: boolean;
  genero?: string;
  /** categorias recebidas do catálogo, mantidas junto da edição salva */
  categorias?: string[];
  /** classificação escolhida pela leitora, separada dos dados de catálogo */
  classificacao?: { genero: string; secundarios?: string[]; tags: string[] };
  /** país e autoria de quem escreveu, quando a pessoa corrige o que veio do Wikidata */
  autoriaPais?: { nome: string; codigo?: string };
  autoriaGenero?: "feminina" | "masculina" | "nao-binaria" | "outra";
  /** quando entrou na estante (ISO) */
  adicionadoEm?: string;
  paginas?: number;
  /** ano da primeira publicação da obra (vem do catálogo) */
  ano?: number;
  paginaAtual?: number;
  unidadeProgresso?: "pagina" | "capitulo" | "tempo" | "percentual";
  capituloAtual?: number;
  totalCapitulos?: number;
  /** Registros de audiolivro em minutos absolutos, não em páginas. */
  minutosOuvidos?: number;
  duracaoAudio?: number;
  percentualAtual?: number; // compatibilidade com registros anteriores
  /** Dias locais com avanço de páginas registrado no app (AAAA-MM-DD). */
  diasLeitura?: string[];
  iniciadoEm?: string;
  lidoEm?: string;
  /** a pessoa sabe só o ano em que leu (lidoEm fica em 1º de janeiro, sem valer como dia nem mês) */
  lidoSoAno?: boolean;
  /** a pessoa sabe o mês e o ano, não o dia (lidoEm fica no dia 1, sem valer como dia) */
  lidoSoMes?: boolean;
  /** 0,5 a 5 */
  nota?: number;
  /** sessões do modo foco: quando começou, quantos minutos e quantas páginas. Com 0 minutos, é só a hora de um registro de leitura */
  sessoes?: { em: string; minutos: number; paginas?: number }[];
  reacao?: Reacao;
  /** quando pausou/abandonou (ISO) */
  paradoEm?: string;
  /** Mudanças de status registradas a partir desta versão; não inventa datas antigas. */
  historicoStatus?: { de?: StatusLivro; para: StatusLivro; em: string }[];
  /** só a dona vê qual é: conta nos números, fica fora do perfil, do feed e da retrospectiva */
  oculto?: boolean;
  /** a pessoa tem este livro (físico ou e-book) */
  possuido?: boolean;
  /** emprestado a alguém: nome e dia do empréstimo (AAAA-MM-DD) */
  emprestado?: { para: string; em: string };
  /** favorito do livro (campo legado amei, preservado para compatibilidade) */
  amei?: boolean;
  notas?: NotasDetalhe;
  resenha?: string;
  anotacao?: string;
  /** personagem favorita (das fichas) */
  personagem?: string;
  /** marginalia: como foi a experiência (atmosfera, ritmo, impressão), só o que a pessoa escolheu */
  sensacoes?: string[];
  /** recomendaria esta obra? */
  recomendaria?: "sim" | "ressalvas" | "nao";
  /** consideraria uma releitura? (não cria leitura nova) */
  releria?: "sim" | "talvez" | "nao";
  /** a resenha tem spoilers (esconde até a pessoa tocar) */
  resenhaSpoiler?: boolean;
  /** critérios que não se aplicam a esta obra (ex.: poesia sem personagens) */
  naoAplica?: (keyof NotasDetalhe)[];
  /** quando a ficha foi salva pela primeira vez e a última edição (ISO) */
  fichaEm?: string;
  fichaEditadaEm?: string;
  fichaUnificadaEm?: string;
  fichaClubes?: Record<string, boolean>;
  fichaClubesDetalhes?: Record<string, boolean>;
  /** a minha ficha aparece no clube? (por leitura do clube) */
  fichaNoClube?: Record<string, boolean>;
  /** salva na estante, mas o clube ainda não recebeu */
  fichaClubesPendente?: boolean;
  /** a resenha foi apagada de propósito: a cópia do clube não preenche de volta */
  resenhaApagadaEm?: string;
  /** trecho favorito */
  citacao?: string;
  /** quando este livro foi mudado pela última vez (para juntar celular e computador) */
  atualizadoEm?: string;
  /** trechos marcados (ex.: destaques importados do Kindle) */
  trechos?: {
    texto: string;
    em?: string;
    origem?: "kindle" | "app";
    /** página do trecho, quando a pessoa anotou */
    pagina?: number;
    capitulo?: string;
    /** nota pessoal sobre o trecho */
    nota?: string;
    spoiler?: boolean;
    /** está na ficha ("entre as páginas"); tirar da ficha não apaga o trecho */
    naFicha?: boolean;
  }[];
  /** leituras anteriores (quando a pessoa começa uma releitura) */
  releituras?: { iniciadoEm?: string; lidoEm?: string; lidoSoAno?: boolean; lidoSoMes?: boolean; nota?: number; formato?: FormatoLivro; progresso?: Pick<LivroSalvo, "paginaAtual" | "capituloAtual" | "minutosOuvidos" | "percentualAtual" | "unidadeProgresso"> }[];
  /** ids das estantes criadas pela pessoa onde o livro está */
  estantes?: string[];
  /** só na lista: aparece numa estante própria sem estar na estante pessoal (nunca é salvo em livros) */
  soNaLista?: boolean;
};

/** um livro como ficou guardado numa edição do journal (só o que a revista usa) */
export type LivroDaEdicao = {
  id: string;
  titulo: string;
  autor: string;
  capa?: string;
  genero?: string;
  paginas?: number;
  nota?: number;
  iniciadoEm?: string;
  lidoEm?: string;
  lidoSoMes?: boolean;
  formato?: FormatoLivro;
  /** terminou no mês (senão, estava em andamento) */
  concluido: boolean;
  /** quantas páginas já tinha lido (para os meses sem livro terminado) */
  paginaAtual?: number;
  /** sessões do modo foco no mês (páginas por dia, quando há) */
  sessoes?: { em: string; minutos: number; paginas?: number }[];
};

/** uma edição fechada: o retrato do mês e os textos, como foram colecionados */
export type EdicaoSalva = {
  chave: string;
  finalizadaEm: string;
  /** muda quando os registros do mês mudam (para oferecer "atualizar edição") */
  assinatura: string;
  livros: LivroDaEdicao[];
  textos?: TextosEdicao;
};

export type TextosEdicao = {
  /** o título do mood (capítulo 09) */
  titulo: string;
  introducao: string;
  ritmo?: string;
  tendencias?: string;
  encerramento: string;
  fonte: "ia" | "regras";
};

export type EstantePropria = {
  id: string;
  nome: string;
  cor: string;
  publica: boolean;
  criadaEm: string;
  /** o que a lista reúne, escrito pela pessoa (ajuda a sugerir livros) */
  descricao?: string;
  /** livros que estão só na lista (sem entrar na estante pessoal nem ganhar status) */
  livros?: ItemDeLista[];
  /** a ordem escolhida pela pessoa (títulos normalizados); sem ela, vale a data */
  ordem?: string[];
};

export type ItemDeLista = { id: string; titulo: string; autor: string; capa?: string; paginas?: number; adicionadoEm: string };

export type Perfil = {
  selosLiterarios?: Record<string, import("@/lib/conquistas").SeloGuardado>;
  email: string | null;
  nome: string;
  usuario: string;
  foto: string | null; // data URL reduzida
  capa: PadraoCapa;
  capaImagem: string | null; // data URL da galeria
  /** que altura da foto da capa aparece quando a capa é mais baixa (0 topo, 50 meio, 100 base) */
  capaPosY: number;
  frase: string;
  meta: number | null; // null = sem meta (a do ano em curso)
  /** o ano a que a meta acima se refere; na virada ela é guardada em metasPorAno */
  metaAno?: number;
  /** metas de cada ano: as passadas ficam registradas e a do ano seguinte pode ser escolhida antes */
  metasPorAno?: Record<string, number | null>;
  tema: string;
  estante: EscolhaEstante;
  gostos: string[];
  livros: LivroSalvo[];
  /** ids de até 4 favoritos escolhidos para a carteirinha; não é a lista de todos os favoritos */
  favoritos: string[];
  /** estantes criadas pela pessoa (além de lidos, lendo e quero ler) */
  estantesProprias: EstantePropria[];
  /** resultado do teste, salvo só com consentimento */
  bookside: {
    principal: string;
    secundario: string;
    respostas: (number | null)[];
    livros: string[];
    salvoEm: string;
  } | null;
  /** a carta de nas entrelinhas exibida no perfil (só a carta: respostas e pontos ficam privados) */
  cartaLiteraria: { carta: string; em: string; /** nome da carta no masculino ou no feminino */ forma?: "m" | "f" } | null;
  /** como a pessoa quer o nome dos resultados do teste (ela escolhe; nunca é deduzido do nome) */
  tratamento: "m" | "f" | null;
  /** citações guardadas a partir do "entre palavras" do início (não ligadas a uma leitura) */
  palavrasGuardadas: { id: string; texto: string; autor: string; obra: string; em: string; origem: "inicio" | "descobrir" }[];
  /** caderno de leitura: nome, capa, papéis, favoritos do mês e prioridades (sincroniza entre aparelhos) */
  caderno: import("@/lib/caderno").PreferenciasCaderno;
  /** compartilha as métricas pessoais de leitura com a liga dos leitores dos clubes */
  ligaPessoal: boolean;
  /** perfil só da própria pessoa: não aparece em buscas nem para quem visita (o nome segue aparecendo onde ela participa) */
  soEu: boolean;
  onboardingConcluido: boolean;
  /** o que a pessoa quer do app, escolhido no cadastro */
  objetivo: "organizar" | "juntos" | "descobrir" | "ler-mais" | null;
  /** formatos em que lê (físico, e-book, áudio) */
  formatos: string[];
  /** já viu o passo a passo mostrando onde fica cada coisa no app */
  tourVisto: boolean;
  primeirosPassosDispensados?: boolean;
  /** cards da vitrine de novidades dispensados nesta conta, em todos os aparelhos */
  descubraFechados?: string[];
  /** última vez que abriu as novidades (para marcar o que é novo) */
  novidadesVistasEm: string | null;
  /** as edições fechadas do The Bookside Journal ("2026-11" → edição) */
  edicoes?: Record<string, EdicaoSalva>;
  /** id do livro cuja resenha a pessoa fixou no topo da aba resenhas */
  resenhaFixada?: string | null;
  /** id da publicação fixada no topo da aba publicações */
  publicacaoFixada?: string | null;
  /** a citação favorita do perfil (escolhida entre os trechos salvos) */
  citacaoPerfil?: { texto: string; livro?: string; autor?: string; livroId?: string } | null;
  /** qual ficha abrir ao avaliar um livro: rápida (nota, sensações, resenha) ou completa (Marginalia) */
  fichaPadrao?: "rapida" | "completa";
  /** aparência do app: claro, escuro ou igual ao celular/computador */
  aparencia: "claro" | "escuro" | "sistema";
  /** acabamento das estantes (auto: o do tema) */
  estiloEstante: "auto" | "clara" | "escura" | "tema" | "minimalista";
  /** intensidade dos elementos decorativos do tema (null: a recomendada pelo tema) */
  decoracao: "minimal" | "editorial" | "expressive" | null;
  /** as cores do tema do perfil (só o cartão, por enquanto) */
  temaNoApp: boolean;
  /** o tema do perfil fica só no perfil (padrão: vale no app todo) — antigo; o tema do app agora é temaApp */
  temaSoNoPerfil: boolean;
  /** o tema da interface (configurações → aparência); sem ele, vale o comportamento antigo */
  temaApp?: string | null;
  /** o perfil público acompanha o tema do app (padrão) */
  perfilSegueApp?: boolean | null;
  /** as leituras (comecei, terminei, notas, progresso) aparecem no feed dos amigos */
  publicarNoFeed: boolean;
  /** livros tirados da estante (para não voltarem quando outro aparelho sincronizar) */
  removidos: { id: string; em: string }[];
  /** livros em que a pessoa tocou "passar" no descobrir (títulos normalizados): não voltam, em nenhum aparelho */
  passados: string[];
};

/** A seleção antiga do perfil também conta como favorito, sem perder os dados históricos. */
export function livroFavoritado(livro: Pick<LivroSalvo, "id" | "amei">, destaques: readonly string[] = []) {
  return !!livro.amei || destaques.includes(livro.id);
}

type OpcoesEdicao = { coletivo?: boolean; silenciarProgresso?: boolean; restaurandoConclusao?: boolean };

type Acoes = {
  atualizar: (dados: Partial<Perfil>) => void;
  alternarGosto: (gosto: string) => void;
  alternarLivro: (livro: LivroSalvo) => void;
  guardarLivro: (livro: LivroSalvo) => void;
  /** junta dados num livro da estante (cria se não existir) */
  editarLivro: (
    base: Pick<LivroSalvo, "id" | "titulo" | "autor" | "capa" | "genero" | "isbn" | "asin" | "idioma" | "editora">,
    dados: Partial<LivroSalvo>,
    opcoes?: OpcoesEdicao,
  ) => void;
  cancelarReleitura: (id: string) => void;
  removerLivro: (id: string) => void;
  unirLivros: (primario: string, duplicado: string) => void;
  /** tira todos os livros da estante (e dos favoritos); o resto do perfil fica */
  esvaziarEstante: () => void;
  criarEstante: (e: Omit<EstantePropria, "id" | "criadaEm">) => string;
  sair: () => void;
};

/** guarda a pergunta "você chegou a terminar?" quando a mudança pede */
function perguntarSeTerminou(antigo: LivroSalvo | undefined, dados: Partial<LivroSalvo>) {
  const duvida = terminoEmDuvida(antigo, dados);
  if (duvida) queueMicrotask(() => useDuvidaDeTermino.setState({ duvida }));
}

/**
 * O livro acabou de virar "lido" (ou ganhou uma nova conclusão de releitura)
 * por uma ação da pessoa: depois de salvo, a celebração global aparece.
 * A sincronização da nuvem grava com set() direto e não passa por aqui.
 */
const filasDeProgresso = new Map<string, Promise<unknown>>();
let atualizarDesafios: ReturnType<typeof setTimeout> | undefined;
function avisarTermino(antigo: LivroSalvo | undefined, novo: LivroSalvo, get: () => Perfil & Acoes, opcoes: OpcoesEdicao = {}) {
  if (mudancaDeProgresso(antigo, novo) || antigo?.status !== novo.status || antigo?.sessoes !== novo.sessoes) {
    const conta = get().email;
    if (atualizarDesafios) clearTimeout(atualizarDesafios);
    atualizarDesafios = setTimeout(() => {
      void import("@/lib/desafios").then((d) => { if (get().email === conta) return d.sincronizarDesafiosDaEstante(get().livros); }).catch(() => {});
    }, 400);
  }
  if (opcoes.restaurandoConclusao) return; // não é nova conclusão nem alteração do progresso coletivo
  if (mudancaDeProgresso(antigo, novo)) {
    const conta = get().email;
    queueMicrotask(() => {
      const anterior = filasDeProgresso.get(novo.id) ?? Promise.resolve();
      const tarefa = anterior.catch(() => {}).then(async () => {
        const valido = () => {
          const atual = get().livros.find((l) => l.id === novo.id);
          return get().email === conta && !!atual && atual.status === novo.status && !mudancaDeProgresso(novo, atual);
        };
        if (!valido()) return;
        const [clubes, coread] = await Promise.all([import("@/lib/clubes"), import("@/lib/lerjunto")]);
        if (!valido()) return;
        const r = registroDoLivro(novo), terminou = novo.status === "lido", pct = percentualDoLivro(novo);
        await Promise.all([
          clubes.sincronizarProgressoNosClubes(novo, r.valor, terminou, r.unidade, pct),
          terminou || r.unidade === "pagina" || pct != null ? coread.sincronizarProgressoNosCoreads(novo, r.valor, terminou, r.unidade === "pagina" ? undefined : pct ?? undefined) : Promise.resolve(),
        ]);
      }).catch(() => {});
      filasDeProgresso.set(novo.id, tarefa);
      void tarefa.finally(() => { if (filasDeProgresso.get(novo.id) === tarefa) filasDeProgresso.delete(novo.id); });
    });
  }
  if (novo.status !== "lido") {
    // no cadastro, a última tela já conta que o livro entrou na estante
    if (!opcoes.silenciarProgresso && get().onboardingConcluido) queueMicrotask(() => celebrarAndamento(antigo, novo));
    return;
  }
  const releitura = (novo.releituras?.length ?? 0) > (antigo?.releituras?.length ?? 0);
  if (antigo?.status === "lido" && !releitura) {
    if (opcoes.coletivo) queueMicrotask(() => celebrar({ tipo: "livro", momento: "coletivo", titulo: novo.titulo, autor: novo.autor, capa: novo.capa, livroId: novo.id, texto: "você terminou a leitura compartilhada. as outras pessoas continuam no ritmo delas." }));
    return;
  }
  queueMicrotask(() => {
    const estado = get();
    celebrarTermino({ id: novo.id, titulo: novo.titulo, autor: novo.autor, capa: novo.capa, lidoEm: novo.lidoEm, lidoSoAno: novo.lidoSoAno }, { livros: estado.livros, meta: estado.meta }, { releitura: releitura || !!novo.releituras?.length, coletivo: opcoes.coletivo });
  });
}

export const perfilInicial: Perfil = {
  selosLiterarios: {},
  email: null,
  nome: "",
  usuario: "",
  foto: null,
  capa: "linhas",
  capaImagem: null,
  capaPosY: 50,
  frase: "",
  meta: null,
  tema: "biblioteca-classica",
  estante: "lendo",
  gostos: [],
  livros: [],
  favoritos: [],
  estantesProprias: [],
  bookside: null,
  cartaLiteraria: null,
  tratamento: null,
  ligaPessoal: true,
  soEu: false,
  caderno: {},
  palavrasGuardadas: [],
  onboardingConcluido: false,
  objetivo: null,
  formatos: [],
  tourVisto: false,
  primeirosPassosDispensados: false,
  descubraFechados: [],
  novidadesVistasEm: null,
  edicoes: {},
  resenhaFixada: null,
  publicacaoFixada: null,
  citacaoPerfil: null,
  passados: [],
  removidos: [],
  aparencia: "claro",
  estiloEstante: "auto",
  decoracao: null,
  temaNoApp: false,
  temaSoNoPerfil: false,
  temaApp: null,
  perfilSegueApp: null,
  publicarNoFeed: true,
};

/** a última vez que a própria pessoa mudou a estante (a sincronização da nuvem não conta): as conquistas só comemoram depois de uma ação dela */
export let ultimaAcaoNaEstante = 0;
const acao = () => { ultimaAcaoNaEstante = Date.now(); };

export const usePerfil = create<Perfil & Acoes>()(
  persist(
    (set, get) => ({
      ...perfilInicial,
      atualizar: (dados) => {
        if ("meta" in dados) acao();
        if (!dados.favoritos) return set(dados);
        set((s) => {
          // Ao trocar destaques antigos, os livros continuam favoritos.
          const ids = new Set([...(s.favoritos ?? []), ...dados.favoritos!]);
          const livros = dados.livros ?? s.livros;
          const agora = new Date().toISOString();
          const precisaMigrar = livros.some(l => ids.has(l.id) && !l.amei);
          return { ...dados, ...(precisaMigrar ? { livros: livros.map(l => ids.has(l.id) && !l.amei ? { ...l, amei: true, atualizadoEm: agora } : l) } : {}) };
        });
      },
      alternarGosto: (gosto) =>
        set((s) => ({
          gostos: s.gostos.includes(gosto)
            ? s.gostos.filter((g) => g !== gosto)
            : [...s.gostos, gosto],
        })),
      alternarLivro: (livro) =>
        set((s) => (acao(), {
          livros: s.livros.some((l) => l.id === livro.id)
            ? s.livros.filter((l) => l.id !== livro.id)
            : [
                ...s.livros,
                {
                  adicionadoEm: new Date().toISOString(),
                  ...livro,
                  atualizadoEm: new Date().toISOString(),
                },
              ],
          favoritos: s.livros.some(l => l.id === livro.id) ? s.favoritos.filter(f => f !== livro.id) : s.favoritos,
          removidos: s.livros.some((l) => l.id === livro.id)
            ? tirarDaLista(s.removidos, livro.id)
            : (s.removidos ?? []).filter((r) => r.id !== livro.id),
        })),
      guardarLivro: (livro) =>
        set((s) => {
          acao();
          const antigo = livroNaEstante(s.livros, livro);
          if (antigo && antigo.id !== livro.id) return s;
          const agora = new Date().toISOString();
          const historicoStatus = livro.status && livro.status !== antigo?.status
            ? [...(antigo?.historicoStatus ?? []), { de: antigo?.status, para: livro.status, em: agora }]
            : antigo?.historicoStatus ?? livro.historicoStatus;
          const ajuste = ajusteDeStatus(antigo, livro, agora);
          perguntarSeTerminou(antigo, livro);
          avisarTermino(antigo, { ...antigo, ...livro, ...ajuste } as LivroSalvo, get);
          return {
            livros: [
              ...s.livros.filter((l) => l.id !== livro.id),
              {
                ...antigo,
                adicionadoEm: antigo?.adicionadoEm ?? new Date().toISOString(),
                ...livro,
                ...ajuste,
                historicoStatus,
                atualizadoEm: new Date().toISOString(),
              },
            ],
            removidos: (s.removidos ?? []).filter((r) => r.id !== livro.id),
          };
        }),
      editarLivro: (base, dados, opcoes) =>
        set((s) => {
          acao();
          const antigo = livroNaEstante(s.livros, { ...base, ...dados });
          const id = antigo?.id ?? base.id;
          const novo: LivroSalvo = {
            adicionadoEm: new Date().toISOString(),
            ...base,
            ...antigo,
            ...dados,
            id,
            ...(antigo && id !== base.id ? { idsAlternativos: [...new Set([...(antigo.idsAlternativos ?? []), ...(dados.idsAlternativos ?? []), base.id])].filter(a => a !== id) } : {}),
            atualizadoEm: new Date().toISOString(),
          };
          if (dados.status === "tenho") novo.possuido = true;
          const ajuste = ajusteDeStatus(antigo, dados, novo.atualizadoEm!);
          perguntarSeTerminou(antigo, dados);
          Object.assign(novo, ajuste);
          // numa releitura, o avanço é contado do zero, não da leitura anterior
          const base0 = "paginaAtual" in ajuste ? undefined : antigo;
          if (novo.status && novo.status !== antigo?.status) {
            novo.historicoStatus = [...(antigo?.historicoStatus ?? []), { de: antigo?.status, para: novo.status, em: novo.atualizadoEm! }];
            if (novo.status === "pausado" || novo.status === "abandonado") novo.paradoEm = novo.atualizadoEm;
          }
          if (!opcoes?.restaurandoConclusao && ((typeof dados.paginaAtual === "number" && Number.isFinite(dados.paginaAtual) && dados.paginaAtual > (base0?.paginaAtual ?? 0)) || (typeof dados.capituloAtual==="number" && dados.capituloAtual>(base0?.capituloAtual??0)) || (typeof dados.minutosOuvidos==="number" && dados.minutosOuvidos>(base0?.minutosOuvidos??0)) || (typeof dados.percentualAtual==="number" && dados.percentualAtual>(base0?.percentualAtual??0))) && (novo.status === "lendo" || (novo.status === "lido" && (fimDaLeitura(novo) ?? "") >= diaLocal()))) {
            const d = new Date();
            const dia = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
            novo.diasLeitura = [...new Set([...(antigo?.diasLeitura ?? []), ...(novo.diasLeitura ?? []), dia])].sort();
            // a hora do registro também fica (sem minutos, para não contar como foco); no foco, a sessão já traz a dela
            const ultima = antigo?.sessoes?.at(-1)?.em;
            if (!dados.sessoes && !(ultima && d.getTime() - Date.parse(ultima) < 30 * 60_000)) novo.sessoes = [...(antigo?.sessoes ?? []), { em: d.toISOString(), minutos: 0 }];
          }
          if(dados.paginaAtual!==undefined && dados.unidadeProgresso===undefined && novo.status==="lendo" && dados.paginaAtual!==(antigo?.paginaAtual??0)) novo.unidadeProgresso="pagina";
          avisarTermino(antigo, novo, get, opcoes);
          return {
            livros: antigo
              ? s.livros.map((l) => (l.id === id ? novo : l))
              : [...s.livros, novo],
            removidos: (s.removidos ?? []).filter((r) => r.id !== id),
            ...(dados.amei === false ? { favoritos: s.favoritos.filter(f => f !== id) } : {}),
          };
        }),
      cancelarReleitura: (id) => {
        const livro = get().livros.find(l => l.id === id);
        const dados = livro && dadosDeCancelarReleitura(livro);
        if (livro && dados) get().editarLivro(livro, dados, { restaurandoConclusao: true });
      },
      unirLivros: (primario, duplicado) => set((s) => {
        const a = s.livros.find((livro) => livro.id === primario);
        const b = s.livros.find((livro) => livro.id === duplicado);
        const unido = a && b && unirFichas(a, b);
        if (!unido) return s;
        const substituir = (id: string) => id === duplicado ? primario : id;
        const lista = (ids: string[]) => [...new Set(ids.map(substituir))];
        return {
          livros: s.livros.filter((livro) => livro.id !== duplicado).map((livro) => livro.id === primario ? unido : livro),
          removidos: tirarDaLista(s.removidos, duplicado),
          favoritos: lista(s.favoritos),
          estantesProprias: s.estantesProprias.map((estante) => ({
            ...estante,
            livros: estante.livros && [...new Map(estante.livros.map((livro) => [substituir(livro.id), { ...livro, id: substituir(livro.id) }])).values()],
          })),
          resenhaFixada: s.resenhaFixada ? substituir(s.resenhaFixada) : s.resenhaFixada,
          citacaoPerfil: s.citacaoPerfil?.livroId ? { ...s.citacaoPerfil, livroId: substituir(s.citacaoPerfil.livroId) } : s.citacaoPerfil,
          caderno: {
            ...s.caderno,
            prioridades: s.caderno?.prioridades && lista(s.caderno.prioridades),
            favoritos: s.caderno?.favoritos && Object.fromEntries(Object.entries(s.caderno.favoritos).map(([mes, id]) => [mes, substituir(id)])),
            anotacoes: s.caderno?.anotacoes && (({ [duplicado]: dela, ...resto }) => (dela ? { ...resto, [primario]: [...(resto[primario] ?? []), ...dela] } : resto))(s.caderno.anotacoes),
            fotos: s.caderno?.fotos && (({ [duplicado]: dela, ...resto }) => (dela ? { [primario]: dela, ...resto } : resto))(s.caderno.fotos),
            colados: s.caderno?.colados && Object.fromEntries(Object.entries(s.caderno.colados).map(([k, v]) => [k.replace(`:livro:${duplicado}`, `:livro:${primario}`), v])),
          },
        };
      }),
      removerLivro: (id) =>
        set((s) => (acao(), {
          livros: s.livros.filter((l) => l.id !== id),
          favoritos: s.favoritos.filter((f) => f !== id),
          removidos: (s.livros.find(l => l.id === id)?.idsAlternativos ?? []).reduce((lista, alias) => tirarDaLista(lista, alias), tirarDaLista(s.removidos, id)),
        })),
      criarEstante: (e) => {
        const id = `${sugerirUsuario(e.nome).replace(/\./g, "-") || "estante"}-${Date.now().toString(36)}`;
        set((s) => ({
          estantesProprias: [
            ...s.estantesProprias,
            { ...e, id, criadaEm: new Date().toISOString() },
          ],
        }));
        return id;
      },
      esvaziarEstante: () =>
        set((s) => ({
          livros: [],
          favoritos: [],
          removidos: s.livros.reduce((r, l) => tirarDaLista(r, l.id), s.removidos),
        })),
      sair: () => set({ ...perfilInicial }),
    }),
    {
      name: "bookside-perfil",
      storage: createJSONStorage(() => armazenamentoPerfil),
      skipHydration: true, // carregado por <PerfilHidratacao /> depois de montar
    },
  ),
);

/** gera um @usuario a partir do nome: "Ana Clara" → "ana.clara" */
/** marca um livro como tirado da estante (guarda os 800 mais recentes) */
function tirarDaLista(lista: { id: string; em: string }[] | undefined, id: string) {
  return [
    ...(lista ?? []).filter((r) => r.id !== id),
    { id, em: new Date().toISOString() },
  ].slice(-800);
}

export function sugerirUsuario(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 24);
}

/** o tema que vale na interface: o escolhido em configurações ou, para quem nunca escolheu, o do perfil */
export function temaDoApp(s: Pick<Perfil, "temaApp" | "temaSoNoPerfil" | "tema">): string | undefined {
  if (s.temaApp) return s.temaApp;
  return s.temaSoNoPerfil ? undefined : s.tema;
}

/** o perfil acompanha o app? (padrão: sim, menos para quem tinha separado os dois) */
export function perfilSegue(s: Pick<Perfil, "perfilSegueApp" | "temaSoNoPerfil">): boolean {
  return s.perfilSegueApp ?? !s.temaSoNoPerfil;
}
