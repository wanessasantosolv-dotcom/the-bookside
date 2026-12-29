"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import css from "@/components/boasvindas/BoasVindas.module.css";
import { Moldura } from "@/components/boasvindas/Moldura";
import { CampoUsuario } from "@/components/CampoUsuario";
import { useHidratado } from "@/components/PerfilHidratacao";
import { dadosDaConta, erroNoNascimento, guardarDadosPessoais } from "@/lib/dados-pessoais";
import { useNuvem } from "@/lib/nuvem";
import { sugerirUsuario, usePerfil } from "@/lib/perfil-store";
import { aplicarRascunho, esquecerRascunho, lerRascunho, rascunhoGuardado, RASCUNHO_VAZIO, type Rascunho } from "@/lib/rascunho-boas-vindas";
import type { SituacaoUsuario } from "@/lib/usuario";

/** O último passo, já com a conta: o nome, o @ e, para quem entrou pelo Google, o nascimento. */
export default function NomePage() {
  const router = useRouter();
  const hidratado = useHidratado();
  const estado = useNuvem((s) => s.estado);
  const conta = useNuvem((s) => s.usuario);
  const concluido = usePerfil((s) => s.onboardingConcluido);
  const [nome, setNome] = useState("");
  const [usuario, setUsuario] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [faltaData, setFaltaData] = useState(false);
  const [situacao, setSituacao] = useState<SituacaoUsuario>("verificando");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const rascunho = useRef<Rascunho>(RASCUNHO_VAZIO);
  const mexeuNoUsuario = useRef(false);
  const pronto = hidratado && (estado === "desligada" || (!!conta && estado !== "carregando"));

  useEffect(() => {
    if (hidratado && estado === "sem-conta") router.replace("/entrar");
  }, [hidratado, estado, router]);
  // o que já se sabe vem preenchido: do aparelho, do pedido de conta ou do Google
  const lido = useRef(false);
  useEffect(() => {
    if (!pronto || lido.current) return;
    lido.current = true;
    const perfil = usePerfil.getState();
    if (perfil.onboardingConcluido) return router.replace("/inicio");
    const meta = conta?.user_metadata ?? {};
    const r = rascunhoGuardado() ?? lerRascunho(meta.rascunho);
    rascunho.current = r;
    const daConta = dadosDaConta(conta).nascimento;
    const n = (typeof meta.nome === "string" && meta.nome) || r.nome || String(meta.full_name || meta.name || "").trim().split(" ")[0] || perfil.nome;
    setNome(n);
    setUsuario(perfil.usuario || sugerirUsuario(n));
    mexeuNoUsuario.current = !!perfil.usuario;
    setNascimento(daConta || r.nascimento || "");
    setFaltaData(!!erroNoNascimento(daConta));
  }, [pronto, conta, router]);

  const podeSeguir = pronto && !concluido && !!nome.trim() && !!usuario && (situacao === "ok" || situacao === "sem_internet") && !salvando;
  async function concluir(e: FormEvent) {
    e.preventDefault();
    if (!podeSeguir) return;
    const data = faltaData ? erroNoNascimento(nascimento) : null;
    if (data) return setErro(data);
    setSalvando(true);
    setErro("");
    if (faltaData && !(await guardarDadosPessoais({ nascimento }))) {
      setErro("não conseguimos salvar seus dados. tente de novo.");
      return setSalvando(false);
    }
    const r = rascunho.current;
    usePerfil.getState().atualizar({ nome: nome.trim(), usuario });
    aplicarRascunho(r);
    void esquecerRascunho();
    router.replace(`/bem-vinda/abrindo${r.depois ? `?depois=${r.depois}` : ""}`);
  }

  return (
    <Moldura cores={["#cfe0ea", "#fbe3a6"]}
      rodape={<button type="submit" form="bv-nome" className={css.cheio} disabled={!podeSeguir}>{salvando ? "salvando…" : "continuar"}</button>}>
      <form id="bv-nome" onSubmit={concluir} noValidate className={css.rolo} aria-busy={!pronto}>
        <h1 className={css.titulo}>como te <em>encontram</em> aqui?</h1>
        <p className={css.texto}>o seu @ é o endereço do seu perfil. dá para entrar no app com ele também.</p>
        <label className={css.rotulo} style={{ marginTop: 28 }}>nome<input className={css.campo} autoComplete="given-name" maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); if (!mexeuNoUsuario.current) setUsuario(sugerirUsuario(e.target.value)); }} /></label>
        <span className={css.rotulo}>@usuário</span>
        <CampoUsuario valor={usuario} nome={nome} onChange={(u) => { mexeuNoUsuario.current = true; setUsuario(u); }} onSituacao={setSituacao} classeCaixa="mt-[6px] flex h-[52px] items-center rounded-[16px] border border-campo/50 bg-creme-quente px-4 text-[16px] focus-within:border-bordo" />
        {faltaData ? <label className={css.rotulo}>nascimento<input className={css.campo} type="date" autoComplete="bday" min="1900-01-01" value={nascimento} onChange={(e) => setNascimento(e.target.value)} /><span className={`${css.nota} mt-2 block font-normal`}>fica só com você. o bookside é para quem tem 18 anos ou mais.</span></label> : null}
        <p role="alert" className={css.erro}>{erro}</p>
      </form>
    </Moldura>
  );
}
