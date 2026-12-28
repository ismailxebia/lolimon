/** npm run sprites            -> bake semua sheet ke public/sprites
 *  npm run sprites -- --only raka,kala  -> hanya karakter tertentu
 *  npm run sprites -- --preview raka    -> contoh cepat ke folder .preview
 *  potret dari gambar hasil generate: taruh di tools/potret/ (lihat impor.ts) */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { MODELS, PPU, PITCH, DIRS } from "./models";
import { render, type Frame } from "./sdf";
import { BUSTS, FACES, SIZE, drawBust } from "./portraits";
import { impor, sumber } from "./impor";
import { TRAINERS } from "../../src/game/data";

type Job = { m: string; a: number; f: number; dir: number };
// Proyeksi titik pijak di dalam bingkai. Geser jendela, pertahankan skala dan asal di arena.
function bingkai(M: typeof MODELS[string], klip: string, dir: number) {
  const ppu = (M.ppu ?? PPU) * (M.besar ?? 1), pitch = M.pitch ?? PITCH, yaw = dir * 360 / (M.dirs ?? DIRS);
  const umum = { h: M.h, ppu, pitch, yaw, edge: M.edge };
  const luas = M.lebar?.[klip];
  if (!luas) return { ...umum, w: M.w, ox: M.ox, oy: M.oy };
  const { w, z } = luas, rad = Math.PI / 180;
  const ox = Math.round(w / 2 + Math.sin(yaw * rad) * z * ppu);
  const oy = M.oy - Math.round(Math.min(0, Math.cos(yaw * rad)) * Math.sin(pitch * rad) * z * ppu);
  return { ...umum, w, ox, oy };
}
const one = (j: Job): Frame => {
  const M = MODELS[j.m], a = M.anims[j.a];
  return render(M.build(a.frames[j.f]), M.mats, bingkai(M, a.name, j.dir));
};

