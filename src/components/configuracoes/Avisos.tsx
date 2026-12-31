"use client";

import { useEffect, useState } from "react";
import { avisar } from "@/lib/aviso";
import { desligarAvisos, ligarAvisos, PREFERENCIAS_PADRAO, situacaoDosAvisos, testarAvisos, type Preferencias, type Situacao } from "@/lib/avisos";

type Tipo = "comentario" | "resposta" | "curtida" | "seguidor" | "clube" | "conjunto" | "encontro" | "emprestimo" | "lembrete" | "resumo";
const TIPOS: { id: Tipo; nome: string; dica: string }[] = [
  { id: "comentario", nome: "comentários", dica: "quando comentam na sua atividade" },
  { id: "resposta", nome: "respostas", dica: "quando respondem um comentário seu" },
  { id: "curtida", nome: "curtidas", dica: "atividades, comentários e estantes" },
  { id: "seguidor", nome: "novos seguidores", dica: "quando alguém começa a te seguir" },
  { id: "clube", nome: "clubes", dica: "sugestão de livro e próxima leitura" },
  { id: "encontro", nome: "encontros", dica: "encontro marcado e lembrete na véspera" },
  { id: "conjunto", nome: "leituras em conjunto e desafios", dica: "recados, reações, quem entrou, desafio acabando" },
  { id: "emprestimo", nome: "livros emprestados", dica: "um aviso por semana se algum passar de 30 dias fora" },
  { id: "lembrete", nome: "lembrete de leitura", dica: "um aviso por dia, no horário que você escolher" },
  { id: "resumo", nome: "resumo da semana", dica: "domingo de manhã, o que os amigos terminaram" },
];
const HORAS = Array.from({ length: 24 }, (_, h) => h);
const rotuloHora = (h: number) => `${String(h).padStart(2, "0")}h`;

function Interruptor({ ligado, aoMudar, nome, dica, desabilitado }: { ligado: boolean; aoMudar: (v: boolean) => void; nome: string; dica?: string; desabilitado?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} disabled={desabilitado} onClick={() => aoMudar(!ligado)} className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left disabled:opacity-60">
      <span className="min-w-0"><span className="block text-[15px] font-semibold text-ameixa">{nome}</span>{dica ? <span className="block text-[13px] text-cinza">{dica}</span> : null}</span>
      <span aria-hidden className={`relative h-6 w-10 flex-none rounded-full transition-colors ${ligado ? "bg-bordo" : "bg-campo"}`}><span className={`absolute top-1 size-4 rounded-full bg-creme-quente transition-all ${ligado ? "left-5" : "left-1"}`} /></span>
    </button>
  );
}

function Horario({ valor, aoMudar, rotulo }: { valor: number; aoMudar: (h: number) => void; rotulo: string }) {
  return (
    <select aria-label={rotulo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className="h-11 rounded-xl border border-campo bg-creme-quente px-3 text-[16px] text-ameixa">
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
    <div className="rounded-2xl border border-linha bg-creme-quente p-4">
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
          <p className="text-[15px]">ligadas neste celular</p>
          <div className="mt-2 divide-y divide-linha">
            {TIPOS.map((x) => (
              <div key={x.id}>
                <Interruptor ligado={prefs[x.id]} desabilitado={ocupado} nome={x.nome} dica={x.dica} aoMudar={(v) => void gravar({ ...prefs, [x.id]: v }, true, true)} />
                {x.id === "lembrete" && prefs.lembrete ? (
                  <label className="mb-2 flex items-center justify-between gap-3 text-[13px] text-cinza">horário do lembrete
                    <Horario rotulo="horário do lembrete" valor={prefs.hora_lembrete} aoMudar={(h) => void gravar({ ...prefs, hora_lembrete: h }, true, true)} />
                  </label>
                ) : null}
              </div>
            ))}
            <div>
              <Interruptor ligado={prefs.silencio} desabilitado={ocupado} nome="horário de silêncio" dica="sem avisos nesse período (o lembrete que você marcou continua)" aoMudar={(v) => void gravar({ ...prefs, silencio: v }, true, true)} />
              {prefs.silencio ? (
                <div className="mb-2 flex items-center gap-2 text-[13px] text-cinza">
                  das <Horario rotulo="começa o silêncio" valor={prefs.silencio_ini} aoMudar={(h) => void gravar({ ...prefs, silencio_ini: h }, true, true)} />
                  às <Horario rotulo="termina o silêncio" valor={prefs.silencio_fim} aoMudar={(h) => void gravar({ ...prefs, silencio_fim: h }, true, true)} />
                </div>
              ) : null}
            </div>
          </div>
          <button type="button" disabled={ocupado || teste === "enviando"} onClick={() => void testar()} className="mt-3 min-h-12 w-full rounded-full bg-papel text-[15px] font-semibold text-ameixa disabled:opacity-60">{teste === "enviando" ? "mandando…" : "mandar um aviso de teste"}</button>
          {teste === "ok" ? (
            <div role="status" className="mt-3 text-[14px] leading-relaxed">
              <p className="font-semibold">o aviso saiu daqui. ele chega em alguns segundos.</p>
              {/android/i.test(navigator.userAgent) ? <p className="mt-1 text-cinza">não apareceu? nas configurações do celular, abra Aplicativos, depois Chrome (e bookside, se ele estiver na lista) e confira duas coisas: Notificações ligadas e Bateria em “Sem restrições”.</p> : <p className="mt-1 text-cinza">não apareceu? confira se as notificações do bookside estão ligadas nas configurações do aparelho e se o modo foco está desligado.</p>}
            </div>
          ) : teste === "erro" ? <p role="alert" className="mt-3 text-[14px] text-erro">não deu para mandar agora. tente de novo daqui a pouco.</p> : null}
          <button type="button" disabled={ocupado} onClick={() => void gravar(prefs, false)} className="mt-2 min-h-10 text-[13px] font-semibold text-bordo">desligar neste celular</button>
        </>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}
