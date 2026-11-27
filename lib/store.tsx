"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type { Analise, JogoGrade, Time, Toast } from "./tipos";
import { TIMES_BASE } from "./mock/times";
import { PARTIDAS } from "./mock/partidas";
import { LIGAS } from "./mock/ligas";
import { COLETA_SEXTA, gradeInicial } from "./mock/grade";
import { MERCADO_AGORA, MERCADO_SEXTA, geraOdds } from "./mock/odds";
import { resolve } from "./coleta";
import { analisa } from "./modelo";
import { norm } from "./rng";
import { espera } from "./util";

export interface Estado {
  times: Time[];
  grade: JogoGrade[];
  coleta: string;
  coletando: boolean;
  rodada: "sexta" | "agora";
  falhou: boolean;
  toasts: Toast[];
  K: number;
  orcamento: number;
  seq: number;
}

type Acao =
  | { t: "carrega"; e: Partial<Estado> }
  | { t: "toast"; texto: string; tono: Toast["tono"] }
  | { t: "toast-fora"; id: string }
  | { t: "linha"; id: string; mud: Partial<JogoGrade> }
  | { t: "coleta"; on: boolean; coleta?: string; rodada?: Estado["rodada"]; falhou?: boolean }
  | { t: "remover"; id: string }
  | { t: "adicionar"; jogo: JogoGrade }
  | { t: "apelido-add"; timeId: string; apelido: string }
  | { t: "apelido-del"; timeId: string; apelido: string }
  | { t: "K"; K: number }
  | { t: "orcamento"; v: number };

const inicial = (): Estado => ({
  times: TIMES_BASE,
  grade: gradeInicial(TIMES_BASE),
  coleta: COLETA_SEXTA,
  coletando: false,
  rodada: "sexta",
  falhou: false,
  toasts: [],
  K: 5,
  orcamento: 500,
  seq: 1,
});

function reduz(e: Estado, a: Acao): Estado {
  switch (a.t) {
    case "carrega":
      return { ...e, ...a.e };
    case "toast":
      return { ...e, seq: e.seq + 1, toasts: [...e.toasts.slice(-2), { id: `n${e.seq}`, texto: a.texto, tono: a.tono }] };
    case "toast-fora":
      return { ...e, toasts: e.toasts.filter((x) => x.id !== a.id) };
    case "linha":
      return { ...e, grade: e.grade.map((g) => (g.id === a.id ? { ...g, ...a.mud } : g)) };
    case "coleta":
      return { ...e, coletando: a.on, coleta: a.coleta ?? e.coleta, rodada: a.rodada ?? e.rodada, falhou: a.falhou ?? e.falhou };
    case "remover":
      return { ...e, grade: e.grade.filter((g) => g.id !== a.id).map((g, i) => ({ ...g, ordem: i + 1 })) };
    case "adicionar":
      return { ...e, seq: e.seq + 1, grade: [...e.grade, { ...a.jogo, ordem: e.grade.length + 1 }] };
    case "apelido-add":
      return { ...e, times: e.times.map((t) => (t.id === a.timeId ? { ...t, apelidos: [...t.apelidos, a.apelido] } : t)) };
    case "apelido-del":
      return { ...e, times: e.times.map((t) => (t.id === a.timeId ? { ...t, apelidos: t.apelidos.filter((x) => x !== a.apelido) } : t)) };
    case "K":
      return { ...e, K: a.K };
    case "orcamento":
      return { ...e, orcamento: a.v };
  }
}

interface Ctx {
  e: Estado;
  d: (a: Acao) => void;
  analises: Record<string, Analise | null>;
  P: number[][] | null;
  pendentes: JogoGrade[];
  timePorId: (id: string) => Time | undefined;
  atualizar: () => Promise<void>;
  refazer: (id: string) => Promise<void>;
  editar: (id: string, m: string, v: string) => Promise<void>;
  adicionar: (m: string, v: string) => Promise<void>;
  toast: (texto: string, tono?: Toast["tono"]) => void;
}

