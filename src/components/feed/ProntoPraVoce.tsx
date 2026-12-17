"use client";

import Link from "next/link";
import { BannerAno } from "@/components/retrospectiva/BannerAno";
import { usePreparoDoAno } from "@/lib/anos-de-publicacao";
import { anoDaRetrospectiva, mesDoReview } from "@/lib/numeros";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** Uma única chamada editorial, sem competir com a leitura em andamento. */
export function ProntoPraVoce() {
  const livros = usePerfil((s) => s.livros);
  const agora = new Date();
  const ano = anoDaRetrospectiva(agora) ?? (agora.getMonth() === 11 ? agora.getFullYear() : null);
  const review = mesDoReview(agora);

  // Na temporada do ano, prioriza a retrospectiva anual; as mensais
  // continuam disponíveis na Jornada e no Journal.
  // o banner do ano só aparece quando a retrospectiva está completa (o preparo roda em segundo plano)
  const preparo = usePreparoDoAno(ano ?? agora.getFullYear(), ano !== null);
  const anual = ano !== null && preparo.pronto && concluidasNoAno(livros, ano).length > 0;
  if (!anual && !review) return null;
  const href = anual ? `/retrospectivas/${ano}` : `/retrospectivas/${review!.ano}-${String(review!.mes + 1).padStart(2, "0")}`;
  const titulo = anual ? `seu ${ano} em livros` : `seu ${MESES[review!.mes]} em livros`;

  return <BannerAno href={href} inicio={anual ? `seu ${ano}` : `seu ${MESES[review!.mes]}`} aria={`Ver retrospectiva: ${titulo}`} />;
}
