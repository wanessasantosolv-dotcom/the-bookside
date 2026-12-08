import { redirect } from "next/navigation";

/** os desafios moram na comunidade; este endereço segue valendo para convites e links antigos */
export default async function DesafiosPage({ searchParams }: { searchParams: Promise<{ codigo?: string | string[]; aba?: string | string[] }> }) {
  const { codigo, aba } = await searchParams;
  const q = new URLSearchParams({ aba: "desafios" });
  if (typeof codigo === "string") q.set("codigo", codigo);
  if (aba === "concluidos") q.set("concluidos", "1");
  redirect(`/comunidade?${q}`);
}
