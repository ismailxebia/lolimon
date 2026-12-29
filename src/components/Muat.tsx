"use client";
/** Layar muat: adegan perkemahan malam dari prolog (dipotret dari game sendiri, `public/muat`), nama game, apa yang sedang disiapkan, dan bilahnya.
 *  Semua geraknya hanya transform dan opacity, jadi tetap mulus selagi map dibangun. */
import { useEffect, useState, type CSSProperties } from "react";
import css from "./Muat.module.css";

const acak = (i: number, n: number) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s); }, r1 = (v: number) => Math.round(v * 10) / 10;
const KUNANG = Array.from({ length: 11 }, (_, i) => ({ left: `${r1(5 + acak(i, 12.9) * 90)}%`, top: `${r1(48 + acak(i, 78.2) * 36)}%`, "--dx": `${r1((acak(i, 3.7) - 0.5) * 110)}px`, "--dy": `${r1(-16 - acak(i, 9.1) * 50)}px`, animationDuration: `${r1(5 + acak(i, 5.3) * 5)}s, ${r1(1.8 + acak(i, 6.1) * 2.2)}s`, animationDelay: `${r1(-acak(i, 2.2) * 8)}s, ${r1(-acak(i, 8.8) * 3)}s` }) as CSSProperties);
const PERCIK = [-14, 9, -5, 16, 3, -9].map((x, i) => ({ "--dx": `${x}px`, animationDelay: `${r1(-i * 0.5)}s` }) as CSSProperties);

export function Muat({ on, teks, k }: { on: boolean; teks: string; k: number }) {
  const [ada, setAda] = useState(true), persen = Math.round(Math.min(1, k) * 100);
  useEffect(() => { if (on) return; const t = setTimeout(() => setAda(false), 1000); return () => clearTimeout(t); }, [on]);
  if (!ada) return null;
  return (
    <div className={css.muat} data-on={on}>
      <div className={css.adegan} aria-hidden>
        <picture>
          <source media="(max-aspect-ratio: 4/5)" type="image/avif" srcSet="/muat/tegak.avif" /><source media="(max-aspect-ratio: 4/5)" srcSet="/muat/tegak.webp" />
          <source type="image/avif" srcSet="/muat/lebar.avif" /><img src="/muat/lebar.webp" alt="" fetchPriority="high" decoding="async" draggable={false} />
        </picture>
        <i className={css.pendar} />{PERCIK.map((q, i) => <i key={i} className={css.percik} style={q} />)}
      </div>
      <div className={css.teduh} aria-hidden />
      {KUNANG.map((q, i) => <i key={i} className={css.kunang} style={q} aria-hidden />)}
      <h1>Lolimon</h1>
      <div className={css.kabar} role="status" aria-live="polite">
        <p key={teks}>{teks}</p>
        <div className={css.bilah} role="progressbar" aria-valuenow={persen} aria-label="Kemajuan memuat"><i style={{ transform: `scaleX(${k})` }} /></div>
      </div>
    </div>
  );
}

/** layar tunggu di pintu map yang belum selesai dibangun. */
export function Susun({ teks, k }: { teks: string; k: number }) {
  return <div className={css.susun} role="status"><p key={teks}>{teks}</p><div className={css.bilah}><i style={{ transform: `scaleX(${k})` }} /></div></div>;
}
