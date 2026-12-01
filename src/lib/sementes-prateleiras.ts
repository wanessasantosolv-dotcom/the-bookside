import { CURADORIAS } from "@/lib/curadorias";
import { CURADORIA_FIXA } from "@/lib/curadoria-fixa";
import type { PrateleiraDescobrir } from "@/lib/prateleiras-descobrir";

const obra = (titulo: string, autor: string) => ({ titulo, autor });
const selecao = (id: string) => CURADORIAS.find((c) => c.id === id)?.sementes ?? [];

export const sementesPrateleiras: Record<PrateleiraDescobrir["id"], { titulo: string; autor: string }[]> = {
  "realismo-magico": [
    ...CURADORIA_FIXA["realismo-magico"].slice(0, 4),
    obra("O mestre e Margarida", "Mikhail Bulgákov"), obra("Terra sonâmbula", "Mia Couto"),
    obra("Do amor e outros demônios", "Gabriel García Márquez"),
    obra("O outono do patriarca", "Gabriel García Márquez"),
    obra("Eva Luna", "Isabel Allende"),
    obra("Homens de milho", "Miguel Ángel Asturias"),
    obra("O reino deste mundo", "Alejo Carpentier"),
    obra("A incrível e triste história de Cândida Erêndira e sua avó desalmada", "Gabriel García Márquez"),
  ],
  policial: [
    ...CURADORIA_FIXA.policial, obra("E não sobrou nenhum", "Agatha Christie"), obra("O assassinato de Roger Ackroyd", "Agatha Christie"), obra("Garota exemplar", "Gillian Flynn"),
    obra("O silêncio da chuva", "Luiz Alfredo Garcia-Roza"),
    obra("Morte no Nilo", "Agatha Christie"),
    obra("O clube do crime das quintas-feiras", "Richard Osman"),
    obra("Nunca minta", "Freida McFadden"),
    obra("Os homens que não amavam as mulheres", "Stieg Larsson"),
  ],
  "ficcao-cientifica": [
    ...CURADORIA_FIXA["ficcao-cientifica"],
    obra("Eu, robô", "Isaac Asimov"),
    obra("Neuromancer", "William Gibson"),
    obra("A guerra dos mundos", "H. G. Wells"),
    obra("Matéria escura", "Blake Crouch"),
    obra("Admirável mundo novo", "Aldous Huxley"),
    obra("Solaris", "Stanisław Lem"),
  ],
  "pequenos-refugios": selecao("pequenos-refugios"),
  classicos: [
    ...CURADORIA_FIXA.classicos,
    obra("Jane Eyre", "Charlotte Brontë"),
    obra("Madame Bovary", "Gustave Flaubert"),
    obra("A metamorfose", "Franz Kafka"),
    obra("O retrato de Dorian Gray", "Oscar Wilde"),
    obra("Frankenstein", "Mary Shelley"),
    obra("A hora da estrela", "Clarice Lispector"),
  ],
  terror: [
    ...CURADORIA_FIXA.terror, obra("Carrie, a estranha", "Stephen King"), obra("A volta do parafuso", "Henry James"),
    obra("Cemitério Maldito", "Stephen King"),
    obra("It: A coisa", "Stephen King"),
    obra("Misery", "Stephen King"),
    obra("O bebê de Rosemary", "Ira Levin"),
    obra("Medo clássico", "H. P. Lovecraft"),
  ],
  poesia: [
    ...CURADORIA_FIXA.poesia, obra("Claro enigma", "Carlos Drummond de Andrade"), obra("Romanceiro da Inconfidência", "Cecília Meireles"),
    obra("Canto geral", "Pablo Neruda"),
    obra("Vinte poemas de amor e uma canção desesperada", "Pablo Neruda"),
    obra("Poema sujo", "Ferreira Gullar"),
    obra("Toda poesia", "Paulo Leminski"),
    obra("Bagagem", "Adélia Prado"),
  ],
  relacoes: [
    ...selecao("o-lado-obscuro-do-afeto"), obra("A amiga genial", "Elena Ferrante"), obra("Pachinko", "Min Jin Lee"),
  ],
  relatos: [
    obra("Quarto de despejo", "Carolina Maria de Jesus"), obra("O ano do pensamento mágico", "Joan Didion"),
    obra("A garota da montanha", "Tara Westover"), obra("Eu sou Malala", "Malala Yousafzai"),
    obra("A sangue frio", "Truman Capote"), obra("Uma mulher", "Annie Ernaux"), obra("É isto um homem?", "Primo Levi"),
    obra("O diário de Anne Frank", "Anne Frank"),
    obra("Minha história", "Michelle Obama"),
    obra("A ridícula ideia de nunca mais te ver", "Rosa Montero"),
    obra("O perigo de estar lúcida", "Rosa Montero"),
    obra("Na natureza selvagem", "Jon Krakauer"),
    obra("Maus", "Art Spiegelman"),
  ],
  romance: [
    obra("Orgulho e preconceito", "Jane Austen"), obra("Persuasão", "Jane Austen"),
    obra("Pessoas normais", "Sally Rooney"), obra("Leitura de verão", "Emily Henry"),
    obra("A hipótese do amor", "Ali Hazelwood"), obra("Um dia", "David Nicholls"), obra("Vermelho, branco e sangue azul", "Casey McQuiston"),
    obra("Teto para dois", "Beth O'Leary"),
    obra("É assim que acaba", "Colleen Hoover"),
    obra("Razão e sensibilidade", "Jane Austen"),
    obra("Os sete maridos de Evelyn Hugo", "Taylor Jenkins Reid"),
    obra("A equação do amor", "Helen Hoang"),
  ],
  fantasia: [
    ...CURADORIA_FIXA.fantasia.filter(({ titulo }) => titulo !== "A mão esquerda da escuridão"), obra("A sociedade do anel", "J. R. R. Tolkien"), obra("O último desejo", "Andrzej Sapkowski"),
    obra("Babel", "R. F. Kuang"),
    obra("O feiticeiro de Terramar", "Ursula K. Le Guin"),
    obra("A vida invisível de Addie LaRue", "V. E. Schwab"),
    obra("A guerra da papoula", "R. F. Kuang"),
    obra("O príncipe cruel", "Holly Black"),
  ],
  "sem-fronteiras": selecao("literatura-sem-fronteiras"),
};
