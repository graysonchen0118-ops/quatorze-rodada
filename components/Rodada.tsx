"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, CheckCircle2, ChevronDown, Clock3, Eye, Loader2, Pencil, Plus, RefreshCw, Search, ShieldAlert, Trash2, TrendingUp, XCircle, Zap } from "lucide-react";
import { useRodada } from "@/lib/store";
import { PARTIDAS } from "@/lib/mock/partidas";
import { LIGAS } from "@/lib/mock/ligas";
import { ODD_VELHA_MIN } from "@/lib/modelo";
import type { Analise, JogoGrade } from "@/lib/tipos";
import { COLUNAS, NOME_COL, dec, idade, pct } from "@/lib/util";
import { Modal, Revela, Skel } from "./ui";
import DetalheJogo from "./DetalheJogo";
import { BarraChance } from "./BarraChance";

type Filtro = "todos" | "valor" | "zebra" | "conferir";
type Ordem = "grade" | "equilibrio" | "favorito";

const SIT: Record<string, { txt: string; cls: string; icone: typeof CheckCircle2 }> = {
  ok: { txt: "Conferido", cls: "ok", icone: CheckCircle2 },
  confirmado: { txt: "Confirmado por você", cls: "ok", icone: BadgeCheck },
  adversario: { txt: "Conferido pelo adversário", cls: "ambar", icone: CheckCircle2 },
  revisar: { txt: "Confira a data", cls: "perigo", icone: AlertTriangle },
  "nao-encontrado": { txt: "Não encontrado", cls: "perigo", icone: XCircle },
  erro: { txt: "Falhou na API", cls: "perigo", icone: XCircle },
  buscando: { txt: "Buscando", cls: "mudo", icone: Loader2 },
  pendente: { txt: "Na fila", cls: "mudo", icone: Clock3 },
};

