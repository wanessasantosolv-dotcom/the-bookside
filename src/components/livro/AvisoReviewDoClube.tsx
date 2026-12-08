"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { useHidratado } from "@/components/PerfilHidratacao";
import { useAvisoFicha } from "@/components/clube/AvisoFicha";
import { useCelebracao } from "@/lib/celebrar";
import { usePerfil } from "@/lib/perfil-store";
import { minhasReviewsDoClube, reviewDoLivro, semFichaNaEstante } from "@/lib/review-clube";

const useAchada = create<{ achada: { livroId: string; titulo: string; clube: string } | null }>(() => ({ achada: null }));
const chave = (id: string) => `bookside-review-do-clube-${id}`;

/** Adicionou à estante um livro que já avaliou em um clube? Oferece trazer a review (nada é copiado sem confirmar). */
export function AvisoReviewDoClube() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const rota = usePathname();
  const router = useRouter();
  const antes = useRef<Map<string, string | undefined> | null>(null);
  const achada = useAchada((s) => s.achada);
  const comemorando = useCelebracao((s) => !!s.atual);
  const outroAviso = useAvisoFicha((s) => !!s.aviso);

  useEffect(() => {
    if (!hidratado) return;
    const anterior = antes.current;
    antes.current = new Map(livros.map((l) => [l.id, l.status]));
    if (!anterior) return;
    const novos = livros.filter((l) => !anterior.has(l.id) || (l.status === "lido" && anterior.get(l.id) !== "lido"));
    // muitos de uma vez é importação ou outro aparelho chegando
    if (!novos.length || novos.length > 2) return;
    const aqui = window.location.pathname;
    if (aqui.startsWith("/clubes") || aqui.endsWith("/avaliar") || aqui.endsWith("/marginalia")) return;
    void minhasReviewsDoClube().then((reviews) => {
      for (const l of novos) {
        const r = semFichaNaEstante(l) ? reviewDoLivro(reviews, l) : undefined;
        if (!r) continue;
        try {
          if (localStorage.getItem(chave(r.id))) continue;
          localStorage.setItem(chave(r.id), "1");
        } catch {
          /* sem storage: avisa assim mesmo */
        }
        useAchada.setState({ achada: { livroId: l.id, titulo: l.titulo, clube: r.clube } });
        return;
      }
    });
  }, [livros, hidratado]);

  if (!achada || comemorando || outroAviso || rota === `/livro/${achada.livroId}/avaliar`) return null;
  const fechar = () => useAchada.setState({ achada: null });
  return (
    <div
      role="dialog"
      aria-label="Review do clube"
      className="fixed inset-x-3 bottom-[calc(var(--altura-menu,0px)+12px)] z-50 mx-auto max-w-[460px] rounded-2xl border border-linha bg-creme p-4 shadow-[0_8px_30px_rgba(56,30,37,.18)] lg:bottom-6"
    >
      <p className="text-[14px] leading-snug text-tinta">
        Você já avaliou <b className="font-semibold">{achada.titulo}</b> no clube <b className="font-semibold">{achada.clube}</b>. Quer trazer a review para a estante?
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            fechar();
            router.push(`/livro/${achada.livroId}/avaliar`);
          }}
          className="min-h-11 flex-1 rounded-pill bg-bordo px-4 text-[14px] font-semibold text-creme"
        >
          Trazer review
        </button>
        <button type="button" onClick={fechar} className="min-h-11 rounded-pill px-4 text-[14px] font-semibold text-cinza">
          Agora não
        </button>
      </div>
    </div>
  );
}
