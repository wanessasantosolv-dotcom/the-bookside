import { redirect } from "next/navigation";

/** endereço antigo da ficha completa: agora a ficha é uma só */
export default async function FichaAntiga({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/livro/${encodeURIComponent(decodeURIComponent((await params).id))}/avaliar`);
}
