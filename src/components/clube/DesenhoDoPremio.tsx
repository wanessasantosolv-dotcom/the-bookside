import type { PremioId } from "@/components/clube/premios";

/* Os desenhos dos prêmios: traço grosso e cores chapadas, sobre um círculo claro
   (funcionam com qualquer tema de clube). */

const T = "#2c1320"; // traço
const BORDO = "#75132c";
const MANTEIGA = "#f1dfa0";
const ROSA = "#e9b8c2";
const OLIVA = "#8d9a68";
const CREME = "#fffaf0";

const FUNDO: Record<PremioId, string> = { traca: "#e3e8cf", foguete: "#f6dde2", matraca: "#faeec4", "pe-quente": "#f6dde2", faro: "#e3e8cf" };

function olhos(x1: number, x2: number, y: number) {
  return (
    <>
      <circle cx={x1} cy={y} r="1.8" fill={T} stroke="none" />
      <circle cx={x2} cy={y} r="1.8" fill={T} stroke="none" />
    </>
  );
}

const DESENHOS: Record<PremioId, React.ReactNode> = {
  // a traça: uma lagartinha de óculos saindo de uma pilha de livros
  traca: (
    <>
      <rect x="14" y="55" width="52" height="10" rx="2" fill={BORDO} />
      <rect x="19" y="45" width="44" height="10" rx="2" fill={MANTEIGA} />
      <circle cx="31" cy="40" r="6" fill={OLIVA} />
      <circle cx="39" cy="37" r="7" fill={OLIVA} />
      <circle cx="49" cy="29" r="11" fill={OLIVA} />
      <path d="M45 19l-3-7M53 19l4-6" />
      <circle cx="45" cy="28" r="4" fill={CREME} />
      <circle cx="55" cy="28" r="4" fill={CREME} />
      {olhos(45, 55, 28)}
      <path d="M46 35q4 3 8 0" fill="none" />
    </>
  ),
  // o foguete
  foguete: (
    <>
      <path d="M32 55q-2 9 8 14q10-5 8-14z" fill={MANTEIGA} />
      <path d="M30 40l-11 14l13-1zM50 40l11 14l-13-1z" fill={BORDO} />
      <path d="M40 10c13 10 13 31 8 45H32c-5-14-5-35 8-45z" fill={CREME} />
      <circle cx="40" cy="31" r="8" fill={ROSA} />
      {olhos(37, 43, 30)}
      <path d="M37 34q3 3 6 0" fill="none" />
      <path d="M14 24h8M11 32h7M62 18h6" />
    </>
  ),
  // a matraca: dois balões tagarelando
  matraca: (
    <>
      <path d="M12 20a8 8 0 0 1 8-8h22a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H26l-10 8l2-10a8 8 0 0 1-6-8z" fill={BORDO} />
      <path d="M68 42a8 8 0 0 0-8-8H38a8 8 0 0 0-8 8v10a8 8 0 0 0 8 8h16l10 8l-2-10a8 8 0 0 0 6-8z" fill={CREME} />
      <path d="M21 22h20M21 29h13" stroke={CREME} />
      {olhos(42, 55, 45)}
      <path d="M43 50q5.5 6 11 0z" fill={ROSA} />
    </>
  ),
  // o pé quente: um livro com coroa
  "pe-quente": (
    <>
      <path d="M25 27l-3-17l11 8l7-12l7 12l11-8l-3 17z" fill={MANTEIGA} />
      <rect x="22" y="29" width="36" height="40" rx="4" fill={BORDO} />
      <path d="M29 29v40" stroke={CREME} />
      <circle cx="39" cy="46" r="2" fill={CREME} stroke="none" />
      <circle cx="50" cy="46" r="2" fill={CREME} stroke="none" />
      <path d="M40 53q4.5 5 9 0" fill="none" stroke={CREME} />
      <path d="M12 32l6 3M11 46h6M68 32l-6 3M69 46h-6" />
    </>
  ),
  // o faro fino: uma estrela satisfeita
  faro: (
    <>
      <path d="M40 9l9 19l21 3l-15 15l4 21l-19-10l-19 10l4-21l-15-15l21-3z" fill={MANTEIGA} />
      <path d="M31 39q3-3 6 0M43 39q3-3 6 0M34 47q6 6 12 0" fill="none" />
      <circle cx="29" cy="45" r="2.5" fill={ROSA} stroke="none" />
      <circle cx="51" cy="45" r="2.5" fill={ROSA} stroke="none" />
      <path d="M13 17v8M9 21h8M66 56v8M62 60h8" />
    </>
  ),
};

export function DesenhoDoPremio({ id, className = "" }: { id: PremioId; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 80" className={className} stroke={T} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="40" cy="40" r="40" fill={FUNDO[id]} stroke="none" />
      <g transform="translate(40 40) scale(.9) translate(-40 -40)">{DESENHOS[id]}</g>
    </svg>
  );
}