if (!isMainThread) {
  parentPort!.on("message", (j: Job & { id: number }) => {
    const r = one(j);
    parentPort!.postMessage({ id: j.id, color: r.color, aux: r.aux });
  });
} else {
  const args = process.argv.slice(2);
  const pv = args.indexOf("--preview");
  const oi = args.indexOf("--only");
  const only = (pv >= 0 ? args[pv + 1] : oi >= 0 ? args[oi + 1] : undefined)?.split(",");
  // tokoh 3D (misalnya damar) tidak punya lembar sprite, hanya potret
  const names = (only ?? Object.keys(MODELS)).filter((n) => MODELS[n]);
  // Potret tokoh baru seperti Wira hanya punya gambar sumber, tanpa gambar kode di BUSTS.
  const portraits = only ?? [...new Set([...Object.keys(BUSTS), ...Object.keys(TRAINERS)])];
  const faceOnly = portraits.filter((n) => (BUSTS[n] || sumber(n)) && !MODELS[n]);
  const out = fileURLToPath(new URL(pv >= 0 ? "../../.preview/" : "../../public/sprites/", import.meta.url));
  mkdirSync(out, { recursive: true });

  const file = fileURLToPath(import.meta.url);
  const pool = Array.from({ length: Math.max(2, cpus().length - 2) }, () => new Worker(file, { execArgv: process.execArgv, workerData }));
  let next = 0;
  const waiting = new Map<number, (r: Frame) => void>();
  const free = [...pool];
  const queue: (Job & { id: number })[] = [];
  const pump = () => {
    while (free.length && queue.length) free.pop()!.postMessage(queue.shift());
  };
  for (const w of pool)
    w.on("message", (r) => {
      free.push(w);
      waiting.get(r.id)!(r);
      waiting.delete(r.id);
      pump();
    }).on("error", (e) => { console.error(e); process.exit(1); });
  const run = (j: Job) => new Promise<Frame>((ok) => {
    const id = next++;
    waiting.set(id, ok);
    queue.push({ ...j, id });
    pump();
  });
  const blit = (png: PNG, src: Uint8Array, w: number, h: number, X: number, Y: number) => {
    for (let y = 0; y < h; y++) png.data.set(src.subarray(y * w * 4, (y + 1) * w * 4), ((Y + y) * png.width + X) * 4);
  };

  /** gambar di tools/potret/ menang atas gambar kode. */
  const potret = async (n: string) => {
    const dari = sumber(n) ? await impor(n) : FACES.map((f) => drawBust(n, f));
    const face = new PNG({ width: SIZE.w * FACES.length, height: SIZE.h });
    dari.forEach((s, i) => blit(face, s, SIZE.w, SIZE.h, i * SIZE.w, 0));
    writeFileSync(out + n + ".potret.png", PNG.sync.write(face));
  };

  const t0 = Date.now();
  if (pv < 0) for (const n of faceOnly) { await potret(n); console.log(`${n}: potret`); }
  const meta: Record<string, unknown> = oi >= 0 && existsSync(out + "meta.json") ? JSON.parse(readFileSync(out + "meta.json", "utf8")) : {};
  await Promise.all(
    names.map(async (n) => {
      const M = MODELS[n];
      const list = M.anims.flatMap((a, ai) => a.frames.map((_, f) => ({ a: ai, f })));
      const cols = pv >= 0 ? list.filter((l) => l.f === 0 || l.f === M.anims[l.a].frames.length - 1 && M.anims[l.a].name !== "idle") : list;
      const nd = M.dirs ?? DIRS;
      const dirs = pv >= 0 && nd > 1 ? [0, 1, 2, 3, 4, 7].map(i => i * nd / 8) : Array.from({ length: nd }, (_, i) => i);
      // Pisahkan sel lebar di bawah lembar biasa agar dimensinya tetap muat di GPU.
      let biasa = 0, lebar = 0;
      const slots = cols.map(c => {
        const luas = M.lebar?.[M.anims[c.a].name];
        if (!luas) return { ...c, w: M.w, x: biasa++ * M.w, row: 0 };
        const x = lebar;
        lebar += luas.w;
        return { ...c, w: luas.w, x, row: dirs.length };
      });
      const width = Math.max(biasa, Math.ceil(lebar / M.w)) * M.w;
      const color = new PNG({ width, height: dirs.length * (lebar ? 2 : 1) * M.h });
      const aux = new PNG({ width: color.width, height: color.height });
      await Promise.all(dirs.flatMap((d, y) => slots.map(async (c) => {
        const { w, x, row } = c;
        const fr = await run({ m: n, a: c.a, f: c.f, dir: d });
        let edge = 0;
        for (let i = 0; i < w; i++) edge += +(fr.color[i * 4 + 3] > 0) + +(fr.color[((M.h - 1) * w + i) * 4 + 3] > 0);
        for (let i = 0; i < M.h; i++) edge += +(fr.color[i * w * 4 + 3] > 0) + +(fr.color[(i * w + w - 1) * 4 + 3] > 0);
        if (edge) console.warn(`terpotong: ${n} ${M.anims[c.a].name}#${c.f} dir${d} (${edge}px)`);
        blit(color, fr.color, w, M.h, x, (row + y) * M.h);
        blit(aux, fr.aux, w, M.h, x, (row + y) * M.h);
      })));
      writeFileSync(out + n + ".png", PNG.sync.write(color));
      // alpha penuh supaya normal tidak rusak oleh premultiply browser
      // normal dibulatkan ke 16 tahap: tetap cukup halus untuk piksel, berkas jauh lebih kecil
      for (let i = 0; i < aux.data.length; i += 4) {
        aux.data[i] = Math.min(255, Math.round(aux.data[i] / 16) * 16);
        aux.data[i + 1] = Math.min(255, Math.round(aux.data[i + 1] / 16) * 16);
        aux.data[i + 3] = 255;
      }
      writeFileSync(out + n + ".aux.png", PNG.sync.write(aux));
      if (pv < 0 && (BUSTS[n] || sumber(n))) await potret(n);
      let start = 0, x = 0;
      const anims: Record<string, unknown> = {};
      for (const a of M.anims) {
        const klip = { start, count: a.frames.length, fps: a.fps, loop: a.loop };
        const luas = M.lebar?.[a.name];
        if (luas) {
          const asal = dirs.map(d => {
            const { ox, oy } = bingkai(M, a.name, d);
            return [ox, oy];
          });
          anims[a.name] = { ...klip, start: 0, lebar: { x, w: luas.w, asal } };
          x += luas.w * a.frames.length;
        } else {
          anims[a.name] = klip;
          start += a.frames.length;
        }
      }
      meta[n] = { w: M.w, h: M.h, ox: M.ox, oy: M.oy, cols: width / M.w, dirs: nd, ...(lebar && { rows: nd * 2 }), ppu: M.ppu ?? PPU, anims };
      console.log(`${n}: ${cols.length}x${dirs.length} frame, ${color.width}x${color.height}`);
    }),
  );
  if (pv < 0) writeFileSync(out + "meta.json", JSON.stringify(meta, null, 1));
  console.log(((Date.now() - t0) / 1000).toFixed(1) + "s");
  // tutup worker satu per satu; process.exit saat worker hidup bisa macet
  await Promise.all(pool.map((w) => w.terminate()));
}
