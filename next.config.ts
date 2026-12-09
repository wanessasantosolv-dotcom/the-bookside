import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "ler junto" virou co-read: links, favoritos e convites antigos continuam funcionando
  // (o ?codigo= do convite segue junto no redirecionamento)
  async redirects() {
    return [
      { source: "/ler-junto", destination: "/co-read", permanent: true },
      { source: "/ler-junto/novo", destination: "/co-read/novo", permanent: true },
      { source: "/ler-junto/:id", destination: "/co-read/:id", permanent: true },
      // os desafios têm página própria; os endereços de quando eram uma aba continuam valendo
      { source: "/inicio", has: [{ type: "query", key: "aba", value: "desafios" }], destination: "/desafios", permanent: false },
      { source: "/comunidade", has: [{ type: "query", key: "aba", value: "desafios" }], destination: "/desafios", permanent: false },
      { source: "/perfil/configuracoes", destination: "/configuracoes", permanent: true },
      // o teste antigo deu lugar a nas entrelinhas
      { source: "/teste", destination: "/nas-entrelinhas", permanent: false },
      { source: "/teste/:caminho*", destination: "/nas-entrelinhas", permanent: false },
    ];
  },
};

export default nextConfig;
