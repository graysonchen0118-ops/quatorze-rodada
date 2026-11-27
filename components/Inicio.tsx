"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ListChecks, ShieldAlert, Target, TrendingUp, Zap } from "lucide-react";
import { useRodada } from "@/lib/store";
import { DEGRAUS, useOtimizador } from "@/lib/useOtimizador";
import { PARTIDAS } from "@/lib/mock/partidas";
import { FOTOS, foto } from "@/lib/fotos";
import { brl, pct, umEm } from "@/lib/util";
import { Estadio } from "./three";
import { Inclina, Revela } from "./ui";
import { useParallax } from "./useParallax";

const PASSOS = [
  { n: "01", t: "Grade da rodada", d: "Você digita os 14 jogos como estão no volante. O sistema liga cada texto à partida certa, mesmo quando quatro times atendem por Atlético.", f: FOTOS.volante },
  { n: "02", t: "Dados de cada jogo", d: "Gols de mandante e visitante, xG onde existe, forma recente e odds de várias casas, cada uma com a hora em que foi coletada.", f: FOTOS.analise },
  { n: "03", t: "Chance justa", d: "Poisson com a correção de Dixon-Coles e Elo para quem tem pouco histórico. Sai a porcentagem de 1, meio e 2 com a faixa de incerteza.", f: FOTOS.estadio },
  { n: "04", t: "Valor ou zebra", d: "As odds viram probabilidade sem a margem da casa. Onde o modelo e o mercado discordam, aparece o valor ou o favorito caro.", f: FOTOS.torcida },
  { n: "05", t: "Volante da semana", d: "Com o valor que você escolher, os volantes que mais compram chance de 14, sem pagar duas vezes pela mesma combinação.", f: FOTOS.bola, marca: true },
];

