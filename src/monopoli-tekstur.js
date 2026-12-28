/* Tekstur prosedural Talqeeh Boardgame: rupa permukaan tiap bahan, dihitung di sini dan bukan dari gambar, jadi tidak ada berkas yang
   diunduh. Tiap bahan satu lembar yang bisa disambung terus: merah dan hijau arah timbulnya, alfa terang-gelapnya (0.76 = warna asli).
   Dipasang monopoli-kilau.js dari tiga arah menurut bentuk bendanya, jadi bendanya tidak perlu petunjuk tempelan (UV). */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three';

/* Nomor bahan. POLOS: tanpa tekstur (kulit, awan, burung). KAIN ikut berkibar kena angin, TENDA sama rupanya tapi diam. */
export const RUPA = { POLOS: -1, PLESTER: 0, BALOK: 1, KAYU: 2, DAUN: 3, KACA: 4, EMAS: 5, KAIN: 6, TENDA: 6.4, LOGAM: 7, ROTI: 8, BATA: 9, ALAM: 10, BULU: 11, HALUS: 12 };

const N = 256, NETRAL = 0.76, { sin, abs, floor, min, max, PI, hypot } = Math;
const TABEL = new Float32Array(4096); { let s = 20261228; for (let i = 0; i < 4096; i++) { s = (s * 1664525 + 1013904223) >>> 0; TABEL[i] = s / 4294967296; } }
const acak = (x, y) => TABEL[(x * 73 + y * 1571 + ((x * y) << 2)) & 4095], lembut = (t) => t * t * (3 - 2 * t), jepit = (t) => max(0, min(1, t)), landai = (a, b, x) => lembut(jepit((x - a) / (b - a)));
// Bisikan yang berulang tiap `p` kotak ke samping dan `q` ke atas.
const bisik = (x, y, p, q = p) => { const i = floor(x), j = floor(y), u = lembut(x - i), v = lembut(y - j), a = (m, n) => acak(((m % p) + p) % p + q, ((n % q) + q) % q + p * 7); return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
const awan = (x, y, p) => bisik(x * p, y * p, p) * 0.55 + bisik(x * p * 2, y * p * 2, p * 2) * 0.3 + bisik(x * p * 4, y * p * 4, p * 4) * 0.15;
// Kotak-kotak tak beraturan: [jarak ke celahnya, nomor acak kotaknya].
const pecah = (x, y, p) => { const X = x * p, Y = y * p, i = floor(X), j = floor(Y); let a = 9, b = 9, n = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const m = ((i + u) % p + p) % p, k = ((j + v) % p + p) % p, d = hypot(i + u + 0.15 + acak(m, k + 40) * 0.7 - X, j + v + 0.15 + acak(m + 60, k) * 0.7 - Y); if (d < a) { b = a; a = d; n = acak(m + 9, k + 90); } else if (d < b) b = d; } return [b - a, n]; };
// Susunan batu berselang-seling: [jarak ke nat, nomor acak batunya].
const susun = (x, y, kolom, baris) => { const b = floor(y * baris), u = x * kolom + (b % 2) * 0.5, k = floor(u), dx = min(u - k, 1 - u + k) / kolom, dy = min(y * baris - b, 1 - y * baris + b) / baris; return [min(dx, dy), acak((k % kolom) + 3, b + 17)]; };

