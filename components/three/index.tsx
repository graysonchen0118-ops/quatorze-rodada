"use client";

import dynamic from "next/dynamic";

// Tudo que usa WebGL carrega só no navegador; enquanto isso fica um fundo na paleta.
export const Fundo = dynamic(() => import("./FundoEscena"), { ssr: false, loading: () => <div className="fundo3d fundo3d-espera" aria-hidden="true" /> });
export const Estadio = dynamic(() => import("./EscadaEscena"), { ssr: false, loading: () => <div className="cena3d espera3d" aria-hidden="true" /> });
