"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { useClube } from "@/components/clube/Contexto";
import { usePintura } from "@/components/comunidade/cores";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { SetaVoltar } from "@/components/Voltar";
import css from "./Topo.module.css";
import { Avatar } from "@/components/social/Pessoas";
import { ABRIR_MEMBROS, emOrdem, MembrosDoClube } from "@/components/clube/MembrosDoClube";

/** os desenhos das abas, usados também nas boas-vindas */
export const ICONE_DA_ABA = {
  Leitura: "M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6Zm0 0v13.2",
  Conversa: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  Estante: "M4 20h16M6 20V5h3v15m1 0V8h3v12m2.2 0-1.8-11.5 2.9-.5L19.2 20",
  Jornada: "M4 20h16M7 16v-5m5 5V7m5 9v-8",
  Selos: "m12 4 2.2 4.8 5.2.6-3.9 3.5 1.1 5.1-4.6-2.6-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.6Z",
  Pessoas: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M17 14a5 5 0 0 1 4 6",
};

/** o ícone do clube: a foto; sem foto, a inicial do nome */
export function IconeDoClube({ foto, nome, tamanho }: { foto: string | null | undefined; nome: string; tamanho: number }) {
  if (foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={foto} alt="" style={{ width: tamanho, height: tamanho }} className="block flex-none rounded-full bg-creme-quente object-cover" />;
  return (
    <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.44 }} className="grid flex-none place-items-center rounded-full bg-creme-quente font-revista leading-none text-bordo">
      {(nome.trim() || "?").charAt(0).toLowerCase()}
    </span>
  );
}

export function FotoDoClube({ tamanho = 72 }: { tamanho?: number }) {
  const { clube } = useClube();
  return <IconeDoClube foto={clube.foto} nome={clube.nome} tamanho={tamanho} />;
}

/** há quanto tempo o clube existe, na maior medida que faz sentido */
export function tempoJuntos(desde: string) {
  const dias = Math.max(1, Math.floor((Date.now() - Date.parse(desde)) / 86400000));
  if (dias < 60) return { v: String(dias), r: dias === 1 ? "dia juntos" : "dias juntos" };
  const meses = Math.floor(dias / 30.44);
  if (meses < 24) return { v: String(meses), r: "meses juntos" };
  return { v: String(Math.floor(dias / 365.25)), r: "anos juntos" };
}

const SEM_LIVRO = { id: "sem-livro", titulo: "", autor: "" };

/** O alto do clube: a cor do livro da vez, o nome e quem está; depois as abas. */
export function TopoDoClube() {
  const { clube, membros, lendo, eu } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const resto = rota.slice(base.length);
  const [vendoMembros, setVendoMembros] = useState(false);
  const fecharMembros = useCallback(() => setVendoMembros(false), []);
  // links de outras telas (e endereços antigos) chegam pedindo a lista de membros
  useEffect(() => {
    const abrir = () => setVendoMembros(true);
    const doEndereco = () => {
      if (window.location.hash !== "#membros") return;
      abrir();
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    };
    // o redirecionamento põe o endereço logo depois de a tela trocar
    const espera = setTimeout(doEndereco, 50);
    window.addEventListener(ABRIR_MEMBROS, abrir);
    return () => {
      clearTimeout(espera);
      window.removeEventListener(ABRIR_MEMBROS, abrir);
    };
  }, [rota]);
  const abas = [
    { href: base, nome: "leitura", ativa: rota === base || /^\/conversa(\/|$)/.test(resto) },
    { href: `${base}/estante`, nome: "estante", ativa: /\/(estante|livro)(\/|$)/.test(resto) },
    { href: `${base}/escolhas`, nome: "escolhas", ativa: /^\/escolhas(\/|$)/.test(resto) },
    { href: `${base}/jornada`, nome: "clube", ativa: /\/(jornada|conquistas|pessoas|ranking|ano)(\/|$)/.test(resto) },
  ];
  // na leitura o alto é o livro da vez; nas outras abas fica só o nome do clube, para o conteúdo aparecer logo
  const naLeitura = abas[0].ativa;
  const pintura = usePintura(lendo?.livro ?? SEM_LIVRO);
  const canto = `${css.vidro} grid size-11 flex-none place-items-center rounded-full`;
  return (
    <header data-topo-proprio>
      <div style={naLeitura && lendo ? pintura : undefined} className={`${css.alto} ${naLeitura ? "" : css.baixo} px-4 pt-[calc(8px+env(safe-area-inset-top))] pb-3 lg:px-6 lg:pt-5`}>
        <div className="flex items-center gap-2">
          <Link href="/juntos" data-voltar aria-label="Voltar para seus clubes" className={canto}><SetaVoltar /></Link>
          <h1 className="min-w-0 flex-1">
            <button type="button" aria-haspopup="dialog" aria-label={`${clube.nome}: ver ${membros.length === 1 ? "o membro" : `os ${membros.length} membros`}`} onClick={() => setVendoMembros(true)} className="mx-auto flex min-h-11 max-w-full items-center justify-center gap-2">
              <FotoDoClube tamanho={32} />
              <span className="nome-do-clube min-w-0 truncate text-[17px] font-semibold">{clube.nome}</span>
              <span aria-hidden className="flex flex-none -space-x-2">
                {emOrdem(membros, eu).slice(0, 3).map((m) => <Avatar key={m.usuario_id} pessoa={m.pessoa} tamanho={20} />)}
              </span>
            </button>
          </h1>
          <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={canto}><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg></Link>
        </div>
        {naLeitura ? <BlocoDaFase /> : null}
      </div>
      <MenuSecoes rotulo="Seções do clube" ativa={abas.find((a) => a.ativa)?.nome ?? ""} itens={abas.map((a) => ({ id: a.nome, nome: a.nome, href: a.href }))} className="lg:mt-2" />
      {vendoMembros ? <MembrosDoClube fechar={fecharMembros} /> : null}
    </header>
  );
}
