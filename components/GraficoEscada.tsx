"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Preparo, Resultado } from "@/lib/useOtimizador";
import { brl, pct } from "@/lib/util";

interface Props {
  preparo: Preparo | null;
  escada: (Resultado | null)[];
  detalhe: Resultado | null;
}

const PAD = { l: 52, r: 18, t: 16, b: 38 };
const XMAX = 5000;

export default function GraficoEscada({ preparo, escada, detalhe }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [hover, setHover] = useState<number | null>(null);
  const h = w < 520 ? 240 : 300;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(300, el.clientWidth)));
    ro.observe(el);
    setW(Math.max(300, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const pontos = useMemo(() => escada.filter((r): r is Resultado => !!r && r.custo > 0), [escada]);
  const ymax = useMemo(() => {
    const t = preparo?.curvaTeorica.filter((c) => c.custo <= XMAX).slice(-1)[0]?.p14 ?? 0.03;
    return Math.ceil(t * 100 + 0.2) / 100;
  }, [preparo]);
  const x = (c: number) => PAD.l + (c / XMAX) * (w - PAD.l - PAD.r);
  const y = (p: number) => h - PAD.b - (p / ymax) * (h - PAD.t - PAD.b);

  const linha = (pts: { custo: number; p14: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.custo).toFixed(1)},${y(p.p14).toFixed(1)}`).join(" ");
  const degrau = (pts: { custo: number; p14: number }[]) => {
    let d = "";
    let prev = { custo: 0, p14: 0 };
    pts.forEach((p, i) => {
      d += i ? `L${x(p.custo).toFixed(1)},${y(prev.p14).toFixed(1)} L${x(p.custo).toFixed(1)},${y(p.p14).toFixed(1)} ` : `M${x(p.custo).toFixed(1)},${y(p.p14).toFixed(1)} `;
      prev = p;
    });
    return d + `L${x(1728).toFixed(1)},${y(prev.p14).toFixed(1)}`;
  };

  const ticksX = [0, 1000, 2000, 3000, 4000, 5000];
  const passoY = ymax > 0.03 ? 0.01 : 0.005;
  const ticksY: number[] = [];
  for (let v = 0; v <= ymax + 1e-9; v += passoY) ticksY.push(v);

  const mover = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!pontos.length) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const cx = ((ev.clientX - r.left) / r.width) * w;
    let best = 0;
    pontos.forEach((p, i) => {
      if (Math.abs(x(p.custo) - cx) < Math.abs(x(pontos[best].custo) - cx)) best = i;
    });
    setHover(best);
  };
  const hp = hover != null ? pontos[hover] : null;

  return (
    <div className="grafico" ref={ref}>
      <div className="grafico-legenda" aria-hidden="true">
        <span>
          <i className="tecla s1" /> Volantes combinados
        </span>
        <span>
          <i className="tecla s2" /> Melhor volante único
        </span>
        <span>
          <i className="tecla ref" /> Limite teórico (apostas simples)
        </span>
      </div>
      <svg width={w} height={h} role="img" aria-label="Chance de fazer 14 pontos conforme o valor da rodada" onPointerMove={mover} onPointerLeave={() => setHover(null)}>
        {ticksY.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} className="grade-y" />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" className="eixo">
              {pct(v, passoY < 0.01 ? 1 : 0)}
            </text>
          </g>
        ))}
        {ticksX.map((c) => (
          <text key={c} x={x(c)} y={h - PAD.b + 22} textAnchor="middle" className="eixo">
            {c === 0 ? "R$ 0" : brl(c)}
          </text>
        ))}
        <line x1={x(1728)} x2={x(1728)} y1={PAD.t} y2={h - PAD.b} className="limite" />
        <text x={x(1728) + 6} y={PAD.t + 12} className="eixo nota">
          um volante para em R$ 1.728
        </text>
        {preparo && <path d={linha(preparo.curvaTeorica.filter((c) => c.custo <= XMAX))} className="serie ref" />}
        {preparo && <path d={degrau(preparo.curvaUnico)} className="serie s2" />}
        {pontos.length > 1 && <path d={linha([{ custo: 0, p14: 0 }, ...pontos.map((p) => ({ custo: p.custo, p14: p.p14 }))])} className="serie s1" />}
        {pontos.map((p, i) => (
          <circle key={i} cx={x(p.custo)} cy={y(p.p14)} r={hover === i ? 6 : 4.5} className="ponto s1" />
        ))}
        {detalhe && detalhe.custo > 0 && (
          <g>
            <line x1={x(detalhe.custo)} x2={x(detalhe.custo)} y1={y(detalhe.p14)} y2={h - PAD.b} className="marcador" />
            <circle cx={x(detalhe.custo)} cy={y(detalhe.p14)} r={7} className="ponto atual" />
            {detalhe.unico && <circle cx={x(detalhe.unico.preco)} cy={y(detalhe.unico.p14)} r={6} className="ponto s2" />}
          </g>
        )}
        {hp && <line x1={x(hp.custo)} x2={x(hp.custo)} y1={PAD.t} y2={h - PAD.b} className="mira" />}
      </svg>
      {hp && (
        <div className="dica" style={{ left: Math.min(w - 210, Math.max(0, x(hp.custo) + 12)), top: 34 }}>
          <span className="dica-tit">Até {brl(hp.orcamento)}</span>
          <span>
            <i className="tecla s1" /> <b>{pct(hp.p14, 2)}</b> combinados ({hp.vols.length} volantes)
          </span>
          {hp.unico && (
            <span>
              <i className="tecla s2" /> <b>{pct(hp.unico.p14, 2)}</b> volante único
            </span>
          )}
          <span>
            <i className="tecla ref" /> <b>{pct(hp.teorico, 2)}</b> limite teórico
          </span>
        </div>
      )}
    </div>
  );
}