export default function Inicio() {
  useParallax();
  const { e, analises, pendentes, P, timePorId } = useRodada();
  const { escada, detalhe } = useOtimizador(P, e.K, e.orcamento);

  const cont = useMemo(() => {
    let valor = 0, zebra = 0;
    Object.values(analises).forEach((a) => {
      if (a?.sinal.tipo === "valor") valor++;
      if (a?.sinal.tipo === "zebra") zebra++;
    });
    return { valor, zebra };
  }, [analises]);

  // o duplo no jogo mais equilibrado contra o duplo no favorito mais claro
  const duplos = useMemo(() => {
    const l = e.grade
      .map((g) => {
        const a = analises[g.id];
        const p = PARTIDAS.find((x) => x.id === g.partidaId);
        if (!a || !p) return null;
        const s = [...a.p].sort((x, y) => y - x);
        return { nome: `${timePorId(p.mandante)?.nome} x ${timePorId(p.visitante)?.nome}`, seco: s[0], duplo: s[0] + s[1] };
      })
      .filter((x): x is { nome: string; seco: number; duplo: number } => !!x);
    if (l.length < 2) return null;
    const eq = l.reduce((a, b) => (b.seco < a.seco ? b : a));
    const cl = l.reduce((a, b) => (b.seco > a.seco ? b : a));
    return { eq, cl };
  }, [e.grade, analises, timePorId]);

  const valores = useMemo(() => escada.map((r, i) => r?.p14 ?? (i + 1) / DEGRAUS.length), [escada]);
  const rotulos = useMemo(() => DEGRAUS.map((v) => brl(v)), []);
  const ativo = DEGRAUS.reduce((a, v, i) => (v <= e.orcamento ? i : a), 0);

  return (
    <div className="inicio">
      <section className="hero">
        <Estadio valores={valores} rotulos={rotulos} ativo={ativo} modo="hero" />
        <div className="hero-texto">
          <p className="sobretitulo">Loteca · rodada da semana</p>
          <h1>
            A rodada da Loteca em <span>chance de verdade</span>.
          </h1>
          <p className="lead">Saber, antes de cada rodada, a chance real dos 14 jogos e onde cada duplo e triplo rende mais.</p>
          <div className="hero-acoes">
            <Link href="/rodada" className="btn primario grande">
              <ListChecks size={18} /> Ver a rodada
            </Link>
            <Link href="/escada" className="btn fantasma grande">
              <TrendingUp size={18} /> Montar a escada
            </Link>
          </div>
          <div className="hero-kpis">
            <div>
              <b>
                {e.grade.length - pendentes.length}
                <small>/{e.grade.length}</small>
              </b>
              <span>
                <CheckCircle2 size={13} /> jogos conferidos
              </span>
            </div>
            <div>
              <b>{cont.valor}</b>
              <span>
                <Zap size={13} /> sinais de valor
              </span>
            </div>
            <div>
              <b>{cont.zebra}</b>
              <span>
                <ShieldAlert size={13} /> riscos de zebra
              </span>
            </div>
            <div>
              <b>{detalhe ? umEm(detalhe.p14) : "..."}</b>
              <span>
                <Target size={13} /> chance de 14 com {brl(e.orcamento)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="secao camada" style={{ ["--vel" as string]: "0.05" }}>
        <Revela className="secao-cab">
          <p className="sobretitulo">Do texto da grade ao volante</p>
          <h2>Cinco passos, e o último decide</h2>
          <p className="lead">A porcentagem de cada jogo importa, mas quem decide os 14 é como o dinheiro da rodada se divide entre secos, duplos e triplos.</p>
        </Revela>
        <div className="passos">
          {PASSOS.map((p, i) => (
            <Revela key={p.n} atraso={i * 80}>
              <Inclina className={`passo ${p.marca ? "marcado" : ""}`}>
                <img src={foto(p.f, 640, 420)} alt="" width={640} height={420} loading="lazy" />
                <div className="passo-txt">
                  <span className="passo-n">{p.n}</span>
                  <h3>{p.t}</h3>
                  <p>{p.d}</p>
                  {p.marca && <span className="passo-selo">É aqui que a rodada se decide</span>}
                </div>
              </Inclina>
            </Revela>
          ))}
        </div>
      </section>

      {duplos && (
        <section className="secao duplo-secao">
          <div className="duplo-foto camada" style={{ ["--vel" as string]: "-0.08" }}>
            <img src={foto(FOTOS.maracana, 1400, 900)} alt="Maracanã visto do alto ao entardecer" width={1400} height={900} loading="lazy" />
          </div>
          <Revela className="duplo-cartao">
            <p className="sobretitulo">Duplo dobra o preço</p>
            <h2>A chance quase nunca dobra junto</h2>
            <p>Cada duplo multiplica o custo do volante por dois. O que ele devolve depende do jogo em que entra:</p>
            <div className="duplo-comp">
              <div>
                <span>{duplos.eq.nome}</span>
                <b>
                  {pct(duplos.eq.seco, 0)} <ArrowRight size={16} /> {pct(duplos.eq.duplo, 0)}
                </b>
                <em>multiplica a chance de 14 por {(duplos.eq.duplo / duplos.eq.seco).toFixed(2).replace(".", ",")}</em>
              </div>
              <div>
                <span>{duplos.cl.nome}</span>
                <b>
                  {pct(duplos.cl.seco, 0)} <ArrowRight size={16} /> {pct(duplos.cl.duplo, 0)}
                </b>
                <em>multiplica a chance de 14 por {(duplos.cl.duplo / duplos.cl.seco).toFixed(2).replace(".", ",")}</em>
              </div>
            </div>
            <p className="duplo-nota">Mesmo preço, retorno bem diferente. A escada faz essa conta para os 14 jogos de uma vez e ainda divide o dinheiro em volantes que não se repetem.</p>
            <Link href="/escada" className="btn primario">
              Ver a escada desta rodada <ArrowRight size={16} />
            </Link>
          </Revela>
        </section>
      )}
    </div>
  );
}
