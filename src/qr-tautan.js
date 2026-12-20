/* QR untuk satu tautan pendek, tanpa pustaka: versi 4 (33 × 33), koreksi M, mode byte, pola topeng 0. Muat sampai 62 huruf.
   Dipakai halaman akhir PDF talkhis (src/talkhis-cetak.js) supaya pembaca langsung sampai ke talkhis yang sama. */
const N = 33, DATA = 32, KOREKSI = 18;   // dua blok, masing-masing 32 data + 18 koreksi
export const MAKS_QR = 62;

const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const kali = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const koreksi = (data) => {
  let g = [1];
  for (let i = 0; i < KOREKSI; i++) g = [...g, 0].map((v, k) => v ^ (k ? kali(g[k - 1], EXP[i]) : 0));
  const sisa = [...data, ...Array(KOREKSI).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = sisa[i]; g.forEach((v, k) => { sisa[i + k] ^= kali(v, f); }); }
  return sisa.slice(data.length);
};

// Matriks boolean (true = hitam), atau null kalau teksnya terlalu panjang.
export const qrMatriks = (teks) => {
  const byte = [...new TextEncoder().encode(teks)];
  if (byte.length > MAKS_QR) return null;
  const bit = [4, byte.length >> 4, byte.length & 15, ...byte.flatMap(b => [b >> 4, b & 15]), 0];   // per 4 bit
  const isi = Array.from({ length: bit.length / 2 }, (_, i) => bit[i * 2] * 16 + bit[i * 2 + 1]);
  for (let i = 0; isi.length < DATA * 2; i++) isi.push(i % 2 ? 0x11 : 0xec);
  const blok = [isi.slice(0, DATA), isi.slice(DATA)], ec = blok.map(koreksi), alir = [];
  for (let i = 0; i < DATA; i++) alir.push(blok[0][i], blok[1][i]);
  for (let i = 0; i < KOREKSI; i++) alir.push(ec[0][i], ec[1][i]);

  const m = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (b, k, v) => { if (b >= 0 && k >= 0 && b < N && k < N) m[b][k] = !!v; };
  for (const [b, k] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.max(Math.abs(x), Math.abs(y));
    set(b + y, k + x, d !== 2 && d !== 4);
  }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(26 + y, 26 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  // Keterangan format "koreksi M, topeng 0", ditulis dua kali.
  [...'101010000010010'].forEach((c, i) => {
    const v = c === '1';
    if (i < 8) set(8, i < 6 ? i : i + 1, v); else set(i === 8 ? 7 : 14 - i, 8, v);
    if (i < 7) set(N - 1 - i, 8, v); else set(8, N - 15 + i, v);
  });
  set(N - 8, 8, true);
  let n = 0;
  for (let k = N - 1, naik = true; k > 0; k -= 2, naik = !naik) {
    if (k === 6) k--;
    for (let i = 0; i < N; i++) for (const x of [k, k - 1]) {
      const y = naik ? N - 1 - i : i;
      if (m[y][x] !== null) continue;
      const v = n < alir.length * 8 && ((alir[n >> 3] >> (7 - (n & 7))) & 1) === 1;
      n++;
      m[y][x] = v !== ((x + y) % 2 === 0);
    }
  }
  return m;
};

export const qrSvg = (teks, warna = '#111') => {
  const m = qrMatriks(teks);
  if (!m) return '';
  const d = m.map((baris, y) => baris.map((v, x) => (v ? `M${x + 2} ${y + 2}h1v1h-1z` : '')).join('')).join('');
  return `<svg viewBox="0 0 ${N + 4} ${N + 4}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><path fill="${warna}" d="${d}"/></svg>`;
};
