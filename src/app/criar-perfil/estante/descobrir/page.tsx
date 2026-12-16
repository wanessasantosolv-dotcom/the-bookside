"use client";

import { useMemo, useState } from "react";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CapaAuto } from "@/components/CapaAuto";
import { usePerfil } from "@/lib/perfil-store";
import { livroNaEstante } from "@/lib/identidade-livro";
import { useIndicacoes } from "@/lib/indicacoes";
import { selecionarSugestoes } from "@/lib/sugestoes-cadastro";
import { chaveTitulo } from "@/lib/catalogo";
import { tituloLimpo } from "@/lib/titulo-limpo";

export default function DescobrirPage() {
  const gostos = usePerfil((s) => s.gostos);
  const usuario = usePerfil((s) => s.usuario);
  const livros = usePerfil((s) => s.livros);
  const guardar = usePerfil((s) => s.guardarLivro);
  const { lista: catalogo } = useIndicacoes({ mostrarReserva: true });
  const [pagina, setPagina] = useState(0);
  const selecao = useMemo(() => selecionarSugestoes(gostos, usuario || "bookside"), [gostos, usuario]);
  const total = Math.ceil(selecao.length / 6);
  const lista = selecao.slice(pagina * 6, pagina * 6 + 6);

  return (
    <Passo voltar={{ href: "/criar-perfil/estante", rotulo: "estante" }} passo={5} totalPassos={7}
      titulo="encontre sua próxima *leitura*." descricao={gostos.length ? "uma seleção que começa pelos gêneros que você escolheu. guarde os que despertarem sua curiosidade." : "uma seleção variada para explorar. depois você pode refinar as indicações pelos seus gostos."}
      pular="/criar-perfil/gente" rodape={<BotaoLink href="/criar-perfil/gente">continuar</BotaoLink>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {lista.map((l) => {
          const edicao = catalogo.find((x) => chaveTitulo(x.titulo) === chaveTitulo(l.titulo) && !!x.capa);
          const id = edicao?.id ?? "reserva-" + chaveTitulo(l.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          const livro = { ...edicao, id, titulo: l.titulo, autor: l.autor, genero: l.generos.find((x) => gostos.includes(x)) ?? l.generos[0] };
          const salvo = !!livroNaEstante(livros, livro);
          return <article key={tituloLimpo(l.titulo)} className="flex flex-col items-center rounded-[18px] border border-linha bg-creme-quente p-3 text-center">
            <CapaAuto livro={{ id, titulo: l.titulo, autor: l.autor, capa: edicao?.capa }} className="w-[64px]" />
            <h2 className="mt-2 text-[13px] font-semibold leading-tight">{tituloLimpo(l.titulo)}</h2>
            <p className="mt-1 text-[11px] text-cinza">{l.autor}</p>
            <p className="mt-1 mb-3 text-[10px] text-oliva">{livro.genero}</p>
            <button type="button" disabled={salvo} className="mt-auto min-h-10 w-full rounded-pill border border-bordo px-2 text-[11px] font-semibold text-bordo disabled:border-linha disabled:text-cinza" onClick={() => guardar({ ...livro, status: "quero" })}>{salvo ? "na estante" : "+ quero ler"}</button>
          </article>;
        })}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3 text-[13px] font-semibold text-bordo">
        <button type="button" onClick={() => setPagina((p) => (p + 1) % total)} className="min-h-11 underline underline-offset-4">ver outros livros</button>
      </div>
    </Passo>
  );
}
