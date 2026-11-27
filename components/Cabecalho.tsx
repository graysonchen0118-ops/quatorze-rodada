"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, ListChecks, Menu, TrendingUp, Users, X, RefreshCw } from "lucide-react";
import { useRodada } from "@/lib/store";
import Marca from "./Marca";

export const NAV = [
  { href: "/", txt: "Início", icone: Home },
  { href: "/rodada", txt: "Rodada", icone: ListChecks },
  { href: "/escada", txt: "Escada", icone: TrendingUp },
  { href: "/times", txt: "Times", icone: Users },
];

export default function Cabecalho() {
  const rota = usePathname();
  const { e, pendentes } = useRodada();
  const [aberto, setAberto] = useState(false);
  useEffect(() => setAberto(false), [rota]);

  return (
    <>
      <header className="cabecalho">
        <div className="cabecalho-in">
          <button type="button" className="icono-btn so-movel" aria-label="Abrir menu" onClick={() => setAberto(true)}>
            <Menu size={20} />
          </button>
          <Link href="/" className="marca" aria-label="Quatorze, início">
            <Marca />
          </Link>
          <nav className="nav" aria-label="Principal">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`nav-link ${rota === n.href ? "ativo" : ""}`}>
                <n.icone size={16} />
                {n.txt}
              </Link>
            ))}
          </nav>
          <Link href="/rodada" className={`chip-coleta ${e.coletando ? "rodando" : pendentes.length ? "aviso" : "ok"}`} title="Situação da coleta">
            <RefreshCw size={14} className={e.coletando ? "gira" : ""} />
            <span>
              <b>{e.coletando ? "Coletando..." : `Coleta ${e.coleta}`}</b>
              <small>{pendentes.length ? `${pendentes.length} jogo${pendentes.length > 1 ? "s" : ""} para conferir` : "14 jogos conferidos"}</small>
            </span>
          </Link>
        </div>
      </header>

      <div className={`velo ${aberto ? "ver" : ""}`} onClick={() => setAberto(false)} />
      <aside className={`menu-movel ${aberto ? "aberto" : ""}`} aria-hidden={!aberto}>
        <div className="menu-movel-cab">
          <Marca />
          <button type="button" className="icono-btn" aria-label="Fechar menu" onClick={() => setAberto(false)}>
            <X size={20} />
          </button>
        </div>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`menu-link ${rota === n.href ? "ativo" : ""}`} tabIndex={aberto ? 0 : -1}>
            <n.icone size={18} />
            {n.txt}
          </Link>
        ))}
      </aside>
    </>
  );
}
