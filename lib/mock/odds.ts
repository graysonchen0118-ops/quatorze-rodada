import type { Odds } from "../tipos";
import { semente } from "../rng";

type Tri = [number, number, number];

// Visão do mercado (sem margem) para cada partida, como a API devolveu na coleta de sexta.
export const MERCADO_SEXTA: Record<string, Tri | null> = {
  p01: [0.7, 0.19, 0.11],
  p02: [0.52, 0.27, 0.21],
  p03: [0.54, 0.26, 0.2],
  p04: [0.44, 0.29, 0.27],
  p05: [0.5, 0.31, 0.19],
  p06: [0.45, 0.28, 0.27],
  p07: null,
  p08: [0.55, 0.25, 0.2],
  p09: [0.55, 0.24, 0.21],
  p10: [0.54, 0.25, 0.21],
  p11: [0.49, 0.23, 0.28],
  p12: [0.62, 0.21, 0.17],
  p13: [0.66, 0.2, 0.14],
  p14: [0.4, 0.245, 0.355],
  p15: [0.47, 0.29, 0.24],
  p16: [0.33, 0.3, 0.37],
  p17: [0.5, 0.28, 0.22],
  p18: [0.6, 0.22, 0.18],
  p19: [0.68, 0.18, 0.14],
  p20: [0.45, 0.29, 0.26],
  p21: [0.38, 0.28, 0.34],
  p22: [0.5, 0.24, 0.26],
  p23: [0.46, 0.26, 0.28],
  p24: [0.42, 0.3, 0.28],
};

// O que muda quando a coleta é refeita: só o clássico paulista mexe (desfalque no Grêmio).
export const MERCADO_AGORA: Record<string, Tri | null> = { ...MERCADO_SEXTA, p04: [0.51, 0.28, 0.21], p12: [0.61, 0.21, 0.18], p08: [0.56, 0.24, 0.2] };

export function geraOdds(partidaId: string, mercado: Tri | null, nCasas: number, idadeMin: number, rodada: string): Odds | null {
  if (!mercado) return null;
  const rnd = semente(partidaId + rodada);
  const casas = [];
  for (let i = 0; i < nCasas; i++) {
    const margem = 0.045 + rnd() * 0.035;
    const o = mercado.map((p) => {
      const r = 0.985 + rnd() * 0.03;
      return Math.round((1 / (p * (1 + margem) * r)) * 100) / 100;
    }) as Tri;
    casas.push({ nome: `Casa ${i + 1}`, o });
  }
  return { casas, idadeMin };
}
