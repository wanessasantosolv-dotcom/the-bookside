import Link from "next/link";

/** O convite em Descobrir: o livreiro de costas, procurando um livro à noite. */
export function ConviteLivreiro() {
  return (
    <Link
      href="/descobrir/biblioteca"
      className="group relative mt-4 flex h-[150px] items-center overflow-hidden rounded-xl bg-[#2b0b18] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638] sm:h-[180px] sm:px-8 lg:h-[152px] lg:px-4"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/biblioteca/convite-noite.webp"
        alt=""
        className="absolute inset-y-0 right-0 h-full w-[64%] object-cover object-[6%_30%] [mask-image:linear-gradient(90deg,transparent,#000_42%)] sm:object-[0%_22%] lg:w-[64%] lg:[mask-image:linear-gradient(90deg,transparent,#000_50%)]"
      />
      <span className="relative w-[44%] sm:w-[40%] lg:w-[58%]">
        <span className="block text-[20px] leading-[1.16] font-medium tracking-[-.02em] text-[#fbeee0] sm:text-[25px] lg:text-[19px]">Pergunte ao livreiro</span>
        <span className="mt-1.5 block text-[13px] leading-[1.35] text-[#dcbfb6] transition-colors group-hover:text-[#fbeee0] sm:text-[15px] lg:mt-1.5 lg:text-[12px]">Ele indica a sua próxima leitura →</span>
      </span>
    </Link>
  );
}
