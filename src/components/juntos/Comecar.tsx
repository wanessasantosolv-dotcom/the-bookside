"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import lavado from "@/components/ui/Lavado.module.css";
import { ConviteInvalido, entrarNoClube } from "@/lib/clubes";
import { verConvite } from "@/lib/desafios";
import { entrarComCodigo } from "@/lib/lerjunto";

const OPCOES = [
  { href: "/co-read/novo", nome: "ler com amigos", texto: "o mesmo livro, cada um no seu ritmo", fundo: lavado.laranja, capas: ["hamnet--maggie-o-farrell", "stoner--john-williams"] },
  { href: "/co-read/novo?publica=1", nome: "leitura aberta", texto: "entra quem quiser", fundo: lavado.azul, capas: ["o-cacador-de-pipas--khaled-hosseini", "viver--yu-hua", "piranesi--susanna-clarke"] },
  { href: "/clubes/novo", nome: "um clube", texto: "um grupo fixo, um livro por vez", fundo: lavado.amarelo, capas: ["lendas-lattes--travis-baldree", "kitchen--banana-yoshimoto"] },
  { href: "/desafios/novo", nome: "um desafio", texto: "uma meta para cumprir só ou em grupo", fundo: lavado.rosa, capas: ["hibisco-roxo--chimamanda-ngozi-adichie", "rebecca--daphne-du-maurier"] },
];

/** Tudo o que se começa em juntos, num lugar só; o código serve para leitura, clube ou desafio. */
export function Comecar({ aoFechar }: { aoFechar: () => void }) {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (ocupado || codigo.length !== 6) return;
    setOcupado(true);
    setErro("");
    const ir = (href: string) => { aoFechar(); router.push(href); };
    let falhou = false;
    // o desafio mostra as regras antes de entrar; leitura e clube já valem como aceitar o convite
    try { if (await verConvite(codigo)) return ir(`/juntos?ver=desafios&codigo=${codigo}`); } catch { falhou = true; }
    try { const id = await entrarComCodigo(codigo); if (id) return ir(`/co-read/${id}`); } catch { falhou = true; }
    try { const id = await entrarNoClube(codigo); if (id) return ir(`/clubes/${id}/bem-vinda`); } catch (x) {
      if (x instanceof ConviteInvalido) { setErro(x.message); setOcupado(false); return; }
      falhou = true;
    }
    setErro(falhou ? "não deu para conferir agora. tente de novo." : "não achamos esse código. confira com quem te convidou.");
    setOcupado(false);
  }

  return (
    <PainelContextual fecharFora titulo="o que vamos começar?" aoFechar={aoFechar}>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {OPCOES.map((o) => (
          <li key={o.href} className="min-w-0">
            <Link href={o.href} className={`${o.fundo} flex h-full min-h-[172px] flex-col rounded-[26px] p-4 transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none`}>
              <b className="text-[17px] leading-tight font-semibold tracking-tight">{o.nome}</b>
              <span className="mt-1 text-[13px] leading-snug">{o.texto}</span>
              <span aria-hidden className="mt-auto flex pt-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {o.capas.map((c, i) => <img key={c} src={`/capas-semana/${c}.webp`} alt="" loading="lazy" decoding="async" style={{ zIndex: 3 - i }} className={`relative aspect-[2/3] w-10 rounded-[4px] object-cover shadow-[0_8px_14px_-8px_rgba(30,5,15,.6)] ${i ? "-ml-3.5" : ""}`} />)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <form onSubmit={entrar} className="pt-4">
        <div className="flex items-center gap-2 rounded-full bg-papel p-1.5 pl-5 focus-within:outline-2 focus-within:outline-bordo">
          <input id="codigo-juntos" value={codigo} onChange={(e) => { setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)); setErro(""); }} autoCapitalize="characters" autoComplete="off" placeholder="recebi um código" aria-label="código do convite" aria-describedby={erro ? "erro-codigo" : undefined} className={`h-11 min-w-0 flex-1 bg-transparent text-[16px] text-texto-post !outline-none placeholder:text-cinza ${codigo ? "font-semibold tracking-[.15em]" : ""}`} />
          <button type="submit" aria-label="entrar com o código" disabled={ocupado || codigo.length !== 6} className={`grid size-11 flex-none place-items-center rounded-full transition-colors ${codigo.length === 6 ? "bg-bordo text-creme" : "bg-creme-quente text-cinza"}`}><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg></button>
        </div>
        {erro ? <p id="erro-codigo" role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </form>
    </PainelContextual>
  );
}