// Tiap bahan: (x, y) dari 0 sampai 1 → [tinggi, terang].
const BAHAN = [
  // Plester yang sudah lama: bercak, luntur air hujan, dan retak rambut.
  (x, y) => { const a = awan(x, y, 3), luntur = landai(0.62, 0.8, bisik(x * 18, y * 2, 18, 2)), r = abs(awan(x + 0.31, y + 0.17, 4) - 0.5), retak = landai(0.012, 0.002, r) * landai(0.5, 0.62, bisik(x * 3 + 5, y * 3, 3)), lepas = landai(0.7, 0.73, awan(x + 0.6, y + 0.4, 4)); return [bisik(x * 14, y * 14, 14) * 0.5 + bisik(x * 40, y * 40, 40) * 0.24 - retak * 1.6 - lepas * 1.1, NETRAL + (a - 0.5) * 0.42 - luntur * 0.07 - retak * 0.3 - lepas * 0.16 + (bisik(x * 64, y * 64, 64) - 0.5) * 0.05]; },
  // Balok batu: tiap balok beda warna, natnya masuk ke dalam.
  (x, y) => { const [d, n] = susun(x, y, 2, 4), isi = landai(0.004, 0.026, d); return [isi * 3.4 + n * 0.5 + bisik(x * 22, y * 22, 22) * 0.6, 0.34 + isi * (0.33 + n * 0.17) + (awan(x, y, 5) - 0.5) * 0.2]; },
  // Papan kayu berserat, dengan mata kayu.
  (x, y) => { const b = floor(y * 4), t = y * 4 - b, sela = landai(0, 0.07, min(t, 1 - t)), g = y * 13 + bisik(x * 3, y * 5 + b, 3, 5) * 2.2, s = abs(sin(g * PI)) ** 0.6, h = bisik(x * 6, y * 72, 6, 72), mata = landai(0.13, 0.03, hypot((x - 0.2 - acak(b, 5) * 0.6) * 1.0, (t - 0.5) * 0.16)); return [s * 1.3 + h * 0.5 + sela * 1.8, 0.36 + sela * 0.2 + s * 0.14 + h * 0.14 + acak(b + 2, 9) * 0.12 - mata * 0.2]; },
  // Daun: tulang tengah, urat miring, dan belang muda-tua.
  (x, y) => { const g = (x * 6 + abs(y - 0.5) * 3) % 1, u = landai(0, 0.2, min(g, 1 - g)), t = min(1, abs(y - 0.5) * 22); return [u * 0.9 + t * 0.9, 0.86 - u * 0.12 - t * 0.06 + (awan(x, y, 4) - 0.5) * 0.34]; },
  // Kaca: pantulan miring.
  (x, y) => { const s = (x * 2 + y * 2) % 1; return [0, 0.68 + landai(0.1, 0.14, s) * landai(0.34, 0.3, s) * 0.3 + landai(0.42, 0.45, s) * landai(0.53, 0.5, s) * 0.2]; },
  // Emas yang ditempa.
  (x, y) => { const [d, n] = pecah(x, y, 11); return [landai(0, 0.6, d) * 0.55, 0.71 + landai(0, 0.3, d) * 0.04 + n * 0.06]; },
  // Kain tenun: benang selang-seling dan bekas lipatan.
  (x, y) => { const k = 32, i = floor(x * k), j = floor(y * k), a = abs(sin(x * k * PI)), b = abs(sin(y * k * PI)), h = (i + j) % 2 ? a * 0.9 + b * 0.25 : b * 0.9 + a * 0.25; return [h * 0.7, 0.62 + h * 0.17 + (bisik(x * 2, y * 5, 2, 5) - 0.5) * 0.12]; },
  // Cat kendaraan: kilap lebar, baret halus, dan debu.
  (x, y) => { const baret = landai(0.8, 0.9, bisik(x * 5, y * 110, 5, 110)) * landai(0.52, 0.66, bisik(x * 6, y * 6, 6)), debu = landai(0.55, 0.85, awan(x, y, 5)); return [-baret * 0.5, NETRAL + 0.04 + sin((y * 2 + x) * PI * 2) * 0.05 - debu * 0.15 + baret * 0.16]; },
  // Roti 'aisy: gelembung gosong dan taburan bekatul.
  (x, y) => { const a = awan(x, y, 6), gosong = landai(0.55, 0.7, a), butir = landai(0.78, 0.86, bisik(x * 48, y * 48, 48)); return [a * 2.2, 0.86 - gosong * 0.34 - butir * 0.16 + (bisik(x * 3, y * 3, 3) - 0.5) * 0.12]; },
  // Bata merah dengan adukan yang lebih muda.
  (x, y) => { const [d, n] = susun(x, y, 4, 10), isi = landai(0.003, 0.012, d); return [isi * 2.2 + bisik(x * 30, y * 30, 30) * 0.7, (1 - isi) * 0.94 + isi * (0.54 + n * 0.28 + (bisik(x * 36, y * 36, 36) - 0.5) * 0.12) + (awan(x, y, 3) - 0.5) * 0.12]; },
  // Batu alam: bongkah tak beraturan, berlapis dan berbintik.
  (x, y) => { const [d, n] = pecah(x, y, 5), celah = landai(0.01, 0.09, d); return [celah * 1.8 + bisik(x * 26, y * 26, 26) * 0.7, 0.4 + celah * 0.26 + n * 0.2 + (bisik(x * 4, y * 26, 4, 26) - 0.5) * 0.12 + (bisik(x * 60, y * 60, 60) - 0.5) * 0.08]; },
  // Bulu unta dan kucing: helai pendek yang rebah ke bawah, dengan belang tipis.
  (x, y) => { const h = bisik(x * 54 + sin(y * PI * 4) * 1.2, y * 12, 54, 12), g = bisik(x * 26 + 3, y * 8, 26, 8); return [h * 0.9 + g * 0.6, 0.6 + h * 0.18 + g * 0.1 + (awan(x, y, 3) - 0.5) * 0.24]; },
  // Kertas, plastik, dan gading: hampir rata, tanpa retak. Untuk benda kecil dan ikon.
  (x, y) => { const h = bisik(x * 44, y * 44, 44); return [h * 0.24, NETRAL + (awan(x, y, 2) - 0.5) * 0.2 + (h - 0.5) * 0.05]; },
];
let isi;
const hitung = () => {
  const d = new Uint8Array(N * N * 4 * BAHAN.length), h = new Float32Array(N * N);
  BAHAN.forEach((rupa, l) => {
    const awal = l * N * N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, [t, w] = rupa(x / N, y / N); h[i] = t; d[(awal + i) * 4 + 3] = jepit(w) * 255; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], q = 1 / hypot(dx, dy, 1), i = (awal + y * N + x) * 4;
      d[i] = (0.5 - dx * q * 0.5) * 255; d[i + 1] = (0.5 - dy * q * 0.5) * 255; d[i + 2] = (0.5 + q * 0.5) * 255;
    }
  });
  return d;
};
// Isinya dihitung sekali; papan dan lobi memakai hitungan yang sama.
export const lembarRupa = () => { const t = new DataArrayTexture(isi ||= hitung(), N, N, BAHAN.length); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };

