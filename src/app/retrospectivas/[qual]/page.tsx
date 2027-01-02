"use client";

import { PerguntaOcultos, useContarOcultos } from "@/components/livro/ContarOcultos";
import { montarEdicao } from "@/lib/journal";
import { visiveis } from "@/lib/ocultos";
import { metaDoAno } from "@/lib/meta-anual";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useEdicao } from "@/components/journal/useEdicao";
import { useHidratado } from "@/components/PerfilHidratacao";
import { usePreparoDoAno } from "@/lib/anos-de-publicacao";
import { Preparando } from "@/components/retrospectiva/Preparando";
import { paisesDasAutoras, generosDasAutoras, type Pais, type GeneroAutoria } from "@/lib/nacionalidade";
import { Historia } from "@/components/retrospectiva/Historia";
import { telasDoAno, telasDoMes } from "@/components/retrospectiva/telas";
import { lerChave } from "@/lib/journal";
import { calcularNumeros } from "@/lib/numeros";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";

function DoMes({ chave }: { chave: string }) {
  const todos = usePerfil((s) => s.livros);
  const { livros, contar, perguntar } = useContarOcultos(todos);
  const { edicao, estado } = useEdicao(chave);
  // a mesma edição sem os ocultos: é dela que saem capas, títulos e nomes
  const semOcultos = useMemo(() => {
    const ocultos = new Set(todos.filter((l) => l.oculto).map((l) => l.id));
    if (!ocultos.size || estado === "futura") return edicao;
    return montarEdicao(chave, [...edicao.concluidos, ...edicao.andamento].filter((l) => !ocultos.has(l.id)), { todos: visiveis(todos) });
  }, [chave, edicao, estado, todos]);
  const telas = useMemo(() => (estado === "futura" ? [] : telasDoMes(contar === false ? semOcultos : edicao, livros, semOcultos)), [edicao, estado, livros, semOcultos, contar]);
  const mes = edicao.nome.toLowerCase();
  if (perguntar && estado !== "futura") return <div className="flex flex-1 items-center justify-center p-5"><PerguntaOcultos className="w-full max-w-[420px]" /></div>;
  return <Historia editorial telas={telas} nome={chave} periodo={`${mes} de ${edicao.ano}${estado === "previa" ? ", prévia" : ""}`} edicao={`/journal/${chave}`} fechar={`/numeros?aba=memorias&ano=${edicao.ano}`} vazio={estado === "futura" ? `a retrospectiva de ${mes} abre quando o mês começar.` : `nenhuma leitura registrada em ${mes}.`} />;
}

