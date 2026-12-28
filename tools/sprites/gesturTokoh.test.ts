import assert from "node:assert/strict";
import { test } from "node:test";
import { gesturTokoh, ZOOM_MIN } from "../../src/components/gesturTokoh";

function studio() {
  const kanvas = Object.assign(new EventTarget(), { setPointerCapture(_id: number) {}, clientHeight: 720 });
  const ui = { zoom: 1, yaw: 26, putar: false };
  const buang = gesturTokoh(kanvas as HTMLCanvasElement, () => ui, p => Object.assign(ui, p));
  const kirim = (nama: string, data: object = {}) => {
    const e = Object.assign(new Event(nama, { cancelable: true }), data);
    kanvas.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const jari = (nama: string, pointerId: number, clientX: number, clientY: number) =>
    kirim(nama, { pointerId, clientX, clientY, button: 0 });
  return { ui, buang, kirim, jari };
}

test("cubit dua jari mengubah ukuran tanpa memutar, satu jari melanjutkan rotasi", () => {
  const { ui, jari, buang } = studio();
  jari("pointerdown", 1, 0, 0);
  jari("pointerdown", 2, 60, 80);
  jari("pointermove", 1, 30, 40);
  assert.equal(ui.zoom, 0.5);
  assert.equal(ui.yaw, 26);
  jari("pointerup", 2, 60, 80);
  jari("pointermove", 1, 40, 40);
  assert.equal(ui.yaw, 32);
  jari("pointercancel", 1, 40, 40);
  jari("pointermove", 1, 65, 40);
  assert.equal(ui.yaw, 32);
  buang();
});

test("scroll dan pinch trackpad memakai batas zoom yang sama dan berhenti saat keluar Studio", () => {
  const { ui, kirim, buang } = studio();
  assert.ok(kirim("wheel", { deltaY: 2, deltaMode: 2 }));
  assert.equal(ui.zoom, ZOOM_MIN);
  kirim("wheel", { ctrlKey: true, deltaY: -200 });
  assert.equal(ui.zoom, 1);
  assert.ok(kirim("gesturestart"));
  kirim("gesturechange", { scale: 0.8 });
  kirim("gesturechange", { scale: 0.6 });
  assert.equal(ui.zoom, 0.6);
  buang();
  assert.equal(kirim("wheel", { deltaY: 100 }), false);
  assert.equal(ui.zoom, 0.6);
});
