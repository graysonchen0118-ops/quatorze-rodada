import { NOME_COL, pct } from "@/lib/util";

/** Barra de 1, meio e 2: a largura é a chance justa; a faixa clara no fim de cada parte é a incerteza. */
export function BarraChance({ p, faixa, compacta = false }: { p: number[]; faixa?: number; compacta?: boolean }) {
  return (
    <div className={`barra ${compacta ? "compacta" : ""}`} role="img" aria-label={p.map((x, i) => `${NOME_COL[i]} ${pct(x)}`).join(", ")}>
      {p.map((x, i) => (
        <span key={i} className={`seg c${i}`} style={{ flexGrow: x }} title={`${NOME_COL[i]}: ${pct(x)}`}>
          {!compacta && x >= 0.14 && <b>{pct(x, 0)}</b>}
          {faixa != null && i === p.indexOf(Math.max(...p)) && <i className="seg-faixa" style={{ width: `${Math.min(45, (faixa / 100 / x) * 100)}%` }} />}
        </span>
      ))}
    </div>
  );
}
