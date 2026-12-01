"use client";

import { useEffect, useState } from "react";
import { chaveTitulo, livrosDoGoogle, sinopseDaObra, traducoesDoTitulo } from "./catalogo";
import { extrairSinopseEmPortugues } from "./sinopse-idioma";

type Obra = { id: string; titulo: string; autor: string; isbn?: string; sinopse?: string };
const cache = new Map<string, string>();

async function validar(texto?: string) {
  const sinopse = await extrairSinopseEmPortugues(texto);
  if (!sinopse) throw new Error("Sem sinopse em português");
  return sinopse;
}

async function peloIsbn(isbn: string, signal: AbortSignal) {
  const resposta = await fetch(`/api/isbn/${isbn}`, { signal });
  if (!resposta.ok) return undefined;
  const dados: { sinopse?: string } = await resposta.json();
  return dados.sinopse;
}

async function noCatalogo(obra: Obra, signal: AbortSignal) {
  const autor = chaveTitulo(obra.autor);
  const confereAutoria = (nome?: string) => !autor || chaveTitulo(nome ?? "") === autor;

  async function paraTitulo(titulo: string) {
    const consulta = `intitle:"${titulo.replace(/"/g, "")}"${obra.autor ? ` inauthor:"${obra.autor.replace(/"/g, "")}"` : ""}`;
    const candidatos = await livrosDoGoogle(consulta, "pt", signal, { inicio: 0 });
    for (const livro of candidatos) {
      if (!confereAutoria(livro.autor) || chaveTitulo(livro.titulo) !== chaveTitulo(titulo)) continue;
      const texto = await extrairSinopseEmPortugues(livro.sinopse);
      if (texto) return texto;
    }
  }

  const direta = await paraTitulo(obra.titulo).catch(() => undefined);
  if (direta) return direta;
  const alternativas = (await traducoesDoTitulo(obra.titulo, signal)).filter((x) =>
    !!x.autor && confereAutoria(x.autor) && chaveTitulo(x.titulo) !== chaveTitulo(obra.titulo)
  );
  return Promise.any(alternativas.slice(0, 2).map(({ titulo }) => paraTitulo(titulo).then(validar)));
}

export function useSinopseEmPortugues(obra?: Obra | null) {
  const { id, titulo, autor, sinopse, isbn } = obra ?? {};
  const chave = JSON.stringify([id, titulo, autor, isbn, sinopse]);
  const [estado, setEstado] = useState<{ chave: string; texto?: string }>();

  useEffect(() => {
    if (!id || !titulo) return;
    const controle = new AbortController();
    const signal = AbortSignal.any([controle.signal, AbortSignal.timeout(9000)]);
    const normalizado = isbn?.replace(/[\s-]/g, "").toUpperCase();
    async function resolver() {
      const local = await extrairSinopseEmPortugues(sinopse);
      if (local) return local;
      if (controle.signal.aborted) return;
      const salva = cache.get(chave);
      if (salva) return salva;
      const fontes = [
        sinopseDaObra(id!, signal).then(validar),
        noCatalogo({ id: id!, titulo: titulo!, autor: autor ?? "" }, signal).then(validar),
      ];
      if (normalizado && /^(?:\d{9}[\dX]|\d{13})$/.test(normalizado)) {
        fontes.push(peloIsbn(normalizado, signal).then(validar));
      }
      const texto = await Promise.any(fontes);
      if (cache.size >= 80) cache.delete(cache.keys().next().value!);
      cache.set(chave, texto);
      return texto;
    }
    void resolver().then(
      (texto) => { if (!controle.signal.aborted) setEstado({ chave, texto }); },
      () => { if (!controle.signal.aborted) setEstado({ chave }); },
    );
    return () => controle.abort();
  }, [id, titulo, autor, sinopse, isbn, chave]);

  return { texto: estado?.chave === chave ? estado.texto : undefined, buscando: !!id && estado?.chave !== chave };
}
