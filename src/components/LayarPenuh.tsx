"use client";
/** Tombol layar penuh. Tidak muncul di peramban yang tidak bisa (Safari di iPhone). */
import { useSyncExternalStore } from "react";
import css from "./Battle.module.css";

// Safari lama memakai nama berawalan webkit
type Dok = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type Akar = HTMLElement & { webkitRequestFullscreen?: () => void };
const penuh = () => { const d = document as Dok; return !!(d.fullscreenElement ?? d.webkitFullscreenElement); };
const bisa = () => { const d = document as Dok; return !!(d.fullscreenEnabled ?? d.webkitFullscreenEnabled); };
const pantau = (f: () => void) => { const n = ["fullscreenchange", "webkitfullscreenchange"]; n.forEach((e) => document.addEventListener(e, f)); return () => n.forEach((e) => document.removeEventListener(e, f)); };
const diam = () => () => {}, tidak = () => false;

async function ganti() {
  const d = document as Dok, a = document.documentElement as Akar;
  try {
    if (penuh()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.());
    else await (a.requestFullscreen ? a.requestFullscreen({ navigationUI: "hide" }) : a.webkitRequestFullscreen?.());
  } catch { /* ditolak peramban: tampilan tetap seperti semula */ }
}
const BUKA = "M0 0h4v1.5H1.5V4H0zM7 0h4v4H9.5V1.5H7zM0 7h1.5v2.5H4V11H0zM9.5 7H11v4H7V9.5h2.5z", TUTUP = "M2.5 0H4v4H0V2.5h2.5zM7 0h1.5v2.5H11V4H7zM0 7h4v4H2.5V8.5H0zM7 7h4v1.5H8.5V11H7z";

export default function LayarPenuh() {
  const ada = useSyncExternalStore(diam, bisa, tidak), on = useSyncExternalStore(pantau, penuh, tidak);
  if (!ada) return null;
  const teks = on ? "Keluar dari layar penuh" : "Layar penuh";
  // fokus dilepas supaya Enter dan spasi tetap milik game
  return <button className={css.penuh} aria-label={teks} title={teks} aria-pressed={on} onClick={(e) => { e.currentTarget.blur(); void ganti(); }}><svg viewBox="0 0 11 11" aria-hidden><path d={on ? TUTUP : BUKA} fill="currentColor" /></svg></button>;
}
