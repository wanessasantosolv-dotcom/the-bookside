"use client";

import { capaIndisponivel } from "@/lib/validar-capa";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { useEffect, useState } from "react";

/** As fontes de catálogo usam o cache de imagens do próprio Bookside. */
export function urlCapaCache(capa?: string) {
  if (!capa || capa.startsWith("/") || capa.startsWith("data:") || capa.startsWith("blob:")) return capa;
  try {
    const u = new URL(capa);
    if (!["http:", "https:"].includes(u.protocol)) return capa;
    const hosts = ["books.google.com", "books.googleusercontent.com", "covers.openlibrary.org", "archive.org"];
    if (!hosts.some(h => u.hostname === h || u.hostname.endsWith("." + h))) return capa;
    u.protocol = "https:";
    return "/api/imagem?url=" + encodeURIComponent(u.href);
  } catch { return capa; }
}

/**
 * Capa do livro. Com `capa` (URL da Open Library) mostra a capa real;
 * sem capa, ou se a imagem falhar, mostra a lombada colorida com o título.
 */
export function CapaLivro({
  titulo,
  cor,
  capa,
  className = "",
  onFalha,
  carregarLogo = false,
  tentarDiretaEmParalelo = false,
}: {
  titulo: string;
  cor: string;
  capa?: string;
  className?: string;
  /** a imagem da capa não carregou */
  onFalha?: (capa: string) => void;
  carregarLogo?: boolean;
  /** Testa também a URL original, sem esperar o proxy falhar. */
  tentarDiretaEmParalelo?: boolean;
}) {
  // guarda qual endereço falhou: quando a capa muda, tenta de novo
  const [falhou, setFalhou] = useState<string>();
  const [usarDireta, setUsarDireta] = useState<string>();
  const [carregada, setCarregada] = useState<string>();
  const proxy = urlCapaCache(capa);
  const src = usarDireta === capa || (tentarDiretaEmParalelo && carregada === capa) ? capa : proxy;
  // Se a origem estiver mais rápida (ou já em cache no navegador), não espera o proxy.
  // A edição continua sendo exatamente a mesma URL escolhida/salva pelo leitor.
  useEffect(() => {
    if (!tentarDiretaEmParalelo || !capa || !proxy || proxy === capa) return;
    const imagem = new Image();
    imagem.onload = () => {
      if (!capaIndisponivel(capa, imagem.naturalWidth, imagem.naturalHeight)) {
        setCarregada(atual => atual === proxy ? atual : capa);
      }
    };
    imagem.src = capa;
    return () => { imagem.onload = null; };
  }, [tentarDiretaEmParalelo, capa, proxy]);
  const comImagem = !!src && falhou !== capa;
  function falha() {
    if (src !== capa && capa) { setUsarDireta(capa); return; }
    setFalhou(capa);
    if (capa) onFalha?.(capa);
  }
  return (
    <div
      aria-hidden
      data-capa
      className={`relative flex aspect-[2/3] flex-none items-end overflow-hidden rounded-[2px_4px_4px_2px] p-1.5 shadow-[inset_2px_0_0_rgba(0,0,0,.08),2px_4px_8px_-3px_rgba(43,20,32,.3)] ${className}`}
      style={{ background: cor }}
    >
      {comImagem ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={(el) => {
            /* imagem que já veio do cache antes de o React ligar o onLoad não avisa: confere aqui */
            if (el && el.complete && src) {
              const invalida = capaIndisponivel(capa ?? src, el.naturalWidth, el.naturalHeight);
              if (invalida || carregada !== src) queueMicrotask(() => invalida ? falha() : setCarregada(src));
            }
          }}
          src={src}
          alt=""
          loading={carregarLogo ? "eager" : "lazy"}
          fetchPriority={carregarLogo && tentarDiretaEmParalelo ? "high" : undefined}
          decoding="async"
          onLoad={(e) => {
            if (capaIndisponivel(capa ?? src ?? "", e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)) falha();
            else setCarregada(src);
          }}
          onError={falha}
          className={`absolute inset-0 size-full object-cover ${carregada === src ? "opacity-100" : "opacity-0"}`}
        />
      ) : null}
      {comImagem ? (
        <span className="absolute inset-y-0 left-0 w-[4%] bg-gradient-to-r from-black/10 to-transparent" />
      ) : (
        <span className="absolute inset-x-1.5 top-2 h-px bg-ouro/70" />
      )}
      <span
        className={`line-clamp-3 font-display text-[8px] leading-[1.15] font-semibold italic text-[#fffefa] ${comImagem && carregada === src ? "sr-only" : ""}`}
      >
        {tituloLimpo(titulo)}
      </span>
    </div>
  );
}
