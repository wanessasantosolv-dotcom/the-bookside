"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { useEdicao } from "@/components/journal/useEdicao";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Historia } from "@/components/retrospectiva/Historia";
import { telasDoAno, telasDoMes } from "@/components/retrospectiva/telas";
import { lerChave } from "@/lib/journal";
import { anoLiberado, calcularNumeros } from "@/lib/numeros";
import { usePerfil } from "@/lib/perfil-store";

function DoMes({ chave }: { chave: string }) {
  const livros = usePerfil((s) => s.livros);
  const { edicao, estado } = useEdicao(chave);
  const telas = useMemo(() => (estado === "futura" ? [] : telasDoMes(edicao, livros)), [edicao, estado, livros]);
  const mes = edicao.nome.toLowerCase();
  return <Historia telas={telas} nome={chave} periodo={`${mes} de ${edicao.ano}${estado === "previa" ? ", prévia" : ""}`} edicao={`/journal/${chave}`} vazio={estado === "futura" ? `a retrospectiva de ${mes} abre no penúltimo dia do mês.` : `nenhuma leitura registrada em ${mes}.`} />;
}

function DoAno({ ano }: { ano: number }) {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const aberto = anoLiberado(ano);
  // a meta guardada é a do ano corrente
  const telas = useMemo(() => (aberto ? telasDoAno(calcularNumeros(livros, ano === new Date().getFullYear() ? meta : null, ano)) : []), [aberto, livros, meta, ano]);
  return <Historia telas={telas} nome={String(ano)} periodo={`seu ${ano}`} vazio={aberto ? `nenhuma leitura concluída em ${ano}.` : `a retrospectiva de ${ano} ainda não abriu.`} />;
}

/** /retrospectivas/2026 (o ano) e /retrospectivas/2026-11 (o mês) */
export default function RetrospectivaPage() {
  const { qual } = useParams<{ qual: string }>();
  const hidratado = useHidratado();
  return (
    <AppShell aba="jornada" menuCelular={false}>
      {!hidratado ? null : lerChave(qual) ? <DoMes key={qual} chave={qual} /> : /^\d{4}$/.test(qual) ? <DoAno key={qual} ano={Number(qual)} /> : <Historia telas={[]} nome="" periodo="retrospectiva" vazio="essa retrospectiva não existe." />}
    </AppShell>
  );
}
