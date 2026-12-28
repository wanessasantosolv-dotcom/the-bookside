"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { Botao } from "@/components/ui/Botao";

const ZOOM_MAX = 4;

/**
 * Formatos de corte. O quadro tem a MESMA proporção de onde a imagem aparece:
 * - foto: círculo 1:1
 * - capa (perfil): 2:1, como no celular; `guia` marca a faixa do meio que
 *   aparece no topo do perfil no computador (mais largo e baixo)
 * - clube: 3:1, como no celular; no computador a capa vai de ponta a ponta
 *   (5:1), então `guia` marca a faixa do meio que aparece lá
 * - livro: capa de livro 2:3
 */
type Formato = {
  qw: number;
  qh: number;
  sw: number;
  sh: number;
  titulo: string;
  redondo: boolean;
  qualidade: number;
  guia?: number;
  /** a imagem pode ficar menor que o quadro; a sobra é preenchida com a cor do canto dela */
  encolhe?: boolean;
};
const FORMATOS: Record<"foto" | "fotoDoClube" | "capa" | "clube" | "livro", Formato> = {
  // tamanhos de saída: as imagens ficam guardadas no perfil (base64) e descem pela rede a cada leitura
  foto: { qw: 260, qh: 260, sw: 320, sh: 320, titulo: "ajuste sua foto", redondo: true, qualidade: 0.8 },
  fotoDoClube: { qw: 260, qh: 260, sw: 320, sh: 320, titulo: "ajuste a foto do clube", redondo: true, qualidade: 0.84, encolhe: true },
  capa: { qw: 300, qh: 150, sw: 1400, sh: 700, titulo: "ajuste a capa", redondo: false, qualidade: 0.76, guia: 0.47 },
  clube: { qw: 330, qh: 110, sw: 1200, sh: 400, titulo: "ajuste a capa do clube", redondo: false, qualidade: 0.76, guia: 0.6 },
  livro: { qw: 200, qh: 300, sw: 300, sh: 450, titulo: "ajuste a capa do livro", redondo: false, qualidade: 0.78 },
};

/** a cor do canto de cima: logo em fundo liso continua liso quando encolhe */
function corDoCanto(img: HTMLImageElement) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fdf9f3";
    ctx.fillRect(0, 0, 1, 1);
    ctx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  } catch {
    return "#fdf9f3";
  }
}

type Props = {
  /** endereço da imagem (object URL ou data URL) */
  src: string;
  formato?: keyof typeof FORMATOS;
  onCancelar: () => void;
  /** capa: onde fica a faixa do computador (0 = topo da foto, 100 = base) */
  posY?: number;
  onPronto: (dataUrl: string, posY?: number) => void;
};

/**
 * Janela para ajustar a foto de perfil: arrastar para posicionar,
 * zoom pela barra, pelo gesto de pinça ou pela rodinha do mouse.
 */
