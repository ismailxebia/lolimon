"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MONSTERS } from "@/game/data";
import type { SheetMeta } from "@/game/sprite";
import { mesinBeluhima } from "./mesinBeluhima";
import { panggung } from "./PanggungSarpana";
import css from "./StudioMonster.module.css";

/** monster yang bisa diperiksa di studio, menurut urutan tab. */
export const PERIKSA: Record<string, { cerita: string; pose: [string, string][] }> = {
  kumbara: {
    cerita: "Kumbara menjaga bara terakhir di dalam gucinya. Saat ia tertidur, api ungu itu masih menari mengikuti napasnya.",
    pose: [["idle","Diam"],["run","Jalan"],["windup","Siaga"],["strike","Jepit"],["roar","Gertak"],["leap","Lompat"],["hurt","Terhantam"],["faint","Rebah"]],
  },
  sarpana: {
    cerita: "Sekali ekornya berderik, ia siap mematuk. Saat deriknya berhenti, lava menyala di sela sisiknya.",
    pose: [["idle","Diam"],["windup","Siaga"],["strike","Patuk"],["roar","Desis"],["run","Melata"]],
  },
  beluhima: {
    cerita: "Ia terbang tanpa suara dan hanya datang saat embun turun. Yang membalas tatapannya kehilangan tenaga lebih dulu.",
    pose: [["idle","Melayang"],["windup","Siaga"],["strike","Sambar"],["senandung","Senandung"],["roar","Mekar"],["run","Terbang"]],
  },
  walangkaca: {
    cerita: "Badannya dari kaca patri candi yang pecah. Ia berdiri diam seperti jendela, sampai mangsanya bercermin.",
    pose: [["idle","Diam"],["windup","Siaga"],["strike","Tebas"],["sabet","Sabet"],["roar","Gertak"],["sembah","Sembah"],["leap","Terbang"],["run","Lari"]],
  },
};
const awal = { arah: -2, gerak: "idle", putar: false, empat: false, lambat: false };
const mod = (x: number, n: number) => ((x%n)+n)%n;

const StudioDuel = dynamic(() => import("./StudioDuel"), { ssr: false, loading: () => <p className={css.muat} role="status">Memuat arena…</p> });
const kumbara = { name: "Kumbara", el: "Bara", title: "Kelomang Tungku Ungu" };

