import { Figurinha } from "@/components/conquistas/Figurinha";
import type { SeloDoClube } from "@/components/clube/selos";

/** o selo do clube; trancado enquanto não é conquistado */
export function Carimbo({ selo, tamanho = 96 }: { selo: SeloDoClube; tamanho?: number }) {
  return (
    <span role="img" aria-label={`Selo ${selo.nome}${selo.ganhou ? "" : ", ainda não conquistado"}`} className="inline-block flex-none" style={{ width: tamanho, height: tamanho }}>
      <Figurinha id={selo.id} colecao="clube" vaga={!selo.ganhou} className="size-full" />
    </span>
  );
}
