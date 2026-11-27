/* Otimizador de volantes da rodada.
   Calcula a chance de cada uma das 3^14 combinações de resultados e monta volantes
   que não repetem combinação, comparando com o melhor volante único possível. */
"use strict";

const G = 14;
const TOTAL = 4782969;
const PRECO = 2;
const MAXAP = 864;
const POW = [];
for (let i = 0, v = 1; i <= G; i++, v *= 3) POW.push(v);

let P = null;
let probs = null;
let topIdx = null;
let topCum = null;
const cobre = new Uint8Array(TOTAL);
const marca = new Uint16Array(TOTAL);
let selo = 0;

const pc = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);

function enumera(Pin) {
  P = Pin;
  cacheFrente = new Map();
  const t0 = performance.now();
  let arr = new Float32Array(1);
  arr[0] = 1;
  let len = 1;
  for (let g = 0; g < G; g++) {
    const nx = new Float32Array(len * 3);
    for (let o = 0; o < 3; o++) {
      const p = P[g][o];
      const off = o * len;
      for (let i = 0; i < len; i++) nx[off + i] = arr[i] * p;
    }
    arr = nx;
    len *= 3;
  }
  probs = arr;
  // as combinações mais prováveis, por histograma (sem ordenar os 4,8 milhões)
  let max = 0;
  let min = 1;
  for (let i = 0; i < TOTAL; i++) {
    const v = probs[i];
    if (v > max) max = v;
    if (v < min) min = v;
  }
  const BINS = 40000;
  const hist = new Uint32Array(BINS + 1);
  for (let i = 0; i < TOTAL; i++) hist[Math.floor((probs[i] / max) * BINS)]++;
  const N = 6000;
  let acc = 0;
  let b = BINS;
  for (; b >= 0; b--) {
    acc += hist[b];
    if (acc >= N) break;
  }
  const lim = (b / BINS) * max;
  const idx = [];
  for (let i = 0; i < TOTAL; i++) if (probs[i] >= lim) idx.push(i);
  idx.sort((x, y) => probs[y] - probs[x]);
  topIdx = idx;
  topCum = new Float64Array(idx.length + 1);
  for (let j = 0; j < idx.length; j++) topCum[j + 1] = topCum[j] + probs[idx[j]];
  return { ms: performance.now() - t0, maisProvavel: max, menosProvavel: min };
}

function percorre(s, gFix, oFix, fn) {
  const opts = [];
  for (let g = 0; g < G; g++) {
    const l = [];
    if (g === gFix) l.push(oFix * POW[g]);
    else for (let o = 0; o < 3; o++) if (s[g] & (1 << o)) l.push(o * POW[g]);
    opts.push(l);
  }
  const rec = (g, base) => {
    if (g === G) {
      fn(base);
      return;
    }
    const l = opts[g];
    for (let i = 0; i < l.length; i++) rec(g + 1, base + l[i]);
  };
  rec(0, 0);
}

function massaRet(s) {
  let m = 1;
  for (let g = 0; g < G; g++) {
    let t = 0;
    for (let o = 0; o < 3; o++) if (s[g] & (1 << o)) t += P[g][o];
    m *= t;
  }
  return m;
}

function apostasDe(s) {
  let t = 1;
  for (let g = 0; g < G; g++) t *= pc(s[g]);
  return t;
}

const ordemJogo = (g) => [0, 1, 2].sort((x, y) => P[g][y] - P[g][x]);