const C = createContext<Ctx | null>(null);
const CHAVE = "quatorze-rodada-v1";

const oddsPara = (partidaId: string | null, rodada: "sexta" | "agora", idade: number) => {
  const p = PARTIDAS.find((x) => x.id === partidaId);
  if (!p) return null;
  const mercado = (rodada === "agora" ? MERCADO_AGORA : MERCADO_SEXTA)[p.id] ?? null;
  return geraOdds(p.id, mercado, LIGAS[p.liga].casas, idade, rodada);
};

export function Proveedor({ children }: { children: React.ReactNode }) {
  const [e, d] = useReducer(reduz, undefined, inicial);
  const ref = useRef(e);
  ref.current = e;
  const carregou = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CHAVE);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Estado>;
        d({ t: "carrega", e: { ...s, coletando: false, toasts: [] } });
      }
    } catch {
      /* sessão nova */
    }
    carregou.current = true;
  }, []);

  useEffect(() => {
    if (!carregou.current) return;
    const { times, grade, coleta, rodada, falhou, K, orcamento, seq } = e;
    const limpa = grade.map((g) => (g.situacao === "buscando" ? { ...g, situacao: "pendente" as const, etapa: "" } : g));
    sessionStorage.setItem(CHAVE, JSON.stringify({ times, grade: limpa, coleta, rodada, falhou, K, orcamento, seq }));
  }, [e]);

  const toast = useCallback((texto: string, tono: Toast["tono"] = "info") => d({ t: "toast", texto, tono }), []);

  useEffect(() => {
    if (!e.toasts.length) return;
    const id = e.toasts[0].id;
    const tm = setTimeout(() => d({ t: "toast-fora", id }), 6500);
    return () => clearTimeout(tm);
  }, [e.toasts]);

  const timePorId = useCallback((id: string) => ref.current.times.find((t) => t.id === id), []);

  const analises = useMemo(() => {
    const out: Record<string, Analise | null> = {};
    for (const g of e.grade) {
      const p = PARTIDAS.find((x) => x.id === g.partidaId);
      const ok = p && !["buscando", "erro", "nao-encontrado", "pendente"].includes(g.situacao);
      const m = p && e.times.find((t) => t.id === p.mandante);
      const v = p && e.times.find((t) => t.id === p.visitante);
      out[g.id] = ok && m && v ? analisa(m, v, LIGAS[p.liga], g.odds) : null;
    }
    return out;
  }, [e.grade, e.times]);

  const P = useMemo(() => {
    if (e.grade.length !== 14) return null;
    const ps = e.grade.map((g) => analises[g.id]?.p ?? null);
    if (ps.some((x) => !x)) return null;
    return ps.map((p) => p!.map((x) => Math.round(x * 1e5) / 1e5));
  }, [e.grade, analises]);

  const pendentes = useMemo(() => e.grade.filter((g) => !["ok", "adversario", "confirmado"].includes(g.situacao)), [e.grade]);

  /** busca de um jogo: partida, estatísticas, odds; cada etapa com a espera de uma API de verdade */
  const buscaUm = useCallback(async (id: string, textoM: string, textoV: string, rodada: "sexta" | "agora", falhar: boolean) => {
    d({ t: "linha", id, mud: { situacao: "buscando", etapa: "Procurando a partida" } });
    await espera(520);
    const r = resolve(textoM, textoV, ref.current.times, PARTIDAS);
    if (falhar) {
      d({ t: "linha", id, mud: { etapa: "Lendo estatísticas" } });
      await espera(700);
      d({ t: "linha", id, mud: { situacao: "erro", etapa: "", nota: "A API não respondeu a tempo (limite de chamadas por minuto). Os outros jogos seguem; este pode ser buscado de novo." } });
      return;
    }
    if (r.partidaId) {
      d({ t: "linha", id, mud: { etapa: "Lendo estatísticas" } });
      await espera(480);
      const p = PARTIDAS.find((x) => x.id === r.partidaId)!;
      d({ t: "linha", id, mud: { etapa: `Odds de ${LIGAS[p.liga].casas} casas` } });
      await espera(420);
    }
    const anterior = ref.current.grade.find((g) => g.id === id);
    const manter = anterior?.situacao === "confirmado" && anterior.partidaId === r.partidaId && r.situacao === "revisar";
    d({
      t: "linha",
      id,
      mud: {
        situacao: manter ? "confirmado" : r.situacao,
        partidaId: r.partidaId,
        candidatos: r.candidatos,
        nota: manter ? anterior!.nota : r.nota,
        odds: oddsPara(r.partidaId, rodada, 1 + Math.round(Math.random() * 4)),
        etapa: "",
        textoMandante: textoM,
        textoVisitante: textoV,
      },
    });
  }, []);

  const atualizar = useCallback(async () => {
    if (ref.current.coletando) return;
    const primeira = !ref.current.falhou;
    const oddsAntes = ref.current.grade.find((g) => g.partidaId === "p04")?.odds?.idadeMin ?? 0;
    d({ t: "coleta", on: true });
    const lista = ref.current.grade.slice();
    lista.forEach((g) => d({ t: "linha", id: g.id, mud: { situacao: "buscando", etapa: "Na fila" } }));
    await Promise.all(
      lista.map(async (g, i) => {
        await espera(i * 260);
        await buscaUm(g.id, g.textoMandante, g.textoVisitante, "agora", primeira && g.partidaId === "p13");
      }),
    );
    d({ t: "coleta", on: false, coleta: "agora há pouco", rodada: "agora", falhou: true });
    const erros = ref.current.grade.filter((g) => g.situacao === "erro").length;
    toast(`Coleta concluída: ${ref.current.grade.length - erros} de ${ref.current.grade.length} jogos com dados novos.`, erros ? "alerta" : "ok");
    if (oddsAntes > 24 * 60 && ref.current.grade.some((g) => g.partidaId === "p04")) {
      await espera(900);
      toast("Corinthians x Grêmio: a odd nova já inclui o desfalque do Grêmio. O valor que aparecia no 1 era só a odd velha.", "info");
    }
  }, [buscaUm, toast]);

  const refazer = useCallback(
    async (id: string) => {
      const g = ref.current.grade.find((x) => x.id === id);
      if (!g) return;
      await buscaUm(id, g.textoMandante, g.textoVisitante, ref.current.rodada, false);
      toast(`${g.textoMandante} x ${g.textoVisitante}: dados recebidos.`, "ok");
    },
    [buscaUm, toast],
  );

  const editar = useCallback(
    async (id: string, m: string, v: string) => {
      await buscaUm(id, m, v, ref.current.rodada, false);
      const g = ref.current.grade.find((x) => x.id === id);
      toast(g && ["ok", "adversario"].includes(g.situacao) ? "Jogo atualizado e conferido." : "Jogo salvo. Confira o aviso na linha.", g && ["ok", "adversario"].includes(g.situacao) ? "ok" : "alerta");
    },
    [buscaUm, toast],
  );

  const adicionar = useCallback(
    async (m: string, v: string) => {
      const id = `a${ref.current.seq}`;
      d({ t: "adicionar", jogo: { id, ordem: 0, textoMandante: m, textoVisitante: v, situacao: "pendente", partidaId: null, candidatos: null, nota: "", odds: null, etapa: "" } });
      await espera(30);
      await buscaUm(id, m, v, ref.current.rodada, false);
    },
    [buscaUm],
  );

  const valor = useMemo(() => ({ e, d, analises, P, pendentes, timePorId, atualizar, refazer, editar, adicionar, toast }), [e, analises, P, pendentes, timePorId, atualizar, refazer, editar, adicionar, toast]);
  return <C.Provider value={valor}>{children}</C.Provider>;
}

export function useRodada() {
  const c = useContext(C);
  if (!c) throw new Error("Proveedor ausente");
  return c;
}

export const apelidoValido = (txt: string) => norm(txt);
