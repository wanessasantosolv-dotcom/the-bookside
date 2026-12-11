import { redirect } from "next/navigation";

/** o antigo "tudo pronto": agora é a tela de abrir o app */
export default function ProntoPage() {
  redirect("/bem-vinda/abrindo");
}
