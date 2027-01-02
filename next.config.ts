import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // as telas são montadas no aparelho: a casca de uma tela já aberta pode ser reaproveitada ao voltar
  experimental: { staleTimes: { dynamic: 300, static: 600 } },
  // "ler junto" virou co-read: links, favoritos e convites antigos continuam funcionando
  // (o ?codigo= do convite segue junto no redirecionamento)
  async redirects() {
    return [
      // o livreiro saiu do app: atalhos antigos caem no explorar
      { source: "/descobrir/biblioteca", destination: "/descobrir", permanent: false },
      { source: "/ler-junto", destination: "/co-read", permanent: true },
      { source: "/ler-junto/novo", destination: "/co-read/novo", permanent: true },
      { source: "/ler-junto/:id", destination: "/co-read/:id", permanent: true },
      // links de listas já compartilhados: descobrir tem página própria (a busca do endereço segue junto)
      { source: "/inicio", has: [{ type: "query", key: "aba", value: "descobrir" }], destination: "/descobrir", permanent: false },
      // os desafios moram em juntos: convites (?codigo=), favoritos e endereços antigos continuam valendo
      { source: "/desafios", destination: "/juntos?ver=desafios", permanent: false },
      { source: "/inicio", has: [{ type: "query", key: "aba", value: "desafios" }], destination: "/juntos?ver=desafios", permanent: false },
      { source: "/comunidade", has: [{ type: "query", key: "aba", value: "desafios" }], destination: "/juntos?ver=desafios", permanent: false },
      // o cadastro antigo tinha nove passos: quem parou no meio cai no único que ficou
      { source: "/criar-conta", destination: "/entrar?passo=8", permanent: false },
      { source: "/criar-perfil/:passo(dados|objetivo|privacidade|gente|cara|avisos)", destination: "/criar-perfil/nome", permanent: false },
      { source: "/criar-perfil/estante/:resto*", destination: "/criar-perfil/nome", permanent: false },
      { source: "/bem-vinda/:passo(clube|primeiro-livro)", destination: "/inicio", permanent: false },
      { source: "/perfil/configuracoes", destination: "/configuracoes", permanent: true },
      // o teste antigo deu lugar a nas entrelinhas
      // o editor de story antigo saiu: o endereço leva para a tela atual (tipo, livro e mês seguem juntos)
      { source: "/story/editor", destination: "/story", permanent: false },
      { source: "/teste", destination: "/nas-entrelinhas", permanent: false },
      { source: "/teste/:caminho*", destination: "/nas-entrelinhas", permanent: false },
    ];
  },
};

export default nextConfig;
