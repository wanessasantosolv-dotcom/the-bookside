import { Confirmacao } from "@/components/ui/Confirmacao";
import { AberturaApp } from "@/components/AberturaApp";
import { Aparencia } from "@/components/Aparencia";
import { PerguntaSeTerminou } from "@/components/PerguntaSeTerminou";
import { CompletarPaginas } from "@/lib/dados-da-edicao";
import { PerguntaComecar } from "@/components/clube/PerguntaComecar";
import { PerguntaQuemVe } from "@/components/livro/PerguntaQuemVe";
import { Celebracao } from "@/components/Celebracao";
import { AvisoConquista } from "@/components/conquistas/Conquistas";
import { scriptAparencia } from "@/lib/aparencia";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AvisoOffline } from "@/components/AvisoOffline";
import { PerfilHidratacao } from "@/components/PerfilHidratacao";
import { AquecerCapas } from "@/components/AquecerCapas";
import { RegistrarSW } from "@/components/RegistrarSW";
import { AteAqui } from "@/components/leituras/AteAqui";
import { FolhaDeRegistro } from "@/components/leituras/FolhaDeRegistro";
import { AdiantarTelas, TransicaoDaCapa } from "@/components/TransicaoDaCapa";
import { Microanimacoes } from "@/components/Microanimacoes";
import { AnalyticsBookside } from "@/components/AnalyticsBookside";
import { RastroNavegacao } from "@/components/Voltar";
import "./globals.css";

/*
 * Fontes guardadas no próprio projeto (src/fonts), para o build não depender
 * de baixar nada do Google Fonts. Licenças em src/fonts/README.md.
 */
const playfair = localFont({
  src: [
    {
      path: "../fonts/playfair-display-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../fonts/playfair-display-latin-600-italic.woff2",
      weight: "600",
      style: "italic",
    },
    {
      path: "../fonts/playfair-display-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../fonts/playfair-display-latin-700-italic.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-playfair",
  display: "swap",
});

const dmSerif = localFont({
  src: [
    {
      path: "../fonts/dm-serif-display-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/dm-serif-display-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-dm-serif",
  display: "swap",
});

const inter = localFont({
  src: "../fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const specialElite = localFont({
  src: "../fonts/special-elite-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-special-elite",
  display: "swap",
});

// estilo "revista" (teste e versão web)
const fraunces = localFont({
  src: [
    {
      path: "../fonts/fraunces-latin-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../fonts/fraunces-latin-wght-italic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = localFont({
  src: "../fonts/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-manrope",
  display: "swap",
});

// as letras dos selos dos clubes: só baixam quando um selo usa

const spaceMono = localFont({
  src: [
    {
      path: "../fonts/space-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/space-mono-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "the bookside",
  description:
    "read ✦ track ✦ belong — sua estante, suas leituras e seus clubes.",
  applicationName: "the bookside",
  // no iPhone, "Adicionar à Tela de Início" abre em tela cheia, com este nome e ícone
  appleWebApp: { capable: true, title: "bookside", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png?v=4", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-96.png?v=4", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#701526",
  width: "device-width",
  initialScale: 1,
  // usa a tela toda no iPhone (o menu de baixo já respeita a barrinha do home)
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${playfair.variable} ${dmSerif.variable} ${inter.variable} ${specialElite.variable} ${fraunces.variable} ${manrope.variable} ${spaceMono.variable}`}
    >
      <head>
        {/* No Android instalado, a abertura do sistema já cobre o carregamento. Detecta antes da primeira pintura. */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){if(/Android/i.test(navigator.userAgent)&&(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches)){document.documentElement.dataset.aberturaNativa="1";}else{document.documentElement.dataset.aberturaAtiva="1";}})();` }} />
        <link rel="preload" as="image" href="/brand/wordmark-creme-base.png" />
        <link rel="preload" as="image" href="/brand/wordmark-creme-estrela.png" />
        {/* aplica o modo escuro antes de pintar a página */}
        <script dangerouslySetInnerHTML={{ __html: scriptAparencia }} />
      </head>
      <body>
        <AberturaApp />
        <PerfilHidratacao />
        <Microanimacoes />
        <AdiantarTelas />
        <TransicaoDaCapa />
        <FolhaDeRegistro />
        <AteAqui />
        <RegistrarSW />
        <AquecerCapas />
        <AnalyticsBookside />
        <Aparencia />
        <Celebracao />
        <PerguntaSeTerminou />
        <PerguntaQuemVe />
        <PerguntaComecar />
        <CompletarPaginas />
        <AvisoConquista />
        <AvisoOffline />
        <RastroNavegacao />
        <Confirmacao />
        {children}
      </body>
    </html>
  );
}
