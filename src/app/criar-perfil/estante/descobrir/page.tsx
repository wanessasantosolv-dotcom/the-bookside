"use client";

import { useEffect, useMemo, useState } from "react";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CapaAuto } from "@/components/CapaAuto";
import { usePerfil } from "@/lib/perfil-store";
import { livroNaEstante } from "@/lib/identidade-livro";
import { useIndicacoes } from "@/lib/indicacoes";
import { selecionarSugestoes } from "@/lib/sugestoes-cadastro";
import { chaveTitulo, precarregarCapas } from "@/lib/catalogo";
import { livroDaObra } from "@/lib/curadoria-visual";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** cada gênero ganha seu tom: o cartão fica colorido em vez de tudo creme */
const TONS: Record<string, [string, string]> = {
  romance: ["#F7D9DF", "#8E2B44"], drama: ["#EBD3E8", "#6B2E66"], fantasia: ["#D9E0F4", "#33478C"],
  suspense: ["#DCD8E8", "#3F3566"], "ficção científica": ["#CFE6EC", "#1F5D70"], terror: ["#E6D2CF", "#7A2A22"],
  clássicos: ["#F1E2C4", "#7A5517"], humor: ["#FBE6A8", "#8A5B00"], biografia: ["#D9E8D2", "#3D6B34"],
  "não ficção": ["#D9E8D2", "#3D6B34"], poesia: ["#F4D6E6", "#8A2D63"], "histórias de família": ["#F8DCC8", "#8A4416"],
};
const TOM_PADRAO: [string, string] = ["#F1E2E4", "#711427"];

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
  // capas: as já cadastradas valem na hora; o resto é procurado em paralelo (a página atual primeiro)
  useEffect(() => {
    const comId = (l: { titulo: string; autor: string }) => {
      const o = livroDaObra({ titulo: l.titulo, autor: l.autor } as never);
      return { id: o.id, titulo: l.titulo, autor: l.autor, capa: o.capa };
    };
    const ordem = [...selecao.slice(pagina * 6, pagina * 6 + 6), ...selecao.slice((pagina + 1) * 6, (pagina + 1) * 6 + 6)];
    void precarregarCapas(ordem.map(comId));
  }, [selecao, pagina]);

  return (
    <Passo voltar={{ href: "/criar-perfil/estante", rotulo: "estante" }} passo={5} totalPassos={9}
      titulo="encontre sua próxima *leitura*." descricao={gostos.length ? "uma seleção que começa pelos gêneros que você escolheu. guarde os que despertarem sua curiosidade." : "uma seleção variada para explorar. depois você pode refinar as indicações pelos seus gostos."}
      pular="/criar-perfil/privacidade" rodape={<BotaoLink href="/criar-perfil/privacidade">continuar</BotaoLink>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {lista.map((l) => {
          const edicao = catalogo.find((x) => chaveTitulo(x.titulo) === chaveTitulo(l.titulo) && !!x.capa);
          const id = edicao?.id ?? "reserva-" + chaveTitulo(l.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          const livro = { ...edicao, id, titulo: l.titulo, autor: l.autor, genero: l.generos.find((x) => gostos.includes(x)) ?? l.generos[0] };
          const salvo = !!livroNaEstante(livros, livro);
          const [fundoCard, tinta] = TONS[livro.genero ?? ""] ?? TOM_PADRAO;
          const i = lista.indexOf(l);
          const local = (livroDaObra({ titulo: l.titulo, autor: l.autor } as never).capa ?? "").startsWith("/") ? livroDaObra({ titulo: l.titulo, autor: l.autor } as never).capa : undefined;
          return <article key={tituloLimpo(l.titulo)} style={{ background: fundoCard, animationDelay: `${i * 70}ms` }} className="animate-subir flex flex-col items-center rounded-[22px] p-3.5 text-center shadow-[0_8px_18px_-12px_rgba(56,30,37,.45)]">
            <div className="rounded-[6px] shadow-[0_10px_18px_-8px_rgba(0,0,0,.45)]"><CapaAuto livro={{ id, titulo: l.titulo, autor: l.autor, capa: local ?? edicao?.capa }} className="w-[72px]" /></div>
            <h2 className="!font-revista mt-3 text-[15px] leading-tight" style={{ color: tinta }}>{tituloLimpo(l.titulo)}</h2>
            <p className="mt-1 text-[11px] text-ameixa/80">{l.autor}</p>
            <p className="mt-1.5 mb-3 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: tinta, color: fundoCard }}>{livro.genero}</p>
            <button type="button" disabled={salvo} className="mt-auto min-h-10 w-full rounded-pill px-2 text-[12px] font-bold text-creme disabled:opacity-60" style={{ background: tinta }} onClick={() => guardar({ ...livro, status: "quero" })}>{salvo ? "✓ na estante" : "+ quero ler"}</button>
          </article>;
        })}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3 text-[13px] font-semibold text-bordo">
        <button type="button" onClick={() => setPagina((p) => (p + 1) % total)} className="min-h-11 underline underline-offset-4">ver outros livros</button>
      </div>
    </Passo>
  );
}
