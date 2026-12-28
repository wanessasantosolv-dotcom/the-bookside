import { tagDe, type TagComunidade } from "@/lib/filtros-comunidade";
import { ehSolto, type Atividade } from "@/lib/social";

/* o que a publicação é, em destaque no canto do cartão: um desenho pequeno e o nome.
   tons claros, iguais no claro e no escuro. */

type Tipo = TagComunidade;

const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const DESENHOS: Record<Tipo, React.ReactNode> = {
  // estrelas
  avaliou: <path fill="currentColor" d="M10 3l2 5.4 5.6.3-4.4 3.6 1.5 5.5L10 14.7l-4.7 3.100 1.500-5.500L2.400 8.700 8 8.400zM19 2l.8 2.200L22 5l-2.200.8L19 8l-.8-2.200L16 5l2.200-.8z" />,
  // livro aberto
  comecou: <path {...traco} d="M12 6.5C10 5 6.500 4.500 3 5v13c3.500-.5 7 0 9 1.500 2-1.500 5.500-2 9-1.500V5c-3.500-.5-7 0-9 1.500zm0 0v13" />,
  // marcador de página
  progresso: <path {...traco} d="M6 3h12v18l-6-4.500L6 21zM9.500 8h5M9.500 11.500h3" />,
  // bandeirinha
  terminou: <path {...traco} d="M5 21V4m0 0c5-2.500 9 2.500 14 0v9c-5 2.500-9-2.500-14 0" />,
  // coração
  quer: <path {...traco} d="M12 20s-8-4.700-8-10.500C4 6.500 6 5 8 5c1.800 0 3.200 1 4 2.500C12.800 6 14.200 5 16 5c2 0 4 1.500 4 4.500C20 15.300 12 20 12 20z" />,
  // aspas
  trecho: <path fill="currentColor" d="M10 6C6 7 4 10 4 14v4h6v-6H7c0-2 1-3.500 3-4zm10 0c-4 1-6 4-6 8v4h6v-6h-3c0-2 1-3.500 3-4z" />,
  // ficha
  ficha: <path {...traco} d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5" />,
  // balão
  post: <path {...traco} d="M21 11.500a8.400 8.400 0 0 1-12.200 7.500L3 21l2-5.600A8.400 8.400 0 1 1 21 11.500zM8.500 11.500h.01M12.500 11.500h.01M16.500 11.500h.01" />,
  // duas pessoas
  clube: <path {...traco} d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500a6.500 6.500 0 0 1 3.500 5.500" />,
  // barras
  enquete: <path {...traco} strokeWidth={2.6} d="M5 20v-8M12 20V4M19 20v-5" />,
  // lâmpada
  indicacao: <path {...traco} d="M9 17h6M10 20.500h4M12 3a6 6 0 0 0-3.500 10.900c.5.400.5 1 .5 1.600h6c0-.6 0-1.200.5-1.600A6 6 0 0 0 12 3z" />,
};

const SELOS: Record<Tipo, { nome: string; cor: string }> = {
  avaliou: { nome: "avaliou", cor: "bg-[#f7e8ae] text-[#5f4508]" },
  comecou: { nome: "abriu um livro", cor: "bg-[#f3d9de] text-[#75132c]" },
  progresso: { nome: "progresso", cor: "bg-[#dae1f7] text-[#2f4378]" },
  terminou: { nome: "terminou", cor: "bg-[#e5edb6] text-[#3f4a17]" },
  quer: { nome: "quer ler", cor: "bg-[#e9e2f3] text-[#4a3a70]" },
  trecho: { nome: "trecho", cor: "bg-[#e9e9e2] text-[#46473f]" },
  ficha: { nome: "ficha", cor: "bg-[#e9e9e2] text-[#46473f]" },
  post: { nome: "comentou", cor: "bg-[#e9e9e2] text-[#46473f]" },
  clube: { nome: "no clube", cor: "bg-[#e3e8cd] text-[#3f4a17]" },
  enquete: { nome: "enquete", cor: "bg-[#dae1f7] text-[#2f4378]" },
  indicacao: { nome: "quer indicação", cor: "bg-[#f7e8ae] text-[#5f4508]" },
};

/** a tag com desenho e nome; também é o botão do filtro (grande) e a legenda da fileira (pequena) */
export function EtiquetaDe({ tipo, nome, tamanho = "normal" }: { tipo: Tipo; nome?: string; tamanho?: "pequena" | "normal" | "grande" }) {
  const medida = tamanho === "grande" ? "min-h-11 px-4 text-[15px]" : tamanho === "pequena" ? "py-1 pr-2 pl-1 text-[11px]" : "py-1 pr-3 pl-2 text-[11px]";
  return (
    <span className={`flex flex-none items-center whitespace-nowrap rounded-full font-bold ${tamanho === "pequena" ? "gap-1" : "gap-2"} ${medida} ${SELOS[tipo].cor}`}>
      <svg aria-hidden className={tamanho === "grande" ? "size-5" : tamanho === "pequena" ? "size-3" : "size-4"} viewBox="0 0 24 24">{DESENHOS[tipo]}</svg>
      {nome ?? SELOS[tipo].nome}
    </span>
  );
}

export const nomeDaTag = (tipo: Tipo) => SELOS[tipo].nome;

export function Etiqueta({ a, nome, pequena }: { a: Atividade; nome?: string; pequena?: boolean }) {
  // publicação sem livro e sem formato é só uma conversa
  const papo = ehSolto(a.livro) && !a.livro.pedido;
  return <EtiquetaDe tipo={papo ? "post" : tagDe(a)} nome={nome ?? (papo ? "papo" : undefined)} tamanho={pequena ? "pequena" : "normal"} />;
}
