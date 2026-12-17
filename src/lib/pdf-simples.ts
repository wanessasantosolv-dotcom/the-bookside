/** PDF mínimo: uma imagem JPEG por página (A5). Evita depender da impressão do navegador, que no iPhone sai preta. */
export type PaginaPdf = { jpeg: Uint8Array; largura: number; altura: number };

const A5 = { w: 419.53, h: 595.28 };

export function montarPdf(paginas: PaginaPdf[]): Blob {
  const enc = new TextEncoder();
  const partes: Uint8Array[] = [];
  const posicoes: number[] = [];
  let tamanho = 0;
  const por = (b: Uint8Array | string) => { const u = typeof b === "string" ? enc.encode(b) : b; partes.push(u); tamanho += u.length; };
  const objeto = (n: number, corpo: (Uint8Array | string)[]) => { posicoes[n] = tamanho; por(`${n} 0 obj\n`); corpo.forEach(por); por("\nendobj\n"); };

  por("%PDF-1.4\n");
  const filhos = paginas.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  objeto(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  objeto(2, [`<< /Type /Pages /Kids [${filhos}] /Count ${paginas.length} >>`]);
  paginas.forEach((p, i) => {
    const base = 3 + i * 3;
    const escala = Math.min(A5.w / p.largura, A5.h / p.altura);
    const w = p.largura * escala, h = p.altura * escala;
    const x = (A5.w - w) / 2, y = (A5.h - h) / 2;
    const conteudo = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
    objeto(base, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A5.w} ${A5.h}] /Resources << /XObject << /Im0 ${base + 2} 0 R >> >> /Contents ${base + 1} 0 R >>`]);
    objeto(base + 1, [`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`]);
    objeto(base + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.largura} /Height ${p.altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, "\nendstream"]);
  });
  const total = 3 + paginas.length * 3;
  const xref = tamanho;
  por(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) por(`${String(posicoes[n]).padStart(10, "0")} 00000 n \n`);
  por(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(partes as BlobPart[], { type: "application/pdf" });
}
