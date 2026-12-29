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
    "Em Meus desafios, toque em criar desafio. Escolha o tipo e a meta, defina o período e as regras, dê um nome e uma descrição, escolha a paleta, a capa gráfica e o formato do selo. Depois, configure quem pode participar e confira o regulamento antes de criar.",
  ],
  [
    "Quem pode ver meu desafio?",
    "Privado: só você. Por convite: participantes e quem solicita pelo código. Clube: membros do clube. Público: aparece na comunidade. O criador decide se os participantes veem o progresso uns dos outros.",
  ],
  [
    "Qual a diferença entre meta individual e coletiva?",
    "Na individual, cada participante precisa cumprir a própria meta. Na coletiva, as contribuições são somadas para alcançar um objetivo em conjunto. O criador pode escolher essa opção nos tipos compatíveis.",
  ],
  [
    "Como funcionam o ranking e o mural?",
    "O ranking é opcional: quando ativado, os participantes podem ver o progresso uns dos outros. Nos desafios compartilhados, o mural é exclusivo de participantes e do criador. Publique recados, sugestões de leitura e conquistas, ou apoie com um coração. O autor e o criador podem remover publicações.",
  ],
  [
    "Posso mudar o selo depois de criar?",
    "Sim. Na edição, escolha entre postal, etiqueta e arco, personalize a paleta e a capa gráfica. O desenho continua acompanhando o progresso. Você pode mudar a apresentação mesmo depois de o desafio começar, sem alterar as regras.",
  ],
  [
    "Como compartilhar uma conquista?",
    "Ao concluir o desafio, abra o selo na coleção ou na ficha do desafio e toque em compartilhar. Escolha Story ou Post e salve a imagem. Você pode ocultar o nome do desafio; códigos de convite, mensagens do mural e outros participantes nunca aparecem na arte.",
  ],
  [
    "O que acontece quando o prazo termina?",
    "O desafio vai para o histórico. As conclusões ficam colecionadas como selos; os encerrados sem conclusão continuam disponíveis para consultar. O mural fica como lembrança, sem novos recados ou apoios.",
  ],
  [
    "Como editar, sair ou cancelar?",
    "O criador pode editar a apresentação e permissões. As regras são protegidas quando há progresso ou outras pessoas. Sair remove sua participação, o selo associado e o acesso ao mural; seus recados continuam visíveis aos demais participantes. Cancelar interrompe o desafio e preserva o histórico. Apagar remove os registros de todos.",
  ],
];
export default function AjudaDesafios() {
  return (
    <AppShell aba="inicio" menuCelular={false}>
      <main className="largura-app mx-auto w-full max-w-[760px] px-5 pb-20 pt-6 lg:pt-10">
        <Link href="/juntos?ver=desafios" className="text-sm font-semibold text-bordo">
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
