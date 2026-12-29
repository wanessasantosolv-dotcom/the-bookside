import { redirect } from "next/navigation";

// As escolhas agora moram na aba "livros": os endereços antigos continuam valendo.
export default async function EscolhasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/clubes/${id}/estante`);
}
