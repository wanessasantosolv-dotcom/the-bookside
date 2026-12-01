"use client";

import Link from "next/link";
import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/ClubeContexto";
import { Avatar } from "@/components/social/Pessoas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { livroPessoalDoClube, encontrosDe, fichasComAntigas, fichasDe, livrosDoClube, marcarMarca, marcarProgresso, media, organiza, progressoDe, type LivroDoClube, type Membro, type Progresso, type StatusLeitura } from "@/lib/clubes";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { usePerfil } from "@/lib/perfil-store";
import styles from "./VisaoExperimental.module.css";

export const visuais = { atual: "Visual atual", cartoes: "Cartões de leitores", marcadores: "Marcadores de página", registro: "Registro do clube" };
export type Visual = keyof typeof visuais;
type Variante = Exclude<Visual, "atual">;
const rotulos = { terminei: "Concluiu", lendo: "Lendo", nao_comecei: "Não iniciou" };
const simbolos = { terminei: "✓", lendo: "❧", nao_comecei: "○" };
const data = (iso: string) => new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });

function Participantes({ membros, progresso, publicados, livro, visual }: {
  membros: Membro[]; progresso: Progresso[]; publicados: Set<string>; livro?: string; visual: Variante
}) {
  const [expandir, setExpandir] = useState(false);
  const porPessoa = new Map(progresso.map((p) => [p.usuario_id, p]));
  return <section aria-label="Participantes" className={styles.participantes}>
    <h2>Participantes <small>{membros.length}</small></h2>
    <ul className={styles[visual]}>
      {(expandir ? membros : membros.slice(0, 12)).map((m) => {
        const p = porPessoa.get(m.usuario_id);
        const publicada = publicados.has(m.usuario_id);
        const estado = p?.status ?? (publicada ? "terminei" : "nao_comecei");
        return <li key={m.usuario_id}>
          <Avatar pessoa={m.pessoa} tamanho={40} className="shrink-0" />
          <div className={styles.inscricao}>
            <strong>{nomeDe(m.pessoa)}</strong>
            {livro && <span className={estado === "terminei" ? styles.selo : undefined}>{simbolos[estado]} {rotulos[estado]}{estado === "lendo" && p?.unidade === "pagina" && p.numero != null ? " · p. " + p.numero : ""}</span>}
            {livro && publicada && <Link href={livro}>Ficha publicada</Link>}
          </div>
        </li>;
      })}
    </ul>
    {membros.length > 12 && <button className={styles.link} onClick={() => setExpandir(!expandir)}>{expandir ? "Mostrar menos" : "Ver todos os " + membros.length + " participantes"}</button>}
  </section>;
}

