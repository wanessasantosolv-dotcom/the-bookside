"use client";

import { useEffect, useState } from "react";
import { TelaAviso } from "@/components/ui/TelaAviso";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { GatoParado } from "@/components/ui/Vazio";

export default function ErroGlobal({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => { console.error(error); }, [error]);
  useEffect(() => {
    const atualizar = () => setOffline(!navigator.onLine);
    atualizar();
    window.addEventListener("online", atualizar);
    window.addEventListener("offline", atualizar);
    return () => { window.removeEventListener("online", atualizar); window.removeEventListener("offline", atualizar); };
  }, []);
  return (
    <TelaAviso arte={<GatoParado gato="dormindo" largura={200} />} titulo={offline ? "você está sem conexão." : "não conseguimos abrir esta tela."}
      texto={offline ? "confira sua conexão com a internet e tente novamente." : "tente novamente ou volte ao início para continuar navegando."}>
      <Botao onClick={() => { if (/chunk|loading css|dynamically imported module|failed to fetch/i.test(error.message)) window.location.reload(); else reset(); }}>tentar de novo</Botao>
      <BotaoLink href="/inicio" variante="contorno">voltar ao início</BotaoLink>
    </TelaAviso>
  );
}
