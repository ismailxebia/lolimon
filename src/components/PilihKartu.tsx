"use client";

import { useEffect } from "react";
import type { Game } from "@/game/game";
import { MONSTERS, type UiState } from "@/game/data";
import { KI_WANA } from "@/game/peta/warga";
import css from "./PilihKartu.module.css";

/** papan di bawah layar saat tiga kartu ditawarkan di altar Ki Wana. Kartunya sendiri juga bisa disentuh. */
export default function PilihKartu({ trio, game }: { trio: NonNullable<UiState["trio"]>; game: Game }) {
  const { isi, i } = trio, id = isi[i], m = MONSTERS[id];
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const q = game.peta.hutan.pilih, d = { ArrowLeft: -1, ArrowUp: -1, a: -1, ArrowRight: 1, ArrowDown: 1, d: 1 }[e.key]; if (!q) return;
      if (d) { e.preventDefault(); if (!e.repeat) q.lirik(i + d); } else if ((e.key === "Enter" || e.key === " " || e.key === "e") && !e.repeat) { e.preventDefault(); q.ambil(); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [game, i]);
  return (
    <section className={css.papan} aria-label="Pilih monster pertamamu">
      <button className={css.panah} aria-label="Kartu sebelumnya" onClick={(e) => { e.currentTarget.blur(); game.peta.hutan.pilih?.lirik(i - 1); }}><i /></button>
      <div key={id} role="status">
        <h2>{m.name}</h2><p className={css.gelar} style={{ color: m.gaya.panas }}>{m.title}, unsur {m.el}</p><p>{KI_WANA.sifat[id]}</p>
      </div>
      <button className={css.panah} data-kanan aria-label="Kartu berikutnya" onClick={(e) => { e.currentTarget.blur(); game.peta.hutan.pilih?.lirik(i + 1); }}><i /></button>
      <button className={css.bawa} onClick={(e) => { e.currentTarget.blur(); game.peta.hutan.pilih?.ambil(); }}>Pilih {m.name}</button>
    </section>
  );
}
