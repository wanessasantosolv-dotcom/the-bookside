import { redirect } from "next/navigation";

/** a revista do clube saiu; o link antigo leva ao clube */
export default async function RevistaAntiga({ params }: { params: Promise<{ clube: string }> }) {
  const { clube } = await params;
  redirect(`/clubes/${clube}`);
}
