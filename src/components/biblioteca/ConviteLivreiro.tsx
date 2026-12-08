import Link from "next/link";

/** O convite em Descobrir: a sala do livreiro surgindo das listras da marca. */
export function ConviteLivreiro() {
  return (
    <Link
      href="/descobrir/biblioteca"
      className="group relative mt-4 flex h-[168px] items-center overflow-hidden rounded-xl px-4 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638] sm:h-[200px] sm:px-8 lg:h-[228px] lg:px-10"
      style={{ background: "repeating-linear-gradient(115deg,#ffffff0d 0 34px,transparent 34px 78px),#6b1730" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/biblioteca/convite.webp"
        alt=""
        className="absolute inset-y-0 right-0 h-full w-[66%] object-cover object-[10%_50%] transition-transform duration-500 [mask-image:linear-gradient(90deg,transparent,#000_38%)] group-hover:scale-[1.02] motion-reduce:transition-none sm:object-[0%_38%] lg:w-[70%] lg:[mask-image:linear-gradient(90deg,transparent,#000_26%)]"
      />
      <span className="relative w-[46%] sm:w-[40%] lg:w-[32%]">
        <span className="block text-[20px] leading-[1.15] font-medium tracking-[-.02em] text-balance sm:text-[26px] lg:text-[30px]">Não sabe o que ler agora?</span>
        <span className="mt-3 inline-flex min-h-[38px] items-center rounded-full bg-[#f4aec4] px-3.5 text-[13px] font-semibold whitespace-nowrap text-[#4d1526] transition-colors group-hover:bg-[#f9c6d6] sm:mt-4 sm:min-h-[42px] sm:px-5 sm:text-[14px]">Pergunte ao livreiro</span>
      </span>
    </Link>
  );
}
