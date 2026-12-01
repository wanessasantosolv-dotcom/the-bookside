import { InicioComparador } from "@/components/inicio/InicioComparador";
import { direcoesInicio } from "@/components/inicio/DirecaoInicio";
import { previewDoInicio } from "@/lib/homologacao";

export default async function InicioPage({ searchParams }: { searchParams: Promise<{ visual?: string }> }) {
  const homologacao = previewDoInicio && process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "homologação";
  const visual = homologacao ? (await searchParams).visual : undefined;
  const proposta = direcoesInicio.find(({ id }) => id === visual);
  return <InicioComparador direcao={proposta?.id ?? (homologacao ? "vivo" : "atual")} comparar={!!proposta} />;
}
