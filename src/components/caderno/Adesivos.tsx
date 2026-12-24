import type { CSSProperties } from "react";

/** adesivos de journal: recorte branco em volta, traço de caneta e um brilhinho */
export const ADESIVOS = [
  { id: "estrela", nome: "estrela", cor: "#FBDB91" },
  { id: "brilho", nome: "brilho", cor: "#F5A5C6" },
  { id: "coracao", nome: "coração", cor: "#F47861" },
  { id: "lua", nome: "lua", cor: "#FBDB91" },
  { id: "flor", nome: "margarida", cor: "#FEE8D6" },
  { id: "folha", nome: "folhinha", cor: "#9A8C41" },
  { id: "xicara", nome: "cafezinho", cor: "#99BFE4" },
  { id: "livro", nome: "livrinho", cor: "#711427" },
  { id: "marcador", nome: "marcador", cor: "#C77D7C" },
  { id: "clipe", nome: "clipe", cor: "#C17F41" },
] as const;
export type IdAdesivo = (typeof ADESIVOS)[number]["id"];

/** adesivos ilustrados: já vêm prontos, com o recorte branco, e não mudam de cor */
export const ADESIVOS_ILUSTRADOS: readonly { id: string; nome: string; arquivo: string }[] = [
  { id: "i-estrela-manteiga", nome: "estrela manteiga", arquivo: "/caderno/adesivos/estrela-manteiga.webp" },
  { id: "i-estrela-rosa", nome: "estrela rosa", arquivo: "/caderno/adesivos/estrela-rosa.webp" },
  { id: "i-estrela-azul", nome: "estrela azul", arquivo: "/caderno/adesivos/estrela-azul.webp" },
  { id: "i-estrela-cognac", nome: "estrela conhaque", arquivo: "/caderno/adesivos/estrela-cognac.webp" },
  { id: "i-estrela-vinho", nome: "estrela vinho", arquivo: "/caderno/adesivos/estrela-vinho.webp" },
  { id: "i-estrela-cadente", nome: "estrela cadente", arquivo: "/caderno/adesivos/estrela-cadente.webp" },
  { id: "i-brilho", nome: "brilho", arquivo: "/caderno/adesivos/brilho.webp" },
  { id: "i-coracao", nome: "coração", arquivo: "/caderno/adesivos/coracao.webp" },
  { id: "i-lua", nome: "lua", arquivo: "/caderno/adesivos/lua.webp" },
  { id: "i-margarida", nome: "margarida", arquivo: "/caderno/adesivos/margarida.webp" },
  { id: "i-folha", nome: "folha", arquivo: "/caderno/adesivos/folha.webp" },
  { id: "i-xicara", nome: "xícara", arquivo: "/caderno/adesivos/xicara.webp" },
  { id: "i-livro-aberto", nome: "livro aberto", arquivo: "/caderno/adesivos/livro-aberto.webp" },
  { id: "i-marcador", nome: "marcador", arquivo: "/caderno/adesivos/marcador.webp" },
  { id: "i-clipe", nome: "clipe", arquivo: "/caderno/adesivos/clipe.webp" },
  { id: "i-gato-curioso", nome: "gato curioso", arquivo: "/caderno/adesivos/gato-curioso.webp" },
  { id: "i-gato-feliz", nome: "gato feliz", arquivo: "/caderno/adesivos/gato-feliz.webp" },
  { id: "i-patinha", nome: "patinha", arquivo: "/caderno/adesivos/patinha.webp" },
  { id: "i-saturno", nome: "saturno", arquivo: "/caderno/adesivos/saturno.webp" },
  { id: "i-carta", nome: "carta", arquivo: "/caderno/adesivos/carta.webp" },
  { id: "i-lupa", nome: "lupa", arquivo: "/caderno/adesivos/lupa.webp" },
  { id: "i-chave", nome: "chave", arquivo: "/caderno/adesivos/chave.webp" },
  { id: "i-estrela-de-oito-pontas", nome: "estrela de oito pontas", arquivo: "/caderno/adesivos/estrela-de-oito-pontas.webp" },
  { id: "i-livros", nome: "livros", arquivo: "/caderno/adesivos/livros.webp" },
  { id: "i-presente", nome: "presente", arquivo: "/caderno/adesivos/presente.webp" },
];
export const adesivoIlustrado = (id?: string) => ADESIVOS_ILUSTRADOS.find((a) => a.id === id);

const TRACO = "#4a1020";
const BORDA = "#fffdf8";
const Brilho = ({ x, y, r = 2 }: { x: number; y: number; r?: number }) => <path d={`M${x} ${y - r * 2}l${r * 0.6} ${r * 1.4} ${r * 1.4} ${r * 0.6}-${r * 1.4} ${r * 0.6}-${r * 0.6} ${r * 1.4}-${r * 0.6}-${r * 1.4}-${r * 1.4}-${r * 0.6} ${r * 1.4}-${r * 0.6}z`} fill="#fffdf8" />;

