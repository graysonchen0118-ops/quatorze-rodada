import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";
import { Proveedor } from "@/lib/store";
import Cabecalho from "@/components/Cabecalho";
import Rodape from "@/components/Rodape";
import { Toasts } from "@/components/ui";
import { Fundo } from "@/components/three";

const lexend = Lexend({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Quatorze · a rodada da Loteca em probabilidade",
  description: "Os 14 jogos conferidos, a chance justa de cada resultado e os volantes que mais rendem para o valor que você escolher.",
};

export const viewport: Viewport = { themeColor: "#070d0b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={lexend.className}>
        <Proveedor>
          <Fundo />
          <Cabecalho />
          <main className="conteudo">{children}</main>
          <Rodape />
          <Toasts />
        </Proveedor>
      </body>
    </html>
  );
}
