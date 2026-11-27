import type { Partida } from "../tipos";

// Partidas que a API devolve para o fim de semana do concurso.
export const PARTIDAS: Partida[] = [
  { id: "p01", liga: "bra-a", mandante: "flamengo", visitante: "bahia", quando: "Sáb 18:30", naJanela: true },
  { id: "p02", liga: "bra-a", mandante: "palmeiras", visitante: "fluminense", quando: "Sáb 21:00", naJanela: true },
  { id: "p03", liga: "bra-a", mandante: "atletico-mg", visitante: "vasco", quando: "Dom 16:00", naJanela: true },
  { id: "p04", liga: "bra-a", mandante: "corinthians", visitante: "gremio", quando: "Dom 16:00", naJanela: true },
  { id: "p05", liga: "bra-a", mandante: "internacional", visitante: "sao-paulo", quando: "Dom 18:30", naJanela: true },
  { id: "p06", liga: "bra-a", mandante: "botafogo", visitante: "cruzeiro", quando: "Dom 18:30", naJanela: true },
  { id: "p07", liga: "bra-a", mandante: "remo", visitante: "santos", quando: "Seg 20:00", naJanela: false },
  { id: "p08", liga: "eng", mandante: "arsenal", visitante: "chelsea", quando: "Sáb 14:30", naJanela: true },
  { id: "p09", liga: "eng", mandante: "liverpool", visitante: "newcastle", quando: "Dom 13:30", naJanela: true },
  { id: "p10", liga: "esp", mandante: "real-madrid", visitante: "atletico-madrid", quando: "Sáb 17:00", naJanela: true },
  { id: "p11", liga: "ita", mandante: "inter", visitante: "napoli", quando: "Dom 16:45", naJanela: true },
  { id: "p12", liga: "ger", mandante: "bayern", visitante: "leverkusen", quando: "Sáb 14:30", naJanela: true },
  { id: "p13", liga: "fra", mandante: "psg", visitante: "marseille", quando: "Dom 16:45", naJanela: true },
  { id: "p14", liga: "ita", mandante: "milan", visitante: "juventus", quando: "Sáb 16:45", naJanela: true },
  { id: "p15", liga: "bra-a", mandante: "athletico-pr", visitante: "vitoria", quando: "Sáb 19:00", naJanela: true },
  { id: "p16", liga: "bra-a", mandante: "chapecoense", visitante: "bragantino", quando: "Sáb 16:00", naJanela: true },
  { id: "p17", liga: "bra-a", mandante: "mirassol", visitante: "coritiba", quando: "Dom 11:00", naJanela: true },
  { id: "p18", liga: "eng", mandante: "man-city", visitante: "aston-villa", quando: "Sáb 12:00", naJanela: true },
  { id: "p19", liga: "esp", mandante: "barcelona", visitante: "villarreal", quando: "Dom 17:00", naJanela: true },
  { id: "p20", liga: "esp", mandante: "athletic", visitante: "betis", quando: "Sáb 12:15", naJanela: true },
  { id: "p21", liga: "ita", mandante: "roma", visitante: "atalanta", quando: "Dom 14:00", naJanela: true },
  { id: "p22", liga: "ger", mandante: "dortmund", visitante: "leipzig", quando: "Sáb 11:30", naJanela: true },
  { id: "p23", liga: "fra", mandante: "monaco", visitante: "lyon", quando: "Sáb 13:00", naJanela: true },
  { id: "p24", liga: "fra", mandante: "lille", visitante: "lens", quando: "Dom 13:00", naJanela: true },
];
