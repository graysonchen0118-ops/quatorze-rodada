import type { LigaId, Time } from "../tipos";
import { LIGAS } from "./ligas";
import { semente } from "../rng";

// [id, nome, curto, origem, liga, ataque, defesa (menor = melhor), elo, jogos na base, apelidos]
type Spec = [string, string, string, string, LigaId, number, number, number, number, string[]];

const SPECS: Spec[] = [
  ["flamengo", "Flamengo", "FLA", "RJ", "bra-a", 1.42, 0.72, 1868, 72, ["FLAMENGO", "FLAMENGO RJ", "MENGAO"]],
  ["palmeiras", "Palmeiras", "PAL", "SP", "bra-a", 1.34, 0.74, 1852, 72, ["PALMEIRAS", "PALMEIRAS SP", "VERDAO"]],
  ["cruzeiro", "Cruzeiro", "CRU", "MG", "bra-a", 1.18, 0.82, 1796, 72, ["CRUZEIRO", "CRUZEIRO MG"]],
  ["botafogo", "Botafogo", "BOT", "RJ", "bra-a", 1.12, 0.88, 1774, 72, ["BOTAFOGO", "BOTAFOGO RJ"]],
  ["fluminense", "Fluminense", "FLU", "RJ", "bra-a", 1.08, 0.9, 1762, 72, ["FLUMINENSE", "FLUMINENSE RJ"]],
  ["bahia", "Bahia", "BAH", "BA", "bra-a", 1.06, 0.98, 1741, 72, ["BAHIA", "BAHIA BA"]],
  ["sao-paulo", "São Paulo", "SAO", "SP", "bra-a", 1.0, 0.92, 1744, 72, ["SAO PAULO", "SAO PAULO SP"]],
  ["atletico-mg", "Atlético Mineiro", "CAM", "MG", "bra-a", 1.05, 0.95, 1748, 72, ["ATLETICO", "ATLETICO MG", "ATLETICO MINEIRO"]],
  ["internacional", "Internacional", "INT", "RS", "bra-a", 1.02, 0.94, 1739, 72, ["INTERNACIONAL", "INTER", "INTER RS", "INTERNACIONAL RS"]],
  ["gremio", "Grêmio", "GRE", "RS", "bra-a", 0.98, 1.02, 1718, 72, ["GREMIO", "GREMIO RS"]],
  ["corinthians", "Corinthians", "COR", "SP", "bra-a", 0.94, 0.9, 1722, 72, ["CORINTHIANS", "CORINTHIANS SP"]],
  ["vasco", "Vasco da Gama", "VAS", "RJ", "bra-a", 0.98, 1.08, 1702, 72, ["VASCO", "VASCO DA GAMA", "VASCO RJ"]],
  ["bragantino", "Red Bull Bragantino", "RBB", "SP", "bra-a", 0.97, 1.0, 1708, 72, ["BRAGANTINO", "RED BULL BRAGANTINO", "RB BRAGANTINO"]],
  ["mirassol", "Mirassol", "MIR", "SP", "bra-a", 1.0, 0.98, 1712, 72, ["MIRASSOL", "MIRASSOL SP"]],
  ["santos", "Santos", "SAN", "SP", "bra-a", 0.95, 1.1, 1690, 72, ["SANTOS", "SANTOS SP"]],
  ["vitoria", "Vitória", "VIT", "BA", "bra-a", 0.88, 1.12, 1668, 72, ["VITORIA", "VITORIA BA"]],
  ["athletico-pr", "Athletico Paranaense", "CAP", "PR", "bra-a", 0.94, 1.04, 1696, 34, ["ATHLETICO", "ATHLETICO PR", "ATLETICO PR", "ATLETICO"]],
  ["coritiba", "Coritiba", "CFC", "PR", "bra-a", 0.9, 1.08, 1676, 34, ["CORITIBA", "CORITIBA PR"]],
  ["remo", "Remo", "REM", "PA", "bra-a", 0.86, 1.16, 1652, 34, ["REMO", "CLUBE DO REMO", "REMO PA"]],
  ["chapecoense", "Chapecoense", "CHA", "SC", "bra-a", 0.8, 1.22, 1631, 34, ["CHAPECOENSE", "CHAPECOENSE SC"]],

  ["atletico-go", "Atlético Goianiense", "ACG", "GO", "bra-b", 1.05, 0.92, 1640, 38, ["ATLETICO", "ATLETICO GO", "ATLETICO GOIANIENSE"]],
  ["botafogo-sp", "Botafogo-SP", "BFC", "SP", "bra-b", 0.9, 1.04, 1584, 38, ["BOTAFOGO", "BOTAFOGO SP"]],
  ["ceara", "Ceará", "CEA", "CE", "bra-b", 1.12, 0.86, 1662, 38, ["CEARA", "CEARA CE"]],
  ["fortaleza", "Fortaleza", "FOR", "CE", "bra-b", 1.1, 0.9, 1658, 38, ["FORTALEZA", "FORTALEZA CE"]],
  ["sport", "Sport", "SPT", "PE", "bra-b", 1.04, 0.96, 1632, 38, ["SPORT", "SPORT RECIFE", "SPORT PE"]],
  ["juventude", "Juventude", "JUV", "RS", "bra-b", 1.0, 0.98, 1626, 38, ["JUVENTUDE", "JUVENTUDE RS"]],
  ["novorizontino", "Novorizontino", "NOV", "SP", "bra-b", 1.02, 0.9, 1638, 38, ["NOVORIZONTINO", "GREMIO NOVORIZONTINO"]],
  ["crb", "CRB", "CRB", "AL", "bra-b", 0.98, 1.0, 1612, 38, ["CRB", "CRB AL"]],
  ["vila-nova", "Vila Nova", "VNO", "GO", "bra-b", 1.04, 0.94, 1636, 38, ["VILA NOVA", "VILA NOVA GO"]],
  ["avai", "Avaí", "AVA", "SC", "bra-b", 0.9, 1.1, 1590, 38, ["AVAI", "AVAI SC"]],
  ["america-mg", "América Mineiro", "AME", "MG", "bra-b", 0.92, 1.08, 1594, 38, ["AMERICA", "AMERICA MG", "AMERICA MINEIRO"]],
  ["ponte-preta", "Ponte Preta", "PON", "SP", "bra-b", 0.88, 1.1, 1586, 38, ["PONTE PRETA", "PONTE PRETA SP"]],
  ["londrina", "Londrina", "LON", "PR", "bra-b", 0.86, 1.12, 1580, 38, ["LONDRINA", "LONDRINA PR"]],
  ["nautico", "Náutico", "NAU", "PE", "bra-b", 0.92, 1.04, 1598, 38, ["NAUTICO", "NAUTICO PE"]],
  ["sao-bernardo", "São Bernardo", "SBE", "SP", "bra-b", 0.94, 1.0, 1604, 38, ["SAO BERNARDO", "SAO BERNARDO SP"]],

  ["arsenal", "Arsenal", "ARS", "Inglaterra", "eng", 1.38, 0.66, 2010, 51, ["ARSENAL"]],
  ["man-city", "Manchester City", "MCI", "Inglaterra", "eng", 1.4, 0.78, 1994, 51, ["MANCHESTER CITY", "MAN CITY", "CITY"]],
  ["liverpool", "Liverpool", "LIV", "Inglaterra", "eng", 1.36, 0.8, 1986, 51, ["LIVERPOOL"]],
  ["chelsea", "Chelsea", "CHE", "Inglaterra", "eng", 1.22, 0.86, 1930, 51, ["CHELSEA"]],
  ["newcastle", "Newcastle", "NEW", "Inglaterra", "eng", 1.12, 0.92, 1888, 51, ["NEWCASTLE", "NEWCASTLE UNITED"]],
  ["aston-villa", "Aston Villa", "AVL", "Inglaterra", "eng", 1.1, 0.98, 1872, 51, ["ASTON VILLA"]],
  ["man-united", "Manchester United", "MUN", "Inglaterra", "eng", 1.04, 1.0, 1858, 51, ["MANCHESTER UNITED", "MAN UNITED", "UNITED"]],

  ["real-madrid", "Real Madrid", "RMA", "Espanha", "esp", 1.44, 0.7, 2008, 51, ["REAL MADRID", "REAL"]],
  ["barcelona", "Barcelona", "BAR", "Espanha", "esp", 1.52, 0.8, 2002, 51, ["BARCELONA", "BARCA"]],
  ["atletico-madrid", "Atlético de Madrid", "ATM", "Espanha", "esp", 1.16, 0.72, 1936, 51, ["ATLETICO DE MADRID", "ATLETICO MADRID", "ATLETICO"]],
  ["villarreal", "Villarreal", "VIL", "Espanha", "esp", 1.14, 0.96, 1868, 51, ["VILLARREAL"]],
  ["athletic", "Athletic Bilbao", "ATH", "Espanha", "esp", 1.02, 0.88, 1860, 51, ["ATHLETIC BILBAO", "ATHLETIC"]],
  ["betis", "Real Betis", "BET", "Espanha", "esp", 1.04, 1.02, 1838, 51, ["REAL BETIS", "BETIS"]],

  ["inter", "Internazionale", "INT", "Itália", "ita", 1.36, 0.72, 1972, 51, ["INTER", "INTERNAZIONALE", "INTER DE MILAO", "INTER MILAO"]],
  ["napoli", "Napoli", "NAP", "Itália", "ita", 1.18, 0.74, 1930, 51, ["NAPOLI", "NAPOLES"]],
  ["milan", "Milan", "MIL", "Itália", "ita", 1.14, 0.84, 1902, 51, ["MILAN", "AC MILAN"]],
  ["juventus", "Juventus", "JUV", "Itália", "ita", 1.06, 0.78, 1898, 51, ["JUVENTUS", "JUVE"]],
  ["atalanta", "Atalanta", "ATA", "Itália", "ita", 1.24, 0.92, 1896, 51, ["ATALANTA"]],
  ["roma", "Roma", "ROM", "Itália", "ita", 1.0, 0.84, 1872, 51, ["ROMA", "AS ROMA"]],
  ["lazio", "Lazio", "LAZ", "Itália", "ita", 1.02, 0.94, 1850, 51, ["LAZIO"]],

  ["bayern", "Bayern de Munique", "BAY", "Alemanha", "ger", 1.62, 0.7, 2024, 47, ["BAYERN", "BAYERN DE MUNIQUE", "BAYERN MUNIQUE"]],
  ["leverkusen", "Bayer Leverkusen", "B04", "Alemanha", "ger", 1.2, 0.9, 1922, 47, ["LEVERKUSEN", "BAYER LEVERKUSEN"]],
  ["dortmund", "Borussia Dortmund", "BVB", "Alemanha", "ger", 1.24, 0.94, 1912, 47, ["DORTMUND", "BORUSSIA DORTMUND"]],
  ["leipzig", "RB Leipzig", "RBL", "Alemanha", "ger", 1.16, 0.96, 1886, 47, ["LEIPZIG", "RB LEIPZIG"]],
  ["stuttgart", "Stuttgart", "VFB", "Alemanha", "ger", 1.12, 1.0, 1860, 47, ["STUTTGART"]],
  ["frankfurt", "Eintracht Frankfurt", "SGE", "Alemanha", "ger", 1.1, 1.04, 1852, 47, ["FRANKFURT", "EINTRACHT FRANKFURT"]],

  ["psg", "Paris Saint-Germain", "PSG", "França", "fra", 1.56, 0.68, 2000, 49, ["PSG", "PARIS SAINT GERMAIN", "PARIS"]],
  ["marseille", "Olympique de Marseille", "OM", "França", "fra", 1.18, 0.9, 1862, 49, ["MARSEILLE", "OLYMPIQUE DE MARSEILLE", "OLYMPIQUE MARSELHA", "MARSELHA"]],
  ["monaco", "Monaco", "ASM", "França", "fra", 1.2, 0.98, 1858, 49, ["MONACO"]],
  ["lyon", "Lyon", "OL", "França", "fra", 1.12, 0.96, 1842, 49, ["LYON", "OLYMPIQUE LYONNAIS"]],
  ["lille", "Lille", "LIL", "França", "fra", 1.08, 0.88, 1846, 49, ["LILLE"]],
  ["lens", "Lens", "RCL", "França", "fra", 1.04, 0.9, 1834, 49, ["LENS"]],
];

