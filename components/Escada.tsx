"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Copy, Cpu, Layers, Loader2, Scale, Sparkles, Target, Ticket } from "lucide-react";
import { useRodada } from "@/lib/store";
import { DEGRAUS, type Resultado, type Volante, useOtimizador } from "@/lib/useOtimizador";
import { PARTIDAS } from "@/lib/mock/partidas";
import { COLUNAS, brl, dec, inteiro, pct, umEm } from "@/lib/util";
import { Estadio } from "./three";
import GraficoEscada from "./GraficoEscada";
import { Revela, Skel } from "./ui";

const LIMITES = [1, 3, 5, 10];
const CHIPS = [50, 200, 500, 1728, 3000];
const MIN = 20;
const MAX = 5000;
const paraPos = (v: number) => Math.round((Math.log(v / MIN) / Math.log(MAX / MIN)) * 1000);
const dePos = (p: number) => {
  const v = MIN * Math.pow(MAX / MIN, p / 1000);
  return v < 200 ? Math.round(v / 2) * 2 : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50;
};

export default function Escada() {
  const { e, d, P, pendentes, timePorId, toast } = useRodada();
  const { preparo, escada, escadaPronta, detalhe, calculando, erro } = useOtimizador(P, e.K, e.orcamento);
  const [pos, setPos] = useState(() => paraPos(e.orcamento));

  const nomes = useMemo(
    () =>
      e.grade.map((g) => {
        const p = PARTIDAS.find((x) => x.id === g.partidaId);
        const m = p ? timePorId(p.mandante) : null;
        const v = p ? timePorId(p.visitante) : null;
        return { curto: m && v ? `${m.curto} x ${v.curto}` : `${g.textoMandante} x ${g.textoVisitante}`, longo: m && v ? `${m.nome} x ${v.nome}` : `${g.textoMandante} x ${g.textoVisitante}` };
      }),
    [e.grade, timePorId],
  );

  const ativo = useMemo(() => {
    let a = 0;
    DEGRAUS.forEach((v, i) => {
      if (v <= e.orcamento) a = i;
    });
    return a;
  }, [e.orcamento]);

  const valores = useMemo(() => escada.map((r, i) => r?.p14 ?? (DEGRAUS[i] / MAX) * 0.02), [escada]);
  const rotulos = useMemo(() => DEGRAUS.map((v) => brl(v)), []);

  // onde a curva dobra: o último degrau em que R$ 1 extra ainda compra 40% da chance que comprava no começo
  const dobra = useMemo(() => {
    const ok = escada.map((r) => (r && r.custo > 0 ? r : null));
    if (ok.some((r) => !r)) return -1;
    const ef = (i: number) => (ok[i]!.p14 - ok[i - 1]!.p14) / Math.max(1, ok[i]!.custo - ok[i - 1]!.custo);
    const base = ef(1);
    let k = 1;
    for (let i = 2; i < ok.length; i++) if (ef(i) >= base * 0.4) k = i;
    return k;
  }, [escada]);

  const muda = (v: number) => {
    d({ t: "orcamento", v });
    setPos(paraPos(v));
  };

  const copiar = async (r: Resultado) => {
    const txt = r.vols
      .map((v, k) => [`Volante ${k + 1} (${v.apostas} apostas, ${brl(v.preco)})`, ...v.sets.map((m, g) => `${String(g + 1).padStart(2, "0")} ${nomes[g]?.longo}: ${marcas(m)}`)].join("\n"))
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(txt);
      toast(`${r.vols.length} volantes copiados. É só colar onde for marcar.`, "ok");
    } catch {
      toast("O navegador bloqueou a cópia. Selecione os volantes na tela.", "alerta");
    }
  };

  const ganho = detalhe?.unico ? detalhe.p14 / detalhe.unico.p14 - 1 : 0;

  if (!P) {
    return (
      <div className="pagina">
        <section className="cab-pagina">
          <div>
            <p className="sobretitulo">Escada da rodada</p>
            <h1>A escada precisa dos 14 jogos</h1>
            <p className="lead">
              {e.grade.length < 14 ? `A grade está com ${e.grade.length} jogos.` : "Algum jogo ainda está sem dados."} Volte à rodada, complete a grade e a escada calcula sozinha.
            </p>
          </div>
          <Link href="/rodada" className="btn primario">
            Ir para a rodada <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="pagina">
      <section className="escada-topo">
        <div className="escada-cena">
          <Estadio valores={valores} rotulos={rotulos} ativo={ativo} modo="painel" />
          <div className="escada-cena-rot">
            <Cpu size={14} />
            {preparo ? (
              <span>
                {inteiro(preparo.total)} combinações calculadas em {dec(preparo.ms / 1000, 2)} s
              </span>
            ) : (
              <span>calculando as combinações da rodada...</span>
            )}
          </div>
        </div>
        <div className="escada-controles">
          <p className="sobretitulo">Escada da rodada</p>
          <h1>Quanto pôr, e onde</h1>
          <p className="lead">Escolha o valor da rodada. O sistema monta os volantes que mais compram chance de 14 com esse dinheiro, sem repetir nenhuma combinação.</p>

          <label className="controle">
            <span className="controle-cab">
              Valor da rodada <b>{brl(e.orcamento)}</b>
            </span>
            <input
              type="range"
              min={0}
              max={1000}
              value={pos}
              onChange={(ev) => {
                const p = Number(ev.target.value);
                setPos(p);
                d({ t: "orcamento", v: dePos(p) });
              }}
              aria-label="Valor da rodada"
            />
            <span className="chips">
              {CHIPS.map((c) => (
                <button key={c} type="button" className={`chip ${e.orcamento === c ? "on" : ""}`} onClick={() => muda(c)}>
                  {brl(c)}
                </button>
              ))}
            </span>
          </label>

          <div className="controle">
            <span className="controle-cab">
              Máximo de volantes <small>quantos você aceita marcar</small>
            </span>
            <div className="segmento" role="group" aria-label="Máximo de volantes">
              {LIMITES.map((k) => (
                <button key={k} type="button" className={e.K === k ? "on" : ""} onClick={() => d({ t: "K", K: k })} aria-pressed={e.K === k}>
                  {k === 1 ? "1 volante" : `até ${k}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {pendentes.length > 0 && (
        <div className="aviso-faixa">
          <AlertTriangle size={17} />
          <span>
            {pendentes.length === 1 ? "1 jogo ainda não conferido" : `${pendentes.length} jogos ainda não conferidos`}: {pendentes.map((g) => `${g.textoMandante} x ${g.textoVisitante}`).join(", ")}. A escada já usa os dados atuais; confirme na rodada antes de marcar.
          </span>
          <Link href="/rodada">Conferir</Link>
        </div>
      )}
      {erro && (
        <div className="aviso-faixa perigo">
          <AlertTriangle size={17} /> O cálculo falhou: {erro}
        </div>
      )}

      <section className={`kpis ${calculando ? "recalc" : ""}`} aria-live="polite">
        <div className="kpi destaque">
          <span className="kpi-rot">
            <Target size={15} /> Chance de 14 com {brl(e.orcamento)}
          </span>
          {detalhe ? (
            <>
              <b>{umEm(detalhe.p14)}</b>
              <span className="kpi-pe">
                {pct(detalhe.p14, 2)} · {detalhe.vols.length} {detalhe.vols.length === 1 ? "volante" : "volantes"} · {brl(detalhe.custo)}
              </span>
            </>
          ) : (
            <Skel h={34} w="70%" />
          )}
        </div>
        <div className="kpi">
          <span className="kpi-rot">
            <Ticket size={15} /> Melhor volante único
          </span>
          {detalhe?.unico ? (
            <>
              <b>{umEm(detalhe.unico.p14)}</b>
              <span className="kpi-pe">
                {descricao(detalhe.unico)} · {brl(detalhe.unico.preco)}
                {e.orcamento > 1728 ? " (máximo de um volante)" : ""}
              </span>
            </>
          ) : (
            <Skel h={34} w="70%" />
          )}
        </div>
        <div className="kpi">
          <span className="kpi-rot">
            <Scale size={15} /> Mesmo dinheiro
          </span>
          {detalhe ? (
            detalhe.metodo === "unico" ? (
              <>
                <b>igual</b>
                <span className="kpi-pe">{detalhe.vols.length === 1 ? "com um volante só, vale o melhor volante único" : "aqui o volante único já é o melhor"}</span>
              </>
            ) : (
              <>
                <b className="positivo">+{Math.round(ganho * 100)}% de chance</b>
                <span className="kpi-pe">contra o melhor volante único, nenhuma combinação repetida</span>
              </>
            )
          ) : (
            <Skel h={34} w="60%" />
          )}
        </div>
        <div className="kpi">
          <span className="kpi-rot">
            <Layers size={15} /> 13 ou 14 pontos
          </span>
          {detalhe ? (
            <>
              <b>{pct(detalhe.p13, 1)}</b>
              <span className="kpi-pe">{detalhe.unico?.p13 != null ? `contra ${pct(detalhe.unico.p13, 1)} no volante único` : ""}</span>
            </>
          ) : (
            <Skel h={34} w="50%" />
          )}
        </div>
      </section>

      {detalhe?.sobra && detalhe.unico && (
        <Revela className="sacada">
          <Sparkles size={20} />
          <p>
            No volante único de {brl(detalhe.unico.preco)}, <b>{Math.round(detalhe.sobra.fracFora * 100)}% das apostas</b> vão para combinações que os volantes combinados deixam de fora, e elas valem só{" "}
            <b>{Math.round(detalhe.sobra.massaFora * 100)}% da chance</b> dele. É o preço de cruzar todos os duplos e triplos com todos: inclusive as zebras que precisariam sair juntas.
          </p>
        </Revela>
      )}

      <section className="cartao">
        <div className="cartao-cab">
          <h2>Chance de 14 conforme o valor</h2>
          <span className="cartao-nota">{escadaPronta ? "passe o mouse para ver cada degrau" : "montando os degraus..."}</span>
        </div>
        <GraficoEscada preparo={preparo} escada={escada} detalhe={detalhe} />
      </section>

      <section className="cartao">
        <div className="cartao-cab">
          <h2>Os degraus</h2>
          <span className="cartao-nota">clique num degrau para usar o valor</span>
        </div>
        <div className="tabela-rolagem">
          <table className="tabela-escada">
            <thead>
              <tr>
                <th>Valor</th>
                <th>Custo real</th>
                <th>Volantes</th>
                <th>Chance de 14</th>
                <th>Volante único</th>
                <th>13 ou 14</th>
                <th>R$ 100 a mais compram</th>
              </tr>
            </thead>
            <tbody>
              {DEGRAUS.map((v, i) => {
                const r = escada[i];
                const ant = i > 0 ? escada[i - 1] : null;
                const marg = r && ant ? ((r.p14 - ant.p14) / Math.max(1, r.custo - ant.custo)) * 100 : r ? (r.p14 / Math.max(1, r.custo)) * 100 : 0;
                return (
                  <tr key={v} className={`${i === ativo ? "ativa" : ""} ${i === dobra ? "dobra" : ""}`} onClick={() => muda(v)} tabIndex={0} onKeyDown={(ev) => ev.key === "Enter" && muda(v)}>
                    <td>
                      <b>{brl(v)}</b>
                      {i === dobra && <span className="selo-dobra">a curva dobra aqui</span>}
                    </td>
                    {r ? (
                      <>
                        <td>{brl(r.custo)}</td>
                        <td>{r.vols.length}</td>
                        <td>
                          <b>{umEm(r.p14)}</b> <small>{pct(r.p14, 2)}</small>
                        </td>
                        <td>{r.unico ? umEm(r.unico.p14) : "-"}</td>
                        <td>{pct(r.p13, 1)}</td>
                        <td>+{dec(marg * 100, 2)} pts</td>
                      </>
                    ) : (
                      <td colSpan={6}>
                        <Skel h={12} w="80%" />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="cartao-nota rodape-tab">
          A coluna da direita mostra quanto de chance cada R$ 100 extra compra naquele trecho. Depois da dobra, o mesmo dinheiro compra cada vez menos.
        </p>
      </section>

      <section className="cartao">
        <div className="cartao-cab">
          <h2>
            Volantes para {brl(e.orcamento)} {calculando && <Loader2 size={16} className="gira" />}
          </h2>
          {detalhe && detalhe.vols.length > 0 && (
            <button type="button" className="btn fantasma" onClick={() => copiar(detalhe)}>
              <Copy size={16} /> Copiar volantes
            </button>
          )}
        </div>
        {detalhe ? (
          detalhe.vols.length ? (
            <div className={`volantes ${calculando ? "recalc" : ""}`}>
              {detalhe.vols.map((v, k) => (
                <CartaoVolante key={k} v={v} k={k} nomes={nomes.map((n) => n.curto)} />
              ))}
            </div>
          ) : (
            <p className="vazio-txt">Com esse valor não cabe nem a aposta mínima (um duplo, R$ 4).</p>
          )
        ) : (
          <div className="volantes">
            {[0, 1, 2].map((k) => (
              <div key={k} className="volante">
                <Skel h={18} w="60%" />
                <Skel h={220} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const marcas = (m: number) => COLUNAS.filter((_, o) => m & (1 << o)).join("");
const descricao = (v: Volante) => {
  const p: string[] = [];
  if (v.triplos) p.push(`${v.triplos} ${v.triplos === 1 ? "triplo" : "triplos"}`);
  if (v.duplos) p.push(`${v.duplos} ${v.duplos === 1 ? "duplo" : "duplos"}`);
  return p.join(" e ") || "secos";
};

function CartaoVolante({ v, k, nomes }: { v: Volante; k: number; nomes: string[] }) {
  return (
    <article className="volante" style={{ animationDelay: `${k * 60}ms` }}>
      <header>
        <b>Volante {k + 1}</b>
        <span>
          {descricao(v)} · {v.apostas} apostas · {brl(v.preco)}
        </span>
        <em>chance {pct(v.p14, 3)}</em>
      </header>
      <div className="volante-grade" role="table" aria-label={`Volante ${k + 1}`}>
        <div className="vg-linha vg-cab" role="row">
          <span />
          {COLUNAS.map((c) => (
            <span key={c} role="columnheader">{c}</span>
          ))}
          <span />
        </div>
        {v.sets.map((m, g) => {
          const n = (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
          return (
            <div key={g} className={`vg-linha ${n === 3 ? "triplo" : n === 2 ? "duplo" : ""}`} role="row">
              <span className="vg-jogo" role="rowheader">
                <i>{String(g + 1).padStart(2, "0")}</i> {nomes[g]}
              </span>
              {[0, 1, 2].map((o) => (
                <span key={o} role="cell" className={`vg-cel ${m & (1 << o) ? "on" : ""}`} aria-label={m & (1 << o) ? `marcado ${COLUNAS[o]}` : "vazio"} />
              ))}
              <span className="vg-tipo">{n === 3 ? "T" : n === 2 ? "D" : ""}</span>
            </div>
          );
        })}
      </div>
    </article>
  );
}