function Corpo({ id, cor }: { id: IdAdesivo; cor: string }) {
  switch (id) {
    case "estrela": {
      const d = "M24 4.5l5.2 11 12 1.6-8.8 8.3 2.3 11.9L24 31.4l-10.7 5.9 2.3-11.9-8.8-8.3 12-1.6z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.3" strokeLinejoin="round" /><path d="M20 14l4-6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" /><circle cx="24" cy="21" r="1.2" fill={TRACO} opacity=".55" /></>;
    }
    case "brilho": {
      const d = "M24 3c1.6 11 4.2 14.4 15 16-10.8 1.6-13.4 5-15 16-1.6-11-4.2-14.4-15-16 10.8-1.6 13.4-5 15-16z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.3" strokeLinejoin="round" /><Brilho x={14} y={34} r={1.8} /><Brilho x={36} y={36} r={1.4} /></>;
    }
    case "coracao": {
      const d = "M24 40C8 29 5 21 8.5 14.5 12 9 20 9.5 24 16c4-6.500 12-7 15.5-1.500C43 21 40 29 24 40z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.3" strokeLinejoin="round" /><path d="M12.500 17c1-2.500 3.500-3.500 5.500-2.500" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" fill="none" opacity=".85" /></>;
    }
    case "lua": {
      const d = "M31 6A18 18 0 1 0 41 33 15 15 0 0 1 31 6z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.3" strokeLinejoin="round" /><circle cx="17" cy="27" r="2.200" fill="none" stroke={TRACO} strokeWidth="1" opacity=".5" /><circle cx="22" cy="16" r="1.200" fill={TRACO} opacity=".4" /><Brilho x={37} y={14} r={2} /></>;
    }
    case "flor": {
      const petalas = [0, 60, 120, 180, 240, 300].map((g) => <ellipse key={g} cx="24" cy="11.500" rx="5.500" ry="8" transform={`rotate(${g} 24 24)`} />);
      return <><g fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round">{petalas}<circle cx="24" cy="24" r="7" /></g><g fill={cor} stroke={TRACO} strokeWidth="1.200">{petalas}</g><circle cx="24" cy="24" r="6" fill="#FBDB91" stroke={TRACO} strokeWidth="1.200" /><circle cx="22" cy="22.500" r="1" fill={TRACO} opacity=".45" /><circle cx="26" cy="25" r="1" fill={TRACO} opacity=".45" /></>;
    }
    case "folha": {
      const d = "M8 40C6 22 18 6 40 6c1 22-10 36-30 34z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.300" strokeLinejoin="round" /><path d="M8 40C16 28 26 18 36 10M20 29l1-8M26 23l-1 8M30 18l1-6" stroke="#FEE8D6" strokeWidth="1.400" strokeLinecap="round" fill="none" /></>;
    }
    case "xicara": {
      const d = "M9 18h24v10c0 6-5 10-12 10s-12-4-12-10z";
      return <><g fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round"><path d={d} /><path d="M33 21h3a4.500 4.500 0 0 1 0 9h-3" fill="none" /><rect x="6" y="38" width="30" height="3" rx="1.500" /></g><path d="M33 21h3a4.500 4.500 0 0 1 0 9h-3" fill="none" stroke={TRACO} strokeWidth="1.500" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.300" strokeLinejoin="round" /><rect x="6" y="38" width="30" height="3" rx="1.500" fill="#FEE8D6" stroke={TRACO} strokeWidth="1.100" /><path d="M21 33c-5-3.500-5-6-2.500-7.500 1.500-1 3 0 2.500 1.500 .5-1.500 2-2.500 3.500-1.500 2.500 1.500 2.500 4-3.500 7.500z" fill="#fff" opacity=".85" /><path d="M16 14c-2-2 2-3 0-6M23 14c-2-2 2-3 0-6" stroke={TRACO} strokeWidth="1.200" strokeLinecap="round" fill="none" opacity=".6" /></>;
    }
    case "livro": {
      const d = "M4 12c7-3 14-3 20 1 6-4 13-4 20-1v25c-7-3-14-3-20 1-6-4-13-4-20-1z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.300" strokeLinejoin="round" /><path d="M24 13v25" stroke={TRACO} strokeWidth="1.200" /><path d="M9 19c4-1 8-1 11 1M9 25c4-1 8-1 11 1M28 20c3-2 7-2 11-1M28 26c3-2 7-2 11-1" stroke="#FEE8D6" strokeWidth="1.300" strokeLinecap="round" fill="none" /><path d="M33 4v13l3-2.500 3 2.500V6z" fill="#FBDB91" stroke={TRACO} strokeWidth="1.100" strokeLinejoin="round" /></>;
    }
    case "marcador": {
      const d = "M13 4h22v40l-11-9-11 9z";
      return <><path d={d} fill={BORDA} stroke={BORDA} strokeWidth="6" strokeLinejoin="round" /><path d={d} fill={cor} stroke={TRACO} strokeWidth="1.300" strokeLinejoin="round" /><path d="M17 8h14M17 12h14" stroke="#fff" strokeWidth="1.200" strokeDasharray="2 2" opacity=".8" /><path d="M24 19l2 4.200 4.500.6-3.300 3.100.8 4.500-4-2.200-4 2.200.8-4.500-3.300-3.100 4.500-.6z" fill="#FBDB91" stroke={TRACO} strokeWidth="1" strokeLinejoin="round" /></>;
    }
    case "clipe": {
      const d = "M30 8L14 24a6 6 0 0 0 8.500 8.500L38 17a9 9 0 0 0-12.700-12.700L10.500 19A12 12 0 0 0 27.500 36L33 30.500";
      return <><path d={d} fill="none" stroke={BORDA} strokeWidth="7.500" strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={cor} strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={TRACO} strokeWidth=".7" strokeLinecap="round" opacity=".5" /></>;
    }
  }
}

