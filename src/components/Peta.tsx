"use client";

import { useEffect, useRef, useState } from "react";
import type { Game } from "@/game/game";
import type { UiState } from "@/game/data";
import css from "./Peta.module.css";

/** Lapisan antarmuka di atas map: balon bicara, ajakan bicara, papan nama tempat, dan tujuan. */
export default function Peta({ s, game }: { s: UiState; game: Game }) {
  const bebas = !s.balon && !s.bars;
  return (
    <>
      {s.balon && <Balon key={s.balon.id} b={s.balon} game={game} />}
      {s.tempat && !s.balon && !s.bars && <div className={css.tempat}><h2>{s.tempat.nama}</h2><p>{s.tempat.sub}</p></div>}
      {s.tugas && <p className={css.tugas} data-on={bebas} key={s.tugas}><i />{s.tugas}</p>}
      {s.ajak && bebas && <button className={css.ajak} key={s.ajak} onClick={() => game.peta.sapa()}><kbd />{s.ajak === "Ki Arga" ? "Tantang Ki Arga" : `Bicara dengan ${s.ajak}`}</button>}
      <p className={css.cara} data-on={bebas && !s.ajak}><span>WASD atau klik tanah untuk jalan, Shift untuk lari</span><span>Ketuk tanah untuk jalan, tahan dan geser untuk mengarahkan</span></p>
    </>
  );
}

/** huruf keluar satu-satu; tekan sekali untuk menuntaskan, sekali lagi untuk lanjut. */
function Balon({ b, game }: { b: NonNullable<UiState["balon"]>; game: Game }) {
  const el = useRef<HTMLDivElement>(null), [n, setN] = useState(0), [at, setAt] = useState(0), habis = n >= b.teks.length;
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
    const k = (e: KeyboardEvent) => {
      const d = { ArrowUp: -1, ArrowLeft: -1, w: -1, a: -1, ArrowDown: 1, ArrowRight: 1, s: 1, d: 1 }[e.key];
      if (d && b.pilihan && habis) { e.preventDefault(); setAt((q) => (q + d + b.pilihan!.length) % b.pilihan!.length); game.sound.play("select"); }
      else if ((e.key === "Enter" || e.key === " " || e.key === "e") && !e.repeat) { e.preventDefault(); lanjut(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <>
      <div className={css.lapis} onClick={() => { if (!b.pilihan || !habis) lanjut(); }} />
      <div className={css.letak} ref={el}>
        <div className={css.balon} role="dialog" aria-label={`${b.nama}: ${b.teks}`}>
          <b>{b.nama}</b>
          <p aria-hidden>{b.teks.slice(0, n)}<s>{b.teks.slice(n)}</s></p>
          {b.pilihan && <ul data-on={habis}>{b.pilihan.map((q, i) => <li key={q}><button data-at={i === at} tabIndex={habis ? 0 : -1} onPointerEnter={() => setAt(i)} onClick={() => habis && game.peta.jawab(i)}>{q}</button></li>)}</ul>}
          {!b.pilihan && <i data-on={habis} />}
          <em />
        </div>
      </div>
    </>
  );
}
