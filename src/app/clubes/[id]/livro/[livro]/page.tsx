"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { FichaDoClube } from "@/components/clube/Fases";
import { Avatar } from "@/components/social/Pessoas";
import { apagarLivroDoClube, fichasComAntigas, fichasDe, pessoaDaFicha, type Criterio, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

const nomeCriterio: Record<Criterio, string> = { personagens: "Personagens", plot: "Enredo", escrita: "Escrita", final: "Final" };
const estrelas = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(Math.max(0, 5 - Math.round(n)));
const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function CartaoFicha({ f, onEditar }: { f: Ficha; onEditar?: () => void }) {
  const { membros, eu } = useClube();
  const [ver, setVer] = useState(false);
  const pessoa = pessoaDaFicha(f.autor, membros);
  const antiga = f.autor.startsWith("antiga:");
  const nome = f.autor === eu ? "Você" : nomeCurto(pessoa?.nome) || pessoa?.usuario || "Alguém";
  const criterios = (Object.entries(f.notas ?? {}) as [Criterio, number][]).filter(([k, v]) => nomeCriterio[k] && v);
  const temResenha = !!f.texto?.trim();
  return (
    <li className="rounded-2xl border border-linha bg-creme-quente p-4">
      <div className="flex items-center gap-3">
        <Avatar pessoa={pessoa} tamanho={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-tinta">
            {nome}
            {antiga ? <span className="ml-2 text-[11px] font-normal text-cinza">da revista do clube</span> : null}
          </p>
          {f.nota ? (
            <p className="text-[13px] text-bordo" aria-label={`Nota ${num(f.nota)} de 5`}>
              <span aria-hidden>{estrelas(f.nota)}</span> <span className="text-cinza">{num(f.nota)}</span>
            </p>
          ) : null}
        </div>
        {onEditar ? (
          <button type="button" onClick={onEditar} className="min-h-10 px-2 text-[13px] font-semibold text-bordo">
            Editar
          </button>
        ) : null}
      </div>
      {criterios.length ? (
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-cinza">
          {criterios.map(([k, v]) => (
            <div key={k} className="flex gap-1">
              <dt>{nomeCriterio[k]}</dt>
              <dd className="font-semibold text-tinta">{num(v)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {f.personagem ? (
        <p className="mt-3 text-[13px] text-cinza">
          Personagem favorito: <span className="font-semibold text-tinta">{f.personagem}</span>
        </p>
      ) : null}
      {f.citacao ? <blockquote className="mt-3 border-l-2 border-bordo/40 pl-3 font-revista text-[16px] leading-snug text-ameixa italic">“{f.citacao}”</blockquote> : null}
      {f.respostas?.length && !(f.spoiler && temResenha && !ver && f.autor !== eu) ? (
        <dl className="mt-3 space-y-2">
          {f.respostas.map((r) => (
            <div key={r.pergunta}>
              <dt className="font-revista text-[15px] leading-snug text-ameixa">{r.pergunta}</dt>
              <dd className="mt-0.5 whitespace-pre-line text-[14px] leading-relaxed text-tinta">{r.resposta}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {temResenha ? (
        f.spoiler && !ver && f.autor !== eu ? (
          <button type="button" onClick={() => setVer(true)} className="mt-3 block w-full rounded-xl bg-creme px-3 py-2.5 text-left text-[13px] text-cinza">
            Esta resenha tem spoilers. <span className="font-semibold text-bordo">Ler mesmo assim</span>
          </button>
        ) : (
          <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-tinta">{f.texto}</p>
        )
      ) : null}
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

export default function LivroDoClubePage() {
  const { livro: id } = useParams<{ livro: string }>();
  const { clube, livros, membros, eu, souMembro, organizo, recarregar } = useClube();
  const [editando, setEditando] = useState(false);
  // o formulário abre acima da lista: leva a pessoa até ele
  useEffect(() => {
    if (editando) document.getElementById("ficha")?.scrollIntoView({ block: "start" });
  }, [editando]);
  const l = livros.find((x) => x.id === id);
  const fichas = useConsulta(() => (l ? fichasDe(l.id) : Promise.resolve([] as Ficha[])), [l?.id]);
  if (!l)
    return (
      <div className="px-6 pt-8 text-center lg:px-0">
        <p className="text-[14px] text-cinza">Esse livro não está mais no clube.</p>
        <Link href={`/clubes/${clube.id}`} className="mt-3 inline-block text-[14px] font-semibold text-bordo">
          Voltar para o clube
        </Link>
      </div>
    );
  const todas = fichasComAntigas(l, fichas.dados ?? [], membros);
  // enquanto edita, a própria ficha está no formulário, não na lista
  const minhaPrimeiro = todas.filter((f) => !editando || f.autor !== eu).sort((a, b) => Number(b.autor === eu) - Number(a.autor === eu));
  const notas = todas.map((f) => f.nota).filter((n): n is number => !!n);
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const tenhoFicha = todas.some((f) => f.autor === eu);
  const escrever = souMembro && !!fichas.dados && (!tenhoFicha || editando);
  return (
    <div className="px-6 pt-5 lg:px-0">
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
        ← Voltar
      </Link>
      <div className="mt-1 flex items-center gap-4">
        <CapaAuto livro={l.livro} className="h-[120px] w-[80px] flex-none rounded-[4px] shadow-sm" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-cinza">
            {l.estado === "lido" ? `Lido${l.encerrado_em ? ` em ${new Date(l.encerrado_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}` : ""}` : l.estado === "lendo" ? "Lendo agora" : "Sugestão"}
          </p>
          <h2 className="mt-0.5 font-revista text-[26px] leading-tight text-ameixa">{l.livro.titulo}</h2>
          <p className="text-[13px] text-cinza">{l.livro.autor}</p>
          {media !== null ? (
            <p className="mt-1 text-[14px] text-tinta">
              <b className="font-semibold text-bordo">{num(media)} ★</b>{" "}
              <span className="text-cinza">· {notas.length === 1 ? "1 nota" : `${notas.length} notas`}</span>
            </p>
          ) : null}
        </div>
      </div>

      {escrever && fichas.dados ? (
        <div id="ficha" className="mt-5 scroll-mt-20">
          <FichaDoClube
            l={l}
            fichas={fichas.dados}
            aberta={editando}
            aoSalvar={() => {
              setEditando(false);
              fichas.recarregar();
              recarregar(); // a tela do clube também precisa saber que a ficha existe
            }}
          />
          {editando ? (
            <button type="button" onClick={() => setEditando(false)} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-cinza">
              Cancelar
            </button>
          ) : null}
        </div>
      ) : null}

      <h3 className="mt-7 font-revista text-[20px] text-ameixa">Fichas do clube</h3>
      {minhaPrimeiro.length ? (
        <ul className="mt-3 space-y-3">
          {minhaPrimeiro.map((f) => (
            <CartaoFicha key={f.id} f={f} onEditar={f.autor === eu && !editando ? () => setEditando(true) : undefined} />
          ))}
        </ul>
      ) : fichas.dados && !editando ? (
        <p className="mt-2 text-[14px] text-cinza">Ninguém deixou ficha para este livro.</p>
      ) : null}
      {organizo && l.estado === "lido" ? (
        <div className="mt-10 border-t border-linha pt-4">
          <TirarDoClube id={l.id} titulo={l.livro.titulo} />
        </div>
      ) : null}
    </div>
  );
}
