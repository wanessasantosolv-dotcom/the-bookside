"use client";

import { useHidratado } from "@/components/PerfilHidratacao";
import { usePerfil } from "@/lib/perfil-store";
import { idsQueSigo, useConsulta, useMeuId } from "@/lib/social";

export type Passo = { id: string; titulo: string; texto: string; href: string; feito: boolean; icone: string };

/** Os quatro passos para deixar o perfil completo. Cada um some da conta quando a pessoa faz. */
export function usePassos(): { passos: Passo[]; feitos: number; pronto: boolean } {
  const hidratado = useHidratado();
  const foto = usePerfil((s) => !!s.foto || !!s.capaImagem);
  const favoritos = usePerfil((s) => (s.favoritos ?? []).length > 0);
  const livros = usePerfil((s) => s.livros.length > 0);
  const eu = useMeuId();
  const consulta = useConsulta(idsQueSigo, [eu]);
  const sigo = consulta.dados;
  const dispensados = usePerfil((s) => !!s.primeirosPassosDispensados);
  const passos: Passo[] = [
    { id: "perfil", titulo: "Deixe o perfil com a sua cara", texto: "Foto, capa, tema e uma citação de livro.", href: "/perfil/editar", feito: foto, icone: "perfil" },
    { id: "favoritos", titulo: "Escolha seus favoritos", texto: "Os livros que dizem quem você é.", href: "/perfil/favoritos", feito: favoritos, icone: "favoritos" },
    { id: "seguir", titulo: "Siga alguém", texto: "Veja o que outras pessoas estão lendo.", href: "/pessoas", feito: !!sigo && sigo.size > 0, icone: "seguir" },
    { id: "livro", titulo: "Adicione um livro", texto: "Um que você está lendo ou já leu.", href: "/buscar", feito: livros, icone: "livro" },
  ];
  const feitos = passos.filter((p) => p.feito).length;
  // enquanto o perfil carrega, não mostra nada (evita piscar)
  return { passos, feitos, pronto: hidratado && !dispensados && !consulta.carregando && !!sigo && feitos < passos.length };
}
