"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CartaoRetro } from "@/components/retrospectiva/CartaoRetro";
import { MetaDoAno } from "./MetaDoAno";
import { usePreparoDoAno } from "@/lib/anos-de-publicacao";
import { concluidasNoAno } from "@/lib/leituras";
import { livrosDoMes } from "@/lib/journal";
import { mesDoReview } from "@/lib/numeros";
import { unirDescubraFechados } from "@/lib/descubra-fechados";
import { usePerfil } from "@/lib/perfil-store";
import { usePassos } from "@/lib/primeiros-passos";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const Fechar = ({ rotulo, aoFechar, className = "" }: { rotulo: string; aoFechar: () => void; className?: string }) => (
  <button type="button" aria-label={rotulo} onClick={aoFechar} className={`grid size-11 flex-none place-items-center text-lg ${className}`}>×</button>
);

/**
 * Abaixo da leitura, um aviso por vez: a retrospectiva do ano (em dezembro e janeiro; depois
 * mora na jornada), a do mês, a meta do ano novo e o perfil.
 * Fechar, ou abrir a retrospectiva, passa a vez para o próximo.
 */
export function AvisoDoInicio({ className = "" }: { className?: string }) {
  const agora = new Date();
  const email = usePerfil((s) => s.email);
  const livros = usePerfil((s) => s.livros);

  // ── retrospectiva
  const ano = agora.getMonth() === 11 ? agora.getFullYear() : agora.getMonth() === 0 ? agora.getFullYear() - 1 : null;
  const preparo = usePreparoDoAno(ano ?? agora.getFullYear(), ano !== null);
  const doAno = ano !== null && preparo.pronto ? concluidasNoAno(livros, ano) : [];
  const review = mesDoReview(agora);
  const retros = [
    ...(doAno.length ? [{ chave: `${ano}`, periodo: `${ano}` }] : []),
    ...(review ? [{ chave: `${review.ano}-${String(review.mes + 1).padStart(2, "0")}`, periodo: MESES[review.mes] }] : []),
  ].map((r) => ({ ...r, guardado: `bookside-aviso-retro-${email}-${r.chave}` }));

  // ── meta do ano novo (a segunda quinzena de dezembro e os primeiros dias de janeiro)
  const meta = usePerfil((s) => s.meta);
  const metasPorAno = usePerfil((s) => s.metasPorAno);
  const dezembro = agora.getMonth() === 11 && agora.getDate() >= 15;
  const janeiro = agora.getMonth() === 0 && agora.getDate() <= 20;
  const alvo = dezembro ? agora.getFullYear() + 1 : agora.getFullYear();
  const chaveMeta = `bookside-meta-card-${email}-${alvo}-${dezembro ? "antes" : "virada"}`;
  const [metaAberta, setMetaAberta] = useState(false);

  // ── perfil
  const { passos, feitos, pronto } = usePassos();
  const atualizar = usePerfil((s) => s.atualizar);

  /** o que já foi aberto ou fechado neste aparelho; null até ler, para nada piscar */
  const [vistos, setVistos] = useState<string[] | null>(null);
  // fica também na conta: fechou uma vez, não volta em nenhum aparelho
  const fechados = usePerfil((s) => s.descubraFechados);
  const chaves = [...retros.map((r) => r.guardado), chaveMeta];
  const lista = chaves.join("|");
  useEffect(() => {
    setVistos(lista.split("|").filter((c) => { try { return !!c && !!localStorage.getItem(c); } catch { return false; } }));
  }, [lista]);
  if (!email || !vistos) return null;
  const naConta = (c: string) => c.replace(`-${email}-`, "-").toLowerCase();
  const marcar = (c: string) => { try { localStorage.setItem(c, "1"); } catch {} setVistos([...vistos, c]); atualizar({ descubraFechados: unirDescubraFechados(fechados, [naConta(c)]) }); };
  const jaVisto = (c: string) => vistos.includes(c) || !!fechados?.includes(naConta(c));

  const retro = retros.find((r) => !jaVisto(r.guardado));
  if (retro) {
    const lidos = retro.chave.length === 4 ? doAno : livrosDoMes(livros, retro.chave);
    return <CartaoRetro href={`/retrospectivas/${retro.chave}`} periodo={retro.periodo} livros={[...lidos].sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))} aoAbrir={() => marcar(retro.guardado)} aoFechar={() => marcar(retro.guardado)} className={className} />;
  }

  const escolhida = metasPorAno?.[alvo];
  if ((dezembro || janeiro) && escolhida === undefined && !(janeiro && meta != null) && !jaVisto(chaveMeta)) {
    if (metaAberta) return <div className={className}><MetaDoAno aoFechar={() => marcar(chaveMeta)} /></div>;
    return (
      <div className={`flex items-center rounded-[16px] bg-manteiga text-[#3b2a2f] ${className}`}>
        <button type="button" aria-expanded={false} onClick={() => setMetaAberta(true)} className="flex min-h-[58px] min-w-0 flex-1 items-center gap-3 px-4 text-left text-[15px] font-bold">
          <span className="min-w-0 flex-1">{dezembro ? `definir a meta de ${alvo}` : `${alvo} está sem meta`}</span>
          <span aria-hidden className="text-[20px]">›</span>
        </button>
        <Fechar rotulo="Fechar o aviso da meta" aoFechar={() => marcar(chaveMeta)} />
      </div>
    );
  }

  if (!pronto) return null;
  return (
    <div className={`flex items-center rounded-[16px] bg-[#FBE7B0] text-[#711427] ${className}`}>
      <Link href="/primeiros-passos" className="flex min-h-[58px] min-w-0 flex-1 items-center gap-3 px-4 text-[15px] font-bold">
        <span className="min-w-0 flex-1 truncate">complete seu perfil <span className="font-medium">· {feitos} de {passos.length}</span></span>
        <span aria-hidden className="text-[20px]">›</span>
      </Link>
      <Fechar rotulo="Dispensar lembrete de completar perfil" aoFechar={() => atualizar({ primeirosPassosDispensados: true })} />
    </div>
  );
}
