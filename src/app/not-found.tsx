import { TelaAviso } from "@/components/ui/TelaAviso";
import { BotaoLink } from "@/components/ui/Botao";

export default function NaoEncontrada() {
  return (
    <TelaAviso titulo="página não encontrada." texto="o endereço pode estar incorreto ou a página pode ter sido removida.">
      <BotaoLink href="/inicio">voltar ao início</BotaoLink>
      <BotaoLink href="/descobrir" variante="contorno">descobrir livros</BotaoLink>
    </TelaAviso>
  );
}