/* Melhor volante único: para cada quantidade de duplos e triplos, a escolha exata por programação dinâmica. */
function unicoPorTamanho(d, t) {
  const NEG = -1e18;
  let dp = [];
  for (let a = 0; a <= d; a++) {
    dp.push([]);
    for (let b = 0; b <= t; b++) dp[a].push({ v: NEG, esc: null });
  }
  dp[0][0] = { v: 0, esc: [] };
  for (let g = 0; g < G; g++) {
    const ord = ordemJogo(g);
    const s1 = Math.log(P[g][ord[0]]);
    const s2 = Math.log(P[g][ord[0]] + P[g][ord[1]]);
    const nd = [];
    for (let a = 0; a <= d; a++) {
      nd.push([]);
      for (let b = 0; b <= t; b++) nd[a].push({ v: NEG, esc: null });
    }
    for (let a = 0; a <= d; a++)
      for (let b = 0; b <= t; b++) {
        const cur = dp[a][b];
        if (cur.v === NEG) continue;
        const tenta = (na, nb, val, mask) => {
          if (na > d || nb > t) return;
          if (val > nd[na][nb].v) nd[na][nb] = { v: val, esc: cur.esc.concat([mask]) };
        };
        tenta(a, b, cur.v + s1, 1 << ord[0]);
        tenta(a + 1, b, cur.v + s2, (1 << ord[0]) | (1 << ord[1]));
        tenta(a, b + 1, cur.v, 7);
      }
    dp = nd;
  }
  const fim = dp[d][t];
  if (fim.v === NEG) return null;
  return { sets: fim.esc, apostas: Math.pow(2, d) * Math.pow(3, t), p14: Math.exp(fim.v), duplos: d, triplos: t };
}

let curvaUnico = null;
function montaCurvaUnico() {
  const todos = [];
  for (let d = 0; d <= 14; d++)
    for (let t = 0; t + d <= 14; t++) {
      const ap = Math.pow(2, d) * Math.pow(3, t);
      if (ap > MAXAP || ap < 2) continue;
      const u = unicoPorTamanho(d, t);
      if (u) todos.push(u);
    }
  todos.sort((a, b) => a.apostas - b.apostas || b.p14 - a.p14);
  const par = [];
  let best = 0;
  for (const u of todos)
    if (u.p14 > best) {
      par.push(u);
      best = u.p14;
    }
  curvaUnico = par;
}

function melhorUnico(orcamento) {
  const maxAp = Math.min(MAXAP, Math.floor(orcamento / PRECO));
  let melhor = null;
  for (const u of curvaUnico) if (u.apostas <= maxAp) melhor = u;
  return melhor;
}

/* Divisão por jogo-pivô: cada folha é um volante; o dinheiro é distribuído entre as folhas de forma exata. */
function frente(folha) {
  let fixAp = 1;
  let fixLog = 0;
  const livres = [];
  for (let g = 0; g < G; g++) {
    if (folha.livre[g]) livres.push(g);
    else {
      fixAp *= pc(folha.m[g]);
      let s = 0;
      for (let o = 0; o < 3; o++) if (folha.m[g] & (1 << o)) s += P[g][o];
      fixLog += Math.log(s);
    }
  }
  let dp = new Map();
  dp.set("0,0", { d: 0, t: 0, v: 0, esc: [] });
  for (const g of livres) {
    const ord = ordemJogo(g);
    const op = [
      [1 << ord[0], Math.log(P[g][ord[0]]), 0, 0],
      [(1 << ord[0]) | (1 << ord[1]), Math.log(P[g][ord[0]] + P[g][ord[1]]), 1, 0],
      [7, 0, 0, 1],
    ];
    const nd = new Map();
    for (const s of dp.values())
      for (const [mask, lg, dd, tt] of op) {
        const d = s.d + dd;
        const t = s.t + tt;
        const ap = fixAp * Math.pow(2, d) * Math.pow(3, t);
        if (ap > MAXAP) continue;
        const k = d + "," + t;
        const v = s.v + lg;
        const cur = nd.get(k);
        if (!cur || v > cur.v) nd.set(k, { d, t, v, esc: s.esc.concat([[g, mask]]) });
      }
    dp = nd;
  }
  const ops = [];
  for (const s of dp.values()) {
    const ap = fixAp * Math.pow(2, s.d) * Math.pow(3, s.t);
    if (ap < 2) continue;
    const sets = Array.from(folha.m);
    for (const [g, mask] of s.esc) sets[g] = mask;
    ops.push({ ap, m: Math.exp(s.v + fixLog), sets });
  }
  ops.sort((a, b) => a.ap - b.ap || b.m - a.m);
  const par = [];
  let best = 0;
  for (const o of ops)
    if (o.m > best + 1e-15) {
      par.push(o);
      best = o.m;
    }
  return par;
}

