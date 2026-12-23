"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { usePerfil } from "@/lib/perfil-store";

export function Globo({ className = "size-6" }: { className?: string }) {
  return <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>;
}
export function Cadeado({ className = "size-6" }: { className?: string }) {
  return <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>;
}

/** dois cartões grandes: usados no cadastro */
export function CartoesQuemVe() {
  const soEu = usePerfil((s) => s.soEu === true);
  const atualizar = usePerfil((s) => s.atualizar);
  const cartao = (selecionado: boolean, fundo: string, tinta: string, onClick: () => void, icone: ReactNode, nome: string, texto: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={selecionado}
      onClick={onClick}
      style={{ background: fundo, color: tinta }}
      className={`relative block w-full overflow-hidden rounded-[26px] p-5 text-left transition-shadow ${selecionado ? "shadow-[0_0_0_3px_#75132c]" : "shadow-[inset_0_0_0_1.5px_#deded6]"}`}
    >
      <span aria-hidden className="absolute -right-10 -bottom-12 size-[150px] rounded-full bg-white/35" />
      <span aria-hidden className={`absolute top-4 right-4 grid size-[26px] place-items-center rounded-full text-[15px] font-extrabold ${selecionado ? "bg-bordo text-creme" : "border-[1.5px] border-linha"}`}>{selecionado ? "✓" : ""}</span>
      <span className="relative block">{icone}
        <span className="mt-3 block text-[26px] leading-[30px] font-medium tracking-[-.025em]">{nome}</span>
        <span className="mt-2 block max-w-[280px] text-[14px] leading-[21px]">{texto}</span>
      </span>
    </button>
  );
  return (
    <div role="radiogroup" aria-label="quem pode ver seu perfil" className="flex flex-col gap-3.5">
      {cartao(!soEu, "#f4bfcb", "#3b0716", () => atualizar({ soEu: false }), <Globo className="size-7 text-bordo" />, "aberto", "qualquer pessoa do bookside te encontra pelo nome ou @, vê suas estantes públicas e segue você.")}
      {cartao(soEu, "#dfe5f5", "#10203f", () => atualizar({ soEu: true }), <Cadeado className="size-7" />, "só eu", "ninguém te encontra nem vê seu perfil. você usa o bookside só pra você: estantes, foco e jornada.")}
    </div>
  );
}

/** seletor compacto aberto / só eu, com os controles finos embaixo: folha do perfil e configurações */
export function SeletorQuemVe({ children }: { children?: ReactNode }) {
  const soEu = usePerfil((s) => s.soEu === true);
  const atualizar = usePerfil((s) => s.atualizar);
  const op = (sel: boolean, rotulo: string, icone: ReactNode, valor: boolean) => (
    <button type="button" role="radio" aria-checked={sel} onClick={() => atualizar({ soEu: valor })}
      className={`flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] text-[14px] font-extrabold transition-colors ${sel ? "bg-bordo text-creme" : "text-ameixa"}`}>{icone}{rotulo}</button>
  );
  return (
    <div>
      <div role="radiogroup" aria-label="quem pode ver seu perfil" className="flex rounded-[18px] bg-[#ebeae3] p-1">
        {op(!soEu, "aberto", <Globo className="size-[18px]" />, false)}
        {op(soEu, "só eu", <Cadeado className="size-[18px]" />, true)}
      </div>
      <p className="mt-2.5 text-[13px] leading-5 text-cinza">
        {soEu ? "ninguém te encontra nem vê seu perfil. quem já te segue deixa de ver suas coisas, e você sai das buscas e da liga. se voltar pra aberto, tudo volta." : "qualquer pessoa do bookside te encontra, vê suas estantes públicas e segue você."}
      </p>
      {children ? <div className={`mt-4 transition-opacity ${soEu ? "pointer-events-none opacity-40" : ""}`} aria-disabled={soEu}>{children}</div> : null}
    </div>
  );
}

/** o selinho ao lado do @ do próprio perfil */
export function SelinhoQuemVe({ onClick }: { onClick: () => void }) {
  const soEu = usePerfil((s) => s.soEu === true);
  return (
    <button type="button" onClick={onClick} aria-label={soEu ? "só você vê seu perfil. mudar" : "seu perfil é aberto. mudar"}
      className={`mt-2 inline-flex h-8 items-center gap-1.5 rounded-full pr-3 pl-2.5 text-[13px] font-extrabold ${soEu ? "bg-bordo text-creme" : "bg-[#f4bfcb] text-[#3b0716]"}`}>
      {soEu ? <Cadeado className="size-4" /> : <Globo className="size-4 text-bordo" />}
      {soEu ? "só você vê" : "perfil aberto"}<span aria-hidden className="text-[15px] leading-none opacity-70">›</span>
    </button>
  );
}

