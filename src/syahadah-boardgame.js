/* Syahadah Talqeeh Boardgame: gambar PNG 1600x1130 atas nama pemain. Kertas krem dengan nama dan hasilnya di kiri, bidang hijau
   dengan nilai dan karakternya di kanan. Semua yang selesai main dapat syahadah; yang benar minimal 50% dapat predikat, sisanya syahadah keikutsertaan.
   Dites di scripts/syahadah.test.mjs. Syahadah mode duel yang lama ada di syahadah.js. */
import { alamatKartu } from './monopoli-lembar.js';

export const LEBAR = 1600, TINGGI = 1130;
const HIJAU = '#0d8259', TINTA = '#07382a', KUNING = '#ffc531', KREM = '#fff6df', LUNAK = '#f4e6c1', ABU = '#4f665b', ARAB = /[\u0600-\u06FF]/;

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
const BADAN = '500 #px "Rubik", sans-serif', TEBAL = '700 #px "Rubik", sans-serif', JUDUL = '400 #px "Bowlby One", "Rubik", sans-serif', KITAB = '700 #px "Noto Naskh Arabic", Amiri, serif', RUQAA = '700 #px "Aref Ruqaa", "Noto Naskh Arabic", serif';
// Kolom tulisan (kiri) dan bidang hijau (kanan).
export const KIRI = 96, LEBAR_KOLOM = 910;
const BATAS = 1090;

/* `gambar`: { logo, tokoh } dari siapkanGambar(), masing-masing gambar atau kanvas; boleh kosong. `urutan`: peringkat di permainan. */
export const gambarSyahadahPapan = (kanvas, { nama, materi, hasil, benar, jawab, urutan, pemain, tanggal, kode, gambar = {}, t }) => {
  kanvas.width = LEBAR; kanvas.height = TINGGI;
  const g = kanvas.getContext('2d'); if (!g) return false;
  const W = LEBAR_KOLOM, kanan = KIRI + W, tengah = (BATAS + LEBAR) / 2;
  g.fillStyle = KREM; g.fillRect(0, 0, LEBAR, TINGGI); g.fillStyle = HIJAU; g.fillRect(BATAS, 0, LEBAR - BATAS, TINGGI);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';

  if (gambar.logo) { const h = 150; g.drawImage(gambar.logo, KIRI, 78, h * gambar.logo.width / gambar.logo.height, h); }
  g.fillStyle = HIJAU; g.textAlign = 'right'; tulis(g, hasil.nama ? 'شهادة إنجاز' : 'شهادة مشاركة', kanan, 178, 620, 84, RUQAA); g.textAlign = 'left';
  g.fillStyle = TINTA; tulis(g, hasil.nama ? t('SYAHADAH LATIHAN IMTIHAN') : t('SYAHADAH KEIKUTSERTAAN'), KIRI, 306, W, 30, TEBAL);
  g.fillStyle = ABU; tulis(g, t('Diberikan kepada'), KIRI, 350, W, 26, BADAN);
  g.fillStyle = TINTA; tulis(g, nama, KIRI, 450, W, 92, ARAB.test(nama) ? KITAB : JUDUL);
  g.fillStyle = ABU; tulis(g, t('yang telah menyelesaikan latihan imtihan di Talqeeh Boardgame dengan materi'), KIRI, 512, W, 26, BADAN);
  g.fillStyle = TINTA; tulis(g, materi, KIRI, 566, W, 40, ARAB.test(materi) ? KITAB : TEBAL);

  // Predikat dan urutannya.
  const kotak = (x, w, alas, besar, kecil) => {
    g.fillStyle = alas; g.beginPath(); g.roundRect(x, 612, w, 160, 34); g.fill();
    g.fillStyle = TINTA; tulis(g, besar, x + 36, 696, w - 72, 58, JUDUL); tulis(g, kecil, x + 36, 738, w - 72, 26, TEBAL);
  };
  kotak(KIRI, 530, KUNING, hasil.nama || t('Peserta'), t('Talqeeh Boardgame'));
  kotak(KIRI + 550, W - 550, LUNAK, t('Urutan {n}', { n: urutan }), t('dari {n} pemain', { n: pemain }));

  // Hadis menuntut ilmu (Shahih Muslim).
  g.fillStyle = HIJAU; g.direction = 'rtl'; g.textAlign = 'right'; tulis(g, 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', kanan, 866, W, 40, KITAB); g.direction = 'ltr';
  g.fillStyle = ABU; tulis(g, t('HR. Muslim'), kanan, 908, 400, 22, BADAN); g.textAlign = 'left';
  g.fillStyle = TINTA; tulis(g, `${tanggal}   |   ${kode}`, KIRI, 1000, W, 25, TEBAL);
  // Penegasan: ini syahadah latihan dari game, bukan dokumen resmi Universitas Al-Azhar.
  g.fillStyle = ABU; tulis(g, t('Sertifikat latihan dari game Talqeeh Boardgame, bukan ijazah atau sertifikat resmi Universitas Al-Azhar.'), KIRI, 1040, W, 20, BADAN);

  // Nilai, lalu karakternya berdiri di bidang hijau.
  g.textAlign = 'center'; g.fillStyle = KREM; tulis(g, `${hasil.persen}%`, tengah, 236, 420, 150, JUDUL); tulis(g, t('{b} dari {j} soal benar', { b: benar, j: jawab }), tengah, 298, 420, 32, TEBAL);
  if (gambar.tokoh) {
    const o = gambar.tokoh, k = Math.min(470 / o.width, 680 / o.height), w = o.width * k, h = o.height * k;
    g.fillStyle = '#07543b'; g.beginPath(); g.ellipse(tengah, 1024, 190, 34, 0, 0, Math.PI * 2); g.fill(); g.drawImage(o, tengah - w / 2, 1040 - h, w, h);
  }
  return true;
};

const muat = (src) => { const g = new Image(); g.src = src; return g.decode().then(() => g, () => null); };
/* Logo dan karakter pemain, plus huruf-hurufnya. `tokoh`: nama karakter (namaTokoh), atau kanvas karakter buatan sendiri. */
export const siapkanGambar = async (tokoh) => {
  const huruf = ['400 60px "Bowlby One"', '700 40px "Rubik"', '500 40px "Rubik"'].map(f => document.fonts?.load(f)), arab = ['700 60px "Aref Ruqaa"', '700 40px "Noto Naskh Arabic"'].map(f => document.fonts?.load(f, 'شهادة'));
  const [logo, img] = await Promise.all([muat('/assets/talqeeh-hitam.png'), typeof tokoh === 'string' ? muat(alamatKartu(tokoh, 'menang')) : tokoh, Promise.race([Promise.allSettled([...huruf, ...arab]), new Promise(ok => setTimeout(ok, 4000))])]);
  let warna = null;
  if (logo) { warna = document.createElement('canvas'); warna.width = logo.width; warna.height = logo.height; const g = warna.getContext('2d'); g.drawImage(logo, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = TINTA; g.fillRect(0, 0, warna.width, warna.height); }
  return { logo: warna, tokoh: img };
};
