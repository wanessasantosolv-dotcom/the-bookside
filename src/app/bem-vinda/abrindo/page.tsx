"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import css from "@/components/boasvindas/BoasVindas.module.css";
import { Moldura } from "@/components/boasvindas/Moldura";
import { useHidratado } from "@/components/PerfilHidratacao";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** Última tela do cadastro: guarda que o perfil está pronto e abre o app. */
export default function AbrindoPage() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const livros = usePerfil((s) => s.livros);
  const atualizar = usePerfil((s) => s.atualizar);
  const hidratado = useHidratado();
  const router = useRouter();
  const [depois, setDepois] = useState<string | null>(null);
  const lendo = useMemo(() => livros.find((l) => l.status === "lendo"), [livros]);
  const primeiro = nome.trim().split(" ")[0];

  useEffect(() => {
    setDepois(new URLSearchParams(window.location.search).get("depois"));
    if (!hidratado) return;
    if (!nome.trim() || !usuario.trim()) {
      router.replace("/criar-perfil/nome");
      return;
    }
    // os vídeos já apresentaram o app: o passeio antigo não precisa aparecer
    if (!usePerfil.getState().onboardingConcluido) atualizar({ onboardingConcluido: true, tourVisto: true });
  }, [atualizar, hidratado, nome, router, usuario]);

  const trazer = depois === "foto" ? "fotografar minha estante" : depois === "importar" ? "importar meus livros" : null;
  return (
    <Moldura cores={["#fbe3a6", "#eac6dc"]}
      rodape={trazer
        ? <><button type="button" className={css.cheio} onClick={() => router.push(`/estantes/importar?de=cadastro${depois === "foto" ? "&foto=1" : ""}`)}>{trazer}</button><button type="button" className={css.leve} onClick={() => router.push("/inicio")}>ir para o início</button></>
        : <button type="button" className={css.cheio} onClick={() => router.push("/inicio")}>abrir o bookside</button>}>
      <div className={css.rolo} style={{ textAlign: "center", paddingTop: "9dvh" }}>
        <span role="img" aria-label="o gato do bookside lendo" className="mx-auto block h-[min(250px,34dvh)] bg-contain bg-center bg-no-repeat" style={{ backgroundImage: "url(/brand/gato-lendo-livro-manteiga.webp)" }} />
        <h1 className={css.titulo} style={{ fontSize: 36, marginTop: 22 }}>pode entrar{primeiro ? <>, <em>{primeiro}</em></> : null}</h1>
        <p className={css.texto} style={{ fontSize: 18 }}>{lendo ? `${tituloLimpo(lendo.titulo)} já está na sua estante.` : "sua estante está pronta."}</p>
      </div>
    </Moldura>
  );
}
