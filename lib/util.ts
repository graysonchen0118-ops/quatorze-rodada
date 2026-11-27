const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const inteiro = (n: number) => milhar(Math.round(n));
export const brl = (n: number) => `R$ ${milhar(Math.round(n))}`;
export const pct = (p: number, casas = 1) => `${(p * 100).toFixed(casas).replace(".", ",")}%`;
export const pts = (d: number) => `${d >= 0 ? "+" : "−"}${Math.abs(d * 100).toFixed(1).replace(".", ",")} pts`;
export const umEm = (p: number) => (p <= 0 ? "sem chance" : `1 em ${milhar(Math.max(1, Math.round(1 / p)))}`);
export const dec = (n: number, casas = 2) => n.toFixed(casas).replace(".", ",");

export function idade(min: number) {
  if (min < 2) return "agora";
  if (min < 60) return `há ${Math.round(min)} min`;
  const h = min / 60;
  if (h < 36) return `há ${Math.round(h)} h`;
  return `há ${Math.round(h / 24)} dias`;
}

export const COLUNAS = ["1", "X", "2"] as const;
export const NOME_COL = ["Coluna 1", "Meio", "Coluna 2"] as const;

export const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
