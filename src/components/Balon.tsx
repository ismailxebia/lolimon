"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Game } from "@/game/game";
import type { UiState } from "@/game/data";
import { batuSiap, HURUF, lukisBingkai, lukisEkor, lukisSambungan, muatBatu, TEPI, type Jenis } from "./bingkai";
import css from "./Balon.module.css";

if (typeof window !== "undefined") void muatBatu().catch(() => {}); // batunya sudah siap sebelum percakapan pertama

/** baris berikutnya dari orang yang sama tidak membuka papan dari awal lagi. */
const terakhir = { nama: "", tutup: 0 };

/** kanvas bingkai yang mengikuti ukuran induknya. `huruf` = ukuran huruf induk dibanding huruf isi balon. */
function Bingkai({ jenis, huruf = 1, nyala = true }: { jenis: Jenis; huruf?: number; nyala?: boolean }) {
  const el = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const k = el.current!, induk = k.parentElement!; let lama = "";
    const lukis = () => {
      const w = induk.offsetWidth, h = induk.offsetHeight, s = parseFloat(getComputedStyle(induk).fontSize) / huruf / HURUF, dpr = Math.min(3, window.devicePixelRatio || 1), kunci = [w, h, s, dpr].join(); if (!w || !batuSiap() || kunci === lama) return; lama = kunci;
      lukisBingkai(k, w / s, h / s, s * dpr, jenis, nyala);
      const t = TEPI * s; Object.assign(k.style, { left: `${-t}px`, top: `${-t}px`, width: `${k.width / dpr}px`, height: `${k.height / dpr}px` });
    };
    lukis(); if (!batuSiap()) void muatBatu().then(lukis, () => {}); const r = new ResizeObserver(lukis); r.observe(induk); return () => r.disconnect();
  }, [jenis, huruf, nyala]);
  return <canvas ref={el} className={css.kanvas} aria-hidden="true" />;
}

/** ekor ke kepala pembicara; panjang dan letaknya diatur map tiap frame lewat --ekor dan --panjang. */
function Ekor() {
  const a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    let lama = 0; const induk = a.current!.parentElement!;
    const lukis = () => { const dpr = Math.min(3, window.devicePixelRatio || 1), u = (parseFloat(getComputedStyle(induk).fontSize) / HURUF) * dpr; if (u === lama || !batuSiap() || !a.current || !b.current) return; lama = u; lukisSambungan(a.current, u * 1.4); lukisEkor(b.current, u * 1.2); };
    lukis(); if (!batuSiap()) void muatBatu().then(lukis, () => {}); window.addEventListener("resize", lukis); return () => window.removeEventListener("resize", lukis);
  }, []);
  return <em className={css.ekor} aria-hidden="true"><canvas ref={b} /><canvas ref={a} /></em>;
}

/** huruf keluar satu-satu; tekan sekali untuk menuntaskan, sekali lagi untuk lanjut. */
export default function Balon({ b, game }: { b: NonNullable<UiState["balon"]>; game: Game }) {
  const el = useRef<HTMLDivElement>(null), [n, setN] = useState(0), [at, setAt] = useState(0), habis = n >= b.teks.length;
  const [sambung] = useState(() => terakhir.nama === b.nama && performance.now() - terakhir.tutup < 250);
  useEffect(() => () => { terakhir.nama = b.nama; terakhir.tutup = performance.now(); }, [b.nama]);
  useEffect(() => { const p = game.peta; p.balonEl = el.current; return () => { if (p.balonEl === el.current) p.balonEl = null; }; }, [game]);
  useEffect(() => {
    if (habis) return;
    const t = setTimeout(() => { setN((q) => q + 1); if (n % 3 === 0) game.sound.play("huruf"); }, /[.,!?]/.test(b.teks[n - 1] ?? "") ? 120 : 22);
    return () => clearTimeout(t);
  }, [n, habis, b.teks, game]);
  // pilihan baru menerima Enter sesaat setelah muncul, supaya menekan cepat tidak memilih tanpa sengaja
  const muncul = useRef(0);
  useEffect(() => { if (habis) muncul.current = performance.now(); }, [habis]);
  const lanjut = (i = at) => { if (!habis) setN(b.teks.length); else if (!b.pilihan || performance.now() - muncul.current > 320) game.peta.jawab(i); };
  useEffect(() => {
    if (b.otomatis) return;
    const k = (e: KeyboardEvent) => {
      const d = { ArrowUp: -1, ArrowLeft: -1, w: -1, a: -1, ArrowDown: 1, ArrowRight: 1, s: 1, d: 1 }[e.key];
      if (d && b.pilihan && habis) { e.preventDefault(); setAt((q) => (q + d + b.pilihan!.length) % b.pilihan!.length); game.sound.play("select"); }
      else if (e.key === "Backspace" && !e.repeat) { e.preventDefault(); lanjut(b.pilihan ? b.pilihan.length - 1 : 0); }
      else if ((e.key === "Enter" || e.key === " " || e.key === "e") && !e.repeat) { e.preventDefault(); lanjut(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <>
      {!b.otomatis && <div className={css.lapis} onClick={() => { if (!b.pilihan || !habis) lanjut(); }} />}
      <div className={css.letak} ref={el}>
        <div className={css.balon} data-sambung={sambung} role="dialog" aria-label={`${b.nama}: ${b.teks}`}>
          <Bingkai jenis="papan" />
          <Ekor />
          {b.nama && <b className={css.nama}><Bingkai jenis="nama" huruf={0.62} /><span>{b.nama}</span></b>}
          <p aria-hidden>{b.teks.slice(0, n)}<s>{b.teks.slice(n)}</s></p>
          {b.pilihan && <ul data-on={habis}>{b.pilihan.map((q, i) => <li key={q}><button data-at={i === at} tabIndex={habis ? 0 : -1} onPointerEnter={() => setAt(i)} onClick={() => habis && game.peta.jawab(i)}><Bingkai jenis="pilihan" huruf={0.7} nyala={i === at} /><span>{q}</span></button></li>)}</ul>}
          {!b.pilihan && !b.otomatis && <i data-on={habis} />}
        </div>
      </div>
    </>
  );
}
