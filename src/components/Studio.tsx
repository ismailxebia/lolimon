"use client";

import { useEffect, useRef, useState } from "react";
import { STUDIO } from "@/game/tokoh/karakter";
import { batasiZoom, gesturTokoh, ZOOM_MIN } from "./gesturTokoh";
import StudioMonster, { PERIKSA } from "./StudioMonster";
import css from "./Studio.module.css";

const KLIP = [["idle", "Diam"], ["idleKhas", "Idle"], ["walk", "Jalan"], ["jelajah", "Jelajah"], ["lari", "Lari"], ["talk", "Bicara"], ["command", "Perintah"], ["brace", "Bertahan"], ["win", "Menang"], ["lose", "Kalah"]] as const;
const ARAH = [[0, "Depan"], [26, "Serong (konsep)"], [90, "Samping"], [135, "Serong belakang"], [180, "Belakang"]] as const;

const AWAL = { tokoh: Object.keys(STUDIO)[0], yaw: 26, klip: "idle", laju: 1, putar: false, zoom: 1, rimba: false, ulang: 0 };

/** meja periksa tokoh 3D berpiksel: putar bebas, ganti gerakan, lambatkan. */
export default function Studio() {
  const [tokoh, setTokoh] = useState(""), [monster, setMonster] = useState("sarpana");
  useEffect(() => {
    const baca = () => {
      const [mode, id] = location.hash.split("/");
      setTokoh(mode === "#tokoh" ? (Object.hasOwn(STUDIO, id) ? id : AWAL.tokoh) : "");
      if (Object.hasOwn(PERIKSA, mode.slice(1))) setMonster(mode.slice(1));
    };
    baca(); window.addEventListener("hashchange", baca);
    return () => window.removeEventListener("hashchange", baca);
  }, []);
  return tokoh ? <StudioTokoh key={tokoh} awal={tokoh} /> : <StudioMonster key={monster} id={monster} />;
}

