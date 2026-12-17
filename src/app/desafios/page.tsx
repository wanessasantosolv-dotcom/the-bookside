import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ListaDeDesafios } from "@/components/desafios/Lista";
import { ComConta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { Voltar } from "@/components/Voltar";

/* A página dos desafios: para onde levam o card do início, a jornada e os convites (?codigo=). */
export default function DesafiosPage() {
  return (
    <AppShell aba="inicio">
      <div data-topo-proprio className="largura-app flex flex-1 flex-col px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-10 lg:mx-auto lg:w-full lg:max-w-[1040px] lg:px-8 lg:pt-8">
        <Voltar padrao="/inicio" className="inline-flex min-h-11 items-center self-start text-[14px] font-semibold text-bordo" />
        <Titulo nivel="tela" className="mb-5">
          desafios
        </Titulo>
        <ComConta>
          <ListaDeDesafios />
        </ComConta>
        <Link href="/desafios/ajuda" className="mt-4 flex min-h-12 items-center justify-between rounded-xl border border-linha bg-creme-quente px-4 text-sm font-semibold text-bordo">
          <span>Como funcionam os desafios?</span><span aria-hidden>›</span>
        </Link>
      </div>
    </AppShell>
  );
}
