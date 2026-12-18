/** Placeholders e imagens quebradas não devem aparecer como capas de livro. */
export function capaIndisponivel(url: string, largura: number, altura: number): boolean {
  if (!Number.isFinite(largura) || !Number.isFinite(altura) || largura < 20 || altura < 20) return true;
  if (/no[-_ ]?image|image[-_ ]?not[-_ ]?available|no[-_ ]?cover|nocover/i.test(url)) return true;
  // A Amazon devolve frequentemente "No image available" como uma imagem horizontal
  // válida (HTTP 200). Não confundir capas claras ou capas quadradas de outras fontes.
  try {
    const host = new URL(url).hostname;
    if (/(^|\.)(media-amazon\.com|ssl-images-amazon\.com|images-amazon\.com|amazon\.com|amazon\.com\.br)$/.test(host) && largura >= altura * 1.1) return true;
  } catch { /* URLs locais e data URIs: só as dimensões importam. */ }
  return false;
}
