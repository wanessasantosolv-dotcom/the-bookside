// O sino do fim é uma faixa de áudio: silêncio até a hora e então as notas. Como é um
// áudio tocando (igual a uma música), o celular segue com ele de tela travada e no modo
// silencioso, coisa que um aviso marcado no JavaScript não faz.
const TAXA = 8000;
const DURACAO = 6;
let audio: HTMLAudioElement | null = null;
let url = "";
let espera = 0; // segundos de silêncio antes do sino na faixa atual

export function gerarFaixa(segundos: number) {
  const mudo = Math.round(segundos * TAXA), total = mudo + DURACAO * TAXA;
  const bytes = new Uint8Array(44 + total).fill(128, 44);
  const v = new DataView(bytes.buffer);
  const texto = (p: number, s: string) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  texto(0, "RIFF"); v.setUint32(4, 36 + total, true); texto(8, "WAVEfmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, TAXA, true); v.setUint32(28, TAXA, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); texto(36, "data"); v.setUint32(40, total, true);
  // três vezes o mesmo arpejo (mi, sol sustenido, si)
  for (let vez = 0; vez < 3; vez++) [659.25, 830.61, 987.77].forEach((hz, n) => {
    const inicio = mudo + Math.round((vez * 1.6 + n * .28) * TAXA);
    for (let i = 0; i < TAXA && inicio + i < total; i++) {
      const t = i / TAXA, forca = Math.min(1, t / .02) * Math.exp(-t * 4);
      const p = 44 + inicio + i;
      bytes[p] = Math.max(0, Math.min(255, bytes[p] + Math.round(75 * forca * Math.sin(2 * Math.PI * hz * t))));
    }
  });
  return bytes;
}

/** Chamar dentro de um toque: o celular só deixa o áudio começar assim. */
export function ligarSino(segundos: number) {
  try {
    audio ??= new Audio();
    const antiga = url;
    espera = Math.max(0, segundos);
    url = URL.createObjectURL(new Blob([gerarFaixa(espera)], { type: "audio/wav" }));
    audio.src = url;
    if (antiga) URL.revokeObjectURL(antiga);
    void audio.play().catch(() => {});
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: "foco", artist: "the bookside" });
  } catch {}
}

/** Se o áudio parou (ligação, página recarregada) ou saiu do compasso, marca de novo. */
export function conferirSino(resta: number) {
  if (audio && url && (audio.ended || audio.currentTime > espera + .5)) return; // já tocou
  if (!audio || !url || audio.paused || Math.abs(espera - audio.currentTime - resta) > 3) ligarSino(resta);
}

export function desligarSino() {
  audio?.pause();
  audio?.removeAttribute("src");
  if (url) URL.revokeObjectURL(url);
  url = "";
}

// Com o "avisar com som" desligado: um sino simples, que não interrompe a música de
// outro app, mas que só é certo com o foco aberto na tela.
let leve: AudioContext | null = null;

/** Também dentro de um toque. */
export function prepararSinoLeve() {
  try {
    leve ??= new AudioContext();
    void leve.resume().catch(() => {});
  } catch {}
}

export function tocarSinoLeve() {
  const c = leve;
  if (!c) return;
  try {
    for (let vez = 0; vez < 3; vez++) [659.25, 830.61, 987.77].forEach((hz, n) => {
      const quando = c.currentTime + vez * 1.6 + n * .28, o = c.createOscillator(), g = c.createGain();
      o.frequency.value = hz; g.gain.setValueAtTime(0, quando);
      g.gain.linearRampToValueAtTime(.3, quando + .02); g.gain.exponentialRampToValueAtTime(.001, quando + 1);
      o.connect(g); g.connect(c.destination); o.start(quando); o.stop(quando + 1.1);
    });
  } catch {}
}
