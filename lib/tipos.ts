export type LigaId = "bra-a" | "bra-b" | "eng" | "esp" | "ita" | "ger" | "fra";

export interface Liga {
  id: LigaId;
  nome: string;
  pais: string;
  temXg: boolean;
  casas: number;
  mediaCasa: number;
  mediaFora: number;
}

export interface Time {
  id: string;
  nome: string;
  curto: string;
  origem: string;
  liga: LigaId;
  apelidos: string[];
  elo: number;
  jogos: number;
  gfCasa: number;
  gsCasa: number;
  gfFora: number;
  gsFora: number;
  xgPro: number | null;
  xgContra: number | null;
  forma: string;
}

export interface Partida {
  id: string;
  liga: LigaId;
  mandante: string;
  visitante: string;
  quando: string;
  naJanela: boolean;
}

export interface Casa {
  nome: string;
  o: [number, number, number];
}

export interface Odds {
  casas: Casa[];
  idadeMin: number;
}

export type Situacao = "pendente" | "buscando" | "ok" | "adversario" | "revisar" | "erro" | "nao-encontrado" | "confirmado";

export interface Candidato {
  timeId: string;
  achou: boolean;
  nota: string;
}

export interface JogoGrade {
  id: string;
  ordem: number;
  textoMandante: string;
  textoVisitante: string;
  situacao: Situacao;
  partidaId: string | null;
  candidatos: { lado: "mandante" | "visitante"; lista: Candidato[] } | null;
  nota: string;
  odds: Odds | null;
  etapa: string;
}

export type Confianca = "alta" | "media" | "baixa";

export interface Sinal {
  tipo: "valor" | "zebra" | "neutro" | "suspenso" | "sem-odds";
  col: 0 | 1 | 2 | null;
  dif: number;
  texto: string;
}

export interface Analise {
  p: [number, number, number];
  poisson: [number, number, number];
  elo: [number, number, number];
  pesoElo: number;
  lambdas: [number, number];
  matriz: number[][];
  placar: string;
  faixa: number;
  confianca: Confianca;
  motivos: string[];
  mercado: [number, number, number] | null;
  margem: number | null;
  sinal: Sinal;
}

export interface Toast {
  id: string;
  texto: string;
  tono: "ok" | "alerta" | "info";
}