function Model({ id: jenis, gerak }: { id: string; gerak?: string }) {
  const mulai = jenis === "kumbara" ? { ...awal, arah: 1.4 } : awal;
  const kanvas = useRef<HTMLCanvasElement>(null), atur = useRef({...mulai}), seret = useRef<number | null>(null);
  const [ui,setUi] = useState(mulai), [galat,setGalat] = useState(false);
  useEffect(() => { if (gerak) atur.current.gerak = gerak; }, [gerak]);
  const ubah = (p: Partial<typeof awal>) => { atur.current = { ...atur.current,...p }; setUi({...atur.current}); };
  useEffect(() => {
    if (jenis === "kumbara" || jenis === "beluhima" || jenis === "walangkaca") return mesinBeluhima(jenis, kanvas.current!, atur, () => setGalat(true));
    const c = kanvas.current!, ctx = c.getContext("2d")!;
    const img = new Image();
    let mati = false, raf = 0;
    img.src = "/sprites/sarpana.png";
    void Promise.all([fetch("/sprites/meta.json").then(r => r.json()), img.decode()]).then(([meta]) => {
      if (mati) return;
      const m: SheetMeta = meta.sarpana;
      let bg: HTMLCanvasElement, dasar=0, dulu=0, lama="", waktu=0, akhir="";
      function gambar(now: number) {
        raf=requestAnimationFrame(gambar);
        const a=atur.current;
        const panel = a.empat ? 2 : 1;
        const rasio = c.clientHeight / Math.max(1,c.clientWidth);
        const patuk = a.gerak==="strike";
        const biasa = a.empat ? Math.max(196,Math.ceil(180*rasio)) : Math.max(252,Math.min(340,Math.round(rasio*294)));
        const tinggi = patuk ? Math.max(biasa,a.empat ? 234 : 272,Math.ceil((a.empat ? 268 : 312)*rasio)) : biasa;
        const h = tinggi * panel;
        const w = Math.max(1,Math.round(c.clientWidth / Math.max(c.clientHeight,1) * tinggi))*panel;
        const lebar = w/panel;
        const ruang = patuk ? Math.min(72,Math.max(0,(a.empat ? 196 : 230)-Math.floor(lebar/2))) : 0;
        if (!bg || c.width!==w || c.height!==h || bg.width!==lebar+ruang*2) {
          c.width=w; c.height=h; dasar=Math.round(tinggi*(a.empat ? 0.5 : 0.48))+(patuk && !a.empat ? 57 : 51);
          bg=panggung(lebar+ruang*2,tinggi,dasar); akhir="";
        }
        const dt=Math.min(0.05,(now-dulu)/1000);
        dulu=now;
        if (a.gerak!==lama) { lama=a.gerak; waktu=0; }
        waktu+=dt*(patuk && a.lambat ? 0.5 : 1);
        if (a.putar) a.arah=mod(a.arah+dt*2.75,m.dirs);
        let klip=m.anims[a.gerak], t=waktu;
        // Satu putaran utuh, dengan jeda di pose istirahat sesudah lilitan kembali.
        if (patuk) {
          const siap=m.anims.windup, pendek=m.anims.sabet, ancang=siap.count/siap.fps;
          const pertama=ancang+pendek.count/pendek.fps+0.28;
          t%=pertama+ancang+klip.count/klip.fps+0.58;
          if (t<pertama) klip=pendek;
          else t-=pertama;
          if (t<ancang) klip=siap;
          else t-=ancang;
        }
        const dir=mod(Math.round(a.arah),m.dirs);
        const frame=Math.floor(t*klip.fps);
        const i=patuk ? frame : frame%(klip.count+(klip.loop ? 0 : 7));
        const col=klip.start+Math.min(klip.count-1,i);
        const id=a.gerak+"/"+col+"/"+dir+"/"+(klip.lebar?.x ?? -1);
        if (id===akhir) return;
        akhir=id;
        const arah = a.empat ? [14,2,10,6] : [dir];
        arah.forEach((d,j) => {
          const x=j%2 * lebar, y=Math.floor(j/2)*tinggi;
          // Ruang di depan kepala tetap sama selama ancang-ancang, gigitan dan pemulihan.
          const geser=Math.round(ruang*Math.sin(d*2*Math.PI/m.dirs));
          ctx.drawImage(bg,ruang-geser,0,lebar,tinggi,x,y,lebar,tinggi);
          const luas=klip.lebar, sel=luas?.w ?? m.w;
          const [ox,oy]=luas?.asal[d] ?? [m.ox,m.oy];
          ctx.drawImage(img,(luas?.x ?? 0)+col*sel,(d+(luas ? m.dirs : 0))*m.h,sel,m.h,x+Math.floor(lebar/2)+geser-ox,y+dasar-oy,sel,m.h);
        });
      }
      raf=requestAnimationFrame(gambar);
    }).catch(() => { if (!mati) setGalat(true); });
    return () => { mati=true; cancelAnimationFrame(raf); };
  },[jenis]);
  const langkah = (i:number) => ubah({ arah: atur.current.arah+i, putar:false, empat:false });
  const pose = PERIKSA[jenis].pose.map(([id,teks]) => <button key={id} aria-pressed={ui.gerak===id} onClick={() => ubah({gerak:id})}>{teks}</button>);
  return (
    <section className={css.panggung} data-empat={ui.empat}>
      <canvas ref={kanvas} aria-label={`${(jenis === "kumbara" ? kumbara : MONSTERS[jenis]).name}, seret untuk memutar`}
        onDoubleClick={() => ubah({arah:mulai.arah,putar:false,empat:false})}
        onPointerDown={e => { ubah({putar:false,empat:false}); seret.current=e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => {
          if(seret.current===null) return;
          const dx=e.clientX-seret.current;
          atur.current.arah-=dx/28; seret.current=e.clientX;
        }}
        onPointerUp={() => { seret.current=null; }} onPointerCancel={() => { seret.current=null; }} />
      <nav className={css.tab} aria-label="Studio"><b>Studio</b><a href={`#${jenis}`} aria-current="page">Monster</a><a href="#tokoh">Tokoh</a><a href="#sapta">Batu Sapta</a></nav>
      {galat && <p role="alert">Gagal memuat {(jenis === "kumbara" ? kumbara : MONSTERS[jenis]).name}.</p>}
      <div className={css.kontrol}>
        <div className={css.putar}>
          <button aria-label="Putar ke kiri" onClick={() => langkah(-1)}>‹</button>
          <button aria-pressed={ui.putar} onClick={() => ubah({ putar:!ui.putar, empat:false })}>{ui.putar ? "Berhenti" : "Putar 360°"}</button>
          <button aria-pressed={ui.empat} onClick={() => ubah({empat:!ui.empat, putar:false})}>4 sudut</button>
          {(jenis==="kumbara" || ui.gerak==="strike") && <button aria-pressed={ui.lambat} title="Gerak lambat" onClick={() => ubah({lambat:!ui.lambat})}>½×</button>}
          <button aria-label="Putar ke kanan" onClick={() => langkah(1)}>›</button>
        </div>
        {jenis!=="kumbara" && <div className={css.pose}>{pose}</div>}
      </div>
    </section>
  );
}

/** Ikon jurus mengikuti motif yang dipakai di panggung. */
function Ikon({ id }: { id:string }) {
  return <svg width="46" height="46" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
    {id==="sambar" && <><path fill="#5fd2f2" d="M2 9l12 4 6-8 2 9 8 4-10 2-4 9-3-9-11-4z"/><path d="M6 11l9 4 4-6 1 7 6 2-8 1-3 5-2-6z"/></>}
    {id==="senandung" && <><path d="M4 12h5l6-6v20l-6-6H4z"/><path fill="#5fd2f2" d="M18 11h3v10h-3zM23 8h3v16h-3zM28 5h3v22h-3z"/></>}
    {id==="tatap" && <><path d="M1 16l7-8h16l7 8-7 8H8z"/><path fill="#2b8fc4" d="M11 10h10v12H11z"/><path fill="#14283f" d="M14 13h4v6h-4z"/></>}
    {id==="badai" && <><path fill="#5fd2f2" d="M14 0h4v7h-4zM14 25h4v7h-4zM0 14h7v4H0zM25 14h7v4h-7zM4 4h5v5H4zM23 4h5v5h-5zM4 23h5v5H4zM23 23h5v5h-5z"/><circle cx="16" cy="16" r="8"/><path fill="#a9cfe6" d="M12 12h4v4h-4zM18 17h3v3h-3z"/></>}
    {id==="beling" && <><path d="M27 2A17 17 0 0 0 6 26l3 3A19 19 0 0 1 27 2z"/><path fill="#fbacb6" d="M30 9A15 15 0 0 0 14 28l3 2A17 17 0 0 1 30 9z"/></>}
    {id==="teratai" && <><path fill="#4cc2a8" d="M16 29C6 28 1 20 1 13c5 1 9 4 11 8M16 29c10-1 15-9 15-16-5 1-9 4-11 8"/><path fill="#9882d9" d="M16 29C9 25 6 16 8 7c4 3 6 8 7 13M16 29c7-4 10-13 8-22-4 3-6 8-7 13"/><path fill="#f27f98" d="M16 29c-5-7-5-18 0-27 5 9 5 20 0 27z"/><path fill="#fddc8b" d="M16 26c-2-4-2-9 0-13 2 4 2 9 0 13z"/></>}
    {id==="cermin" && <><path d="M16 1l9 7v14l-9 9-9-9V8z"/><path fill="#1f6f78" d="M16 6l5 4v11l-5 5-5-5V10z"/><path fill="#c6f7e2" d="M13 10h3v9h-3zM2 6l3 2v6l-3-2zM30 18l-3 2v6l3-3z"/></>}
    {id==="jendela" && <><circle cx="16" cy="16" r="15"/><circle cx="16" cy="16" r="12" fill="#56489c"/><path fill="#fbacb6" d="M14 5h4v22h-4zM5 14h22v4H5z"/><path fill="#4cc2a8" d="M8 8h4v4H8zM20 8h4v4h-4zM8 20h4v4H8zM20 20h4v4h-4z"/><circle cx="16" cy="16" r="4" fill="#fddc8b"/></>}
    {id==="patuk" && <><path fill="#fc601e" d="M3 5h26v6H3z"/><path d="M4 8h9l-2 7v5l3 7-6-5-3-7zM28 8h-9l2 7v5l-3 7 6-5 3-7z"/></>}
    {id==="sabit" && <><path d="M25 3A14 14 0 1 0 30 21A12 12 0 1 1 25 3"/><path fill="#ff792a" d="M20 7l4 7-4 7-4-7z"/></>}
    {id==="sisik" && <><path fill="#b09884" d="M6 8l6 10-4 7-5-10zM26 8l-6 10 4 7 5-10z"/><path d="M16 2l7 12-7 16-7-16z"/><path fill="#f6481b" d="M16 8l3 6-3 8-3-8z"/></>}
    {id==="kaldera" && <><path fill="#ff5720" d="M16 0l4 7 7-2-2 7 7 4-7 4 2 7-7-2-4 7-4-7-7 2 2-7-7-4 7-4-2-7 7 2z"/><circle cx="16" cy="16" r="10"/><circle cx="16" cy="15" r="8" fill="#261332"/><path d="M16 9l3 6-3 6-3-6z"/></>}
  </svg>;
}


export default function StudioMonster({ id }: { id: string }) {
  const mon = MONSTERS[id], khusus = id === "kumbara", tampilan = khusus ? kumbara : mon;
  const [gerak,setGerak] = useState("idle");
  const [aktif,setAktif] = useState<number|null>(null), [manual,setManual] = useState(false);
  const [sorot,setSorot] = useState<number|null>(null);
  if (aktif !== null) return <StudioDuel id={id} aktif={aktif} manual={manual} kembali={() => setAktif(null)} />;
  return <main className={css.akar} data-el={tampilan.el} data-model={khusus}>
    <Model id={id} gerak={khusus ? gerak : undefined} />
    <section className={css.panel}>
      <nav className={css.monster} aria-label="Pilih monster">
        {Object.keys(PERIKSA).map(k => <a key={k} href={`#${k}`} aria-current={k===id ? "page" : undefined}>{k==="kumbara" ? kumbara.name : MONSTERS[k].name}</a>)}
      </nav>
      <header>
        <div><h1>{tampilan.name}</h1>{!khusus && <span>Lv. {mon.lv}</span>}</div>
        <h2>{tampilan.title}</h2>
        <p>{PERIKSA[id].cerita}</p>
      </header>
      {khusus ? <>
        <div className={css.pilih}><h3>Gerakan</h3></div>
        <div className={css.gerak}>
          {PERIKSA[id].pose.map(([k,teks]) => <button key={k} aria-pressed={gerak===k} onClick={() => setGerak(k)}>{teks}</button>)}
        </div>
        <footer>Seret untuk memutar. Ketuk dua kali untuk kembali ke sudut awal.</footer>
      </> : <>
        <div className={css.pilih}>
          <h3>Jurus duel</h3>
          <div>{["Tonton","Mainkan"].map((label,i) => <button key={label} aria-pressed={manual===!!i} onClick={() => setManual(!!i)}>{label}</button>)}</div>
        </div>
        <div className={css.jurus}>
          {mon.moves.map((m,i) => <button key={m.id} onPointerEnter={() => setSorot(i)} onPointerLeave={() => setSorot(null)} onFocus={() => setSorot(i)} onBlur={() => setSorot(null)} data-ult={m.tag==="Pamungkas"} onClick={() => { setSorot(null); setAktif(i); }}>
            <Ikon id={m.id} />
            <span><b>{m.name}</b><small>{m.tag ?? "Daya "+m.power} <em>{m.energy>0 ? "+" : ""}{m.energy} tenaga</em></small></span>
            <i />
          </button>)}
        </div>
        <footer>{sorot!==null ? mon.moves[sorot].desc : manual ? "Ikuti aba-aba di arena. Ketuk layar atau tekan Spasi." : `Pilih jurus untuk menonton ${mon.name} melawan Badawatu.`}</footer>
      </>}
    </section>
  </main>;
}
