import { notFound } from "next/navigation";
import { PropostasInicio } from "@/components/inicio/PropostasInicio";
import { previewDoInicio } from "@/lib/homologacao";

type Parametros = Promise<{ proposta?: string | string[] }>;

export default async function PaginaPropostas({ searchParams }: { searchParams: Parametros }) {
  if (!previewDoInicio) notFound();
  const { proposta } = await searchParams;
  const variante = proposta === "cromatico" || proposta === "expressivo" ? proposta : "editorial";
  return <PropostasInicio variante={variante} />;
}