function StudioTokoh({ awal }: { awal: string }) {
  const kanvas = useRef<HTMLCanvasElement>(null), atur = useRef({ ...AWAL, tokoh: awal });
  const [ui, setUi] = useState(atur.current), [galat, setGalat] = useState("");
  const ubah = (p: Partial<typeof ui>) => { atur.current = { ...atur.current, ...p }; setUi(atur.current); };
  const pilihTokoh = (tokoh: string) => {
    const klip = ui.klip === "idleKhas" && !STUDIO[tokoh].idleKhas ? "idle" : ui.klip;
    ubah({ tokoh, klip: klip === "alih" ? "idle" : klip, rimba: false });
  };
  useEffect(() => gesturTokoh(kanvas.current!, () => atur.current, ubah), []);
  useEffect(() => {
    let raf = 0, mati = false, beres = () => {};
    void (async () => {
      const THREE = await import("three"), { Tokoh, W, H } = await import("@/game/tokoh/piksel");
      const { buatTokoh, Wana } = await import("@/game/tokoh/alihWana");
      if (mati || !kanvas.current) return;
      const c = kanvas.current, r = new THREE.WebGLRenderer({ canvas: c, antialias: false }), semua: Record<string, ReturnType<typeof buatTokoh>> = {};
      let t = (semua[atur.current.tokoh] = buatTokoh(r, STUDIO[atur.current.tokoh]));
      const m = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, depthTest: false, uniforms: { a: { value: t.color }, uk: { value: new THREE.Vector2() }, zoom: { value: 1 }, alih: { value: 0 } },
        vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `precision highp float; uniform sampler2D a; uniform vec2 uk; uniform float zoom, alih; out vec4 o;
          void main(){
            // Semua tokoh memakai skala dan titik pijak yang sama. Ruang ekstra
            // di sisi tekstur untuk ayunan sampur hanya menggeser koordinat baca.
            const vec2 acuan = vec2(${W}.0, ${H}.0);
            vec2 ukuran = vec2(textureSize(a, 0));
            float k = max(1.0, floor(min(uk.x / acuan.x, uk.y / acuan.y))) * zoom;
            float hentak = max(0.,1.-abs(alih-.336)*28.);
            float tarik = smoothstep(0.,.27,alih)*(1.-smoothstep(.285,.395,alih));
            k *= 1.+.115*tarik;
            vec2 awal = floor((uk - acuan * k) * .5 + k*vec2(0.,round(1.6*hentak*sin(alih*240.)-4.*tarik)));
            vec2 p = floor((gl_FragCoord.xy - awal) / k) + (ukuran - acuan) * 0.5;
            vec4 c = p.x < 0.0 || p.y < 0.0 || p.x >= ukuran.x || p.y >= ukuran.y ? vec4(0.0) : texelFetch(a, ivec2(p), 0);
            vec3 bg = vec3(118.0, 130.0, 140.0) / 255.0; float by = length((p - vec2(floor(ukuran.x * 0.5), 7.0)) / vec2(17.0, 3.2)) < 1.0 ? 0.82 : 1.0;
            float redup = smoothstep(.04,.3,alih)*(1.-smoothstep(.8,1.,alih));
            float sinar = 1.-smoothstep(.04,.7,length((p-ukuran*.5)/acuan));
            bg = mix(bg,vec3(.11,.14,.18)+vec3(.09,.17,.15)*sinar,redup);
            bg += vec3(.25,.31,.22)*sinar*(hentak+max(0.,1.-abs(alih-.798)*17.));
            o = vec4(c.a > 0.5 ? mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)) : bg * by, 1.0); }`,
      });
      const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), kam = new THREE.Camera();
      q.frustumCulled = false; s.add(q);
      const ukur = () => { const d = Math.min(2, window.devicePixelRatio || 1); r.setPixelRatio(d); r.setSize(c.clientWidth, c.clientHeight, false); m.uniforms.uk.value.set(c.width, c.height); };
      ukur(); window.addEventListener("resize", ukur);
      let last = performance.now(), jam = 0, klip = "", kedip = 2, ulang = -1;
      const gambar = (now: number) => {
        raf = requestAnimationFrame(gambar);
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000), A = atur.current; last = now;
        const mulaiIdle = A.klip === "idleKhas" && t !== semua[A.tokoh];
        t = semua[A.tokoh] ??= buatTokoh(r, STUDIO[A.tokoh]); m.uniforms.a.value = t.color;
        m.uniforms.zoom.value = A.zoom;
        if (A.klip !== klip || mulaiIdle || ulang !== A.ulang) { klip = A.klip; jam = 0; ulang = A.ulang; }
        if (t instanceof Wana && klip !== "alih") t.wujud(A.rimba);
        const k = t.meta.anims[klip], lama = k.count / k.fps;
        jam += (dt * A.laju) / lama; if (!k.loop && jam > 1.9) jam = 0;
        kedip -= dt; if (kedip < -0.13) kedip = 1.8 + Math.random() * 3;
        const yaw = A.putar ? ((A.yaw + dt * 40 + 180) % 360) - 180 : A.yaw; if (A.putar) ubah({ yaw });
        const alih = klip === "alih";
        m.uniforms.alih.value = alih ? Math.min(1,jam) : 0;
        t.pose(klip, k.loop ? jam % 1 : Math.min(1, jam), mulaiIdle ? 1 : dt * A.laju, !alih && kedip < 0);
        if (alih && jam >= 1) ubah({ klip: "idle", rimba: true });
        t.render((yaw * Math.PI) / 180, 0.07);
        r.setRenderTarget(null); r.render(s, kam);
      };
      raf = requestAnimationFrame(gambar);
      if (process.env.NODE_ENV !== "production") Object.assign(window, { __tokoh: t, __henti: () => cancelAnimationFrame(raf), __karakter: STUDIO, __coba: (k: (typeof STUDIO)[string]) => new Tokoh(r, k) });
      beres = () => { window.removeEventListener("resize", ukur); for (const x of Object.values(semua)) x.buang(); r.dispose(); };
    })().catch((e: unknown) => { console.error(e); setGalat(e instanceof Error ? e.message : String(e)); });
    return () => { mati = true; cancelAnimationFrame(raf); beres(); };
  }, []);
  return (
    <main className={css.akar}>
      <div className={css.panggung}>
        <canvas ref={kanvas} className={css.kanvas} aria-label="Pratinjau tokoh, seret untuk memutar, cubit atau gulir untuk zoom"
          onDoubleClick={() => ubah({ zoom: 1 })} />
        <div className={css.zoom} role="group" aria-label="Zoom pratinjau">
          <button aria-label="Perkecil" disabled={ui.zoom <= ZOOM_MIN} onClick={() => ubah({ zoom: batasiZoom(ui.zoom - 0.1) })}>−</button>
          <button title="Kembali ke ukuran awal" aria-label={`Zoom ${Math.round(ui.zoom * 100)}%, kembali ke ukuran awal`}
            onClick={() => ubah({ zoom: 1 })}>{Math.round(ui.zoom * 100)}%</button>
          <button aria-label="Perbesar" disabled={ui.zoom >= 1} onClick={() => ubah({ zoom: batasiZoom(ui.zoom + 0.1) })}>+</button>
        </div>
      </div>
      {galat && <p className={css.galat}>Studio butuh WebGL 2. {galat}</p>}
      <section className={css.panel}>
        <a className={css.monster} href="#sarpana">‹ Studio Monster</a>
        <h1 className={css.judul}>Studio tokoh: {STUDIO[ui.tokoh].nama}</h1>
        <div className={css.tab} role="tablist" aria-label="Tokoh">
          {Object.entries(STUDIO).map(([id, k], i, semua) => (
            <button
              key={id} role="tab" aria-selected={ui.tokoh === id} tabIndex={ui.tokoh === id ? 0 : -1} onClick={() => pilihTokoh(id)}
              onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = (i + d + semua.length) % semua.length; pilihTokoh(semua[n][0]); (e.currentTarget.parentElement?.children[n] as HTMLElement).focus(); }}
            >{k.nama}</button>
          ))}
        </div>
        {ui.tokoh === "wana" && <div className={css.grup}><h2>Wujud</h2><div>
          <button aria-pressed={!ui.rimba && ui.klip !== "alih"} onClick={() => ubah({ rimba:false, klip: ui.klip === "alih" ? "idle" : ui.klip })}>Resi</button>
          <button aria-pressed={ui.klip === "alih"} onClick={() => ubah({ klip:"alih", ulang:ui.ulang+1, rimba:false })}>Berubah</button>
          <button aria-pressed={ui.rimba} onClick={() => ubah({ rimba:true, klip: ui.klip === "alih" ? "idle" : ui.klip })}>Penjaga Rimba</button>
        </div></div>}
        <div className={css.grup}><h2>Gerakan</h2><div>{KLIP.map(([k, n]) => {
          const khas = k === "idleKhas";
          if (khas && !STUDIO[ui.tokoh].idleKhas) return null;
          return <button key={k} aria-pressed={ui.klip === k} title={khas ? "Gerakan khas setelah beberapa saat diam" : undefined}
            onClick={() => ubah({ klip: k })}>{n}</button>;
        })}</div></div>
        <div className={css.grup}><h2>Arah</h2><div>{ARAH.map(([a, n]) => <button key={a} aria-pressed={!ui.putar && Math.abs(ui.yaw - a) < 1} onClick={() => ubah({ yaw: a, putar: false })}>{n}</button>)}<button aria-pressed={ui.putar} onClick={() => ubah({ putar: !ui.putar })}>Putar terus</button></div>
          <input type="range" min={-180} max={180} step={1} value={Math.round(ui.yaw)} aria-label="Sudut" onChange={(e) => ubah({ yaw: +e.target.value, putar: false })} /></div>
        <div className={css.grup}><h2>Kecepatan</h2><div>{[1, 0.5, 0.2].map((k) => <button key={k} aria-pressed={ui.laju === k} onClick={() => ubah({ laju: k })}>{k}x</button>)}</div></div>
      </section>
    </main>
  );
}
