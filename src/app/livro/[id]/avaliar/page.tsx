"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import { pausarCelebracoes } from "@/lib/celebrar";
import { livroLembrado } from "@/lib/catalogo";
import { infoDoLivro } from "@/lib/estantes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const sensacoes = ["Envolvente", "Reflexiva", "Marcante", "Tensa", "Comovente", "Lenta", "Divertida", "Intensa"];
const acoes = "inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold";
const primaria = acoes + " bg-bordo text-creme hover:bg-bordo-suave";
const secundaria = acoes + " border border-linha text-ameixa";

function Avaliacao({ livro }: { livro: LivroSalvo }) {
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const atualizar = usePerfil((s) => s.atualizar);
  const favoritos = usePerfil((s) => s.favoritos);
  const jaFavorito = favoritos.includes(livro.id);
  const [etapa, setEtapa] = useState(0);
  const [nota, setNota] = useState(livro.nota ?? 0);
  const [favoritoEditado, setFavorito] = useState<boolean>();
  const [selecionadas, setSelecionadas] = useState(livro.sensacoes ?? []);
  const [resenha, setResenha] = useState(livro.resenha ?? "");
  const [spoiler, setSpoiler] = useState(!!livro.resenhaSpoiler);
  const titulo = useRef<HTMLHeadingElement>(null);
  const favorito = favoritoEditado ?? jaFavorito;
  const livroHref = `/livro/${livro.id}`;

  useEffect(() => { titulo.current?.focus(); }, [etapa]);

  function alternarSensacao(opcao: string) {
    setSelecionadas((atuais) => {
      const iguais = (v: string) => v.toLocaleLowerCase("pt-BR") === opcao.toLocaleLowerCase("pt-BR");
      if (atuais.some(iguais)) return atuais.filter((v) => !iguais(v));
      return atuais.length < 3 ? [...atuais, opcao.toLocaleLowerCase("pt-BR")] : atuais;
    });
  }

  function concluir(incluirResenha: boolean) {
    const atual = livroNaEstante(usePerfil.getState().livros, livro);
    const dados: Partial<LivroSalvo> = {};
    if (nota !== (livro.nota ?? 0)) dados.nota = nota || undefined;
    if (selecionadas !== livro.sensacoes && (selecionadas.length || livro.sensacoes?.length)) {
      dados.sensacoes = selecionadas.length ? selecionadas : undefined;
    }
    if (incluirResenha) {
      if (resenha !== (livro.resenha ?? "")) dados.resenha = resenha.trim() || undefined;
      if (spoiler !== !!livro.resenhaSpoiler) dados.resenhaSpoiler = spoiler || undefined;
    }
    if (Object.keys(dados).length) {
      const agora = new Date().toISOString();
      if (atual) editarLivro(atual, { ...dados, fichaEm: atual.fichaEm ?? agora, fichaEditadaEm: agora });
      else {
        // avaliou um livro fora da estante: ele entra como lido (sem inventar a data) e a ficha não se perde
        pausarCelebracoes(true);
        try {
          editarLivro(
            { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa },
            { ...dados, status: "lido", paginas: livro.paginas, fichaEm: agora, fichaEditadaEm: agora },
          );
        } finally {
          setTimeout(() => pausarCelebracoes(false), 50);
        }
      }
    }
    if (favoritoEditado !== undefined && livroNaEstante(usePerfil.getState().livros, livro)) {
      const atuais = usePerfil.getState().favoritos;
      if (!favoritoEditado) atualizar({ favoritos: atuais.filter((id) => id !== livro.id) });
      else if (atuais.length < 6 && !atuais.includes(livro.id)) atualizar({ favoritos: [...atuais, livro.id] });
    }
    router.push(livroHref);
  }

  const opcoes = [
    ...sensacoes,
    ...selecionadas.filter((s) => !sensacoes.some((opcao) => opcao.toLocaleLowerCase("pt-BR") === s.toLocaleLowerCase("pt-BR"))),
  ];

  return (
    <AppShell aba="estantes">
      <main className="mx-auto w-full max-w-lg px-4 pt-5 pb-24 sm:px-6 lg:py-10">
        <div className="rounded-[28px] border border-linha bg-creme p-4 sm:p-6">
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 rounded-full ${i <= etapa ? "bg-bordo" : "bg-linha"}`} />)}
          </div>
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-3 text-sm text-tinta-suave">
            <span aria-live="polite">{etapa + 1} de 3</span>
            <div className="flex items-center gap-4">
              <Link href={livroHref} className="inline-flex min-h-11 items-center hover:underline">Fechar</Link>
              <button type="button" className="min-h-11 font-semibold hover:underline" onClick={() => etapa < 2 ? setEtapa(etapa + 1) : concluir(false)}>Pular</button>
            </div>
          </div>
          <div className="rounded-[24px_48px_24px_24px] bg-descoberta-suave p-5 text-center">
            {etapa < 2 ? <CapaAuto livro={livro} className="mx-auto mb-4 w-16 sm:w-20" /> : null}
            <h1 ref={titulo} tabIndex={-1} className="break-words font-revista text-[27px] leading-tight text-ameixa focus:outline-none">
              {etapa === 0 ? livro.titulo : etapa === 1 ? `Como foi ler ${livro.titulo}?` : "O que achou do livro?"}
            </h1>
            {etapa < 2 ? <p className="mt-1 text-sm text-descoberta-tinta">{etapa === 0 ? livro.autor : "Escolha até 3"}</p> : null}
          </div>

          {etapa === 0 ? (
            <div className="my-5 flex flex-col items-center gap-2">
              <EstrelasEscolha valor={nota} onMudar={setNota} rotulo="Nota da leitura" />
              {nota > 0 ? <button type="button" className="min-h-10 text-sm text-tinta-suave underline" onClick={() => setNota(0)}>Limpar nota</button> : null}
              <button type="button" aria-pressed={favorito} disabled={!favorito && favoritos.length >= 6} onClick={() => setFavorito(!favorito)} className={`${secundaria} disabled:opacity-50`}>
                {favorito ? "Nos favoritos" : "Favoritar"}
              </button>
              {!favorito && favoritos.length >= 6 ? <p className="text-xs text-tinta-suave">Você já tem 6 favoritos no perfil.</p> : null}
            </div>
          ) : etapa === 1 ? (
            <div className="my-5 flex flex-wrap justify-center gap-2">
              {opcoes.map((s) => {
                const marcada = selecionadas.some((v) => v.toLocaleLowerCase("pt-BR") === s.toLocaleLowerCase("pt-BR"));
                return <button type="button" key={s} aria-pressed={marcada} disabled={!marcada && selecionadas.length >= 3} onClick={() => alternarSensacao(s)} className={`${acoes} border ${marcada ? "border-diario bg-diario-suave text-diario-tinta" : "border-linha bg-creme-quente text-ameixa disabled:opacity-65"}`}>{s}</button>;
              })}
            </div>
          ) : (
            <div className="my-5 space-y-3">
              <textarea aria-label="Resenha opcional" value={resenha} onChange={(e) => setResenha(e.target.value)} placeholder="Escreva sua resenha" rows={5} className="w-full resize-y rounded-2xl border border-linha bg-creme-quente p-3 text-base text-ameixa focus-visible:outline-bordo" />
              <label className="flex min-h-11 items-center gap-2 text-sm text-ameixa">
                <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="size-4 accent-bordo" />
                Contém spoilers
              </label>
              <p className="text-xs text-tinta-suave">A resenha aparece no seu perfil e na página do livro. A atividade no feed segue suas <Link href="/configuracoes#publicacoes" className="font-semibold text-bordo underline">configurações de privacidade</Link>.</p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {etapa > 0 ? <button type="button" onClick={() => setEtapa(etapa - 1)} className={secundaria}>Voltar</button> : null}
            <button type="button" className={`${primaria} flex-1`} onClick={() => etapa < 2 ? setEtapa(etapa + 1) : concluir(true)}>
              {etapa < 2 ? "Continuar" : "Salvar avaliação"}
            </button>
          </div>
        </div>
      </main>
    </AppShell>
  );
}

export default function AvaliarPage() {
  const { id } = useParams<{ id: string }>();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  if (!hidratado) return <AppShell aba="estantes">{null}</AppShell>;
  const livro = infoDoLivro(id, livros, livroLembrado(id));
  if (!livro) notFound();
  return <Avaliacao key={id} livro={livro} />;
}
