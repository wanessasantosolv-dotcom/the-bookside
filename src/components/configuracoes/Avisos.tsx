"use client";

import { useEffect, useState } from "react";
import { avisar } from "@/lib/aviso";
import { Chavinha, type CorDoAjuste } from "@/components/ui/LinhaDeAjuste";
import { desligarAvisos, ligarAvisos, PREFERENCIAS_PADRAO, situacaoDosAvisos, testarAvisos, type Preferencias, type Situacao } from "@/lib/avisos";

type Tipo = "comentario" | "resposta" | "curtida" | "seguidor" | "convite" | "clube" | "clube_entrou" | "clube_terminou" | "clube_vez" | "clube_prazo" | "clube_votacao" | "clube_ficha" | "conjunto" | "encontro" | "emprestimo" | "lembrete" | "resumo";
const TIPOS: { id: Tipo; nome: string; dica: string; /** abre um grupo com este nome */ grupo?: string }[] = [
  { id: "comentario", grupo: "pessoas", nome: "comentários", dica: "quando comentam na sua atividade" },
  { id: "resposta", nome: "respostas", dica: "quando respondem um comentário seu" },
  { id: "curtida", nome: "curtidas", dica: "atividades, comentários e estantes" },
  { id: "seguidor", nome: "novos seguidores", dica: "quando alguém começa a te seguir" },
  { id: "convite", grupo: "clubes", nome: "convites", dica: "quando te chamam para um clube" },
  { id: "clube", nome: "próxima leitura e sugestões", dica: "quando o clube escolhe um livro ou alguém sugere" },
  { id: "clube_vez", nome: "sua vez de escolher", dica: "no rodízio, quando chega a sua vez" },
  { id: "clube_votacao", nome: "votação", dica: "quando abre e quando está acabando" },
  { id: "clube_prazo", nome: "prazo da leitura", dica: "quando faltam 3 dias e você não terminou" },
  { id: "clube_entrou", nome: "quem entrou", dica: "quando chega gente nova no clube" },
  { id: "clube_terminou", nome: "quem terminou", dica: "quando alguém termina o livro do clube" },
  { id: "clube_ficha", nome: "fichas", dica: "quando alguém publica a ficha do livro" },
  { id: "encontro", nome: "encontros", dica: "marcado, mudado, cancelado e na véspera" },
  { id: "conjunto", grupo: "suas leituras", nome: "leituras em conjunto e desafios", dica: "recados, reações, quem entrou, desafio acabando" },
  { id: "emprestimo", nome: "livros emprestados", dica: "um aviso por semana se algum passar de 30 dias fora" },
  { id: "lembrete", nome: "lembrete de leitura", dica: "um aviso por dia, no horário que você escolher" },
  { id: "resumo", nome: "resumo da semana", dica: "domingo de manhã, o que os amigos terminaram" },
];
const DESENHO: Record<Tipo, [string, CorDoAjuste]> = {
  comentario: ["M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z", "azul"],
  resposta: ["M9 8 4 13l5 5M4 13h10a6 6 0 0 1 6 6", "verde"],
  curtida: ["M12 20s-8-4.7-8-10.5C4 6.5 6 5 8 5c1.8 0 3.2 1 4 2.5C12.8 6 14.2 5 16 5c2 0 4 1.5 4 4.5C20 15.3 12 20 12 20z", "rosa"],
  seguidor: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M18 8v6M15 11h6", "laranja"],
  clube: ["M4 5h5v15H4zM9 5h5v15H9zM15 6l4-1 3 14-4 1z", "amarelo"],
  convite: ["M4 6h16v12H4zM4 7l8 6 8-6", "rosa"],
  clube_vez: ["M12 3l2.600 5.600 6 .700-4.500 4 1.300 6-5.400-3-5.400 3 1.300-6-4.500-4 6-.700z", "laranja"],
  clube_votacao: ["M5 11l4 4 10-10M4 20h16", "azul"],
  clube_prazo: ["M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "rosa"],
  clube_ficha: ["M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", "amarelo"],
  clube_entrou: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M18 8v6M15 11h6", "verde"],
  clube_terminou: ["M6 21V4M6 5h11l-2 4 2 4H6", "laranja"],
  encontro: ["M4 6h16v14H4zM4 10h16M8 3v5M16 3v5", "azul"],
  conjunto: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M17 14a5 5 0 0 1 4 6", "verde"],
  emprestimo: ["M4 9h13l-3-3M20 15H7l3 3", "rosa"],
  lembrete: ["M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "amarelo"],
  resumo: ["M6 18v-5M12 18V9M18 18V5", "laranja"],
};
const HORAS = Array.from({ length: 24 }, (_, h) => h);
const rotuloHora = (h: number) => `${String(h).padStart(2, "0")}h`;

function Horario({ valor, aoMudar, rotulo }: { valor: number; aoMudar: (h: number) => void; rotulo: string }) {
  return (
    <select aria-label={rotulo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className="h-11 rounded-full bg-papel px-4 text-[16px] text-texto-post">
      {HORAS.map((h) => <option key={h} value={h}>{rotuloHora(h)}</option>)}
    </select>
  );
}

/** notificações no celular: ligar, desligar e escolher o que chega */
export function Avisos() {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [prefs, setPrefs] = useState(PREFERENCIAS_PADRAO);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [teste, setTeste] = useState<"enviando" | "ok" | "erro" | null>(null);
  async function testar() {
    setTeste("enviando");
    setTeste((await testarAvisos(prefs).catch(() => "falhou" as const)) === "falhou" ? "erro" : "ok");
  }

  useEffect(() => {
    void situacaoDosAvisos().then((r) => {
      setSituacao(r.situacao);
      setPrefs(r.prefs);
    });
  }, []);

  async function gravar(novas: Preferencias, ligar: boolean, silencioso = false) {
    setOcupado(true);
    setErro("");
    try {
      if (ligar) await ligarAvisos(novas);
      else await desligarAvisos();
      setPrefs(novas);
      setSituacao(ligar ? "ligado" : "desligado");
      if (!silencioso) avisar(ligar ? "notificações salvas" : "notificações desligadas");
    } catch (e) {
      if (e instanceof Error && e.message === "bloqueado") setSituacao("bloqueado");
      else setErro("não deu para salvar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  if (!situacao) return null;
  return (
    <div>
      {situacao === "instalar" ? (
        <p className="text-[15px] leading-relaxed">no iPhone, as notificações só chegam com o bookside na tela de início: abra no Safari, toque em <b>compartilhar</b>, depois em <b>Adicionar à Tela de Início</b> e abra por lá.</p>
      ) : situacao === "sem-suporte" ? (
        <p className="text-[15px]">este navegador não recebe notificações. tente pelo Chrome ou pelo Safari atualizado.</p>
      ) : situacao === "bloqueado" ? (
        <p className="text-[15px]">as notificações estão bloqueadas. libere nas configurações do celular ou do navegador e volte aqui.</p>
      ) : situacao === "desligado" ? (
        <>
          <p className="text-[15px]">saiba quando comentarem, curtirem, te seguirem, quando o clube escolher o próximo livro e mais. você escolhe o que chega.</p>
          <button type="button" disabled={ocupado} onClick={() => void gravar(prefs, true)} className="mt-3 min-h-11 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme disabled:opacity-60">ativar notificações</button>
        </>
      ) : (
        <>
          
          <div className="mt-2">
            {TIPOS.map((x) => (
              <div key={x.id}>
                {x.grupo ? <h3 className="pt-5 pb-1 !text-[13px] !font-semibold text-cinza">{x.grupo}</h3> : null}
                <Chavinha d={DESENHO[x.id][0]} cor={DESENHO[x.id][1]} ligado={prefs[x.id]} desabilitado={ocupado} nome={x.nome} dica={x.dica} aoMudar={(v) => void gravar({ ...prefs, [x.id]: v }, true, true)} />
                {x.id === "lembrete" && prefs.lembrete ? (
                  <label className="mb-2 ml-14 flex items-center justify-between gap-3 text-[13px] text-cinza">horário do lembrete
                    <Horario rotulo="horário do lembrete" valor={prefs.hora_lembrete} aoMudar={(h) => void gravar({ ...prefs, hora_lembrete: h }, true, true)} />
                  </label>
                ) : null}
              </div>
            ))}
            <div>
              <Chavinha d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" cor="azul" ligado={prefs.silencio} desabilitado={ocupado} nome="horário de silêncio" dica="os avisos desse período esperam e chegam quando ele acaba" aoMudar={(v) => void gravar({ ...prefs, silencio: v }, true, true)} />
              {prefs.silencio ? (
                <div className="mb-2 ml-14 flex items-center gap-2 text-[13px] text-cinza">
                  das <Horario rotulo="começa o silêncio" valor={prefs.silencio_ini} aoMudar={(h) => void gravar({ ...prefs, silencio_ini: h }, true, true)} />
                  às <Horario rotulo="termina o silêncio" valor={prefs.silencio_fim} aoMudar={(h) => void gravar({ ...prefs, silencio_fim: h }, true, true)} />
                </div>
              ) : null}
            </div>
          </div>
          <button type="button" disabled={ocupado || teste === "enviando"} onClick={() => void testar()} className="mt-3 min-h-12 w-full rounded-full bg-papel text-[15px] font-semibold text-texto-post disabled:opacity-60">{teste === "enviando" ? "mandando…" : "mandar um aviso de teste"}</button>
          {teste === "ok" ? (
            <div role="status" className="mt-3 text-[14px] leading-relaxed">
              <p className="font-semibold">o aviso saiu daqui. ele chega em alguns segundos.</p>
              {/android/i.test(navigator.userAgent) ? <p className="mt-1 text-cinza">não apareceu? nas configurações do celular, abra Aplicativos, depois Chrome (e bookside, se ele estiver na lista) e confira duas coisas: Notificações ligadas e Bateria em “Sem restrições”.</p> : <p className="mt-1 text-cinza">não apareceu? confira se as notificações do bookside estão ligadas nas configurações do aparelho e se o modo foco está desligado.</p>}
            </div>
          ) : teste === "erro" ? <p role="alert" className="mt-3 text-[14px] text-erro">não deu para mandar agora. tente de novo daqui a pouco.</p> : null}
          <button type="button" disabled={ocupado} onClick={() => void gravar(prefs, false)} className="mt-2 min-h-11 w-full text-[14px] font-semibold text-cinza">desligar neste celular</button>
        </>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}
