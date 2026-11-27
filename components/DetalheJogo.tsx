"use client";

import { AlertTriangle, Clock3, Info } from "lucide-react";
import { Gaveta } from "./ui";
import { BarraChance } from "./BarraChance";
import { useRodada } from "@/lib/store";
import { PARTIDAS } from "@/lib/mock/partidas";
import { LIGAS } from "@/lib/mock/ligas";
import { ODD_VELHA_MIN } from "@/lib/modelo";
import type { Analise, JogoGrade } from "@/lib/tipos";
import { COLUNAS, NOME_COL, dec, idade, pct } from "@/lib/util";

export default function DetalheJogo({ jogo, analise: a, onFechar }: { jogo: JogoGrade | null; analise: Analise | null; onFechar: () => void }) {
  const { timePorId } = useRodada();
  const p = jogo ? PARTIDAS.find((x) => x.id === jogo.partidaId) : null;
  const m = p ? timePorId(p.mandante) : null;
  const v = p ? timePorId(p.visitante) : null;
  const L = p ? LIGAS[p.liga] : null;
  const aberta = !!(jogo && a && m && v && L);
  const maxCel = a ? Math.max(...a.matriz.flat()) : 1;
  const velha = jogo?.odds && jogo.odds.idadeMin > ODD_VELHA_MIN;

  return (
    <Gaveta aberta={aberta} titulo={m && v ? `${m.nome} x ${v.nome}` : "Detalhe do jogo"} onFechar={onFechar}>
      {aberta && a && m && v && L && jogo && (
        <div className="detalhe">
          <p className="detalhe-meta">
            {L.nome} · {p!.quando} · confiança {a.confianca === "alta" ? "alta" : a.confianca === "media" ? "média" : "baixa"}
          </p>

          <section>
            <h4>Chance justa</h4>
            <div className="tres">
              {a.p.map((x, i) => (
                <div key={i} className="tres-item">
                  <small>{NOME_COL[i]}</small>
                  <b>{pct(x)}</b>
                </div>
              ))}
            </div>
            <BarraChance p={a.p} faixa={a.faixa} />
            <p className="detalhe-nota">Faixa de incerteza de ±{dec(a.faixa, 1)} pontos no resultado mais provável.</p>
          </section>

          <section>
            <h4>Placares mais prováveis</h4>
            <p className="detalhe-nota">
              Gols esperados: {m.nome} {dec(a.lambdas[0])} · {v.nome} {dec(a.lambdas[1])}. Poisson com a correção de Dixon-Coles nos placares baixos.
            </p>
            <div className="matriz" role="table" aria-label="Chance de cada placar">
              <div className="matriz-cab" role="row">
                <span />
                {[0, 1, 2, 3, 4, 5].map((y) => (
                  <span key={y} role="columnheader">{y}</span>
                ))}
              </div>
              {a.matriz.map((linha, x) => (
                <div key={x} className="matriz-linha" role="row">
                  <span role="rowheader">{x}</span>
                  {linha.map((c, y) => (
                    <span
                      key={y}
                      role="cell"
                      className={`cel ${`${x}-${y}` === a.placar ? "top" : ""}`}
                      style={{ ["--a" as string]: String(Math.pow(c / maxCel, 0.8)) }}
                      title={`${m.curto} ${x} x ${y} ${v.curto}: ${pct(c)}`}
                    >
                      {c >= 0.03 ? pct(c, 0) : ""}
                    </span>
                  ))}
                </div>
              ))}
              <p className="matriz-eixos">
                linhas: gols do {m.nome} · colunas: gols do {v.nome}
              </p>
            </div>
          </section>

          <section>
            <h4>De onde vem o número</h4>
            <div className="fontes">
              <div>
                <span>
                  Poisson (gols{L.temXg ? " e xG" : ""}) <em>peso {Math.round((1 - a.pesoElo) * 100)}%</em>
                </span>
                <BarraChance p={a.poisson} compacta />
              </div>
              <div>
                <span>
                  Elo <em>peso {Math.round(a.pesoElo * 100)}%</em>
                </span>
                <BarraChance p={a.elo} compacta />
              </div>
              <div className="fontes-final">
                <span>Chance justa</span>
                <BarraChance p={a.p} compacta />
              </div>
            </div>
            {a.pesoElo > 0.3 && (
              <p className="detalhe-nota">
                <Info size={13} /> Com pouco histórico na divisão, o Elo ganha peso para segurar o número.
              </p>
            )}
          </section>

          <section>
            <h4>Mercado sem margem</h4>
            {jogo.odds && a.mercado ? (
              <>
                <table className="tabela-odds">
                  <thead>
                    <tr>
                      <th>Casa</th>
                      {COLUNAS.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {jogo.odds.casas.map((k) => (
                      <tr key={k.nome}>
                        <td>{k.nome}</td>
                        {k.o.map((o, i) => (
                          <td key={i}>{dec(o)}</td>
                        ))}
                      </tr>
                    ))}
                    <tr className="tabela-total">
                      <td>Sem margem</td>
                      {a.mercado.map((x, i) => (
                        <td key={i}>{pct(x)}</td>
                      ))}
                    </tr>
                    <tr className="tabela-total">
                      <td>Modelo</td>
                      {a.p.map((x, i) => (
                        <td key={i}>{pct(x)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <p className={`detalhe-nota ${velha ? "aviso" : ""}`}>
                  {velha ? <AlertTriangle size={13} /> : <Clock3 size={13} />} Margem média retirada: {pct(a.margem ?? 0)}. Odds coletadas {idade(jogo.odds.idadeMin)}
                  {velha ? ": velhas demais para comparar, o sinal fica suspenso até a próxima coleta." : "."}
                </p>
              </>
            ) : (
              <p className="detalhe-nota">Nenhuma casa abriu mercado para esta partida. A chance vem só do modelo, e a confiança cai.</p>
            )}
          </section>

          <section>
            <h4>Forma recente</h4>
            {[m, v].map((t) => (
              <div key={t.id} className="forma">
                <span>{t.nome}</span>
                <span className="forma-bolas">
                  {t.forma.split("").map((r, i) => (
                    <i key={i} className={`f-${r}`}>{r}</i>
                  ))}
                </span>
              </div>
            ))}
          </section>

          <section>
            <h4>Por que essa confiança</h4>
            <ul className="motivos">
              {a.motivos.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Gaveta>
  );
}
