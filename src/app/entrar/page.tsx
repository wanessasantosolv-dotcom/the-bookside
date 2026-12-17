import Link from "next/link";
import Image from "next/image";
import { FundoDaTela } from "@/components/FundoDaTela";

/** Primeira tela: boas-vindas, com os caminhos para criar conta ou entrar. */
export default function BoasVindasPage() {
  return (
    <div className="min-h-dvh bg-mesa lg:bg-bordo">
      <FundoDaTela />
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-[clamp(20px,3.4dvh,36px)] bg-bordo px-7 pt-[calc(env(safe-area-inset-top,0px)+24px)] pb-[calc(env(safe-area-inset-bottom,0px)+24px)] text-creme lg:grid lg:max-w-[1180px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-center lg:gap-x-16 lg:gap-y-0 lg:px-16 lg:py-12">
        <div className="flex shrink-0 justify-center lg:col-span-2 lg:justify-start">
          <span role="img" aria-label="bookside" className="block aspect-[190/44] w-[190px] bg-manteiga" style={{ mask: "url(/brand/wordmark-creme.png) center / contain no-repeat", WebkitMask: "url(/brand/wordmark-creme.png) center / contain no-repeat" }} />
        </div>
        <div className="flex shrink-0 items-center justify-center lg:col-start-2 lg:row-start-2">
          <Image src="/brand/gato-livros-coloridos.webp" alt="Gatinho sobre uma pilha de livros coloridos" width={768} height={702} unoptimized className="h-auto w-[clamp(155px,34dvh,280px)] max-w-full lg:w-[420px]" />
        </div>
        <div className="w-full self-center lg:col-start-1 lg:row-start-2 lg:max-w-[460px]">
        <h1 className="font-revista text-center !text-[38px] !leading-[1.1] text-creme lg:text-left lg:!text-[clamp(48px,5vw,72px)]">
          a estante
          <br />
          <em className="font-accent font-semibold text-manteiga italic">ao lado</em> da cama
        </h1>
        <p className="mx-auto mt-3.5 max-w-[300px] text-center text-[14.5px] leading-[1.5] text-[#f6dfe3] lg:mx-0 lg:mt-6 lg:max-w-[380px] lg:text-left lg:text-[18px]">guarde o que você lê, leia junto e lembre do que sentiu.</p>
        <div className="mt-5 flex flex-col gap-3 lg:mt-9 lg:max-w-[360px]">
          <Link href="/criar-conta" className="inline-flex h-[54px] items-center justify-center rounded-pill bg-manteiga text-[15px] font-bold text-[#3b0716]">
            criar minha conta
          </Link>
          <Link href="/entrar/conta" className="inline-flex h-[54px] items-center justify-center rounded-pill border border-creme/60 text-[15px] font-bold text-creme">
            já tenho conta
          </Link>
        </div>
        </div>
      </main>
    </div>
  );
}
