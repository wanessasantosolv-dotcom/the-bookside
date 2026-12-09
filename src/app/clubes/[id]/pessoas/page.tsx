import { redirect } from "next/navigation";

/** a aba pessoas foi para dentro da jornada */
export default async function PessoasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/clubes/${id}/jornada#membros`);
}
