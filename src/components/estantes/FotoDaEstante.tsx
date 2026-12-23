"use client";

import { useRef, useState } from "react";
import { reduzirImagem } from "@/lib/imagem";
import { normalizar, type ItemImport } from "@/lib/importar";
import { supabase } from "@/lib/supabase";

type Achado = { chave: string; titulo: string; autor: string; marcado: boolean; lido: boolean };

const botao = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-40";

async function ler(arquivo: File, token: string) {
  // grande o bastante para as letras da lombada continuarem legíveis
  const imagem = await reduzirImagem(arquivo, 2000, 0.8);
  const r = await fetch("/api/ia/estante", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ imagem }) });
  if (!r.ok) throw new Error(r.status === 429 ? ({ ia: "cotaIA", "ia-dia": "cotaDia" }[r.headers.get("x-motivo") ?? ""] ?? "cota") : r.status === 503 ? "semIA" : "falha");
  return ((await r.json()) as { livros: { titulo: string; autor: string }[] }).livros;
}

const MENSAGEM: Record<string, string> = {
  cota: "Você já enviou 20 fotos na última hora. Tente de novo daqui a pouco.",
  cotaIA: "A leitura por foto está muito usada agora. Tente de novo em alguns minutos.",
  cotaDia: "A leitura por foto chegou ao limite de hoje. Tente de novo amanhã, ou cole a lista em “Planilha ou lista”.",
  semIA: "A leitura por foto ainda não está ligada neste app.",
  falha: "Não conseguimos ler a foto agora. Tente de novo.",
};

/** foto da estante → lista para conferir → entra pela importação, que acha capa e edição */
export function FotoDaEstante({ aoLer }: { aoLer: (itens: ItemImport[], arquivo: string, origem: string) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [achados, setAchados] = useState<Achado[]>([]);
  const [lendo, setLendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function fotografar(arquivo: File | undefined) {
    if (!arquivo) return;
    setLendo(true);
    setAviso(null);
    try {
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      if (!token) return setAviso("Entre na sua conta para usar a foto.");
      const livros = await ler(arquivo, token);
      if (!livros.length) return setAviso("Não deu para ler nenhum título. Chegue mais perto, com boa luz e as lombadas de frente.");
      // outra foto soma à lista, sem repetir
      setAchados((antes) => {
        const tem = new Set(antes.map((a) => a.chave));
        const novos: Achado[] = [];
        for (const l of livros) {
          const chave = normalizar(l.titulo);
          if (tem.has(chave)) continue;
          tem.add(chave);
          novos.push({ chave, ...l, marcado: true, lido: false });
        }
        return [...antes, ...novos];
      });
    } catch (e) {
      setAviso(MENSAGEM[(e as Error).message] ?? MENSAGEM.falha);
    } finally {
      setLendo(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  const mudar = (chave: string, dados: Partial<Achado>) => setAchados((antes) => antes.map((a) => (a.chave === chave ? { ...a, ...dados } : a)));
  const marcados = achados.filter((a) => a.marcado);

  return (
    <div>
      <input ref={entrada} type="file" hidden accept="image/*" onChange={(e) => fotografar(e.target.files?.[0])} />
      {!achados.length ? (
        <p className="text-[14px] leading-snug text-tinta-suave">Fotografe uma prateleira por vez, de perto e com boa luz. A gente lê os títulos e você confere antes de salvar.</p>
      ) : (
        <>
          <p className="text-[14px] font-semibold text-ameixa">
            {achados.length} {achados.length === 1 ? "livro encontrado" : "livros encontrados"}
          </p>
          <p className="mt-0.5 text-[13px] text-cinza">Desmarque o que veio errado e toque em “quero ler” nos que você já leu.</p>
          <ul className="mt-3 max-h-[340px] divide-y divide-linha overflow-y-auto rounded-[14px] bg-creme-quente">
            {achados.map((a) => (
              <li key={a.chave} className="flex items-center gap-2 pr-2">
                <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3">
                  <input type="checkbox" checked={a.marcado} onChange={(e) => mudar(a.chave, { marcado: e.target.checked })} className="size-5 flex-none accent-[var(--color-bordo)]" />
                  <span className="min-w-0">
                    <span className="block text-[14px] leading-tight font-semibold text-ameixa">{a.titulo}</span>
                    {a.autor ? <span className="block truncate text-[12px] text-cinza">{a.autor}</span> : null}
                  </span>
                </label>
                <button type="button" aria-pressed={a.lido} onClick={() => mudar(a.chave, { lido: !a.lido })} className={`min-h-11 flex-none rounded-full border px-3 text-[12px] font-semibold ${a.lido ? "border-bordo bg-bordo text-creme" : "border-linha text-cinza"}`}>
                  {a.lido ? "lido" : "quero ler"}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={!marcados.length || lendo}
            onClick={() => aoLer(marcados.map((a) => ({ titulo: a.titulo, autor: a.autor || undefined, estante: a.lido ? "lido" : "quero", formato: "fisico", tenho: true })), "livros físicos", "Foto da estante")}
            className={`mt-3 ${botao}`}
          >
            Continuar com {marcados.length} {marcados.length === 1 ? "livro" : "livros"}
          </button>
        </>
      )}
      <button type="button" disabled={lendo} onClick={() => entrada.current?.click()} className={achados.length ? "mt-2 min-h-11 w-full rounded-full border border-bordo text-[14px] font-semibold text-bordo disabled:opacity-40" : `mt-4 ${botao}`}>
        {lendo ? "Lendo a foto…" : achados.length ? "+ outra foto" : "Tirar ou escolher foto"}
      </button>
      <p aria-live="polite" className="sr-only">{lendo ? "Lendo a foto" : ""}</p>
      {aviso ? <p role="alert" className="mt-3 text-[13px] font-semibold text-erro">{aviso}</p> : null}
      <p className="mt-3 text-[12px] leading-snug text-cinza">A foto é enviada à IA do Google ou da Groq para ler os títulos, e o Google pode usá-la para melhorar os serviços dele. Enquadre só os livros. O Bookside não guarda a foto.</p>
    </div>
  );
}
