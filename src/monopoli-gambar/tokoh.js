/* Karakter Talqeeh Boardgame di bidang 400 × 400, kakinya di y = 394. Kepala besar menoleh ke kiri, mata lebar yang melirik,
   tangan gembul dengan garis tinta tipis. Bedanya di RUPA: pakaian, tutup kepala, lirikan, dan barang bawaannya.
   Dua belas karakter bawaan dicetak ke lembar (scripts/aset-monopoli/); karakter buatan sendiri (tokohSendiri) digambar saat dipakai. */
import { W, TINTA, j, garis, bulat, kotak, taruh, dalam, bintang, pudar } from './alat.js';
import { BENDA } from './benda.js';
import { KULIT, WARNA } from '../monopoli-rupa.js';

const WAJAH = 'M105 120C102 66 146 36 204 36C264 36 302 74 302 128C302 184 260 214 204 214C150 214 112 198 107 160C98 152 98 134 105 120Z';
const WAJAH_HIJAB = 'M112 128C108 86 146 60 200 60C258 60 292 90 292 134C292 184 256 210 204 210C152 210 118 192 113 158C105 150 106 138 112 128Z';

const mata = (x, y, rx, ry, [dx, dy], sipit) => {
  const d = `M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}Z`, p = rx * 0.68, a = x + dx * rx * 0.34, b = y + dy * ry * 0.3;
  return `<g transform="rotate(-5 ${x} ${y})">${j(d, '#ffffff')}${dalam(d, bulat(a, b, p, TINTA, ry * 0.86) + bulat(a - p * 0.4, b - ry * 0.3, p * 0.32, '#ffffff', ry * 0.24))}${sipit ? garis(`M${x - rx - 2} ${y - 1}A${rx + 2} ${ry + 2} 0 0 1 ${x + rx + 2} ${y - 3}`, 6) : ''}</g>`;
};
const MULUT = {
  senyum: () => garis('M156 182C166 193 188 193 200 180', 4.5) + garis('M197 176C201 177 204 180 204 184', 3.5),
  miring: () => garis('M158 186C172 190 188 186 198 176', 4.5) + garis('M195 172C200 173 203 177 203 181', 3.5),
  tawa: () => j('M150 174C166 180 188 179 206 170C206 196 194 206 178 206C162 206 152 194 150 174Z', '#5a1230') + dalam('M150 174C166 180 188 179 206 170C206 196 194 206 178 206C162 206 152 194 150 174Z', bulat(180, 206, 17, '#ff6f61', 11) + kotak(140, 166, 76, 17, 5, '#ffffff', 'transform="rotate(-4 178 176)"')),
  kecil: () => garis('M166 186C173 181 184 181 191 186', 4.5),
};
const muka = ({ lirik = [-0.6, 0.1], alis = 0, mulut = 'senyum', kacamata, putri, janggut }) => {
  const [a, b] = [mata(147, 134, 27, 23, lirik), mata(216, 129, 32, 25, lirik)];
  return bulat(128, 172, 26, pudar('#e5262a', 0.42), 20) + bulat(246, 170, 34, pudar('#e5262a', 0.42), 24)
    + (janggut ? janggut() : '') + a + b + (putri ? garis('M122 126L112 120M125 118L117 109M247 119L258 112M243 112L252 102', 4.5) : '')
    + garis(`M126 ${103 - alis}L158 ${97 + alis}`, 9) + garis(`M194 ${93 + alis}L236 ${89 - alis}`, 9.5)
    + bulat(177, 156, 21, pudar('#e01f24', 0.6), 15) + garis('M166 158C164 152 170 149 174 152M183 151C189 149 193 155 189 159', 3)
    + MULUT[mulut]() + (kacamata ? garis('M112 134A35 32 0 1 1 182 132A35 32 0 1 1 112 134M178 128C181 124 184 124 186 126M186 128A35 34 0 1 1 256 126A35 34 0 1 1 186 128M256 122L296 116', 6.5, '#ffbe1f') : '');
};
const telinga = (k) => bulat(302, 142, 27, k, 30) + garis('M292 134C300 122 316 130 312 142M302 142C306 146 306 152 301 156', 3);
const rambut = () => j('M103 116C96 58 146 24 208 24C274 24 312 68 306 134L290 136C290 118 284 104 276 86C222 62 150 62 103 108Z', TINTA);