export function AjustarFoto({ src, formato = "foto", posY = 50, onCancelar, onPronto }: Props) {
  const { qw: QW0, qh: QH0, sw: SW, sh: SH, titulo: textoTitulo, redondo, qualidade, guia, encolhe } = FORMATOS[formato];
  // o quadro cabe na tela (no celular fica menor, na mesma proporção)
  const [QW] = useState(() => (typeof window === "undefined" ? QW0 : Math.min(QW0, window.innerWidth - 48)));
  const QH = Math.round((QW * QH0) / QW0);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [erro,setErro]=useState(false);
  const [falhaAoUsar,setFalhaAoUsar]=useState<string|null>(null);
  const [zoom, setZoom] = useState(1);
  const [fundo, setFundo] = useState<string | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  // centro da faixa "no computador", em fração da altura do quadro
  const [faixa, setFaixa] = useState(() => (guia ? (posY / 100) * (1 - guia) + guia / 2 : 0.5));
  const moverFaixa = (d: number) => guia && setFaixa((c) => Math.min(1 - guia / 2, Math.max(guia / 2, c + d)));
  const toques = useRef(new Map<number, { x: number; y: number }>());
  const pinca = useRef<{ dist: number; zoom: number } | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const i = new Image();
    setErro(false);
    i.onload = () => {
      setImg(i);
      if (encolhe) setFundo(corDoCanto(i));
    };
    i.onerror = () => setErro(true);
    i.src = src;
    return ()=>{i.onload=null;i.onerror=null};
  }, [src, encolhe]);

  useEffect(() => {
    titulo.current?.focus();
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onCancelar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onCancelar]);

  const base = img ? Math.max(QW / img.naturalWidth, QH / img.naturalHeight) : 1;
  // até onde dá para encolher: a imagem inteira cabendo no círculo, com folga
  const zoomMin = encolhe && img ? Math.min(0.5, (Math.min(QW / img.naturalWidth, QH / img.naturalHeight) / base) * 0.7) : 1;
  const largura = img ? img.naturalWidth * base * zoom : QW;
  const altura = img ? img.naturalHeight * base * zoom : QH;

  /** maior que o quadro, cobre tudo; menor, fica dentro dele */
  function limitar(p: { x: number; y: number }, l = largura, a = altura) {
    const mx = Math.abs(l - QW) / 2;
    const my = Math.abs(a - QH) / 2;
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  }

  function mudarZoom(z: number) {
    const novo = Math.min(ZOOM_MAX, Math.max(zoomMin, z));
    if (!img) return setZoom(novo);
    const l = img.naturalWidth * base * novo;
    const a = img.naturalHeight * base * novo;
    setPos((p) => limitar({ x: (p.x * novo) / zoom, y: (p.y * novo) / zoom }, l, a));
    setZoom(novo);
  }

  function apertar(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (toques.current.size === 2) {
      const [a, b] = [...toques.current.values()];
      pinca.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    const antes = toques.current.get(e.pointerId);
    if (!antes) return;
    toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (toques.current.size === 2 && pinca.current) {
      const [a, b] = [...toques.current.values()];
      mudarZoom((pinca.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinca.current.dist);
    } else if (toques.current.size === 1) {
      const dy = e.clientY - antes.y;
      const novo = limitar({ x: pos.x + e.clientX - antes.x, y: pos.y + dy });
      setPos(novo);
      // a foto não sobe/desce mais: quem anda é a faixa do computador
      const sobra = pos.y + dy - novo.y;
      if (guia && sobra) moverFaixa(-sobra / QH);
    }
  }

  function soltar(e: PointerEvent<HTMLDivElement>) {
    toques.current.delete(e.pointerId);
    if (toques.current.size < 2) pinca.current = null;
  }

  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    const passo = e.shiftKey ? 30 : 10;
    const d = { ArrowLeft: [passo, 0], ArrowRight: [-passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }[e.key];
    if (d) {
      e.preventDefault();
      const novo = limitar({ x: pos.x + d[0], y: pos.y + d[1] });
      setPos(novo);
      const sobra = pos.y + d[1] - novo.y;
      if (guia && sobra) moverFaixa(-sobra / QH);
    } else if (e.key === "+" || e.key === "=") mudarZoom(zoom + 0.1);
    else if (e.key === "-") mudarZoom(zoom - 0.1);
  }

  function rodinha(e: WheelEvent<HTMLDivElement>) {
    mudarZoom(zoom - e.deltaY * 0.002);
  }

  function pronto() {
    if (!img) {
      setFalhaAoUsar("a imagem ainda está abrindo. espere um instante e toque de novo.");
      return;
    }
    setFalhaAoUsar(null);
    const k = largura / img.naturalWidth; // px na tela por px da imagem
    const esquerda = QW / 2 + pos.x - largura / 2;
    const topo = QH / 2 + pos.y - altura / 2;
    const canvas = document.createElement("canvas");
    canvas.width = SW;
    canvas.height = SH;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    if (encolhe) {
      ctx.fillStyle = fundo ?? "#fdf9f3";
      ctx.fillRect(0, 0, SW, SH);
      const s = SW / QW;
      ctx.drawImage(img, esquerda * s, topo * s, img.naturalWidth * k * s, img.naturalHeight * k * s);
    } else ctx.drawImage(img, -esquerda / k, -topo / k, QW / k, QH / k, 0, 0, SW, SH);
    try {
      const dados = canvas.toDataURL("image/jpeg", qualidade);
      onPronto(dados, guia ? Math.round(((faixa - guia / 2) / (1 - guia)) * 100) : undefined);
    } catch {
      setFalhaAoUsar("não deu pra salvar esta imagem. tente outra ou tente de novo.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#38252c]/70 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-ajustar"
    >
      <div className={`max-h-[94dvh] w-full overflow-y-auto animate-subir rounded-t-[20px] bg-creme px-5 pt-5 pb-[max(32px,calc(env(safe-area-inset-bottom)+16px))] sm:rounded-[20px] ${QW0 > 400 ? "max-w-[560px]" : "max-w-[430px]"}`}>
        <h2
          id="titulo-ajustar"
          ref={titulo}
          tabIndex={-1}
          style={{ outline: "none" }}
          className="font-revista text-[24px] leading-tight text-ameixa"
        >
          {textoTitulo[0].toUpperCase()+textoTitulo.slice(1)}
        </h2>
        <p className="mt-1 text-[13px] text-cinza">
          Arraste a imagem para posicionar e ajuste a aproximação.
          {guia ? " A faixa tracejada indica a área visível em telas largas." : ""}
        </p>

        <div
          role="application"
          tabIndex={0}
          aria-label="área da foto: arraste ou use as setas para mover; + e − para zoom"
          onPointerDown={apertar}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onKeyDown={teclado}
          onWheel={rodinha}
          className={`relative mx-auto mt-5 max-w-full cursor-grab touch-none overflow-hidden bg-linha ${redondo ? "rounded-full" : "rounded-md"} outline-none select-none focus-visible:ring-2 focus-visible:ring-bordo focus-visible:ring-offset-4 focus-visible:ring-offset-creme active:cursor-grabbing`}
          style={{ width: QW, height: QH, ...(fundo ? { background: fundo } : {}) }}
        >
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
              style={{
                width: largura,
                height: altura,
                transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              {erro ? <span role="alert" className="text-sm text-cinza">Não foi possível abrir a imagem</span> : <Carregamento texto="abrindo imagem…"/>}
            </div>
          )}
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-0 ring-2 ring-creme/80 ring-inset ${redondo ? "rounded-full" : "rounded-md"}`}
          />
          {guia ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 border-y-2 border-dashed border-creme/90 shadow-[0_0_0_999px_rgba(43,20,32,.28)]"
              style={{ top: `${(faixa - guia / 2) * 100}%`, height: `${guia * 100}%` }}
            >
              <span className="absolute top-1 right-1.5 rounded-pill bg-ameixa/70 px-2 py-0.5 text-[11px] font-semibold tracking-[.08em] text-creme">
                no computador
              </span>
            </span>
          ) : null}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2"><span className="text-[13px] font-semibold text-ameixa">Zoom</span><button type="button" onClick={()=>{setZoom(1);setPos({x:0,y:0});setFaixa(0.5)}} className="min-h-10 text-xs font-semibold text-bordo">Centralizar imagem</button></div>
        <label className="flex items-center gap-3">
          <span aria-hidden className="text-sm text-cinza">
            −
          </span>
          <span className="sr-only">zoom</span>
          <input
            type="range"
            min={zoomMin}
            max={ZOOM_MAX}
            step={0.01}
            value={zoom}
            onChange={(e) => mudarZoom(Number(e.target.value))}
            className="h-11 flex-1 accent-bordo"
          />
          <span aria-hidden className="text-lg text-cinza">
            +
          </span>
        </label>

        {guia ? <div className="mt-2 rounded-xl border border-linha bg-creme-quente p-3"><div className="flex items-center justify-between gap-3"><label htmlFor="ajuste-desktop" className="text-[13px] font-semibold text-ameixa">Enquadramento no computador</label><span className="text-xs text-ameixa/70">{Math.round(((faixa-guia/2)/(1-guia))*100)}%</span></div><input id="ajuste-desktop" type="range" min={0} max={100} step={1} value={Math.round(((faixa-guia/2)/(1-guia))*100)} onChange={e=>setFaixa(guia/2+Number(e.target.value)/100*(1-guia))} className="h-10 w-full accent-bordo"/><div className="flex justify-between text-[11px] text-ameixa/70"><span>Topo</span><span>Base</span></div></div>:null}
        <div className="mt-4 flex gap-2.5">
          <Botao variante="contorno" className="flex-1" onClick={onCancelar}>
            Cancelar
          </Botao>
          <Botao className="flex-1" onClick={pronto}>
            {formato==="capa"||formato==="clube"?"Usar capa":"Usar foto"}
          </Botao>
        </div>
        {falhaAoUsar ? <p role="alert" className="mt-2 text-[13px] text-bordo">{falhaAoUsar}</p> : null}
      </div>
    </div>
  );
}
