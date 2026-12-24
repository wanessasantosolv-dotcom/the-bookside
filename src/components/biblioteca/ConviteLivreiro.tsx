import Link from "next/link";

/** O convite no explorar: a ilustração do livreiro, com o chamado por cima. */
export function ConviteLivreiro() {
  return (
    <Link href="/descobrir/biblioteca" className="group relative block aspect-[1468/720] overflow-hidden rounded-[16px] bg-[#c4573f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638] sm:aspect-[1200/216]">
      <picture>
        <source media="(min-width: 640px)" srcSet="/biblioteca/v2/convite-computador.webp" />
        <img src="/biblioteca/v2/convite-celular.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <span className="absolute right-2.5 bottom-2.5 rounded-2xl bg-[#fff6e6] px-4 py-2 text-[#4d1526] shadow-[0_4px_14px_#2a0b1540]">
        <span className="block text-[16px] leading-tight font-semibold">Pergunte ao livreiro</span>
        <span className="block text-[12px] text-[#7a4a4e]">diga o que quer sentir →</span>
      </span>
    </Link>
  );
}
