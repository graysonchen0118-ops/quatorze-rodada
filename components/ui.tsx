"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useRodada } from "@/lib/store";

export function Toasts() {
  const { e, d } = useRodada();
  return (
    <div className="toasts" aria-live="polite">
      {e.toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tono}`} role="status">
          {t.tono === "ok" ? <CheckCircle2 size={18} /> : t.tono === "alerta" ? <AlertTriangle size={18} /> : <Info size={18} />}
          <span>{t.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => d({ t: "toast-fora", id: t.id })}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Skel({ w = "100%", h = 14 }: { w?: string; h?: number }) {
  return <span className="skel" style={{ width: w, height: h }} />;
}

function usePortal() {
  const [pronto, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  return pronto;
}

/** Modal montado no body: nunca fica preso sob o cabeçalho. */
export function Modal({ aberto, titulo, onFechar, children, ancho = 620 }: { aberto: boolean; titulo: string; onFechar: () => void; children: React.ReactNode; ancho?: number }) {
  const pronto = usePortal();
  useEffect(() => {
    if (!aberto) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto, onFechar]);
  if (!pronto || !aberto) return null;
  return createPortal(
    <div className="modal-wrap" onMouseDown={(ev) => ev.target === ev.currentTarget && onFechar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Fechar" onClick={onFechar}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Painel lateral direito, recortado para não alargar a página quando fechado. */
export function Gaveta({ aberta, titulo, onFechar, children }: { aberta: boolean; titulo: string; onFechar: () => void; children: React.ReactNode }) {
  const pronto = usePortal();
  useEffect(() => {
    if (!aberta) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberta, onFechar]);
  if (!pronto) return null;
  return createPortal(
    <div className={`gaveta-clip ${aberta ? "aberta" : ""}`}>
      <div className="gaveta-velo" onClick={onFechar} />
      <aside className="gaveta" role="dialog" aria-modal="true" aria-label={titulo} aria-hidden={!aberta}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Fechar" onClick={onFechar}>
            <X size={18} />
          </button>
        </div>
        <div className="gaveta-cuerpo">{aberta ? children : null}</div>
      </aside>
    </div>,
    document.body,
  );
}

/** Inclinação em perspectiva sob o ponteiro, só para cartões e fotos sem controles dentro. */
export function Inclina({ children, className = "", max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mover = (ev: React.PointerEvent) => {
    const el = ref.current;
    if (!el || ev.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateY(-3px)`;
    el.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
  };
  const salir = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} className={`inclina ${className}`} onPointerMove={mover} onPointerLeave={salir}>
      {children}
    </div>
  );
}

/** Aparece ao entrar na tela, com atraso escalonado. */
export function Revela({ children, className = "", atraso = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; atraso?: number; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0]?.isIntersecting) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return (
    <T ref={ref as React.RefObject<HTMLDivElement>} className={`revela ${visto ? "visto" : ""} ${className}`} style={{ transitionDelay: `${atraso}ms` }}>
      {children}
    </T>
  );
}
