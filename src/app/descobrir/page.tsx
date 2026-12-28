"use client";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { ConteudoDescobrir } from "@/components/descobrir/ConteudoDescobrir";
export default function DescobrirPage() { return <AppShell aba="descobrir"><CabecalhoInicial ativa="descobrir" /><Suspense><ConteudoDescobrir /></Suspense></AppShell>; }
