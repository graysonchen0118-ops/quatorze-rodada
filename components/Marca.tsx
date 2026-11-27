/** Selo da marca: a grade 3x3 de um volante, com uma casa marcada em cada linha. */
export default function Marca({ pequeno = false }: { pequeno?: boolean }) {
  const marcadas = [0, 2, 1];
  return (
    <span className={`marca-in ${pequeno ? "pequena" : ""}`}>
      <span className="marca-selo" aria-hidden="true">
        {marcadas.map((m, l) => (
          <span key={l} className="marca-linha">
            {[0, 1, 2].map((c) => (
              <i key={c} className={c === m ? "on" : ""} />
            ))}
          </span>
        ))}
      </span>
      <span className="marca-nome">
        QUATORZE<em>.</em>
      </span>
    </span>
  );
}
