/* Syahadah Talqeeh Boardgame: gambar PNG 1600x1130 atas nama pemain. Selembar kertas berpola khatam di atas hijau: nama dan hasilnya
   di kiri, nilai dan karakternya di dalam lengkung mihrab di kanan. Pola dan bayangannya memakai lapisan multiply dengan warna
   turunan dari bidang di bawahnya (monopoli-pola.js), jadi tidak ada bayangan abu-abu. Semua yang selesai main dapat syahadah; yang benar minimal 50% dapat predikat, sisanya syahadah keikutsertaan.
   Dites di scripts/syahadah.test.mjs. Syahadah mode duel yang lama ada di syahadah.js. */
import { alamatKartu } from './monopoli-lembar.js';
import { SILUET, bintang, khatam, turunan } from './monopoli-pola.js';

export const LEBAR = 1600, TINGGI = 1130;
const HIJAU = '#0d8259', TINTA = '#07382a', KUNING = '#ffc531', KREM = '#fff4d8', ABU = '#4f665b', ARAB = /[\u0600-\u06FF]/;

export const MIN_JAWAB = 6;
const PREDIKAT = [[85, 'Mumtaz', 3], [75, 'Jayyid Jiddan', 3], [65, 'Jayyid', 2], [50, 'Maqbul', 1]];
export const predikat = (benar, jawab) => {
  const persen = jawab ? Math.round(benar / jawab * 100) : 0, p = jawab >= MIN_JAWAB && PREDIKAT.find(([n]) => persen >= n);
  return { persen, nama: p ? p[1] : null, bintang: p ? p[2] : 0 };
};
// Kode tetap: syahadah yang sama selalu berkode sama.
export const kodeSyahadah = (...bahan) => { let h = 2166136261; for (const c of bahan.join('|')) h = Math.imul(h ^ c.codePointAt(0), 16777619); return `TBG-${(h >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(-7)}`; };

// Huruf terbesar yang muat di `maks` px, lalu ditulis.
const tulis = (g, teks, x, y, maks, px, huruf) => { let z = px; do { g.font = huruf.replace('#', z); z -= 2; } while (z > 14 && g.measureText(teks).width > maks); g.fillText(teks, x, y); };
const BADAN = '500 #px "Rubik", sans-serif', TEBAL = '700 #px "Rubik", sans-serif', JUDUL = '400 #px "Lilita One", "Rubik", sans-serif', KITAB = '700 #px "Noto Naskh Arabic", Amiri, serif', RUQAA = '700 #px "Aref Ruqaa", "Noto Naskh Arabic", serif';
// Kolom tulisan (kiri) dan bidang hijau (kanan).
export const KIRI = 104, LEBAR_KOLOM = 890;

// Di luar browser (tes) tidak ada Path2D; gambarnya dilewati, tulisannya tetap.
const jalur = (d) => (typeof Path2D === 'undefined' ? null : new Path2D(d));
// Lengkung mihrab: tegak di bawah, lancip di atas.
const mihrab = (x, y, w, h, r = 26) => { const c = x + w / 2, b = y + h, s = y + w * 0.56; return `M${x} ${s}C${x} ${s - w * 0.3} ${c - w * 0.2} ${y + w * 0.13} ${c} ${y}C${c + w * 0.2} ${y + w * 0.13} ${x + w} ${s - w * 0.3} ${x + w} ${s}V${b - r}q0 ${r} ${-r} ${r}H${x + r}q${-r} 0 ${-r} ${-r}z`; };
const MIHRAB = [1078, 70, 420, 972], ALAS = 1010;

