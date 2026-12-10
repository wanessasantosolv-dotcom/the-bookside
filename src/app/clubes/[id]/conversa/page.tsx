import { redirect } from "next/navigation";

/** a conversa virou o mural, que é a primeira tela do clube */
export default async function ConversaPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/clubes/${(await params).id}`);
}
