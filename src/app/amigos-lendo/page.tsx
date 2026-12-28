"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import { Voltar } from "@/components/Voltar";
import { lembrarLivros } from "@/lib/catalogo";
import { percentualDoLivro } from "@/lib/progresso-pessoal";
import { nomeDe, todasLeiturasDasAmigas, useConsulta, useMeuId } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Vazio } from "@/components/ui/Vazio";

/** quando a leitura mexeu por último, em palavras curtas */
function quando(l: { atualizadoEm?: string; iniciadoEm?: string; adicionadoEm?: string }) {
  const em = [l.atualizadoEm, l.iniciadoEm, l.adicionadoEm].filter(Boolean).sort().at(-1);
  if (!em) return "";
  const dias = Math.floor((Date.now() - Date.parse(em.length === 10 ? `${em}T12:00:00` : em)) / 86_400_000);
  return dias <= 0 ? "hoje" : dias === 1 ? "ontem" : dias < 7 ? `há ${dias} dias` : dias < 30 ? `há ${Math.floor(dias / 7)} sem.` : `há ${Math.floor(dias / 30)} meses`;
}

/** todos os livros que quem você segue está lendo agora, dos mais recentes */
export default function AmigosLendoPage() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const lista = await todasLeiturasDasAmigas();
    lembrarLivros(lista.map((x) => x.livro));
    return lista;
  }, [eu]);
  const lista = consulta.dados ?? [];

  return (
    <AppShell aba="inicio">
      <div className="flex-1 bg-creme">
        <div className="mx-auto max-w-[640px] px-5 pt-2 pb-16 text-ameixa">
          <Voltar padrao="/inicio" rotulo="início" className="inline-flex items-center" />
          <Titulo nivel="tela" className="mt-3">amigos lendo</Titulo>
          <p className="mt-1 text-[13.5px] text-cinza">tudo o que quem você segue está lendo agora, das leituras que mexeram por último.</p>

          {consulta.carregando && !lista.length ? (
            <Carregamento texto="buscando leituras…" className="mt-8 h-[160px]" />
          ) : consulta.erro ? (
            <p className="mt-8 text-[15px] text-cinza">não deu para carregar agora. tente de novo daqui a pouco.</p>
          ) : !lista.length ? (
            <Vazio gato="lendo" className="mt-4" titulo={<>ninguém lendo <em className="font-accent">agora</em></>} texto="siga mais gente para ver o que estão lendo.">
              <Link href="/buscar?ver=pessoas" className="inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">encontrar pessoas</Link>
            </Vazio>
          ) : (
            <ul className="mt-5 divide-y divide-linha">
              {lista.map(({ pessoa, livro }) => {
                const pct = percentualDoLivro(livro);
                const nome = nomeDe(pessoa);
                return (
                  <li key={`${pessoa.id}:${livro.id}`} className="flex items-center gap-4 py-3">
                    <Link href={`/livro/${encodeURIComponent(livro.id)}`} className="w-[52px] flex-none" aria-label={tituloLimpo(livro.titulo)}>
                      <CapaAuto livro={livro} className="w-full [&>span:last-child]:hidden" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/livro/${encodeURIComponent(livro.id)}`} className="block truncate text-[15.5px] font-semibold">{tituloLimpo(livro.titulo)}</Link>
                      {livro.autor ? <p className="truncate text-[13px] text-cinza">{livro.autor}</p> : null}
                      <Link href={pessoa.usuario ? `/u/${pessoa.usuario}` : "#"} className="mt-2 flex items-center gap-2 text-[13px]">
                        <Avatar pessoa={pessoa} tamanho={20} />
                        <span className="truncate font-semibold">{nome.split(" ")[0]}</span>
                        <span className="flex-none text-cinza">· {quando(livro)}</span>
                      </Link>
                      {pct !== null ? (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="h-1 flex-1 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, Math.round(pct))}%` }} /></span>
                          <span className="w-9 flex-none text-right text-[12px] text-cinza tabular-nums">{Math.round(pct)}%</span>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
