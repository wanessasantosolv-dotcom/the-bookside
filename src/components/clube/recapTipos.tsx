export type PessoaResumoDoRecap = { nome: string; foto?: string | null };

/** bolinha simples, que sai bem na imagem */
export function Avatar({ pessoa }: { pessoa: PessoaResumoDoRecap }) {
  return (
    <span className="grid size-9 place-items-center overflow-hidden rounded-full border-2 border-[#75132c] bg-[#ecaabb] text-[14px] font-bold text-[#75132c]">
      {pessoa.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pessoa.foto} alt="" className="size-full object-cover" />
      ) : (
        pessoa.nome.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
