"use client";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { JornadaEmFaixas } from "@/components/numeros/jornada/JornadaEmFaixas";
export default function JornadaPage(){return <AppShell aba="jornada"><div className="mx-auto w-full max-w-[1040px] px-5 pt-4 lg:px-8"><Link href="/desafios" className="flex min-h-11 items-center justify-between rounded-xl border border-linha px-4 font-sans text-sm font-semibold text-bordo">desafios e conquistas <span aria-hidden>→</span></Link></div><JornadaEmFaixas/></AppShell>}
