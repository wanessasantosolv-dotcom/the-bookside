"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";

import { Voltar } from "@/components/Voltar";
import { TelaApp } from "@/components/AppShell";
import { useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { corDoLivro } from "@/lib/cores";
import { useVoltar } from "@/lib/navegacao";
import { usePerfil, livroFavoritado, type LivroSalvo } from "@/lib/perfil-store";
import Link from "next/link";
import { tituloLimpo } from "@/lib/titulo-limpo";

const MAXIMO = 4;

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Escolher até 4 favoritos para o perfil — uma tela só deles, separada da edição do perfil. */
function Escolha({ inicial }: { inicial: string[] }) {
  const voltar = useVoltar("/perfil");
  const livros = usePerfil((s) => s.livros);
  const atualizar = usePerfil((s) => s.atualizar);
  const destaques = usePerfil((s) => s.favoritos);
  const [escolhidos, setEscolhidos] = useState(() => inicial.filter(id => livros.some(l => l.id === id)).slice(0, MAXIMO));
  const [termo, setTermo] = useState("");
  const [salvo, setSalvo] = useState(false);
  const cheio = escolhidos.length >= MAXIMO;
  const limpo = semAcento(termo.trim());

  // lidos primeiro (os mais recentes antes), depois o resto da estante
  const estante = useMemo(() => {
    const peso = (l: LivroSalvo) => (l.status === "lido" ? 0 : 1);
    return livros.filter(l => livroFavoritado(l, destaques))
      .sort(
        (a, b) =>
          peso(a) - peso(b) ||
          (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(
            a.lidoEm ?? a.adicionadoEm ?? "",
          ),
      )
      .filter(
        (l) => !limpo || semAcento(`${tituloLimpo(l.titulo)} ${l.autor}`).includes(limpo),
      );
  }, [livros, limpo, destaques]);

  function alternar(id: string) {
    setSalvo(false);
    setEscolhidos((e) =>
      e.includes(id)
        ? e.filter((x) => x !== id)
        : e.length < MAXIMO
          ? [...e, id]
          : e,
    );
  }

  function salvar() {
    atualizar({ favoritos: escolhidos.filter(id => livros.some(l => l.id === id && livroFavoritado(l, destaques))).slice(0, MAXIMO) });
    setSalvo(true);
    voltar.ir();
  }

  const porId = new Map(livros.map((l) => [l.id, l]));

  return (
    <TelaApp aba="perfil">
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col lg:mx-0 lg:max-w-[720px]">
        <header data-topo-proprio className="flex items-center justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+8px)] lg:px-0 lg:pt-2">
          <Voltar
            padrao="/perfil"
            rotulo="perfil"
            className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
          />
          <span className="eyebrow !text-[10px] text-cinza">favoritos</span>
        </header>

        <div className="animate-subir px-6 pt-4 lg:px-0">
          <Titulo nivel="tela">
            destaques do perfil
          </Titulo>
          <p className="mt-2 font-accent text-[15px] italic text-cinza">
            escolha até 4 dos seus favoritos para mostrar na carteirinha. seus outros favoritos continuam na estante.
          </p>

          {/* os 4 lugares */}
          <ol className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-4">
            {Array.from({ length: MAXIMO }, (_, i) => {
              const l = porId.get(escolhidos[i]);
              return (
                <li key={i} className="relative">
                  {l ? (
                    <>
                      <CapaLivro
                        titulo={tituloLimpo(l.titulo)}
                        capa={l.capa}
                        cor={corDoLivro(l.id)}
                        className="w-full"
                      />
                      <button
                        type="button"
                        onClick={() => alternar(l.id)}
                        aria-label={`tirar ${tituloLimpo(l.titulo)} dos destaques`}
                        className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full border-2 border-creme bg-bordo text-sm leading-none text-creme"
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <span className="flex aspect-[2/3] w-full items-center justify-center rounded-[4px] border-[1.5px] border-dashed border-rosa-antigo/70 font-display text-2xl font-semibold italic text-rosa-antigo/70">
                      {i + 1}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p
            className="mt-3 text-xs font-semibold text-bordo"
            aria-live="polite"
          >
            {escolhidos.length} de {MAXIMO}
            {cheio ? " · para trocar, tire um primeiro" : ""}
          </p>

          <label className="mt-6 block">
            <span className="mb-1.5 block text-[11px] font-semibold tracking-[.12em] text-bordo uppercase">
              procurar nos favoritos
            </span>
            <span className="flex h-12 items-center gap-2 rounded-[12px] border border-bege bg-creme-quente px-4 focus-within:border-bordo focus-within:ring-1 focus-within:ring-bordo lg:rounded-[4px]">
              <svg
                aria-hidden
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="flex-none text-cinza"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="título ou autor"
                autoComplete="off"
                className="w-full min-w-0 bg-transparent text-[15px] outline-none focus-visible:outline-none"
              />
            </span>
          </label>
        </div>

        <div className="flex-1 px-6 pt-5 pb-6 lg:px-0">
          {estante.length ? (
            <fieldset>
              <legend className="mb-3 text-[11px] font-semibold tracking-[.12em] text-cinza uppercase">
                seus favoritos
              </legend>
              <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4 sm:gap-x-4">
                {estante.map((l) => {
                  const on = escolhidos.includes(l.id);
                  return (
                    <label
                      key={l.id}
                      className={`relative block cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bordo ${
                        !on && cheio ? "opacity-45" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={on}
                        disabled={!on && cheio}
                        onChange={() => alternar(l.id)}
                      />
                      <CapaLivro
                        titulo={tituloLimpo(l.titulo)}
                        capa={l.capa}
                        cor={corDoLivro(l.id)}
                        className={`w-full ${on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}
                      />
                      <span
                        aria-hidden
                        className={`absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border-2 border-creme text-xs font-bold ${
                          on
                            ? "bg-bordo text-creme"
                            : "bg-creme/70 text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                      <span className="mt-1.5 block truncate text-[12px] font-medium">
                        {tituloLimpo(l.titulo)}
                      </span>
                      <span className="block truncate text-[11px] text-cinza">
                        {l.status === "lido"
                          ? "lido"
                          : l.status === "quero"
                            ? "quero ler"
                            : "lendo"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : limpo ? (
            <p className="font-accent text-sm italic text-cinza">
              nenhum favorito encontrado.
            </p>
          ) : (
            <p className="font-accent text-[15px] italic text-cinza">
              você ainda não favoritou livros. toque no coração de um livro para adicioná-lo aos favoritos.
            </p>
          )}

          <Link href="/estantes/favoritos" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-bordo">ver estante de favoritos →</Link>
        </div>

        <footer className="sticky bottom-0 bg-gradient-to-t from-creme from-70% to-transparent px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] lg:px-0">
          <button
            type="button"
            onClick={salvar}
            className="h-12 w-full rounded-pill bg-bordo text-sm font-semibold text-creme hover:bg-bordo-suave sm:ml-auto sm:block sm:w-auto sm:min-w-[240px] sm:px-8"
          >
            {salvo ? "salvo ✓" : "salvar destaques"}
          </button>
        </footer>
      </div>

    </TelaApp>
  );
}

export default function FavoritosPage() {
  const hidratado = useHidratado();
  const favoritos = usePerfil((s) => s.favoritos);
  if (!hidratado) return <TelaApp aba="perfil"><Carregamento painel texto="abrindo seus destaques…" forma="estante"/></TelaApp>;
  return <Escolha inicial={favoritos ?? []} />;
}
