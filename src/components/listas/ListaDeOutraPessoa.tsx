"use client";

import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CabecaDaLista, LivrosDaLista, TitulosDaLista, useModoDaLista } from "@/components/listas/VistaDaLista";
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
  const [modo, escolherModo] = useModoDaLista();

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

  return (
    <AppShell aba="listas">
      <CabecaDaLista
        livros={lista ? lista.livros : null}
        esquerda={<Voltar padrao="/listas?ver=comunidade" className="flex min-h-11 items-center px-2 text-[14px] font-bold text-bordo" />}
        direita={lista ? <button type="button" onClick={() => void compartilhar()} className="min-h-11 px-3 text-[14px] font-bold text-bordo">compartilhar</button> : null}
      >
        {lista ? (
          <>
            <TitulosDaLista nome={lista.estante.nome} criador={lista.criador} total={lista.livros.length} />
            {lista.estante.descricao ? <p className="mx-auto mt-2 max-w-[420px] text-[13px]">{lista.estante.descricao}</p> : null}
            {eu && lista.dono !== eu ? (
              <button type="button" aria-pressed={curti} disabled={!curtidas || ocupado} onClick={() => void curtir()} className={`${botao} mt-4 min-h-11 px-7 border-bordo ${curti ? "bg-creme-quente text-bordo" : "bg-bordo text-creme"}`}>
                {curti ? "✓ salva" : "salvar lista"}
              </button>
            ) : null}
            <QuemSalvou dono={lista.dono} estante={lista.estante.id} versao={versao} />
            <p role="status" className="mt-1 text-[12px] text-cinza">{aviso}</p>
          </>
        ) : (
          <p role="status" className="px-6 py-8 text-center text-[14px] text-cinza">{recado}</p>
        )}
      </CabecaDaLista>
      {lista && hidratado ? (
        <LivrosDaLista livros={lista.livros} lidos={lidos} guardados={guardados} aoGuardar={(b) => guardar({ ...dadosBibliograficos(b), status: "quero" })} modo={modo} aoMudarModo={escolherModo} />
      ) : null}
    </AppShell>
  );
}
