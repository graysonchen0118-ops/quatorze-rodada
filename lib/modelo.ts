import type { Analise, Confianca, Liga, Odds, Sinal, Time } from "./tipos";

const MAXG = 8;
const RHO = -0.1;

function fat(n: number) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}
const poisson = (k: number, l: number) => (Math.exp(-l) * Math.pow(l, k)) / fat(k);

/** correção de Dixon-Coles: placares baixos (0-0, 1-0, 0-1, 1-1) */
function tau(x: number, y: number, lh: number, la: number) {
  if (x === 0 && y === 0) return 1 - lh * la * RHO;
  if (x === 0 && y === 1) return 1 + lh * RHO;
  if (x === 1 && y === 0) return 1 + la * RHO;
  if (x === 1 && y === 1) return 1 - RHO;
  return 1;
}

/** encolhe a força em direção à média da liga quando há poucos jogos */
const encolhe = (v: number, n: number, k = 8) => (v * n + k) / (n + k);

export function lambdas(m: Time, v: Time, L: Liga): [number, number] {
  const mistura = (gols: number, xg: number | null) => (xg == null ? gols : gols * 0.55 + xg * 0.45);
  const nm = m.jogos / 2;
  const nv = v.jogos / 2;
  const atkM = encolhe(mistura(m.gfCasa, m.xgPro) / L.mediaCasa, nm);
  const defV = encolhe(mistura(v.gsFora, v.xgContra) / L.mediaCasa, nv);
  const atkV = encolhe(mistura(v.gfFora, v.xgPro) / L.mediaFora, nv);
  const defM = encolhe(mistura(m.gsCasa, m.xgContra) / L.mediaFora, nm);
  return [L.mediaCasa * atkM * defV, L.mediaFora * atkV * defM];
}

export function matrizPlacar(lh: number, la: number) {
  const m: number[][] = [];
  let tot = 0;
  for (let x = 0; x <= MAXG; x++) {
    m.push([]);
    for (let y = 0; y <= MAXG; y++) {
      const p = poisson(x, lh) * poisson(y, la) * tau(x, y, lh, la);
      m[x].push(p);
      tot += p;
    }
  }
  return m.map((l) => l.map((p) => p / tot));
}

export function eloProb(m: Time, v: Time): [number, number, number] {
  const dr = m.elo + 65 - v.elo;
  const e = 1 / (1 + Math.pow(10, -dr / 400));
  const px = Math.max(0.17, 0.29 - 0.16 * Math.abs(2 * e - 1));
  const p1 = Math.max(0.03, e - px / 2);
  const p2 = Math.max(0.03, 1 - e - px / 2);
  const s = p1 + px + p2;
  return [p1 / s, px / s, p2 / s];
}

/** tira a margem da casa: probabilidade implícita normalizada, média entre as casas */
export function semMargem(o: Odds): { p: [number, number, number]; margem: number } {
  let a = 0, b = 0, c = 0, mg = 0;
  for (const k of o.casas) {
    const i = k.o.map((x) => 1 / x);
    const s = i[0] + i[1] + i[2];
    a += i[0] / s;
    b += i[1] / s;
    c += i[2] / s;
    mg += s - 1;
  }
  const n = o.casas.length;
  return { p: [a / n, b / n, c / n], margem: mg / n };
}

export const ODD_VELHA_MIN = 24 * 60;

export function analisa(m: Time, v: Time, L: Liga, odds: Odds | null): Analise {
  const [lh, la] = lambdas(m, v, L);
  const mat = matrizPlacar(lh, la);
  let p1 = 0, px = 0, p2 = 0, best = 0, placar = "1-0";
  mat.forEach((l, x) =>
    l.forEach((p, y) => {
      if (x > y) p1 += p;
      else if (x === y) px += p;
      else p2 += p;
      if (p > best) {
        best = p;
        placar = `${x}-${y}`;
      }
    }),
  );
  const pois: [number, number, number] = [p1, px, p2];
  const elo = eloProb(m, v);
  const poucos = Math.min(m.jogos, v.jogos) < 40;
  const pesoElo = poucos ? 0.45 : 0.25;
  const p = pois.map((x, i) => x * (1 - pesoElo) + elo[i] * pesoElo) as [number, number, number];

  const motivos: string[] = [];
  let nEff = Math.min(m.jogos, v.jogos);
  if (L.temXg) {
    nEff *= 2;
    motivos.push("xG dos dois times na base");
  } else motivos.push("sem xG nesta liga: o modelo usa só gols");
  if (poucos) motivos.push(`${m.jogos < v.jogos ? m.nome : v.nome} tem poucos jogos nesta divisão`);
  const mercadoInfo = odds ? semMargem(odds) : null;
  if (odds) {
    nEff += odds.casas.length * 4;
    motivos.push(`odds de ${odds.casas.length} casas para comparar`);
  } else motivos.push("sem odds de mercado para comparar");
  const pmax = Math.max(...p);
  const faixa = 1.96 * Math.sqrt((pmax * (1 - pmax)) / nEff) * 100;
  const confianca: Confianca = faixa <= 9 ? "alta" : faixa <= 11.5 ? "media" : "baixa";

  let sinal: Sinal;
  if (!odds || !mercadoInfo) sinal = { tipo: "sem-odds", col: null, dif: 0, texto: "Sem odds: só o modelo" };
  else if (odds.idadeMin > ODD_VELHA_MIN) sinal = { tipo: "suspenso", col: null, dif: 0, texto: "Odd velha: comparação suspensa" };
  else {
    const mk = mercadoInfo.p;
    const difs = p.map((x, i) => x - mk[i]);
    const fav = mk.indexOf(Math.max(...mk)) as 0 | 1 | 2;
    let col = 0 as 0 | 1 | 2;
    difs.forEach((d, i) => {
      if (d > difs[col]) col = i as 0 | 1 | 2;
    });
    const nomes = ["no 1", "no meio", "no 2"];
    if (difs[fav] <= -0.05) sinal = { tipo: "zebra", col: fav, dif: difs[fav], texto: "Risco de zebra: favorito caro" };
    else if (difs[col] >= 0.04) sinal = { tipo: "valor", col, dif: difs[col], texto: `Valor ${nomes[col]}` };
    else sinal = { tipo: "neutro", col: null, dif: difs[col], texto: "Em linha com o mercado" };
  }
  return { p, poisson: pois, elo, pesoElo, lambdas: [lh, la], matriz: mat.slice(0, 6).map((l) => l.slice(0, 6)), placar, faixa, confianca, motivos, mercado: mercadoInfo?.p ?? null, margem: mercadoInfo?.margem ?? null, sinal };
}
