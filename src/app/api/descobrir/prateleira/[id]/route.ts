import { resolverPrateleira } from "@/lib/descoberta-servidor";
import { prateleirasDescobrir } from "@/lib/prateleiras-descobrir";
import { sementesPrateleiras } from "@/lib/sementes-prateleiras";

export const maxDuration = 30;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tema = prateleirasDescobrir.find((prateleira) => prateleira.id === id);
  if (!tema) return Response.json({ erro: "tema indisponível" }, { status: 404 });

  const livros = await resolverPrateleira(sementesPrateleiras[tema.id], AbortSignal.any([req.signal, AbortSignal.timeout(14000)]));
  return Response.json({ livros }, {
    headers: { "Cache-Control": livros.length >= 5 ? "public, s-maxage=86400, stale-while-revalidate=604800" : "no-store" },
  });
}
