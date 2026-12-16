"use client";

import Link from "next/link";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { usePerfil } from "@/lib/perfil-store";
import {
  calcularProgresso,
  casasPara,
  livrosParaCasa,
  livrosQueServem,
  meusDesafios,
  prazoDoDesafio,
  sugestoesPara,
} from "@/lib/desafios";
import { useConsulta, useMeuId } from "@/lib/social";

export function DesafiosDoLivro({ id }: { id: string }) {
  const eu = useMeuId(),
    livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(
    () => (eu ? meusDesafios() : Promise.resolve(null)),
    [eu],
  );
  const livro = livros.find((l) => l.id === id);
  if (!livro || !consulta.dados) return null;
  const relevantes = consulta.dados.desafios
    .filter(
      (d) =>
        consulta.dados!.participo.has(d.id) && prazoDoDesafio(d) === "ativo",
    )
    .flatMap((d) => {
      const p = calcularProgresso(d, livros);
      if (d.tipo === "bingo") {
        if (Object.values(p.casas ?? {}).some((l) => l.id === id))
          return [{ d, texto: "já preenche uma casa" }];
        const elegivel = casasPara(d.config).some(
          (c) =>
            livrosParaCasa(d, c.id, livros).some((l) => l.id === id) ||
            sugestoesPara(c.id, livros, d.config).some((l) => l.id === id),
        );
        return elegivel ? [{ d, texto: "pode preencher uma casa" }] : [];
      }
      if (p.contaram.some((l) => l.id === id))
        return [{ d, texto: "já contou para a meta" }];
      if (livrosQueServem(d, livros).some((l) => l.id === id))
        return [{ d, texto: "pode contar ao terminar" }];
      if (
        ["paginas", "dias", "minutos"].includes(d.tipo) &&
        livro.status === "lendo"
      )
        return [{ d, texto: "registre a leitura para avançar" }];
      return [];
    });
  if (!relevantes.length) return null;
  return (
    <section
      className="mt-5 rounded-2xl border border-linha bg-creme-quente p-4"
      aria-label="Desafios deste livro"
    >
      <h2 className="mb-2 font-revista text-xl">desafios desta leitura</h2>
      <ul className="divide-y divide-linha">
        {relevantes.map(({ d, texto }) => (
          <li key={d.id}>
            <Link
              href={`/desafios/${d.id}`}
              className="flex min-h-14 items-center gap-3 py-2"
            >
              <SeloIlustrado
                d={d}
                progresso={calcularProgresso(d, livros).progresso}
                className="w-9 flex-none"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ameixa">
                  {d.titulo}
                </span>
                <span className="block text-xs text-cinza">{texto}</span>
              </span>
              <span aria-hidden className="text-bordo">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
