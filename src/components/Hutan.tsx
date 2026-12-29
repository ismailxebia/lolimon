"use client";

import { useEffect } from "react";
import type { Game } from "@/game/game";
import { MONSTERS, monsterOf, TRAINERS, type UiState } from "@/game/data";
import { MAKS_ISI } from "@/game/kantong";
import { useSentuh } from "./Kendali";
import peta from "./Peta.module.css";
import css from "./Hutan.module.css";

/** kartu suci kecil: pahatan yang sama dengan kartunya di dalam adegan (dibuat oleh `npm run kartu`). */
export function IkonKartu() { return <i className={css.ikon} aria-hidden="true" />; }
/** satu gambar diam dari lembar monster, menghadap serong ke depan. */
function Rupa({ id, game }: { id: string; game: Game }) {
  const m = game.lembar(id), arah = m.dirs === 16 ? 2 : m.cols > 1 ? 1 : 0, z = 70 / (Math.max(1.5, MONSTERS[id].gaya.tubuh.height) * m.ppu);
  return <span className={css.rupa} aria-hidden="true"><i style={{ left: `calc(50% - ${m.ox * z}px)`, top: 78 - m.oy * z, width: m.w * z, height: m.h * z, backgroundImage: `url(/sprites/${id}.png)`, backgroundSize: `${m.w * m.cols * z}px auto`, backgroundPosition: `0 ${-m.h * arah * z}px` }} /></span>;
}
const kata = (p: number) => (p > 0.75 ? "Hampir pasti" : p > 0.5 ? "Peluang bagus" : p > 0.3 ? "Peluang sedang" : "Masih sulit, lemahkan dulu");

/** dua pilihan tambahan di menu duel liar. */
export function AksiLiar({ s, game }: { s: UiState; game: Game }) {
  const penuh = s.kantong.isi.length >= MAKS_ISI, bisa = s.kantong.kartu > 0 && !penuh;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.repeat || e.metaKey || e.ctrlKey) return; const t = e.key.toLowerCase(); if (t === "k") game.aksiLiar("kartu"); else if (t === "x") game.aksiLiar("kabur"); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [game]);
  return (
    <section className={css.aksi} aria-label="Pilihan duel liar">
      <button data-kartu aria-disabled={!bisa} onClick={() => bisa && game.aksiLiar("kartu")}><IkonKartu /><b>Kartu Suci x{s.kantong.kartu}</b><span>{penuh ? "Kantong penuh" : s.kantong.kartu ? kata(game.peluangTangkap()) : "Habis, berdoalah di altar hutan"}</span></button>
      <button onClick={() => game.aksiLiar("kabur")}><b>Kabur</b><span>Tombol X</span></button>
    </section>
  );
}

/** keterangan dan papan akhir yang tampil di atas duel liar. */
export function LapisLiar({ s, game }: { s: UiState; game: Game }) {
  const a = s.akhir, nama = a && MONSTERS[a.liar.id].name;
  return (
    <>
      {s.narasi && <p className={peta.narasi} key={s.narasi} role="status">{s.narasi}</p>}
      {a && (
        <div className={css.hasil} role="dialog" aria-label="Hasil pertemuan">
          <h2 data-r={a.jenis}>{a.jenis === "tangkap" ? "Tertangkap!" : a.jenis === "menang" ? "Menang!" : "Kalah..."}</h2>
          <p>{a.jenis === "tangkap" ? `${nama} Lv${a.liar.lv} masuk ke kantongmu.` : a.jenis === "menang" ? `${nama} kabur ke dalam rumput dan menjatuhkan ${a.kartu} kartu suci.` : monsterOf("player", s.trainer).tumbang}</p>
          <div>
            <button autoFocus data-utama onClick={() => game.lanjutLiar()}>Lanjut jalan</button>
            {a.jenis === "tangkap" && <button onClick={() => { game.pilihMonster(s.kantong.isi.length - 1); game.lanjutLiar(); }}>Pakai {nama} sekarang</button>}
          </div>
        </div>
      )}
    </>
  );
}

/** tombol kantong di map, papan tim, dan ajakan yang bukan orang. */
export function KantongMap({ s, game }: { s: UiState; game: Game }) {
  const sentuh = useSentuh(); // di layar sentuh tombol A yang mengajak
  const bebas = !s.balon && !s.bars && !s.papan, k = s.kantong, bawaan = s.cerita.awal ?? TRAINERS[s.trainer]?.monster ?? "singabara";
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (e.key.toLowerCase() === "t" && !s.balon && !s.bars) game.bukaPapan(!s.papan); else if (e.key === "Escape" && s.papan) game.bukaPapan(false); };
    window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t);
  }, [game, s.papan, s.balon, s.bars]);
  const kartu = (i: number, id: string, lv: number) => (
    <li key={i} data-maju={k.aktif === i}>
      <button aria-pressed={k.aktif === i} onClick={() => game.pilihMonster(i)}><Rupa id={id} game={game} /><b>{MONSTERS[id].name}</b><span>{i < 0 ? (s.cerita.awal ? "Teman pertama" : "Bawaan") : `Lv${lv}`} · {k.aktif === i ? "Maju" : MONSTERS[id].el}</span></button>
      {i >= 0 && k.aktif !== i && <button className={css.lepas} aria-label={`Lepaskan ${MONSTERS[id].name} Lv${lv}`} onClick={() => game.lepasMonster(i)}>Lepas</button>}
    </li>
  );
  return (
    <>
      {s.ajakan && bebas && !sentuh && <button className={peta.ajak} onClick={() => game.peta.sapa()}><kbd />{s.ajakan}</button>}
      {!s.balon && !s.bars && !s.cerita.kosong && <button className={css.kantong} aria-expanded={s.papan} onClick={(e) => { e.currentTarget.blur(); game.bukaPapan(!s.papan); }}><IkonKartu /><span>{k.kartu}</span><b>Tim {k.isi.length + 1}</b><kbd>T</kbd></button>}
      {s.papan && (
        <div className={css.lapis} onClick={(e) => { if (e.target === e.currentTarget) game.bukaPapan(false); }}>
          <div className={css.papan} role="dialog" aria-label="Tim monster">
            <header><h2>Tim monster</h2><p>{k.kartu} kartu suci, {k.isi.length} dari {MAKS_ISI} tempat terisi</p><button autoFocus onClick={() => game.bukaPapan(false)}>Tutup</button></header>
            <ul>{kartu(-1, bawaan, 0)}{k.isi.map((m, i) => kartu(i, m.id, m.lv))}</ul>
            <small>{k.isi.length ? (game.punyaImut(monsterOf("player", s.trainer)) ? "Monster yang maju ikut berlari di belakangmu." : `Wujud kecil monster ini belum ada, jadi ${MONSTERS[bawaan].name} yang tetap mengikutimu.`) : "Tangkap monster liar di rumput tinggi hutan, lewat gapura di barat kampung."}</small>
          </div>
        </div>
      )}
    </>
  );
}
