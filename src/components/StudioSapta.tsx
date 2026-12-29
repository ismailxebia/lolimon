"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SAPTA } from "@/game/peta/sapta";
import { BatuSapta, KOLOM, SEL } from "@/game/tokoh/sapta";
import css from "./StudioSapta.module.css";

/** Meja pajang tujuh Batu Sapta: piksel yang sama persis dengan yang tampil di game, hanya diperbesar. */
export default function StudioSapta() {
  const kanvas = useRef<(HTMLCanvasElement | null)[]>([]), putar = useRef(0), seret = useRef<number | null>(null);
  const [galat, setGalat] = useState(false);
  useEffect(() => {
    let raf = 0, jadwal = 0, r: THREE.WebGLRenderer;
    try { r = new THREE.WebGLRenderer({ antialias: false }); } catch { queueMicrotask(() => setGalat(true)); return; }
    const b = new BatuSapta(r), W = SEL * KOLOM, ctx = kanvas.current.map((c) => c?.getContext("2d") ?? null);
    const gambar = (now: number) => {
      raf = requestAnimationFrame(gambar); if (document.hidden || now < jadwal) return; jadwal = now + 31;
      if (seret.current === null) putar.current *= 0.93;
      b.putar.fill(putar.current); b.tampil(now / 1000); const d = b.baca();
      ctx.forEach((c, i) => {
        if (!c) return; const o = c.createImageData(SEL, SEL), x0 = (i % KOLOM) * SEL, y0 = Math.floor(i / KOLOM) * SEL;
        for (let y = 0; y < SEL; y++) o.data.set(d.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x0 + SEL) * 4), y * SEL * 4);
        c.putImageData(o, 0, 0);
      });
    };
    raf = requestAnimationFrame(gambar);
    return () => { cancelAnimationFrame(raf); b.buang(); r.dispose(); r.forceContextLoss(); };
  }, []);
  return (
    <main className={css.akar} onPointerMove={(e) => { if (seret.current !== null) { putar.current += (e.clientX - seret.current) * 0.012; seret.current = e.clientX; } }} onPointerUp={() => (seret.current = null)} onPointerCancel={() => (seret.current = null)}>
      <nav className={css.tab} aria-label="Studio"><b>Studio</b><a href="#kumbara">Monster</a><a href="#tokoh">Tokoh</a><a href="#sapta" aria-current="page">Batu Sapta</a></nav>
      <h1>Tujuh Batu Sapta</h1>
      {galat && <p role="alert">Browser ini tidak bisa menampilkan model 3D.</p>}
      <ol className={css.rak}>
        {SAPTA.map((s, i) => (
          <li key={s.id} style={{ "--w": s.warna } as React.CSSProperties}>
            <canvas ref={(c) => { kanvas.current[i] = c; }} width={SEL} height={SEL} role="img" aria-label={`${s.nama}: ${s.wujud}`} onPointerDown={(e) => { seret.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }} />
            <h2>{s.nama}</h2><p>{s.wujud}.</p><p>Menyimpan {s.simpan}.</p>
          </li>
        ))}
      </ol>
      <p className={css.cara}>Geser batunya untuk memutar.</p>
    </main>
  );
}
