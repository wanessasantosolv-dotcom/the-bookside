import type { ReactNode } from "react";

/** o gatinho do app em cada situação */
const GATOS = {
  poltrona: ["gato-poltrona-estrela", 512, 512, 190],
  passeio: ["gato-cauda-erguida", 768, 512, 170],
  lendo: ["gato-lendo-livro-manteiga", 512, 468, 160],
  dormindo: ["cabeceira-gato", 960, 877, 180],
  espiando: ["gato-livros-coloridos", 768, 702, 180],
} as const;
export type Gato = keyof typeof GATOS;

export function GatoParado({ gato, largura, className = "" }: { gato: Gato; largura?: number; className?: string }) {
  const [arquivo, w, h, padrao] = GATOS[gato];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/brand/${arquivo}.webp`} alt="" width={w} height={h} className={`mx-auto block h-auto ${className}`} style={{ width: largura ?? padrao }} />;
}

/** Tela ou seção sem nada ainda: o gatinho, uma frase com o que dá para fazer e a ação. */
export function Vazio({ gato, titulo, texto, children, largura, className = "" }: { gato: Gato; titulo: ReactNode; texto?: ReactNode; children?: ReactNode; largura?: number; className?: string }) {
  return (
    <div className={`px-5 py-8 text-center ${className}`}>
      <GatoParado gato={gato} largura={largura} />
      <h2 className="mt-4 text-[21px] leading-tight tracking-[-.02em] text-bordo">{titulo}</h2>
      {texto ? <p className="mx-auto mt-1.5 max-w-[34ch] text-balance text-[14px] leading-relaxed text-cinza">{texto}</p> : null}
      {children ? <div className="mt-5 flex flex-col items-center gap-1">{children}</div> : null}
    </div>
  );
}
