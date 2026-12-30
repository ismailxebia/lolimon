/** Tiga air: urutan tugas, sawah yang mengering, dan letak pintu airnya. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as L from "../../src/game/peta/denahLembah";
import { LETAK_PINTU } from "../../src/game/peta/pintuAir";
import { bawaKendi, isiKendi, kendiPenuh, keringPetak, tugasCerita, type Cerita, type Langkah } from "../../src/game/peta/tahapAir";

const buat = (langkah: Langkah[] = [], batu: string[] = []): Cerita => ({ kosong: false, awal: "singabara", batu, langkah });
const MAP = ["kampung", "hutan", "candi", "lembah", "bambu", "watu", "telaga"];

test("selama cerita berjalan selalu ada tugas di setiap map, dan berhenti sesudah dibekali ikan asap", () => {
  const jalan: Langkah[] = ["kendi", "hadang", "hulu", "wiji", "pintu0", "pintu1", "pintu2", "sawah", "saka", "ranti", "desa"], l: Langkah[] = [];
  for (const q of jalan) { for (const m of MAP) assert.ok(tugasCerita(buat([...l]), m), `${l.join()} di ${m}`); l.push(q); }
  assert.ok(kendiPenuh(buat(l))); assert.match(tugasCerita(buat(l), "bambu")!, /Kenanga/);
  assert.ok(!bawaKendi(buat(l, ["tirta"]))); assert.match(tugasCerita(buat(l, ["tirta"]), "candi")!, /Kang Wiji/);
  assert.match(tugasCerita(buat([...l, "surut"], ["tirta"]), "lembah")!, /Desa Bambu/); assert.match(tugasCerita(buat([...l, "surut", "goa"], ["tirta"]), "bambu")!, /Kang Wiji/);
  // jembatan timur: bambu dan rotan boleh dicari dalam urutan apa pun
  for (const u of [["jembatan", "bilah", "bambu", "rotan", "titian", "watu", "pedati", "pasar", "jejak1", "jejak0", "jejak2", "umpan"], ["jembatan", "rotan", "bilah", "bambu", "titian", "watu", "pedati", "pasar", "jejak1", "jejak0", "jejak2", "umpan"]] as Langkah[][]) { const k: Langkah[] = [...l, "surut", "goa"]; for (const q of u) { for (const m of MAP) assert.ok(tugasCerita(buat([...k], ["tirta"]), m), `${q} di ${m}`); k.push(q); } for (const m of MAP) assert.equal(tugasCerita(buat(k, ["tirta"]), m), null); }
  assert.equal(tugasCerita({ kosong: true, awal: null, batu: [], langkah: [] }, "hutan"), null);
});
test("ketiga air boleh diambil dalam urutan apa pun", () => {
  for (const u of [["desa", "sawah", "hulu"], ["sawah", "hulu", "desa"]] as Langkah[][]) { const c = buat(["kendi", ...u]); assert.ok(kendiPenuh(c)); assert.equal(isiKendi(c).length, 3); }
  assert.match(tugasCerita(buat(["kendi", "desa"]), "bambu")!, /hulu/);
});
test("sawah kering hanya di petak yang pintunya tersumbat, dan semuanya sesudah air pergi", () => {
  assert.ok(keringPetak(buat()).every((q) => q === 0)); const a = keringPetak(buat(["kendi", "wiji"])); assert.ok(a.slice(1).every((q) => q > 0.5));
  const b = keringPetak(buat(["kendi", "wiji", "pintu0"])); assert.ok(b[6] === 0 && b[4] > 0 && b[1] > 0); assert.ok(keringPetak(buat(["kendi", "wiji", "pintu0", "pintu1", "pintu2"])).every((q) => q === 0));
  assert.ok(keringPetak(buat(["kendi", "surut"], ["tirta"])).every((q) => q === 1));
});
test("pintu air berdiri di tepi jalan yang bisa dijangkau dan mengairi petak berair", () => {
  assert.equal(LETAK_PINTU.length, 3);
  for (const q of LETAK_PINTU) { const d = L.diTurunan(q.x, q.z); assert.ok(d.d > L.LEBAR && d.d < 1.7, `jarak ${d.d}`); assert.ok(Math.abs(q.y - d.y) < 0.6, `tinggi ${q.y} ${d.y}`); const s = L.sawah(...q.petak); assert.ok(s && s.jenis !== "kuning"); }
});
