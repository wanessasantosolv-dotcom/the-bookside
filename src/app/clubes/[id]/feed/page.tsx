"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useClube } from "@/components/clube/ClubeContexto";

/** O mural do clube agora é a aba Conversa (links antigos levam para lá). */
export default function ClubeFeedPage() {
  const { clube } = useClube();
  const router = useRouter();
  useEffect(() => {
    router.replace(`/clubes/${clube.id}/conversa`);
  }, [clube.id, router]);
  return null;
}
