"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MONSTERS, Store } from "@/game/data";
import { Game } from "@/game/game";
import { AdeganDuel } from "./Battle";
import duel from "./Battle.module.css";
import css from "./StudioMonster.module.css";

/** Dipasang hanya selama pemutaran jurus. Lepas arena beserta suara dan input saat kembali. */
export default function StudioDuel({ id, aktif, manual, kembali }: { id:string; aktif:number; manual:boolean; kembali:()=>void }) {
  const [store] = useState(() => { const s=new Store(); s.set({trainer:"jingga"}); return s; });
  const s = useSyncExternalStore(store.subscribe,store.get,store.get);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const [game,setGame] = useState<Game|null>(null);
  const [galat,setGalat] = useState(""), [selesai,setSelesai] = useState(false);
  const [ulangi,setUlangi] = useState(0);
  useEffect(() => {
    let g: Game | undefined, mati=false;
    async function jalankan() {
      if(mati || !kanvas.current) return;
      g=new Game(kanvas.current,store,id);
      g.paused=true;
      await g.init();
      if(mati) return;
      if(process.env.NODE_ENV!=="production") (window as unknown as {__game:Game}).__game=g;
      setGame(g);
    }
    void Promise.resolve().then(jalankan).catch((e:unknown) => { if(!mati) setGalat(e instanceof Error ? e.message : String(e)); });
    return () => {
      mati=true;
      const debug=window as unknown as {__game?:Game};
      if (g && debug.__game===g) delete debug.__game;
      g?.dispose();
    };
  },[store,id]);
  useEffect(() => {
    if(!game) return;
    game.sound.start(store.get().sound); game.sound.music(true);
    game.auto=manual ? undefined : "perfect";
    game.paused=false;
    void game.demo("player",aktif).then(() => {
      if(game.dead) return;
      game.sound.music(false);
      setSelesai(true);
    }).catch((e:unknown) => { if(!game.dead) setGalat(e instanceof Error ? e.message : String(e)); });
  },[aktif,game,manual,store,ulangi]);
  return <div className={duel.root}>
    <canvas ref={kanvas} className={duel.canvas} aria-label="Arena duel" />
    {game && <AdeganDuel s={manual || selesai ? s : {...s, prompt:null, hud:false, popups:[]}} game={game} />}
    {galat ? <p role="alert" className={css.muat}>Gagal memuat arena. {galat}</p> :
      !game && <p role="status" className={css.muat}>Memuat arena {Math.floor(s.progress*100)}%</p>}
    <div className={css.alat}>
      <button onClick={kembali}>‹ Studio</button>
      {game && <>
        <button aria-pressed={s.fast} onClick={e => { e.currentTarget.blur(); game.toggleFast(); }}>{s.fast ? "2×" : "1×"}</button>
        <button aria-pressed={s.sound} onClick={e => { e.currentTarget.blur(); game.toggleSound(); }}>{s.sound ? "Suara nyala" : "Suara mati"}</button>
      </>}
    </div>
    {selesai && <div className={css.akhir}>
      <button onClick={kembali}>Pilih jurus</button>
      <button onClick={() => { setSelesai(false); setUlangi(x=>x+1); }}>Ulangi {MONSTERS[id].moves[aktif].name}</button>
    </div>}
  </div>;
}
