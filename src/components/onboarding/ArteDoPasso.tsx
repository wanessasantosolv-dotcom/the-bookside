import type { ReactNode } from "react";

export type TipoArte = "perfil" | "detalhe" | "foto" | "objetivo" | "gostos" | "gente" | "frase";

const atraso = (n: number) => ({ animationDelay: `${n * 120}ms` });
const Brilho = ({ x, y, n = 0, c = "#FBDB91" }: { x: string; y: string; n?: number; c?: string }) => (
  <span aria-hidden className="absolute animate-[brilha_2.8s_ease-in-out_infinite] text-[13px]" style={{ left: x, top: y, color: c, animationDelay: `${n * 0.5}s` }}>✦</span>
);

const FAIXAS: Record<TipoArte, { fundo: string; arte: ReactNode }> = {
  perfil: {
    fundo: "#75132C",
    arte: (
      <>
        <Brilho x="12%" y="18%" /><Brilho x="86%" y="22%" n={1} /><Brilho x="70%" y="74%" n={2} />
        <span className="animate-[pop_.6s_both] grid size-[72px] place-items-center rounded-full bg-creme font-revista text-[34px] text-bordo shadow-[0_8px_16px_-6px_rgba(0,0,0,.5)]">a</span>
        <span className="absolute top-[22px] right-[16%] -rotate-6 animate-[pop_.5s_.3s_both] rounded-full bg-manteiga px-3 py-1 text-[12px] font-bold text-[#3B0716]">@seu.nome</span>
        <span className="absolute bottom-[20px] left-[14%] rotate-3 animate-[pop_.5s_.5s_both] rounded-full bg-[#F2B8C6] px-3 py-1 text-[12px] font-bold text-[#75132C]">leitora</span>
      </>
    ),
  },
  detalhe: {
    fundo: "#FBDB91",
    arte: (
      <>
        <Brilho x="10%" y="20%" c="#75132C" /><Brilho x="88%" y="64%" n={1} c="#75132C" />
        <svg aria-hidden viewBox="0 0 120 96" className="animate-[pop_.6s_both] h-[92px] w-[118px]">
          <path d="M60 4c4 6 5 10 0 15-5-5-4-9 0-15z" fill="#F47861" />
          <rect x="58" y="18" width="4" height="14" rx="1.5" fill="#75132C" />
          <rect x="26" y="62" width="68" height="16" rx="4" fill="#75132C" />
          <rect x="34" y="46" width="52" height="16" rx="4" fill="#C77D7C" />
          <rect x="42" y="32" width="36" height="14" rx="3" fill="#99BFE4" />
          <path d="M26 70h68M34 54h52M42 39h36" stroke="#FEE8D6" strokeWidth="2" strokeDasharray="3 4" />
          <rect x="18" y="78" width="84" height="6" rx="3" fill="#4B1623" />
        </svg>
        {[["#C94F6D", "22%", "70%"], ["#6C8FC9", "74%", "20%"], ["#8A5CB0", "78%", "70%"]].map(([c, x, y], k) => <i key={x} aria-hidden className="absolute size-3 animate-[flutua_2.4s_ease-in-out_infinite] rounded-full" style={{ left: x, top: y, background: c, ...atraso(k) }} />)}
      </>
    ),
  },
  foto: {
    fundo: "#F2B8C6",
    arte: (
      <>
        <Brilho x="14%" y="22%" c="#75132C" /><Brilho x="84%" y="70%" n={1} c="#75132C" />
        <span className="absolute top-3 h-3.5 w-16 -rotate-3 bg-[#FBDB91]/90" />
        <span className="animate-[pop_.6s_both] -rotate-3 bg-white p-2 pb-6 shadow-[0_10px_18px_-8px_rgba(80,10,30,.6)]">
          <i className="grid h-[58px] w-[74px] place-items-center rounded-[3px] bg-[#75132C] text-[22px] text-[#FBDB91]">✦</i>
        </span>
      </>
    ),
  },
  objetivo: {
    fundo: "#C9D0EE",
    arte: (
      <>
        <Brilho x="12%" y="20%" c="#1B2557" /><Brilho x="88%" y="30%" n={1} c="#1B2557" />
        <span className="flex h-[78px] items-end gap-1.5 border-b-[7px] border-[#C98A5E] px-2">
          {[["#C94F6D", 46], ["#F2C14E", 62], ["#6C8FC9", 52], ["#8A5CB0", 70], ["#52664e", 56], ["#C07A4C", 48]].map(([c, h], k) => <i key={c as string} className="w-[18px] origin-bottom animate-[altura_.7s_ease-out_both] rounded-t-[3px]" style={{ height: h as number, background: c as string, ...atraso(k) }} />)}
        </span>
      </>
    ),
  },
  gostos: {
    fundo: "#E8D8EE",
    arte: (
      <>
        {[["romance", "#F7D9DF", "#8E2B44", "8%", "18%"], ["fantasia", "#D9E0F4", "#33478C", "52%", "12%"], ["suspense", "#DCD8E8", "#3F3566", "30%", "52%"], ["humor", "#FBE6A8", "#8A5B00", "66%", "56%"], ["poesia", "#F4D6E6", "#8A2D63", "6%", "62%"]].map(([n, bg, fg, x, y], k) => (
          <span key={n} className="absolute animate-[flutua_3s_ease-in-out_infinite] rounded-full px-3 py-1 text-[12px] font-bold shadow-sm" style={{ left: x, top: y, background: bg, color: fg, animationDelay: `${k * 0.4}s` }}>{n}</span>
        ))}
      </>
    ),
  },
  gente: {
    fundo: "#F8DCC8",
    arte: (
      <>
        <Brilho x="12%" y="18%" c="#75132C" /><Brilho x="86%" y="24%" n={1} c="#75132C" />
        <span className="flex items-center">
          {[["a", "#75132C"], ["m", "#6C8FC9"], ["j", "#C07A4C"]].map(([n, c], k) => <span key={n} className="-ml-3 grid size-[58px] animate-[pop_.5s_both] place-items-center rounded-full border-[3px] border-[#F8DCC8] font-revista text-[24px] text-white first:ml-0" style={{ background: c, ...atraso(k) }}>{n}</span>)}
        </span>
        <span className="absolute top-[18px] right-[22%] animate-[pop_.5s_.6s_both] rounded-[12px_12px_12px_3px] bg-white px-2.5 py-1 text-[12px] font-bold text-bordo shadow-md">quero ler!</span>
      </>
    ),
  },
  frase: {
    fundo: "#FBE9E4",
    arte: (
      <>
        <Brilho x="10%" y="24%" c="#75132C" /><Brilho x="88%" y="70%" n={1} c="#75132C" />
        <span className="font-revista absolute top-1 left-[14%] text-[70px] leading-none text-bordo/30">“</span>
        <span className="w-[72%] rounded-[16px] bg-white px-4 py-3.5 shadow-md">
          <i className="mb-1.5 block h-[5px] w-full origin-left animate-[cresce_1s_.2s_ease-out_both] rounded-full bg-[#E8B7C4]" /><i className="mb-1.5 block h-[5px] w-[70%] origin-left animate-[cresce_1s_.5s_ease-out_both] rounded-full bg-[#E8B7C4]" /><i className="block h-[5px] w-[40%] origin-left animate-[cresce_1s_.8s_ease-out_both] rounded-full bg-[#75132C]" />
        </span>
      </>
    ),
  },
};

/** faixa colorida e animada no topo de cada passo do cadastro */
export function ArteDoPasso({ tipo }: { tipo: TipoArte }) {
  const f = FAIXAS[tipo];
  return (
    <div aria-hidden className="relative mb-4 flex h-[128px] items-center justify-center overflow-hidden rounded-[24px]" style={{ background: f.fundo }}>
      {f.arte}
    </div>
  );
}