function aloca(fronts, maxAp) {
  const tabs = [];
  let dp = new Float64Array(maxAp + 1);
  for (let i = 0; i < fronts.length; i++) {
    const nd = new Float64Array(dp);
    const ch = new Int16Array(maxAp + 1).fill(-1);
    const f = fronts[i];
    for (let b = 0; b <= maxAp; b++)
      for (let k = 0; k < f.length; k++) {
        const a = f[k].ap;
        if (a > b) break;
        const v = dp[b - a] + f[k].m;
        if (v > nd[b]) {
          nd[b] = v;
          ch[b] = k;
        }
      }
    tabs.push(ch);
    dp = nd;
  }
  let bestB = 0;
  for (let x = 0; x <= maxAp; x++) if (dp[x] > dp[bestB] + 1e-18) bestB = x;
  let b = bestB;
  const pick = new Array(fronts.length).fill(-1);
  for (let i = fronts.length - 1; i >= 0; i--) {
    const k = tabs[i][b];
    pick[i] = k;
    if (k >= 0) b -= fronts[i][k].ap;
  }
  return { total: dp[bestB], pick, usado: bestB };
}

const lagr = (front, lam) => {
  let v = 0;
  for (const o of front) {
    const x = o.m - lam * o.ap;
    if (x > v) v = x;
  }
  return v;
};

function lambdaPara(fronts, maxAp) {
  let lo = 0;
  let hi = 1;
  for (let it = 0; it < 50; it++) {
    const mid = (lo + hi) / 2;
    let ap = 0;
    for (const f of fronts) {
      let bv = 0;
      let ba = 0;
      for (const o of f) {
        const x = o.m - mid * o.ap;
        if (x > bv) {
          bv = x;
          ba = o.ap;
        }
      }
      ap += ba;
    }
    if (ap > maxAp) lo = mid;
    else hi = mid;
  }
  return hi;
}

let cacheFrente = new Map();
function frenteC(f) {
  const k = f.m.join("") + "|" + f.livre.map((b) => (b ? 1 : 0)).join("");
  let v = cacheFrente.get(k);
  if (!v) {
    v = frente(f);
    cacheFrente.set(k, v);
  }
  return v;
}

function arvore(orcamento, K) {
  const maxAp = Math.floor(orcamento / PRECO);
  let folhas = [{ m: new Array(G).fill(7), livre: new Array(G).fill(true) }];
  let fr = folhas.map(frenteC);
  let atual = aloca(fr, maxAp);
  while (folhas.length < K) {
    const lam = lambdaPara(fr, maxAp);
    const cands = [];
    folhas.forEach((f, i) => {
      const base = lagr(fr[i], lam);
      for (let g = 0; g < G; g++) {
        if (!f.livre[g]) continue;
        const ord = ordemJogo(g);
        const tipos = [
          [1 << ord[0], 1 << ord[1], 1 << ord[2]],
          [1 << ord[0], (1 << ord[1]) | (1 << ord[2])],
          [(1 << ord[0]) | (1 << ord[1]), 1 << ord[2]],
        ];
        for (const tp of tipos) {
          if (folhas.length - 1 + tp.length > K) continue;
          const filhos = tp.map((mask) => {
            const m = f.m.slice();
            m[g] = mask;
            const l = f.livre.slice();
            l[g] = false;
            return { m, livre: l };
          });
          const ff = filhos.map(frenteC);
          const ganho = ff.reduce((s, x) => s + lagr(x, lam), 0) - base;
          cands.push({ i, filhos, ff, ganho });
        }
      }
    });
    cands.sort((a, b) => b.ganho - a.ganho);
    let melhor = null;
    for (const c of cands.slice(0, 6)) {
      const nf = fr.slice(0, c.i).concat(c.ff, fr.slice(c.i + 1));
      const r = aloca(nf, maxAp);
      if (!melhor || r.total > melhor.r.total) melhor = { c, r, nf };
    }
    if (!melhor || melhor.r.total <= atual.total * (1 + 1e-6)) break;
    folhas = folhas.slice(0, melhor.c.i).concat(melhor.c.filhos, folhas.slice(melhor.c.i + 1));
    fr = melhor.nf;
    atual = melhor.r;
  }
  const vols = [];
  atual.pick.forEach((k, i) => {
    if (k >= 0) vols.push({ sets: fr[i][k].sets, apostas: fr[i][k].ap });
  });
  return { vols, p14: atual.total, custo: atual.usado * PRECO };
}

