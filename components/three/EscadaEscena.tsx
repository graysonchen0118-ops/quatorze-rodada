"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, labelTexture, mount, softShadow } from "./kit";
import { FOTOS, foto } from "@/lib/fotos";

interface Props {
  valores: number[];
  rotulos: string[];
  ativo: number;
  modo: "hero" | "painel";
}

/** listras de gramado cortado, usadas se a foto não carregar */
function gramaDesenhada() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#2f7a3c" : "#2a6e36";
    g.fillRect(0, i * 64, 512, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** marcações do campo em um canvas transparente por cima da grama */
function marcacoes() {
  const W = 1024;
  const H = 640;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.strokeStyle = "rgba(255,255,255,0.82)";
  g.lineWidth = 5;
  const m = 26;
  g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.beginPath();
  g.moveTo(W / 2, m);
  g.lineTo(W / 2, H - m);
  g.stroke();
  g.beginPath();
  g.arc(W / 2, H / 2, 86, 0, Math.PI * 2);
  g.stroke();
  const area = (x: number, dir: number) => {
    g.strokeRect(dir > 0 ? x : x - 150, H / 2 - 170, 150, 340);
    g.strokeRect(dir > 0 ? x : x - 56, H / 2 - 74, 56, 148);
  };
  area(m, 1);
  area(W - m, -1);
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath();
  g.arc(W / 2, H / 2, 6, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** bola: gomos escuros desenhados numa textura equirretangular */
function texturaBola() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4f6f2";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#151a17";
  const pent = (cx: number, cy: number, r: number) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      g.lineTo(cx + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  };
  pent(256, 128, 26);
  pent(64, 128, 26);
  pent(448, 128, 26);
  pent(160, 52, 18);
  pent(352, 52, 18);
  pent(160, 204, 18);
  pent(352, 204, 18);
  pent(256, 10, 22);
  pent(256, 246, 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function halo(cor: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, cor);
  r.addColorStop(0.3, cor.replace(/[\d.]+\)$/, "0.35)"));
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export default function EscadaEscena({ valores, rotulos, ativo, modo }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const api = useRef<{ atualiza: (v: number[], r: string[], a: number) => void } | null>(null);
  const ultimo = useRef({ valores, rotulos, ativo });
  ultimo.current = { valores, rotulos, ativo };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce, soft } = st;
    const cam = new THREE.PerspectiveCamera(modo === "hero" ? 38 : 34, 1, 0.1, 200);
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      if (modo === "hero" && w > 900) cam.setViewOffset(w, h, -w * 0.2, 0, w, h);
      else cam.clearViewOffset();
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);
    scene.fog = new THREE.Fog(0x070d0b, 26, 60);

    scene.add(new THREE.HemisphereLight(0xdff7e6, 0x0b1a12, 1.25));
    const sol = new THREE.DirectionalLight(0xffffff, 1.5);
    sol.position.set(-6, 14, 8);
    scene.add(sol);
    const contra = new THREE.DirectionalLight(0xc3f53c, 0.45);
    contra.position.set(8, 6, -10);
    scene.add(contra);

    // gramado: placa flutuante, foto de grama por cima e as linhas do campo
    const campo = new THREE.Group();
    scene.add(campo);
    const topo = new THREE.MeshLambertMaterial({ map: gramaDesenhada() });
    const lado = new THREE.MeshLambertMaterial({ color: 0x14261a });
    const placa = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 11), [lado, lado, topo, lado, lado, lado]);
    placa.position.y = -0.25;
    campo.add(placa);
    if (FOTOS.grama) {
      const ld = new THREE.TextureLoader();
      ld.setCrossOrigin("anonymous");
      ld.load(foto(FOTOS.grama, 1024, 640), (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(1.6, 1);
        topo.map?.dispose();
        topo.map = t;
        topo.color.set(0xb8d9b0);
        topo.needsUpdate = true;
      });
    }
    const linhas = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 10.6), new THREE.MeshBasicMaterial({ map: marcacoes(), transparent: true, depthWrite: false, opacity: 0.85 }));
    linhas.rotation.x = -Math.PI / 2;
    linhas.position.y = 0.012;
    campo.add(linhas);
    const sombraCampo = softShadow(24, 16, 0.55);
    sombraCampo.position.y = -1.6;
    campo.add(sombraCampo);

    // torres de refletor nos cantos
    const haloTex = halo("rgba(255,250,225,0.95)");
    const torres: THREE.Sprite[] = [];
    [
      [-9.6, -6],
      [9.6, -6],
    ].forEach(([x, z]) => {
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 7, 8), new THREE.MeshPhongMaterial({ color: 0x8a948f, shininess: 60 }));
      poste.position.set(x, 3.25, z);
      campo.add(poste);
      const painel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.12), new THREE.MeshBasicMaterial({ color: 0xfffbe6 }));
      painel.position.set(x, 6.9, z);
      painel.lookAt(0, 0, 0);
      campo.add(painel);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
      h.scale.set(4.2, 4.2, 1);
      h.position.set(x, 6.9, z);
      campo.add(h);
      torres.push(h);
    });

    // a escada: um degrau por valor da rodada
    const degraus = new THREE.Group();
    campo.add(degraus);
    const lima = new THREE.Color(0xc3f53c);
    const ouro = new THREE.Color(0xf5bd4f);
    let pecas: { m: THREE.Mesh; aresta: THREE.LineSegments; rot: THREE.Sprite; alvo: number; h: number; x: number; z: number }[] = [];
    const geoDeg = new THREE.BoxGeometry(1, 1, 1);
    const geoAresta = new THREE.EdgesGeometry(geoDeg);
    const posDe = (i: number, n: number) => {
      const t = n <= 1 ? 0 : i / (n - 1);
      return { x: -6.6 + t * 13.2, z: 2.6 - t * 5.0 };
    };
    const montaDegraus = (n: number) => {
      pecas.forEach((p) => {
        degraus.remove(p.m, p.aresta, p.rot);
        (p.m.material as THREE.Material).dispose();
        (p.aresta.material as THREE.Material).dispose();
        (p.rot.material as THREE.SpriteMaterial).map?.dispose();
        (p.rot.material as THREE.Material).dispose();
      });
      pecas = [];
      for (let i = 0; i < n; i++) {
        const { x, z } = posDe(i, n);
        const mat = new THREE.MeshPhongMaterial({ color: 0x1d3a26, emissive: lima.clone().multiplyScalar(0.12), specular: 0x334433, shininess: 70, transparent: true, opacity: 0.92 });
        const m = new THREE.Mesh(geoDeg, mat);
        m.scale.set(1.3, 0.2, 1.3);
        m.position.set(x, 0.1, z);
        const aresta = new THREE.LineSegments(geoAresta, new THREE.LineBasicMaterial({ color: 0xc3f53c, transparent: true, opacity: 0.85 }));
        aresta.scale.copy(m.scale);
        aresta.position.copy(m.position);
        const rot = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
        rot.scale.set(1.5, 0.56, 1);
        degraus.add(m, aresta, rot);
        const sh = softShadow(2.2, 2.2, 0.4);
        sh.position.set(x, 0.02, z);
        degraus.add(sh);
        pecas.push({ m, aresta, rot, alvo: 0.2, h: 0.2, x, z });
      }
    };

    // a bola que pula de degrau em degrau
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.36, small ? 20 : 32, small ? 12 : 20), new THREE.MeshPhongMaterial({ map: texturaBola(), shininess: 40, specular: 0x555555 }));
    campo.add(bola);
    const sombraBola = softShadow(1.3, 1.3, 0.5);
    campo.add(sombraBola);
    const salto = { de: new THREE.Vector3(), para: new THREE.Vector3(), t0: -10, dur: 0.9 };
    let ativoAtual = -1;

    const aplica = (v: number[], r: string[], a: number) => {
      if (pecas.length !== v.length) montaDegraus(v.length);
      const mx = Math.max(...v, 1e-9);
      pecas.forEach((p, i) => {
        p.alvo = 0.25 + (v[i] / mx) * 4.2;
        const on = i === a;
        const mat = p.m.material as THREE.MeshPhongMaterial;
        mat.color.set(on ? 0x5a4410 : 0x1d3a26);
        mat.emissive.copy(on ? ouro.clone().multiplyScalar(0.35) : lima.clone().multiplyScalar(0.1));
        (p.aresta.material as THREE.LineBasicMaterial).color.set(on ? 0xf5bd4f : 0xc3f53c);
        const old = (p.rot.material as THREE.SpriteMaterial).map;
        (p.rot.material as THREE.SpriteMaterial).map = labelTexture(r[i] ?? "", { bg: on ? "rgba(245,189,79,0.96)" : "rgba(10,20,15,0.82)", color: on ? "#1a1204" : "#e9f5ec", w: 256, h: 96, size: 40, border: on ? undefined : "rgba(195,245,60,0.55)" });
        (p.rot.material as THREE.SpriteMaterial).needsUpdate = true;
        old?.dispose();
      });
      if (a !== ativoAtual && a >= 0 && a < pecas.length) {
        const p = pecas[a];
        salto.de.copy(bola.position);
        if (ativoAtual < 0) salto.de.set(p.x - 1.5, 0.36, p.z + 1.5);
        salto.para.set(p.x, p.alvo + 0.36, p.z);
        salto.t0 = performance.now() / 1000;
        ativoAtual = a;
      }
    };
    api.current = { atualiza: aplica };
    aplica(ultimo.current.valores, ultimo.current.rotulos, ultimo.current.ativo);

    const ponteiro = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      ponteiro.x = (ev.clientX / window.innerWidth) * 2 - 1;
      ponteiro.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    const cur = { x: 0, y: 0, s: 0 };
    const baseDist = modo === "hero" ? (small ? 25 : 21) : small ? 27 : 23;

    st.loop((dt) => {
      const t = performance.now() / 1000;
      cur.x = damp(cur.x, ponteiro.x, 2.2, dt);
      cur.y = damp(cur.y, ponteiro.y, 2.2, dt);
      cur.s = damp(cur.s, modo === "hero" ? window.scrollY : 0, 4, dt);
      const giro = reduce ? 0 : Math.sin(t * 0.12) * 0.12;
      const ang = -0.5 + giro + cur.x * 0.18;
      cam.position.set(Math.sin(ang) * baseDist, 9.5 + cur.y * -1.2 + cur.s * 0.004, Math.cos(ang) * baseDist);
      cam.lookAt(0, 1.4 - cur.s * 0.003, 0);

      pecas.forEach((p) => {
        p.h = damp(p.h, p.alvo, 3.2, dt);
        p.m.scale.y = p.h;
        p.m.position.y = p.h / 2;
        p.aresta.scale.y = p.h;
        p.aresta.position.y = p.h / 2;
        p.rot.position.set(p.x, p.h + 1.15, p.z);
      });
      // salto pela hora do relógio, para não ficar lento quando o quadro demora
      const k = Math.min(1, (t - salto.t0) / salto.dur);
      if (ativoAtual >= 0) {
        const p = pecas[ativoAtual];
        salto.para.y = p.h + 0.36;
        const e = k < 1 ? 1 - Math.pow(1 - k, 2) : 1;
        bola.position.lerpVectors(salto.de, salto.para, e);
        bola.position.y += Math.sin(Math.PI * k) * 2.2;
        if (k >= 1 && !reduce) bola.position.y = salto.para.y + Math.abs(Math.sin(t * 3.1)) * 0.12;
        bola.rotation.x -= dt * (k < 1 ? 8 : 0.6);
        bola.rotation.z -= dt * (k < 1 ? 3 : 0.2);
        sombraBola.position.set(bola.position.x, (k < 1 ? 0.03 : p.h + 0.01), bola.position.z);
      }
      torres.forEach((h, i) => (h.material.opacity = 0.7 + Math.sin(t * 1.3 + i) * (reduce ? 0 : 0.08)));
      renderer.render(scene, cam);
    });
    if (soft) renderer.setPixelRatio(0.85);

    return () => {
      window.removeEventListener("pointermove", mover);
      geoDeg.dispose();
      geoAresta.dispose();
      haloTex.dispose();
      api.current = null;
      st.dispose();
    };
  }, [modo]);

  const chave = JSON.stringify([valores.map((v) => Math.round(v * 1e6)), rotulos, ativo]);
  useEffect(() => {
    const u = ultimo.current;
    api.current?.atualiza(u.valores, u.rotulos, u.ativo);
  }, [chave]);

  return <div ref={ref} className={`cena3d modo-${modo}`} aria-hidden="true" />;
}
