import Link from "next/link";

/** O convite no explorar: uma faixa baixa, com o livreiro de costas. */
export function ConviteLivreiro() {
  return (
    <Link href="/descobrir/biblioteca" className="group relative flex h-[76px] items-center overflow-hidden rounded-[18px] bg-[#2b0b18] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/biblioteca/convite-noite.webp" alt="" className="absolute inset-y-0 right-0 h-full w-[45%] object-cover object-[0%_30%] [mask-image:linear-gradient(90deg,transparent,#000_55%)]" />
      <span className="relative min-w-0">
        <span className="block text-[17px] leading-tight font-medium text-[#fbeee0]">Pergunte ao livreiro</span>
        <span className="mt-0.5 block text-[12px] text-[#dcbfb6] group-hover:text-[#fbeee0]">diga o que quer sentir →</span>
      </span>
    </Link>
  );
}
