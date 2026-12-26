/** Tokoh 3D yang terdaftar. Kunci = kunci di TRAINERS (data.ts); yang ada di sini menggantikan lembar sprite-nya. */
import type { Karakter } from "../templat";
import { damar } from "./damar";
import { gani } from "./gani";
import { jingga } from "./jingga";
import { laras } from "./laras";
import { laras2 } from "./laras2";
import { polosDari } from "./polos";

export const KARAKTER: Record<string, Karakter> = { damar, jingga, gani, laras: laras2 };
/** tab di studio: badan polos (badan 3D Damar tanpa rambut dan baju) dulu, lalu semua tokoh. Yang polos dan Laras v1 (sumber mata tokoh cewe) tidak ikut duel. */
export const STUDIO: Record<string, Karakter> = { polos: polosDari(damar), ...KARAKTER, larasV1: laras };
