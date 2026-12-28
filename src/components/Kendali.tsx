"use client";

import { useEffect, useRef, useSyncExternalStore, type PointerEvent } from "react";
import type { Game } from "@/game/game";
import type { UiState } from "@/game/data";
import css from "./Kendali.module.css";

/* ---------- layar sentuh atau bukan ---------- */
let pernah = false; // laptop berlayar sentuh: kendali muncul sejak sentuhan pertama
const kasar = "(pointer: coarse)";
const langgan = (fn: () => void) => {
  const m = matchMedia(kasar), t = (e: globalThis.PointerEvent) => { if (e.pointerType === "touch" && !pernah) { pernah = true; fn(); } };
  m.addEventListener("change", fn); window.addEventListener("pointerdown", t, true);
  return () => { m.removeEventListener("change", fn); window.removeEventListener("pointerdown", t, true); };
};
export const useSentuh = () => useSyncExternalStore(langgan, () => pernah || matchMedia(kasar).matches, () => false);

/* ---------- bentuk piksel ---------- */
/** lingkaran berpiksel berdiameter `d` di tengah kotak `n` x `n`, sebagai jalur SVG. */
const bulat = (n: number, d: number) => {
  let s = ""; const r = d / 2, t = n / 2;
  for (let y = 0; y < n; y++) { const b = y + 0.5 - t; if (Math.abs(b) >= r) continue; const w = Math.round(Math.sqrt(r * r - b * b)); if (w) s += `M${t - w} ${y}h${w * 2}v1h${-w * 2}z`; }
  return s;
};
const ALAS = { tepi: bulat(32, 32) + bulat(32, 30), garis: bulat(32, 30) + bulat(32, 27), isi: bulat(32, 27) };
const KNOP = { tepi: bulat(16, 16) + bulat(16, 14), isi: bulat(16, 14), kilau: "M5 3h6v1h-6zM4 4h2v1h-2z" };
const PANAH = "M15 3h2v1h-2zM14 4h4v1h-4z";

/** tombol di layar meniru papan ketik, jadi balon, ajakan, dan jurus memakai jalur yang sama. */
const kirim = (jenis: "keydown" | "keyup", key: string) => window.dispatchEvent(new KeyboardEvent(jenis, { key, code: key, bubbles: true, cancelable: true }));
const getar = () => { try { navigator.vibrate?.(8); } catch { /* tidak didukung */ } };

/** Analog transparan di kiri, A dan B di kanan. Hanya untuk layar sentuh. */
export default function Kendali({ s, game }: { s: UiState; game: Game }) {
  if (s.phase === "peta") {
    const pilih = !!s.balon?.pilihan, main = !s.papan && !s.prolog && !s.trio && (!s.bars || !!s.balon), kosong = s.cerita.kosong;
    const a = s.balon ? (pilih ? "Pilih" : "Lanjut") : s.ajak === "Ki Arga" && !kosong ? "Tantang" : s.ajak ? "Bicara" : s.ajakan ? s.ajakan.split(" ")[0] : "";
    return (
      <div className={css.kendali} data-on={main}>
        <Analog game={game} pilih={pilih} on={main && (!s.balon || pilih)} />
        <Tombol huruf="B" teks={pilih ? "Batal" : s.balon ? "Lanjut" : "Tim"} siap={!!s.balon || !kosong} on={main && (!!s.balon || !kosong)} turun={() => (s.balon ? kirim("keydown", "Backspace") : game.bukaPapan(true))} />
        <Tombol huruf="A" teks={a} siap={main && !!a} on={main} turun={() => kirim("keydown", "Enter")} naik={() => kirim("keyup", "Enter")} />
      </div>
    );
  }
  const p = s.prompt, tekan = p && !p.grade && ["serang", "tangkis", "gempur", "tahan"].includes(p.kind);
  if (!tekan) return null;
  return (
    <div className={css.kendali} data-on>
      <Tombol key={p.id} huruf="A" teks={{ serang: "Serang", tangkis: "Tangkis", gempur: "Tekan terus", tahan: "Tahan" }[p.kind as "serang"]} siap besar on turun={() => kirim("keydown", "Enter")} naik={() => kirim("keyup", "Enter")} />
    </div>
  );
}

