/* Musik latar Talqeeh Boardgame: gubahan sendiri, dibunyikan dari rumus (tanpa berkas audio), jadi tidak ada unduhan dan tidak
   ada lisensi. Satu lagu per map, satu untuk lobi, ditambah versi Musim Imtihan yang lebih cepat dan dua nada lebih tinggi.

   Tidak menyentuh DOM atau Web Audio: susun(id, musim) menghasilkan dua larik Float32 yang bisa diputar berulang tanpa jeda.
   Dipanggil dari monopoli-musik-pekerja.js supaya papan 3D tidak tersendat, dan diuji di scripts/monopoli-musik.test.mjs.

   Nada ditulis "nama oktaf:panjang" (es = mol, s = kres, - = diam), panjang dalam seperdelapan, | memisahkan birama. */
export const LAJU = 32000;
const TAU = Math.PI * 2;

export const LAGU = {
  // Riang, D mayor dengan selipan hijaz di bagian C.
  kairo: { ketuk: 118, birama: 8, irama: 'maqsum', urut: ['A', 'A2', 'B', 'B2', 'C', 'A2'], alat: ['oud', 'oud+marimba', 'akordeon', 'akordeon+marimba', 'nay', 'oud+akordeon'], iring: 'lompat',
    A: ['D G A D', 'fs5:1 a5:1 a5:1 fs5:1 g5:1 fs5:1 e5:1 d5:1 | b4:1 d5:1 g5:1 d5:1 fs5:1 e5:1 d5:2 | e5:1 cs5:1 a4:1 cs5:1 e5:1 g5:1 fs5:1 e5:1 | d5:1.5 e5:.5 fs5:1 a5:1 d5:2 -:2'],
    A2: ['D G A D', 'fs5:1 a5:1 a5:1 fs5:1 b5:1 a5:1 g5:1 fs5:1 | g5:1 b5:1 a5:1 g5:1 fs5:1 e5:1 d5:2 | cs5:1 e5:1 g5:1 e5:1 a5:1 g5:1 e5:1 cs5:1 | d5:1 fs5:1 e5:1 cs5:1 d5:2 -:2'],
    B: ['Bm G D A', 'b4:1 d5:1 fs5:2 e5:1 d5:1 cs5:1 b4:1 | g4:1 b4:1 d5:2 b4:1 d5:1 g5:2 | fs5:1 e5:1 d5:1 e5:1 fs5:1 a5:1 fs5:2 | e5:1.5 fs5:.5 e5:1 d5:1 cs5:2 a4:2'],
    B2: ['Bm G Em A', 'b5:1 a5:1 fs5:2 a5:1 fs5:1 e5:1 d5:1 | b4:1 d5:1 g5:2 fs5:1 e5:1 d5:2 | e5:1 fs5:1 g5:1 b5:1 a5:1 g5:1 fs5:1 e5:1 | a5:2 e5:1 cs5:1 a4:1 b4:1 cs5:1 e5:1'],
    C: ['D D Cm D', 'd5:1 es5:1 fs5:1 g5:1 fs5:1 es5:1 d5:2 | a5:1 g5:1 fs5:1 g5:.5 fs5:.5 es5:1 fs5:1 d5:2 | c5:1 es5:1 g5:1 es5:1 g5:1 es5:1 d5:1 c5:1 | d5:1.5 es5:.5 fs5:1 es5:1 d5:2 a4:2'] },
  // Tenang, A minor.
  malam: { ketuk: 88, birama: 8, irama: 'pelan', urut: ['A', 'A2', 'B', 'B2', 'C', 'A2'], alat: ['lonceng', 'lonceng+nay', 'nay', 'nay+lonceng', 'oud', 'lonceng+oud'], iring: 'petik',
    A: ['Am F C G', 'e5:3 d5:1 c5:2 a4:2 | c5:3 d5:1 f5:2 e5:2 | g5:2 e5:1 d5:1 c5:2 e5:2 | d5:3 c5:1 b4:4'],
    A2: ['Am F E Am', 'e5:3 d5:1 c5:2 e5:2 | a5:3 g5:1 f5:2 e5:2 | d5:2 e5:1 d5:1 b4:2 gs4:2 | a4:6 -:2'],
    B: ['F G Am Am', 'f5:2 a5:2 g5:1 f5:1 e5:2 | d5:2 g5:2 f5:1 e5:1 d5:2 | c5:2 e5:1 a5:1 g5:2 e5:2 | c5:1 b4:1 a4:4 -:2'],
    B2: ['F G C E', 'a5:2 c6:2 a5:1 g5:1 f5:2 | g5:2 b5:2 g5:1 f5:1 d5:2 | e5:2 g5:2 c6:2 b5:1 g5:1 | gs5:3 fs5:1 e5:4'],
    C: ['Dm Am E Am', 'f5:1 e5:1 d5:2 a5:2 f5:2 | e5:1 d5:1 c5:2 a4:2 e5:2 | gs4:1 b4:1 d5:2 f5:2 e5:1 d5:1 | c5:2 b4:2 a4:4'] },
  // Kafilah gurun, D hijaz.
  gurun: { ketuk: 100, birama: 8, irama: 'malfuf', urut: ['A', 'A2', 'B', 'B2', 'C', 'A'], alat: ['nay', 'nay+oud', 'oud', 'akordeon+oud', 'oud', 'nay+oud'], iring: 'dengung',
    A: ['D D Cm D', 'd5:2 es5:1 fs5:1 g5:2 fs5:2 | a5:1.5 g5:.5 fs5:1 es5:1 d5:4 | es5:1 c5:1 es5:1 g5:1 g5:2 es5:2 | d5:1 c5:1 es5:1 d5:3 -:2'],
    A2: ['D Gm Cm D', 'a5:2 bes5:1 a5:1 g5:2 fs5:2 | g5:1.5 a5:.5 bes5:1 a5:1 g5:4 | c6:1 bes5:1 a5:1 g5:1 es5:2 g5:2 | fs5:1 es5:1 c5:1 es5:1 d5:3 -:1'],
    B: ['Gm Gm Cm D', 'bes4:1 d5:1 g5:2 f5:1 es5:1 d5:2 | g5:1 a5:1 bes5:2 a5:1 g5:1 d5:2 | es5:1 g5:1 c6:2 bes5:1 a5:1 g5:2 | fs5:1 g5:1 a5:1 bes5:1 a5:4'],
    B2: ['Bb F Cm D', 'd5:1 f5:1 bes5:2 a5:1 g5:1 f5:2 | c5:1 f5:1 a5:2 g5:1 f5:1 es5:2 | c5:1 es5:1 g5:1 c6:1 bes5:2 g5:2 | a5:1 g5:1 fs5:1 es5:1 d5:4'],
    C: ['D Cm D D', 'd5:.5 es5:.5 fs5:1 d5:1 fs5:1 g5:1 fs5:1 es5:1 d5:1 | c5:.5 d5:.5 es5:1 c5:1 es5:1 g5:1 es5:1 d5:1 c5:1 | a4:1 d5:1 fs5:1 a5:1 g5:1 fs5:1 es5:2 | d5:4 a4:1 c5:1 es5:1 c5:1'] },
  // Lagu pelabuhan 6/8, G mayor.
  iskandariyah: { ketuk: 150, birama: 6, irama: 'ayun', urut: ['A', 'A2', 'B', 'B2', 'A', 'A2', 'C', 'A2'], alat: ['akordeon', 'akordeon+marimba', 'marimba', 'akordeon+marimba', 'oud', 'oud+akordeon', 'nay', 'akordeon+marimba'], iring: 'ompah',
    A: ['G D Em C', 'd5:2 g5:1 b5:2 a5:1 | fs5:2 a5:1 d5:3 | e5:2 g5:1 b5:2 g5:1 | a5:1 g5:1 e5:1 c5:3'],
    A2: ['G D C G', 'd5:2 g5:1 b5:2 a5:1 | a5:1 b5:1 a5:1 fs5:2 d5:1 | e5:1 g5:1 c6:1 b5:1 a5:1 fs5:1 | g5:3 g5:1 -:2'],
    B: ['Em C G D', 'b5:2 b5:1 g5:2 e5:1 | c6:2 b5:1 g5:3 | b5:2 a5:1 g5:2 d5:1 | fs5:2 e5:1 d5:3'],
    B2: ['Em C Am D', 'e5:1 fs5:1 g5:1 b5:2 g5:1 | c6:2 g5:1 e5:3 | c5:1 e5:1 a5:1 c6:2 a5:1 | b5:1 a5:1 g5:1 fs5:3'],
    C: ['C G Am D', 'g5:2 e5:1 c5:2 e5:1 | d5:2 g5:1 b4:3 | c5:1 b4:1 c5:1 e5:2 a5:1 | g5:2 fs5:1 d5:3'] },
  // Lobi: hangat dan mengajak main, G mayor dengan selipan hijaz di bagian C.
  lobi: { ketuk: 106, birama: 8, irama: 'malfuf', urut: ['A', 'A2', 'B', 'A2', 'C', 'B2', 'A2'], alat: ['oud', 'oud+marimba', 'akordeon', 'marimba+oud', 'nay+oud', 'akordeon+marimba', 'oud+akordeon'], iring: 'lompat',
    A: ['G C G D', 'd5:1 b4:1 d5:1 g5:1 fs5:1 g5:1 d5:2 | e5:1 g5:1 c6:1 g5:1 e5:2 g5:2 | d5:1 g5:1 b5:1 a5:1 g5:1 fs5:1 g5:2 | a5:1.5 g5:.5 fs5:1 e5:1 d5:2 -:2'],
    A2: ['G C D G', 'd5:1 b4:1 d5:1 g5:1 b5:1 a5:1 g5:2 | e5:1 g5:1 c6:2 b5:1 a5:1 g5:2 | fs5:1 a5:1 d5:1 fs5:1 a5:1 g5:1 fs5:1 e5:1 | g5:3 d5:1 g5:2 -:2'],
    B: ['Em C G D', 'b5:1.5 a5:.5 g5:1 e5:1 g5:2 e5:2 | c6:1.5 b5:.5 a5:1 g5:1 e5:2 g5:2 | b5:1 d5:1 g5:1 b5:1 a5:1 g5:1 d5:2 | fs5:1 g5:1 a5:1 b5:1 a5:2 d5:2'],
    B2: ['Em C Am D', 'b5:1 g5:1 e5:2 b5:1 a5:1 g5:2 | c6:1 a5:1 g5:2 e5:1 g5:1 c6:2 | a5:1 c6:1 b5:1 a5:1 e5:2 a5:2 | fs5:1 e5:1 fs5:1 g5:1 a5:2 d5:2'],
    C: ['D D Cm D', 'a5:1 g5:1 fs5:1 es5:1 d5:2 fs5:2 | g5:1 a5:1 bes5:1 a5:1 g5:1 fs5:1 d5:2 | es5:1 g5:1 c6:1 bes5:1 g5:2 es5:2 | fs5:1 es5:1 c5:1 es5:1 d5:4'] },
};

