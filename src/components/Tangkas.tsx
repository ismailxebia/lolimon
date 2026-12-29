"use client";

/** Tampilan permainan kecil jurus Merakara dan Layangga. Keadaannya milik game.tangkas.kini; di sini hanya digambar ulang tiap frame. */
import { useEffect, useReducer, useRef, type PointerEvent } from "react";
import type { Game } from "@/game/game";
import type { Prompt } from "@/game/data";
import { EMAS, kotak, type Arah, type MainBidik, type MainIngat, type MainTahan, type MainTulis, type Titik } from "@/game/tangkas";
import { GLIF } from "@/game/aksara";
import css from "./Tangkas.module.css";

export default function Tangkas({ p, game }: { p: Prompt; game: Game }) {
  const [, gambar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (p.grade) return;
    let r = requestAnimationFrame(function f() { r = requestAnimationFrame(f); gambar(); });
    return () => cancelAnimationFrame(r);
  }, [p.grade]);
  if (p.grade) return <strong className={css.hasil} data-grade={p.grade}>{p.teks}</strong>;
  const m = game.tangkas.kini;
  if (!m) return null;
  const kurir = game.gaya("player").pal === "angin";
  return m.kind === "tulis" ? <Tulis m={m} game={game} /> : m.kind === "bidik" ? <Bidik m={m} game={game} kurir={kurir} /> : m.kind === "ingat" ? <Ingat m={m} game={game} /> : <Tahan m={m} kurir={kurir} sisik={game.gaya("player").pal === "magma"} embun={game.gaya("player").pal === "embun"} kaca={game.gaya("player").pal === "kaca"} />;
}

const Waktu = ({ sisa }: { sisa: number }) => <u className={css.waktu} data-sedikit={sisa < 0.3}><i style={{ transform: `scaleX(${sisa})` }} /></u>;
/** anak panah berpiksel, menghadap ke atas; diputar sesuai arahnya. */
const Panah = ({ putar }: { putar: number }) => <svg className={css.panah} viewBox="0 0 9 9" style={{ rotate: `${putar}deg` }} aria-hidden><path d="M4 0h1v1h1v1h1v1h1v1h1v1H6v4H3V5H0V4h1V3h1V2h1V1h1z" /></svg>;

/* ---------- menulis ---------- */
function Tulis({ m, game }: { m: MainTulis; game: Game }) {
  const jejak = useRef<Titik[]>([]);
  const b = kotak(window.innerWidth, window.innerHeight);
  const gerak = (e: PointerEvent) => {
    const q = { x: (e.clientX - b.x) / b.s, y: (e.clientY - b.y) / b.s }, a = jejak.current[jejak.current.length - 1] ?? q;
    jejak.current = [...jejak.current.slice(-15), q];
    game.tangkas.gores(a, q, Math.max(0.085, 30 / b.s)); // jangkauan minimal selebar ujung jari
  };
  const P = m.titik.map((t) => ({ x: t.x * 100, y: t.y * 100 })), kini = P[m.n], lalu = P[m.n - 1];
  const garis = (q: { x: number; y: number }[]) => q.map((t) => `${t.x},${t.y}`).join(" ");
  return (
    <div className={css.tulis} data-main="tulis" style={{ ["--atas" as string]: `${b.y}px`, ["--bawah" as string]: `${b.y + b.s}px` }} onPointerMove={gerak} onPointerDown={(e) => { jejak.current = []; gerak(e); }}>
      <b className={css.ajak}>Tarik garis lewat titiknya</b>
      <svg viewBox="0 0 100 100" style={{ left: b.x, top: b.y, width: b.s, height: b.s }} aria-hidden>
        <polyline className={css.pola} points={garis(P)} />
        <polyline className={css.tebal} points={garis(P.slice(0, m.n))} />
        <polyline className={css.jadi} points={garis(P.slice(0, m.n))} />
        <polyline className={css.jejak} points={garis(jejak.current.map((t) => ({ x: t.x * 100, y: t.y * 100 })))} />
        {P.map((t, i) => (
          <g key={i} transform={`translate(${t.x} ${t.y}) rotate(45)`} className={css.titik} data-k={i < m.n ? "sudah" : i === m.n ? "kini" : "nanti"}>
            <rect x={-4.4} y={-4.4} width={8.8} height={8.8} /><rect className={css.isi} x={-2.7} y={-2.7} width={5.4} height={5.4} />
          </g>
        ))}
        {kini && <g transform={`translate(${kini.x} ${kini.y})`}><rect className={css.cincin} x={-7} y={-7} width={14} height={14} transform="rotate(45)" /></g>}
      </svg>
      {kini && lalu && <kbd className={css.kunci} style={{ left: b.x + (((kini.x + lalu.x) / 2) / 100) * b.s, top: b.y + (((kini.y + lalu.y) / 2) / 100) * b.s }}><Panah putar={(Math.atan2(kini.y - lalu.y, kini.x - lalu.x) * 180) / Math.PI + 90} /></kbd>}
      <div className={css.kaki}><Waktu sisa={m.sisa} /></div>
    </div>
  );
}