function Analog({ game, pilih, on }: { game: Game; pilih: boolean; on: boolean }) {
  const knop = useRef<SVGSVGElement>(null), jari = useRef(-1), lalu = useRef(""), el = useRef<HTMLDivElement>(null);
  const lepas = () => { jari.current = -1; lalu.current = ""; game.peta.setir(0, 0); if (knop.current) knop.current.style.transform = ""; if (el.current) el.current.dataset.pegang = "false"; };
  useEffect(() => () => game.peta.setir(0, 0), [game]);
  const gerak = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation(); if (e.pointerId !== jari.current) return;
    const k = e.currentTarget.getBoundingClientRect(), r = k.width * 0.3; let x = (e.clientX - k.left - k.width / 2) / r, y = (e.clientY - k.top - k.height / 2) / r;
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
    if (knop.current) knop.current.style.transform = `translate(${x * r}px, ${y * r}px)`;
    const jalan = L > 0.24; game.peta.setir(jalan ? x : 0, jalan ? y : 0);
    // di pilihan balon, analog menggeser pilihan sekali tiap dorongan
    const arah = L > 0.55 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? "ArrowRight" : "ArrowLeft") : y > 0 ? "ArrowDown" : "ArrowUp") : L < 0.35 ? "" : lalu.current;
    if (arah !== lalu.current) { lalu.current = arah; if (pilih && arah) { kirim("keydown", arah); kirim("keyup", arah); } }
  };
  const selesai = (e: PointerEvent) => { e.stopPropagation(); if (e.pointerId === jari.current) lepas(); };
  return (
    <div ref={el} className={css.analog} data-on={on} aria-hidden="true"
      onPointerDown={(e) => { e.stopPropagation(); if (jari.current >= 0) return; jari.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jarinya sudah terangkat */ } e.currentTarget.dataset.pegang = "true"; gerak(e); }}
      onPointerMove={gerak} onPointerUp={selesai} onPointerCancel={selesai} onLostPointerCapture={selesai}>
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" fillRule="evenodd">
        <path d={ALAS.isi} className={css.dasar} /><path d={ALAS.tepi} className={css.tinta} /><path d={ALAS.garis} className={css.krem} />
        {[0, 90, 180, 270].map((q) => <path key={q} d={PANAH} className={css.krem} transform={`rotate(${q} 16 16)`} />)}
      </svg>
      <svg ref={knop} className={css.knop} viewBox="0 0 16 16" shapeRendering="crispEdges" fillRule="evenodd"><path d={KNOP.isi} className={css.krem} /><path d={KNOP.tepi} className={css.tinta} /><path d={KNOP.kilau} fill="#fff" /></svg>
    </div>
  );
}

function Tombol({ huruf, teks, siap, besar, on, turun, naik }: { huruf: "A" | "B"; teks: string; siap: boolean; besar?: boolean; on: boolean; turun: () => void; naik?: () => void }) {
  const jari = useRef(-1), lepas = (e: PointerEvent<HTMLButtonElement>) => { e.stopPropagation(); if (e.pointerId !== jari.current) return; jari.current = -1; e.currentTarget.dataset.tekan = "false"; naik?.(); };
  return (
    <button type="button" tabIndex={-1} className={css.tombol} data-h={huruf} data-siap={siap} data-besar={besar} data-on={on} aria-label={teks ? `${huruf}: ${teks}` : huruf}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); if (jari.current >= 0) return; jari.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jarinya sudah terangkat */ } e.currentTarget.dataset.tekan = "true"; getar(); turun(); }}
      onPointerMove={(e) => e.stopPropagation()} onPointerUp={lepas} onPointerCancel={lepas} onLostPointerCapture={lepas}>
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" fillRule="evenodd" aria-hidden="true"><path d={KNOP.isi} className={css.warna} /><path d={KNOP.tepi} className={css.tinta} /><path d={KNOP.kilau} className={css.krem} /></svg>
      <b aria-hidden="true">{huruf}</b>{teks && <span aria-hidden="true">{teks}</span>}
    </button>
  );
}
