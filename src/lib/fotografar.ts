"use client";

import { toJpeg, toPng } from "html-to-image";

/** uma imagem que não abre derrubaria a arte inteira: vira um pixel transparente */
const VAZIA = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type Opcoes = Parameters<typeof toPng>[1];

// O proxy /api/imagem distingue os livros pela query. Nunca use apenas o pathname
// como chave de cache do html-to-image: ele faria capas diferentes parecerem iguais.
export const OPCOES_CAPTURA = { includeQueryParams: true, cacheBust: false, imagePlaceholder: VAZIA } as const;

/** Espera as capas reais e a atualização visual do componente, com limite de tempo. */
export async function aguardarImagensDaCaptura(no: HTMLElement) {
  const fim = Date.now() + 8000;
  let anterior = "";
  // Uma capa pode trocar do proxy para a URL original após o primeiro erro.
  do {
    const imagens = Array.from(no.querySelectorAll("img"));
    const fontes = imagens.map(img => img.src).join("\n");
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all(imagens.map(async img => {
          img.loading = "eager";
          try { await img.decode(); } catch { /* a capa exibe o título se falhar */ }
        })),
        new Promise<void>(resolve => { timer = setTimeout(resolve, Math.max(0, fim - Date.now())); }),
      ]);
    } finally { clearTimeout(timer); }
    // Dá ao React e ao navegador tempo para revelar as imagens já carregadas.
    await new Promise<void>(resolve => {
      const t = setTimeout(resolve, 100);
      requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); resolve(); }));
    });
    if (fontes === anterior && Array.from(no.querySelectorAll("img")).every(img => img.complete)) break;
    anterior = fontes;
  } while (Date.now() < fim);
}

/**
 * Troca cada <img> do bloco por uma cópia embutida (data:) antes de virar
 * imagem. No Safari do iPhone, sem isso as capas saem em branco: a primeira
 * "foto" acontece antes de as imagens entrarem.
 */
async function embutirImagens(no: HTMLElement) {
  const trocadas: [HTMLImageElement, string | null, string | null][] = [];
  await Promise.all(
    Array.from(no.querySelectorAll("img")).map(async (img) => {
      const src = img.currentSrc || img.src;
      if (!src || src.startsWith("data:")) return;
      const trocar = async (dados: string) => {
        trocadas.push([img, img.getAttribute("src"), img.getAttribute("srcset")]);
        img.removeAttribute("srcset");
        img.src = dados;
        await img.decode().catch(() => undefined);
      };
      try {
        const resposta = await fetch(src, { cache: "force-cache", signal: AbortSignal.timeout(8000) });
        if (!resposta.ok) return await trocar(VAZIA);
        const blob = await resposta.blob();
        const dados = await new Promise<string>((ok, erro) => {
          const leitor = new FileReader();
          leitor.onload = () => ok(String(leitor.result));
          leitor.onerror = erro;
          leitor.readAsDataURL(blob);
        });
        await trocar(dados);
      } catch {
        // sem a capa: segue com a cor do livro
        await trocar(VAZIA);
      }
    }),
  );
  return () => trocadas.forEach(([img, src, srcset]) => {
    if (src === null) img.removeAttribute("src");
    else img.setAttribute("src", src);
    if (srcset === null) img.removeAttribute("srcset");
    else img.setAttribute("srcset", srcset);
  });
}

/** PNG de um bloco da página, com as capas garantidas (inclusive no iPhone) */
export async function fotografarPng(no: HTMLElement, opcoes: Opcoes = {}) {
  await aguardarImagensDaCaptura(no);
  const desfazer = await embutirImagens(no);
  try {
    // a primeira passada "aquece" o Safari; a segunda sai completa
    await toPng(no, { ...opcoes, ...OPCOES_CAPTURA }).catch(() => undefined);
    return await toPng(no, { ...opcoes, ...OPCOES_CAPTURA });
  } finally {
    desfazer();
  }
}

/** JPEG de um bloco (para o PDF), com o mesmo cuidado */
export async function fotografarJpeg(no: HTMLElement, opcoes: Opcoes = {}) {
  await aguardarImagensDaCaptura(no);
  const desfazer = await embutirImagens(no);
  try {
    await toJpeg(no, { ...opcoes, ...OPCOES_CAPTURA }).catch(() => undefined);
    return await toJpeg(no, { ...opcoes, ...OPCOES_CAPTURA });
  } finally {
    desfazer();
  }
}
