import type { Liga, LigaId } from "../tipos";

export const LIGAS: Record<LigaId, Liga> = {
  "bra-a": { id: "bra-a", nome: "Brasileirão Série A", pais: "Brasil", temXg: false, casas: 6, mediaCasa: 1.42, mediaFora: 1.02 },
  "bra-b": { id: "bra-b", nome: "Brasileirão Série B", pais: "Brasil", temXg: false, casas: 3, mediaCasa: 1.3, mediaFora: 0.92 },
  eng: { id: "eng", nome: "Premier League", pais: "Inglaterra", temXg: true, casas: 8, mediaCasa: 1.58, mediaFora: 1.3 },
  esp: { id: "esp", nome: "La Liga", pais: "Espanha", temXg: true, casas: 8, mediaCasa: 1.48, mediaFora: 1.12 },
  ita: { id: "ita", nome: "Serie A", pais: "Itália", temXg: true, casas: 8, mediaCasa: 1.42, mediaFora: 1.18 },
  ger: { id: "ger", nome: "Bundesliga", pais: "Alemanha", temXg: true, casas: 8, mediaCasa: 1.72, mediaFora: 1.4 },
  fra: { id: "fra", nome: "Ligue 1", pais: "França", temXg: true, casas: 7, mediaCasa: 1.5, mediaFora: 1.2 },
};

export const ORDEM_LIGAS: LigaId[] = ["bra-a", "bra-b", "eng", "esp", "ita", "ger", "fra"];
