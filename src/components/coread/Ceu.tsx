import { pontosDaEstrela } from "@/lib/artes-clube";

/*
 * O céu do ler junto: cada leitura é uma constelação. Cada pessoa desenha a
 * própria linha, acende uma estrela a cada trecho do livro e a maior marca onde
 * está agora; o que falta fica pontilhado.
 */

export const NOITE = "#2c1f3d";
export const CORES_DO_CEU = ["#f1dfa0", "#e9a9b8", "#9fb1e8", "#c4d59a"];
const NOS = [0, 0.2, 0.4, 0.6, 0.8, 1];

/** o mesmo desenho sempre para a mesma leitura */
function sorte(semente: string) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000;
}

/** os pontos de uma linha, subindo da esquerda para a direita com um ziguezague próprio */
function linha(semente: string, x0: number, largura: number, base: number, sobe: number, balanco: number) {
  const r = sorte(semente);
  return NOS.map((f, k) => ({ f, x: x0 + largura * f, y: base - sobe * f + (k % 2 ? -1 : 1) * balanco * (0.4 + r() * 0.6) }));
}

function ate(nos: ReturnType<typeof linha>, p: number) {
  const i = Math.max(1, nos.findIndex((n) => n.f >= p));
  const a = nos[i - 1];
  const b = nos[i] ?? nos[nos.length - 1];
  const t = Math.max(0, Math.min(1, (p - a.f) / (b.f - a.f || 1)));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

const texto = (l: { x: number; y: number }[]) => l.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
const Estrela = ({ x, y, r, ...resto }: { x: number; y: number; r: number } & React.SVGProps<SVGPolygonElement>) => <polygon points={pontosDaEstrela(x, y, r)} {...resto} />;

export type Linha = { nome: string; pct: number };

export function Ceu({ semente, pessoas, className = "" }: { semente: string; pessoas: Linha[]; className?: string }) {
  const gente = pessoas.slice(0, 4);
  const altura = 100 + Math.max(1, gente.length - 1) * 34;
  return (
    <svg viewBox={`0 0 420 ${altura}`} className={`block h-auto w-full ${className}`} role="img" aria-label={gente.map((p) => `${p.nome}: ${p.pct}%`).join(", ")}>
      <g fill="#f6f0e5" opacity=".35">
        <circle cx="304" cy="14" r="1.5" /><circle cx="382" cy="30" r="1" /><circle cx="64" cy="20" r="1" /><circle cx="212" cy={altura - 10} r="1.5" /><circle cx="400" cy={altura - 16} r="1" />
      </g>
      {gente.map((p, i) => {
        const cor = CORES_DO_CEU[i];
        const nos = linha(`${semente}:${i}`, 26, 366, 66 + i * 34, 28, 14);
        const parte = p.pct / 100;
        const agora = ate(nos, parte);
        const acesas = nos.filter((n) => n.f < parte - 0.04);
        return (
          <g key={`${p.nome}-${i}`}>
            {parte < 1 ? <polyline points={texto([agora, ...nos.filter((n) => n.f > parte)])} fill="none" stroke={cor} strokeOpacity=".3" strokeDasharray="3 5" /> : null}
            <polyline points={texto([...nos.filter((n) => n.f < parte), agora])} fill="none" stroke={cor} strokeWidth="1.5" />
            {acesas.map((n) => <Estrela key={n.f} x={n.x} y={n.y} r={6} fill={cor} />)}
            {parte < 1 ? <Estrela x={nos[5].x} y={nos[5].y} r={8} fill="none" stroke={cor} strokeOpacity=".5" strokeWidth="1.2" /> : null}
            <Estrela x={agora.x} y={agora.y} r={11} fill={cor} />
            <text x={Math.max(44, Math.min(376, agora.x))} y={agora.y + (i === 0 ? -16 : 24)} textAnchor="middle" fill={cor} style={{ fontSize: 11, fontWeight: 600 }}>
              {p.nome} · {p.pct}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** a constelação pronta, em miniatura, num selo do "nosso céu" */
export function SeloDoCeu({ semente, cor = NOITE, className = "" }: { semente: string; cor?: string; className?: string }) {
  const nos = linha(semente, 8, 32, 40, 22, 10);
  return (
    <span className={`block bg-[#fffdf6] p-1 shadow-[0_1px_5px_rgba(0,0,0,.16)] ${className}`}>
      <svg viewBox="0 0 48 58" className="block h-auto w-full" aria-hidden>
        <rect width="48" height="58" fill={cor} />
        <polyline points={texto(nos)} fill="none" stroke="#f1dfa0" />
        {nos.map((n) => <Estrela key={n.f} x={n.x} y={n.y} r={n.f === 1 ? 7 : 3.6} fill="#f1dfa0" />)}
      </svg>
    </span>
  );
}
