import Link from "next/link";

/** O convite no explorar: uma faixa baixa com a ilustração do livreiro. */
export function ConviteLivreiro() {
  return (
    <Link href="/descobrir/biblioteca" className="group relative flex h-[76px] items-center overflow-hidden rounded-[18px] bg-[#2b0b18] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/biblioteca/livreiro-banner.webp" alt="" className="absolute inset-y-0 right-0 h-full w-full object-cover object-right sm:w-[min(100%,520px)]" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#2b0b18_18%,rgba(43,11,24,0.88)_40%,transparent_66%)] sm:hidden" />
      <span className="relative min-w-0 max-w-[65%] sm:max-w-none">
        <span className="block text-[17px] leading-tight font-medium text-[#fbeee0]">Pergunte ao livreiro</span>
        <span className="mt-0.5 block text-[12px] text-[#dcbfb6] group-hover:text-[#fbeee0]">diga o que quer sentir →</span>
      </span>
    </Link>
  );
}
