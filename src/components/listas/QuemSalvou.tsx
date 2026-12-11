"use client";

import Link from "next/link";
import { Avatar } from "@/components/social/Pessoas";
import { nomeDe, pessoasPorId, useConsulta, useMeuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";

/** quantas pessoas salvaram a lista e quais delas você segue */
export function QuemSalvou({ dono, estante, versao = 0 }: { dono: string; estante: string; versao?: number }) {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    if (!supabase || !eu) return null;
    const salvos = await supabase.from("curtidas_estantes").select("autor").eq("dono", dono).eq("estante", estante).limit(1000);
    if (salvos.error) throw salvos.error;
    const autores = (salvos.data ?? []).map((x) => x.autor as string);
    const sigo = autores.length ? await supabase.from("seguidores").select("seguido").eq("seguidor", eu).in("seguido", autores.slice(0, 200)) : null;
    const ids = (sigo?.data ?? []).map((x) => x.seguido as string);
    const pessoas = await pessoasPorId(ids.slice(0, 3));
    return { total: autores.length, amigos: ids.length, pessoas: ids.slice(0, 3).map((id) => pessoas.get(id)).filter((p) => !!p) };
  }, [dono, estante, eu, versao]);
  const d = consulta.dados;
  if (!d) return null;
  const nomes = d.pessoas.map((p) => nomeDe(p).split(" ")[0]);
  const resto = d.amigos - Math.min(2, nomes.length);
  const quem = nomes.slice(0, 2).join(resto > 0 ? ", " : " e ") + (resto > 0 ? ` e mais ${resto}` : "");
  return (
    <div className="mt-1.5 text-[12px] text-cinza">
      <p>{d.total ? `${d.total} ${d.total === 1 ? "pessoa salvou" : "pessoas salvaram"}` : "ninguém salvou ainda"}</p>
      {d.pessoas.length ? (
        <p className="mt-1 flex items-center justify-center gap-1.5">
          <span className="flex -space-x-1.5">
            {d.pessoas.map((p) => <Link key={p.id} href={p.usuario ? `/u/${p.usuario}` : "/pessoas"} aria-label={nomeDe(p)} className="rounded-full border border-creme"><Avatar pessoa={p} tamanho={20} /></Link>)}
          </span>
          <span>{quem}, que você segue, {d.amigos === 1 ? "salvou" : "salvaram"}</span>
        </p>
      ) : null}
    </div>
  );
}
