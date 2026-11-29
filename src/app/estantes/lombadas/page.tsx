import { notFound } from "next/navigation";
import { LaboratorioDeLombadas } from "@/components/estantes/lombadas/Laboratorio";
import { laboratorioDeLombadas } from "@/lib/homologacao";

export default function LombadasPage() {
  if (!laboratorioDeLombadas) notFound();
  return <LaboratorioDeLombadas />;
}
