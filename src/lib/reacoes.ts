/** as reações do app: as mesmas no feed, no clube e nas leituras. o "♥" aparece vermelho. */
export const EMOJIS = ["♥", "😍", "🥹", "😂", "😭", "😮", "🤯", "🔥", "👏", "🫶", "👀", "😡", "🤔", "😴", "💔", "📚", "✨", "🫠"] as const;
export const mostrar = (e: string) => (e === "♥" ? "❤️" : e);
