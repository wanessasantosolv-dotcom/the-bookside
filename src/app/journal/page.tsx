import { redirect } from "next/navigation";

/** endereço antigo: as retrospectivas e revistas ficam em memórias, na jornada */
export default async function RetrospectivasAntigas({ searchParams }: { searchParams: Promise<{ ano?: string | string[] }> }) {
  const { ano } = await searchParams;
  redirect(`/numeros?aba=memorias${typeof ano === "string" && /^\d{4}$/.test(ano) ? `&ano=${ano}` : ""}`);
}