function Rodada({ obra, visual }: { obra: LivroDoClube; visual: Variante }) {
  const { clube, membros } = useClube();
  const eu = useMeuId();
  const pessoal = usePerfil((s) => livroPessoalDoClube(s.livros, obra.livro));
  const consulta = useConsulta(async () => {
    const [progresso, fichas] = await Promise.all([progressoDe(obra.id), fichasDe(obra.id)]);
    return { progresso, fichas };
  }, [obra.id, eu]);
  const [editando, setEditando] = useState(false);
  const [pagina, setPagina] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const [concluindo, setConcluindo] = useState(false);
  if (!consulta.dados) return <Carregando texto="Abrindo a leitura" linhas={2} />;
  const { progresso, fichas } = consulta.dados;
  const compartilhadas = fichasComAntigas(obra, fichas, membros);
  const publicados = new Set(compartilhadas.map((f) => f.autor));
  const meu = progresso.find((p) => p.usuario_id === eu);
  const publicada = !!eu && publicados.has(eu);
  const estado = meu?.status ?? (publicada || pessoal?.status === "lido" ? "terminei" : pessoal?.status === "lendo" ? "lendo" : "nao_comecei");
  const atual = meu?.unidade === "pagina" ? meu.numero : pessoal?.paginaAtual;
  const total = pessoal?.paginas ?? obra.livro.paginas;
  const nota = media(compartilhadas.map((f) => f.nota));
  const base = "/clubes/" + clube.id;
  const livro = base + "/livro/" + obra.id;
  const dias = obra.prazo ? Math.ceil((Date.parse(obra.prazo.slice(0, 10) + "T00:00:00") - new Date().setHours(0, 0, 0, 0)) / 86400000) : null;

  async function salvar(status: StatusLeitura, numero?: number, termino?: Termino) {
    if (!eu || ocupado) return;
    if (status === "terminei" && !termino && obra.estado === "lendo" && pessoal?.status !== "lido") return setConcluindo(true);
    setOcupado(true);
    setErro("");
    try {
      if (numero !== undefined) await marcarMarca(obra.id, "pagina", numero);
      else await marcarProgresso(obra.id, status);
      const perfil = usePerfil.getState();
      const salvo = livroPessoalDoClube(perfil.livros, obra.livro);
      if (obra.estado === "lendo" && salvo?.status !== "lido" && status !== "nao_comecei") {
        const agora = new Date().toISOString();
        perfil.editarLivro({ ...obra.livro, id: salvo?.id ?? obra.livro.id }, status === "terminei"
          ? { status: "lido", ...(termino ? dadosDoTermino(termino) : {}), ...(total ? { paginaAtual: total } : {}) }
          : { status: "lendo", iniciadoEm: salvo?.iniciadoEm ?? agora, ...(numero !== undefined ? { paginaAtual: numero } : {}) });
      }
      const marca: Progresso = { clube_livro_id: obra.id, usuario_id: eu, status, unidade: numero !== undefined ? "pagina" : meu?.unidade ?? null, numero: numero ?? meu?.numero ?? null, atualizado_em: new Date().toISOString() };
      consulta.definir({ progresso: [...progresso.filter((p) => p.usuario_id !== eu), marca], fichas });
      setEditando(false);
    } catch { setErro("Não foi possível salvar o progresso. Tente novamente."); }
    finally { setOcupado(false); }
  }
  const minhasAcoes = (
    <section className={styles.pessoal} aria-label="Minha leitura">
      <div><h2>Minha leitura</h2>
        <p>{rotulos[estado]}{estado === "lendo" && atual != null && " · Página " + atual + (total ? " de " + total + " · " + Math.min(100, Math.round(atual / total * 100)) + "%" : "")}
        {publicada ? " · Ficha compartilhada" : pessoal?.nota ? " · Avaliação pessoal preenchida" : ""}</p>
      </div>
      <div className={styles.acoes}>
        {estado === "nao_comecei" && <button disabled={ocupado} onClick={() => salvar("lendo")}>Iniciar leitura</button>}
        {estado === "lendo" && <><button onClick={() => {setPagina(String(atual ?? "")); setEditando(!editando);}}>Atualizar progresso</button><button disabled={ocupado} onClick={() => salvar("terminei")}>Concluir leitura</button></>}
        {estado === "terminei" && <Link href={base + "/ficha/" + obra.id}>{publicada ? "Editar avaliação" : "Avaliar leitura"}</Link>}
        <details><summary>Corrigir leitura</summary>
          <div>{(Object.keys(rotulos) as StatusLeitura[]).filter((s) => s !== estado).map((s) => <button disabled={ocupado} key={s} onClick={() => salvar(s)}>{rotulos[s]}</button>)}
          {pessoal && <Link href={"/livro/" + pessoal.id}>Dados da leitura pessoal</Link>}</div>
        </details>
      </div>
      {editando && estado === "lendo" && <form onSubmit={(e) => {e.preventDefault(); void salvar("lendo", Number(pagina));}}>
        <label>Página atual <input required type="number" min="0" max={total} step="1" value={pagina} onChange={(e) => setPagina(e.target.value)} /></label>
        <button disabled={ocupado}>Salvar progresso</button>
      </form>}
      {erro && <p role="alert">{erro}</p>}
      {concluindo ? <PerguntaTermino titulo={obra.livro.titulo} autor={obra.livro.autor} capa={obra.livro.capa}
        anterior={pessoal} onCancelar={() => setConcluindo(false)}
        onConfirmar={(termino) => { setConcluindo(false); void salvar("terminei", undefined, termino); }} /> : null}
    </section>
  );
  return <>
    <div className={visual === "marcadores" ? styles.livroComMarcadores : styles.folha}>
      <header className={styles.livro}>
        <Link href={livro} aria-label={"Abrir " + obra.livro.titulo}><CapaAuto livro={obra.livro} className="w-full" /></Link>
        <div><span className={styles.legenda}>{obra.estado === "lendo" ? "Leitura atual" : "Última leitura"}</span>
          <h2><Link href={livro}>{obra.livro.titulo}</Link></h2>
          <p>{obra.livro.autor}</p>
          <small>{[obra.iniciado_em && data(obra.iniciado_em), (obra.encerrado_em || obra.prazo) && data((obra.encerrado_em || obra.prazo)!)].filter(Boolean).join(" – ")}{obra.estado === "lendo" && dias !== null && dias >= 0 && (dias === 0 ? " · termina hoje" : " · faltam " + dias + (dias === 1 ? " dia" : " dias"))}</small>
          {nota !== null && <small>★ {nota.toLocaleString("pt-BR", {maximumFractionDigits:1})} · média do clube</small>}
        </div>
      </header>
      {minhasAcoes}
      <Participantes membros={membros} progresso={progresso} publicados={publicados} visual={visual} livro={livro} />
    </div>

  </>;
}

