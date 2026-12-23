"use client";

import Link from "next/link";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { fundoDaLista, Leque } from "@/components/listas/Pecas";
import { QuemSalvou } from "@/components/listas/QuemSalvou";
import { Voltar } from "@/components/Voltar";
import { chaveTitulo, lembrarLivros } from "@/lib/catalogo";
import { carregarListaPublica, chaveDaLista, curtidasDasListas, type Curtidas, type ListaDaComunidade } from "@/lib/listas-comunidade";
import { leiturasConcluidas } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";

const botao = "min-h-11 rounded-full border px-4 text-[14px] font-bold disabled:opacity-50";

/** uma lista pública aberta: o que é, de quem é e quanto dela você já leu */
export function ListaDeOutraPessoa() {
  const hidratado = useHidratado();
  const meus = usePerfil((s) => s.livros);
  const guardar = usePerfil((s) => s.guardarLivro);
  const eu = useMeuId();
  const [lista, setLista] = useState<ListaDaComunidade | null>(null);
  const [recado, setRecado] = useState("abrindo a lista…");
  const [curtidas, setCurtidas] = useState<Curtidas | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [versao, setVersao] = useState(0);
  const [aviso, setAviso] = useState("");
  const [modo, setModo] = useState<"grade" | "lista">("lista");
  useEffect(() => {
    try {
      if (localStorage.getItem("bookside-lista-modo") === "grade") setModo("grade");
    } catch {
      /* sem armazenamento */
    }
  }, []);
  function escolherModo(v: "grade" | "lista") {
    setModo(v);
    try {
      localStorage.setItem("bookside-lista-modo", v);
    } catch {
      /* sem armazenamento */
    }
  }

  useEffect(() => {
    let ativo = true;
    const q = new URLSearchParams(window.location.search);
    const dono = q.get("criador"), estante = q.get("estante");
    if (!dono || !estante) {
      setRecado("essa lista não está disponível.");
      return;
    }
    carregarListaPublica(dono, estante)
      .then((l) => {
        if (!ativo) return;
        if (!l) return setRecado("essa lista não está disponível. ela pode ter ficado privada.");
        lembrarLivros(l.livros);
        setLista(l);
      })
      .catch(() => ativo && setRecado("não conseguimos abrir essa lista agora. confira se você entrou na sua conta."));
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!lista || !eu) return;
    let ativo = true;
    void curtidasDasListas([lista.dono], eu).then((c) => ativo && setCurtidas(c));
    return () => {
      ativo = false;
    };
  }, [lista, eu]);

  const chave = lista ? chaveDaLista(lista.dono, lista.estante.id) : "";
  const curti = !!curtidas?.minhas.has(chave);

  async function curtir() {
    if (!supabase || !eu || !lista || !curtidas || ocupado) return;
    setOcupado(true);
    setAviso("");
    const r = curti
      ? await supabase.from("curtidas_estantes").delete().eq("dono", lista.dono).eq("estante", lista.estante.id).eq("autor", eu)
      : await supabase.from("curtidas_estantes").insert({ dono: lista.dono, estante: lista.estante.id, autor: eu });
    if (r.error) setAviso("não foi possível salvar agora.");
    else {
      const minhas = new Set(curtidas.minhas);
      if (curti) minhas.delete(chave); else minhas.add(chave);
      setVersao((v) => v + 1);
      setCurtidas({ total: { ...curtidas.total, [chave]: Math.max(0, (curtidas.total[chave] ?? 0) + (curti ? -1 : 1)) }, minhas });
    }
    setOcupado(false);
  }

  async function compartilhar() {
    try {
      if (navigator.share) await navigator.share({ title: lista?.estante.nome, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setAviso("link copiado!");
      }
    } catch {
      /* a pessoa cancelou */
    }
  }

  const lidos = new Set(leiturasConcluidas(meus).map((l) => chaveTitulo(l.titulo)));
  const guardados = new Set(meus.map((l) => chaveTitulo(l.titulo)));
  const quantos = lista?.livros.filter((l) => lidos.has(chaveTitulo(l.titulo))).length ?? 0;

  return (
    <AppShell aba="listas">
      <div className="pb-6" style={{ background: lista ? `linear-gradient(color-mix(in srgb, ${fundoDaLista(lista.livros)} 100%, var(--color-bordo) 6%), ${fundoDaLista(lista.livros)} 68%, var(--color-creme))` : "var(--color-rosa-fundo)" }}>
        <div data-topo-proprio className="largura-app mx-auto box-content flex h-13 items-center justify-between px-3 pt-[env(safe-area-inset-top)]" style={{ maxWidth: 680 }}>
          <Voltar padrao="/listas?ver=comunidade" className="flex min-h-11 items-center px-2 text-[14px] font-bold text-bordo" />
          {lista ? <button type="button" onClick={() => void compartilhar()} className="min-h-11 px-3 text-[14px] font-bold text-bordo">compartilhar</button> : null}
        </div>
        {lista ? (
          <div className="px-6 text-center">
            <Leque livros={lista.livros} />
            <h1 className="mt-2 font-revista text-[29px] leading-[1.08]">{lista.estante.nome}</h1>
            <p className="mt-2.5 flex items-center justify-center gap-2 text-[12.5px] text-cinza">
              <span aria-hidden className="grid size-[22px] place-items-center rounded-full bg-bordo text-[11px] font-bold text-creme">{lista.criador.slice(0, 1).toLowerCase()}</span>
              <span>de <b className="text-ameixa">{lista.criador}</b> · {lista.livros.length} {lista.livros.length === 1 ? "livro" : "livros"}</span>
            </p>
            {lista.estante.descricao ? <p className="mx-auto mt-2 max-w-[420px] text-[13px]">{lista.estante.descricao}</p> : null}
            {eu && lista.dono !== eu ? (
              <button type="button" aria-pressed={curti} disabled={!curtidas || ocupado} onClick={() => void curtir()} className={`${botao} mt-4 min-h-11 px-7 border-bordo ${curti ? "bg-creme-quente text-bordo" : "bg-bordo text-creme"}`}>
                {curti ? "✓ salva" : "salvar lista"}
              </button>
            ) : null}
            <QuemSalvou dono={lista.dono} estante={lista.estante.id} versao={versao} />
            <p role="status" className="mt-1 text-[12px] text-cinza">{aviso}</p>
          </div>
        ) : (
          <p role="status" className="px-6 py-8 text-center text-[14px] text-cinza">{recado}</p>
        )}
      </div>
      {lista && hidratado ? (
        <div className="largura-app mx-auto w-full px-5 pt-4 pb-8" style={{ maxWidth: 680 }}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-bold">você já leu {quantos} de {lista.livros.length}</p>
            <span role="group" aria-label="jeito de ver" className="flex rounded-full bg-creme-quente p-0.5">
              {([["grade", "ver em grade"], ["lista", "ver em lista"]] as const).map(([v, nome]) => (
                <button key={v} type="button" aria-label={nome} aria-pressed={modo === v} onClick={() => escolherModo(v)} className={`grid h-8 w-10 place-items-center rounded-full ${modo === v ? "bg-bordo text-creme" : "text-bordo"}`}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    {v === "grade" ? (<><rect x="1" y="1" width="6" height="6" rx="1.5" /><rect x="9" y="1" width="6" height="6" rx="1.5" /><rect x="1" y="9" width="6" height="6" rx="1.5" /><rect x="9" y="9" width="6" height="6" rx="1.5" /></>) : (<><rect x="1" y="2" width="14" height="2.4" rx="1.2" /><rect x="1" y="6.8" width="14" height="2.4" rx="1.2" /><rect x="1" y="11.6" width="14" height="2.4" rx="1.2" /></>)}
                  </svg>
                </button>
              ))}
            </span>
          </div>
          <span aria-hidden className="mt-2 block h-1.5 rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${(100 * quantos) / Math.max(1, lista.livros.length)}%` }} /></span>
          <ul className={modo === "grade" ? "mt-5 grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-4 lg:grid-cols-5" : "mt-2"}>
            {lista.livros.map((b, i) => {
              const k = chaveTitulo(b.titulo);
              const lido = lidos.has(k);
              const ja = lido || guardados.has(k);
              const acao = ja ? (
                <span className="flex min-h-10 items-center justify-center gap-1 text-center text-[11px] font-medium text-cinza">✓ {lido ? "lido" : "na sua estante"}</span>
              ) : (
                <button type="button" aria-label={`adicionar ${b.titulo} à estante quero ler`} onClick={() => guardar({ ...dadosBibliograficos(b), status: "quero" })} className="flex min-h-10 w-full items-center justify-center gap-1 rounded-full border border-bordo/40 px-3 text-center text-[12px] font-bold text-bordo">
                  <span aria-hidden className="text-[15px] leading-none">+</span> quero ler
                </button>
              );
              const selo = lido ? <span role="img" aria-label="você já leu" className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-bordo text-[13px] font-bold text-creme">✓</span> : null;
              return modo === "grade" ? (
                <li key={b.id} className="relative">
                  <Link href={`/livro/${b.id}`} aria-label={b.titulo} className="block"><CapaAuto livro={b} className="w-full" /></Link>
                  {selo}
                  <p className="mt-2 line-clamp-2 font-revista text-[14px] leading-tight">{b.titulo}</p>
                  <p className="mt-0.5 truncate text-[11px] text-cinza">{b.autor}</p>
                  <div className="mt-1.5">{acao}</div>
                </li>
              ) : (
                <li key={b.id} className="flex items-center gap-3.5 border-b border-linha py-3">
                  <span aria-hidden className="w-5 flex-none text-center font-revista text-[17px] text-cinza/70">{i + 1}</span>
                  <Link href={`/livro/${b.id}`} aria-label={b.titulo} className="relative block w-11 flex-none"><CapaAuto livro={b} className="w-full" />{selo ? <span aria-hidden className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-bordo text-[9px] font-bold text-creme">✓</span> : null}</Link>
                  <Link href={`/livro/${b.id}`} className="min-w-0 flex-1">
                    <span className="line-clamp-2 block font-revista text-[17px] leading-tight">{b.titulo}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-cinza">{b.autor}</span>
                  </Link>
                  <div className="w-[104px] flex-none">{acao}</div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </AppShell>
  );
}