/* ---------- membidik ---------- */
function Bidik({ m, game, kurir }: { m: MainBidik; game: Game; kurir: boolean }) {
  return (
    <div className={css.bidik} data-kurir={kurir}>
      <b className={css.ajak}>{kurir ? "Bidik amplopnya" : "Bidik retakannya"}</b>
      {m.sasaran.map((s, i) => {
        if (s.k < 0 || (s.hasil === undefined ? s.k > 1 : s.k > 1.25)) return null;
        const p = game.project(s.pos());
        return (
          <button key={i} type="button" tabIndex={-1} aria-label={`${kurir ? "Amplop" : "Retakan"} ${i + 1}`} data-hasil={s.hasil === undefined ? undefined : s.hasil ? "kena" : "lepas"} style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%`, ["--k" as string]: Math.min(1, s.k) }} onPointerDown={(e) => { e.preventDefault(); game.tangkas.tembak(i); }}>
            <i /><em><Panah putar={s.arah * 90} /></em>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- menghafal ---------- */
const TEMPAT = ["Atas", "Kanan", "Bawah", "Kiri"];
function Ingat({ m, game }: { m: MainIngat; game: Game }) {
  return (
    <div className={css.ingat} data-main="ingat" data-fase={m.fase}>
      <b className={css.ajak}>{m.fase === "lihat" ? "Hafalkan urutannya" : "Ulangi urutannya"}</b>
      <div className={css.ubin}>
        {GLIF.map((g, i) => (
          <button key={i} type="button" tabIndex={-1} aria-label={`Aksara ${TEMPAT[i]}`} data-p={i} data-nyala={m.nyala === i} data-salah={m.salah === i} onPointerDown={(e) => { e.preventDefault(); game.tangkas.ubin(i as Arah); }}>
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>{g.flatMap((q, y) => [...q].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)))}</svg>
          </button>
        ))}
        <span className={css.hitung}>{m.urutan.map((_, i) => <i key={i} data-on={m.fase === "jawab" && i < m.n} />)}</span>
      </div>
      <Waktu sisa={m.sisa} />
    </div>
  );
}

/* ---------- menahan ---------- */
function Tahan({ m, kurir, sisik, embun, kaca }: { m: MainTahan; kurir: boolean; sisik: boolean; embun: boolean; kaca: boolean }) {
  const emas = m.k >= EMAS[0] && m.k <= EMAS[1];
  return (
    <div className={css.tahan} data-kurir={kurir} data-emas={emas} data-pegang={m.pegang}>
      <b className={css.ajak}>{emas ? "Lepas!" : m.pegang ? "Tahan sampai emas" : kaca ? "Tahan untuk memundurkan waktu" : embun ? "Tahan tatapannya" : sisik ? "Tahan untuk merapatkan sisik" : kurir ? "Tahan untuk mengisi bekal" : "Tahan untuk membuka matanya"}</b>
      <div className={css.botol}><i style={{ transform: `scaleX(${Math.min(1, m.k)})` }} /><em style={{ left: `${EMAS[0] * 100}%`, width: `${(EMAS[1] - EMAS[0]) * 100}%` }} /></div>
      <kbd />
      {!m.pegang && <Waktu sisa={m.sisa} />}
    </div>
  );
}
