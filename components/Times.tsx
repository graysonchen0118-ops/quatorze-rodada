"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Search, Tag, X } from "lucide-react";
import { useRodada } from "@/lib/store";
import { LIGAS, ORDEM_LIGAS } from "@/lib/mock/ligas";
import type { LigaId, Time } from "@/lib/tipos";
import { norm } from "@/lib/rng";
import { dec } from "@/lib/util";
import { Modal } from "./ui";

type Ordem = "elo" | "nome" | "ataque" | "apelidos";
const POR_PAGINA = 12;

export default function Times() {
  const { e, d, toast } = useRodada();
  const [busca, setBusca] = useState("");
  const [liga, setLiga] = useState<LigaId | "todas">("todas");
  const [ordem, setOrdem] = useState<Ordem>("elo");
  const [pagina, setPagina] = useState(0);
  const [edita, setEdita] = useState<string | null>(null);
  const [novo, setNovo] = useState("");
  const [erro, setErro] = useState("");

  const lista = useMemo(() => {
    const q = norm(busca);
    let l = e.times.filter((t) => (liga === "todas" || t.liga === liga) && (!q || norm(t.nome).includes(q) || t.apelidos.some((a) => a.includes(q))));
    l = [...l].sort((a, b) => {
      if (ordem === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
      if (ordem === "ataque") return b.gfCasa + b.gfFora - (a.gfCasa + a.gfFora);
      if (ordem === "apelidos") return b.apelidos.length - a.apelidos.length;
      return b.elo - a.elo;
    });
    return l;
  }, [e.times, busca, liga, ordem]);

  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pg = Math.min(pagina, paginas - 1);
  const visiveis = lista.slice(pg * POR_PAGINA, pg * POR_PAGINA + POR_PAGINA);
  const time = e.times.find((t) => t.id === edita) ?? null;
  const conflitos = (apelido: string, dono: string) => e.times.filter((t) => t.id !== dono && t.apelidos.includes(apelido));

  const adicionar = () => {
    if (!time) return;
    const a = norm(novo);
    if (!a) return setErro("Escreva o apelido como aparece na grade.");
    if (a.length < 3) return setErro("Apelido muito curto: com menos de 3 letras ele confunde a busca.");
    if (time.apelidos.includes(a)) return setErro("Esse apelido já está cadastrado para este time.");
    setErro("");
    d({ t: "apelido-add", timeId: time.id, apelido: a });
    setNovo("");
    const outros = conflitos(a, time.id);
    toast(outros.length ? `"${a}" também é usado por ${outros.map((t) => t.nome).join(", ")}. O adversário vai decidir na conferência.` : `"${a}" agora leva a ${time.nome}. Vale a partir da próxima coleta.`, outros.length ? "alerta" : "ok");
  };

  return (
    <div className="pagina">
      <section className="cab-pagina">
        <div>
          <p className="sobretitulo">Base de times · {e.times.length} clubes</p>
          <h1>Times e apelidos</h1>
          <p className="lead">É daqui que sai a conferência da grade: o nome que a Caixa escreve, os apelidos que você usa e os números que o modelo lê de cada time.</p>
        </div>
      </section>

      <section className="filtros" aria-label="Filtros">
        <label className="busca">
          <Search size={16} />
          <input
            value={busca}
            onChange={(ev) => {
              setBusca(ev.target.value);
              setPagina(0);
            }}
            placeholder="Buscar por nome ou apelido"
            aria-label="Buscar time"
          />
        </label>
        <div className="chips" role="group" aria-label="Filtrar por liga">
          <button type="button" className={`chip ${liga === "todas" ? "on" : ""}`} onClick={() => { setLiga("todas"); setPagina(0); }}>
            Todas
          </button>
          {ORDEM_LIGAS.map((l) => (
            <button key={l} type="button" className={`chip ${liga === l ? "on" : ""}`} onClick={() => { setLiga(l); setPagina(0); }}>
              {LIGAS[l].nome.replace("Brasileirão ", "")}
            </button>
          ))}
        </div>
        <label className="seletor">
          <span>Ordenar</span>
          <select value={ordem} onChange={(ev) => setOrdem(ev.target.value as Ordem)}>
            <option value="elo">Maior Elo</option>
            <option value="ataque">Mais gols</option>
            <option value="nome">Nome</option>
            <option value="apelidos">Mais apelidos</option>
          </select>
        </label>
      </section>

      <section className="cartao">
        {visiveis.length === 0 ? (
          <div className="vazio">
            <Search size={22} />
            <b>Nenhum time com &quot;{busca}&quot;.</b>
            <span>Se ele aparece na grade com outro nome, cadastre o apelido no time certo.</span>
          </div>
        ) : (
          <div className="tabela-rolagem">
            <table className="tabela-times">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Liga</th>
                  <th>Elo</th>
                  <th>Gols em casa</th>
                  <th>Gols fora</th>
                  <th>xG</th>
                  <th>Jogos na base</th>
                  <th>Apelidos</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visiveis.map((t) => (
                  <Linha key={t.id} t={t} onEditar={() => { setErro(""); setNovo(""); setEdita(t.id); }} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="paginacao">
          <span>
            {lista.length} times · página {pg + 1} de {paginas}
          </span>
          <div>
            <button type="button" className="icono-btn" aria-label="Página anterior" disabled={pg === 0} onClick={() => setPagina(pg - 1)}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="icono-btn" aria-label="Próxima página" disabled={pg >= paginas - 1} onClick={() => setPagina(pg + 1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      <Modal aberto={!!time} titulo={time ? `Apelidos de ${time.nome}` : "Apelidos"} onFechar={() => setEdita(null)} ancho={540}>
        {time && (
          <div className="form">
            <p className="form-nota">Quando a grade traz um destes textos, o sistema procura este time. Se o mesmo apelido serve a mais de um clube, quem decide é o adversário do fim de semana.</p>
            <div className="apelidos">
              {time.apelidos.map((a) => {
                const outros = conflitos(a, time.id);
                return (
                  <span key={a} className={`apelido ${outros.length ? "dividido" : ""}`} title={outros.length ? `também: ${outros.map((o) => o.nome).join(", ")}` : undefined}>
                    <Tag size={12} /> {a}
                    {outros.length > 0 && <small>+{outros.length}</small>}
                    <button
                      type="button"
                      aria-label={`Remover ${a}`}
                      onClick={() => {
                        if (time.apelidos.length === 1) return setErro("O time precisa de pelo menos um nome para a busca.");
                        d({ t: "apelido-del", timeId: time.id, apelido: a });
                        toast(`"${a}" removido de ${time.nome}.`, "info");
                      }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                );
              })}
            </div>
            <form
              className="apelido-novo"
              onSubmit={(ev) => {
                ev.preventDefault();
                adicionar();
              }}
            >
              <input value={novo} onChange={(ev) => setNovo(ev.target.value)} placeholder="Novo apelido, por exemplo GALO" aria-label="Novo apelido" />
              <button type="submit" className="btn primario">
                <Plus size={16} /> Adicionar
              </button>
            </form>
            {erro && (
              <p className="form-erro" role="alert">
                <AlertTriangle size={15} /> {erro}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Linha({ t, onEditar }: { t: Time; onEditar: () => void }) {
  const L = LIGAS[t.liga];
  return (
    <tr>
      <td>
        <b>{t.nome}</b>
        <small className="sub">{t.origem}</small>
      </td>
      <td>{L.nome.replace("Brasileirão ", "")}</td>
      <td className="num">{t.elo}</td>
      <td className="num">
        {dec(t.gfCasa)} <small>pró</small> · {dec(t.gsCasa)} <small>contra</small>
      </td>
      <td className="num">
        {dec(t.gfFora)} <small>pró</small> · {dec(t.gsFora)} <small>contra</small>
      </td>
      <td className="num">{t.xgPro != null ? `${dec(t.xgPro)} / ${dec(t.xgContra!)}` : <span className="sem">sem xG</span>}</td>
      <td className="num">
        {t.jogos}
        {t.jogos < 40 && <span className="pouco">pouco histórico</span>}
      </td>
      <td>
        <span className="apelidos-mini">
          {t.apelidos.slice(0, 2).map((a) => (
            <span key={a}>{a}</span>
          ))}
          {t.apelidos.length > 2 && <span>+{t.apelidos.length - 2}</span>}
        </span>
      </td>
      <td>
        <button type="button" className="btn mini fantasma" onClick={onEditar}>
          <Tag size={14} /> Apelidos
        </button>
      </td>
    </tr>
  );
}
