import type { Imagem } from "./Imagem";

const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", "aria-hidden": true } as const;
const Enviar = () => <svg {...traco} className="size-5"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></svg>;
const Copiar = () => <svg {...traco} className="size-[19px]"><path d="M9 9h11v11H9zM5 15H4V4h11v1" /></svg>;
const Salvar = () => <svg {...traco} className="size-[19px]"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>;

/** o botão principal e os dois ao lado: compartilhar, copiar e salvar */
export function Acoes({ imagem: i, adesivo, impedido, redondas = false, aoEditar }: { imagem: Imagem; adesivo: boolean; impedido?: { rotulo: string; resolver: () => void }; redondas?: boolean; aoEditar?: () => void }) {
  const principal = "flex h-[54px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-bordo px-4 text-[16px] font-semibold text-creme disabled:opacity-60";
  const lado = redondas ? "grid size-[54px] flex-none place-items-center rounded-full bg-papel aria-disabled:opacity-50 disabled:opacity-50" : "flex min-h-11 items-center gap-2 px-2 text-[14px] font-semibold aria-disabled:opacity-50 disabled:opacity-50";
  const pronta = i.imagem;
  // sem o compartilhar do aparelho (computador), o principal vira salvar
  const salvaNoPrincipal = !!pronta && !adesivo && !i.podeCompartilhar;
  const botao = impedido ? <button type="button" onClick={impedido.resolver} className={principal}>{impedido.rotulo}</button>
    : i.falhou ? <button type="button" onClick={i.tentar} className={principal}>não deu certo. tentar de novo</button>
    : !pronta ? <button type="button" disabled className={principal}>preparando…</button>
    : adesivo ? <button type="button" onClick={() => void i.copiar(true)} className={principal}><Copiar />copiar adesivo</button>
    : salvaNoPrincipal ? <a href={pronta.url} download={pronta.arquivo.name} className={principal}><Salvar />salvar imagem</a>
    : <button type="button" onClick={() => void i.compartilhar()} className={principal}><Enviar />compartilhar</button>;
  const rotulo = (t: string) => (redondas ? <span className="sr-only">{t}</span> : t);
  const copiar = adesivo ? null : <button type="button" disabled={!pronta} onClick={() => void i.copiar(false)} className={lado}><Copiar />{rotulo("copiar")}</button>;
  const salvar = salvaNoPrincipal ? null : <a href={pronta?.url} download={pronta?.arquivo.name} aria-disabled={!pronta} className={lado}><Salvar />{rotulo("salvar")}</a>;
  const aviso = <p role="status" className="min-h-5 pt-1 text-center text-[13px] text-cinza empty:min-h-0 empty:pt-0">{i.aviso}</p>;
  if (redondas) return <><div className="flex gap-2.5">{botao}{copiar}{salvar}</div>{aviso}</>;
  return (
    <>
      <div className="flex">{botao}</div>
      {aviso}
      <div className="mt-2 flex justify-center gap-6">
        {copiar}{salvar}
        <button type="button" onClick={aoEditar} className={lado}><svg {...traco} className="size-[19px]"><path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500S14 16 16 16h2a3 3 0 0 0 3-3c0-5.500-4-10-9-10z" /><path d="M7.500 11h.01M10 7.500h.01M14.500 7.500h.01" strokeWidth="2.200" /></svg>editar</button>
      </div>
    </>
  );
}
