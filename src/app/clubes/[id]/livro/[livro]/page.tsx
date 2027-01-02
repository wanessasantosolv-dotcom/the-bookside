"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RecapDaLeitura } from "@/components/clube/RecapDaLeitura";
import { CapaDoClube } from "@/components/clube/CapaDoClube";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { FichaDoClube, caminhoFichaUnificada } from "@/components/clube/FichaDoClube";
import { CorpoDaFicha, NotaDaFicha } from "@/components/ficha/CorpoDaFicha";
import { ComSpoiler } from "@/components/marginalia/ComSpoiler";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { ListaDeMensagens } from "@/components/clube/Mensagem";
import { PainelContextual } from "@/components/PainelContextual";
import { Avatar } from "@/components/social/Pessoas";
import { ehAviso } from "@/lib/conversa";
import { apagarLivroDoClube, fichasComAntigas, fichasDe, mudarDatasDaLeitura, pessoaDaFicha, type Ficha, type LivroDoClube } from "@/lib/clubes";
import { atividadesDoClube, useConsulta } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { CLASSE_VOLTAR, SetaVoltar } from "@/components/Voltar";

const noCampo = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** quem organiza corrige quando o clube leu: vale no histórico, na retrospectiva e no cartão da leitura */
function QuandoLemos({ l, aoFechar }: { l: LivroDoClube; aoFechar: () => void }) {
  const { recarregar } = useClube();
  const [inicio, setInicio] = useState(noCampo(l.iniciado_em));
  const [fim, setFim] = useState(noCampo(l.encerrado_em) || noCampo(new Date().toISOString()));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const hoje = noCampo(new Date().toISOString());
  const vale = !!fim && fim <= hoje && (!inicio || inicio <= fim);
  async function salvar() {
    setOcupado(true);
    setErro(false);
    try { await mudarDatasDaLeitura(l.id, inicio || null, fim); recarregar(); aoFechar(); }
    catch { setErro(true); setOcupado(false); }
  }
  const campo = "mt-1 block min-h-12 w-full min-w-0 rounded-2xl bg-papel px-4 text-[16px] text-texto-post";
  return (
    <PainelContextual titulo="quando o clube leu" aoFechar={aoFechar}>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-[13px] font-semibold text-texto-post">começou em<input type="date" value={inicio} max={fim || hoje} onChange={(e) => setInicio(e.target.value)} className={campo} /></label>
        <label className="min-w-0 text-[13px] font-semibold text-texto-post">terminou em<input type="date" value={fim} min={inicio || undefined} max={hoje} onChange={(e) => setFim(e.target.value)} className={campo} /></label>
      </div>
      {fim && inicio && inicio > fim ? <p role="alert" className="mt-2 text-[13px] text-erro">o término precisa ser depois do começo.</p> : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">não deu para salvar. tente de novo.</p> : null}
      <button type="button" disabled={ocupado || !vale} onClick={() => void salvar()} className="mt-5 min-h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme disabled:opacity-60">{ocupado ? "salvando…" : "salvar"}</button>
    </PainelContextual>
  );
}

const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function CartaoFicha({ f, onEditar }: { f: Ficha; onEditar?: () => void }) {
  const { membros, eu } = useClube();
  const pessoa = pessoaDaFicha(f.autor, membros);
  const antiga = f.autor.startsWith("antiga:");
  const nome = f.autor === eu ? "Você" : nomeCurto(pessoa?.nome) || pessoa?.usuario || "Alguém";
  return (
    <li className="rounded-2xl border border-linha bg-creme-quente p-4">
      <div className="flex items-center gap-3">
        <Avatar pessoa={pessoa} tamanho={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-tinta">
            {nome}
            {antiga ? <span className="ml-2 text-[11px] font-normal text-cinza">da revista do clube</span> : null}
          </p>
          {f.nota ? (
            <p className="mt-1"><NotaDaFicha nota={Number(f.nota)} tamanho={15} /></p>
          ) : null}
        </div>
        {onEditar ? (
          <button type="button" onClick={onEditar} className="min-h-10 px-2 text-[13px] font-semibold text-bordo">
            Editar
          </button>
        ) : null}
      </div>
      <CorpoDaFicha texto={f.texto} spoiler={f.spoiler && f.autor !== eu} citacao={f.citacao} notas={f.notas} personagem={f.personagem}>
        {f.respostas?.length ? (
          <ComSpoiler spoiler={f.spoiler && f.autor !== eu}>
            <dl className="space-y-2">
              {f.respostas.map((r) => (
                <div key={r.pergunta}>
                  <dt className="text-[13px] font-semibold text-ameixa">{r.pergunta}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed whitespace-pre-line text-tinta">{r.resposta}</dd>
                </div>
              ))}
            </dl>
          </ComSpoiler>
        ) : null}
      </CorpoDaFicha>
    </li>
  );
}

function TirarDoClube({ id, titulo }: { id: string; titulo: string }) {
  const { clube, recarregar } = useClube();
  const router = useRouter();
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!certeza)
    return (
      <button type="button" onClick={() => setCerteza(true)} className="min-h-11 text-[13px] font-semibold text-erro">
        Tirar este livro do clube
      </button>
    );
  return (
    <div className="rounded-2xl bg-creme-quente p-4 text-[13px] text-tinta">
      <p>{titulo} sai da lista do clube, junto com as notas e fichas dele. Não dá para desfazer.</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              await apagarLivroDoClube(id);
              recarregar();
              router.replace(`/clubes/${clube.id}`);
            } catch {
              setOcupado(false);
            }
          }}
          className="min-h-10 rounded-pill bg-erro px-4 font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Tirando…" : "Tirar do clube"}
        </button>
        <button type="button" onClick={() => setCerteza(false)} className="min-h-10 px-3 font-semibold text-cinza">
          Voltar
        </button>
      </div>
    </div>
  );
}

