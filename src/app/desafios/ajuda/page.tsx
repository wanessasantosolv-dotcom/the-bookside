import Link from "next/link";
import { AppShell } from "@/components/AppShell";
const FAQ = [
  [
    "Como entro em um desafio?",
    "Na aba explorar, escolha um desafio público e veja as regras antes de participar. Para desafios por convite, use o código de seis caracteres. Se a entrada exigir aprovação, aguarde o criador. Desafios de clube são exclusivos dos membros.",
  ],
  [
    "Quais livros contam?",
    "Os critérios e as datas estão no regulamento de cada desafio. Leituras concluídas na estante contam quando a data de conclusão cabe no período. A regra de entrada informa se leituras anteriores à sua participação valem.",
  ],
  [
    "Posso usar uma releitura?",
    "Sim, quando a releitura tem uma data de conclusão dentro do período. Desafios de lista contam cada título uma vez; os de novos autores contam autores diferentes.",
  ],
  [
    "Como registro o progresso?",
    "Para livros, marque como lido e informe a data; para páginas, atualize a página da leitura ou registre uma sessão de foco; para dias e minutos, registre a atividade. O progresso automático acompanha a estante.",
  ],
  [
    "Como preencho um bingo?",
    "Toque em uma casa para conferir os livros elegíveis. Em critérios livres ou no modo misto, escolha o livro concluído e confirme. O regulamento informa se o mesmo livro pode preencher várias casas.",
  ],
  [
    "Posso usar um livro em vários desafios?",
    "Sim. Cada desafio calcula seu progresso independentemente, de acordo com suas regras.",
  ],
  [
    "Como crio e personalizo?",
    "Use criar desafio, escolha o tipo, datas e meta, escreva o nome e a descrição, ajuste a paleta e defina a visibilidade. Na revisão, confira o regulamento.",
  ],
  [
    "Quem pode ver meu desafio?",
    "Privado: só você. Por convite: participantes e quem solicita pelo código. Clube: membros do clube. Público: aparece na comunidade. O criador decide se os participantes veem o progresso uns dos outros.",
  ],
  [
    "O que acontece quando o prazo termina?",
    "O desafio vai para o histórico. As conclusões ficam colecionadas como selos; os encerrados sem conclusão continuam disponíveis para consultar.",
  ],
  [
    "Como editar, sair ou cancelar?",
    "O criador pode editar a apresentação e permissões. As regras são protegidas quando há progresso ou outras pessoas. Sair remove sua participação; cancelar interrompe o desafio e preserva o histórico. Apagar remove os registros de todos.",
  ],
];
export default function AjudaDesafios() {
  return (
    <AppShell aba="inicio" menuCelular={false}>
      <main className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-6 lg:pt-10">
        <Link href="/desafios" className="text-sm font-semibold text-bordo">
          ← desafios
        </Link>
        <h1 className="mt-4 font-revista text-3xl text-ameixa">
          como funcionam os desafios?
        </h1>
        <p className="mt-2 text-sm text-cinza">
          Da primeira leitura ao selo conquistado.
        </p>
        <div className="mt-6 divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-4">
              <summary className="cursor-pointer text-[15px] font-semibold text-ameixa">
                {q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-cinza">{a}</p>
            </details>
          ))}
        </div>
      </main>
    </AppShell>
  );
}
