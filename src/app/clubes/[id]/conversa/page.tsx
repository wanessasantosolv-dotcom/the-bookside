"use client";

import { useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Mensagem } from "@/components/clube/Mensagem";
import { Titulo } from "@/components/ui/Titulo";
import { ehAviso } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

function Escrever({ aoPublicar }: { aoPublicar: () => void }) {
  const { clube, lendo, progresso, eu } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState(minha?.numero ? String(minha.numero) : "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function publicar() {
    if (!texto.trim()) return;
    setOcupado(true);
    setErro(false);
    try {
      const livro = lendo?.livro ?? { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" };
      const r = await publicarAtividade({ tipo: "clube", livro, texto: texto.trim(), pagina: lendo ? Number(pagina) || null : null, clube_id: clube.id, explicito: true });
      if (r === null) throw new Error();
      setTexto("");
      aoPublicar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="rounded-2xl border border-linha bg-creme-quente p-4">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={2}
        placeholder={lendo ? `O que você está achando de ${lendo.livro.titulo}?` : "Escreva para o clube"}
        aria-label="Mensagem para o clube"
        className="block w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-cinza/70"
      />
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-linha pt-3">
        {lendo ? (
          <label className="flex items-center gap-2 text-[12px] text-cinza">
            Fala até a pág.
            <input
              inputMode="numeric"
              value={pagina}
              onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
              placeholder="—"
              aria-label="Até que página a mensagem fala"
              className="min-h-9 w-16 rounded-lg border border-linha bg-creme px-2 text-center text-[14px] text-tinta"
            />
          </label>
        ) : (
          <span />
        )}
        <button type="button" disabled={ocupado || !texto.trim()} onClick={publicar} className="min-h-10 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
          {ocupado ? "Enviando…" : "Enviar"}
        </button>
      </div>
      {lendo ? <p className="mt-2 text-[11px] text-cinza">Quem ainda não chegou nessa página vê a mensagem escondida.</p> : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para enviar. Tente de novo.</p> : null}
    </div>
  );
}

export default function ConversaPage() {
  const { clube, lendo, livros, progresso, eu } = useClube();
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  // a conversa de um livro já lido fica guardada na página dele
  const guardadas = new Set(livros.filter((l) => l.estado === "lido" && l.livro.id !== lendo?.livro.id).map((l) => l.livro.id));
  const mensagens = lista.dados?.filter((a) => !ehAviso(a) && !guardadas.has(a.livro.id));
  const pagina = progresso.find((p) => p.usuario_id === eu)?.numero;
  return (
    <div className="mx-auto w-full max-w-[760px] px-6 pt-5 pb-8 lg:px-0">
      <Titulo nivel="tela" destaque={lendo?.livro.titulo} className="mb-3">{lendo ? `conversa sobre ${lendo.livro.titulo}` : "conversa do clube"}</Titulo>
      <Escrever aoPublicar={() => lista.recarregar()} />
      {mensagens?.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {mensagens.map((a) => (
            <Mensagem key={a.id} a={a} />
          ))}
        </ul>
      ) : mensagens ? (
        <p className="mt-8 text-center text-[14px] text-cinza">{!lendo ? "ninguém escreveu ainda." : pagina ? `o que você achou até a pág. ${pagina}?` : "o que você está achando do começo?"}</p>
      ) : lista.erro ? (
        <p className="mt-8 text-center text-[14px] text-cinza">Não deu para carregar a conversa.</p>
      ) : null}
    </div>
  );
}
