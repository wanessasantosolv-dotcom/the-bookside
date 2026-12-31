"use client";

import { useState, type FormEvent } from "react";
import { generosParaClassificar, LIMITE_DE_GENEROS_EXIBIDOS, useClassificacoes } from "@/lib/generos";
import { familias } from "@/lib/taxonomia";
import { generoDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const chave = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

export function ClassificacaoDoLivro({ livro, editavel = true, aoAlterar }: { livro: LivroSalvo; editavel?: boolean; aoAlterar?: (valor: LivroSalvo["classificacao"]) => void }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const classificacao = useClassificacoes([livro], generoDoLivro)(livro);
  const [aberto, setAberto] = useState(false);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [entrada, setEntrada] = useState("");

  const agrupados = Object.entries(familias).map(([nome, opcoes]) => ({ nome, itens: Object.keys(opcoes) }));
  const conhecidos = new Set(agrupados.flatMap((grupo) => grupo.itens));
  agrupados.push({ nome: "Outras categorias e temas", itens: generosParaClassificar.filter((item) => !conhecidos.has(item)) });
  const filtro = chave(entrada.trim());
  const visiveis = agrupados.map(({ nome, itens }) => ({
    nome, itens: itens.filter((item) => chave(nome).includes(filtro) || chave(item).includes(filtro)),
  })).filter((grupo) => grupo.itens.length);
  function alternar(item: string) {
    setSelecionados((atuais) => atuais.some((nome) => chave(nome) === chave(item))
      ? atuais.filter((nome) => chave(nome) !== chave(item)) : [...atuais, item]);
  }

  function adicionar() {
    const termo = entrada.trim();
    if (!termo) return;
    const nome = generosParaClassificar.find((item) => chave(item) === chave(termo)) ?? termo.toLocaleLowerCase("pt-BR");
    if (!selecionados.some((item) => chave(item) === chave(nome))) setSelecionados([...selecionados, nome]);
    setEntrada("");
  }

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const [genero, ...secundarios] = selecionados;
    if (!genero) return;
    const valor = { genero, secundarios, tags: livro.classificacao?.tags ?? [] };
    if (aoAlterar) aoAlterar(valor); else editarLivro(livro, { classificacao: valor });
    setAberto(false);
  }

  return (
    <section aria-label="Gêneros" className="mt-3">
      {classificacao.generos.length ? <ul className="flex flex-wrap gap-2">
        {(livro.classificacao?.secundarios ? classificacao.generos : classificacao.generos.slice(0, LIMITE_DE_GENEROS_EXIBIDOS)).map((item) => <li key={item} className="rounded-sm border border-linha bg-creme-quente px-3 py-1 text-xs font-semibold text-ameixa first-letter:uppercase">{item}</li>)}
      </ul> : null}
      {editavel && !aberto ? <button type="button" className="mt-1 min-h-9 text-xs font-semibold text-bordo hover:underline" onClick={() => {
        setSelecionados(classificacao.generos);
        setEntrada("");
        setAberto(true);
      }}>Editar gêneros</button> : null}
      {editavel && aberto ? (
        <form onSubmit={salvar} className="mt-2 space-y-3 rounded-2xl border border-linha bg-creme-quente p-3">
          <div className="flex flex-wrap gap-2">
            {selecionados.map((item) => <button type="button" key={item} aria-label={`Remover ${item}`} onClick={() => setSelecionados(selecionados.filter((i) => i !== item))} className="min-h-9 rounded-full bg-descoberta-suave px-3 text-xs text-descoberta-tinta">{item} ×</button>)}
          </div>
          <label className="block text-xs font-semibold text-ameixa">
            Buscar gênero ou categoria
            <input autoFocus maxLength={48} value={entrada} onChange={(e) => setEntrada(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-campo bg-creme px-3 text-sm" />
          </label>
          <div className="max-h-72 overflow-y-auto rounded-xl border border-linha bg-creme p-2">
            {visiveis.map(({ nome, itens }) => <fieldset key={nome} className="mb-3">
              <legend className="px-2 text-xs font-semibold text-bordo">{nome}</legend>
              {itens.map((item) => <label key={item} className="flex min-h-10 cursor-pointer items-center gap-2 px-2 text-sm">
                <input type="checkbox" className="accent-bordo" checked={selecionados.some((nome) => chave(nome) === chave(item))} onChange={() => alternar(item)} />
                <span className="first-letter:uppercase">{item}</span>
              </label>)}
            </fieldset>)}
            {!visiveis.length && <p className="p-2 text-sm">Nenhuma categoria encontrada.</p>}
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {entrada.trim() && !generosParaClassificar.some((nome) => chave(nome) === filtro) ? <button type="button" onClick={adicionar} className="min-h-10 rounded-full border border-linha px-3 text-bordo disabled:opacity-50">Adicionar “{entrada.trim()}”</button> : null}
            <button type="submit" disabled={!selecionados.length} className="min-h-10 rounded-full bg-bordo px-3 text-creme disabled:opacity-50">{aoAlterar ? "Aplicar seleção" : "Salvar gêneros"}</button>
            <button type="button" className="min-h-10 px-2 text-bordo" onClick={() => setAberto(false)}>Cancelar</button>
            {livro.classificacao?.genero ? <button type="button" className="min-h-10 px-2 text-tinta-suave hover:underline" onClick={() => {
              const tags = livro.classificacao?.tags ?? [];
              const valor = tags.length ? { genero: "", tags } : undefined;
              if (aoAlterar) aoAlterar(valor); else editarLivro(livro, { classificacao: valor });
              setAberto(false);
            }}>Usar gêneros do catálogo</button> : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
