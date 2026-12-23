"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CampoGenero } from "@/components/conta/CampoGenero";
import { Passo } from "@/components/onboarding/Passo";
import { Botao } from "@/components/ui/Botao";
import { dadosDaConta, erroNoNascimento, formaDoGenero, guardarDadosPessoais, type DadosPessoais } from "@/lib/dados-pessoais";
import { useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";

export default function DadosPage() {
  const router = useRouter();
  const conta = dadosDaConta(useNuvem((s) => s.usuario));
  const atualizar = usePerfil((s) => s.atualizar);
  const [mudados, setMudados] = useState<Partial<DadosPessoais>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const pessoa = { ...conta, ...mudados };
  const erroData = pessoa.nascimento ? erroNoNascimento(pessoa.nascimento) : null;

  async function continuar() {
    if (salvando || erroNoNascimento(pessoa.nascimento)) return;
    setSalvando(true);
    setErro("");
    const genero = pessoa.genero ?? "nao-dizer";
    if (!(await guardarDadosPessoais({ ...pessoa, genero }))) {
      setErro("não conseguimos salvar seus dados. tente de novo.");
      setSalvando(false);
      return;
    }
    atualizar({ tratamento: formaDoGenero(genero) });
    router.push("/criar-perfil/objetivo");
  }

  return (
    <Passo tipoArte="detalhe" voltar={{ href: "/criar-perfil/nome", rotulo: "perfil" }} passo={2} totalPassos={9}
      titulo="só mais um *detalhe*." descricao="o bookside é para maiores de 18 anos."
      rodape={<Botao onClick={continuar} disabled={salvando || !pessoa.nascimento || !!erroData}>{salvando ? "salvando…" : "continuar"}</Botao>}>
      <div className="space-y-6">
        <label className="block">
          <span className="text-[13px] font-bold">data de nascimento</span>
          <input type="date" autoComplete="bday" min="1900-01-01" value={pessoa.nascimento}
            onChange={(e) => setMudados((x) => ({ ...x, nascimento: e.target.value }))}
            aria-invalid={!!erroData} className="mt-2 block h-12 w-full min-w-0 appearance-none rounded-[14px] border border-linha bg-creme-quente px-4 text-[16px] text-ameixa focus:border-bordo focus:outline-none" />
          {erroData ? <span role="alert" className="mt-2 block text-[13px] text-erro">{erroData}</span> : null}
        </label>
        <div>
          <CampoGenero valor={pessoa.genero} onChange={(genero) => setMudados((x) => ({ ...x, genero }))} classeRotulo="text-[13px] font-bold" />
          <p className="mt-2 text-[12px] text-cinza">opcional</p>
        </div>
        <div className="rounded-[16px] bg-manteiga/25 p-3.5 text-[13px] leading-relaxed text-cinza">esses dados ficam privados. usamos a data para conferir a idade e o gênero para adaptar os textos do app.</div>
        {erro ? <p role="alert" className="text-[13px] text-erro">{erro}</p> : null}
      </div>
    </Passo>
  );
}
