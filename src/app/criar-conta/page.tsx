"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { campoConta, ContaShell, rotuloConta } from "@/components/conta/ContaShell";
import { LoginSocial } from "@/components/conta/LoginSocial";
import { Botao } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";
import { mensagemDeErro, supabase } from "@/lib/supabase";
import { carregarPerfil } from "@/lib/nuvem";

export default function CriarContaPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [novidades, setNovidades] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [enviando, setEnviando] = useState(false);

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("confira o e-mail.");
    if (senha.length < 8) return setErro("a senha precisa ter pelo menos 8 caracteres.");
    setErro(null);
    if (supabase) {
      setEnviando(true);
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: `${window.location.origin}/criar-perfil/nome`, data: { novidades } },
      });
      setEnviando(false);
      if (error) return setErro(mensagemDeErro(error));
      atualizar({ email, onboardingConcluido: false });
      // sem confirmação de e-mail ligada no Supabase, a sessão já vem pronta
      if (data.session) {
        await carregarPerfil(data.session.user);
        return router.push("/criar-perfil/nome");
      }
      return router.push("/confirmar-email");
    }
    atualizar({ email, onboardingConcluido: false });
    router.push("/criar-perfil/nome");
  }

  return (
    <ContaShell
      voltar={{ href: "/entrar", rotulo: "início" }}
      arte={<Image src="/celebracoes/granuladas/14.webp" alt="" width={112} height={112} unoptimized className="h-[112px] w-[112px] object-contain" />}
      arteDesktop={<Image src="/celebracoes/granuladas/14.webp" alt="" width={300} height={300} unoptimized className="h-auto w-full max-w-[300px] object-contain" />}
      titulo="crie a sua *conta*."
      descricao={supabase ? "leva um minuto. depois a gente arruma a sua estante." : "o Supabase está indisponível. neste modo, o perfil fica salvo apenas neste navegador."}
    >
      <form onSubmit={criar} noValidate className="mt-2">
        <label className="mt-4 block">
          <span className={rotuloConta}>e-mail</span>
          <input type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" className={campoConta} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mt-4 block">
          <span className={rotuloConta}>senha</span>
          <div className="relative">
            <input type={verSenha ? "text" : "password"} autoComplete="new-password" placeholder="mínimo de 8 caracteres" className={`${campoConta} pr-14`} value={senha} onChange={(e) => setSenha(e.target.value)} />
            <button type="button" onClick={() => setVerSenha((v) => !v)} aria-label={verSenha ? "esconder a senha" : "mostrar a senha"} aria-pressed={verSenha} className="absolute top-0 right-0 flex size-[54px] items-center justify-center text-cinza">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {verSenha ? <path d="M4 4l16 16" /> : null}
              </svg>
            </button>
          </div>
        </label>

        <label className="mt-4 flex cursor-pointer items-center gap-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bordo">
          <input type="checkbox" className="peer sr-only" checked={novidades} onChange={(e) => setNovidades(e.target.checked)} />
          <span aria-hidden className={`flex size-[22px] flex-none items-center justify-center rounded-[6px] border-[1.5px] text-[12px] font-bold ${novidades ? "border-bordo bg-bordo text-creme" : "border-bege text-transparent"}`}>✓</span>
          <span className="text-[13px] leading-[1.4]">quero receber novidades por e-mail <span className="text-cinza">(opcional)</span></span>
        </label>

        <p role="alert" className="mt-3 min-h-4 text-xs font-medium text-bordo-suave">{erro}</p>
        <Botao type="submit" className="mt-2" disabled={enviando}>{enviando ? "criando…" : "continuar"}</Botao>
      </form>
      <LoginSocial texto="criar conta" />
      <p className="mt-4 text-center text-[12px] leading-[1.5] text-cinza">
        ao continuar, você confirma que tem 18 anos ou mais e aceita os{" "}
        <Link href="/termos" target="_blank" className="font-bold text-bordo underline">termos de uso</Link> e a{" "}
        <Link href="/privacidade" target="_blank" className="font-bold text-bordo underline">política de privacidade</Link>.
      </p>
      <p className="mt-3 text-center text-[13px] font-medium">
        já tem conta?{" "}
        <Link href="/entrar/conta" className="inline-block py-2 font-bold text-bordo">entrar</Link>
      </p>
    </ContaShell>
  );
}