function idxParaSets(ix) {
  const s = new Array(G);
  for (let g = 0; g < G; g++) s[g] = 1 << (Math.floor(ix / POW[g]) % 3);
  return s;
}

function disjunto(s, vols) {
  for (let i = 0; i < vols.length; i++) {
    let sep = false;
    for (let g = 0; g < G; g++)
      if ((s[g] & vols[i].sets[g]) === 0) {
        sep = true;
        break;
      }
    if (!sep) return false;
  }
  return true;
}

/* Guloso: abre ou amplia o volante que compra mais chance nova por real, sem cruzar volantes. */
function guloso(orcamento, K) {
  cobre.fill(0);
  const vols = [];
  let custo = 0;
  let massa = 0;
  let ponteiro = 0;
  for (let passo = 0; passo < 4000; passo++) {
    const resto = orcamento - custo;
    let melhor = null;
    if (vols.length < K && resto >= 2 * PRECO) {
      while (ponteiro < topIdx.length && cobre[topIdx[ponteiro]]) ponteiro++;
      if (ponteiro < topIdx.length) {
        const sem = topIdx[ponteiro];
        const s0 = idxParaSets(sem);
        for (let g = 0; g < G; g++)
          for (let o = 0; o < 3; o++) {
            if (s0[g] & (1 << o)) continue;
            const viz = sem + (o - (Math.floor(sem / POW[g]) % 3)) * POW[g];
            if (cobre[viz]) continue;
            const ns = s0.slice();
            ns[g] |= 1 << o;
            if (!disjunto(ns, vols)) continue;
            const dm = probs[sem] + probs[viz];
            const r = dm / (2 * PRECO);
            if (!melhor || r > melhor.r) melhor = { tipo: "novo", sets: ns, dm, dc: 2 * PRECO, r };
          }
      }
    }
    for (let v = 0; v < vols.length; v++) {
      const sv = vols[v].sets;
      const tam = vols[v].apostas;
      for (let g = 0; g < G; g++) {
        const c = pc(sv[g]);
        for (let o = 0; o < 3; o++) {
          if (sv[g] & (1 << o)) continue;
          const novas = tam / c;
          const dc = novas * PRECO;
          if (tam + novas > MAXAP || dc > resto) continue;
          let dm = 0;
          let bate = false;
          percorre(sv, g, o, (ix) => {
            if (cobre[ix]) bate = true;
            dm += probs[ix];
          });
          if (bate) continue;
          const r = dm / dc;
          if (!melhor || r > melhor.r) melhor = { tipo: "amplia", v, g, o, dm, dc, r };
        }
      }
    }
    if (!melhor) break;
    if (melhor.tipo === "novo") {
      vols.push({ sets: melhor.sets, apostas: 2 });
      percorre(melhor.sets, -1, 0, (ix) => (cobre[ix] = 1));
    } else {
      const vv = vols[melhor.v];
      percorre(vv.sets, melhor.g, melhor.o, (ix) => (cobre[ix] = 1));
      vv.sets = vv.sets.slice();
      vv.sets[melhor.g] |= 1 << melhor.o;
      vv.apostas = apostasDe(vv.sets);
    }
    custo += melhor.dc;
    massa += melhor.dm;
  }
  return { vols, p14: massa, custo };
}

/* Chance de 13 ou 14: cada combinação coberta e as 28 que diferem dela em um jogo. */
function chance13(listaSets) {
  selo++;
  if (selo > 65000) {
    marca.fill(0);
    selo = 1;
  }
  let tot = 0;
  for (const s of listaSets)
    percorre(s, -1, 0, (ix) => {
      if (marca[ix] !== selo) {
        marca[ix] = selo;
        tot += probs[ix];
      }
      for (let g = 0; g < G; g++) {
        const d = Math.floor(ix / POW[g]) % 3;
        for (let o = 0; o < 3; o++) {
          if (o === d) continue;
          const j = ix + (o - d) * POW[g];
          if (marca[j] !== selo) {
            marca[j] = selo;
            tot += probs[j];
          }
        }
      }
    });
  return tot;
}

