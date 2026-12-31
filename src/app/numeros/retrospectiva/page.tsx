"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { anoDaRetrospectiva } from "@/lib/numeros";

/** endereço antigo: leva à retrospectiva do ano, ou à lista quando ainda não abriu */
export default function RetrospectivaAntiga() {
  const router = useRouter();
  useEffect(() => {
    const ano = anoDaRetrospectiva();
    router.replace(ano ? `/retrospectivas/${ano}` : "/numeros?aba=memorias");
  }, [router]);
  return null;
}
