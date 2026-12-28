import { GatoOlhar } from "@/components/GatoOlhar";
import { TelaAviso } from "@/components/ui/TelaAviso";
import { BotaoLink } from "@/components/ui/Botao";

export default function NaoEncontrada() {
  return (
    <TelaAviso arte={<GatoOlhar className="mx-auto block" largura={220} />} titulo={<>essa página <em className="font-accent">saiu da estante</em></>} texto="procuramos em todas as prateleiras e não achamos este endereço.">
      <BotaoLink href="/inicio">voltar ao início</BotaoLink>
      <BotaoLink href="/descobrir" variante="contorno">descobrir livros</BotaoLink>
    </TelaAviso>
  );
}
