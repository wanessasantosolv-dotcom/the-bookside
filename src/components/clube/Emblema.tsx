import { useId } from "react";
import { pontosDaEstrela } from "@/lib/artes-clube";
import type { Emblema as TipoEmblema, Paleta, Simbolo } from "@/lib/identidade";

/**
 * O emblema do clube: forma + texto + símbolo, todo em SVG próprio (nada de
 * imagem gerada). As cores vêm da paleta do clube.
 */
const FURO = "var(--club-bg, #F9F5EE)";
const FORMAS: Record<TipoEmblema["formato"], (f: string, t: string, furo: string) => React.ReactNode> = {
  carimbo: (f, t) => (
    <>
      <circle cx="50" cy="50" r="48" fill={f} />
      <circle cx="50" cy="50" r="29" fill="none" stroke={t} strokeWidth=".9" opacity=".6" />
    </>
  ),
  cera: (f, t) => (
    <>
      <path d="M50 5c12-2 17 8 27 11s17 11 15 22 6 19-1 29-6 20-18 23-18 8-29 5-22-2-26-13S4 66 8 54 5 33 15 26s11-17 23-18c5-1 8-2 12-3z" fill={f} />
      <circle cx="50" cy="50" r="31" fill="none" stroke={t} strokeWidth="2.6" opacity=".4" />
    </>
  ),
  biblioteca: (f, t) => (
    <>
      <rect x="2" y="2" width="96" height="96" rx="14" fill={f} />
      <g transform="rotate(-6 50 50)" fill="none" stroke={t}>
        <rect x="9" y="24" width="82" height="52" rx="4" strokeWidth="1.8" />
        <path d="M9 39h82M9 62h82" strokeWidth=".8" />
      </g>
    </>
  ),
  ingresso: (f, t) => (
    <>
      <path d="M3 22h94v18a10 10 0 0 0 0 20v18H3V60a10 10 0 0 0 0-20z" fill={f} />
      <path d="M12 30h76v40H12z" fill="none" stroke={t} strokeWidth=".8" strokeDasharray="3 3" opacity=".7" />
    </>
  ),
  // a estrela da marca, com um contorno da cor da página para destacar em cima da capa
  estrela: (f) => <polygon points={pontosDaEstrela(50, 51, 46, 0.74)} fill={f} stroke="var(--club-bg, #F9F5EE)" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" />,
  circulo: (f, t) => (
    <>
      <circle cx="50" cy="50" r="48" fill={f} />
      <circle cx="50" cy="50" r="42" fill="none" stroke={t} strokeWidth="1.2" opacity=".55" />
    </>
  ),
  oval: (f, t) => (
    <>
      <ellipse cx="50" cy="50" rx="40" ry="48" fill={f} />
      <ellipse cx="50" cy="50" rx="34" ry="42" fill="none" stroke={t} strokeWidth="1.2" opacity=".55" />
    </>
  ),
  postal: (f, t, furo) => (
    <>
      <rect x="4" y="4" width="92" height="92" fill={f} />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} fill={furo}>
          <circle cx={9 + i * 10.25} cy="4" r="3" />
          <circle cx={9 + i * 10.25} cy="96" r="3" />
          <circle cx="4" cy={9 + i * 10.25} r="3" />
          <circle cx="96" cy={9 + i * 10.25} r="3" />
        </g>
      ))}
      <rect x="12" y="12" width="76" height="76" fill="none" stroke={t} strokeWidth="1.2" opacity=".55" />
    </>
  ),
  escudo: (f, t) => (
    <>
      <path d="M50 2 92 14v34c0 26-18 42-42 50C26 90 8 74 8 48V14z" fill={f} />
      <path d="M50 10 85 20v28c0 21-14 35-35 42C29 83 15 69 15 48V20z" fill="none" stroke={t} strokeWidth="1.2" opacity=".55" />
    </>
  ),
  exlibris: (f, t) => (
    <>
      <rect x="6" y="2" width="88" height="96" rx="3" fill={f} />
      <rect x="12" y="8" width="76" height="84" rx="2" fill="none" stroke={t} strokeWidth="1" opacity=".6" />
      <rect x="15" y="11" width="70" height="78" rx="1" fill="none" stroke={t} strokeWidth=".6" opacity=".45" />
      <text x="50" y="22" textAnchor="middle" fill={t} style={{ fontFamily: "var(--font-space-mono), monospace", fontSize: 6.5, letterSpacing: 1.5 }}>
        EX LIBRIS
      </text>
    </>
  ),
  arco: (f, t) => (
    <>
      <path d="M8 98V44a42 42 0 0 1 84 0v54z" fill={f} />
      <path d="M15 92V45a35 35 0 0 1 70 0v47" fill="none" stroke={t} strokeWidth="1.2" opacity=".55" />
    </>
  ),
  organico: (f, t) => (
    <>
      <path d="M52 3c20 1 40 14 43 36 4 25-11 52-37 57C30 101 6 84 4 58 2 30 25 2 52 3z" fill={f} />
      <path d="M52 11c16 1 32 12 35 29 3 20-9 42-30 46-22 4-42-10-44-31-1-22 17-45 39-44z" fill="none" stroke={t} strokeWidth="1.1" opacity=".5" />
    </>
  ),
};

