import { configuracaoSupabase } from "@/lib/homologacao";
import { groqJson } from "@/lib/ia-groq";
import { prazoDaIA } from "@/lib/prazo-ia";
/**
 * Indicações por IA (Google Gemini, plano grátis) no "descobrir".
 * A chave fica só na Vercel (GEMINI_API_KEY, sem NEXT_PUBLIC). Vão para o Google
 * títulos, autorias e sinais literários (notas, temas e sensações) — sem nome ou e-mail.
 * Só quem tem conta no app pode pedir, com limite por pessoa.
 */
export const maxDuration = 30;

const pedidos = new Map<string, number[]>();
const cache = new Map<string, { em: number; valor: unknown }>();

async function contaValida(req: Request) {
  const config = configuracaoSupabase();
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!config || !token) return false;
  const { url, chave } = config;
  const r = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: chave, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  return !!r?.ok;
}

const texto = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

const SISTEMA = `Você é uma livreira brasileira especializada em afinidade literária. Recebe obras queridas, notas, temas, sensações, obras rejeitadas e preferências. Compare atmosfera, estilo narrativo, ritmo, temas e experiência emocional, não apenas gênero. Recomende 12 obras reais com edição publicada em português no Brasil, não presentes na estante nem nas listas recebidas. Priorize 8 a 9 obras semelhantes aos favoritos, 2 a 3 por temas e no máximo 1 descoberta fora da zona de conforto. Não confunda edições ou autores. Não invente livros.
Responda só JSON: {"livros":[{"titulo":string,"autor":string,"motivo":string,"base":string,"categoria":"parecido"|"tema"|"descoberta"}]}.
"base" é o título exato de um livro querido recebido (sem autor/nota) se a ligação for concreta, senão vazio. "motivo" é uma frase natural e específica em português, até 135 caracteres, explicando a semelhança de tema, atmosfera ou estilo. Quando a base não existir, não afirme que a pessoa leu ou gostou de uma obra. Evite elogios genéricos e spoilers.`;

const modelos = () =>
  [
    process.env.GEMINI_MODEL,
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
  ].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);

export async function POST(req: Request) {
  const prazo = prazoDaIA();
  const chave = process.env.GEMINI_API_KEY ?? "";
  if (!chave && !process.env.GROQ_API_KEY) return Response.json({ semIA: true }, { status: 503 });
  if (!(await contaValida(req)))
    return Response.json({ erro: "entre na sua conta" }, { status: 401 });
  const quem = req.headers.get("authorization")?.slice(-24) ?? "anon";
  const agora = Date.now();
  const lista = (pedidos.get(quem) ?? []).filter((t) => agora - t < 36e5);
  if (lista.length >= 6)
    return Response.json(
      { erro: "muitos pedidos, tente daqui a pouco" },
      { status: 429 },
    );
  pedidos.set(quem, [...lista, agora]);

  const corpo = (await req.json().catch(() => ({}))) as {
    amados?: unknown;
    naoCurtiu?: unknown;
    tenho?: unknown;
    tipo?: unknown;
    generos?: unknown;
  };
  const listaDe = (v: unknown, n: number) =>
    (Array.isArray(v) ? v : [])
      .map((x) => texto(x, 300))
      .filter(Boolean)
      .slice(0, n);
  const amados = listaDe(corpo.amados, 15);
  const naoCurtiu = listaDe(corpo.naoCurtiu, 8);
  const tenho = listaDe(corpo.tenho, 60);
  const generos = listaDe(corpo.generos, 6);
  const tipo = texto(corpo.tipo, 60);
  const pergunta = [
    `Amou: ${amados.join("; ") || "(ainda não avaliou)"}`,
    `Não curtiu: ${naoCurtiu.join("; ") || "-"}`,
    `Gêneros que lê: ${generos.join(", ") || "-"}`,
    tipo ? `Tipo de leitor: ${tipo}` : "",
    `Já tem na estante (não indique): ${tenho.join("; ") || "-"}`,
  ]
    .filter(Boolean)
    .join("\n");
  const chaveCache = pergunta;
  const guardado = cache.get(chaveCache);
  if (guardado && agora - guardado.em < 6 * 36e5)
    return Response.json(guardado.valor);

  for (const modelo of chave ? modelos() : []) {
    const sinal = prazo.gemini();
    if (!sinal) break;
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": chave,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SISTEMA }] },
          contents: [{ role: "user", parts: [{ text: pergunta }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.9,
          },
        }),
        signal: sinal,
      },
    ).catch(() => null);
    if (!r) continue;
    if (r.status === 429) break; // sem cota no Gemini: tenta o Groq
    if (!r.ok) continue;
    const dados = (await r.json().catch(() => ({}))) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const bruto = (dados.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("");
    try {
      const json = JSON.parse(
        bruto.slice(bruto.indexOf("{"), bruto.lastIndexOf("}") + 1),
      ) as {
        livros?: { titulo?: unknown; autor?: unknown; motivo?: unknown; base?: unknown; categoria?: unknown }[];
      };
      const livros = (json.livros ?? [])
        .map((l) => ({
          titulo: texto(l.titulo, 160),
          autor: texto(l.autor, 120),
          motivo: texto(l.motivo, 135), base: texto(l.base, 160), categoria: texto(l.categoria, 20),
        }))
        .filter((l) => l.titulo && l.autor)
        .slice(0, 12);
      const valor = { livros };
      cache.set(chaveCache, { em: agora, valor });
      return Response.json(valor);
    } catch {
      continue;
    }
  }
  // reserva gratuita: Groq
  const bruto = await groqJson(SISTEMA, pergunta, 0.9, prazo.reserva());
  if (bruto) {
    try {
      const json = JSON.parse(bruto.slice(bruto.indexOf("{"), bruto.lastIndexOf("}") + 1)) as { livros?: { titulo?: unknown; autor?: unknown; motivo?: unknown; base?: unknown; categoria?: unknown }[] };
      const livros = (json.livros ?? [])
        .map((l) => ({ titulo: texto(l.titulo, 160), autor: texto(l.autor, 120), motivo: texto(l.motivo, 135), base: texto(l.base, 160), categoria: texto(l.categoria, 20) }))
        .filter((l) => l.titulo && l.autor)
        .slice(0, 12);
      if (livros.length) {
        const valor = { livros };
        cache.set(chaveCache, { em: agora, valor });
        return Response.json(valor);
      }
    } catch {
      /* sem resposta válida */
    }
  }
  return Response.json({ erro: "a IA não respondeu agora" }, { status: 502 });
}
