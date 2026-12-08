import {identidadeComRegras} from "@/lib/regras-clube";
export const modelosFicha = [
  { id: "essencial", nome: "Essencial", descricao: "Nota geral e resenha com aviso de spoiler." },
  { id: "comentada", nome: "Comentada", descricao: "Nota, resenha e estrelas para cada aspecto da obra." },
  { id: "caderno", nome: "Caderno", descricao: "Todos os campos da Comentada, mais personagem favorito e uma citação." },
] as const;

export type ModeloFicha = (typeof modelosFicha)[number]["id"];

export function modeloDaFicha(config: unknown): ModeloFicha {
  const id = config && typeof config === "object" && "modeloFicha" in config ? config.modeloFicha : null;
  return modelosFicha.find((modelo) => modelo.id === id)?.id ?? "caderno";
}

export function identidadeComModelo(visual: object | null, anterior: unknown) {
  const modeloFicha = modeloDaFicha(anterior);
  return identidadeComRegras(modeloFicha === "caderno" ? visual : { ...visual, modeloFicha }, anterior);
}