/* GLSL. `baca(p, n, r)`: rupa nomor `r` di titik `p` pada permukaan yang menghadap `n`, dilihat dari arah yang paling tegak lurus.
   Hasilnya di rupaK (timbul di xy, terang di w), tU, dan bU (arah timbulnya). */
export const BACA_RUPA = `uniform mediump sampler2DArray uUkir; vec4 rupaK = vec4(0.5, 0.5, 1.0, ${NETRAL}); vec3 tU = vec3(1.0, 0.0, 0.0), bU = vec3(0.0, 1.0, 0.0);
  void bacaRupa(vec3 p, vec3 n, float r) {
    vec3 aU = abs(n), pU = vec3(p.x, p.y + 1.15, p.z) / 1.68; pU *= r > 5.5 && r < 6.5 ? 2.0 : r > 7.5 && r < 8.5 ? 2.4 : 1.0; vec3 dX = dFdx(pU), dY = dFdy(pU); vec2 k, kX, kY;
    if (aU.y > aU.x && aU.y > aU.z) { k = pU.xz; kX = dX.xz; kY = dY.xz; bU = vec3(0.0, 0.0, 1.0); }
    else if (aU.x > aU.z) { k = pU.zy; kX = dX.zy; kY = dY.zy; tU = vec3(0.0, 0.0, 1.0); }
    else { k = pU.xy; kX = dX.xy; kY = dY.xy; }
    rupaK = textureGrad(uUkir, vec3(k, floor(r + 0.5)), kX, kY);
  }
  // Teduhnya sedikit hangat, bukan abu-abu, supaya warnanya tidak kusam.
  vec3 warnaRupa(float w, float kuat) { return mix(vec3(1.0), mix(vec3(0.34, 0.27, 0.25), vec3(1.21, 1.23, 1.24), w), kuat); }`;