// Pola tabuhan per birama, dua langkah per seperdelapan: D = dum, T = tek, k = ka.
const TABUHAN = { maqsum: 'D.T.k.T.D.k.T.kk', pelan: 'D.....T.D...T...', malfuf: 'D..kk.T.D.k.T.k.', ayun: 'D...k.D.T.k.' };
const MUSIM = { cepat: 1.18, naik: 2 };

const NAMA = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const SISIP = { '': 0, s: 1, es: -1 };
export const midi = (n) => { const m = /^(?:e(s)|([a-g])(es|s)?)(\d)$/.exec(n); if (!m) throw new Error(`nada ${n}`); return 12 * (+m[4] + 1) + (m[1] ? 3 : NAMA[m[2]] + SISIP[m[3] || '']); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const uraikan = (teks) => teks.split('|').map(b => b.trim().split(/\s+/).map(x => { const [n, p] = x.split(':'); return { nada: n === '-' ? null : midi(n), panjang: +p }; }));
const akor = (n) => { const m = /^([A-G])([b#]?)(m?)$/.exec(n), akar = NAMA[m[1].toLowerCase()] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0); return { akar, nada: [0, m[3] ? 3 : 4, 7].map(x => akar + x) }; };
const dekat = (kelas, rendah) => rendah + ((kelas - rendah) % 12 + 12) % 12;   // nada dengan kelas itu, pertama dari `rendah` ke atas

/* ── Alat musik: masing-masing mengembalikan satu nada mono ── */
const pembuatDerau = () => { let r = 0x1234567; return () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return (r >>> 0) / 2147483648 - 1; }; };
const larik = (detik) => new Float32Array(Math.ceil(detik * LAJU));
const ALAT = {
  // Senar dipetik (Karplus-Strong); selisih panjang senar yang pecahan disetel allpass supaya nadanya tidak sumbang.
  senar(f, detik, derau, { redam = 0.996, halus = 0.5, keras = 1 } = {}) {
    const o = larik(Math.min(detik + 0.5, 1.6)), P = LAJU / f - 0.5; let N = Math.floor(P), pecah = P - N; if (pecah < 0.1) { N -= 1; pecah += 1; }
    const C = (1 - pecah) / (1 + pecah), d = new Float32Array(N); let l = 0, rata = 0;
    for (let i = 0; i < N; i++) { l += (derau() - l) * halus; d[i] = l; rata += l; } for (let i = 0; i < N; i++) d[i] -= rata / N;
    let p = 0, lama = 0, x1 = 0, y1 = 0;
    for (let i = 0; i < o.length; i++) { const x = d[p]; o[i] = x * keras; const s = (x + lama) * 0.5 * redam; lama = x; const y = C * s + x1 - C * y1; x1 = s; y1 = y; d[p] = y; p = p + 1 === N ? 0 : p + 1; }
    return tutup(o, Math.min(detik + 0.35, 1.45), 0.12);
  },
  oud: (f, detik, derau) => ALAT.senar(f, detik, derau, { redam: 0.994, halus: 0.42 }),
  qanun: (f, detik, derau) => ALAT.senar(f, detik * 0.7, derau, { redam: 0.985, halus: 0.7, keras: 2 }),
  marimba(f) { const o = larik(0.55); for (let i = 0; i < o.length; i++) { const t = i / LAJU; o[i] = Math.min(1, t * 700) * (Math.sin(TAU * f * t) * Math.exp(-t * 9) + 0.34 * Math.sin(TAU * f * 3.98 * t) * Math.exp(-t * 26)); } return tutup(o, 0.5, 0.05); },
  lonceng(f) { const o = larik(1.7); for (let i = 0; i < o.length; i++) { const t = i / LAJU; o[i] = Math.min(1, t * 500) * (Math.sin(TAU * f * t + 1.1 * Math.exp(-t * 7) * Math.sin(TAU * f * 3 * t)) * Math.exp(-t * 3) + 0.16 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 5)); } return tutup(o, 1.6, 0.1); },
  akordeon(f, detik) {
    const o = larik(detik + 0.08), h = [1, 0.52, 0.42, 0.2, 0.16, 0.08];
    for (let i = 0; i < o.length; i++) { const t = i / LAJU; let s = 0; for (let k = 0; k < h.length; k++) s += h[k] * (Math.sin(TAU * f * 0.9985 * (k + 1) * t) + Math.sin(TAU * f * 1.0022 * (k + 1) * t + k)); o[i] = s * 0.32 * Math.min(1, t / 0.035) * (0.92 + 0.08 * Math.sin(TAU * 5.2 * t)); }
    return tutup(o, detik, 0.07);
  },
  nay(f, detik, derau) {
    const o = larik(detik + 0.12); let a = 0, b = 0, fase = 0;
    for (let i = 0; i < o.length; i++) { const t = i / LAJU; fase += TAU * f * (1 + 0.0065 * Math.min(1, Math.max(0, t - 0.14) * 4) * Math.sin(TAU * 5.4 * t)) / LAJU; const n = derau(); a += (n - a) * 0.35; b += (a - b) * 0.08; o[i] = Math.min(1, t / 0.05) * (Math.sin(fase) + 0.26 * Math.sin(2 * fase) + 0.09 * Math.sin(3 * fase) + (a - b) * (0.1 + 0.3 * Math.exp(-t * 22))); }
    return tutup(o, detik, 0.1);
  },
  bas(f, detik) { const o = larik(detik + 0.06); for (let i = 0; i < o.length; i++) { const t = i / LAJU; o[i] = Math.min(1, t / 0.006) * Math.exp(-t * 2.6) * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 5) + 0.22 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 9)); } return tutup(o, detik, 0.05); },
  alas(f, detik) { const o = larik(detik + 0.5); for (let i = 0; i < o.length; i++) { const t = i / LAJU; o[i] = Math.min(1, t / 0.45) * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2.003 * f * t) + 0.12 * Math.sin(TAU * 2.996 * f * t)); } return tutup(o, detik, 0.45); },
  dum() { const o = larik(0.34); let fase = 0; for (let i = 0; i < o.length; i++) { const t = i / LAJU; fase += TAU * (78 + 95 * Math.exp(-t * 38)) / LAJU; o[i] = Math.sin(fase) * Math.exp(-t * 13); } return tutup(o, 0.3, 0.04); },
  tek(_, __, derau) { const o = larik(0.13); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / LAJU, n = derau(); a += (n - a) * 0.3; o[i] = (n - a) * 0.5 * Math.exp(-t * 85) + (0.5 * Math.sin(TAU * 910 * t) + 0.32 * Math.sin(TAU * 1720 * t)) * Math.exp(-t * 48); } return tutup(o, 0.11, 0.02); },
  riq(_, __, derau) { const o = larik(0.12); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / LAJU, n = derau(); a += (n - a) * 0.55; o[i] = ((n - a) * 0.8 + 0.18 * Math.sin(TAU * 6300 * t) + 0.14 * Math.sin(TAU * 8100 * t)) * Math.exp(-t * 42); } return tutup(o, 0.1, 0.02); },
};
// Mengecilkan ekor nada sampai nol supaya tidak berbunyi klik.
const tutup = (o, detik, lepas) => { const a = Math.floor(detik * LAJU), n = Math.max(1, Math.floor(lepas * LAJU)); for (let i = Math.max(0, a); i < o.length; i++) o[i] *= Math.max(0, 1 - (i - a) / n); const e = Math.min(64, o.length); for (let i = 0; i < e; i++) o[o.length - 1 - i] *= i / e; return o; };
const KERAS = { oud: 1.45, marimba: 0.46, lonceng: 0.3, akordeon: 0.43, nay: 0.23 }, SISI = { oud: -0.22, marimba: 0.3, lonceng: 0.18, akordeon: 0.12, nay: -0.1 };

