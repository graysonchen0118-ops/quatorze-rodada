import Link from "next/link";
import Marca from "./Marca";

export default function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape-in">
        <div className="rodape-marca">
          <Marca pequeno />
          <p>A rodada da Loteca em probabilidade, do texto da grade ao volante.</p>
        </div>
        <nav className="rodape-nav" aria-label="Rodapé">
          <Link href="/rodada">Rodada</Link>
          <Link href="/escada">Escada</Link>
          <Link href="/times">Times</Link>
        </nav>
        <p className="rodape-legal">© 2026 Quatorze. Fotografias de Unsplash.</p>
      </div>
    </footer>
  );
}
