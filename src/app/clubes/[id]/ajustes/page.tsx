"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CapaDoClube } from "@/components/clube/CapaDoClube";
import { escolhaDoJeito, modoEncontroDe, useClube, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { EscolherFoto } from "@/components/clube/EscolherFoto";
import { EscolherJeito } from "@/components/clube/EscolherJeito";
import { apagarClube, editarClube, tirarMembro } from "@/lib/clubes";
import { lerIdentidade } from "@/lib/identidade";

const rotulo = "text-[12px] font-semibold text-cinza";
const campo = "mt-1 block w-full rounded-xl border border-linha bg-creme-quente px-4 py-3 text-[15px] outline-none focus:border-bordo";

function Editar() {
  const { clube, jeito: jeitoAtual, recarregar } = useClube();
  const [nome, setNome] = useState(clube.nome);
  const [descricao, setDescricao] = useState(clube.descricao ?? "");
  const [capa, setCapa] = useState<string | null>(clube.capa);
  const [foto, setFoto] = useState<string | null>(clube.foto ?? null);
  const [jeito, setJeito] = useState<Jeito>(jeitoAtual);
  const [limite, setLimite] = useState<number | null>(clube.limite_sugestoes);
  const [ficha, setFicha] = useState<"rapida" | "completa">(clube.ficha === "completa" ? "completa" : "rapida");
  const [encontros, setEncontros] = useState<ModoEncontro>(modoEncontroDe(clube));
  const [perguntas, setPerguntas] = useState<string[]>(() => [...(clube.perguntas ?? []), "", "", ""].slice(0, 3));
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  async function salvar() {
    if (!nome.trim()) return;
    setEstado("salvando");
    const mudouFoto = foto !== (clube.foto ?? null);
    // quem escolhe uma foto nova quer vê-la: o emblema deixa de ser o avatar
    const ident = lerIdentidade(clube.identidade);
    const tiraEmblema = mudouFoto && foto && ident?.emblema?.noAvatar;
    try {
      await editarClube(clube.id, {
        nome: nome.trim(),
        descricao: descricao.trim() || null,
        capa,
        ...(mudouFoto ? { foto } : {}),
        ...(tiraEmblema ? { identidade: { ...(clube.identidade as object), emblema: { ...ident.emblema, noAvatar: false } } } : {}),
        escolha: escolhaDoJeito(jeito),
        limite_sugestoes: limite,
        ficha,
        metas: { ...((clube.metas as Record<string, unknown> | null) ?? {}), encontros },
        perguntas: perguntas.map((p) => p.trim()).filter(Boolean),
      });
      setEstado("salvo");
      recarregar();
    } catch {
      setEstado("erro");
    }
  }
  return (
    <section className="space-y-5">
      <label className="block">
        <span className={rotulo}>Nome do clube</span>
        <input value={nome} onChange={(e) => setNome(e.target.value.slice(0, 60))} className={campo} />
      </label>
      <label className="block">
        <span className={rotulo}>Uma linha sobre o clube (opcional)</span>
        <input value={descricao} onChange={(e) => setDescricao(e.target.value.slice(0, 90))} placeholder="Clássicos às quintas" className={`${campo} placeholder:text-cinza/70`} />
      </label>
      <div>
        <span className={rotulo}>Foto do clube</span>
        <div className="mt-1">
          <EscolherFoto valor={foto} aoMudar={setFoto} />
        </div>
      </div>
      <div>
        <span className={rotulo}>Capa</span>
        <div className="mt-1">
          <CapaDoClube valor={capa} aoMudar={setCapa} />
        </div>
      </div>
      <div>
        <span className={rotulo}>Como escolhem o próximo livro</span>
        <div className="mt-1">
          <EscolherJeito valor={jeito} aoMudar={setJeito} />
        </div>
      </div>
      <div>
        <span className={rotulo}>O clube se encontra?</span>
        <div role="radiogroup" aria-label="O clube se encontra?" className="mt-1 space-y-2">
          {(
            [
              ["as_vezes", "Às vezes", "Dá para marcar um encontro quando quiserem, sem cobrança"],
              ["sempre", "Sempre", "O encontro é uma fase de cada leitura"],
              ["nunca", "Não, só lemos juntos", "Nada de encontro no clube; a conversa acontece aqui"],
            ] as const
          ).map(([id, nome, texto]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={encontros === id}
              onClick={() => setEncontros(id)}
              className={`block w-full rounded-2xl border p-3 text-left ${encontros === id ? "border-bordo bg-rosa-fundo/50" : "border-linha bg-creme-quente"}`}
            >
              <span className="block text-[14px] font-semibold text-tinta">{nome}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-cinza">{texto}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className={rotulo}>Ficha no fim de cada leitura</span>
        <div role="radiogroup" aria-label="Ficha no fim de cada leitura" className="mt-1 grid grid-cols-2 gap-2">
          {(
            [
              ["rapida", "Rápida", "Nota e uma frase"],
              ["completa", "Completa", "Critérios, personagem, trecho e resenha"],
            ] as const
          ).map(([id, nome, texto]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={ficha === id}
              onClick={() => setFicha(id)}
              className={`rounded-2xl border p-3 text-left ${ficha === id ? "border-bordo bg-rosa-fundo/50" : "border-linha bg-creme-quente"}`}
            >
              <span className="block text-[14px] font-semibold text-tinta">{nome}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-cinza">{texto}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className={rotulo}>Perguntas do clube (opcional)</span>
        <p className="mt-0.5 text-[12px] text-cinza">Até 3 perguntas que entram na ficha de cada leitura.</p>
        <div className="mt-2 space-y-2">
          {perguntas.map((p, i) => (
            <input
              key={i}
              value={p}
              onChange={(e) => setPerguntas(perguntas.map((x, k) => (k === i ? e.target.value.slice(0, 120) : x)))}
              placeholder={["O que você achou do final?", "Que personagem você levaria para um café?", "Esse livro mudou alguma coisa em você?"][i]}
              aria-label={`Pergunta ${i + 1}`}
              className={`${campo} mt-0 placeholder:text-cinza/70`}
            />
          ))}
        </div>
      </div>
      <div>
        <span className={rotulo}>Sugestões por pessoa, por mês</span>
        <div role="group" aria-label="Sugestões por pessoa por mês" className="mt-1 flex flex-wrap gap-2">
          {[null, 1, 2, 3].map((n) => (
            <button
              key={String(n)}
              type="button"
              aria-pressed={limite === n}
              onClick={() => setLimite(n)}
              className={`min-h-10 rounded-pill border px-4 text-[13px] font-semibold ${limite === n ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
            >
              {n === null ? "Sem limite" : n}
            </button>
          ))}
        </div>
      </div>
      <button type="button" disabled={estado === "salvando" || !nome.trim()} onClick={salvar} className="min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo" : "Salvar"}
      </button>
      {estado === "erro" ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </section>
  );
}

function Sair() {
  const { clube, eu } = useClube();
  const router = useRouter();
  const criei = clube.criado_por === eu;
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function confirmar() {
    if (!eu) return;
    setOcupado(true);
    setErro(false);
    try {
      if (criei) await apagarClube(clube.id);
      else await tirarMembro(clube.id, eu);
      router.replace("/comunidade");
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }
  return (
    <section className="mt-10 border-t border-linha pt-5">
      {!certeza ? (
        <button type="button" onClick={() => setCerteza(true)} className="min-h-11 text-[14px] font-semibold text-erro">
          {criei ? "Apagar o clube" : "Sair do clube"}
        </button>
      ) : (
        <div className="rounded-2xl bg-creme-quente p-4">
          <p className="text-[14px] text-tinta">
            {criei
              ? "O clube some para todo mundo, com livros, notas e conversa. Não dá para desfazer."
              : "Você sai do clube. Para voltar, vai precisar de um convite."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={ocupado} onClick={confirmar} className="min-h-11 rounded-pill bg-erro px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
              {ocupado ? "Um momento…" : criei ? "Apagar de vez" : "Sair"}
            </button>
            <button type="button" onClick={() => setCerteza(false)} className="min-h-11 px-4 text-[14px] font-semibold text-cinza">
              Voltar
            </button>
          </div>
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu certo. Tente de novo.</p> : null}
        </div>
      )}
    </section>
  );
}

export default function AjustesPage() {
  const { clube, organizo } = useClube();
  return (
    <div className="px-6 pt-4 lg:px-0 lg:pt-8">
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[14px] font-semibold text-bordo">
        ← {clube.nome}
      </Link>
      <h1 className="mt-1 mb-6 font-revista text-[30px] text-ameixa">Ajustes do clube</h1>
      {organizo ? <Editar /> : <p className="text-[14px] text-cinza">Quem organiza o clube cuida do nome, da capa e de como escolhem os livros.</p>}
      <Sair />
    </div>
  );
}