/* ── Menyusun satu putaran lagu ── */
export const susun = (id, musim = false) => {
  const L = LAGU[id] || LAGU.kairo, langkah = 60 / L.ketuk / 2 / (musim ? MUSIM.cepat : 1), naik = musim ? MUSIM.naik : 0, seperdelapan = langkah * LAJU;
  const jumlah = L.urut.length * 4 * L.birama, n = Math.round(jumlah * seperdelapan), kiri = new Float32Array(n), kanan = new Float32Array(n), gema = new Float32Array(n), derau = pembuatDerau(), simpan = new Map();
  // Ekor nada yang melewati akhir lagu dilipat ke awal, jadi putarannya menyambung.
  const bunyi = (alat, m, posisi, panjang, keras, sisi = 0, kirim = 0.2) => {
    const kunci = `${alat}/${m}/${panjang}`; let o = simpan.get(kunci); if (!o) simpan.set(kunci, o = ALAT[alat](m == null ? 0 : hz(m + naik), panjang * langkah, derau));
    const kr = keras * Math.sqrt((1 - sisi) / 2) * 1.414, kn = keras * Math.sqrt((1 + sisi) / 2) * 1.414, g = keras * kirim; let p = Math.round(posisi * seperdelapan) % n;
    for (let i = 0; i < o.length; i++) { const x = o[i]; kiri[p] += x * kr; kanan[p] += x * kn; gema[p] += x * g; if (++p === n) p = 0; }
  };
  L.urut.forEach((nama, fase) => {
    const [barisAkor, lagu] = L[nama], birama = uraikan(lagu), awal = fase * 4 * L.birama, alat = L.alat[fase].split('+');
    birama.forEach((b, i) => {
      const mula = awal + i * L.birama, { akar, nada } = akor(barisAkor.split(' ')[i]), rendah = dekat(akar, 38), kuint = dekat(akar + 7, 38), tengah = nada.map(x => dekat(x, 57)).sort((x, y) => x - y), pelan = L.irama === 'pelan';
      let di = 0; for (const x of b) { if (x.nada != null) alat.forEach((a, k) => bunyi(a, x.nada, mula + di, x.panjang * 0.94, KERAS[a] * (k ? 0.62 : 1) * (di % (L.birama / 2) === 0 ? 1.08 : 0.94), SISI[a], a === 'nay' || a === 'lonceng' ? 0.42 : 0.24)); di += x.panjang; }
      // Bas: akar dan kuint; di Musim Imtihan jalan terus.
      const bas = L.birama === 6 ? [[0, rendah, 2.4], [3, kuint, 2.4]] : musim ? [0, 1, 2, 3, 4, 5, 6, 7].map(q => [q, q % 4 === 3 ? kuint : q % 2 ? rendah + 12 : rendah, 0.8]) : pelan ? [[0, rendah, 3.6], [4, kuint, 3.6]] : [[0, rendah, 1.7], [3, kuint, 0.9], [4, rendah, 1.7], [6, kuint, 1.6]];
      for (const [q, m, p] of bas) bunyi('bas', m, mula + q, p, 0.46, 0, 0.05);
      if (L.iring === 'lompat') for (const q of [2, 6, 7]) tengah.forEach(m => bunyi('qanun', m, mula + q, 0.8, q === 7 ? 0.13 : 0.2, 0.38));
      if (L.iring === 'ompah') for (const q of [1, 2, 4, 5]) tengah.forEach(m => bunyi('qanun', m, mula + q, 0.7, 0.17, 0.38));
      if (L.iring === 'petik') { [0, 1, 2, 1, 0, 2, 1, 2].forEach((k, q) => bunyi('qanun', tengah[k], mula + q, 1.2, 0.24, q % 2 ? 0.45 : -0.4, 0.4)); tengah.forEach((m, k) => bunyi('alas', m, mula, 8, 0.075, (k - 1) * 0.5, 0.3)); }
      if (L.iring === 'dengung') { bunyi('alas', dekat(akar, 50), mula, 8, 0.12, -0.2, 0.3); bunyi('alas', dekat(akar + 7, 50), mula, 8, 0.08, 0.25, 0.3); for (const q of [0, 4, 7]) [tengah[0], tengah[2]].forEach(m => bunyi('qanun', m, mula + q, 1.4, q ? 0.13 : 0.2, 0.36, 0.3)); }
      // Tabuhan; birama terakhir tiap fase diberi isian.
      const pola = i === 3 && !pelan ? TABUHAN[L.irama].slice(0, -4) + 'TkTT' : TABUHAN[L.irama], kuat = pelan ? 0.6 : 1;
      [...pola].forEach((p, q) => { if (p === 'D') bunyi('dum', null, mula + q / 2, 1, 0.62 * kuat, 0, 0.06); else if (p === 'T') bunyi('tek', null, mula + q / 2, 1, 0.34 * kuat, 0.2, 0.16); else if (p === 'k') bunyi('tek', null, mula + q / 2, 1, 0.14 * kuat, -0.25, 0.16); });
      for (let q = 0; q < L.birama; q += musim ? 0.5 : 1) if (musim || (fase > 0 && !pelan)) bunyi('riq', null, mula + q, 1, (musim ? 0.17 : 0.09) * (q % 2 ? 1 : 0.6), -0.4, 0.1);
    });
  });
  // Gema ruang: empat tapis sisir per telinga, dijalankan dua putaran supaya ekornya sudah ada sejak detik pertama.
  for (const [o, geser] of [[kiri, 0], [kanan, 23]]) for (const [tunda, balik] of [[1123, 0.76], [1291, 0.74], [1433, 0.72], [1607, 0.7]]) {
    const N = tunda + geser, d = new Float32Array(N); let p = 0, l = 0;
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const y = d[p]; l += (y - l) * 0.55; d[p] = gema[i] + l * balik; if (k) o[i] += y * 0.24; p = p + 1 === N ? 0 : p + 1; }
  }
  // Disamakan kerasnya di semua lagu, lalu puncaknya dilunakkan supaya tidak pecah.
  let j = 0; for (let i = 0; i < n; i++) j += kiri[i] * kiri[i] + kanan[i] * kanan[i];
  const k = 0.15 / Math.sqrt(j / (2 * n)); for (const o of [kiri, kanan]) for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * k);
  return { kiri, kanan, detik: n / LAJU };
};
