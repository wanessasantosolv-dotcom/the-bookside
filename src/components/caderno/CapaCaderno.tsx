"use client";

import type { CSSProperties } from "react";
import { Alcas, ItemColado } from "@/components/caderno/Folha";
import { capaDe, type CapaCaderno, type Colado, type PreferenciasCaderno } from "@/lib/caderno";
import css from "./caderno.module.css";

const padraoCapa = (e?: PreferenciasCaderno["estampa"]) => {
  const desenho=e==="estrelas"?'<path d="M16 4l2.8 8.2L27 15l-8.2 2.8L16 26l-2.8-8.2L5 15l8.2-2.8z" fill="#f1dfa0"/><path d="M34 30l1.4 4.6L40 36l-4.6 1.4L34 42l-1.4-4.6L28 36l4.6-1.4z" fill="#f1dfa0"/>':e==="flores"?'<g fill="#ecaabb"><ellipse cx="15" cy="8" rx="4" ry="6"/><ellipse cx="22" cy="15" rx="6" ry="4"/><ellipse cx="15" cy="22" rx="4" ry="6"/><ellipse cx="8" cy="15" rx="6" ry="4"/></g><circle cx="15" cy="15" r="3.5" fill="#f1dfa0"/><path d="M29 34q-8-12-13-3 6 6 13 3m0 0q9-11 13-3-6 7-13 3" fill="#a9b593"/>':e==="bolinhas"?'<circle cx="12" cy="12" r="5" fill="#ffffff" fill-opacity=".55"/><circle cx="35" cy="35" r="5" fill="#ffffff" fill-opacity=".55"/>':e==="noite"?'<circle cx="8" cy="10" r="1.6" fill="#f1dfa0"/><circle cx="30" cy="22" r="1.2" fill="#f1dfa0"/><circle cx="18" cy="38" r="1.4" fill="#f1dfa0"/><circle cx="40" cy="6" r="1" fill="#f1dfa0"/>':"";
  return desenho?'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 46 46">'+desenho+'</svg>')+'")':null;
};
export const pano = (c: CapaCaderno, e?: PreferenciasCaderno["estampa"]): CSSProperties => {
  const desenho=padraoCapa(e);
  const tecido="url(/caderno/pano.webp)";
  if(e==="listras")return {backgroundColor:c.fundo,backgroundImage:"repeating-linear-gradient(90deg,#ffffff38 0 9px,transparent 9px 18px),"+tecido,backgroundBlendMode:"normal,soft-light"};
  if(e==="aquarela")return {backgroundColor:c.fundo,backgroundImage:"linear-gradient(160deg,#f5a5c6cc,#fbdb91aa 55%,#99bfe4cc),"+tecido,backgroundBlendMode:"normal,soft-light"};
  return {backgroundColor:c.fundo,backgroundImage:desenho?desenho+","+tecido:e==="quadriculada"?"repeating-linear-gradient(90deg,#ffffff30 0 12px,transparent 12px 24px),repeating-linear-gradient(0deg,#ffffff30 0 12px,transparent 12px 24px),"+tecido:tecido,backgroundBlendMode:desenho?"normal,soft-light":e==="quadriculada"?"normal,normal,soft-light":"soft-light",backgroundSize:desenho?"46px 46px,auto":undefined};
};
/** a capa: foto da galeria, se houver, senão cor e estampa */
export const panoCapa = (p: PreferenciasCaderno, c: CapaCaderno = capaDe(p.capa)): CSSProperties =>
  p.capaImagem ? { backgroundColor: c.fundo, backgroundImage: `url("${p.capaImagem}")`, backgroundSize: "cover", backgroundPosition: "center" } : pano(c, p.estampa);
const TAMANHO_NA_CAPA: Record<Colado["tipo"], number> = { estrela: 20, adesivo: 22, fita: 44, bilhete: 38, simbolo: 18, foto: 46, texto: 54 };
/** o que foi colado por cima da capa; `sel` só existe na tela de edição */
export function ItensCapa({ itens, sel }: { itens?: Colado[]; sel?: string | null }) {
  return (
    <>
      {(Array.isArray(itens) ? itens.filter(c => c && typeof c.id === "string") : []).map((c) => (
        <div key={c.id} data-colado={c.id} data-r={c.r} className={css.colado} style={{ left: `${c.x}%`, top: `${c.y}%`, rotate: `${c.r}deg`, width: `${c.tamanho ?? TAMANHO_NA_CAPA[c.tipo]}cqw`, containerType: c.tipo === "texto" || c.tipo === "bilhete" ? "inline-size" : undefined, zIndex: sel === c.id ? 6 : 4 }}>
          <ItemColado c={c} editando={sel !== undefined} />
          {sel === c.id ? <Alcas /> : null}
        </div>
      ))}
    </>
  );
}
export const ETIQUETA_COR = { creme: ["#f9f6ee", "#75132c"], rosa: ["#f6d2de", "#5c1330"], manteiga: ["#fbe9b0", "#5a3a12"], azul: ["#d3dcf2", "#25305a"], vinho: ["#75132c", "#fbeedd"] } as const;
export const ETIQUETA_LETRA = { serifa: "var(--font-fraunces), Georgia, serif", manuscrita: "var(--mao), cursive", moderna: "var(--font-manrope), sans-serif" } as const;
const ETIQUETA_LUGAR = { cima: "14%", meio: "30%", baixo: "52%" } as const;
export const textoEtiqueta = (prefs: PreferenciasCaderno, ano: string) => ({ nome: (typeof prefs.nome === "string" && prefs.nome.trim()) || "caderno de leitura", sub: prefs.semSubtitulo ? "" : (typeof prefs.subtitulo === "string" && prefs.subtitulo.trim()) || ano });
export function estiloEtiqueta(prefs: PreferenciasCaderno): CSSProperties {
  const e = prefs.etiqueta ?? {};
  const [fundo, cor] = ETIQUETA_COR[e.cor ?? "creme"] ?? ETIQUETA_COR.creme;
  return { background: fundo, color: cor, fontFamily: ETIQUETA_LETRA[e.letra ?? "serifa"], top: ETIQUETA_LUGAR[e.lugar ?? "meio"] };
}


/** Miniatura fiel da capa, usada nos perfis. Não contém controles de edição. */
export function MiniaturaCaderno({ prefs, ano }: { prefs: PreferenciasCaderno; ano: string }) {
  const texto = textoEtiqueta(prefs, ano);
  return (
    <div aria-hidden className="relative aspect-[.68] w-full overflow-hidden rounded-[3px_8px_8px_3px] shadow-[0_6px_10px_#0004,inset_3px_0_0_#0003]" style={{ ...panoCapa(prefs), containerType: "inline-size" }}>
      <span className="absolute inset-y-0 right-[9%] w-[3.2%] bg-[#2b1a2b] shadow-[0_0_0_1px_#0003]" />
      <span className="absolute left-[14%] right-[20%] -rotate-1 px-[3cqw] py-[7cqw] text-center text-[7cqw] leading-tight shadow-[0_2px_4px_#0003]" style={estiloEtiqueta(prefs)}>
        <span className="line-clamp-3 [overflow-wrap:anywhere]">{texto.nome}</span>
        {texto.sub ? <small className="mt-[3cqw] block truncate text-[5cqw]">{texto.sub}</small> : null}
      </span>
      <ItensCapa itens={prefs.capaItens} />
    </div>
  );
}
