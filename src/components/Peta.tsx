"use client";

import { useEffect, useRef, useState } from "react";
import type { Game } from "@/game/game";
import { SUDUT, type UiState } from "@/game/data";
import { SAPTA } from "@/game/peta/sapta";
import PilihKartu from "./PilihKartu";
import css from "./Peta.module.css";

/** Lapisan antarmuka di atas map: balon bicara, ajakan bicara, papan nama tempat, dan tujuan. */
export default function Peta({ s, game }: { s: UiState; game: Game }) {
  const bebas = !s.balon && !s.bars;
  return (
    <>
      {s.balon && <Balon key={s.balon.id} b={s.balon} game={game} />}
      {s.tempat && !s.balon && (!s.bars || s.prolog || s.lewati) && <div className={css.tempat}><h2>{s.tempat.nama}</h2><p>{s.tempat.sub}</p></div>}
      {s.tugas && <p className={css.tugas} data-on={bebas} key={s.tugas}><i /><span>{s.tugas}{s.cerita.awal && <Sapta batu={s.cerita.batu} />}</span></p>}
      {s.ajak && bebas && <button className={css.ajak} key={s.ajak} onClick={() => game.peta.sapa()}><kbd />{s.ajak === "Ki Arga" && !s.cerita.kosong ? "Tantang Ki Arga" : `Bicara dengan ${s.ajak}`}</button>}
      {!s.bars && <Kamera s={s} game={game} />}
      {s.lod && <PapanLod a={s.lod} />}
      {s.narasi && <p className={css.narasi} key={s.narasi} role="status">{s.narasi}</p>}
      {s.trio && <PilihKartu trio={s.trio} game={game} />}
      {s.lewati && <button className={css.lewati} onClick={(e) => { e.currentTarget.blur(); game.peta.lewati(); }}>Lewati <kbd>Esc</kbd></button>}
      <p className={css.cara} data-on={bebas && !s.ajak}><span>WASD atau klik tanah untuk lari{s.cerita.kosong ? ", Enter untuk bicara" : ", klik monstermu untuk mengelusnya"}</span><span>Geser analog untuk lari, A untuk bicara{s.cerita.kosong ? "" : ", B untuk melihat tim"}</span></p>
    </>
  );
}

/** tujuh batu yang dicari: yang sudah didapat menyala dengan warnanya. */
function Sapta({ batu }: { batu: string[] }) {
  return <small className={css.sapta} role="img" aria-label={`Batu Sapta ${batu.length} dari ${SAPTA.length}`}>{SAPTA.map((b) => <b key={b.id} data-ada={batu.includes(b.id)} style={{ background: batu.includes(b.id) ? b.warna : undefined }} />)}<span>{batu.length}/{SAPTA.length}</span></small>;
}

/** arah dan sudut turun kamera; keduanya disimpan di browser. */
function Kamera({ s, game }: { s: UiState; game: Game }) {
  const [buka, setBuka] = useState(false);
  return (
    <div className={css.kamera}>
      <nav aria-label="Kamera">
        <button aria-label={s.lurus ? "Putar kamera ke isometrik" : "Putar kamera ke lurus"} title="Ganti arah (Q)" onClick={(e) => { e.currentTarget.blur(); game.peta.aturArah(!s.lurus); }}><Putar kanan={s.lurus} /></button>
        <button aria-expanded={buka} onClick={(e) => { e.currentTarget.blur(); setBuka(!buka); }}>Kamera {s.kamera}°</button>
      </nav>
      {buka && (
        <div>
          <label htmlFor="sudut-kamera">Sudut turun kamera</label>
          <input id="sudut-kamera" type="range" min={SUDUT.min} max={SUDUT.max} step={1} value={s.kamera} aria-valuetext={`${s.kamera} derajat`} onChange={(e) => game.peta.aturKamera(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />
          <p><span>{SUDUT.min}° rendah</span><span>{SUDUT.max}° dari atas</span></p>
          <ul>{[SUDUT.min, SUDUT.awal, 33].map((d) => <li key={d}><button aria-pressed={s.kamera === d} onClick={(e) => { e.currentTarget.blur(); game.peta.aturKamera(d); }}>{d === SUDUT.awal ? `${d}° bawaan` : `${d}°`}</button></li>)}</ul>
          <label id="arah-kamera">Arah kamera</label>
          <ul aria-labelledby="arah-kamera">{([[false, "Isometrik"], [true, "Lurus"]] as const).map(([l, t]) => <li key={t}><button aria-pressed={s.lurus === l} onClick={(e) => { e.currentTarget.blur(); game.peta.aturArah(l); }}>{t}</button></li>)}</ul>
          <small>Q ganti arah, tahan R atau F untuk naik turun</small>
        </div>
      )}
    </div>
  );
}

/** panah melingkar berpiksel. */
function Putar({ kanan }: { kanan?: boolean }) {
  const g = ["...####..", ".##....#.", ".#......#", "........#", "#.......#", "##......#", "####...#.", "##.####.."];
  return <svg viewBox="0 0 9 8" aria-hidden="true" shapeRendering="crispEdges" style={kanan ? { transform: "scaleX(-1)" } : undefined}>{g.flatMap((b, y) => [...b].map((c, x) => c === "#" && <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} />))}</svg>;
}

/** papan angka LOD (tombol L): bukti apa yang sedang digambar. */
function PapanLod({ a }: { a: NonNullable<UiState["lod"]> }) {
  const baris: [string, string][] = [
    ["Daun dan rumput", `${a.kartu.toLocaleString("id")} dari ${a.semua.toLocaleString("id")}`], ["Petak di layar", `${a.petak} dari ${a.petakSemua}`],
    ["Batu halus, sedang, kasar", a.batu.join(", ")], ["Atap halus, sedang, kasar", a.atap.join(", ")], ["Tokoh penuh, 1/2, 1/3, diam", a.tokoh.join(", ")],
    ["Pantulan air", a.pantul ? "digambar" : "dilewati"], ["Segitiga per frame", a.segitiga.toLocaleString("id")], ["Perintah gambar", String(a.gambar)],
  ];
  return <dl className={css.lod}><dt>LOD</dt><dd>hijau dekat, kuning sedang, merah jauh</dd>{baris.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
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
        <div className={css.balon} role="dialog" aria-label={`${b.nama}: ${b.teks}`}>
          <b>{b.nama}</b>
          <p aria-hidden>{b.teks.slice(0, n)}<s>{b.teks.slice(n)}</s></p>
          {b.pilihan && <ul data-on={habis}>{b.pilihan.map((q, i) => <li key={q}><button data-at={i === at} tabIndex={habis ? 0 : -1} onPointerEnter={() => setAt(i)} onClick={() => habis && game.peta.jawab(i)}>{q}</button></li>)}</ul>}
          {!b.pilihan && !b.otomatis && <i data-on={habis} />}
          <em />
        </div>
      </div>
    </>
  );
}