const TUTUP = {
  rambut: () => rambut() + j('M103 112C98 60 146 14 208 14C276 14 316 62 306 132C300 108 290 92 272 82C250 92 214 90 196 74C176 92 136 92 103 112Z', TINTA) + garis('M150 44C176 28 214 26 244 36', 6, '#ffffff', 'opacity=".16"'),
  peci: (w = ['#09422c', '#042015']) => rambut() + j('M104 84C98 58 108 24 126 10C172 -4 252 -2 290 16C306 38 310 66 306 92C252 68 164 64 104 84Z', w) + garis('M112 70C166 54 250 56 300 78', 3, '#657b70') + j('M138 16C130 30 126 46 126 62C132 60 140 58 146 57C144 42 148 26 158 12Z', '#748f82', 'opacity=".45"'),
  kopiah: (w = W.putih) => rambut() + j('M102 88C96 38 140 4 206 4C272 4 314 42 308 96C254 72 164 68 102 88Z', w) + garis('M104 84C166 62 252 66 308 92', 11, '#ffffff') + garis('M118 62C172 44 246 48 296 68M136 40C176 26 236 28 276 44', 5, '#e3c782', 'stroke-dasharray="1 13"') + garis('M126 50C174 34 242 38 288 56', 4, '#f4e3bc'),
  imamah: (w = W.merah) => rambut() + j('M136 30C150 -6 262 -8 280 30Z', w) + garis('M208 4C214 -6 226 -4 226 4', 5, '#12201b') + j('M92 92C74 60 100 26 150 22C210 10 276 14 304 34C332 54 332 90 312 108C262 78 158 70 92 92Z', W.putih) + garis('M102 84C120 56 170 40 236 38M124 80C160 58 220 52 282 62M178 74C224 66 276 74 314 98M296 40C306 54 310 66 308 82', 3.4, '#32c990') + j('M300 88C322 98 330 130 322 168C312 162 306 160 298 164C304 134 302 108 292 92Z', W.gading),
};
const hijab = (w, ciput, motif) => ({
  belakang: j('M202 8C118 8 72 64 78 142C82 192 96 210 78 252C124 300 280 300 326 252C306 210 324 192 326 142C330 62 286 8 202 8Z', w),
  depan: j('M112 130C100 62 158 48 206 48C262 48 306 82 296 138C286 92 254 66 202 66C152 66 118 92 112 130Z', ciput),
  juntai: j('M108 188C132 222 272 226 300 180C318 210 316 238 330 256C290 304 246 282 206 318C166 284 112 296 74 256C92 236 92 212 108 188Z', w) + garis('M118 206C146 238 236 244 288 210M150 238C170 262 190 270 206 296M250 236C240 254 224 268 208 278', 3.2, TINTA, 'opacity=".55"') + (motif || '') + bulat(146, 226, 7, W.kuning),
  kilap: garis('M104 84C116 50 146 28 182 22', 7, '#ffffff', 'opacity=".28"'),
});

// Tangan mengepal yang jarinya terlihat dari depan. `x`, `y`: tengah kepalan.
const kepal = (x, y, k, s = 1, r = 0, balik) => taruh([0, 1, 2, 3].map(i => kotak(-27 + [3, 0, 1, 5][i], -31 + i * 15, [50, 54, 53, 46][i], 18, 9, k)).join('') + j('M12 -32C32 -32 40 -10 36 14C34 28 26 34 12 32Z', k) + garis('M-20 -14C-8 -12 6 -13 16 -17M-22 1C-8 3 6 2 18 -2M-20 16C-8 18 4 18 14 14', 2.6) + j('M8 -30C-6 -40 -20 -36 -18 -26C-8 -20 6 -20 18 -22Z', k) + garis('M-17 -26C-8 -20 4 -20 14 -23', 2.4), x, y, balik ? [-s, s] : s, r);
const lengan = (d, w, t = 47) => garis(d, t, w) ;
const manset = (x, y, r, w) => taruh(kotak(-27, -8, 54, 16, 7, w), x, y, 1, r);
const sepatu = (x, w, balik) => taruh(j('M-34 8C-36 -10 -16 -18 4 -18H26C32 -6 32 2 30 8Z', w) + kotak(-34, 4, 66, 7, 3, '#ffffff', 'opacity=".55"'), x, 383, balik ? [-1, 1] : 1);
const BADAN = 'M132 226C152 204 256 204 276 226C300 250 302 306 300 354H106C102 306 108 250 132 226Z', JUBAH = 'M132 226C152 204 256 204 276 226C300 252 312 326 320 378H86C94 326 108 252 132 226Z';
const teduh = (d) => dalam(d, j('M250 190H340V400H262C286 330 280 250 250 190Z', TINTA, 'opacity=".13"'));
const kancing = (y, n, w = '#ffffff') => Array.from({ length: n }, (_, i) => bulat(196, y + i * 24, 4.5, w)).join('');
const batik = (d) => dalam(d, Array.from({ length: 40 }, (_, i) => bintang(84 + (i % 8) * 34 + (Math.floor(i / 8) % 2) * 17, 304 + Math.floor(i / 8) * 21, 10, i % 3 ? '#ffd23e' : '#ff9d50')).join(''));
const kotakkotak = (d) => dalam(d, [0, 1, 2, 3, 4, 5, 6].map(i => kotak(92 + i * 34, 280, 12, 130, 0, '#ffffff', 'opacity=".34"')).join('') + [0, 1, 2, 3].map(i => kotak(60, 306 + i * 24, 280, 9, 0, '#ffd23e', 'opacity=".6"')).join(''));
const SARUNG = 'M106 300H300C308 330 310 356 308 376H98C96 352 98 326 106 300Z';

