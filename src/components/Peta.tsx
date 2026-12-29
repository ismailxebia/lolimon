"use client";

import { useEffect, useState } from "react";
import type { Game } from "@/game/game";
import { SUDUT, type UiState } from "@/game/data";
import { SAPTA, type BatuSapta } from "@/game/peta/sapta";
import { bawaKendi, isiKendi, TIGA } from "@/game/peta/tahapAir";
import Balon from "./Balon";
import { useSentuh } from "./Kendali";
import PilihKartu from "./PilihKartu";
import css from "./Peta.module.css";

/** Lapisan antarmuka di atas map: balon bicara, ajakan bicara, papan nama tempat, dan tujuan. */
export default function Peta({ s, game }: { s: UiState; game: Game }) {
  const bebas = !s.balon && !s.bars;
  const sentuh = useSentuh();
  return (
    <>
      {s.balon && <Balon key={s.balon.id} b={s.balon} game={game} />}
      {s.tempat && !s.balon && (!s.bars || s.prolog || s.lewati) && <div className={css.tempat}><h2>{s.tempat.nama}</h2><p>{s.tempat.sub}</p></div>}
      {s.tugas && sentuh && <TugasHp key={s.tugas} s={s} teks={s.tugas} on={bebas && !s.papan && !s.trio} />}
      {s.tugas && !sentuh && <p className={css.tugas} data-on={bebas} key={s.tugas}><i /><span>{s.tugas}{bawaKendi(s.cerita) ? <KendiAir n={isiKendi(s.cerita).length} /> : s.cerita.awal && <Sapta batu={s.cerita.batu} />}</span></p>}
      {s.ajak && bebas && !sentuh && <button className={css.ajak} key={s.ajak} onClick={() => game.peta.sapa()}><kbd />{s.ajak === "Ki Arga" && !s.cerita.kosong ? "Tantang Ki Arga" : `Bicara dengan ${s.ajak}`}</button>}
      {!s.bars && <Kamera s={s} game={game} />}
      {s.lod && <PapanLod a={s.lod} />}
      {s.narasi && <p className={css.narasi} key={s.narasi} role="status">{s.narasi}</p>}
      {s.trio && <PilihKartu trio={s.trio} game={game} />}
      {s.lewati && <button className={css.lewati} onClick={(e) => { e.currentTarget.blur(); game.peta.lewati(); }}>Lewati <kbd>Esc</kbd></button>}
      <p className={css.cara} data-on={bebas && !s.ajak}><span>WASD atau klik tanah untuk lari{s.cerita.kosong ? ", Enter untuk bicara" : ", klik monstermu untuk mengelusnya"}</span><span>Geser analog untuk lari, A untuk bicara{s.cerita.kosong ? "" : ", B untuk melihat tim"}</span></p>
    </>
  );
}

const KECIL = "lolimon:tugas-kecil"; let kecilKini: boolean | undefined;
const bacaKecil = () => { if (kecilKini === undefined) try { kecilKini = localStorage.getItem(KECIL) === "1"; } catch { kecilKini = false; } return kecilKini!; };
/** tugas di layar sentuh: papan yang diciutkan dengan satu ketukan dan pilihannya diingat. Tugas baru membuka diri sebentar walaupun sedang diciutkan. */
function TugasHp({ s, teks, on }: { s: UiState; teks: string; on: boolean }) {
  const [kecil, setKecil] = useState(bacaKecil), [kilas, setKilas] = useState(kecil), buka = !kecil || kilas;
  useEffect(() => { if (!on || !kilas) return; const t = setTimeout(() => setKilas(false), 5000); return () => clearTimeout(t); }, [on, kilas]);
  const ganti = () => { kecilKini = buka; setKecil(buka); setKilas(false); try { localStorage.setItem(KECIL, buka ? "1" : "0"); } catch { /* tanpa penyimpanan: cukup diingat selama game terbuka */ } };
  const air = bawaKendi(s.cerita) ? isiKendi(s.cerita).length : null;
  return (
    <button type="button" className={`${css.tugas} ${css.tugasHp}`} data-on={on} data-buka={buka} data-tim={!s.cerita.kosong} aria-expanded={buka} aria-label={buka ? `Tugas: ${teks}. ${air !== null ? `Kendi terisi ${air} dari 3. ` : s.cerita.awal ? `Batu Sapta ${s.cerita.batu.length} dari ${SAPTA.length}. ` : ""}Ciutkan` : "Buka tugas"} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); }} onClick={(e) => { e.currentTarget.blur(); ganti(); }}>
      <i aria-hidden="true" />
      {buka && <span>{teks}</span>}
      {s.cerita.awal && <b>{air ?? s.cerita.batu.length}/{air === null ? SAPTA.length : TIGA.length}</b>}
      <em aria-hidden="true" />
      {buka && s.cerita.awal && <small aria-hidden="true">{air === null ? SAPTA.map((b) => <s key={b.id} style={{ background: s.cerita.batu.includes(b.id) ? b.warna : undefined }} />) : TIGA.map((a, i) => <s key={a} style={{ background: i < air ? AIR : undefined }} />)}</small>}
    </button>
  );
}

/** tujuh batu yang dicari: yang sudah didapat menyala dengan warnanya. */
function Sapta({ batu }: { batu: string[] }) {
  return <small className={css.sapta} role="img" aria-label={`Batu Sapta ${batu.length} dari ${SAPTA.length}`}>{SAPTA.map((b) => <Ikon key={b.id} b={b} ada={batu.includes(b.id)} />)}<span>{batu.length}/{SAPTA.length}</span></small>;
}

/** tiga air di kendi; memakai potongan tetes yang sama dengan Batu Tirta. */
const TETES = SAPTA.find((b) => b.id === "tirta")!, AIR = "#7fc6ea";
function KendiAir({ n }: { n: number }) {
  return <small className={css.sapta} role="img" aria-label={`Kendi terisi ${n} dari ${TIGA.length}`}>{TIGA.map((a, i) => <Ikon key={a} b={{ ...TETES, warna: AIR }} ada={i < n} />)}<span>{n}/{TIGA.length}</span></small>;
}

/** ikon piksel satu batu; yang belum ditemukan hanya bayangannya. */
function Ikon({ b, ada }: { b: BatuSapta; ada: boolean }) {
  const jalur = (h: string) => b.ikon.flatMap((r, y) => [...r].map((c, x) => (c === h ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return <svg data-ada={ada} viewBox="0 0 9 9" shapeRendering="crispEdges" style={{ color: ada ? b.warna : undefined }}><path d={jalur("#")} fill="currentColor" /><path d={jalur("+")} fill={ada ? "#fff6dc" : "currentColor"} opacity={ada ? 1 : 0.55} /></svg>;
}

/** arah dan sudut turun kamera; keduanya disimpan di browser. */
function Kamera({ s, game }: { s: UiState; game: Game }) {
  const [buka, setBuka] = useState(false);
  return (
    <div className={css.kamera}>
      <nav aria-label="Kamera">
        <button aria-label={s.lurus ? "Putar kamera ke isometrik" : "Putar kamera ke lurus"} title="Ganti arah (Q)" onClick={(e) => { e.currentTarget.blur(); game.peta.aturArah(!s.lurus); }}><Putar kanan={s.lurus} /></button>
        <button aria-expanded={buka} onClick={(e) => { e.currentTarget.blur(); setBuka(!buka); }}><span>Kamera </span>{s.kamera}°</button>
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
