import { Children, forwardRef, type HTMLAttributes, type ReactNode } from "react";

/*
 * O título padrão do app: em minúsculas, sem serifa, com o destaque serifado em itálico vinho.
 * Dois tamanhos: "tela" (o nome da página) e "secao" (os blocos dentro dela).
 * Sem `destaque`, vai a última palavra.
 */

export function destacar(children: ReactNode, destaque?: string, classe = "text-bordo"): ReactNode {
  const partes = Children.toArray(children);
  // contagens e ícones depois do texto ficam como estão
  const corte = partes.findIndex((p) => typeof p !== "string" && typeof p !== "number");
  const texto = (corte < 0 ? partes : partes.slice(0, corte)).join("");
  const resto = corte < 0 ? null : partes.slice(corte);
  const limpo = texto.trimEnd();
  if (!limpo) return children;

  let inicio = destaque ? limpo.lastIndexOf(destaque) : limpo.lastIndexOf(" ") + 1;
  let fim = destaque ? inicio + destaque.length : limpo.length;
  // "selos, 3 de 8": número não ganha destaque, vai a primeira palavra
  if (inicio < 0 || (!destaque && /^\d/.test(limpo.slice(inicio)))) {
    inicio = 0;
    fim = limpo.match(/^[^\s,]+/)?.[0].length ?? limpo.length;
  }
  // título de uma palavra só (ex.: "jornada"): destacar tudo ficaria itálico
  // inteiro, que não é a intenção — melhor manter a palavra única na fonte base
  if (!destaque && inicio === 0 && fim === limpo.length) return children;
  return (
    <>
      {limpo.slice(0, inicio)}
      <em className={`font-revista font-normal italic ${classe}`}>{limpo.slice(inicio, fim)}</em>
      {limpo.slice(fim)}
      {texto.slice(limpo.length)}
      {resto}
    </>
  );
}

type Props = HTMLAttributes<HTMLHeadingElement> & {
  nivel?: "tela" | "bloco" | "secao" | "sub";
  destaque?: string;
  /** em telas com tema próprio (perfil), o título usa a cor de quem está em volta */
  herdarCor?: boolean;
};

export const Titulo = forwardRef<HTMLHeadingElement, Props>(function Titulo(
  { nivel = "secao", destaque, herdarCor, className = "", children, ...props },
  ref,
) {
  const H = nivel === "tela" ? "h1" : nivel === "sub" ? "h3" : "h2";
  const tamanho = nivel === "tela" ? "text-[25px] leading-[1.15] lg:text-[28px]"
    : nivel === "bloco" ? "text-[21px] leading-tight lg:text-[22px]"
    : nivel === "sub" ? "text-[16px] leading-tight lg:text-[16px]"
    : "text-[18px] leading-tight lg:text-[19px]";
  return (
    <H ref={ref} {...props} className={`font-sans !font-semibold ${tamanho} ${herdarCor ? "" : "text-ameixa"} ${className}`}>
      {destacar(children, destaque, herdarCor ? "" : "text-bordo")}
    </H>
  );
});
