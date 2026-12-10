"use client";
import { AppShell } from "@/components/AppShell";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { ConteudoDescobrir } from "@/components/descobrir/ConteudoDescobrir";
export default function DescobrirPage() { return <AppShell aba="descobrir"><CabecalhoInicial ativa="descobrir" /><ConteudoDescobrir /></AppShell>; }
