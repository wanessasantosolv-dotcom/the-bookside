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
  ],
  policial: [...CURADORIA_FIXA.policial, obra("E não sobrou nenhum", "Agatha Christie"), obra("O assassinato de Roger Ackroyd", "Agatha Christie"), obra("Garota exemplar", "Gillian Flynn")],
  "ficcao-cientifica": CURADORIA_FIXA["ficcao-cientifica"],
  "pequenos-refugios": selecao("pequenos-refugios"),
  classicos: CURADORIA_FIXA.classicos,
  terror: [...CURADORIA_FIXA.terror, obra("Carrie, a estranha", "Stephen King"), obra("A volta do parafuso", "Henry James")],
  poesia: [...CURADORIA_FIXA.poesia, obra("Claro enigma", "Carlos Drummond de Andrade"), obra("Romanceiro da Inconfidência", "Cecília Meireles")],
  relacoes: [
    ...selecao("o-lado-obscuro-do-afeto"), obra("A amiga genial", "Elena Ferrante"), obra("Pachinko", "Min Jin Lee"),
  ],
  relatos: [
    obra("Quarto de despejo", "Carolina Maria de Jesus"), obra("O ano do pensamento mágico", "Joan Didion"),
    obra("A garota da montanha", "Tara Westover"), obra("Eu sou Malala", "Malala Yousafzai"),
    obra("A sangue frio", "Truman Capote"), obra("Uma mulher", "Annie Ernaux"), obra("É isto um homem?", "Primo Levi"),
  ],
  romance: [
    obra("Orgulho e preconceito", "Jane Austen"), obra("Persuasão", "Jane Austen"),
    obra("Pessoas normais", "Sally Rooney"), obra("Leitura de verão", "Emily Henry"),
    obra("A hipótese do amor", "Ali Hazelwood"), obra("Um dia", "David Nicholls"), obra("Vermelho, branco e sangue azul", "Casey McQuiston"),
  ],
  fantasia: [ ...CURADORIA_FIXA.fantasia.filter(({ titulo }) => titulo !== "A mão esquerda da escuridão"), obra("A sociedade do anel", "J. R. R. Tolkien"), obra("O último desejo", "Andrzej Sapkowski") ],
  "sem-fronteiras": selecao("literatura-sem-fronteiras"),
};