const celana = (w) => kotak(128, 336, 62, 46, 8, w) + kotak(208, 336, 62, 46, 8, w);
const koko = (w, bawah) => ({ kaki: bawah.sarung ? sepatu(152, W.hitam) + sepatu(248, W.hitam, true) + j(SARUNG, bawah.sarung) + bawah.motif(SARUNG) + garis('M212 304C206 330 208 354 214 374', 3, TINTA, 'opacity=".5"') : sepatu(156, W.hitam) + sepatu(240, W.hitam) + celana(bawah.celana), badan: j(BADAN.replace(/354/g, '320'), w) + teduh(BADAN.replace(/354/g, '320')) + garis('M196 212V312', 3, TINTA, 'opacity=".4"') + kancing(236, 3) + j('M162 212C178 226 214 226 236 210L228 232C212 240 184 240 168 232Z', '#ffffff', 'opacity=".9"') });
const jubah = (w, rompi, dalamnya) => ({ kaki: sepatu(158, W.hitam) + sepatu(246, W.hitam, true), badan: j(JUBAH, dalamnya || w) + (rompi ? j('M132 226C146 210 164 206 176 206C166 262 160 322 160 378H86C94 326 108 252 132 226Z', rompi) + j('M276 226C262 210 244 206 230 206C240 262 246 322 246 378H320C312 326 300 252 276 226Z', rompi) + garis('M176 208C166 262 160 322 160 374M230 208C240 262 246 322 246 374', 5, '#ffd23e') : '') + teduh(JUBAH) + (dalamnya || !rompi ? kancing(238, 3, '#ffd23e') : '') });
const janggut = (w = TINTA) => () => j('M118 176C124 206 160 222 206 222C254 222 294 200 302 148C292 172 268 184 236 184C214 160 154 164 142 186C132 186 124 182 118 176Z', w);

const DUA = (nama, w, m, k, y = 280) => ({ depan: lengan(`M126 246C92 276 100 ${y + 30} 138 ${y + 22}`, w) + lengan(`M284 246C318 276 308 ${y + 30} 262 ${y + 22}`, w) + taruh(BENDA[nama](), 122, y - 62, 0.98) + kepal(134, y + 24, k, 0.94, -6, true) + kepal(268, y + 24, k, 0.94, 6) });
const SATU = (nama, w, m, k, { x = 74, y = 214, s = 0.78, r = 0, bawah = true } = {}) => ({ depan: lengan('M134 246C100 284 66 290 72 262', w) + taruh(taruh(BENDA[nama](), -80, -80), x, y, s, r) + manset(74, 270, -4, m) + kepal(74, 250, k, 0.96, bawah ? 4 : -8, true), samping: lengan('M282 246C332 276 330 316 290 322', w) + kepal(276, 322, k, 0.8, 96) });
const LAMBAI = (w, m, k) => lengan('M282 246C322 268 346 256 346 226', w) + manset(346, 224, 0, m) + taruh(kotak(-8, -52, 15, 40, 7, k) + kotak(-24, -47, 15, 40, 7, k) + kotak(8, -47, 15, 40, 7, k) + kotak(-34, -28, 14, 34, 7, k, 'transform="rotate(-38 -27 -11)"') + kotak(-24, -26, 48, 40, 18, k) + garis('M-8 -14V-30M8 -14V-29M-6 -2C2 4 10 3 16 -3', 2.6), 346, 198);

