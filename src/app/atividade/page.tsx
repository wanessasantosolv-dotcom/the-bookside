import { redirect } from "next/navigation";

/* O feed mora na comunidade; cada publicação continua em /atividade/[id]. */
export default function AtividadePage() {
  redirect("/comunidade");
}