export default function Rodada() {
  const { e, d, analises, pendentes, atualizar, refazer, editar, adicionar, timePorId, toast } = useRodada();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [ordem, setOrdem] = useState<Ordem>("grade");
  const [detalhe, setDetalhe] = useState<string | null>(null);
  const [edita, setEdita] = useState<{ id: string | null; m: string; v: string } | null>(null);
  const [apaga, setApaga] = useState<JogoGrade | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState("");

  const contagem = useMemo(() => {
    let valor = 0, zebra = 0, velha = 0;
    e.grade.forEach((g) => {
      const a = analises[g.id];
      if (a?.sinal.tipo === "valor") valor++;
      if (a?.sinal.tipo === "zebra") zebra++;
      if (g.odds && g.odds.idadeMin > ODD_VELHA_MIN) velha++;
    });
    return { valor, zebra, velha };
  }, [e.grade, analises]);

  const nomeJogo = (g: JogoGrade) => {
    const p = PARTIDAS.find((x) => x.id === g.partidaId);
    if (!p) return `${g.textoMandante} x ${g.textoVisitante}`;
    return `${timePorId(p.mandante)?.nome} x ${timePorId(p.visitante)?.nome}`;
  };

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    let l = e.grade.filter((g) => {
      if (q && !(`${g.textoMandante} ${g.textoVisitante} ${nomeJogo(g)}`.toLowerCase().includes(q))) return false;
      const a = analises[g.id];
      if (filtro === "valor") return a?.sinal.tipo === "valor";
      if (filtro === "zebra") return a?.sinal.tipo === "zebra";
      if (filtro === "conferir") return !["ok", "adversario", "confirmado"].includes(g.situacao);
      return true;
    });
    if (ordem !== "grade") {
      const chave = (g: JogoGrade) => {
        const a = analises[g.id];
        if (!a) return ordem === "equilibrio" ? 9 : -9;
        return Math.max(...a.p);
      };
      l = [...l].sort((x, y) => (ordem === "equilibrio" ? chave(x) - chave(y) : chave(y) - chave(x)));
    }
    return l;
  }, [e.grade, analises, busca, filtro, ordem]); // eslint-disable-line react-hooks/exhaustive-deps

  const salvar = async () => {
    if (!edita) return;
    const m = edita.m.trim();
    const v = edita.v.trim();
    if (!m || !v) return setErroForm("Preencha mandante e visitante, como estão na grade.");
    if (m.toLowerCase() === v.toLowerCase()) return setErroForm("Mandante e visitante não podem ser o mesmo time.");
    setErroForm("");
    setSalvando(true);
    const id = edita.id;
    setEdita(null);
    if (id) await editar(id, m, v);
    else await adicionar(m, v);
    setSalvando(false);
  };

  const sugestoes = useMemo(() => Array.from(new Set(e.times.flatMap((t) => [t.nome, ...t.apelidos.map((a) => a.charAt(0) + a.slice(1).toLowerCase())]))).sort(), [e.times]);
  const jogoDetalhe = e.grade.find((g) => g.id === detalhe) ?? null;

  return (
    <div className="pagina">
      <section className="cab-pagina camada" style={{ ["--vel" as string]: "0.06" }}>
        <div>
          <p className="sobretitulo">Concurso da semana · {e.grade.length} jogos</p>
          <h1>Rodada da semana</h1>
          <p className="lead">
            Cada linha liga o texto da grade à partida certa na API, calcula a chance justa de 1, meio e 2 e compara com o mercado sem a margem das casas.
          </p>
        </div>
        <div className="cab-acoes">
          <button type="button" className="btn primario" onClick={() => atualizar()} disabled={e.coletando}>
            <RefreshCw size={17} className={e.coletando ? "gira" : ""} />
            {e.coletando ? "Coletando..." : "Atualizar dados"}
          </button>
          <span className="cab-nota">
            <Clock3 size={14} /> Última coleta: {e.coleta}
          </span>
        </div>
      </section>

      <section className="resumo" aria-label="Resumo da rodada">
        <Revela className="tile" atraso={0}>
          <span className="tile-rot">Jogos conferidos</span>
          <b>
            {e.grade.length - pendentes.length}
            <small>/{e.grade.length}</small>
          </b>
          <span className={`tile-pe ${pendentes.length ? "perigo" : "ok"}`}>{pendentes.length ? `${pendentes.length} para conferir` : "Grade pronta"}</span>
        </Revela>
        <Revela className="tile" atraso={70}>
          <span className="tile-rot">Sinais de valor</span>
          <b>{contagem.valor}</b>
          <span className="tile-pe">modelo acima do mercado</span>
        </Revela>
        <Revela className="tile" atraso={140}>
          <span className="tile-rot">Risco de zebra</span>
          <b>{contagem.zebra}</b>
          <span className="tile-pe">favorito mais caro que a chance</span>
        </Revela>
        <Revela className="tile" atraso={210}>
          <span className="tile-rot">Odds velhas</span>
          <b>{contagem.velha}</b>
          <span className={`tile-pe ${contagem.velha ? "ambar" : ""}`}>{contagem.velha ? "comparação suspensa" : "todas com menos de 24 h"}</span>
        </Revela>
      </section>

      <section className="filtros" aria-label="Filtros">
        <label className="busca">
          <Search size={16} />
          <input value={busca} onChange={(ev) => setBusca(ev.target.value)} placeholder="Buscar time" aria-label="Buscar time" />
        </label>
        <div className="chips" role="group" aria-label="Filtrar por sinal">
          {(
            [
              ["todos", "Todos"],
              ["valor", "Valor"],
              ["zebra", "Zebra"],
              ["conferir", "Para conferir"],
            ] as [Filtro, string][]
          ).map(([k, t]) => (
            <button key={k} type="button" className={`chip ${filtro === k ? "on" : ""}`} onClick={() => setFiltro(k)} aria-pressed={filtro === k}>
              {t}
            </button>
          ))}
        </div>
        <label className="seletor">
          <span>Ordenar</span>
          <select value={ordem} onChange={(ev) => setOrdem(ev.target.value as Ordem)}>
            <option value="grade">Ordem da grade</option>
            <option value="equilibrio">Mais equilibrados</option>
            <option value="favorito">Favoritos mais claros</option>
          </select>
        </label>
      </section>

      <div className="legenda" aria-hidden="true">
        {COLUNAS.map((c, i) => (
          <span key={c}>
            <i className={`cor c${i}`} /> {NOME_COL[i]}
          </span>
        ))}
        <span className="legenda-nota">a faixa clara mostra a margem de incerteza do modelo</span>
      </div>

      <section className="grade-lista" aria-label="Jogos da grade">
        {lista.length === 0 && (
          <div className="vazio">
            <Search size={22} />
            <b>Nenhum jogo com esse filtro.</b>
            <button type="button" className="btn fantasma" onClick={() => { setBusca(""); setFiltro("todos"); }}>
              Limpar filtros
            </button>
          </div>
        )}
        {lista.map((g, i) => (
          <Linha
            key={g.id}
            g={g}
            a={analises[g.id]}
            nome={nomeJogo(g)}
            i={i}
            onDetalhe={() => setDetalhe(g.id)}
            onEditar={() => { setErroForm(""); setEdita({ id: g.id, m: g.textoMandante, v: g.textoVisitante }); }}
            onApagar={() => setApaga(g)}
            onRefazer={() => refazer(g.id)}
            onConfirmar={() => {
              d({ t: "linha", id: g.id, mud: { situacao: "confirmado", nota: "Você confirmou a data remarcada desta partida." } });
              toast(`${nomeJogo(g)} confirmado. A partida entra na escada.`, "ok");
            }}
            timeNome={(id) => timePorId(id)?.nome ?? id}
          />
        ))}
        {e.grade.length < 14 && (
          <button type="button" className="add-jogo" onClick={() => { setErroForm(""); setEdita({ id: null, m: "", v: "" }); }}>
            <Plus size={18} /> Adicionar jogo ({e.grade.length} de 14)
          </button>
        )}
      </section>

      <Revela className="faixa-cta">
        <div>
          <b>Com os 14 jogos conferidos, a escada monta os volantes para o valor da rodada.</b>
          <span>As porcentagens desta página são a entrada do otimizador.</span>
        </div>
        <Link href="/escada" className="btn primario">
          <TrendingUp size={17} /> Montar a escada <ArrowRight size={16} />
        </Link>
      </Revela>

      <DetalheJogo jogo={jogoDetalhe} analise={jogoDetalhe ? analises[jogoDetalhe.id] : null} onFechar={() => setDetalhe(null)} />

      <Modal aberto={!!edita} titulo={edita?.id ? "Editar jogo da grade" : "Adicionar jogo à grade"} onFechar={() => setEdita(null)} ancho={520}>
        {edita && (
          <form
            className="form"
            onSubmit={(ev) => {
              ev.preventDefault();
              salvar();
            }}
          >
            <p className="form-nota">Escreva como está na grade da Caixa. O sistema procura o time pelo nome e pelos apelidos cadastrados.</p>
            <label>
              Mandante
              <input list="sug-times" value={edita.m} onChange={(ev) => setEdita({ ...edita, m: ev.target.value })} autoFocus />
            </label>
            <label>
              Visitante
              <input list="sug-times" value={edita.v} onChange={(ev) => setEdita({ ...edita, v: ev.target.value })} />
            </label>
            <datalist id="sug-times">
              {sugestoes.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            {erroForm && (
              <p className="form-erro" role="alert">
                <AlertTriangle size={15} /> {erroForm}
              </p>
            )}
            <div className="form-acoes">
              <button type="button" className="btn fantasma" onClick={() => setEdita(null)}>
                Cancelar
              </button>
              <button type="submit" className="btn primario" disabled={salvando}>
                {edita.id ? "Salvar e conferir" : "Adicionar e conferir"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal aberto={!!apaga} titulo="Tirar jogo da grade" onFechar={() => setApaga(null)} ancho={460}>
        {apaga && (
          <div className="form">
            <p>
              <b>{nomeJogo(apaga)}</b> sai da grade. A escada só volta a calcular quando a grade tiver 14 jogos de novo.
            </p>
            <div className="form-acoes">
              <button type="button" className="btn fantasma" onClick={() => setApaga(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn perigo"
                onClick={() => {
                  d({ t: "remover", id: apaga.id });
                  toast(`${nomeJogo(apaga)} saiu da grade.`, "info");
                  setApaga(null);
                }}
              >
                <Trash2 size={16} /> Tirar da grade
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Linha({ g, a, nome, i, onDetalhe, onEditar, onApagar, onRefazer, onConfirmar, timeNome }: { g: JogoGrade; a: Analise | null; nome: string; i: number; onDetalhe: () => void; onEditar: () => void; onApagar: () => void; onRefazer: () => void; onConfirmar: () => void; timeNome: (id: string) => string }) {
  const [verCand, setVerCand] = useState(false);
  const p = PARTIDAS.find((x) => x.id === g.partidaId);
  const s = SIT[g.situacao];
  const Icone = s.icone;
  const buscando = g.situacao === "buscando" || g.situacao === "pendente";
  const velha = g.odds && g.odds.idadeMin > ODD_VELHA_MIN;
  return (
    <article className={`linha sit-${g.situacao}`} style={{ animationDelay: `${Math.min(i, 14) * 35}ms` }}>
      <div className="linha-num">{String(g.ordem).padStart(2, "0")}</div>

      <div className="linha-jogo">
        <b>{nome}</b>
        <span className="linha-meta">
          {p ? `${LIGAS[p.liga].nome} · ${p.quando}` : "partida ainda não ligada"}
          {g.textoMandante && nome !== `${g.textoMandante} x ${g.textoVisitante}` && <em> · na grade: {g.textoMandante} x {g.textoVisitante}</em>}
        </span>
        <span className={`sit ${s.cls}`}>
          <Icone size={14} className={g.situacao === "buscando" ? "gira" : ""} />
          {buscando && g.etapa ? g.etapa : s.txt}
          {g.candidatos && !buscando && (
            <button type="button" className="sit-mais" onClick={() => setVerCand((x) => !x)} aria-expanded={verCand}>
              {verCand ? "fechar" : `${g.candidatos.lista.length} candidatos`} <ChevronDown size={13} className={verCand ? "vira" : ""} />
            </button>
          )}
        </span>
        {verCand && g.candidatos && (
          <ul className="candidatos">
            {g.candidatos.lista.map((c) => (
              <li key={c.timeId} className={c.achou ? "achou" : ""}>
                {c.achou ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                <b>{timeNome(c.timeId)}</b> <span>{c.nota}</span>
              </li>
            ))}
          </ul>
        )}
        {g.nota && !buscando && ["revisar", "nao-encontrado", "erro"].includes(g.situacao) && <p className="linha-aviso">{g.nota}</p>}
        {!buscando && g.situacao === "revisar" && g.partidaId && (
          <div className="linha-botoes">
            <button type="button" className="btn mini primario" onClick={onConfirmar}>
              <BadgeCheck size={14} /> Confirmar esta partida
            </button>
            <button type="button" className="btn mini fantasma" onClick={onEditar}>
              <Pencil size={14} /> Corrigir a grade
            </button>
          </div>
        )}
        {!buscando && g.situacao === "nao-encontrado" && (
          <div className="linha-botoes">
            <button type="button" className="btn mini primario" onClick={onEditar}>
              <Pencil size={14} /> Corrigir o nome
            </button>
          </div>
        )}
        {!buscando && g.situacao === "erro" && (
          <div className="linha-botoes">
            <button type="button" className="btn mini primario" onClick={onRefazer}>
              <RefreshCw size={14} /> Tentar de novo
            </button>
          </div>
        )}
      </div>

      <div className="linha-chance">
        {buscando ? (
          <div className="skel-pilha">
            <Skel h={22} />
            <Skel w="60%" h={10} />
          </div>
        ) : a ? (
          <>
            <BarraChance p={a.p} faixa={a.faixa} />
            <span className="linha-sub">
              placar mais provável {a.placar} · faixa ±{dec(a.faixa, 1)} pts
            </span>
          </>
        ) : (
          <span className="linha-sub">sem dados para calcular</span>
        )}
      </div>

      <div className="linha-mercado">
        {buscando ? (
          <Skel w="80%" h={14} />
        ) : a?.mercado ? (
          <>
            <span className="mercado-nums">
              {a.mercado.map((x, k) => (
                <span key={k}>
                  <small>{COLUNAS[k]}</small>
                  {Math.round(x * 100)}
                </span>
              ))}
            </span>
            <span className={`idade ${velha ? "velha" : ""}`}>
              <Clock3 size={12} /> {velha ? "odd velha, " : ""}
              {idade(g.odds!.idadeMin)}
            </span>
          </>
        ) : (
          <span className="linha-sub">sem odds no mercado</span>
        )}
      </div>

      <div className="linha-sinal">
        {!buscando && a && (
          <span className={`sinal s-${a.sinal.tipo}`}>
            {a.sinal.tipo === "valor" ? <Zap size={14} /> : a.sinal.tipo === "zebra" ? <ShieldAlert size={14} /> : a.sinal.tipo === "suspenso" ? <Clock3 size={14} /> : <CheckCircle2 size={14} />}
            {a.sinal.texto}
            {(a.sinal.tipo === "valor" || a.sinal.tipo === "zebra") && <em>{(a.sinal.dif > 0 ? "+" : "−") + dec(Math.abs(a.sinal.dif * 100), 1)}</em>}
          </span>
        )}
        {!buscando && a && <span className={`conf c-${a.confianca}`}>Confiança {a.confianca === "alta" ? "alta" : a.confianca === "media" ? "média" : "baixa"}</span>}
      </div>

      <div className="linha-acoes">
        <button type="button" className="icono-btn" aria-label={`Detalhe de ${nome}`} onClick={onDetalhe} disabled={!a}>
          <Eye size={17} />
        </button>
        <button type="button" className="icono-btn" aria-label={`Editar ${nome}`} onClick={onEditar} disabled={buscando}>
          <Pencil size={16} />
        </button>
        <button type="button" className="icono-btn" aria-label={`Tirar ${nome} da grade`} onClick={onApagar} disabled={buscando}>
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

export const pctCol = (p: number) => pct(p, 0);
