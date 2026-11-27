import type { Metadata } from "next";
import Rodada from "@/components/Rodada";

export const metadata: Metadata = { title: "Rodada da semana · Quatorze" };

export default function Page() {
  return <Rodada />;
}
