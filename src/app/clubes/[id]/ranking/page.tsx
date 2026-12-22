import { redirect } from "next/navigation";

// Endereços antigos continuam abrindo o ranking dentro da aba Clube.
export default async function RankingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/clubes/${id}/jornada#ranking`);
}