function DoAno({ ano }: { ano: number }) {
  const todos = usePerfil((s) => s.livros);
  const { livros, perguntar } = useContarOcultos(todos);
  const meta = usePerfil((s) => s.meta);
  const favoritosPerfil = usePerfil(s=>s.favoritos);
  const metasPorAno = usePerfil((s) => s.metasPorAno);
  const selosGuardados = usePerfil((s) => s.selosLiterarios);
  const eu = useMeuId();
  const [contagemDesafios, setContagemDesafios] = useState<{ eu: string; ano: number; qtd: number } | null>(null);
  const selos = useMemo(() => Object.values(selosGuardados ?? {}).filter(s => !s.retiradoEm && new Date(s.registradoEm).getFullYear() === ano).length, [selosGuardados, ano]);
  useEffect(() => {
    if (!eu || !supabase || ano < 1900 || ano > new Date().getFullYear()) return;
    let ativo = true;
    const inicio = new Date(ano, 0, 1).toISOString();
    const fim = new Date(ano + 1, 0, 1).toISOString();
    void supabase.from("desafio_participantes").select("desafio_id", { count: "exact", head: true }).eq("usuario_id", eu).gte("concluido_em", inicio).lt("concluido_em", fim).then(({ count, error }) => {
      if (ativo && !error && count !== null) setContagemDesafios({ eu, ano, qtd: count });
    });
    return () => { ativo = false; };
  }, [eu, ano]);
  const desafios = contagemDesafios?.eu === eu && contagemDesafios?.ano === ano ? contagemDesafios.qtd : undefined;
  const atual = new Date().getFullYear();
  const aberto = ano <= atual && ano >= 1900;
  // o tempo no foco no ano, somando as sessões guardadas nos livros
  const foco = useMemo(() => {
    const sessoes = livros.flatMap((l) => l.sessoes ?? []).filter((x) => new Date(x.em).getFullYear() === ano);
    const horas = Array<number>(24).fill(0);
    for (const x of sessoes) horas[new Date(x.em).getHours()]++;
    const dias = [...new Set(livros.flatMap((l) => l.diasLeitura ?? []).filter((d) => d.startsWith(String(ano))))].sort();
    let sequencia = 0, atual = 0, anterior = 0;
    for (const d of dias) {
      const [a, m, dd] = d.split("-").map(Number);
      const t = Date.UTC(a, m - 1, dd);
      atual = anterior && t - anterior === 864e5 ? atual + 1 : 1;
      sequencia = Math.max(sequencia, atual);
      anterior = t;
    }
    return { minutosFoco: sessoes.reduce((t, x) => t + (x.minutos ?? 0), 0), sessoesFoco: sessoes.filter((x) => x.minutos >= 1).length, horas, sequencia };
  }, [livros, ano]);
  const autoriasAnteriores = useMemo(() => livros.filter((l) => l.status === "lido" && l.lidoEm && !l.lidoSoAno && new Date(l.lidoEm).getFullYear() < ano).map((l) => l.autor), [livros, ano]);
  const lidosTodos = useMemo(() => livros.filter((l) => l.status === "lido"), [livros]);
  const preparo = usePreparoDoAno(ano, aberto);
  const anosProntos = preparo.pronto;
  // país e gênero de quem escreveu: vêm do Wikidata, como nas conquistas e na jornada
  const [autoria, setAutoria] = useState<{ autores: string; paises: Record<string, Pais | null>; generos: Record<string, GeneroAutoria | null> } | null>(null);
  const autoresDoAno = useMemo(() => [...new Set(lidosTodos.filter((l) => l.lidoEm?.startsWith(String(ano)) && (!l.autoriaPais || !l.autoriaGenero)).map((l) => l.autor).filter(Boolean))].sort().join("\n"), [lidosTodos, ano]);
  useEffect(() => {
    if (!aberto || !autoresDoAno) return;
    let vivo = true;
    const limite = setTimeout(() => vivo && setAutoria((a) => a ?? { autores: autoresDoAno, paises: {}, generos: {} }), 45000);
    Promise.all([paisesDasAutoras(autoresDoAno.split("\n")), generosDasAutoras(autoresDoAno.split("\n"))])
      .then(([paises, generos]) => vivo && setAutoria({ autores: autoresDoAno, paises, generos }))
      .catch(() => vivo && setAutoria({ autores: autoresDoAno, paises: {}, generos: {} }));
    return () => { vivo = false; clearTimeout(limite); };
  }, [aberto, autoresDoAno]);
  const autoriaPronta = !aberto || !autoresDoAno || autoria?.autores === autoresDoAno;
  const livrosComAutoria = useMemo(() => livros.map((l) => ({ ...l, autoriaPais: l.autoriaPais ?? autoria?.paises[l.autor?.toLowerCase()] ?? undefined, autoriaGenero: l.autoriaGenero ?? autoria?.generos[l.autor?.toLowerCase()] ?? undefined })), [livros, autoria]);
  // a meta guardada é a do ano corrente
  const telas = useMemo(() => (aberto && anosProntos && autoriaPronta ? telasDoAno(calcularNumeros(livrosComAutoria, ano === new Date().getFullYear() ? meta : metaDoAno({ meta, metasPorAno }, ano), ano), { ...foco, selos, desafios, autoriasAnteriores, favoritosPerfil }, calcularNumeros(visiveis(livrosComAutoria), meta, ano)) : []), [aberto, anosProntos, autoriaPronta, livrosComAutoria, meta, metasPorAno, ano, foco, selos, desafios, autoriasAnteriores, favoritosPerfil]);
  if (perguntar && aberto) return <div className="flex flex-1 items-center justify-center p-5"><PerguntaOcultos className="w-full max-w-[420px]" /></div>;
  if (aberto && !(anosProntos && autoriaPronta)) return <Preparando fechar={`/numeros?aba=memorias&ano=${ano}`} feitos={preparo.feitos} total={preparo.total} abrirAssimMesmo={preparo.abrirAssimMesmo} />;
  return <Historia celestial telas={telas} nome={String(ano)} periodo={`seu ${ano}${ano === atual ? " · até agora" : ""}`} fechar={`/numeros?aba=memorias&ano=${ano}`} vazio={aberto && !anosProntos ? "preparando o seu ano…" : aberto ? `nenhuma leitura concluída em ${ano}.` : `a retrospectiva de ${ano} ainda não abriu.`} />;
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

