// Letak 24 petak di papan 3D Talqeeh Boardgame. Tanpa DOM dan three.js supaya bisa diuji (scripts/monopoli.test.mjs).
// Angka 0 sampai 1 yang kelihatan acak tetapi selalu sama untuk masukan yang sama.
export const acak = (a, b = 0, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };

/* Letak petak di papan 3D: papan 16 x 16 berpusat di nol, Mulai di pojok depan (+x, +z), jalannya ke kiri, belakang, kanan. */
export const PETAK_W = 2, PETAK_D = 3, SISI = 16;
export const letak3d = (i) => {
  const sisi = Math.floor(i / 6) % 4, n = i % 6, tepi = SISI / 2 - PETAK_D / 2;
  const maju = n ? SISI / 2 - PETAK_D - PETAK_W * (n - 0.5) : tepi;   // jarak dari tengah sisi, turun sepanjang jalan
  const [x, z] = [[maju, tepi], [-tepi, maju], [-maju, -tepi], [tepi, -maju]][sisi];
  // Tulisan dibaca dari arah kamera: sisi datar tegak lurus z, sisi samping tegak lurus x. Sisi 0 dan 3 dekat kamera.
  return { x, z, sisi, pojok: !n, samping: sisi % 2 === 1, depan: sisi === 0 || sisi === 3 };
};
// Titik (kanan, bawah) di dalam petak menurut arah bacanya → titik di papan.
export const dalamPetak = (i, kanan, bawah) => { const p = letak3d(i); return p.samping ? [p.x + bawah, p.z - kanan] : [p.x + kanan, p.z + bawah]; };
export const petakDi3d = (x, z) => {
  for (let i = 0; i < 24; i++) {
    const p = letak3d(i), a = p.pojok ? 1.5 : p.samping ? PETAK_D / 2 : PETAK_W / 2, b = p.pojok ? 1.5 : p.samping ? PETAK_W / 2 : PETAK_D / 2;
    if (Math.abs(x - p.x) <= a && Math.abs(z - p.z) <= b) return i;
  }
  return -1;
};

/* ── Panggung mendatar (monopoli-panggung.jsx) ──
   Layar HP yang tegak diisi panggung yang diputar 90 derajat searah jarum jam. Jendela laptop yang tegak tidak diputar, cukup
   dipakai bagian tengahnya. */
export const susunPanggung = (w, h, jari) => {
  if (h <= w) return { w, h, putar: false };
  if (jari || w < 700) return { w: h, h: w, putar: true };
  return { w, h: Math.round(w * 0.66), putar: false };
};
// Titik di layar → titik di dalam elemen panggung. `r`: getBoundingClientRect elemennya.
export const titikDiPanggung = (x, y, r, putar) => (putar ? [y - r.top, r.right - x] : [x - r.left, y - r.top]);
// Lobi disusun di ukuran acuan 740 x 360, lalu dibesarkan.
export const besarLobi = (w, h) => Math.min(1.8, w / 740, h / 360);
// Lobi utamanya lebih hemat di layar besar, supaya kotanya yang luas dan bukan tombolnya.
export const besarRumah = (w, h) => { const k = besarLobi(w, h); return k > 1.1 ? 1.1 + (k - 1.1) * 0.45 : k; };

/* Sisi papan tempat tumpukan uang tiap pemain, dari pemain pertama. Pemilik akun di kiri bawah, dekat kartunya (monopoli-hud.jsx). */
export const SUDUT_PEMAIN = { 1: ['kiri-bawah'], 2: ['kiri-bawah', 'kiri-atas'], 3: ['kiri-bawah', 'kiri-atas', 'kanan-atas'], 4: ['kiri-bawah', 'kiri-atas', 'kanan-atas', 'kanan-bawah'] };
