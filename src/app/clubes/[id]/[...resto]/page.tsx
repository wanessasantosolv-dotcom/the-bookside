import { redirect } from "next/navigation";

/** Endereços do clube antigo (links salvos, avisos, convites) levam para a tela certa do clube novo. */
export default async function EnderecoAntigo({ params }: { params: Promise<{ id: string; resto: string[] }> }) {
  const { id, resto } = await params;
  const primeiro = resto[0] ?? "";
  // ficha e "concluído" de um livro viraram a página do livro
  if (/^(ficha|concluido)$/.test(primeiro) && resto[1]) redirect(`/clubes/${id}/livro/${resto[1]}`);
  // o ranking e os selos de antes vivem em Conquistas
  if (primeiro === "ranking" || resto[1] === "ranking") redirect(`/clubes/${id}/jornada`);
  if (primeiro === "selos") redirect(`/clubes/${id}/conquistas`);
  if (/^(membros|membro|convidar)$/.test(primeiro)) redirect(`/clubes/${id}#membros`);
  if (/^(escolher|sugestoes|votacao|sorteio)$/.test(primeiro)) redirect(`/clubes/${id}/estante`);
  const destino = /^(configurar|editar|studio)$/.test(primeiro)
      ? "ajustes"
      : primeiro === "feed"
        ? "conversa"
        : primeiro === "retrospectiva"
          ? "ano"
        : "";
  redirect(`/clubes/${id}${destino ? `/${destino}` : ""}`);
}
