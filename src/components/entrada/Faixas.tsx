import Link from "next/link";
import type { ReactNode } from "react";
import { GatoParado } from "@/components/ui/Vazio";
import c from "./entrada.module.css";

function Faixa({ fundo, tinta, destaque, titulo, texto, invertida, children }: { fundo: string; tinta: string; destaque: string; titulo: [string, string]; texto: string; invertida?: boolean; children: ReactNode }) {
  return (
    <section className={c.faixa} style={{ background: fundo, color: tinta }}>
      <div className={`${c.dentro} ${invertida ? c.invertida : ""}`}>
        <div>
          <h2 className={c.titulo} style={{ color: tinta }}>{titulo[0]} <em className="font-accent italic" style={{ color: destaque }}>{titulo[1]}</em></h2>
          <p className={c.texto}>{texto}</p>
        </div>
        <div className={c.cena}>{children}</div>
      </div>
    </section>
  );
}

// [cor, detalhe, largura, altura, estrela]
type Lombada = [string, string, number, number, boolean?];
const CIMA: Lombada[] = [["#711427", "#FBDB91", 34, 138, true], ["#ECAABB", "#711427", 26, 122], ["#35466C", "#99BFE4", 30, 150], ["#59634F", "#D5DD76", 40, 128, true], ["#F6F0E5", "#711427", 22, 142]];
const BAIXO: Lombada[] = [["#99BFE4", "#35466C", 28, 132], ["#C4553B", "#FBDB91", 38, 146, true], ["#F6F0E5", "#59634F", 24, 118], ["#711427", "#ECAABB", 30, 140], ["#D5DD76", "#59634F", 34, 126, true], ["#2B1420", "#FBDB91", 26, 150], ["#ECAABB", "#711427", 36, 134, true], ["#59634F", "#F6F0E5", 28, 144]];
/** só no computador, onde a prateleira é mais larga */
const SOBRA: Lombada[] = [["#35466C", "#99BFE4", 40, 138, true], ["#FFFDF8", "#C4553B", 26, 124], ["#711427", "#FBDB91", 34, 148, true], ["#99BFE4", "#35466C", 30, 130], ["#C4553B", "#FBDB91", 28, 142]];
const Livros = ({ lista, className = "" }: { lista: Lombada[]; className?: string }) => lista.map(([cor, detalhe, w, h, estrela], i) => <span key={i} className={`${c.lombada} ${className}`} style={{ background: cor, color: detalhe, width: w, height: h }}>{estrela ? <span>★</span> : null}</span>);

const LEITORES = [["b", "#711427", "#FBDB91", 82], ["m", "#35466C", "#F6F0E5", 58], ["l", "#59634F", "#F6F0E5", 34]] as const;
const SELOS = ["clube/calhamaco", "foco/ritual", "conquistas/fantasia", "conquistas/juntas", "conquistas/lidos", "foco/habito", "conquistas/saiu-estante", "conquistas/terror", "conquistas/meu-bookside"];

/** O que tem no app, em faixas de cor cheia, para quem ainda não tem conta. */
export function Faixas() {
  return (
    <>
      <Faixa fundo="#FBDB91" tinta="#3B0716" destaque="#711427" titulo={["sua estante,", "sempre com você"]} texto="separe o que já leu, o que está lendo e o que quer ler. para começar, fotografe a sua estante ou traga a lista de outro app.">
        <div aria-hidden>
          <div className={c.prateleira}><Livros lista={CIMA} /><span className="ml-auto block"><GatoParado gato="passeio" largura={136} /></span></div>
          <div className={`${c.prateleira} mt-12`}><Livros lista={BAIXO} /><Livros lista={SOBRA} className="max-lg:hidden" /></div>
        </div>
      </Faixa>

      <Faixa invertida fundo="#ECAABB" tinta="#3B0716" destaque="#711427" titulo={["leia junto,", "sem spoiler"]} texto="escolha um livro com os amigos ou entre em um clube. cada pessoa lê no seu ritmo, e o que tem spoiler só abre quando você chega na página.">
        <div aria-hidden className="rounded-[26px] bg-[#FFFDF8] p-6 text-[#2B1420] shadow-[0_18px_40px_#7114272b]">
          <p className="text-[17px] font-semibold tracking-[-.02em]">leitura em grupo</p>
          <div className="mt-5 grid gap-4">
            {LEITORES.map(([letra, fundo, tinta, pct]) => (
              <div key={letra} className="flex items-center gap-3">
                <span className="grid size-9 flex-none place-items-center rounded-full font-accent text-[17px] italic" style={{ background: fundo, color: tinta }}>{letra}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1E4E2]"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: fundo }} /></span>
                <span className="w-9 text-right text-[13px] font-semibold tabular-nums">{pct}%</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-3 rounded-[16px] bg-[#FBE9ED] px-4 py-3.5 text-[13.5px] text-[#711427]">
            <span className="grid size-8 flex-none place-items-center rounded-full bg-[#711427] text-[14px] text-[#FBDB91]">★</span>
            <span><b className="block font-semibold">spoiler da pág. 212</b>abre quando você chegar lá</span>
          </div>
        </div>
      </Faixa>

      <Faixa fundo="#99BFE4" tinta="#1B2A47" destaque="#711427" titulo={["cada leitura", "vira lembrança"]} texto="guarde trechos e anotações no caderninho, decore com adesivos e junte selos pelo caminho.">
        <div aria-hidden className={c.selos}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {SELOS.map((s) => <img key={s} src={`/selos/v2/${s}.webp`} alt="" width={288} height={288} loading="lazy" />)}
        </div>
      </Faixa>

      <footer className={`${c.rodape} bg-[#711427] px-7 pt-16 text-center text-[#F6F0E5] lg:pt-24`}>
        <GatoParado gato="dormindo" largura={230} />
        <h2 className={`${c.titulo} mt-8`} style={{ color: "#F6F0E5" }}>o próximo livro <em className="font-accent text-[#FBDB91] italic">começa aqui</em></h2>
        <Link href="/criar-conta" className="mx-auto mt-7 flex h-[54px] w-full max-w-[334px] items-center justify-center rounded-pill bg-[#FBDB91] text-[15px] font-bold text-[#3B0716]">criar minha conta</Link>
        <nav aria-label="Rodapé" className="mt-10 flex flex-wrap justify-center gap-x-1 text-[14px] text-[#F6DFE3]">
          {[["/entrar/conta", "já tenho conta"], ["/instalar", "instalar"], ["/termos", "termos"], ["/privacidade", "privacidade"]].map(([href, nome]) => <Link key={href} href={href} className="inline-flex min-h-11 items-center px-1.5">{nome}</Link>)}
        </nav>
        <div aria-hidden className="mx-auto mt-6 max-w-[1052px] pb-[calc(env(safe-area-inset-bottom,0px)+20px)]"><span className={`${c.assinatura} bg-[#FBDB91]`} /></div>
      </footer>
    </>
  );
}
