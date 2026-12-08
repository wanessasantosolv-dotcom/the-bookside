import { redirect } from "next/navigation";

/** o caderno saiu do app; o link antigo leva à jornada */
export default function CadernoAntigo() {
  redirect("/numeros");
}
