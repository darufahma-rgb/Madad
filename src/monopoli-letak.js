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
