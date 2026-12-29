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

/* ---------- bentuk ---------- */
/** huruf bergaris rata seperti lambang di gamepad. */
const HURUF = { A: "M4.6 19.5 12 4.5l7.4 15M7.5 14.4h9", B: "M6.8 4.8h6a3.4 3.4 0 0 1 0 6.8h-6zM6.8 11.6h6.9a3.8 3.8 0 0 1 0 7.6H6.8z" };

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
  const knop = useRef<HTMLSpanElement>(null), jari = useRef(-1), lalu = useRef(""), el = useRef<HTMLDivElement>(null);
  const lepas = () => { jari.current = -1; lalu.current = ""; game.peta.setir(0, 0); if (knop.current) knop.current.style.transform = ""; if (el.current) el.current.dataset.pegang = "false"; };
  useEffect(() => () => game.peta.setir(0, 0), [game]);
  const gerak = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation(); if (e.pointerId !== jari.current) return;
    const k = e.currentTarget.getBoundingClientRect(), r = k.width * 0.3; let x = (e.clientX - k.left - k.width / 2) / r, y = (e.clientY - k.top - k.height / 2) / r;
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
    if (knop.current) knop.current.style.transform = `translate(${x * r * 0.56}px, ${y * r * 0.56}px)`;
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
      <i className={css.cakram} />
      <span ref={knop} className={css.knop} />
    </div>
  );
}

function Tombol({ huruf, teks, siap, besar, on, turun, naik }: { huruf: "A" | "B"; teks: string; siap: boolean; besar?: boolean; on: boolean; turun: () => void; naik?: () => void }) {
  const jari = useRef(-1), lepas = (e: PointerEvent<HTMLButtonElement>) => { e.stopPropagation(); if (e.pointerId !== jari.current) return; jari.current = -1; e.currentTarget.dataset.tekan = "false"; naik?.(); };
  return (
    <button type="button" tabIndex={-1} className={css.tombol} data-h={huruf} data-siap={siap} data-besar={besar} data-on={on} aria-label={teks ? `${huruf}: ${teks}` : huruf}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); if (jari.current >= 0) return; jari.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jarinya sudah terangkat */ } e.currentTarget.dataset.tekan = "true"; getar(); turun(); }}
      onTouchEnd={(e) => e.preventDefault()} /* tanpa ini klik susulan browser jatuh ke lapisan yang baru terbuka dan langsung menutupnya */
      onPointerMove={(e) => e.stopPropagation()} onPointerUp={lepas} onPointerCancel={lepas} onLostPointerCapture={lepas}>
      <i className={css.muka} aria-hidden="true"><svg viewBox="0 0 24 24"><path d={HURUF[huruf]} /></svg></i>
    </button>
  );
}
