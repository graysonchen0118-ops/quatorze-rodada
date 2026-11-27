import type { Candidato, JogoGrade, Partida, Situacao, Time } from "./tipos";
import { norm } from "./rng";

export interface Resolucao {
  situacao: Situacao;
  partidaId: string | null;
  candidatos: JogoGrade["candidatos"];
  nota: string;
}

const achaTimes = (txt: string, times: Time[]) => {
  const t = norm(txt);
  return times.filter((x) => norm(x.nome) === t || x.apelidos.includes(t));
};

/** Liga o texto da grade à partida certa: nome, apelido e, se o nome serve a mais de um time, o adversário decide. */
export function resolve(textoM: string, textoV: string, times: Time[], partidas: Partida[]): Resolucao {
  const cm = achaTimes(textoM, times);
  const cv = achaTimes(textoV, times);
  if (!cm.length || !cv.length) {
    const qual = !cm.length ? textoM : textoV;
    return { situacao: "nao-encontrado", partidaId: null, candidatos: null, nota: `Nenhum time da base atende por "${qual.trim()}". Corrija o nome ou cadastre o apelido em Times.` };
  }
  const pares: { p: Partida; m: Time; v: Time }[] = [];
  for (const m of cm) for (const v of cv) {
    const p = partidas.find((x) => x.mandante === m.id && x.visitante === v.id);
    if (p) pares.push({ p, m, v });
  }
  const ambiguo = cm.length > 1 ? "mandante" : cv.length > 1 ? "visitante" : null;
  const lista = (lado: "mandante" | "visitante"): Candidato[] => {
    const grupo = lado === "mandante" ? cm : cv;
    return grupo.map((t) => {
      const par = pares.find((x) => (lado === "mandante" ? x.m.id : x.v.id) === t.id);
      if (par) return { timeId: t.id, achou: true, nota: `joga ${par.p.quando}` };
      const outro = partidas.find((x) => x.mandante === t.id || x.visitante === t.id);
      if (outro) {
        const adv = times.find((z) => z.id === (outro.mandante === t.id ? outro.visitante : outro.mandante));
        return { timeId: t.id, achou: false, nota: `joga contra ${adv?.nome ?? "outro time"}` };
      }
      return { timeId: t.id, achou: false, nota: "sem jogo neste fim de semana" };
    });
  };
  const candidatos = ambiguo ? { lado: ambiguo as "mandante" | "visitante", lista: lista(ambiguo) } : null;
  if (pares.length === 0) return { situacao: "nao-encontrado", partidaId: null, candidatos, nota: "A API não tem essa partida no fim de semana. Confira a grade." };
  if (pares.length > 1) return { situacao: "revisar", partidaId: null, candidatos, nota: "Mais de uma partida combina com esse texto. Escolha a certa." };
  const { p } = pares[0];
  if (!p.naJanela) return { situacao: "revisar", partidaId: p.id, candidatos, nota: `A API marca este jogo para ${p.quando}, fora do fim de semana da grade. Confira se foi remarcado.` };
  if (ambiguo) return { situacao: "adversario", partidaId: p.id, candidatos, nota: `${candidatos!.lista.length} times atendem por "${(ambiguo === "mandante" ? textoM : textoV).trim()}". Só um joga contra ${ambiguo === "mandante" ? textoV.trim() : textoM.trim()}.` };
  return { situacao: "ok", partidaId: p.id, candidatos: null, nota: "" };
}
