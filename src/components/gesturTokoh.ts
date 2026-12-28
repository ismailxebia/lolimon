type UbahTampilan = (perubahan: { zoom?: number; yaw?: number; putar?: boolean }) => void;

export const ZOOM_MIN = 0.25;
export const batasiZoom = (nilai: number) => Math.min(1, Math.max(ZOOM_MIN, nilai));

/** Rotasi satu jari dan zoom dua jari berbagi koordinat terakhir. Melepas
 * salah satu jari tidak menyebabkan loncatan sudut pada gerakan berikutnya. */
export function gesturTokoh(
  kanvas: HTMLCanvasElement,
  baca: () => { zoom: number; yaw: number },
  ubah: UbahTampilan,
) {
  const jari = new Map<number, PointerEvent>();
  const zoom = (rasio: number) => {
    const awal = baca().zoom, akhir = batasiZoom(awal * rasio);
    if (akhir !== awal) ubah({ zoom: akhir });
  };
  const tekan = (e: PointerEvent) => {
    if (e.button !== 0 || jari.size >= 2) return;
    kanvas.setPointerCapture(e.pointerId);
    jari.set(e.pointerId, e);
  };
  const lepas = (e: PointerEvent) => { jari.delete(e.pointerId); };
  const gerak = (e: PointerEvent) => {
    const lama = jari.get(e.pointerId);
    if (!lama) return;
    jari.set(e.pointerId, e);
    if (jari.size === 1) {
      const dx = e.clientX - lama.clientX;
      if (dx) ubah({ yaw: ((baca().yaw + dx * 0.6 + 540) % 360) - 180, putar: false });
      return;
    }
    const [a, b] = jari.values(), lain = a === e ? b : a;
    const jarak = (p: PointerEvent) => Math.max(4, Math.hypot(p.clientX - lain.clientX, p.clientY - lain.clientY));
    zoom(jarak(e) / jarak(lama));
  };
  const roda = (e: WheelEvent) => {
    e.preventDefault();
    // Chromium mengirim pinch trackpad sebagai Ctrl + wheel.
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? kanvas.clientHeight : 1;
    zoom(Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.002)));
  };
  // Safari desktop mengirim skala kumulatif. Pada layar sentuh, dua
  // pointer di atas sudah menangani pinch yang sama.
  let skala = 1;
  const mulai = (e: Event) => { e.preventDefault(); skala = 1; };
  const cubit = (e: Event) => {
    e.preventDefault();
    const nilai = (e as Event & { scale: number }).scale;
    if (!(nilai > 0)) return;
    if (jari.size < 2) zoom(nilai / skala);
    skala = nilai;
  };
  const kontrol = new AbortController();
  const opsi = { passive: false, signal: kontrol.signal };
  kanvas.addEventListener("pointerdown", tekan, opsi);
  kanvas.addEventListener("pointermove", gerak, opsi);
  kanvas.addEventListener("pointerup", lepas, opsi);
  kanvas.addEventListener("pointercancel", lepas, opsi);
  kanvas.addEventListener("lostpointercapture", lepas, opsi);
  kanvas.addEventListener("wheel", roda, opsi);
  kanvas.addEventListener("gesturestart", mulai, opsi);
  kanvas.addEventListener("gesturechange", cubit, opsi);
  return () => kontrol.abort();
}
