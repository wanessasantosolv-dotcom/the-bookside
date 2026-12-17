import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de uso | Bookside",
  alternates: { canonical: "/termos" },
  robots: { index: true, follow: true },
};

export default function TermosPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12 text-ameixa">
      <h1 className="font-revista text-3xl text-bordo">Termos de uso do Bookside</h1>
      <p>O Bookside serve para organizar leituras, registrar impressões e participar de atividades com outras pessoas. Para criar uma conta, é preciso ter 18 anos ou mais.</p>
      <p>Mantenha o acesso à sua conta protegido. Nas áreas compartilhadas, respeite as outras pessoas e publique somente materiais que você pode compartilhar. Use o aviso de spoiler quando sua resenha revelar partes importantes do livro.</p>
      <p>As páginas dos livros podem trazer informações de catálogos externos. Confira a edição e os dados antes de registrá-los na sua estante.</p>
      <p>Consulte também a <Link href="/privacidade" className="font-semibold text-bordo underline">Política de privacidade</Link>.</p>
    </main>
  );
}
