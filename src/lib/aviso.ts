/** aviso curto que sobe de baixo e some sozinho, igual no app inteiro */
let espera: ReturnType<typeof setTimeout> | undefined;

export function avisar(texto: string) {
  if (typeof document === "undefined") return;
  document.querySelectorAll(".aviso-app").forEach((a) => a.remove());
  clearTimeout(espera);
  const a = document.createElement("div");
  a.className = "aviso-app";
  a.setAttribute("role", "status");
  a.textContent = `✓ ${texto}`;
  document.body.appendChild(a);
  espera = setTimeout(() => {
    a.classList.add("sai");
    setTimeout(() => a.remove(), 260);
  }, 2200);
}
