// um lo-fi próprio, desenhado no aparelho: nada para baixar e o laço emenda sem corte
const BPM = 72;
const BATIDA = 60 / BPM;
const COMPASSOS = 8;
const nota = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// Fmaj7, Em7, Dm7, Cmaj7: o baixo e as vozes do piano
const ACORDES = [
  { baixo: 41, vozes: [57, 60, 64, 67] },
  { baixo: 40, vozes: [55, 59, 62, 66] },
  { baixo: 38, vozes: [53, 57, 60, 64] },
  { baixo: 36, vozes: [52, 55, 59, 62] },
];
// a melodiazinha: [tempo do laço em batidas, nota midi]
const MELODIA = [[2.5, 76], [3, 72], [6.5, 74], [7, 71], [10.5, 72], [11.5, 69], [14, 71], [18.5, 76], [19, 79], [19.5, 76], [22.5, 74], [26.5, 72], [27, 76], [30, 71], [31, 67]];

export function gerarLofi(taxa: number) {
  const total = Math.round(COMPASSOS * 4 * BATIDA * taxa);
  const saida = new Float32Array(total);
  // sorteio com semente: a música sai sempre igual
  let semente = 7;
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;

  // o que passa do fim volta para o começo, então o laço não estala
  const somar = (inicio: number, dura: number, onda: (t: number) => number) => {
    const i0 = Math.round(inicio * BATIDA * taxa), n = Math.round(dura * taxa), saidaSuave = Math.min(n, taxa * .03);
    for (let i = 0; i < n; i++) saida[(i0 + i) % total] += onda(i / taxa) * Math.min(1, (n - i) / saidaSuave);
  };
  const piano = (inicio: number, midi: number, volume: number, dura: number) => {
    const f = 2 * Math.PI * nota(midi);
    somar(inicio, dura, (t) => {
      const fase = f * t + .35 * Math.sin(2 * Math.PI * 4.6 * t); // a fita balançando
      return volume * Math.min(1, t / .012) * Math.exp(-t * 1.5) * (Math.sin(fase) + .28 * Math.sin(2 * fase) * Math.exp(-t * 3) + .1 * Math.sin(3 * fase) * Math.exp(-t * 6));
    });
  };

  for (let c = 0; c < COMPASSOS; c++) {
    const { baixo, vozes } = ACORDES[c % ACORDES.length];
    const b = c * 4;
    vozes.forEach((v, i) => piano(b + i * .045, v, .075, 3.2));
    vozes.forEach((v, i) => piano(b + 2.5 + i * .03, v, .04, 1.6));
    for (const [quando, dura] of [[0, 1.4], [2.5, .9]]) {
      const f = 2 * Math.PI * nota(baixo);
      somar(b + quando, dura, (t) => .2 * Math.min(1, t / .02) * Math.exp(-t * 2) * (Math.sin(f * t) + .35 * Math.sin(2 * f * t)));
    }
    // bumbo no 1 e no "e" do 3, caixa de vassourinha no 2 e no 4, chimbal com balanço
    for (const q of [0, 2.5]) somar(b + q, .22, (t) => .38 * Math.exp(-t * 18) * Math.sin(2 * Math.PI * (52 * t + 4 * (1 - Math.exp(-t * 28)))));
    for (const q of [1, 3]) {
      let antes = 0;
      somar(b + q, .2, (t) => { const r = sorte() * 2 - 1, v = r - antes * .6; antes = r; return .085 * Math.exp(-t * 22) * v + .05 * Math.exp(-t * 30) * Math.sin(2 * Math.PI * 190 * t); });
    }
    for (let h = 0; h < 8; h++) {
      let antes = 0;
      somar(b + h * .5 + (h % 2 ? .09 : 0), .06, (t) => { const r = sorte() * 2 - 1, v = r - antes; antes = r; return (h % 2 ? .02 : .032) * Math.exp(-t * 75) * v; });
    }
  }
  for (const [quando, midi] of MELODIA) piano(quando, midi, .07, 1.8);

  // chiado e estalinhos de vinil
  let chiado = 0, estalo = 0;
  for (let i = 0; i < total; i++) {
    const r = sorte() * 2 - 1;
    chiado = (chiado + .12 * r) / 1.12;
    if (sorte() < .00012) estalo = .12 * sorte();
    estalo *= .985;
    saida[i] = Math.tanh(1.15 * (saida[i] + chiado * .018 + r * estalo));
  }
  return saida;
}
