"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import type { Game } from "@/game/game";
import { daya, MAKS_CAP, MOODS, MONSTERS, LAWAN, PICK, PILIH_TRAINER, Store, TRAINERS, monsterOf, type Mood, type Prompt, type Side, type UiState } from "@/game/data";
import Kendali, { useSentuh } from "./Kendali";
import { AksiLiar, KantongMap, LapisLiar } from "./Hutan";
import LayarPenuh from "./LayarPenuh";
import { Muat, Susun } from "./Muat";
import Peta from "./Peta";
import Tangkas from "./Tangkas";
import css from "./Battle.module.css";

export default function Battle() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [store] = useState(() => new Store());
  const [game, setGame] = useState<Game | null>(null);
  const [err, setErr] = useState("");
  const s = useSyncExternalStore(store.subscribe, store.get, store.get), sentuh = useSentuh();

  useEffect(() => {
    let g: Game | null = null, gone = false;
    // three.js hanya dimuat di browser
    import("@/game/game")
      .then(async ({ Game }) => {
        if (gone || !canvas.current) return;
        g = new Game(canvas.current, store);
        await g.init();
        if (gone) return;
        setGame(g);
        if (process.env.NODE_ENV !== "production") (window as unknown as { __game: Game }).__game = g;
      })
      .catch((e: unknown) => { console.error(e); if (!gone) { setErr(e instanceof Error ? e.message : String(e)); store.set({ phase: "error" }); } });
    return () => { gone = true; g?.dispose(); };
  }, [store]);

  return (
    <main className={css.root} data-sentuh={sentuh} data-fase={s.phase} data-balon={!!s.balon}>
      <canvas ref={canvas} className={css.canvas} />
      {game && <AdeganDuel s={s} game={game} />}
      {s.phase === "menu" && game && <Menu s={s} game={game} />}
      {s.phase === "title" && game && <Title s={s} game={game} onStart={() => s.simpanan ? game?.lanjutkan() : game?.masukPeta()} onBaru={() => game?.mulaiBaru()} onDuel={() => void game?.start()} />}
      {s.phase === "peta" && game && <><Peta s={s} game={game} /><KantongMap s={s} game={game} /></>}
      {sentuh && game && <Kendali s={s} game={game} />}
      {s.liar && game && s.phase !== "peta" && <LapisLiar s={s} game={game} />}
      {(s.phase === "win" || s.phase === "lose") && (
        <div className={css.end}>
          <h2 data-r={s.phase}>{s.phase === "win" ? "Menang!" : "Kalah..."}</h2>
          <p>{s.phase === "win" ? `${MONSTERS[LAWAN].name} kembali tidur setelah ${s.turn} giliran.` : monsterOf("player", s.trainer).tumbang}</p>
          <div><button autoFocus className={css.go} onClick={() => void game?.start(true)}>Tarung lagi</button><button className={css.alt} onClick={() => game?.masukPeta(s.phase as "win" | "lose")}>Balik ke kampung</button><button className={css.alt} onClick={() => game?.toTitle()}>{KE_JUDUL}</button></div>
        </div>
      )}
      <Muat on={s.phase === "loading" || (s.phase === "title" && !game)} teks={s.tahap} k={s.progress} />
      {s.susun && <Susun {...s.susun} />}
      {s.phase === "error" && <div className={css.end}><h2 data-r="lose">Gagal memuat</h2><p>Game ini butuh WebGL 2. {err}</p></div>}
      <div className={css.tools}>
        {game && s.phase !== "title" && s.phase !== "peta" && <>
          <button onClick={() => game.toggleFast()} aria-pressed={s.fast}>{s.fast ? "2x" : "1x"}</button>
          <button onClick={() => game.toggleSound()} aria-pressed={s.sound}>{s.sound ? "Suara nyala" : "Suara mati"}</button>
        </>}
        <LayarPenuh />
      </div>
    </main>
  );
}

