"use client";

import { useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import { marcaDe } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta, type Atividade } from "@/lib/social";

const quando = (iso: string) => {
  const d = new Date(iso);
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  return mesmoDia
    ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
};

/** movimentos automáticos (começou a leitura, marcou encontro…) aparecem como linhas discretas */
const ehEvento = (a: Atividade, texto: string) =>
  a.tipo !== "clube" || /^(começou a leitura|marcou um encontro|sorteou a próxima|abriu a votação)/i.test(texto);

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

function Mensagem({ a }: { a: Atividade }) {
  const { membros, progresso, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const pessoa = membros.find((m) => m.usuario_id === a.autor)?.pessoa ?? null;
  const nome = a.autor === eu ? "Você" : nomeCurto(pessoa?.nome) || "Alguém";
  const minha = progresso.find((p) => p.usuario_id === eu);
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const esconder = !!pagina && a.autor !== eu && minha?.status !== "terminei" && (minha?.numero ?? 0) < pagina;
  const [ver, setVer] = useState(false);

  if (ehEvento(a, texto))
    return (
      <li className="py-2 text-center text-[12px] text-cinza">
        {nome} {a.tipo === "ficha" ? `deu nota ${a.nota?.toLocaleString("pt-BR") ?? ""} ★ a ${a.livro.titulo}` : texto || a.livro.titulo} · {quando(a.criado_em)}
      </li>
    );
  return (
    <li className="flex gap-3 py-3">
      <Avatar pessoa={pessoa} tamanho={36} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px]">
          <b className="font-semibold text-tinta">{nome}</b>{" "}
          <span className="text-cinza">
            · {quando(a.criado_em)}
            {pagina ? ` · pág. ${pagina}` : ""}
          </span>
        </p>
        {esconder && !ver ? (
          <button type="button" onClick={() => setVer(true)} className="mt-1 rounded-xl bg-creme-quente px-3 py-2 text-left text-[13px] text-cinza">
            Fala da página {pagina}, e você ainda não chegou lá. <span className="font-semibold text-bordo">Ver mesmo assim</span>
          </button>
        ) : (
          <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-tinta">{texto}</p>
        )}
      </div>
    </li>
  );
}

export default function ConversaPage() {
  const { clube } = useClube();
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  return (
    <div className="mx-auto w-full max-w-[760px] px-6 pt-5 lg:px-0">
      <Escrever aoPublicar={() => lista.recarregar()} />
      {lista.dados?.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {lista.dados.map((a) => (
            <Mensagem key={a.id} a={a} />
          ))}
        </ul>
      ) : lista.dados ? (
        <p className="mt-8 text-center text-[14px] text-cinza">Ninguém escreveu ainda. Comece a conversa.</p>
      ) : lista.erro ? (
        <p className="mt-8 text-center text-[14px] text-cinza">Não deu para carregar a conversa.</p>
      ) : null}
    </div>
  );
}
