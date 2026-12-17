"use client";

import { Titulo } from "@/components/ui/Titulo";
import { Voltar } from "@/components/Voltar";
import { TelaApp } from "@/components/AppShell";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";
import { EscolhaDeCor } from "@/components/listas/EscolhaDeCor";
import { Pilha } from "@/components/listas/Pecas";
import { corDoTom, fundoDoTom } from "@/lib/cores-de-lista";

const COR_PADRAO = "#692536";
const rotulo =
  "mb-1.5 block text-[10px] leading-[14px] font-semibold tracking-[.12em] text-bordo uppercase";

export default function NovaEstantePage() {
  const router = useRouter();
  const criarEstante = usePerfil((s) => s.criarEstante);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [publica, setPublica] = useState(false);
  const [tom, setTom] = useState("rosa");

  return (
    <TelaApp aba="listas">
      <header className="flex items-center justify-between px-6 pt-2">
        <Voltar
          padrao="/listas?ver=suas"
          rotulo="listas"
          className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
        />
        <span className="eyebrow !text-[10px] text-cinza">nova lista</span>
      </header>
      <div className="animate-subir px-6 pt-4">
        <Titulo nivel="tela">
          crie uma lista
        </Titulo>
        <p className="mt-2 text-[14px] text-cinza">
          pra organizar do seu jeito — &quot;favoritos de{" "}
          {new Date().getFullYear()}&quot;, &quot;pra chorar&quot;, o que
          quiser.
        </p>
      </div>

      <div className="flex-1 px-6 pt-7">
        <div className="animate-subir rounded-md border border-linha bg-creme-quente px-[18px] py-5 [animation-delay:.12s]">
          <label className="block">
            <span className={rotulo}>nome da lista</span>
            <input
              value={nome}
              maxLength={40}
              placeholder="ex: pra reler"
              onChange={(e) => setNome(e.target.value)}
              className="h-[46px] w-full rounded-xl border border-linha bg-creme-quente px-4 text-[16px] outline-none placeholder:text-cinza/70 focus:border-bordo"
            />
          </label>

          <label className="mt-[18px] block">
            <span className={rotulo}>descrição (opcional)</span>
            <textarea
              value={descricao}
              maxLength={160}
              rows={2}
              placeholder="ex: livros tranquilos, contemplativos e acolhedores"
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full resize-none rounded-xl border border-linha bg-creme-quente px-4 py-2.5 text-[16px] outline-none placeholder:text-cinza/70 focus:border-bordo"
            />
            <span className="mt-1 block text-[11px] text-cinza">ajuda a sugerir livros que combinam com a lista.</span>
          </label>

          <div className="mt-[18px]">
            <span className={rotulo}>cor da lista</span>
            <div className="-mt-1 mb-2 flex items-center gap-3 rounded-[18px] p-3 transition-colors" style={{ background: fundoDoTom(tom) }}>
              <Pilha livros={[]} largura={34} />
              <span className="min-w-0 truncate font-revista text-[18px]">{nome.trim() || "sua lista"}</span>
            </div>
            <EscolhaDeCor valor={tom} onMudar={setTom} />
          </div>

          <fieldset className="mt-[18px]">
            <legend className={rotulo}>visibilidade</legend>
            <div className="mt-1 flex gap-2">
              {[
                { v: false, t: "privada" },
                { v: true, t: "pública" },
              ].map((o) => (
                <label
                  key={o.t}
                  className={`flex h-11 cursor-pointer items-center rounded-pill border px-[13px] text-xs font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bordo ${
                    publica === o.v
                      ? "border-bordo bg-bordo text-creme"
                      : "border-bege bg-creme-quente"
                  }`}
                >
                  <input
                    type="radio"
                    name="vis"
                    className="sr-only"
                    checked={publica === o.v}
                    onChange={() => setPublica(o.v)}
                  />
                  {o.t}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <footer className="sticky bottom-0 px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
        <Botao
          disabled={!nome.trim()}
          onClick={() => {
            const id = criarEstante({ nome: nome.trim(), cor: corDoTom(tom) ?? COR_PADRAO, tom, publica, ...(descricao.trim() ? { descricao: descricao.trim() } : {}) });
            router.push(`/estantes/${id}`);
          }}
        >
          criar lista
        </Botao>
      </footer>
    </TelaApp>
  );
}
