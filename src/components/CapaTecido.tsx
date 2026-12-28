import { tituloLimpo } from "@/lib/titulo-limpo";

const paletas = [
  ["#711427", "#FEE8D6", "#FBDB91"],
  ["#99BFE4", "#1d2b45", "#711427"],
  ["#9A8C41", "#FEE8D6", "#FBDB91"],
] as const;

function paleta(chave: string) {
  let h = 0;
  for (const c of chave) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return paletas[h % paletas.length];
}

export const fundoDaCapa = (chave: string) => paleta(chave)[0];

/**
 * Capa "de tecido" para livro sem imagem: moldura dupla, título e autoria.
 * Ocupa a caixa toda do pai; as medidas acompanham a largura (cqw).
 */
export function CapaTecido({ chave, titulo, autor }: { chave: string; titulo: string; autor?: string }) {
  const [fundo, texto, detalhe] = paleta(chave);
  return (
    // div: várias telas escondem o "span:last-child" (o nome sobre a imagem) nas capas pequenas
    <div data-capa-tecido className="@container absolute inset-0 text-center" style={{ background: fundo, color: texto }}>
      <span className="absolute inset-y-0 left-0 w-[3%] bg-black/10" />
      <span className="absolute inset-[6.4cqw] border" style={{ borderColor: detalhe }} />
      <span className="absolute inset-[9cqw] flex flex-col items-center justify-between overflow-hidden border px-[4.5cqw] py-[9cqw] font-revista @max-[60px]:justify-center @max-[60px]:px-[2cqw] @max-[60px]:py-0" style={{ borderColor: `${detalhe}88` }}>
        <span aria-hidden className="text-[11.8cqw] leading-none @max-[60px]:hidden" style={{ color: detalhe }}>✦</span>
        <span className="line-clamp-4 max-w-full text-[12.7cqw] leading-[1.15] font-semibold break-words @max-[60px]:text-[max(7px,13cqw)]">{tituloLimpo(titulo)}</span>
        <span className="line-clamp-2 max-w-full text-[6.8cqw] leading-tight tracking-[.14em] uppercase opacity-85 @max-[90px]:invisible @max-[60px]:hidden">{autor && !autor.startsWith("autoria") ? autor : ""}</span>
      </span>
    </div>
  );
}
