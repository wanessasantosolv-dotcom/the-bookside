"use client";

import { useState, type FormEvent } from "react";
import { generosParaClassificar, useClassificacoes } from "@/lib/generos";
import { generoDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const chave = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
const estilos = ["bg-descoberta-suave text-descoberta-tinta", "bg-diario-suave text-diario-tinta", "bg-citacao-suave text-citacao-tinta"];

export function ClassificacaoDoLivro({ livro, editavel = true }: { livro: LivroSalvo; editavel?: boolean }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const classificacao = useClassificacoes([livro], generoDoLivro)(livro);
  const [aberto, setAberto] = useState(false);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [entrada, setEntrada] = useState("");

  function adicionar() {
    const termo = entrada.trim();
    if (!termo || selecionados.length >= 9) return;
    const nome = generosParaClassificar.find((item) => chave(item) === chave(termo)) ?? termo.toLocaleLowerCase("pt-BR");
    if (!selecionados.some((item) => chave(item) === chave(nome))) setSelecionados([...selecionados, nome]);
    setEntrada("");
  }

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (entrada.trim()) {
      adicionar();
      return;
    }
    const [genero, ...secundarios] = selecionados;
    if (!genero) return;
    editarLivro(livro, { classificacao: { genero, secundarios, tags: livro.classificacao?.tags ?? [] } });
    setAberto(false);
  }

  return (
    <section aria-label="Gêneros" className="mt-3">
      {classificacao.generos.length ? <ul className="flex flex-wrap gap-1.5">
        {classificacao.generos.map((item, i) => <li key={item} className={`rounded-full px-2.5 py-1 text-xs font-semibold first-letter:uppercase ${estilos[i % estilos.length]}`}>{item}</li>)}
      </ul> : null}
      {editavel && !aberto ? <button type="button" className="mt-1 min-h-9 text-xs font-semibold text-bordo hover:underline" onClick={() => {
        setSelecionados(classificacao.generos);
        setEntrada("");
        setAberto(true);
      }}>Editar gêneros</button> : null}
      {editavel && aberto ? (
        <form onSubmit={salvar} className="mt-2 space-y-3 rounded-2xl border border-linha bg-creme-quente p-3">
          <div className="flex flex-wrap gap-1.5">
            {selecionados.map((item) => <button type="button" key={item} aria-label={`Remover ${item}`} onClick={() => setSelecionados(selecionados.filter((i) => i !== item))} className="min-h-9 rounded-full bg-descoberta-suave px-2.5 text-xs text-descoberta-tinta">{item} ×</button>)}
          </div>
          <label className="block text-xs font-semibold text-ameixa">
            Adicionar gênero
            <input autoFocus maxLength={48} list="generos-classificacao" value={entrada} onChange={(e) => setEntrada(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-linha bg-creme px-2.5 text-sm" />
            <datalist id="generos-classificacao">
              {generosParaClassificar.map((item) => <option key={item} value={item} />)}
            </datalist>
          </label>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {entrada.trim() ? <button type="button" onClick={adicionar} disabled={selecionados.length >= 9} className="min-h-10 rounded-full border border-linha px-3 text-bordo disabled:opacity-50">Adicionar</button> : null}
            <button type="submit" disabled={!selecionados.length || !!entrada.trim()} className="min-h-10 rounded-full bg-bordo px-3 text-creme disabled:opacity-50">Salvar gêneros</button>
            <button type="button" className="min-h-10 px-2 text-bordo" onClick={() => setAberto(false)}>Cancelar</button>
            {livro.classificacao?.genero ? <button type="button" className="min-h-10 px-2 text-tinta-suave hover:underline" onClick={() => {
              const tags = livro.classificacao?.tags ?? [];
              editarLivro(livro, { classificacao: tags.length ? { genero: "", tags } : undefined });
              setAberto(false);
            }}>Usar gêneros do catálogo</button> : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
