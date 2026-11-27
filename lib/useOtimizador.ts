"use client";

import { useEffect, useRef, useState } from "react";

export interface Volante {
  sets: number[];
  apostas: number;
  preco: number;
  p14: number;
  duplos: number;
  triplos: number;
  p13?: number;
}

export interface Resultado {
  orcamento: number;
  custo: number;
  p14: number;
  p13: number;
  vols: Volante[];
  unico: Volante | null;
  teorico: number;
  metodo: "pivo" | "guloso" | "unico" | "nenhum";
  sobra?: { apostasFora: number; fracFora: number; massaFora: number };
}

export interface Preparo {
  ms: number;
  total: number;
  maisProvavel: number;
  menosProvavel: number;
  curvaUnico: { custo: number; p14: number }[];
  curvaTeorica: { custo: number; p14: number }[];
}

export const DEGRAUS = [20, 50, 100, 200, 500, 1000, 1728, 3000, 5000];

type Msg =
  | ({ tipo: "pronto"; id: number } & Preparo)
  | { tipo: "degrau"; id: number; i: number; r: Resultado }
  | { tipo: "escada-fim"; id: number; ms: number }
  | { tipo: "detalhe"; id: number; r: Resultado; ms: number }
  | { tipo: "erro"; id: number; msg: string };

let worker: Worker | null = null;
let seq = 0;
const ouvintes = new Map<number, (m: Msg) => void>();
let pKeyAtual = "";
let preparoAtual: Promise<Preparo> | null = null;

// guardado entre páginas: voltar para a escada não recalcula
const cacheEscada = new Map<string, (Resultado | null)[]>();
const cacheDetalhe = new Map<string, Resultado>();

function w() {
  if (!worker) {
    worker = new Worker("/otimizador.js");
    worker.onmessage = (ev: MessageEvent<Msg>) => ouvintes.get(ev.data.id)?.(ev.data);
  }
  return worker;
}

function prepara(P: number[][], key: string): Promise<Preparo> {
  if (key === pKeyAtual && preparoAtual) return preparoAtual;
  pKeyAtual = key;
  const id = ++seq;
  preparoAtual = new Promise((ok, falha) => {
    ouvintes.set(id, (m) => {
      ouvintes.delete(id);
      if (m.tipo === "pronto") ok(m);
      else if (m.tipo === "erro") falha(new Error(m.msg));
    });
    w().postMessage({ tipo: "prepara", id, P });
  });
  return preparoAtual;
}

export function useOtimizador(P: number[][] | null, K: number, orcamento: number) {
  const key = P ? JSON.stringify(P) : "";
  const [preparo, setPreparo] = useState<Preparo | null>(null);
  const [escada, setEscada] = useState<(Resultado | null)[]>(() => cacheEscada.get(`${key}|${K}`) ?? DEGRAUS.map(() => null));
  const [escadaPronta, setEscadaPronta] = useState(() => cacheEscada.has(`${key}|${K}`));
  const [detalhe, setDetalhe] = useState<Resultado | null>(() => cacheDetalhe.get(`${key}|${K}|${orcamento}`) ?? null);
  const [calculando, setCalculando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const atual = useRef({ escada: 0, detalhe: 0 });

  // preparo + escada quando a rodada ou o limite de volantes muda
  useEffect(() => {
    if (!P) return;
    let vivo = true;
    const ck = `${key}|${K}`;
    prepara(P, key)
      .then((pr) => {
        if (!vivo) return;
        setPreparo(pr);
        const cached = cacheEscada.get(ck);
        if (cached) {
          setEscada(cached);
          setEscadaPronta(true);
          return;
        }
        setEscadaPronta(false);
        setEscada(DEGRAUS.map(() => null));
        const id = ++seq;
        atual.current.escada = id;
        const acc: (Resultado | null)[] = DEGRAUS.map(() => null);
        ouvintes.set(id, (m) => {
          if (atual.current.escada !== id) return;
          if (m.tipo === "degrau") {
            acc[m.i] = m.r;
            setEscada(acc.slice());
          } else if (m.tipo === "escada-fim") {
            ouvintes.delete(id);
            cacheEscada.set(ck, acc.slice());
            setEscadaPronta(true);
          } else if (m.tipo === "erro") setErro(m.msg);
        });
        w().postMessage({ tipo: "escada", id, K, degraus: DEGRAUS });
      })
      .catch((err: Error) => vivo && setErro(err.message));
    return () => {
      vivo = false;
    };
  }, [key, K]); // eslint-disable-line react-hooks/exhaustive-deps

  // detalhe do valor escolhido, com uma pequena espera enquanto o controle desliza
  useEffect(() => {
    if (!P) return;
    const dk = `${key}|${K}|${orcamento}`;
    const c = cacheDetalhe.get(dk);
    if (c) {
      setDetalhe(c);
      setCalculando(false);
      return;
    }
    setCalculando(true);
    let vivo = true;
    const tm = setTimeout(() => {
      prepara(P, key).then(() => {
        if (!vivo) return;
        const id = ++seq;
        atual.current.detalhe = id;
        ouvintes.set(id, (m) => {
          ouvintes.delete(id);
          if (atual.current.detalhe !== id) return;
          if (m.tipo === "detalhe") {
            cacheDetalhe.set(dk, m.r);
            setDetalhe(m.r);
            setCalculando(false);
          } else if (m.tipo === "erro") setErro(m.msg);
        });
        w().postMessage({ tipo: "detalhe", id, K, orcamento });
      });
    }, 160);
    return () => {
      vivo = false;
      clearTimeout(tm);
    };
  }, [key, K, orcamento]); // eslint-disable-line react-hooks/exhaustive-deps

  return { preparo, escada, escadaPronta, detalhe, calculando, erro };
}