export function IconeSimbolo({ s, cor, x = 50, y = 50, tamanho = 22 }: { s: Simbolo; cor: string; x?: number; y?: number; tamanho?: number }) {
  if (s === "nenhum") return null;
  const k = tamanho / 24;
  const p = { stroke: cor, strokeWidth: 1.9, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${x - tamanho / 2} ${y - tamanho / 2}) scale(${k})`}>
      {s === "livro-aberto" ? <path {...p} d="M12 6c-2-1.4-5-2-8-2v13c3 0 6 .6 8 2 2-1.4 5-2 8-2V4c-3 0-6 .6-8 2zm0 0v13" /> : null}
      {s === "livro" ? <path {...p} d="M6 3h11a1 1 0 0 1 1 1v16H7a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2zM5 18a2 2 0 0 1 2-2h11" /> : null}
      {s === "lua" ? <path {...p} d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5z" /> : null}
      {s === "sol" ? (
        <>
          <circle {...p} cx="12" cy="12" r="4" />
          <path {...p} d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
        </>
      ) : null}
      {s === "estrela" ? <path {...p} d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /> : null}
      {s === "flor" ? <path {...p} d="M12 21v-8M12 13c-3.6 0-5.2-3-5.2-7.2 2.3.4 3.6 1.5 5.2 3.7 1.6-2.2 2.9-3.3 5.2-3.7 0 4.2-1.6 7.2-5.2 7.2zM12 18c.9-2 2.9-2.6 5-2.4" /> : null}
      {s === "chave" ? (
        <>
          <circle {...p} cx="7.5" cy="12" r="3.5" />
          <path {...p} d="M11 12h10M17 12v3M20 12v2" />
        </>
      ) : null}
      {s === "olho" ? (
        <>
          <path {...p} d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" />
          <circle {...p} cx="12" cy="12" r="2.6" />
        </>
      ) : null}
      {s === "aspas" ? <path {...p} strokeWidth={2.2} d="M5 18c0-6 2-10 6-12M13 18c0-6 2-10 6-12" /> : null}
      {s === "marcador" ? <path {...p} d="M7 3h10v18l-5-4-5 4z" /> : null}
    </g>
  );
}

const TITULO = { fontFamily: "var(--club-heading-font, var(--font-fraunces))", fontStyle: "var(--club-heading-style, italic)" as React.CSSProperties["fontStyle"], fontWeight: 600 };
const MAQUINA = { fontFamily: "var(--font-space-mono), monospace", fontWeight: 700 };

/** a estrela de sete pontas da marca, a assinatura de todos os selos */
const Marca = ({ x = 50, y, r, cor }: { x?: number; y: number; r: number; cor: string }) => <polygon points={pontosDaEstrela(x, y, r)} fill={cor} />;

/** uma linha de texto que nunca passa da largura do selo */
function Linha({ y, tamanho, cabe, cor, children, estilo = TITULO }: { y: number; tamanho: number; cabe: number; cor: string; children: string; estilo?: React.CSSProperties }) {
  const aperta = children.length * tamanho * 0.55 > cabe;
  return (
    <text x="50" y={y} textAnchor="middle" fill={cor} textLength={aperta ? cabe : undefined} lengthAdjust="spacingAndGlyphs" style={{ ...estilo, fontSize: tamanho }}>
      {children}
    </text>
  );
}

/** o nome em duas linhas parecidas, para caber dentro do arco */
function emDuas(nome: string): [string, string] {
  const p = nome.split(/\s+/);
  if (p.length < 2) return [nome, ""];
  let corte = 1;
  while (corte < p.length - 1 && p.slice(0, corte + 1).join(" ").length <= nome.length / 2 + 1) corte++;
  return [p.slice(0, corte).join(" "), p.slice(corte).join(" ")];
}

export function Emblema({ e, paleta, nome, furo = FURO, tamanho = 64, className = "" }: { e: TipoEmblema; paleta: Paleta; nome?: string; furo?: string; tamanho?: number; className?: string }) {
  const volta = useId();
  const f = paleta[e.fundo];
  const t = paleta[e.tinta];
  const texto = e.texto.trim();
  const completo = (nome ?? "").trim().toLowerCase() || texto;
  const comSimbolo = e.simbolo !== "nenhum";
  const yTexto = comSimbolo ? 66 : e.formato === "exlibris" ? 60 : 57;
  const tamTexto = texto.length > 3 ? 15 : texto.length === 3 ? 19 : 24;
  const sigla = (y: number, tam: number) => (
    <text x="50" y={y} textAnchor="middle" fill={t} style={{ ...TITULO, fontSize: tam }}>{texto}</text>
  );

  let miolo: React.ReactNode;
  if (e.formato === "estrela") {
    miolo = (
      <>
        {texto ? sigla(texto.length > 3 ? 56 : 59, texto.length > 3 ? 14 : texto.length === 3 ? 18 : 24) : null}
      </>
    );
  } else if (e.formato === "carimbo") {
    let roda = completo.slice(0, 30).toUpperCase();
    while (roda.length < 14) roda += ` · ${completo.toUpperCase()}`;
    miolo = (
      <>
        {/* começa embaixo, deixando ali o lugar da estrela */}
        <path id={volta} d="M50 88a38 38 0 1 1 .1 0" fill="none" />
        <text fill={t} style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 9, fontWeight: 700 }}>
          <textPath href={`#${volta}`} startOffset="12" textLength="214">{roda}</textPath>
        </text>
        <Marca y={87} r={7} cor={t} />
        {sigla(58, texto.length > 3 ? 17 : texto.length === 3 ? 21 : 26)}
      </>
    );
  } else if (e.formato === "cera") {
    miolo = (
      <>
        <Marca y={32} r={7} cor={t} />
        {sigla(65, texto.length > 3 ? 18 : texto.length === 3 ? 22 : 28)}
      </>
    );
  } else if (e.formato === "biblioteca") {
    miolo = (
      <g transform="rotate(-6 50 50)">
        <Marca x={18} y={31.5} r={4.5} cor={t} />
        <Marca x={82} y={31.5} r={4.5} cor={t} />
        <Linha y={34.5} tamanho={8} cabe={54} cor={t} estilo={MAQUINA}>BIBLIOTECA</Linha>
        <Linha y={55} tamanho={12} cabe={76} cor={t} estilo={MAQUINA}>{completo.toUpperCase()}</Linha>
        <Linha y={72} tamanho={8} cabe={74} cor={t} estilo={MAQUINA}>{e.ano ? `DESDE ${e.ano}` : texto}</Linha>
      </g>
    );
  } else if (e.formato === "ingresso") {
    miolo = (
      <>
        <Marca y={40} r={6} cor={t} />
        <Linha y={58} tamanho={14} cabe={68} cor={t}>{completo}</Linha>
        <Linha y={67} tamanho={6} cabe={66} cor={t} estilo={MAQUINA}>ENTRADA DO CLUBE</Linha>
      </>
    );
  } else if (e.formato === "arco" && nome) {
    const [a, b] = emDuas(completo);
    miolo = (
      <>
        <Marca y={32} r={8} cor={t} />
        <Linha y={b ? 59 : 66} tamanho={17} cabe={58} cor={t}>{a}</Linha>
        {b ? <Linha y={77} tamanho={17} cabe={58} cor={t}>{b}</Linha> : null}
      </>
    );
  } else if (e.formato === "postal" && nome) {
    miolo = (
      <>
        <Marca y={26} r={7} cor={t} />
        {sigla(58, texto.length > 3 ? 20 : 26)}
        <Linha y={76} tamanho={9} cabe={66} cor={t}>{completo}</Linha>
      </>
    );
  } else {
    miolo = (
      <>
        {comSimbolo ? <IconeSimbolo s={e.simbolo} cor={t} x={50} y={texto ? 38 : 50} tamanho={texto ? 22 : 34} /> : null}
        {texto ? (
          <text x="50" y={yTexto} textAnchor="middle" fill={t} style={{ ...TITULO, fontSize: tamTexto, letterSpacing: texto.length > 2 ? 1 : 0 }}>
            {texto}
          </text>
        ) : null}
        {e.ano ? (
          <text x="50" y={e.formato === "escudo" ? 80 : 82} textAnchor="middle" fill={t} opacity=".8" style={{ fontFamily: "var(--font-space-mono), monospace", fontSize: 7, letterSpacing: 1.5 }}>
            EST. {e.ano}
          </text>
        ) : null}
      </>
    );
  }
  return (
    <svg viewBox="0 0 100 100" width={tamanho} height={tamanho} className={className} role="img" aria-label={`selo ${completo}`}>
      {FORMAS[e.formato](f, t, furo)}
      {miolo}
    </svg>
  );
}
