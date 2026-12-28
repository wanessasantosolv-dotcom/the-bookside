"use client";

import Link from "next/link";
import { destinoDoPerfil } from "@/lib/onboarding";
import { campoConta, ContaShell, rotuloConta } from "@/components/conta/ContaShell";
import { LoginSocial } from "@/components/conta/LoginSocial";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Botao } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";
import { mensagemDeErro, supabase } from "@/lib/supabase";
import { carregarPerfil } from "@/lib/nuvem";
import { usuarioValido } from "@/lib/usuario";

export default function EntrarPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [emailNaoConfirmado, setEmailNaoConfirmado] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);
  const [avisoReenvio, setAvisoReenvio] = useState<string | null>(null);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    const texto = email.trim();
    const ehEmail = /^\S+@\S+\.\S+$/.test(texto);
    const usuario = texto.replace(/^@/, "").toLowerCase();
    if (!ehEmail && !usuarioValido(usuario))
      return setErro("confira o e-mail ou o @usuário.");
    if (senha.length < 6) return setErro("a senha tem pelo menos 6 caracteres.");
    setErro(null);
    setEmailNaoConfirmado(null);
    setAvisoReenvio(null);
    setEnviando(true);
    if (supabase) {
      // com o @: o banco confere a senha e devolve o e-mail da conta
      let emailDaConta = texto;
      if (!ehEmail) {
        const r = await supabase.rpc("email_para_entrar", {
          p_usuario: usuario,
          p_senha: senha,
        });
        if (r.error || !r.data) {
          setEnviando(false);
          return setErro(
            /muitas tentativas/.test(r.error?.message ?? "")
              ? "muitas tentativas seguidas. espere uns minutos e tente de novo."
              : r.error?.code === "PGRST202"
                ? "entrar com o @ ainda não está ligado. use o e-mail por enquanto."
                : "@usuário ou senha incorretos.",
          );
        }
        emailDaConta = r.data as string;
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email: emailDaConta, password: senha });
      if (error || !data.user) {
        setEnviando(false);
        const msg = mensagemDeErro(error);
        if (msg.includes("confirme seu e-mail")) {
          atualizar({ email: emailDaConta });
          setEmailNaoConfirmado(emailDaConta);
        }
        return setErro(msg);
      }
      const perfil = await carregarPerfil(data.user);
      return router.push(destinoDoPerfil(perfil));
    }
    // modo local (sem Supabase configurado)
    atualizar({ email: texto });
    router.push(destinoDoPerfil(usePerfil.getState()));
  }

  const [verSenha, setVerSenha] = useState(false);
  return (
    <ContaShell
      voltar={{ href: "/entrar", rotulo: "início" }}
      arteSrc="/brand/gato-cauda-erguida.webp"
      arteTamanho={150}
      titulo="que bom te *ver* de novo."
      descricao="entre com o e-mail ou o @usuário."
    >
      <form onSubmit={entrar} noValidate className="mt-6">
        <label className="block">
          <span className={rotuloConta}>
            e-mail ou <b className="text-bordo">@usuário</b>
          </span>
          <div className="relative">
            {!/^\S+@\S+\.\S+$/.test(email.trim()) ? (
              <span aria-hidden className="pointer-events-none absolute top-0 left-4 flex h-[54px] items-center text-[16px] font-extrabold text-bordo">@</span>
            ) : null}
            <input type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="voce@email.com ou seu.usuario" className={`${campoConta} pl-10`} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </label>
        <label className="mt-4 block">
          <span className={rotuloConta}>senha</span>
          <div className="relative">
            <input type={verSenha ? "text" : "password"} autoComplete="current-password" placeholder="sua senha" className={`${campoConta} pr-16`} value={senha} onChange={(e) => setSenha(e.target.value)} />
            <button type="button" onClick={() => setVerSenha((v) => !v)} aria-label={verSenha ? "esconder a senha" : "mostrar a senha"} aria-pressed={verSenha} className="absolute top-0 right-0 flex size-[54px] items-center justify-center text-cinza">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {verSenha ? <path d="M4 4l16 16" /> : null}
              </svg>
            </button>
          </div>
        </label>
        <div className="mt-1 flex min-h-11 items-center justify-between gap-3">
          <p role="alert" className="text-xs font-medium text-bordo-suave">{erro}</p>
          <Link href="/esqueci-senha" className="shrink-0 py-2 text-xs font-bold text-bordo">esqueci a senha</Link>
        </div>
        {emailNaoConfirmado ? (
          <p className="mt-1 text-xs font-medium text-cinza">
            {avisoReenvio ?? (
              <>
                não chegou o e-mail de confirmação?{" "}
                <button
                  type="button"
                  disabled={reenviando}
                  onClick={async () => {
                    if (!supabase) return;
                    setReenviando(true);
                    const { error } = await supabase.auth.resend({ type: "signup", email: emailNaoConfirmado });
                    setReenviando(false);
                    setAvisoReenvio(error ? mensagemDeErro(error) : "enviamos um novo e-mail ✦");
                  }}
                  className="py-2 font-bold text-bordo"
                >
                  {reenviando ? "enviando…" : "reenviar"}
                </button>{" "}
                ou{" "}
                <Link href="/confirmar-email" className="inline-block py-2 font-bold text-bordo">ver como confirmar</Link>
              </>
            )}
          </p>
        ) : null}
        <Botao type="submit" className="mt-2" disabled={enviando}>{enviando ? "entrando…" : "entrar"}</Botao>
      </form>
      <LoginSocial texto="entrar" />
      <p className="mt-5 text-center text-[13px] font-medium text-ameixa">
        ainda não tem conta?{" "}
        <Link href="/criar-conta" className="inline-block py-2 font-bold text-bordo">criar conta</Link>
      </p>
    </ContaShell>
  );
}
