import { redirect } from "next/navigation";

/* A procura de pessoas mora na busca. */
export default function PessoasPage() {
  redirect("/buscar?ver=pessoas");
}