/** Lapisan adegan yang sama untuk pertandingan dan pemutaran satu jurus di studio. */
export function AdeganDuel({ s, game }: { s: UiState; game: Game }) {
  return (
    <>
      <div className={css.bar} data-on={s.bars} /><div className={css.bar} data-on={s.bars} data-b />
      <Bars s={s} game={game} />
      <div className={css.popups}>
        {s.popups.map((p) => <span key={p.id} className={css.pop} data-k={p.kind} style={{ left: `clamp(${p.text.length * 0.29}em, ${p.x * 100}%, calc(100% - ${p.text.length * 0.29}em))`, top: `${p.y * 100}%` }}>{p.text}</span>)}
      </div>
      {s.card && <div key={s.card.name} className={css.card} data-big={s.card.big} data-el={s.card.el}><b>{s.card.name}</b></div>}
      {s.cutin && <div className={css.cut} data-side={s.cutin.side} data-el={game.monster(s.cutin.side).el}><Face id={s.cutin.face} mood="teriak" /></div>}
      {s.line && <Talk key={s.line.face + s.line.text} line={s.line} small={s.phase === "menu"} />}
      {s.prompt && (tangkas(s.prompt) ? <Tangkas key={s.prompt.id} p={s.prompt} game={game} /> : <Ask key={s.prompt.id} p={s.prompt} game={game} streak={s.streak} />)}
    </>
  );
}

/** satu kolom dari lembar potret. */
function Face({ id, mood = "biasa", className }: { id: string; mood?: Mood; className?: string }) {
  return <i className={`${css.face} ${className ?? ""}`} style={{ backgroundImage: `url(/sprites/${id}.potret.png)`, "--f": MOODS.indexOf(mood) } as CSSProperties} />;
}
/** kedip di sela-sela diam. */
function useBlink(mood: Mood) {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (mood !== "biasa") return;
    let t = setTimeout(function loop() { setShut(true); t = setTimeout(() => { setShut(false); t = setTimeout(loop, 1800 + Math.random() * 2600); }, 130); }, 1500);
    return () => clearTimeout(t);
  }, [mood]);
  return mood === "biasa" && shut ? "kedip" : mood;
}

/** kotak dialog: huruf keluar satu-satu, mulut ikut bergerak. */
/** `small`: sapaan saat memilih jurus, dipindah ke atas supaya tidak bertabrakan dengan menu. */
function Talk({ line, small }: { line: NonNullable<UiState["line"]>; small: boolean }) {
  const [n, setN] = useState(0);
  const done = n >= line.text.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setN((q) => q + 1), /[.,!?]/.test(line.text[n - 1] ?? "") ? 130 : 24);
    return () => clearTimeout(t);
  }, [n, done, line.text]);
  // "teriak" sudah membuka mulut; selain itu berganti antara raut asli dan "bicara"
  const mood: Mood = done || line.mood === "teriak" ? (line.mood === "bicara" ? "biasa" : line.mood) : Math.floor(n / 3) % 2 ? "bicara" : line.mood === "bicara" ? "biasa" : line.mood;
  const who = TRAINERS[line.face];
  return (
    <div className={css.talk} data-side={line.side} data-small={small}>
      <Face id={line.face} mood={useBlink(mood)} />
      <p aria-label={`${who.name}: ${line.text}`}><b>{who.name}</b><span aria-hidden>{line.text.slice(0, n)}<s>{line.text.slice(n)}</s></span></p>
    </div>
  );
}

const SAY = {
  serang: { perfect: "SEMPURNA!", good: "BAGUS", miss: "MELESET" },
  tangkis: { perfect: "TANGKIS!", good: "TERTAHAN", miss: "KENA" },
  gempur: { perfect: "MAKSIMAL!", good: "BAGUS", miss: "KURANG KUAT" },
};
type Tekan = keyof typeof SAY;
/** jurus dengan permainan sendiri; sisanya cukup satu tombol. */
const tangkas = (p: Prompt) => !(p.kind in SAY);
function Ask({ p, game, streak }: { p: Prompt; game: Game; streak: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (p.grade) return;
    let r = requestAnimationFrame(function f() {
      r = requestAnimationFrame(f);
      el.current?.style.setProperty("--k", String(game.promptK()));
      if (el.current) el.current.dataset.hot = String(game.promptHot());
    });
    return () => cancelAnimationFrame(r);
  }, [p.grade, game]);
  const mash = p.kind === "gempur";
  return (
    <div ref={el} className={css.ask} data-kind={p.kind} data-grade={p.grade ?? undefined}>
      {p.grade
        ? <strong>{p.grade === "miss" && !mash ? (p.early ? "KECEPATAN" : p.kind === "serang" ? "TERLAMBAT" : "KENA") : SAY[p.kind as Tekan][p.grade]}{p.grade === "perfect" && streak > 1 && <small>x{streak}</small>}</strong>
        : mash ? <><b>Tekan terus!</b><u><i /></u></> : <><em /><i /><b>{p.kind === "serang" ? "Serang" : "Tangkis"}</b></>}
      {!p.grade && <kbd />}
    </div>
  );
}

