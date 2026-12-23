/** Lombada costuma vir TODA EM MAIÚSCULAS: devolve o nome escrito como gente escreve. */
const MIUDAS = new Set("a o as os um uma e de da do das dos em no na nos nas para pra por com sem que ao à às the of and in on".split(" "));

export function arrumarCaixa(texto: string) {
  const t = texto.trim();
  // só mexe quando não há nenhuma minúscula: "Fique comigo" fica como está
  if (t !== t.toLocaleUpperCase("pt-BR")) return t;
  return t
    .toLocaleLowerCase("pt-BR")
    .split(" ")
    .map((p, i, todas) =>
      (i > 0 && MIUDAS.has(p) && !/[:.!?]$/.test(todas[i - 1])) ? p : p.replace(/(^|[.\-'’(])(\p{L})/gu, (_, antes: string, letra: string) => antes + letra.toLocaleUpperCase("pt-BR")),
    )
    .join(" ");
}
