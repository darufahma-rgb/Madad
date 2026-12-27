/* Alat gambar Talqeeh Boardgame. Semua karakter, bangunan, dan ikon digambar dari kode sebagai SVG: bidang rata, gradien halus
   dua warna, bintik cetak tipis, garis tinta hanya sebagai aksen. Warna diberikan sebagai satu warna atau pasangan [terang, gelap]. */
export const TINTA = '#12201b';
export const W = {
  kulit: ['#ffb384', '#ee7b4d'], sawo: ['#f39a66', '#d96a40'], hitam: ['#33453f', '#101d18'], zamrud: ['#1d9b67', '#0a5a3c'], daun: ['#5fcf9d', '#1f9a6c'], gading: ['#fff3d6', '#e6c98a'], marun: ['#d95f58', '#8f2436'],
  putih: ['#ffffff', '#e8e4d2'], kuning: ['#ffd84a', '#f7a90c'], jingga: ['#ffa552', '#f26a1f'], merah: ['#ff7557', '#dd3130'], pink: ['#ffb0d0', '#f0629c'], hijau: ['#3ccb7f', '#0f8a50'],
  toska: ['#4fdccb', '#149a9c'], biru: ['#5a9df0', '#2560b8'], langit: ['#8fd0ff', '#4f97f5'], krem: ['#fff4e0', '#f6d5ab'], pasir: ['#ffd38f', '#f0a052'], coklat: ['#b4663f', '#7c3a29'], abu: ['#c3c6b4', '#8a907f'],
};
let defs = new Map();
const nama = (k, isi) => { if (!defs.has(k)) defs.set(k, isi(`d${defs.size}`)); return `url(#d${[...defs.keys()].indexOf(k)})`; };
export const gradien = (a, b, arah = 'v') => nama(`${a}${b}${arah}`, id => { const [x1, y1, x2, y2] = { v: [0.35, 0, 0.6, 1], h: [0, 0.4, 1, 0.6], n: [1, 0.4, 0, 0.6] }[arah]; return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; });
export const pudar = (w, kuat = 0.6) => nama(`p${w}${kuat}`, id => `<radialGradient id="${id}"><stop stop-color="${w}" stop-opacity="${kuat}"/><stop offset="1" stop-color="${w}" stop-opacity="0"/></radialGradient>`);
export const potong = (d) => nama(`c${d}`, id => `<clipPath id="${id}"><path d="${d}"/></clipPath>`);
export const isi = (w, arah) => (Array.isArray(w) ? gradien(w[0], w[1], arah) : w);
export const j = (d, w, lain = '') => `<path d="${d}" fill="${isi(w)}" ${lain}/>`;
export const garis = (d, t = 3, w = TINTA, lain = '') => `<path d="${d}" fill="none" stroke="${isi(w)}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round" ${lain}/>`;
export const bulat = (x, y, r, w, ry = r, lain = '') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${isi(w)}" ${lain}/>`;
export const kotak = (x, y, w, h, r, warna, lain = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${isi(warna)}" ${lain}/>`;
export const taruh = (gambar, x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${Array.isArray(s) ? s.join(' ') : s})">${gambar}</g>`;
export const dalam = (d, gambar) => `<g clip-path="${potong(d)}">${gambar}</g>`;
export const bintang = (x, y, r, w, n = 8, dalamnya = 0.765) => j(`M${Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * dalamnya : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}Z`, w);

/* ── Bangunan ── x ke kanan depan, y ke kiri depan, z ke atas. Sisi kiri kena cahaya, sisi kanan teduh. Bahan: [atas, kiri, kanan]. */
export const B = {
  krem: ['#fff8ea', '#ffe6c4', '#f4b88a'], putih: ['#ffffff', '#fbf5e6', '#dccfa8'], pasir: ['#ffe9b4', '#ffcd78', '#ee9446'], jingga: ['#ffc689', '#ff9d50', '#e2632c'], zamrud: ['#63cfa0', '#1f9a6c', '#0c6a48'], gading: ['#fff3d2', '#f0d79a', '#cfa455'],
  hijau: ['#4fd08c', '#1f9655', '#157544'], pink: ['#ffd3e4', '#ffa3c6', '#ea6699'], biru: ['#a8d4ff', '#5a9df0', '#2a66c0'], kuning: ['#ffee9e', '#ffd23e', '#f39a12'], langit: ['#c5efff', '#6ecbff', '#2f8df0'], coklat: ['#d98d5c', '#b4663f', '#7c3a29'], tanah: ['#d9f59a', '#ffcf86', '#e58d4c'], rumput: ['#9be27a', '#ffc987', '#e08a4a'], batu: ['#f1ecdc', '#cfc8b0', '#a09a80'], bata: ['#ffb48c', '#f2764a', '#c44a30'],
};
export const KACA = '#17413f', NYALA = ['#ffe27a', '#ffb52c'];
const A = 15.6, D = 9.6, T = 17.4;   // piksel per satuan: mendatar, ke depan, ke atas
export const titik = (x, y, z = 0) => [(500 + (x - y) * A).toFixed(1), (800 + (x + y) * D - z * T).toFixed(1)];
const bidang = (t, w) => j(`M${t.map(p => titik(...p).join(' ')).join('L')}Z`, w);
const tua = (w, k = 0.12) => `#${[1, 3, 5].map(i => Math.round(parseInt(w.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')}`;
export const kubus = (x, y, z, w, d, h, [a, b, c]) => bidang([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], [b, tua(b, 0.07)]) + bidang([[x + w, y + d, z], [x + w, y, z], [x + w, y, z + h], [x + w, y + d, z + h]], [c, tua(c)]) + bidang([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], a);
// Menggambar rata di sisi kiri atau kanan bangunan; u mendatar, v ke atas, dalam satuan bangunan.
export const kiri = (x, y, z, gambar) => { const [a, b] = titik(x, y, z); return `<g transform="matrix(${A} ${D} 0 ${-T} ${a} ${b})">${gambar}</g>`; };
export const kanan = (x, y, z, gambar) => { const [a, b] = titik(x, y, z); return `<g transform="matrix(${A} ${-D} 0 ${-T} ${a} ${b})">${gambar}</g>`; };
export const jendela = (u, v, w, h, c = KACA) => `<rect x="${u}" y="${v}" width="${w}" height="${h}" rx=".12" fill="${c}"/>`;
export const lengkung = (u, v, w, h, c = KACA) => `<path d="M${u} ${v}H${u + w}V${v + h - w * 0.62}Q${u + w} ${v + h - w * 0.2} ${u + w / 2} ${v + h}Q${u} ${v + h - w * 0.2} ${u} ${v + h - w * 0.62}Z" fill="${c}"/>`;
export const deret = (nu, nv, u, v, du, dv, f) => Array.from({ length: nu * nv }, (_, i) => f(u + (i % nu) * du, v + Math.floor(i / nu) * dv, i)).join('');
const EL = [A * Math.SQRT2, D * Math.SQRT2];
export const elips = (x, y, z, r, w) => { const [a, b] = titik(x, y, z); return bulat(a, b, r * EL[0], w, r * EL[1]); };
export const tabung = (x, y, z, r, h, [a, b, c], r2 = r) => { const [px, py] = titik(x, y, z).map(Number), [, qy] = titik(x, y, z + h).map(Number), k = r * EL[0], l = r * EL[1], m = r2 * EL[0], n = r2 * EL[1]; return j(`M${px - k} ${py}A${k} ${l} 0 0 0 ${px + k} ${py}L${px + m} ${qy}H${px - m}Z`, gradien(b, c, 'h')) + (r2 ? bulat(px, qy, m, a, n) : ''); };
export const pucuk = (x, y, z, r, h, w) => { const [px, py] = titik(x, y, z).map(Number), k = r * EL[0], l = r * EL[1]; return j(`M${px - k} ${py}A${k} ${l} 0 0 0 ${px + k} ${py}L${px} ${py - h * T}Z`, gradien(w[0], w[1], 'h')); };
export const kubah = (x, y, z, r, h, w, hias = true) => {
  const [px, py] = titik(x, y, z).map(Number), k = r * EL[0], l = r * EL[1], t = h * T;
  return j(`M${px - k} ${py}A${k} ${l} 0 0 0 ${px + k} ${py}C${px + k * 1.2} ${py - t * 0.5} ${px + k * 0.5} ${py - t * 0.82} ${px} ${py - t}C${px - k * 0.5} ${py - t * 0.82} ${px - k * 1.2} ${py - t * 0.5} ${px - k} ${py}Z`, gradien(w[0], w[1], 'h')) + j(`M${px - k * 0.72} ${py - t * 0.18}C${px - k * 0.8} ${py - t * 0.48} ${px - k * 0.44} ${py - t * 0.72} ${px - k * 0.16} ${py - t * 0.84}C${px - k * 0.36} ${py - t * 0.6} ${px - k * 0.52} ${py - t * 0.4} ${px - k * 0.44} ${py - t * 0.1}Z`, '#ffffff', 'opacity=".34"')
    + (hias ? garis(`M${px} ${py - t}V${py - t - 13}`, 5, '#f7a90c') + garis(`M${px + 5} ${py - t - 27}A8 8 0 1 0 ${px + 5} ${py - t - 13}`, 5, '#f7a90c') : '');
};
export const semak = (x, y, r = 1) => { const [a, b] = titik(x, y).map(Number), s = r * 13; return bulat(a - s * 0.8, b - s * 0.5, s * 0.8, W.hijau) + bulat(a + s * 0.8, b - s * 0.45, s * 0.72, W.hijau) + bulat(a, b - s, s, ['#6ee39a', '#1f9e5c']); };
export const kurma = (x, y, h = 7, s = 1) => {
  const [a, b] = titik(x, y).map(Number), t = h * T, cx = a + 10 * s, cy = b - t, daun = (sudut, p, w) => taruh(j(`M0 0C${p * 0.3} ${-p * 0.42} ${p * 0.8} ${-p * 0.36} ${p} ${p * 0.16}C${p * 0.76} ${-p * 0.08} ${p * 0.5} ${-p * 0.08} 0 ${p * 0.1}Z`, w), cx, cy, 1, sudut), kaca = (p, w) => taruh(j(`M0 0C${-p * 0.3} ${-p * 0.42} ${-p * 0.8} ${-p * 0.36} ${-p} ${p * 0.16}C${-p * 0.76} ${-p * 0.08} ${-p * 0.5} ${-p * 0.08} 0 ${p * 0.1}Z`, w[0]), cx, cy, 1, w[1]);
  const m = 52 * s, G1 = ['#4fd586', '#17955a'], G2 = ['#2fae68', '#0b6f47'];
  return j(`M${a - 8 * s} ${b}Q${a - 6 * s} ${b - t * 0.5} ${cx - 5 * s} ${cy}H${cx + 5 * s}Q${a + 9 * s} ${b - t * 0.5} ${a + 9 * s} ${b}Z`, W.coklat) + [0.25, 0.45, 0.65].map(u => garis(`M${a - 5 * s + 8 * u * s} ${b - t * u}q${7 * s} ${5 * s} ${13 * s} 0`, 2.4 * s, '#5e2a20')).join('')
    + daun(38, m, G2) + kaca(m, [G2, -38]) + daun(8, m * 1.05, G1) + kaca(m * 1.05, [G1, -8]) + daun(-34, m * 0.9, G2) + kaca(m * 0.9, [G2, 34]) + daun(-62, m * 0.72, G1) + bulat(cx - 8 * s, cy + 8 * s, 6 * s, W.jingga) + bulat(cx + 6 * s, cy + 9 * s, 6 * s, W.jingga) + bulat(cx, cy + 3 * s, 7 * s, G1);
};
export const alas = (x, y, w, d, bahan = B.rumput, h = 0.7) => kubus(x, y, -h, w, d, h, bahan);

/** SVG utuh dari `buat()`. `k`: [x, y, lebar, tinggi] bidang gambarnya. */
export const svg = (buat, k) => {
  defs = new Map(); const g = buat(), d = [...defs.values()].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k.join(' ')}" width="${k[2]}" height="${k[3]}"><defs>${d}<filter id="butir" x="-.15" y="-.15" width="1.3" height="1.3" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .22 0 0 0 0 .02 0 0 0 0 .34 .42 .42 0 0 -.37" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in" result="c"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="c"/></feMerge></filter></defs><g filter="url(#butir)">${g}</g></svg>`;
};
