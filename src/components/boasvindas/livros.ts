import { livroDaObra } from "@/lib/curadoria-visual";

/** os livros que aparecem nas boas-vindas: a capa já está no app, nada é buscado na internet */
const LISTA: [arquivo: string, titulo: string, autor: string, paginas: number, generos: string[]][] = [
  ["agua-fresca-para-as-flores--valerie-perrin", "Água fresca para as flores", "Valérie Perrin", 480, ["romance", "drama"]],
  ["hamnet--maggie-o-farrell", "Hamnet", "Maggie O’Farrell", 384, ["drama"]],
  ["a-vegetariana--han-kang", "A vegetariana", "Han Kang", 176, ["drama"]],
  ["o-morro-dos-ventos-uivantes--emily-bronte", "O morro dos ventos uivantes", "Emily Brontë", 368, ["clássicos", "romance"]],
  ["o-avesso-da-pele--jeferson-tenorio", "O avesso da pele", "Jeferson Tenório", 192, ["drama"]],
  ["a-biblioteca-da-meia-noite--matt-haig", "A biblioteca da meia-noite", "Matt Haig", 308, ["fantasia"]],
  ["torto-arado--itamar-vieira-junior", "Torto arado", "Itamar Vieira Junior", 264, ["drama"]],
  ["bem-vindos-a-livraria-hyunam-dong--hwang-bo-reum", "Bem-vindos à livraria Hyunam-dong", "Hwang Bo-reum", 272, ["romance", "humor"]],
  ["o-mestre-e-margarida--mikhail-bulgakov", "O mestre e Margarida", "Mikhail Bulgákov", 456, ["clássicos", "humor", "fantasia"]],
  ["a-amiga-genial--elena-ferrante", "A amiga genial", "Elena Ferrante", 336, ["drama", "romance"]],
  ["as-coisas-que-perdemos-no-fogo--mariana-enriquez", "As coisas que perdemos no fogo", "Mariana Enriquez", 192, ["terror", "suspense"]],
  ["rebecca--daphne-du-maurier", "Rebecca", "Daphne du Maurier", 448, ["suspense", "clássicos"]],
  ["jane-eyre--charlotte-bronte", "Jane Eyre", "Charlotte Brontë", 560, ["clássicos", "romance"]],
  ["hibisco-roxo--chimamanda-ngozi-adichie", "Hibisco roxo", "Chimamanda Ngozi Adichie", 328, ["drama"]],
  ["piranesi--susanna-clarke", "Piranesi", "Susanna Clarke", 256, ["fantasia", "suspense"]],
  ["a-casa-no-mar-ceruleo--tj-klune", "A casa no mar cerúleo", "TJ Klune", 320, ["fantasia", "humor"]],
  ["o-oceano-no-fim-do-caminho--neil-gaiman", "O oceano no fim do caminho", "Neil Gaiman", 208, ["fantasia", "terror"]],
  ["a-sombra-do-vento--carlos-ruiz-zafon", "A sombra do vento", "Carlos Ruiz Zafón", 464, ["suspense"]],
  ["um-homem-chamado-ove--fredrik-backman", "Um homem chamado Ove", "Fredrik Backman", 352, ["humor", "drama"]],
  ["mrs-dalloway--virginia-woolf", "Mrs Dalloway", "Virginia Woolf", 232, ["clássicos"]],
  ["pedro-paramo--juan-rulfo", "Pedro Páramo", "Juan Rulfo", 144, ["clássicos", "terror"]],
  ["grande-sertao-veredas--joao-guimaraes-rosa", "Grande sertão: veredas", "João Guimarães Rosa", 560, ["clássicos", "poesia"]],
];

export type LivroDaEscolha = { id: string; titulo: string; autor: string; capa?: string; paginas?: number; ano?: number; genero?: string };

export const LIVROS: (LivroDaEscolha & { generos: string[] })[] = LISTA.map(([arquivo, titulo, autor, paginas, generos]) => ({
  id: livroDaObra({ titulo, autor } as never).id,
  titulo, autor, paginas, generos, genero: generos[0], capa: `/capas-semana/${arquivo}.webp`,
}));

/** os do gosto da pessoa primeiro; os outros vêm depois, para a fileira nunca ficar vazia */
export function paraEscolher(gostos: string[], fora?: string) {
  const lista = LIVROS.filter((l) => l.id !== fora);
  if (!gostos.length) return lista;
  const afim = (l: (typeof LIVROS)[number]) => l.generos.some((g) => gostos.includes(g));
  return [...lista.filter(afim), ...lista.filter((l) => !afim(l))];
}