export function AdesivoJournal({ id, cor }: { id: string; cor?: string }) {
  const ilustrado = adesivoIlustrado(id);
  // eslint-disable-next-line @next/next/no-img-element
  if (ilustrado) return <img src={ilustrado.arquivo} alt="" width={512} height={512} draggable={false} className="pointer-events-none block h-auto w-full select-none" style={{ WebkitTouchCallout: "none", filter: "drop-shadow(0 .5px .8px #3a2a1866)" }} />;
  const item = ADESIVOS.find((a) => a.id === id) ?? ADESIVOS[0];
  return <svg viewBox="0 0 48 48" aria-hidden><Corpo id={item.id} cor={cor ?? item.cor} /></svg>;
}

const ESTRELAS = [["#FBDB91", "manteiga"], ["#F5A5C6", "rosa"], ["#99BFE4", "azul"], ["#c9973a", "dourada"], ["#75132c", "vinho"]] as const;

/** a cartela de adesivos, igual nas páginas e na capa */
export function CartelaAdesivos({ colar }: { colar: (c: { tipo: "estrela" | "adesivo"; cor: string; texto?: string }) => void }) {
  const grade = "grid w-full grid-cols-5 gap-3 lg:grid-cols-7";
  return (
    <div className="w-full">
      <div className={grade}>
        {ADESIVOS_ILUSTRADOS.map((a) => <button key={a.id} type="button" aria-label={`Colar ${a.nome}`} onClick={() => colar({ tipo: "adesivo", cor: "#75132c", texto: a.id })} className="block"><AdesivoJournal id={a.id} /></button>)}
      </div>
      <p className="mt-4 mb-2 text-[12px] text-cinza">de traço · dá para mudar a cor</p>
      <div className={grade}>
        {ESTRELAS.map(([cor, nome]) => <button key={cor} type="button" aria-label={`Colar estrela ${nome} de traço`} onClick={() => colar({ tipo: "estrela", cor })} className="block"><AdesivoJournal id="estrela" cor={cor} /></button>)}
        {ADESIVOS.map((a) => <button key={a.id} type="button" aria-label={`Colar ${a.nome} de traço`} onClick={() => colar({ tipo: "adesivo", cor: a.cor, texto: a.id })} className="block"><AdesivoJournal id={a.id} /></button>)}
      </div>
    </div>
  );
}

/** washi tape: papel colorido com trama e pontas recortadas */
export const WASHIS = [
  { id: "liso", nome: "lisa" },
  { id: "pontos", nome: "pontinhos" },
  { id: "listras", nome: "listras" },
  { id: "xadrez", nome: "xadrez" },
  { id: "flores", nome: "florzinhas" },
  { id: "estrelas", nome: "estrelinhas" },
] as const;
export const CORES_WASHI = ["#F5A5C6", "#99BFE4", "#FBDB91", "#DFDC51", "#C77D7C", "#F47861"];

export function washiFundo(padrao: string | undefined, cor: string): CSSProperties {
  const p = padrao ?? "liso";
  const b = "#ffffffaa";
  const imagem =
    p === "pontos" ? `radial-gradient(${b} 18%,transparent 20%)` :
    p === "listras" ? `repeating-linear-gradient(45deg,${b} 0 3px,transparent 3px 8px)` :
    p === "xadrez" ? `linear-gradient(90deg,#ffffff55 50%,transparent 50%),linear-gradient(#ffffff55 50%,transparent 50%)` :
    p === "flores" ? `radial-gradient(circle at 25% 50%,${b} 12%,transparent 14%),radial-gradient(circle at 75% 50%,#ffffff77 8%,transparent 10%)` :
    p === "estrelas" ? `radial-gradient(${b} 10%,transparent 12%),radial-gradient(#ffffff77 7%,transparent 9%)` :
    "repeating-linear-gradient(90deg,#fff3 0 2px,transparent 2px 6px)";
  const tam = p === "pontos" ? "9px 9px" : p === "xadrez" ? "10px 10px" : p === "flores" ? "16px 14px" : p === "estrelas" ? "11px 11px,17px 17px" : undefined;
  return { backgroundColor: cor, backgroundImage: imagem, backgroundSize: tam };
}
