import { InicioComparador } from "@/components/inicio/InicioComparador";
import { direcoesInicio } from "@/components/inicio/DirecaoInicio";
import { previewDoInicio } from "@/lib/homologacao";

export default async function InicioPage({ searchParams }: { searchParams: Promise<{ visual?: string }> }) {
  const comparar = previewDoInicio && process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "homologação";
  const visual = comparar ? (await searchParams).visual : undefined;
  const direcao = direcoesInicio.find(({ id }) => id === visual)?.id ?? "atual";
  return <InicioComparador direcao={direcao} comparar={comparar} />;
}
