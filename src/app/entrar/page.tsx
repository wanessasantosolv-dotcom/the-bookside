import Link from "next/link";
import { ArteCabeceira } from "@/components/cadastro/Arte";

/** Primeira tela: boas-vindas, com os caminhos para criar conta ou entrar. */
export default function BoasVindasPage() {
  return (
    <div className="min-h-dvh bg-mesa">
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-bordo px-7 pb-[max(28px,env(safe-area-inset-bottom))] text-creme">
        <div className="flex justify-center pt-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-creme.png" alt="bookside" width={190} height={44} className="h-auto w-[190px]" />
        </div>
        <div className="flex flex-1 items-center justify-center py-6">
          <ArteCabeceira className="h-auto w-[300px] max-w-full" />
        </div>
        <h1 className="font-revista text-center !text-[38px] !leading-[1.1] text-creme">
          a estante
          <br />
          <em className="font-accent font-semibold text-manteiga italic">ao lado</em> da cama
        </h1>
        <p className="mx-auto mt-3.5 max-w-[300px] text-center text-[14.5px] leading-[1.5] text-[#f6dfe3]">guarde o que você lê, leia junto e lembre do que sentiu.</p>
        <div className="mt-7 flex flex-col gap-3">
          <Link href="/criar-conta" className="inline-flex h-[54px] items-center justify-center rounded-pill bg-manteiga text-[15px] font-bold text-[#3b0716]">
            criar minha conta
          </Link>
          <Link href="/entrar/conta" className="inline-flex h-[54px] items-center justify-center rounded-pill border border-creme/60 text-[15px] font-bold text-creme">
            já tenho conta
          </Link>
        </div>
      </main>
    </div>
  );
}
