"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LeituraCompleta } from "@/components/clube/LeituraCompleta";
function LeituraSelecionada(){const q=useSearchParams();return <LeituraCompleta livroId={q.get("livro")}/>}
export default function LeituraPage(){return <Suspense fallback={null}><LeituraSelecionada/></Suspense>}
