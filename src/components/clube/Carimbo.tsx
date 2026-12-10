"use client";

import { useId } from "react";
import { DesenhoDoPremio } from "@/components/clube/DesenhoDoPremio";
import type { SeloDoClube } from "@/components/clube/selos";

const ESTRELA = "M12 1l2.7 6.4 6-2.6-1.9 6.4 5 3.4-6.3 1.8.2 6.6-5.7-3.8-5.7 3.8.2-6.6-6.3-1.8 5-3.4-1.9-6.4 6 2.6z";
const DENTES = Array.from({ length: 36 }, (_, i) => {
  const a = (i * 10 * Math.PI) / 180;
  return { x: +(60 + 54 * Math.cos(a)).toFixed(2), y: +(60 + 54 * Math.sin(a)).toFixed(2) };
});

/** o carimbo do clube: o nome em volta, o desenho no meio; apagado enquanto não é conquistado */
export function Carimbo({ selo, clube, tamanho = 96 }: { selo: SeloDoClube; clube: string; tamanho?: number }) {
  const arco = useId();
  const on = selo.ganhou;
  const cor = on ? selo.cor : "#c3c4bc";
  // as duas primeiras palavras do nome cabem no arco
  const nome = clube.trim().split(/\s+/).slice(0, 2).join(" ").slice(0, 16).toUpperCase();
  return (
    <span role="img" aria-label={`Selo ${selo.nome}${on ? "" : ", ainda não conquistado"}`} className="relative inline-block flex-none" style={{ width: tamanho, height: tamanho, opacity: on ? 1 : 0.75 }}>
      <svg aria-hidden viewBox="0 0 120 120" width={tamanho} height={tamanho}>
        <g style={{ fill: cor }}>
          {DENTES.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="5.2" />)}
          <circle cx="60" cy="60" r="54" />
        </g>
        <circle cx="60" cy="60" r="49" fill="none" stroke="#fffefa" strokeDasharray="2 3" />
        <circle cx="60" cy="60" r="34" fill={on ? "rgba(255,255,255,.14)" : "#eceee6"} />
        <path id={arco} d="M19 60a41 41 0 1 1 82 0" fill="none" />
        <text fontSize={nome.length > 12 ? 7.5 : 8.5} letterSpacing="1.6" fontWeight="700" fill="#fffefa">
          <textPath href={`#${arco}`} startOffset="50%" textAnchor="middle">{nome}</textPath>
        </text>
        {[[60, 103, 11], [20, 66, 7], [100, 66, 7]].map(([x, y, t]) => (
          <path key={x} d={ESTRELA} fill="#fffefa" transform={`translate(${x - t / 2} ${y - t / 2}) scale(${t / 24})`} />
        ))}
        {!selo.desenho ? (
          <text x="60" y={selo.centro.length > 2 ? 68 : 72} textAnchor="middle" className="font-revista" fontSize={selo.centro.length > 2 ? 23 : 34} fill={on ? "#fffefa" : "#8e8f87"}>{selo.centro}</text>
        ) : null}
      </svg>
      {selo.desenho ? <span className={`absolute inset-[25%] ${on ? "" : "opacity-50 grayscale"}`}><DesenhoDoPremio id={selo.desenho} className="size-full" /></span> : null}
    </span>
  );
}