const teorico = (orcamento) => topCum[Math.min(topIdx.length, Math.floor(orcamento / PRECO))];

function descreve(sets) {
  let d = 0;
  let t = 0;
  for (const m of sets) {
    const c = pc(m);
    if (c === 2) d++;
    if (c === 3) t++;
  }
  const ap = apostasDe(sets);
  return { sets: Array.from(sets), apostas: ap, preco: ap * PRECO, p14: massaRet(sets), duplos: d, triplos: t };
}

function resultado(orcamento, K, comSobra) {
  const u = melhorUnico(orcamento);
  if (!u) return { orcamento, custo: 0, p14: 0, p13: 0, vols: [], unico: null, teorico: 0, metodo: "nenhum" };
  let comb = { vols: [{ sets: u.sets, apostas: u.apostas }], p14: u.p14, custo: u.apostas * PRECO };
  let metodo = "unico";
  if (K > 1) {
    const a = arvore(orcamento, K);
    if (a.p14 > comb.p14 * (1 + 1e-9)) {
      comb = a;
      metodo = "pivo";
    }
    const g = guloso(orcamento, K);
    if (g.p14 > comb.p14 * (1 + 1e-9)) {
      comb = g;
      metodo = "guloso";
    }
  }
  const vols = comb.vols.map((v) => descreve(v.sets)).sort((a, b) => b.p14 - a.p14);
  const p13 = chance13(vols.map((v) => v.sets));
  const unico = descreve(u.sets);
  unico.p13 = chance13([u.sets]);
  const r = { orcamento, custo: comb.custo, p14: comb.p14, p13, vols, unico, teorico: teorico(orcamento), metodo };
  if (comSobra && metodo !== "unico") {
    cobre.fill(0);
    for (const v of vols) percorre(v.sets, -1, 0, (ix) => (cobre[ix] = 1));
    let fora = 0;
    let massaFora = 0;
    percorre(u.sets, -1, 0, (ix) => {
      if (!cobre[ix]) {
        fora++;
        massaFora += probs[ix];
      }
    });
    r.sobra = { apostasFora: fora, fracFora: fora / u.apostas, massaFora: massaFora / u.p14 };
  }
  return r;
}

self.onmessage = (e) => {
  const m = e.data;
  try {
    if (m.tipo === "prepara") {
      const info = enumera(m.P);
      const t1 = performance.now();
      montaCurvaUnico();
      const teor = [];
      for (let ap = 0; ap <= 2500; ap += 25) teor.push({ custo: ap * PRECO, p14: topCum[Math.min(topIdx.length, ap)] });
      self.postMessage({
        tipo: "pronto",
        id: m.id,
        ms: info.ms,
        msExtra: performance.now() - t1,
        total: TOTAL,
        maisProvavel: info.maisProvavel,
        menosProvavel: info.menosProvavel,
        curvaUnico: curvaUnico.map((u) => ({ custo: u.apostas * PRECO, p14: u.p14 })),
        curvaTeorica: teor,
      });
    } else if (m.tipo === "escada") {
      const t0 = performance.now();
      m.degraus.forEach((orc, i) => {
        self.postMessage({ tipo: "degrau", id: m.id, i, r: resultado(orc, m.K, false) });
      });
      self.postMessage({ tipo: "escada-fim", id: m.id, ms: performance.now() - t0 });
    } else if (m.tipo === "detalhe") {
      const t0 = performance.now();
      const r = resultado(m.orcamento, m.K, true);
      self.postMessage({ tipo: "detalhe", id: m.id, r, ms: performance.now() - t0 });
    }
  } catch (err) {
    self.postMessage({ tipo: "erro", id: m.id, msg: String(err && err.message ? err.message : err) });
  }
};
