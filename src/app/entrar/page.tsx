import { Suspense } from "react";
import { BoasVindas } from "@/components/boasvindas/BoasVindas";

/** Primeira tela do app: as boas-vindas, com os caminhos para criar conta ou entrar. */
export default function BoasVindasPage() {
  return <Suspense><BoasVindas /></Suspense>;
}