export function VisaoExperimental({ visual }: { visual: Variante }) {
  const { clube, membros, papel } = useClube();
  const [id, setId] = useState("");
  const consulta = useConsulta(async () => {
    const [livros, encontros] = await Promise.all([livrosDoClube(clube.id), encontrosDe(clube.id)]);
    return { livros, encontros };
  }, [clube.id]);
  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Abrindo o clube" linhas={2} />;
  const { livros, encontros } = consulta.dados;
  const ativos = livros.filter((l) => l.estado === "lendo");
  const obra = ativos.find((l) => l.id === id) ?? ativos[0] ?? livros.filter((l) => l.estado === "lido").sort((a,b) => (b.encerrado_em ?? "").localeCompare(a.encerrado_em ?? ""))[0];
  const proximas = livros.filter((l) => l.estado === "sugerido");
  const encontro = encontros.filter((e) => Date.parse(e.quando) >= Date.now()).sort((a,b) => a.quando.localeCompare(b.quando))[0];
  const base = "/clubes/" + clube.id;
  return <div className={styles.edicao}>
    {ativos.length > 1 && <label>Leitura atual <select value={obra.id} onChange={(e) => setId(e.target.value)}>{ativos.map((l) => <option key={l.id} value={l.id}>{l.livro.titulo}</option>)}</select></label>}
    {!ativos.length && <section className={styles.vazio}><h2>Sem leitura em andamento</h2><Link href={base + (organiza(papel) ? "/escolher" : "/sugestoes")}>{organiza(papel) ? "Escolher próxima leitura" : "Ver sugestões"}</Link></section>}
    {obra ? <Rodada key={obra.id} obra={obra} visual={visual} /> : <Participantes membros={membros} progresso={[]} publicados={new Set()} visual={visual} />}
    <div className={styles.rodape}>
      {encontro && <section><h2>Próximo encontro</h2><Link href={base + "/agenda"}>{encontro.titulo}</Link><p>{data(encontro.quando)} · {new Date(encontro.quando).toLocaleTimeString("pt-BR", {hour:"2-digit",minute:"2-digit"})}</p></section>}
      <section><h2>Próximas leituras</h2>{proximas.length ? <ul>{proximas.slice(0,4).map((l) => <li key={l.id}>{l.livro.titulo} <small>· {l.livro.autor}</small></li>)}</ul> : <p>Nenhuma leitura na fila</p>}<Link href={base + "/sugestoes"}>Abrir sugestões</Link></section>
    </div>
  </div>;
}
