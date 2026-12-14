import { BuscaLivros } from "@/components/BuscaLivros";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";

export default function BuscarLivroPage() {
  return (
    <Passo
      voltar={{ href: "/criar-perfil/estante", rotulo: "estante" }}
      passo={5}
      totalPassos={7}
      eyebrow="estou lendo um"
      frase="o livro na cabeceira"
      titulo="qual livro você está *lendo*?"
      descricao="encontre o livro que já começou ou deixe para depois."
      pular="/criar-perfil/gente"
      rodape={<BotaoLink href="/criar-perfil/gente">continuar</BotaoLink>}
    >
      <BuscaLivros status="lendo" volta="/criar-perfil/estante/buscar" />
    </Passo>
  );
}
