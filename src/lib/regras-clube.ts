export const frequencias=[{id:"livre",nome:"Sem frequência fixa"},{id:"mensal",nome:"Um livro por mês"},{id:"quinzenal",nome:"Um livro a cada 15 dias"},{id:"bimestral",nome:"Um livro a cada dois meses"}] as const;
export type Frequencia=(typeof frequencias)[number]["id"];
export type RegrasClube={frequencia:Frequencia;combinados:string};
export function regrasDoClube(v:unknown):RegrasClube{
 const r=v&&typeof v==="object"&&"regras" in v?v.regras:null;
 const o=r&&typeof r==="object"?r as Record<string,unknown>:{};
 return {frequencia:frequencias.find(f=>f.id===o.frequencia)?.id??"livre",combinados:typeof o.combinados==="string"?o.combinados.slice(0,1500):""};
}
export function identidadeComRegras(visual:object|null,anterior:unknown){
 const regras=regrasDoClube(anterior);
 return regras.frequencia==="livre"&&!regras.combinados?visual:{...visual,regras};
}
