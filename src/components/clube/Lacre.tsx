import { Estrela } from "@/components/numeros/jornada/Pecas";

/** o lacre de cera com a estrela: marca o recado que ainda está fechado */
export function Lacre({ className = "size-6" }: { className?: string }) {
  return (
    <span aria-hidden className={`relative inline-grid flex-none place-items-center rounded-full bg-bordo text-creme shadow-sm ${className}`}>
      <span className="absolute inset-[2px] rounded-full border border-dashed border-creme/60" />
      <Estrela className="size-1/2" />
    </span>
  );
}