const r2 = (x: number) => Math.round(x * 100) / 100;

function monta([id, nome, curto, origem, liga, atk, def, elo, jogos, apelidos]: Spec): Time {
  const L = LIGAS[liga];
  const rnd = semente(id);
  const ruido = () => 0.92 + rnd() * 0.16;
  const gfCasa = r2(L.mediaCasa * atk * 1.06 * ruido());
  const gsCasa = r2(L.mediaFora * def * 0.94 * ruido());
  const gfFora = r2(L.mediaFora * atk * 0.97 * ruido());
  const gsFora = r2(L.mediaCasa * def * 1.04 * ruido());
  const xgPro = L.temXg ? r2(((gfCasa + gfFora) / 2) * (0.9 + rnd() * 0.18)) : null;
  const xgContra = L.temXg ? r2(((gsCasa + gsFora) / 2) * (0.9 + rnd() * 0.18)) : null;
  const forca = atk / def;
  let forma = "";
  for (let i = 0; i < 5; i++) {
    const x = rnd();
    const pv = Math.min(0.72, 0.28 + (forca - 1) * 0.45);
    forma += x < pv ? "V" : x < pv + 0.27 ? "E" : "D";
  }
  return { id, nome, curto, origem, liga, apelidos, elo, jogos, gfCasa, gsCasa, gfFora, gsFora, xgPro, xgContra, forma };
}

export const TIMES_BASE: Time[] = SPECS.map(monta);
