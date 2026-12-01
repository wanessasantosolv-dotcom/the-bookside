export const direcoesInicio = [
  { id: "atual", nome: "Versão atual" },
  { id: "essencial", nome: "Editorial essencial" },
  { id: "cromatico", nome: "Editorial cromático" },
  { id: "premium", nome: "Aplicativo premium" },
  { id: "mescla", nome: "Premium cromático" },
] as const;

export type DirecaoInicio = (typeof direcoesInicio)[number]["id"];