const KE_JUDUL = PILIH_TRAINER ? "Ganti trainer" : "Ke judul";
const KOLOM = 6; // Dua baris untuk sebelas trainer, termasuk layar mendatar.
function Title({ s, game, onStart, onBaru, onDuel }: { s: UiState; game: Game | null; onStart: () => void; onBaru: () => void; onDuel: () => void }) {
  const ada = s.simpanan, [yakin, setYakin] = useState(false);
  useEffect(() => { if (!yakin) return; const t = setTimeout(() => setYakin(false), 4000); return () => clearTimeout(t); }, [yakin]);
  const ready = s.phase === "title" && !!game;
  const [mood, setMood] = useState<Mood>("biasa");
  const pick = (id: string) => { if (!game || id === s.trainer) return; game.pickTrainer(id); setMood("senang"); };
  useEffect(() => { if (mood === "biasa") return; const t = setTimeout(() => setMood("biasa"), 1300); return () => clearTimeout(t); }, [mood, s.trainer]);
  useEffect(() => {
    if (!ready) return;
    const k = (e: KeyboardEvent) => {
      const n = PICK.length, at = PICK.indexOf(s.trainer), x = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }[e.key], y = { ArrowUp: -1, ArrowDown: 1, w: -1, s: 1 }[e.key], baris = Math.ceil(n / KOLOM);
      if (e.target instanceof HTMLAnchorElement || (!PILIH_TRAINER && (e.key !== "Enter" || e.target instanceof HTMLButtonElement))) return;
      if (x) { e.preventDefault(); pick(PICK[(at + x + n) % n]); }
      else if (y) { e.preventDefault(); pick(PICK[Math.min(n - 1, ((Math.floor(at / KOLOM) + y + baris) % baris) * KOLOM + (at % KOLOM))]); }
      else if (e.key === "Enter") { e.preventDefault(); onStart(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  const who = TRAINERS[s.trainer], mon = monsterOf("player", s.trainer), face = useBlink(mood);
  return (
    <div className={css.title} data-ready={ready} data-el={mon.el} data-pilih={PILIH_TRAINER}>
      <h1>Lolimon</h1>
      {ready ? (
        <>
          {PILIH_TRAINER && <>
            <Face key={s.trainer} id={s.trainer} mood={face} className={css.hero} />
            <div className={css.who} key={"w" + s.trainer}><h2>{who.name}</h2><p>{who.role}. {who.bio}</p><p className={css.mon} data-el={mon.el}>Monster: <b>{mon.name}</b>, {mon.title.toLowerCase()}</p></div>
            <div className={css.pick} style={{ "--kolom": KOLOM } as CSSProperties} role="radiogroup" aria-label="Pilih trainer">
              {PICK.map((id) => <button key={id} role="radio" data-tokoh={id} aria-checked={id === s.trainer} aria-label={TRAINERS[id].name} onClick={() => pick(id)}><Face id={id} mood={id === s.trainer ? "serius" : "biasa"} /></button>)}
            </div>
          </>}
          {ada && <p className={css.simpanan}>{yakin ? "Progres dan monster tangkapan akan dihapus. Tekan sekali lagi untuk mulai baru." : `Terakhir di ${ada.tempat}. Batu Sapta ${ada.batu} dari 7.`}</p>}
          <div className={css.mulai} data-ada={!!ada}>
            <button className={css.go} onClick={onStart}>{ada ? "Lanjutkan" : "Mulai"}</button>
            {ada && <button className={css.alt} data-yakin={yakin} onClick={() => (yakin ? onBaru() : setYakin(true))}>{yakin ? "Yakin, hapus" : "Mulai baru"}</button>}
            <button className={css.alt} onClick={onDuel}>Langsung duel</button>
            <Link className={css.alt} href="/studio" prefetch={false}>Studio</Link>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Bars({ s, game }: { s: UiState; game: Game }) {
  return (
    <>
      {(["enemy", "player"] as Side[]).map((side) => {
        const f = s[side], i = game.monster(side), k = f.hp / f.max;
        return (
          <section key={side} className={css.plate} data-side={side} data-liar={!!s.liar} data-el={i.el} data-on={s.hud} aria-label={i.name}>
            <header><b>{i.name}</b><small>Lv{(side === "enemy" ? s.liar?.lv : s.kantong.isi[s.kantong.aktif]?.lv) ?? i.lv}</small></header>
            <div className={css.hp} data-low={k < 0.25 ? 2 : k < 0.5 ? 1 : 0}><em style={{ width: `${k * 100}%` }} /><i style={{ width: `${k * 100}%` }} /></div>
            <div className={css.en} data-full={f.energy >= 100}><i style={{ width: `${f.energy}%` }} /></div>
            <footer>
              <span>{f.hp}/{f.max}</span>
              {f.cap !== undefined && <span className={css.cap} aria-label={`Cap pos ${f.cap} dari ${MAKS_CAP}`}>
                Cap {Array.from({ length: MAKS_CAP }, (_, n) => <i key={n} data-penuh={n < f.cap!} />)}
              </span>}
              {f.atk > 0 && <mark>{f.def > 0 ? "Serang" : "Serangan"} +{Math.min(3, f.atk)}</mark>}
              {f.def > 0 && <mark data-d>{f.atk > 0 ? "Tahan" : "Pertahanan"} +{Math.min(2, f.def)}</mark>}
            </footer>
          </section>
        );
      })}
    </>
  );
}

function Menu({ s, game }: { s: UiState; game: Game }) {
  const [at, setAt] = useState(0);
  const list = monsterOf("player", s.trainer).moves;
  const ok = (i: number) => s.player.energy + list[i].energy >= 0;
  const go = (i: number) => { if (!ok(i)) return; game.sound.play("ok"); game.choose(list[i]); };
  const hover = (i: number) => { if (i !== at) { setAt(i); game.sound.play("select"); } };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2, a: -1, d: 1, w: -2, s: 2 }[e.key];
      if (d) { e.preventDefault(); hover((at + d + 4) % 4); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(at); }
      else if (/^[1-4]$/.test(e.key)) go(+e.key - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => { game.preview(list[at]); return () => game.preview(null); }, [at, game, list]);
  // papan nyawa pemain duduk tepat di atas menu, setinggi apa pun menunya di layar itu
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = el.current, akar = n?.parentElement; if (!n || !akar) return;
    const o = new ResizeObserver(() => akar.style.setProperty("--menu", `${n.offsetHeight}px`)); o.observe(n);
    return () => o.disconnect();
  }, []);
  const m = list[at];
  return (
    <nav ref={el} className={css.menu} aria-label="Pilih jurus">
      {s.liar && <AksiLiar s={s} game={game} />}
      <p><b>{ok(at) ? m.desc || (m.power ? "Tekan tepat saat cincinnya menyatu." : m.tag) : `Tenaga kurang. Butuh ${-m.energy}, baru ada ${s.player.energy}.`}</b></p>
      <div>
        {list.map((q, i) => (
          <button key={q.id} data-el={q.el} data-at={i === at} data-ult={q.tag === "Pamungkas"} aria-disabled={!ok(i)} onPointerEnter={() => hover(i)} onFocus={() => setAt(i)} onClick={() => go(i)}>
            <b>{q.name}</b>
            <span>{q.power ? `Daya ${daya(q, s.player)}` : q.tag}</span>
            <span>{q.energy > 0 ? `Tenaga +${q.energy}` : `Tenaga ${q.energy}`}</span>
          </button>
        ))}
      </div>
      {s.turn === 1 && <small>Geser arena untuk memutar kamera, klik karakter untuk menyapa.</small>}
    </nav>
  );
}