const RUPA = {
  'nawar-putra': { k: W.kulit, tutup: 'peci', baju: () => koko(W.hijau, { sarung: ['#8a3f2a', '#5d2420'], motif: batik }), bawa: (k) => SATU('kantong', W.hijau, W.kuning, k, { y: 208, s: 0.72 }), muka: { lirik: [-0.8, 0.25], mulut: 'miring', alis: -3 } },
  'nawar-putri': { k: W.kulit, hijab: [W.hijau, '#0b5f3c'], baju: () => jubah(['#2fb873', '#0c7a48'], null), bawa: (k) => SATU('kantong', ['#2fb873', '#0c7a48'], W.kuning, k, { y: 208, s: 0.72 }), muka: { lirik: [-0.8, 0.25], mulut: 'senyum' }, batik: true },
  'bahts-putra': { k: W.kulit, tutup: 'peci', baju: () => koko(W.langit, { celana: W.biru }), bawa: (k) => DUA('buku', W.langit, W.putih, k), muka: { lirik: [-0.2, 0.7], mulut: 'kecil', kacamata: true } },
  'bahts-putri': { k: W.kulit, hijab: [W.langit, '#2b3fae'], baju: () => jubah(W.biru, null), bawa: (k) => DUA('buku', W.biru, W.putih, k), muka: { lirik: [-0.2, 0.7], mulut: 'senyum', kacamata: true } },
  'ramah-putra': { k: W.sawo, tutup: 'kopiah', baju: () => jubah(W.jingga, W.krem, W.jingga), bawa: (k) => SATU('teko', W.jingga, W.krem, k, { y: 206, s: 0.8 }), muka: { lirik: [0.55, 0.1], mulut: 'tawa' }, lambai: [W.jingga, W.krem] },
  'ramah-putri': { k: W.sawo, hijab: [W.jingga, '#a83a10'], baju: () => jubah(W.krem, W.coklat, W.krem), bawa: (k) => SATU('teko', W.krem, W.coklat, k, { y: 206, s: 0.8 }), muka: { lirik: [0.55, 0.1], mulut: 'tawa' }, lambai: [W.krem, W.coklat] },
  'juragan-putra': { k: W.sawo, tutup: 'kopiah', baju: () => jubah(W.putih, ['#d8345a', '#8d1440'], W.putih), bawa: (k) => SATU('kunci', ['#d8345a', '#8d1440'], W.kuning, k, { x: 78, y: 196, s: 0.86, r: -8 }), muka: { lirik: [-0.7, -0.2], mulut: 'miring', alis: 4, janggut: janggut() } },
  'juragan-putri': { k: W.kulit, hijab: [['#e2456a', '#9a1746'], '#5e0c2d'], baju: () => jubah(W.putih, ['#d8345a', '#8d1440'], W.putih), bawa: (k) => SATU('kunci', ['#d8345a', '#8d1440'], W.kuning, k, { x: 78, y: 196, s: 0.86, r: -8 }), muka: { lirik: [-0.7, -0.2], mulut: 'miring', alis: 3 } },
  'ketua-putra': { k: W.kulit, tutup: 'imamah', baju: () => jubah(W.putih, W.hitam, W.putih), bawa: (k) => SATU('toa', W.hitam, W.putih, k, { x: 62, y: 214, s: [-0.84, 0.84] }), muka: { lirik: [-0.7, 0], mulut: 'tawa', alis: 3 } },
  'ketua-putri': { k: W.kulit, hijab: [W.putih, '#a3a78c'], baju: () => jubah(W.hitam, null), bawa: (k) => SATU('toa', W.hitam, W.merah, k, { x: 62, y: 214, s: [-0.84, 0.84] }), muka: { lirik: [-0.7, 0], mulut: 'tawa', alis: 2 } },
  'kesayangan-putra': { k: W.kulit, tutup: 'peci', baju: () => koko(W.toska, { sarung: W.marun, motif: kotakkotak }), bawa: (k) => DUA('paket', W.marun, W.kuning, k, 276), muka: { lirik: [0.6, -0.1], mulut: 'senyum' } },
  'kesayangan-putri': { k: W.kulit, hijab: [W.pink, '#b32a68'], baju: () => jubah(W.marun, null), bawa: (k) => DUA('paket', W.toska, W.kuning, k, 276), muka: { lirik: [0.6, -0.1], mulut: 'senyum' } },
  duktur: { k: W.kulit, tutup: 'imamah', baju: () => jubah(W.putih, W.zamrud, W.putih), bawa: (k) => SATU('kitab', W.zamrud, W.kuning, k, { x: 74, y: 212, s: 0.72 }), muka: { lirik: [-0.5, 0.2], mulut: 'senyum', janggut: janggut('#ffffff') }, lambai: [W.zamrud, W.kuning] },
};
export const TOKOH = Object.keys(RUPA);

