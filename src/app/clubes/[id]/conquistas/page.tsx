import { redirect } from "next/navigation";

// o ranking e os selos agora vivem na jornada do clube
export default async function ConquistasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/clubes/${id}/jornada`);
}