/* `gambar`: { logo, tokoh } dari siapkanGambar(), masing-masing gambar atau kanvas; boleh kosong. `urutan`: peringkat di permainan. */
export const gambarSyahadahPapan = (kanvas, { nama, materi, hasil, benar, jawab, urutan, pemain, tanggal, kode, gambar = {}, t }) => {
  kanvas.width = LEBAR; kanvas.height = TINGGI;
  const g = kanvas.getContext('2d'); if (!g) return false;
  const W = LEBAR_KOLOM, kanan = KIRI + W, [mx, my, mw, mh] = MIHRAB, tengah = mx + mw / 2;
  const isi = (d, warna, pekat = 1) => { const p = jalur(d); if (!p) return; g.globalAlpha = pekat; g.fillStyle = warna; g.fill(p); g.globalAlpha = 1; };
  const garis = (d, warna, tebal, pekat = 1) => { const p = jalur(d); if (!p) return; g.globalAlpha = pekat; g.strokeStyle = warna; g.lineWidth = tebal; g.lineJoin = 'round'; g.stroke(p); g.globalAlpha = 1; };
  // `kerja` digambar sebagai lapisan multiply, dan hanya di dalam bentuk `d` kalau diisi.
  const kali = (kerja, d) => { g.save(); const p = d && jalur(d); if (p) g.clip(p); g.globalCompositeOperation = 'multiply'; kerja(); g.restore(); };
  const geser = (x, y, kerja) => { g.save(); g.translate(x, y); kerja(); g.restore(); };
  const kotakD = (x, y, w, h, r) => `M${x + r} ${y}h${w - r * 2}q${r} 0 ${r} ${r}v${h - r * 2}q0 ${r} ${-r} ${r}h${-(w - r * 2)}q${-r} 0 ${-r} ${-r}v${-(h - r * 2)}q0 ${-r} ${r} ${-r}z`;
  // Ubin khatam di seluruh kotak; `pekat(x, y)`: sekuat apa di titik itu.
  const pola = (x0, y0, w, h, s, warna, pekat) => { for (let y = y0; y < y0 + h + s; y += s) for (let x = x0; x < x0 + w + s; x += s) { const a = pekat(x, y); if (a < 0.02) continue; garis(khatam(x, y, s / 2), warna, 2.5, a); isi(khatam(x, y, s * 0.24), warna, a * 0.55); } };
  // Bintang besar berlapis yang terpotong tepi.
  const mawar = (x, y, R, warna, a) => { for (const k of [1, 0.8, 0.6, 0.4]) isi(khatam(x, y, R * k), warna, a); garis(khatam(x, y, R * 0.9), warna, 4, a * 1.6); garis(khatam(x, y, R * 0.5), warna, 4, a * 1.6); };
  // Tulisan dengan bayangan rata sewarna turunannya.
  const timbul = (teks, x, y, maks, px, huruf, warna, bayang, jauh = 6) => { kali(() => geser(jauh * 0.6, jauh, () => { g.fillStyle = bayang; tulis(g, teks, x, y, maks, px, huruf); })); g.fillStyle = warna; tulis(g, teks, x, y, maks, px, huruf); };
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';

  // Alas hijau berpola, lalu kertasnya.
  const kertas = kotakD(36, 32, LEBAR - 72, TINGGI - 76, 34), pinggir = kotakD(56, 52, LEBAR - 112, TINGGI - 116, 22);
  g.fillStyle = HIJAU; g.fillRect(0, 0, LEBAR, TINGGI); kali(() => pola(0, 0, LEBAR, TINGGI, 76, turunan(HIJAU, 0.5), () => 0.8)); kali(() => geser(0, 14, () => isi(kertas, turunan(HIJAU, 0.8)))); isi(kertas, KREM);
  // Polanya paling jelas di pinggir dan menghilang di belakang tulisan.
  kali(() => {
    const halus = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
    mawar(36, TINGGI - 44, 330, turunan(KREM, 0.9), 0.2); mawar(1010, 32, 300, turunan(KREM, 0.9), 0.2);
    pola(36, 32, LEBAR - 72, TINGGI - 76, 92, turunan(KREM, 2.4), (x, y) => 0.16 + 0.55 * halus((Math.hypot((x - 560) / 620, (y - 560) / 560) - 0.72) / 0.5));
  }, kertas);
  garis(kertas, TINTA, 6); garis(pinggir, turunan(KREM, 3.2), 3, 0.75);

  /* Mihrab: bayangannya turunan warna kertas, isinya sinar, pola, dan siluet Kairo, semuanya turunan hijaunya. */
  const luar = mihrab(mx, my, mw, mh), dalam = mihrab(mx + 20, my + 27, mw - 40, mh - 47, 14);
  kali(() => { geser(20, 22, () => isi(luar, turunan(KREM, 2.6), 0.9)); }, kertas); isi(luar, HIJAU);
  kali(() => {
    const pusat = 640; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; isi(`M${tengah} ${pusat}L${tengah + Math.cos(a) * 900} ${pusat + Math.sin(a) * 900}L${tengah + Math.cos(a + 0.157) * 900} ${pusat + Math.sin(a + 0.157) * 900}z`, turunan(HIJAU, -0.8), 0.9); }
    pola(mx, my, mw, 560, 70, turunan(HIJAU, -0.45), (x, y) => 0.95 * Math.max(0, 1 - (y - my) / 600));
    [[0, 1.3, -0.82, 1075], [1, 1.35, -0.72, 285]].forEach(([n, k, tua, x], i) => geser(tengah, 880 + i * 62, () => { g.scale(k, k); g.translate(-x, 0); isi(SILUET.kairo[n], turunan(HIJAU, tua)); isi('M0 -1h1600v400h-1600z', turunan(HIJAU, tua)); }));
  }, luar);
  garis(dalam, turunan(KUNING, 0.6), 8); geser(0, -3, () => garis(dalam, KUNING, 5)); garis(luar, TINTA, 6);
  // Bintang di puncaknya.
  kali(() => geser(4, 7, () => isi(khatam(tengah, my + 4, 30), turunan(KREM, 2.6)))); isi(khatam(tengah, my + 4, 30), KUNING); garis(khatam(tengah, my + 4, 30), TINTA, 5); isi(khatam(tengah, my + 4, 11), turunan(KUNING, 0.8));

  // Kepala: logo dan judul Arabnya.
  if (gambar.logo) { const h = 142; g.drawImage(gambar.logo, KIRI, 84, h * gambar.logo.width / gambar.logo.height, h); }
  g.textAlign = 'right'; timbul(hasil.nama ? 'شهادة إنجاز' : 'شهادة مشاركة', kanan, 188, 620, 98, RUQAA, HIJAU, turunan(KREM, 2.4), 7); g.textAlign = 'left';
  // Pita miring.
  const pitaTeks = hasil.nama ? t('SYAHADAH LATIHAN IMTIHAN') : t('SYAHADAH KEIKUTSERTAAN'); g.font = TEBAL.replace('#', 27); const pw = Math.min(W, (g.measureText(pitaTeks).width || 400) + 62), pita = `M${KIRI + 12} 262h${pw}l-14 54h${-pw}z`;
  kali(() => geser(5, 9, () => isi(pita, turunan(KREM, 2.6)))); isi(pita, HIJAU); garis(pita, TINTA, 4); g.fillStyle = KREM; tulis(g, pitaTeks, KIRI + 32, 299, W - 62, 27, TEBAL);
  g.fillStyle = ABU; tulis(g, t('Diberikan kepada'), KIRI, 364, W, 26, BADAN);
  // Namanya di atas sapuan stabilo.
  const hurufNama = ARAB.test(nama) ? KITAB : JUDUL; let z = 100; do { g.font = hurufNama.replace('#', z); z -= 2; } while (z > 14 && g.measureText(nama).width > W); const nw = g.measureText(nama).width || 400;
  kali(() => { isi(`M${KIRI - 8} 446C${KIRI + nw * 0.3} 432 ${KIRI + nw * 0.7} 452 ${KIRI + nw + 12} 436L${KIRI + nw + 4} 470C${KIRI + nw * 0.6} 484 ${KIRI + nw * 0.3} 462 ${KIRI - 2} 478z`, KUNING, 0.9); }); timbul(nama, KIRI, 464, W, 100, hurufNama, TINTA, turunan(KREM, 2.2), 6);
  g.fillStyle = ABU; tulis(g, t('yang telah menyelesaikan latihan imtihan di Talqeeh Boardgame dengan materi'), KIRI, 524, W, 25, BADAN);
  g.fillStyle = TINTA; tulis(g, materi, KIRI, 577, W, 40, ARAB.test(materi) ? KITAB : TEBAL);

  // Predikat dan urutannya: dua karcis, berpola dan berbayang turunan warnanya sendiri.
  const karcis = (x, w, alas, besar, kecil, banyak) => {
    const y = 614, h = 152, c = 17, d = `M${x + 20} ${y}h${w - 40}q20 0 20 20v${h / 2 - 20 - c}a${c} ${c} 0 0 0 0 ${c * 2}v${h / 2 - 20 - c}q0 20 -20 20h${-(w - 40)}q-20 0 -20 -20v${-(h / 2 - 20 - c)}a${c} ${c} 0 0 0 0 ${-c * 2}v${-(h / 2 - 20 - c)}q0 -20 20 -20z`;
    kali(() => geser(8, 15, () => isi(d, turunan(KREM, 2.6)))); geser(0, 9, () => { isi(d, turunan(alas, 0.9)); garis(d, TINTA, 5); }); isi(d, alas);
    kali(() => { mawar(x + w - 84, y + h / 2, 96, turunan(alas, 0.32), 0.3); pola(x, y, w, h, 58, turunan(alas, 0.8), (px) => 0.5 * Math.max(0, (px - x) / w - 0.25)); }, d); garis(d, TINTA, 5);
    const sisa = w - 84 - (banyak == null ? 0 : 168); g.fillStyle = TINTA; tulis(g, besar, x + 42, y + 82, sisa, 60, JUDUL); tulis(g, kecil, x + 42, y + 121, sisa, 25, TEBAL);
    if (banyak != null) for (let i = 0; i < 3; i++) { const s = bintang(x + w - 158 + i * 52, y + h / 2 + (i === 1 ? -8 : 4), i === 1 ? 31 : 25, i === 1 ? 14 : 11, 5, -Math.PI / 2); geser(0, 5, () => { isi(s, TINTA); garis(s, TINTA, 6); }); isi(s, i < banyak ? '#fff' : turunan(alas, 0.7)); garis(s, TINTA, 4); }
  };
  karcis(KIRI, 520, KUNING, hasil.nama || t('Peserta'), t('Talqeeh Boardgame'), hasil.nama ? hasil.bintang : null);
  karcis(KIRI + 544, W - 544, '#a9e3c1', t('Urutan {n}', { n: urutan }), t('dari {n} pemain', { n: pemain }));

  // Hadis menuntut ilmu (Shahih Muslim).
  g.fillStyle = HIJAU; g.direction = 'rtl'; g.textAlign = 'right'; tulis(g, 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', kanan, 866, W, 40, KITAB); g.direction = 'ltr';
  g.fillStyle = ABU; tulis(g, t('HR. Muslim'), kanan, 906, 400, 22, BADAN); g.textAlign = 'left';
  g.fillStyle = TINTA; tulis(g, `${tanggal}   |   ${kode}`, KIRI, 984, W, 25, TEBAL);
  // Penegasan: ini syahadah latihan dari game, bukan dokumen resmi Universitas Al-Azhar.
  g.fillStyle = ABU; tulis(g, t('Sertifikat latihan dari game Talqeeh Boardgame, bukan ijazah atau sertifikat resmi Universitas Al-Azhar.'), KIRI, 1022, W, 20, BADAN);

  // Nilai, lalu karakternya berdiri di mihrabnya.
  g.textAlign = 'center'; timbul(`${hasil.persen}%`, tengah, 330, 330, 146, JUDUL, KREM, turunan(HIJAU, 0.9), 11);
  const nilai = t('{b} dari {j} soal benar', { b: benar, j: jawab }), label = kotakD(tengah - 158, 354, 316, 50, 14); isi(label, turunan(HIJAU, 0.75)); g.fillStyle = KREM; tulis(g, nilai, tengah, 388, 284, 26, TEBAL);
  if (gambar.tokoh) {
    const o = gambar.tokoh, k = Math.min(500 / o.width, 610 / o.height), w = o.width * k, h = o.height * k;
    kali(() => { for (const [a, b, p] of [[178, 30, 0.45], [138, 21, 0.8]]) { g.globalAlpha = p; g.fillStyle = turunan(HIJAU, -0.5); g.beginPath(); g.ellipse(tengah + 6, ALAS - 12, a, b, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }, dalam);
    g.drawImage(o, tengah - w / 2, ALAS - h, w, h);
  }
  return true;
};

const muat = (src) => { const g = new Image(); g.src = src; return g.decode().then(() => g, () => null); };
/* Logo dan karakter pemain, plus huruf-hurufnya. `tokoh`: nama karakter (namaTokoh), atau kanvas karakter buatan sendiri. */
export const siapkanGambar = async (tokoh) => {
  const huruf = ['400 60px "Lilita One"', '700 40px "Rubik"', '500 40px "Rubik"'].map(f => document.fonts?.load(f)), arab = ['700 60px "Aref Ruqaa"', '700 40px "Noto Naskh Arabic"'].map(f => document.fonts?.load(f, 'شهادة'));
  const [logo, img] = await Promise.all([muat('/assets/talqeeh-hitam.png'), typeof tokoh === 'string' ? muat(alamatKartu(tokoh, 'menang')) : tokoh, Promise.race([Promise.allSettled([...huruf, ...arab]), new Promise(ok => setTimeout(ok, 4000))])]);
  let warna = null;
  if (logo) { warna = document.createElement('canvas'); warna.width = logo.width; warna.height = logo.height; const g = warna.getContext('2d'); g.drawImage(logo, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = TINTA; g.fillRect(0, 0, warna.width, warna.height); }
  return { logo: warna, tokoh: img };
};