/* Karakter buatan sendiri, dari pilihan di monopoli-rupa.js. Barangnya menentukan arah lirikan dan letak tangannya. */
const BAWA = {
  buku: [(w, m, k) => DUA('buku', w, m, k), [-0.2, 0.7]], paket: [(w, m, k) => DUA('paket', w, m, k, 276), [0.6, -0.1]], kitab: [(w, m, k) => SATU('kitab', w, m, k, { x: 74, y: 212, s: 0.72 }), [-0.5, 0.2]], teko: [(w, m, k) => SATU('teko', w, m, k, { y: 206, s: 0.8 }), [0.55, 0.1]],
  kantong: [(w, m, k) => SATU('kantong', w, m, k, { y: 208, s: 0.72 }), [-0.8, 0.25]], kunci: [(w, m, k) => SATU('kunci', w, m, k, { x: 78, y: 196, s: 0.86, r: -8 }), [-0.7, -0.2]], toa: [(w, m, k) => SATU('toa', w, m, k, { x: 62, y: 214, s: [-0.84, 0.84] }), [-0.7, 0]],
};
const gelapkan = (w) => `#${[1, 3, 5].map(i => Math.round(parseInt(w.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, '0')).join('')}`;
const rupaDari = ({ putri, kulit, muka: mulut, kacamata, janggut: jg, kepala, warnaKepala, baju, warnaBaju, bawa }) => {
  const k = KULIT[kulit], w = WARNA[warnaBaju], wk = WARNA[warnaKepala], [pegang, lirik] = BAWA[bawa], m = ['putih', 'krem', 'kuning'].includes(warnaBaju) ? W.zamrud : W.kuning, dalamnya = warnaBaju === 'putih' ? W.krem : W.putih;
  return { k, ...(putri ? { hijab: [wk, gelapkan(wk[1])] } : { tutup: kepala, warnaTutup: wk }), bawa: () => pegang(w, m, k), muka: { lirik, mulut, kacamata, alis: mulut === 'miring' ? 3 : 0, janggut: !putri && jg ? janggut() : undefined },
    baju: () => (baju === 'rompi' ? jubah(dalamnya, w, dalamnya) : baju === 'jubah' || putri ? jubah(w, null) : koko(w, baju === 'sarung' ? { sarung: ['#8a3f2a', '#5d2420'], motif: kotakkotak } : { celana: warnaBaju === 'hitam' ? W.abu : W.hitam })), batik: putri && baju === 'sarung' };
};

const susun = ({ k, tutup, warnaTutup, hijab: h, baju, bawa, muka: m, lambai, batik: bt }) => {
  const b = baju(), t = bawa(k), kerudung = h && hijab(...h);
  const kepala = kerudung ? kerudung.belakang + j(WAJAH_HIJAB, k) + dalam(WAJAH_HIJAB, j('M262 40H320V230H190C250 200 280 120 262 40Z', '#c7331f', 'opacity=".2"')) + muka({ ...m, putri: true }) + kerudung.depan + kerudung.juntai + kerudung.kilap
    : telinga(k) + j(WAJAH, k) + dalam(WAJAH, j('M270 30H330V230H190C262 206 292 120 270 30Z', '#c7331f', 'opacity=".2"')) + muka(m) + TUTUP[tutup](warnaTutup);
  return b.kaki + b.badan + (bt ? batik(JUBAH) : '') + (lambai ? LAMBAI(...lambai, k) : t.samping || '') + kepala + t.depan;
};
/** Gambar utuh satu karakter bawaan, atau karakter buatan sendiri. */
export const tokoh = (nama) => susun(RUPA[nama]);
export const tokohSendiri = (rupa) => susun(rupaDari(rupa));
// Bidang gambar seluruh badan, dan kepala saja untuk foto kecil.
export const KOTAK_BADAN = [-10, -18, 420, 420];
export const KOTAK_MUKA = [70, -14, 268, 268];
