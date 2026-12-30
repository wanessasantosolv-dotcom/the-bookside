/** a foto que a pessoa escolhe para a arte: nada sai do aparelho */
export type FotoDaArte = { inteira: string; borrada: string };

const tela = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const x = c.getContext("2d")!;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = "high";
  return { c, x };
};

/** abre a foto já no tamanho da arte e prepara a versão desfocada que aparece dentro do vidro */
export async function prepararFoto(arquivo: File): Promise<FotoDaArte> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const [w, h] = [img.naturalWidth, img.naturalHeight];
    const f = Math.min(1, 1920 / Math.max(w, h));
    const cheia = tela(w * f, h * f);
    cheia.x.drawImage(img, 0, 0, cheia.c.width, cheia.c.height);
    // encolher e crescer aos poucos desfoca igual em qualquer navegador (o filtro do canvas não existe em alguns iPhones)
    let de = cheia.c;
    for (const lado of [480, 160, 54, 26, 54, 120, 260, 520]) {
      const g = lado / Math.max(w, h);
      const passo = tela(w * g, h * g);
      passo.x.drawImage(de, 0, 0, passo.c.width, passo.c.height);
      de = passo.c;
    }
    return { inteira: cheia.c.toDataURL("image/jpeg", 0.9), borrada: de.toDataURL("image/jpeg", 0.85) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
