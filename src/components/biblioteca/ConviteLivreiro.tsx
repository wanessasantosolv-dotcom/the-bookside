import Link from "next/link";
import styles from "./biblioteca.module.css";

/** A entrada da livraria usa a mesma arte e a mesma paleta da experiência. */
export function ConviteLivreiro() {
  return (
    <Link href="/descobrir/biblioteca" className={`group relative flex min-h-[104px] items-center overflow-hidden rounded-[18px] px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${styles.convite}`}>
      <span className="relative z-[1] min-w-0 max-w-[61%]">
        <span className="block font-display text-[19px] leading-tight font-medium italic text-[var(--convite-titulo)]">Pergunte ao livreiro</span>
        <span className="mt-1 block text-[12px] leading-snug text-[var(--convite-texto)]">diga o que quer sentir →</span>
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/biblioteca/editorial/ouvindo.webp" alt="" width={160} height={120} className="absolute inset-y-0 right-0 h-full w-[43%] object-contain transition-transform group-hover:scale-[1.04]" />
    </Link>
  );
}