/** a conversa que o clube teve enquanto lia */
function ConversaDoLivro({ livro, leitura }: { livro: string; leitura: string }) {
  const { clube, eu } = useClube();
  const dados = useDadosDoClube();
  const lista = useConsulta(() => atividadesDoClube(clube.id, livro), [clube.id, livro]);
  const mensagens = (lista.dados ?? []).filter((a) => !ehAviso(a));
  if (!mensagens.length) return null;
  return (
    <>
      <h3 className="mt-8 font-revista text-[20px] text-ameixa">o que a gente falou</h3>
      <ListaDeMensagens mensagens={mensagens} meu={dados?.progresso.find((p) => p.usuario_id === eu && p.clube_livro_id === leitura)} className="mt-1" />
    </>
  );
}

export default function LivroDoClubePage() {
  const { livro: id } = useParams<{ livro: string }>();
  const { clube, livros, membros, eu, souMembro, organizo } = useClube();
  const router = useRouter();
  const l = livros.find((x) => x.id === id);
  const [recap, setRecap] = useState(false);
  const [mudandoData, setMudandoData] = useState(false);
  const dadosDoClube = useDadosDoClube();
  // quem acabou de encerrar a leitura chega com ?recap=1
  useEffect(() => { if (new URLSearchParams(window.location.search).has("recap")) setRecap(true); }, []);
  const fichas = useConsulta(() => (l ? fichasDe(l.id) : Promise.resolve([] as Ficha[])), [l?.id]);
  if (!l)
    return (
      <div className="px-6 pt-8 text-center lg:px-0">
        <p className="text-[15px] text-cinza">Esse livro não está mais no clube.</p>
        <Link href={`/clubes/${clube.id}`} className="mt-3 inline-block text-[15px] font-semibold text-bordo">
          Voltar para o clube
        </Link>
      </div>
    );
  const todas = fichasComAntigas(l, fichas.dados ?? [], membros);
  const minhaPrimeiro = todas.slice().sort((a, b) => Number(b.autor === eu) - Number(a.autor === eu));
  const notas = todas.map((f) => f.nota).filter((n): n is number => !!n);
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const tenhoFicha = todas.some((f) => f.autor === eu);
  const escrever = souMembro && l.estado !== "sugerido" && !!fichas.dados && !tenhoFicha;
  const terminaram = new Set([
    ...todas.map((f) => f.autor),
    ...(dadosDoClube?.progresso ?? []).filter((p) => p.clube_livro_id === l.id && p.status === "terminei").map((p) => p.usuario_id),
  ]);
  const pessoas = [...terminaram].flatMap((autor) => {
    const p = pessoaDaFicha(autor, membros);
    return p ? [{ nome: nomeCurto(p.nome) || p.usuario || "alguém", foto: p.foto }] : [];
  });
  // as frases de quem deu as notas mais altas vêm primeiro; spoiler fica de fora
  const frases = todas
    .filter((f) => f.citacao?.trim() && !f.spoiler && f.citacao.length <= 220)
    .sort((a, b) => Number(b.nota ?? 0) - Number(a.nota ?? 0))
    .map((f) => ({ texto: f.citacao!.trim(), quem: nomeCurto(pessoaDaFicha(f.autor, membros)?.nome) || "alguém" }));
  return (
    <div className="px-6 pt-5 lg:px-0">
      <Link href={`/clubes/${clube.id}`} aria-label="voltar" className={`${CLASSE_VOLTAR} text-ameixa`}>
        <SetaVoltar />
      </Link>
      <div className="mt-1 flex items-center gap-4">
        <CapaDoClube l={l} className="h-[120px] w-[80px] flex-none rounded-[4px] shadow-sm" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-cinza">
            {l.estado === "lido" ? `Lido${l.encerrado_em ? ` em ${new Date(l.encerrado_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}` : ""}` : l.estado === "lendo" ? "Lendo agora" : "Sugestão"}
            {organizo && l.estado === "lido" ? <button type="button" onClick={() => setMudandoData(true)} className="-my-3 ml-1 min-h-11 px-1 text-bordo">mudar a data</button> : null}
          </p>
          <h2 className="mt-1 font-revista text-[28px] leading-tight text-ameixa">{tituloLimpo(l.livro.titulo)}</h2>
          <p className="text-[13px] text-cinza">{l.livro.autor}</p>
          {media !== null ? (
            <p className="mt-1 text-[15px] text-tinta">
              <b className="font-semibold text-bordo">{num(media)} ★</b>{" "}
              <span className="text-cinza">· {notas.length === 1 ? "1 nota" : `${notas.length} notas`}</span>
            </p>
          ) : null}
        </div>
      </div>

      {l.estado === "lido" && fichas.dados ? (
        <button type="button" onClick={() => setRecap(true)} className="mt-4 min-h-12 w-full rounded-full border border-bordo text-[15px] font-semibold text-bordo">
          compartilhar o recap da leitura
        </button>
      ) : null}
      {recap && l.estado === "lido" && fichas.dados && dadosDoClube ? (
        <RecapDaLeitura
          fechar={() => setRecap(false)}
          dados={{ clube: clube.nome, livro: l.livro, media, notas: notas.length, pessoas, frases, mes: new Date(l.encerrado_em ?? l.criado_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) }}
        />
      ) : null}

      {mudandoData ? <QuandoLemos l={l} aoFechar={() => setMudandoData(false)} /> : null}
      {escrever && fichas.dados ? (
        <div id="ficha" className="mt-5 scroll-mt-20">
          <FichaDoClube l={l} fichas={fichas.dados} />
        </div>
      ) : null}

      <h3 className="mt-8 font-revista text-[20px] text-ameixa">Fichas do clube</h3>
      {minhaPrimeiro.length ? (
        <ul className="mt-3 space-y-3">
          {minhaPrimeiro.map((f) => (
            <CartaoFicha key={f.id} f={f} onEditar={f.autor === eu && souMembro ? () => router.push(caminhoFichaUnificada(l)) : undefined} />
          ))}
        </ul>
      ) : fichas.dados ? (
        <p className="mt-2 text-[15px] text-cinza">Ninguém deixou ficha para este livro.</p>
      ) : null}
      {l.estado === "lido" ? <ConversaDoLivro livro={l.livro.id} leitura={l.id} /> : null}
      {organizo && l.estado === "lido" ? (
        <div className="mt-10 border-t border-linha pt-4">
          <TirarDoClube id={l.id} titulo={tituloLimpo(l.livro.titulo)} />
        </div>
      ) : null}
    </div>
  );
}
