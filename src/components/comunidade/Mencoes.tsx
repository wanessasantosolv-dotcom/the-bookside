"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buscarPessoas, type PessoaResumo } from "@/lib/social";

const MARCACAO = /(^|[^a-z0-9._@])(@[a-z0-9][a-z0-9._]{1,22}[a-z0-9])(?![a-z0-9_]|\.[a-z0-9])/gi;

export function TextoComMencoes({ texto }: { texto: string }) {
  const partes = [];
  let fim = 0;
  for (const m of texto.matchAll(MARCACAO)) {
    const inicio = (m.index ?? 0) + m[1].length;
    partes.push(texto.slice(fim, inicio));
    partes.push(<Link key={inicio} href={`/u/${encodeURIComponent(m[2].slice(1).toLowerCase())}`} className="font-semibold text-bordo hover:underline">{m[2]}</Link>);
    fim = inicio + m[2].length;
  }
  partes.push(texto.slice(fim));
  return <>{partes}</>;
}

export function CampoComMencoes({ value, onChange, placeholder, className, maxLength, rows = 2, id, acima = false, participantes }: {
  value: string; onChange: (v: string) => void; placeholder: string; className?: string; maxLength: number; rows?: number; id?: string; acima?: boolean; participantes?: PessoaResumo[];
}) {
  const campo = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState(value.length);
  const [fechado, setFechado] = useState(false);
  const [sugestoes, setSugestoes] = useState<PessoaResumo[]>([]);
  const trecho = value.slice(0, cursor);
  const busca = trecho.match(/(?:^|[^a-z0-9._@])@([a-z0-9._]{2,24})$/i)?.[1] ?? "";
  useEffect(() => {
    let ativo = true;
    setSugestoes([]);
    if (!busca || fechado) return;
    if (participantes) { setSugestoes(participantes.filter(p => p.usuario?.toLowerCase().includes(busca.toLowerCase()) || p.nome?.toLowerCase().includes(busca.toLowerCase())).filter(p => p.usuario).slice(0, 5)); return; }
    const timer = setTimeout(() => {
      void buscarPessoas(busca).then(p => { if (ativo) setSugestoes(p.filter(x => x.usuario).slice(0, 5)); }).catch(() => {});
    }, 180);
    return () => { ativo = false; clearTimeout(timer); };
  }, [busca, fechado, participantes]);
  function inserir(p: PessoaResumo) {
    if (!p.usuario) return;
    const inicio = cursor - busca.length - 1;
    const fim = cursor + (value.slice(cursor).match(/^[a-z0-9._]*/i)?.[0].length ?? 0);
    const prefixo = value.slice(0, inicio) + "@" + p.usuario + " ";
    const novo = prefixo + value.slice(fim);
    if (novo.length > maxLength) return;
    onChange(novo);
    setCursor(prefixo.length);
    setFechado(true);
    requestAnimationFrame(() => { campo.current?.focus(); campo.current?.setSelectionRange(prefixo.length, prefixo.length); });
  }
  return <div className="relative min-w-0 flex-1" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFechado(true); }}>
    <textarea id={id} ref={campo} value={value} rows={rows} maxLength={maxLength} aria-label={placeholder} placeholder={placeholder}
      className={`w-full ${className ?? ""}`}
      onChange={e => { onChange(e.target.value); setCursor(e.target.selectionStart); setFechado(false); }}
      onSelect={e => setCursor(e.currentTarget.selectionStart)}
      onKeyDown={e => { if (e.key === "Escape") setFechado(true); }}
      onFocus={() => setFechado(false)} />
    {!fechado && busca && sugestoes.length ? <div role="group" aria-label="pessoas para mencionar" className={`absolute z-30 w-full overflow-hidden rounded-xl border border-linha bg-creme shadow-lg ${acima ? "bottom-full mb-1" : "mt-1"}`}>
      {sugestoes.map(p => <button key={p.id} type="button" onMouseDown={e => e.preventDefault()} onClick={() => inserir(p)} className="block min-h-11 w-full border-b border-linha px-3 py-2 text-left last:border-0 hover:bg-creme-quente">
        <span className="block truncate text-sm font-semibold">{p.nome || p.usuario}</span>
        <span className="block truncate text-xs text-cinza">@{p.usuario}</span>
      </button>)}
    </div> : null}
  </div>;
}
