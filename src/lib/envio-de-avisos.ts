import webpush from "web-push";

/** só no servidor: o envio de um aviso para um aparelho */
export type Inscricao = { endpoint: string; p256dh: string; auth: string };

const PUBLICA = "BAXC4XJprdXSJuIamqMjaU0PJijyoquJizGK6Z-cbIPYWBud3pXtaeKG6jSlsXW378LEXhNdRnTHJWVGwzr9ZNw";

/** devolve 0 quando deu certo, ou o código de erro do serviço do aparelho (Google, Apple, Microsoft) */
export async function enviarParaAparelho(i: Inscricao, mensagem: string, privada: string): Promise<number> {
  try {
    // sem a prioridade alta, o Android segura o aviso até a pessoa mexer no celular
    await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, mensagem, {
      TTL: 86400,
      urgency: "high",
      vapidDetails: { subject: "mailto:wanessasantosolv@gmail.com", publicKey: PUBLICA, privateKey: privada },
    });
    return 0;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode ?? 500;
    // só o serviço e o código: o endereço do aparelho não vai para o registro
    console.error("aviso recusado", new URL(i.endpoint).host, status);
    return status;
  }
}
