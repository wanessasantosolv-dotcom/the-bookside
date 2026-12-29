import type { ReactNode } from "react";
import css from "./BoasVindas.module.css";

/** a moldura das boas-vindas: fundo de cor lavada, topo com voltar e o botão de baixo */
export function Moldura({ cores, aoVoltar, pontos, aoPular, rodape, inteira, children }: {
  cores: [string, string]; aoVoltar?: () => void; pontos?: [atual: number, total: number]; aoPular?: () => void; rodape: ReactNode; /** arte que ocupa a tela toda, atrás do topo */ inteira?: ReactNode; children?: ReactNode;
}) {
  return (
    <main className={css.tela}>
      <div aria-hidden key={cores.join()} className={css.fundo} style={{ background: `radial-gradient(130% 56% at 90% 0, ${cores[1]}, transparent 75%), radial-gradient(130% 60% at 0 0, ${cores[0]}, transparent 80%)` }} />
      <div className={css.coluna}>
        {inteira}
        <header className={css.topo}>
          {aoVoltar ? <button type="button" aria-label="voltar" onClick={aoVoltar}><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg></button> : <span className="w-11" />}
          <span className={css.pontos} role={pontos ? "img" : undefined} aria-label={pontos ? `tela ${pontos[0] + 1} de ${pontos[1]}` : undefined}>
            {pontos ? Array.from({ length: pontos[1] }, (_, i) => <i key={i} className={i === pontos[0] ? css.aqui : ""} />) : null}
          </span>
          {aoPular ? <button type="button" onClick={aoPular} className="px-2">pular</button> : <span className="w-11" />}
        </header>
        {children ?? <span className="flex-1" />}
        <footer className={css.rodape}>{rodape}</footer>
      </div>
    </main>
  );
}
