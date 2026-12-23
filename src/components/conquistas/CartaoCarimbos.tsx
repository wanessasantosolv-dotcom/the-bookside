"use client";

import { ARTE_CARTOES, CARIMBOS, LETRAS, NUMEROS, type ArteCartao } from "@/lib/arte-cartoes";

/*
 * O cartão fidelidade de uma coleção: um carimbo por selo, cheio quando já foi
 * conquistado. Tudo em SVG com cores fixas, igual nos modos claro e escuro.
 */

export const arteDoCartao = (categoria: string): ArteCartao => ARTE_CARTOES[categoria] ?? ARTE_CARTOES["Entre segredos"];

const luz = (h: string) => [1, 3, 5].reduce((n, k, i) => n + parseInt(h.slice(k, k + 2), 16) * [0.3, 0.59, 0.11][i], 0);
/** a cor do cartão que dá leitura sobre papel claro */
export const corEscura = (a: ArteCartao) => (luz(a.fundo) < luz(a.tinta) ? a.fundo : a.tinta);

// inclinações fixas, para parecer carimbado à mão sem mudar a cada abertura
const GIROS = [-7, 4, -2, 8, -5, 2, 6, -8, 3, -4, 7, -1, 5];

function Marca({ arte, i, x, y, escala, cheio }: { arte: ArteCartao; i: number; x: number; y: number; escala: number; cheio: boolean }) {
  const [contorno, detalhe] = CARIMBOS[arte.carimbo][i % 5];
  const pos = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${GIROS[i % GIROS.length]}) scale(${escala.toFixed(2)})`;
  if (!cheio) return (
    <g transform={pos} fill="none" stroke={arte.tinta} strokeWidth={1.2 / escala} strokeLinecap="round" strokeLinejoin="round" opacity=".75">
      <path d={contorno} />
      {detalhe && arte.carimbo !== "mix" && arte.carimbo !== "balao" ? <path d={detalhe} opacity=".7" /> : null}
    </g>
  );
  return (
    <g transform={pos} strokeLinecap="round" strokeLinejoin="round">
      <path d={contorno} fill={arte.tinta} fillRule="evenodd" stroke={arte.tinta} strokeWidth={arte.carimbo === "chave" ? 0.6 : 1.6} />
      {detalhe ? <path d={detalhe} fill={arte.carimbo === "balao" ? arte.fundo : "none"} stroke={arte.fundo} strokeWidth="1.3" /> : null}
    </g>
  );
}

/** quantos carimbos em cada fileira */
function fileiras(n: number) {
  const linhas = n <= 3 ? 1 : n <= 8 ? 2 : n <= 18 ? 3 : 4;
  const base = Math.floor(n / linhas);
  return Array.from({ length: linhas }, (_, k) => base + (k < n % linhas ? 1 : 0)).filter(Boolean);
}

function Conta({ ganhos, total, x, y, cor, escala = 1 }: { ganhos: number; total: number; x: number; y: number; cor: string; escala?: number }) {
  const partes = [...String(ganhos), " ", "de", " ", ...String(total)];
  const larguras = partes.map((p) => (p === " " ? 4 : NUMEROS[p][1]));
  const soma = larguras.reduce((a, b) => a + b, 0);
  // cada letra é desenhada em volta do próprio centro
  const centros = larguras.map((l, k) => larguras.slice(0, k).reduce((a, b) => a + b, 0) + l / 2 - soma / 2);
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} fill={cor}>
      {partes.map((p, k) => (p === " " ? null : <path key={k} transform={`translate(${centros[k].toFixed(1)} 0)`} d={NUMEROS[p][0]} />))}
    </g>
  );
}

export function CartaoCarimbos({ categoria, ganhos, total, className }: { categoria: string; ganhos: number; total: number; className?: string }) {
  const arte = arteDoCartao(categoria);
  const linhas = fileiras(total);
  const maior = Math.max(...linhas);
  const passo = total <= 3 ? 46 : Math.min(36, (arte.largura - 32) / maior);
  const escala = total <= 3 ? 1.9 : Math.min(1.3, passo / 23.5);
  const altura = (arte.faixa[1] - arte.faixa[0]) / linhas.length;
  let i = 0;
  return (
    <svg viewBox="0 0 170 240" xmlns="http://www.w3.org/2000/svg" aria-hidden className={className}>
      <rect width="170" height="240" fill={arte.fundo} />
      {/* traços do próprio app (src/lib/arte-cartoes.ts), nada escrito por pessoas */}
      <g dangerouslySetInnerHTML={{ __html: arte.arte + arte.titulo }} />
      {linhas.map((q, l) => Array.from({ length: q }, (_, c) => {
        const k = i++;
        return <Marca key={k} arte={arte} i={k} x={arte.x + (c - (q - 1) / 2) * passo} y={arte.faixa[0] + altura * (l + 0.5) + (k % 3) - 1} escala={escala} cheio={k < ganhos} />;
      }))}
      <Conta ganhos={ganhos} total={total} x={85} y={arte.conta} cor={arte.tinta} />
    </svg>
  );
}

/** o topo do cartão aberto: o mesmo título, deitado */
export function CapaCarimbos({ categoria, ganhos, total, className }: { categoria: string; ganhos: number; total: number; className?: string }) {
  const arte = arteDoCartao(categoria);
  return (
    <svg viewBox="0 0 340 200" xmlns="http://www.w3.org/2000/svg" aria-hidden className={className}>
      <rect width="340" height="200" fill={arte.fundo} />
      <rect x="9" y="9" width="322" height="182" rx="6" fill="none" stroke={arte.tinta} strokeWidth="2" strokeLinecap="round" strokeDasharray=".5 7" />
      <g transform="translate(34 -14) scale(1.6)" dangerouslySetInnerHTML={{ __html: arte.titulo }} />
      <Marca arte={arte} i={0} x={40} y={156} escala={1.6} cheio />
      <Marca arte={arte} i={3} x={300} y={44} escala={1.6} cheio />
      <Conta ganhos={ganhos} total={total} x={arte.x === 85 ? 170 : 176} y={180} cor={arte.tinta} escala={1.25} />
    </svg>
  );
}

/** os carimbos de uma conquista só (um por nível), na lista do cartão aberto */
export function FilaCarimbos({ categoria, ganhos, total }: { categoria: string; ganhos: number; total: number }) {
  const arte = arteDoCartao(categoria);
  // sobre o papel do app, o carimbo usa a cor mais escura do cartão
  const cores = { ...arte, tinta: "currentColor", fundo: "var(--color-creme-quente)" };
  return (
    <svg viewBox={`0 0 ${total * 30} 30`} aria-hidden style={{ width: total * 34, maxWidth: "100%" }} className="block text-bordo">
      {Array.from({ length: total }, (_, k) => <Marca key={k} arte={cores} i={k} x={15 + k * 30} y={15} escala={1.15} cheio={k < ganhos} />)}
    </svg>
  );
}

const larguraDe = (t: string) => [...t].reduce((n, c) => n + (LETRAS[c]?.[1] ?? 70) + 8, 0);

/** o título quebrado em até duas linhas parecidas, para a letra ficar grande */
function linhasDoTitulo(titulo: string) {
  const t = titulo.toLocaleUpperCase("pt-BR");
  const palavras = t.split(" ");
  if (palavras.length < 2 || larguraDe(t) < 1300) return [t];
  return palavras.slice(1).map((_, k) => [palavras.slice(0, k + 1).join(" "), palavras.slice(k + 1).join(" ")])
    .sort((a, b) => Math.max(...a.map(larguraDe)) - Math.max(...b.map(larguraDe)))[0];
}

/** o topo da tela de uma conquista: o nome desenhado e um carimbo por nível */
export function CapaConquista({ categoria, titulo, ganhos, total, comConta, className }: { categoria: string; titulo: string; ganhos: number; total: number; comConta: boolean; className?: string }) {
  const arte = arteDoCartao(categoria);
  const linhas = linhasDoTitulo(titulo);
  const corpo = Math.min(linhas.length > 1 ? 0.13 : 0.19, 275 / Math.max(...linhas.map(larguraDe)));
  const alto = 300 * corpo * 0.86;
  const meio = 70;
  const passo = Math.min(42, 290 / total);
  const escala = Math.min(1.7, passo / 24);
  return (
    <svg viewBox="0 0 340 196" xmlns="http://www.w3.org/2000/svg" aria-hidden className={className}>
      <rect width="340" height="196" fill={arte.fundo} />
      <rect x="9" y="9" width="322" height="178" rx="8" fill="none" stroke={arte.tinta} strokeWidth="2" strokeLinecap="round" strokeDasharray=".5 7" />
      {linhas.map((l, k) => {
        let x = 0;
        const base = meio + alto * 0.42 + (k - (linhas.length - 1) / 2) * alto;
        return (
          <g key={l} transform={`translate(170 ${base.toFixed(1)}) rotate(-1.5) scale(${corpo.toFixed(4)}) translate(${(-larguraDe(l) / 2).toFixed(0)} 0)`} fill={arte.tinta}>
            {[...l].map((c, i) => {
              const aqui = x;
              x += (LETRAS[c]?.[1] ?? 70) + 8;
              return LETRAS[c] ? <path key={i} transform={`translate(${aqui} 0)`} d={LETRAS[c][0]} /> : null;
            })}
          </g>
        );
      })}
      {Array.from({ length: total }, (_, k) => <Marca key={k} arte={arte} i={k} x={170 + (k - (total - 1) / 2) * passo} y={130} escala={escala} cheio={k < ganhos} />)}
      {comConta ? <Conta ganhos={ganhos} total={total} x={170} y={173} cor={arte.tinta} escala={1.15} /> : null}
    </svg>
  );
}

/** um carimbo sozinho, para as listas de níveis */
export function CarimboSolto({ categoria, i, cheio, cor, papel, tamanho = 34 }: { categoria: string; i: number; cheio: boolean; cor: string; papel: string; tamanho?: number }) {
  const arte = { ...arteDoCartao(categoria), tinta: cor, fundo: papel };
  return <svg viewBox="0 0 30 30" width={tamanho} height={tamanho} aria-hidden className="flex-none"><Marca arte={arte} i={i} x={15} y={15} escala={1.15} cheio={cheio} /></svg>;
}
