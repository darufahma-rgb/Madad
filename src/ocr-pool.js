/* Baca halaman scan secara paralel. Dulu halaman dibaca satu per satu (render → kirim → tunggu AI → halaman berikutnya),
   jadi 100 halaman berarti 100 kali menunggu berurutan. Sekarang beberapa halaman dibaca bersamaan; tiap halaman tetap
   satu permintaan sendiri (jatah, cache, dan biaya dihitung per halaman seperti biasa).
   - Halaman yang sudah terbaca tidak hilang walau ada yang gagal: halaman yang sedang berjalan diselesaikan dulu.
   - Kegagalan sesaat (AI sibuk, jaringan) diulang otomatis; jatah habis / upgrade / halaman kosong tidak diulang. */

export const OCR_CONCURRENCY = 3;
export const OCR_SECONDS_PER_PAGE = 20;   // perkiraan satu halaman dibaca AI; dipakai untuk "±N menit" di layar

// Perkiraan lama membaca n halaman scan (detik), dengan beberapa halaman sekaligus.
export const ocrEstimateSeconds = (n, concurrency = OCR_CONCURRENCY) => Math.ceil(Math.max(0, n) / Math.max(1, concurrency)) * OCR_SECONDS_PER_PAGE;
export const ocrEstimateText = (n, concurrency = OCR_CONCURRENCY) => {
  const s = ocrEstimateSeconds(n, concurrency);
  return s < 90 ? `±${Math.max(10, Math.round(s / 10) * 10)} detik` : `±${Math.round(s / 60)} menit`;
};

export const isTransientOcrError = (d) =>
  !!d && !d.ok && !d.empty && !d.upgrade && /sibuk|terhubung|bermasalah|terlalu lama|terputus|macet/i.test(String(d.error || ''));

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* pages: nomor halaman yang akan dibaca (urut).
   readPage(n) → { ok, teks, truncated } | { ok:false, empty } | { ok:false, error, upgrade }.
   shouldStop(d): gagal mana yang menghentikan pembacaan halaman berikutnya (bawaan: semua gagal selain halaman kosong).
   Kembalian: { texts, truncated, blank, skipped, failed, pending, cancelled }
   - failed: kegagalan pertama yang menghentikan pembacaan ({ n, error, upgrade }) atau null
   - skipped: gagal yang tidak menghentikan ([{ n, error }]) — halamannya masuk pending
   - pending: halaman yang belum terbaca (belum dimulai, atau gagal), urut. */
export const readPagesParallel = async ({
  pages, readPage, concurrency = OCR_CONCURRENCY, shouldStop = null, shouldCancel = () => false,
  onStart = null, onFinish = null, retries = 2, retryDelay = 1500,
}) => {
  const texts = {}, truncated = [], blank = [], skipped = [];
  let failed = null, cancelled = false, stop = false, next = 0;
  const stopOn = shouldStop || ((d) => !d.ok && !d.empty);

  const worker = async () => {
    while (!stop) {
      if (shouldCancel()) { cancelled = true; stop = true; break; }
      const idx = next++;
      if (idx >= pages.length) break;
      const n = pages[idx];
      onStart?.(n);
      let d;
      for (let attempt = 0; ; attempt++) {
        try { d = await readPage(n); } catch (e) { d = { ok: false, error: e?.message || 'Gagal membaca halaman' }; }
        if (attempt < retries && isTransientOcrError(d) && !stop) { await sleep(retryDelay * (attempt + 1)); continue; }
        break;
      }
      onFinish?.(n, d);
      if (d.ok) { texts[n] = d.teks; if (d.truncated) truncated.push(n); }
      else if (d.empty) blank.push(n);
      else {
        if (stopOn(d)) { if (!failed) failed = { n, error: d.error, upgrade: !!d.upgrade }; stop = true; }
        else skipped.push({ n, error: d.error });
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), pages.length) }, worker));
  const done = new Set([...Object.keys(texts).map(Number), ...blank]);
  const num = (a, b) => a - b;
  return { texts, truncated: truncated.sort(num), blank: blank.sort(num), skipped, failed, cancelled, pending: pages.filter(n => !done.has(n)) };
};
