"use client";

import { CampoGenero } from "@/components/conta/CampoGenero";
import { erroNoNascimento, type DadosPessoais } from "@/lib/dados-pessoais";

/** gênero e nascimento: no cadastro e em editar perfil */
export function CamposPessoais({ valor, mudar, classeRotulo, classeCampo }: { valor: DadosPessoais; mudar: (d: Partial<DadosPessoais>) => void; classeRotulo: string; classeCampo: string }) {
  const erro = valor.nascimento ? erroNoNascimento(valor.nascimento) : null;
  return (
    <div className="space-y-5">
      <CampoGenero valor={valor.genero} onChange={(genero) => mudar({ genero })} classeRotulo={classeRotulo} />
      <label className="block">
        <span className={classeRotulo}>data de nascimento</span>
        <input type="date" autoComplete="bday" min="1900-01-01" value={valor.nascimento} onChange={(e) => mudar({ nascimento: e.target.value })} aria-invalid={!!erro} className={`${classeCampo} min-w-0 appearance-none`} />
        {erro ? (
          <span role="alert" className="mt-1 block text-[13px] text-erro">
            {erro}
          </span>
        ) : null}
      </label>
      <p className="text-[12px] text-cinza">a data só confere a idade e o gênero ajuda a falar com você do jeito certo. nenhum dos dois aparece no seu perfil.</p>
    </div>
  );
}
