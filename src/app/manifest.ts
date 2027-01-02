import type { MetadataRoute } from "next";

/** Deixa o site instalável como app (iPhone: Safari → compartilhar → Adicionar à Tela de Início). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "the bookside",
    short_name: "bookside",
    description: "read ✦ track ✦ belong — sua estante, suas leituras e seus clubes.",
    lang: "pt-BR",
    start_url: "/inicio",
    scope: "/",
    display: "standalone",
    // a tela de abertura usa o mesmo bordô do ícone: vira uma tela cheia com a
    // marca, em vez de um quadrado escuro no meio de um fundo claro
    background_color: "#701526",
    theme_color: "#701526",
    icons: [
      { src: "/icons/icon-192.png?v=3", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=3", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png?v=3", sizes: "512x512", type: "image/png", purpose: "maskable" },
      // o Android instalado usa este no lugar do ícone colorido, que nas notificações vira um quadrado branco
      { src: "/icons/icon-uma-cor-192.png", sizes: "192x192", type: "image/png", purpose: "monochrome" },
      { src: "/icons/icon-uma-cor-512.png", sizes: "512x512", type: "image/png", purpose: "monochrome" },
    ],
  };
}
