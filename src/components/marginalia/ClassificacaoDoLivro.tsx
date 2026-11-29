"use client";

import { useState, type FormEvent } from "react";
import { generosParaClassificar, useClassificacoes } from "@/lib/generos";
import { generoDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const campo = "mt-1 block min-h-10 w-full rounded-lg border border-linha bg-creme px-2.5 py-1 text-sm text-ameixa";
const botao = "inline-flex min-h-10 items-center rounded-full px-3 text-xs font-semibold";

export function ClassificacaoDoLivro({ livro }: { livro: LivroSalvo }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const classificacao = useClassificacoes([livro], generoDoLivro)(livro);
  const [aberto, setAberto] = useState(false);
  const [genero, setGenero] = useState("");
  const [tags, setTags] = useState("");

  function abrir() {
    setGenero(classificacao.genero ?? "");
    setTags(classificacao.tags.join(", "));
    setAberto(true);
  }

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const principal = genero.trim();
    if (!principal) return;
    const complementares = new Map<string, string>();
    const chave = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
    for (const tag of tags.split(/[,\n]+/)) {
      const limpa = tag.trim().slice(0, 40);
      if (limpa && chave(limpa) !== chave(principal)) complementares.set(chave(limpa), limpa);
    }
    const canonico = generosParaClassificar.find((item) => chave(item) === chave(principal)) ?? principal.toLocaleLowerCase("pt-BR");
    editarLivro(livro, { classificacao: { genero: canonico, tags: [...complementares.values()].slice(0, 8) } });
    setAberto(false);
  }

  return (
    <section aria-label="Classificação do livro" className="mt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {classificacao.genero ? <span className="rounded-full bg-descoberta-suave px-2.5 py-1 text-xs font-semibold capitalize text-descoberta-tinta">{classificacao.genero}</span> : null}
        {classificacao.tags.map((tag) => <span key={tag} className="rounded-full border border-linha px-2.5 py-1 text-xs text-tinta-suave">{tag}</span>)}
        {!aberto ? <button type="button" onClick={abrir} className={`${botao} text-bordo hover:underline`}>Editar classificação</button> : null}
      </div>
      {aberto ? (
        <form onSubmit={salvar} className="mt-2 space-y-2 rounded-2xl border border-linha bg-creme-quente p-3">
          <label className="block text-xs font-semibold text-ameixa">
            Gênero principal
            <input autoFocus required maxLength={48} list="generos-classificacao" value={genero} onChange={(e) => setGenero(e.target.value)} className={campo} />
            <datalist id="generos-classificacao">
              {generosParaClassificar.map((item) => <option key={item} value={item} />)}
            </datalist>
          </label>
          <label className="block text-xs font-semibold text-ameixa">
            Tags separadas por vírgula
            <input maxLength={340} value={tags} onChange={(e) => setTags(e.target.value)} className={campo} placeholder="Literatura brasileira, folclore" />
          </label>
          <div className="flex flex-wrap gap-1">
            <button type="submit" className={`${botao} bg-bordo text-creme`}>Salvar classificação</button>
            <button type="button" className={`${botao} text-bordo`} onClick={() => setAberto(false)}>Cancelar</button>
            {livro.classificacao ? <button type="button" className={`${botao} text-tinta-suave hover:underline`} onClick={() => {
              editarLivro(livro, { classificacao: undefined });
              setAberto(false);
            }}>Usar classificação automática</button> : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
