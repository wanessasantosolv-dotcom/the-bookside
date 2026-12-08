"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube, nomeCurto } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { marcarMarca, marcarProgresso } from "@/lib/clubes";

/** Quem acabou de entrar: dois passos curtos e pronto. */
export default function BemVindaPage() {
  const { clube, membros, lendo, jeito, eu } = useClube();
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [pagina, setPagina] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const outros = membros.filter((m) => m.usuario_id !== eu);
  const base = `/clubes/${clube.id}`;

  async function salvar(comecei: boolean) {
    if (!lendo) return router.replace(base);
    setOcupado(true);
    try {
      if (comecei && Number(pagina) > 0) await marcarMarca(lendo.id, "pagina", Number(pagina));
      else await marcarProgresso(lendo.id, "nao_comecei");
    } catch {
      /* segue: dá para marcar depois na tela do clube */
    }
    router.replace(base);
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-6 pt-6 pb-10 lg:pt-12">
      <div className="flex items-center gap-2" aria-label={`Passo ${passo} de 2`}>
        {[1, 2].map((n) => (
          <span key={n} className={`h-1 flex-1 rounded-full ${n <= passo ? "bg-bordo" : "bg-linha"}`} />
        ))}
      </div>

      {passo === 1 ? (
        <div className="mt-6">
          {clube.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={clube.capa} alt="" className="h-32 w-full rounded-2xl object-cover" />
          ) : null}
          <p className="mt-5 text-[13px] font-semibold text-cinza">Boas-vindas ao</p>
          <h1 className="font-revista text-[32px] leading-tight text-ameixa">{clube.nome}</h1>
          {outros.length ? (
            <div className="mt-3 flex items-center gap-3">
              <Avatares pessoas={outros.map((m) => m.pessoa)} max={5} tamanho={30} />
              <p className="text-[13px] text-cinza">
                {outros.length === 1 ? `${nomeCurto(outros[0].pessoa.nome) || "Uma pessoa"} já está aqui` : `${outros.length} pessoas já estão aqui`}
              </p>
            </div>
          ) : null}
          <div className="mt-6 rounded-2xl border border-linha bg-creme-quente p-5">
            {lendo ? (
              <div className="flex items-center gap-4">
                <CapaAuto livro={lendo.livro} className="h-24 w-16 flex-none rounded-[4px] shadow-sm" />
                <div>
                  <p className="text-[12px] font-semibold text-cinza">Lendo agora</p>
                  <p className="font-revista text-[22px] leading-tight text-ameixa">{lendo.livro.titulo}</p>
                  <p className="text-[13px] text-cinza">{lendo.livro.autor}</p>
                </div>
              </div>
            ) : (
              <p className="text-[14px] text-tinta">
                O clube está escolhendo a próxima leitura.{" "}
                {jeito === "votacao" ? "Você pode sugerir livros e votar." : jeito === "sorteio" ? "Você pode sugerir livros, e a roleta escolhe." : "Você pode sugerir livros."}
              </p>
            )}
          </div>
          <p className="mt-5 text-[13px] leading-relaxed text-cinza">
            Funciona assim: o clube escolhe um livro, todo mundo lê no seu ritmo, marca a página por onde anda, se encontra para conversar e dá uma nota no final.
          </p>
          <button type="button" onClick={() => (lendo ? setPasso(2) : router.replace(base))} className="mt-6 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme">
            {lendo ? "Continuar" : "Ir para o clube"}
          </button>
        </div>
      ) : (
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar(true);
          }}
        >
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">Em que página você está?</h1>
          <p className="mt-1 text-[14px] text-cinza">
            Assim o clube sabe por onde você anda, e a conversa esconde o que vem depois.
          </p>
          <label className="mt-6 flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente px-4">
            <span className="text-[14px] text-cinza">Página</span>
            <input
              autoFocus
              inputMode="numeric"
              value={pagina}
              onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              aria-label="Em que página você está"
              className="min-h-14 w-full bg-transparent text-[20px] font-semibold text-tinta outline-none"
            />
            {lendo?.livro.paginas ? <span className="flex-none text-[14px] text-cinza">de {lendo.livro.paginas}</span> : null}
          </label>
          <button type="submit" disabled={ocupado || !(Number(pagina) > 0)} className="mt-6 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
            Salvar e entrar
          </button>
          <button type="button" disabled={ocupado} onClick={() => salvar(false)} className="mt-2 min-h-12 w-full rounded-pill text-[15px] font-semibold text-bordo">
            Ainda não comecei
          </button>
          <Link href={base} className="sr-only">
            Ir para o clube
          </Link>
        </form>
      )}
    </div>
  );
}
