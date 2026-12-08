"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { useCelebracao } from "@/lib/celebrar";
import { fichasDe, livroPessoalDoClube, meusClubes, salvarFicha, type LivroDoClube, type ResumoClube } from "@/lib/clubes";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

type Aviso = { clube: ResumoClube; livroId: string; titulo: string };

let cache: { em: number; clubes: ResumoClube[] } | null = null;
async function clubesLendo() {
  if (cache && Date.now() - cache.em < 5 * 60000) return cache.clubes;
  const clubes = (await meusClubes().catch(() => [] as ResumoClube[])).filter((c) => c.lendo);
  cache = { em: Date.now(), clubes };
  return clubes;
}
const chave = (id: string) => `bookside-aviso-ficha-${id}`;

/** o aviso pendente fica num lugar só: a comemoração também consulta (para oferecer a escolha) */
export const useAvisoFicha = create<{
  aviso: Aviso | null;
  definir: (a: Aviso | null) => void;
  /** escolheu "só a minha": a nota que der na estante vai para o clube (sem a resenha) */
  soNota: { l: LivroDoClube; livroId: string; ate: number; enviada?: number } | null;
  definirSoNota: (v: { l: LivroDoClube; livroId: string; ate: number; enviada?: number } | null) => void;
}>((set) => ({
  aviso: null,
  definir: (aviso) => set({ aviso }),
  soNota: null,
  definirSoNota: (soNota) => set({ soNota }),
}));

/** grava só a nota na ficha do clube, sem apagar o que a pessoa já tenha escrito lá */
async function notaNoClube(l: LivroDoClube, eu: string, nota: number) {
  const minha = (await fichasDe(l.id).catch(() => [])).find((f) => f.autor === eu);
  await salvarFicha(
    l,
    minha
      ? { notas: minha.notas ?? {}, nota, personagem: minha.personagem, citacao: minha.citacao, texto: minha.texto, spoiler: minha.spoiler, respostas: minha.respostas ?? null }
      : { notas: {}, nota, personagem: null, citacao: null, texto: null, spoiler: false },
    !!minha,
  );
}

/**
 * Terminou (em qualquer tela) um livro que um clube seu está lendo?
 * Pergunta qual ficha preencher: a do clube (que também vai para a estante) ou só a sua.
 */
export function AvisoFichaDoClube() {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const fichaPadrao = usePerfil((s) => s.fichaPadrao);
  const rota = usePathname();
  const router = useRouter();
  const antes = useRef<Map<string, string | undefined> | null>(null);
  const aviso = useAvisoFicha((s) => s.aviso);
  const setAviso = useAvisoFicha((s) => s.definir);
  const comemorando = useCelebracao((s) => !!s.atual);
  const soNota = useAvisoFicha((s) => s.soNota);
  const definirSoNota = useAvisoFicha((s) => s.definirSoNota);

  // "só a minha": quando a nota aparecer (ou mudar) na estante, ela segue para o clube
  useEffect(() => {
    if (!soNota || !eu) return;
    if (Date.now() > soNota.ate) return definirSoNota(null);
    const nota = livros.find((l) => l.id === soNota.livroId)?.nota;
    if (!nota || nota === soNota.enviada) return;
    definirSoNota({ ...soNota, enviada: nota });
    void notaNoClube(soNota.l, eu, nota).catch(() => definirSoNota({ ...soNota, enviada: undefined }));
  }, [livros, soNota, eu, definirSoNota]);

  useEffect(() => {
    const agora = new Map(livros.map((l) => [l.id, l.status]));
    const anterior = antes.current;
    antes.current = agora;
    if (!anterior || !eu) return; // primeira leitura da estante: nada mudou ainda
    const terminados = livros.filter((l) => l.status === "lido" && anterior.has(l.id) && anterior.get(l.id) !== "lido");
    if (!terminados.length) return;
    let vivo = true;
    void clubesLendo().then(async (clubes) => {
      if (!vivo) return;
      for (const c of clubes) {
        const pessoal = livroPessoalDoClube(terminados, c.lendo!.livro);
        if (!pessoal) continue;
        // dentro do próprio clube a ficha já está à mão
        if (window.location.pathname.startsWith(`/clubes/${c.id}`)) return;
        // já avaliou no clube: não pergunta de novo qual ficha preencher
        if ((await fichasDe(c.lendo!.id).catch(() => [])).some((f) => f.autor === eu) || !vivo) return;
        try {
          if (sessionStorage.getItem(chave(c.lendo!.id))) return;
          sessionStorage.setItem(chave(c.lendo!.id), "1");
        } catch {
          /* sem storage: avisa assim mesmo */
        }
        setAviso({ clube: c, livroId: pessoal.id, titulo: pessoal.titulo });
        return;
      }
    });
    return () => {
      vivo = false;
    };
  }, [livros, eu, setAviso]);

  // saiu para o clube ou para a ficha: o aviso já cumpriu o papel
  useEffect(() => {
    if (aviso && (rota.startsWith(`/clubes/${aviso.clube.id}`) || rota.startsWith(`/livro/${aviso.livroId}/`))) setAviso(null);
  }, [rota, aviso, setAviso]);

  // a comemoração aparece primeiro; a escolha vem quando ela fecha
  if (!aviso || comemorando) return null;
  const { clube, livroId, titulo } = aviso;
  return (
    <div
      role="dialog"
      aria-label="Qual ficha preencher"
      className="fixed inset-x-3 bottom-[calc(var(--altura-menu,0px)+12px)] z-50 mx-auto max-w-[460px] rounded-2xl border border-linha bg-creme p-4 shadow-[0_8px_30px_rgba(56,30,37,.18)] lg:bottom-6"
    >
      <div className="flex items-start gap-3">
        <p className="flex-1 text-[14px] leading-snug text-tinta">
          Você terminou <b className="font-semibold">{titulo}</b>, a leitura do <b className="font-semibold">{clube.nome}</b>. Qual ficha você quer preencher?
        </p>
        <button type="button" onClick={() => setAviso(null)} aria-label="Agora não" className="-mt-1 -mr-1 grid size-9 flex-none place-items-center rounded-full text-cinza">
          ✕
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => router.push(`/clubes/${clube.id}/livro/${clube.lendo!.id}#ficha`)}
          className="min-h-11 flex-1 rounded-pill bg-bordo px-4 text-[14px] font-semibold text-creme"
        >
          Ficha do clube
        </button>
        <button
          type="button"
          onClick={() => {
            definirSoNota({ l: clube.lendo!, livroId, ate: Date.now() + 2 * 3600000 });
            router.push(`/livro/${livroId}/${fichaPadrao === "completa" ? "marginalia" : "avaliar"}`);
          }}
          className="min-h-11 flex-1 rounded-pill border border-bordo/40 px-4 text-[14px] font-semibold text-bordo"
        >
          Só a minha
        </button>
      </div>
      <p className="mt-2 text-[11px] text-cinza">A ficha do clube também fica salva na sua estante. Com “só a minha”, o clube vê apenas a sua nota.</p>
    </div>
  );
}
