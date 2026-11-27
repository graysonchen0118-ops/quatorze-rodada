import type { JogoGrade, Time } from "../tipos";
import { PARTIDAS } from "./partidas";
import { LIGAS } from "./ligas";
import { MERCADO_SEXTA, geraOdds } from "./odds";
import { resolve } from "../coleta";

// O que o usuário digitou na grade da semana, como aparece no volante.
export const TEXTOS: [string, string][] = [
  ["Flamengo", "Bahia"],
  ["Palmeiras", "Fluminense"],
  ["Atlético", "Vasco"],
  ["Corinthians", "Grêmio"],
  ["Internacional", "São Paulo"],
  ["Botafogo", "Cruzeiro"],
  ["Remo", "Santos"],
  ["Arsenal", "Chelsea"],
  ["Liverpool", "Newcastle"],
  ["Real Madrid", "Atlético de Madrid"],
  ["Inter", "Napoli"],
  ["Bayern", "Leverkusen"],
  ["PSG", "Marseille"],
  ["Milan", "Juventus"],
];

export const COLETA_SEXTA = "sexta, 22:10";

export function gradeInicial(times: Time[]): JogoGrade[] {
  return TEXTOS.map(([m, v], i) => {
    const r = resolve(m, v, times, PARTIDAS);
    const partida = PARTIDAS.find((p) => p.id === r.partidaId);
    const idadeMin = partida?.id === "p04" ? 52 * 60 : 14 * 60;
    const odds = partida ? geraOdds(partida.id, MERCADO_SEXTA[partida.id] ?? null, LIGAS[partida.liga].casas, idadeMin, "sexta") : null;
    return { id: `g${i + 1}`, ordem: i + 1, textoMandante: m, textoVisitante: v, situacao: r.situacao, partidaId: r.partidaId, candidatos: r.candidatos, nota: r.nota, odds, etapa: "" };
  });
}
