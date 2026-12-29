"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { ConviteInvalido, entrarNoClube } from "@/lib/clubes";
import { verConvite } from "@/lib/desafios";
import { entrarComCodigo } from "@/lib/lerjunto";

const OPCOES = [
  ["/co-read/novo", "ler com amigos", "o mesmo livro, cada um no seu ritmo"],
  ["/co-read/novo?publica=1", "abrir uma leitura pública", "qualquer pessoa pode entrar"],
  ["/clubes/novo", "criar um clube", "um grupo fixo, um livro por vez"],
  ["/desafios/novo", "criar um desafio", "uma meta para cumprir em grupo ou só"],
] as const;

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
      <ul className="mt-2">
        {OPCOES.map(([href, nome, texto]) => (
          <li key={href} className="border-b border-linha">
            <Link href={href} className="flex min-h-16 items-center justify-between gap-4 py-3">
              <span><b className="block text-[17px] font-semibold tracking-[-.02em] text-ameixa">{nome}</b><span className="text-[13px] text-cinza">{texto}</span></span>
              <span aria-hidden className="text-[17px] text-bordo">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <form onSubmit={entrar} className="pt-5">
        <label htmlFor="codigo-juntos" className="text-[15px] font-semibold text-ameixa">tem um código?</label>
        <div className="mt-2 flex gap-2">
          <input id="codigo-juntos" value={codigo} onChange={(e) => { setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)); setErro(""); }} autoCapitalize="characters" autoComplete="off" placeholder="ABC123" aria-describedby={erro ? "erro-codigo" : undefined} className="h-12 min-w-0 flex-1 rounded-full border border-campo bg-creme-quente px-5 text-[17px] tracking-[.15em] text-ameixa uppercase outline-none placeholder:text-cinza/60 focus:border-bordo" />
          <button type="submit" disabled={ocupado || codigo.length !== 6} className="h-12 flex-none rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-40">{ocupado ? "vendo…" : "entrar"}</button>
        </div>
        {erro ? <p id="erro-codigo" role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </form>
    </PainelContextual>
  );
}
