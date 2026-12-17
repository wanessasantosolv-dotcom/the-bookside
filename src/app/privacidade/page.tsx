import { PreferenciasAnalytics } from "@/components/ConsentimentoAnalytics";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de privacidade | Bookside",
  alternates: { canonical: "/privacidade" },
  robots: { index: true, follow: true },
};

export default function PrivacidadePage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12 text-ameixa">
      <h1 className="font-revista text-3xl text-bordo">Política de privacidade do Bookside</h1>
      <p>O e-mail é usado para acesso à conta e recuperação de senha. O Bookside salva os dados de perfil, estante e leitura que você preenche. Gênero e data de nascimento, informados no cadastro, ficam nos dados privados da sua conta e não aparecem no perfil. O gênero define se o nome da sua carta, no teste, aparece no feminino ou no masculino, e você pode preferir não dizer. A data de nascimento confere a idade mínima e mostra uma mensagem no seu aniversário. Não pedimos a sua cidade. Também guardamos o que você escolhe no cadastro (o que veio fazer, gêneros e formatos de leitura) para sugerir livros e arrumar o seu início, e, se você marcar, o aceite de receber novidades por e-mail. Com uma conta conectada, esses registros são sincronizados entre aparelhos.</p>
      <p>Nome, usuário e informações que você escolhe exibir podem aparecer no perfil. Confira as estantes visíveis nas configurações. O controle de publicações no feed é separado da visibilidade de uma resenha no perfil e na ficha do livro.</p>
      <p>Ao usar busca, recomendações ou recursos de inteligência artificial, a consulta e o contexto necessário para responder podem ser processados por serviços externos. Os catálogos também podem fornecer imagens e informações sobre os livros.</p>
      <h2 className="font-revista text-xl text-bordo">Armazenamento e medição opcional</h2>
      <p>Usamos armazenamento no navegador para manter a sessão, preferências e dados locais. Quando a medição opcional estiver disponível, você poderá autorizar o envio de eventos de login, cadastro e conclusão do tour ao Google Analytics, com um identificador aleatório do navegador. Não enviamos nomes, e-mails, títulos de livros ou textos pessoais por essa integração, nem a utilizamos para personalização de anúncios.</p>
      <p>A medição só começa após sua escolha neste navegador. Você pode revogá-la abaixo; a revogação impede novos envios e remove o identificador local, mas não apaga automaticamente eventos anteriores.</p>
      <PreferenciasAnalytics />
      <p>Em <Link href="/configuracoes/dados" className="font-semibold text-bordo underline">Seus dados</Link>, você pode baixar uma cópia dos registros disponíveis no app.</p>
    </main>
  );
}