/** a folha com o seletor e os controles finos (a mesma lógica das configurações) */
export function FolhaQuemVe({ aberta, onFechar, finos }: { aberta: boolean; onFechar: () => void; finos: ReactNode }) {
  const [saida, setSaida] = useState(false);
  if (!aberta) return null;
  const fechar = () => { setSaida(true); setTimeout(() => { setSaida(false); onFechar(); }, 160); };
  return (
    <div role="dialog" aria-modal="true" aria-label="quem vê seu perfil" className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" onKeyDown={(e) => { if (e.key === "Escape") fechar(); }}>
      <button type="button" aria-label="fechar" onClick={fechar} className={`absolute inset-0 bg-[#1b0a10]/45 transition-opacity ${saida ? "opacity-0" : "opacity-100"}`} />
      <div className={`relative max-h-[88dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[30px] bg-creme px-5.5 pt-3 pb-6 sm:rounded-[30px] ${saida ? "translate-y-4 opacity-0" : ""} transition-all duration-150`}>
        <span aria-hidden className="mx-auto block h-1 w-10 rounded-full bg-linha" />
        <h2 className="mt-4 mb-3.5 text-[26px] leading-[30px] font-medium tracking-[-.025em]">quem vê <em className="font-accent font-semibold text-bordo">seu perfil</em></h2>
        <SeletorQuemVe>{finos}</SeletorQuemVe>
        <button type="button" onClick={fechar} className="mt-5 flex h-[54px] w-full items-center justify-center rounded-full bg-bordo text-[15px] font-bold text-creme">pronto</button>
      </div>
    </div>
  );
}

function Chave({ ligado, onChange, titulo, texto }: { ligado: boolean; onChange: (v: boolean) => void; titulo: string; texto: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border-b border-linha py-3.5">
      <span className="min-w-0"><span className="block text-[14.5px] font-bold">{titulo}</span><span className="mt-0.5 block text-[12px] text-cinza">{texto}</span></span>
      <input type="checkbox" role="switch" checked={ligado} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={`relative h-[26px] w-11 flex-none rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-bordo ${ligado ? "bg-bordo" : "bg-[#d9d7cf]"}`}>
        <span className={`absolute top-[3px] size-5 rounded-full bg-creme shadow transition-all ${ligado ? "left-[21px]" : "left-[3px]"}`} />
      </span>
    </label>
  );
}

/** o que a pessoa ainda escolhe no modo aberto */
export function ControlesFinos() {
  const ligaPessoal = usePerfil((s) => s.ligaPessoal !== false);
  const caderno = usePerfil((s) => s.caderno);
  const proprias = usePerfil((s) => s.estantesProprias ?? []);
  const atualizar = usePerfil((s) => s.atualizar);
  const cadernoPublico = caderno?.publico !== false;
  const publicas = proprias.filter((e) => e.publica).length;
  return (
    <div>
      <p className="mb-1 text-[11px] font-extrabold tracking-[.06em] text-cinza">NO MODO ABERTO, VOCÊ AINDA ESCOLHE</p>
      <Chave ligado={cadernoPublico} onChange={(v) => atualizar({ caderno: { ...caderno, publico: v } })} titulo="caderninho" texto={cadernoPublico ? "público no seu perfil" : "só você vê"} />
      <Chave ligado={ligaPessoal} onChange={(v) => atualizar({ ligaPessoal: v })} titulo="liga dos clubes" texto={ligaPessoal ? "suas leituras contam na classificação" : "só contam as atividades feitas no clube"} />
      <Link href="/configuracoes/privacidade" className="flex items-center justify-between border-b border-linha py-3.5 text-[14.5px] font-bold">
        <span>estantes públicas<span className="mt-0.5 block text-[12px] font-normal text-cinza">{proprias.length ? `${publicas} de ${proprias.length} aparecem no perfil` : "lidos, lendo e quero ler aparecem"}</span></span>
        <span aria-hidden className="text-bordo">›</span>
      </Link>
    </div>
  );
}
