"use client";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { FormularioDesafio } from "@/components/desafios/FormularioDesafio";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { detalheDesafio } from "@/lib/desafios";
import { useConsulta, useMeuId } from "@/lib/social";
function Editar() {
  const { id } = useParams<{ id: string }>();
  const eu = useMeuId();
  const c = useConsulta(() => detalheDesafio(id), [id, eu]);
  if (c.erro) return <ErroOuFalta erro={c.erro} onTentar={c.recarregar} />;
  if (!c.dados) return <Carregamento painel texto="abrindo edição…" forma="ficha" />;
  const d = c.dados.desafios[0];
  if (!d || d.criado_por !== eu || d.cancelado_em)
    return <p className="p-6">Você não pode editar este desafio.</p>;
  return (
    <FormularioDesafio
      original={d}
      travado={c.dados.participantes.some(
        (p) =>
          p.usuario_id !== eu || p.progresso > 0 || p.concluido_em !== null,
      )}
    />
  );
}
export default function EditarDesafioPage() {
  return (
    <AppShell aba="clubes" menuCelular={false}>
      <ComConta>
        <Editar />
      </ComConta>
    </AppShell>
  );
}
