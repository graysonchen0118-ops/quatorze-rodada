"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, mount } from "./kit";

/** Fundo fixo do site: marcações de campo lá embaixo, luzes de estádio e poeira de refletor em várias profundidades. */
export default function FundoEscena() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce } = st;
    const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 220);
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);
    scene.fog = new THREE.Fog(0x070d0b, 18, 95);

    // marcações de um campo inteiro, deitado bem abaixo da câmera
    const L: number[] = [];
    const seg = (x1: number, z1: number, x2: number, z2: number) => L.push(x1, 0, z1, x2, 0, z2);
    const W = 34;
    const C = 52;
    seg(-W, -C, W, -C);
    seg(W, -C, W, C);
    seg(W, C, -W, C);
    seg(-W, C, -W, -C);
    seg(-W, 0, W, 0);
    for (let i = 0; i < 48; i++) {
      const a1 = (i / 48) * Math.PI * 2;
      const a2 = ((i + 1) / 48) * Math.PI * 2;
      seg(Math.cos(a1) * 9, Math.sin(a1) * 9, Math.cos(a2) * 9, Math.sin(a2) * 9);
    }
    [-1, 1].forEach((s) => {
      seg(-20, s * C, -20, s * (C - 17));
      seg(-20, s * (C - 17), 20, s * (C - 17));
      seg(20, s * (C - 17), 20, s * C);
      seg(-9, s * C, -9, s * (C - 6));
      seg(-9, s * (C - 6), 9, s * (C - 6));
      seg(9, s * (C - 6), 9, s * C);
    });
    const gl = new THREE.BufferGeometry();
    gl.setAttribute("position", new THREE.Float32BufferAttribute(L, 3));
    const campo = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0x6fa889, transparent: true, opacity: 0.32 }));
    campo.position.set(0, -12, -40);
    scene.add(campo);

    // faixas de grama cortada, muito escuras
    const faixas = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, (C * 2) / 10), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x0c1a12 : 0x0a1610, transparent: true, opacity: 0.85 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, -12.05, -40 - C + (C * 2 * (i + 0.5)) / 10);
      faixas.add(m);
    }
    scene.add(faixas);

    // poeira na luz dos refletores
    const N = small ? 380 : 800;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = -10 + Math.random() * 50;
      pos[i * 3 + 2] = -10 - Math.random() * 110;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const poeira = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xe9f7c8, size: 0.28, transparent: true, opacity: 0.55, depthWrite: false }));
    scene.add(poeira);

    // refletores ao longe
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    r.addColorStop(0, "rgba(255,252,230,0.95)");
    r.addColorStop(0.25, "rgba(230,255,180,0.28)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    const luzes: THREE.Sprite[] = [];
    [
      [-46, 22, -70],
      [46, 22, -70],
      [-46, 22, -12],
      [46, 22, -12],
    ].forEach(([x, y, z], i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
      s.scale.set(26, 26, 1);
      s.position.set(x, y, z);
      s.userData.f = i;
      scene.add(s);
      luzes.push(s);
    });

    const ponteiro = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      ponteiro.x = (ev.clientX / window.innerWidth) * 2 - 1;
      ponteiro.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    const cur = { x: 0, y: 0, s: 0 };

    st.loop((dt) => {
      const t = performance.now() / 1000;
      cur.x = damp(cur.x, ponteiro.x, 1.8, dt);
      cur.y = damp(cur.y, ponteiro.y, 1.8, dt);
      cur.s = damp(cur.s, window.scrollY, 3.5, dt);
      // a câmera avança sobre o campo com a rolagem; cada camada anda numa velocidade
      cam.position.set(cur.x * 3, 6 - cur.y * 1.4, 24 - Math.min(cur.s * 0.012, 30));
      cam.lookAt(cur.x * 0.8, -4, -40);
      if (!reduce) {
        poeira.rotation.y = t * 0.006;
        poeira.position.y = Math.sin(t * 0.2) * 0.6;
        luzes.forEach((s) => (s.material.opacity = 0.5 + Math.sin(t * 0.9 + s.userData.f) * 0.06));
      }
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      tex.dispose();
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="fundo3d" aria-hidden="true" />;
}
