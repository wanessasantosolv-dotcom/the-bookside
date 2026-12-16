import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bookside — seu diário literário",
  description: "Organize sua estante, registre leituras, acompanhe suas metas e encontre pessoas que amam livros.",
  alternates: { canonical: "/entrar" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website", locale: "pt_BR", siteName: "Bookside",
    url: "/entrar", title: "Bookside — seu diário literário",
    description: "Sua estante, suas leituras e seus clubes, em um só lugar.",
    images: [{ url: "/brand/cabeceira-gato.webp", alt: "Ilustração literária do Bookside" }],
  },
  twitter: { card: "summary_large_image", title: "Bookside — seu diário literário", description: "Sua estante, suas leituras e seus clubes.", images: ["/brand/cabeceira-gato.webp"] },
};
import { ArteCabeceira } from "@/components/cadastro/Arte";

/** Primeira tela: boas-vindas, com os caminhos para criar conta ou entrar. */
export default function BoasVindasPage() {
  return (
    <div className="min-h-dvh bg-mesa lg:bg-bordo">
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-bordo px-7 pb-[max(28px,env(safe-area-inset-bottom))] text-creme lg:grid lg:max-w-[1180px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-center lg:gap-x-16 lg:px-16 lg:py-12">
        <div className="flex justify-center pt-12 lg:col-span-2 lg:justify-start lg:pt-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-creme.png" alt="bookside" width={190} height={44} className="h-auto w-[190px]" />
        </div>
        <div className="flex flex-1 items-center justify-center py-6 lg:col-start-2 lg:row-start-2 lg:py-0">
          <ArteCabeceira className="h-auto w-[300px] max-w-full lg:w-[490px]" />
        </div>
        <div className="lg:col-start-1 lg:row-start-2 lg:max-w-[460px]">
        <h1 className="font-revista text-center !text-[38px] !leading-[1.1] text-creme lg:text-left lg:!text-[clamp(48px,5vw,72px)]">
          a estante
          <br />
          <em className="font-accent font-semibold text-manteiga italic">ao lado</em> da cama
        </h1>
        <p className="mx-auto mt-3.5 max-w-[300px] text-center text-[14.5px] leading-[1.5] text-[#f6dfe3] lg:mx-0 lg:mt-6 lg:max-w-[380px] lg:text-left lg:text-[18px]">guarde o que você lê, leia junto e lembre do que sentiu.</p>
        <div className="mt-7 flex flex-col gap-3 lg:mt-9 lg:max-w-[360px]">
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
