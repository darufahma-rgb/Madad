/* Syahadah Talqeeh Boardgame: gambar PNG 1600x1130 atas nama pemain, dengan tokohnya, logo Talqeeh, dan bingkai bintang segi
   delapan. Semua yang selesai main dapat syahadah; yang benar minimal 50% dapat predikat, sisanya syahadah keikutsertaan.
   Dites di scripts/syahadah.test.mjs. Syahadah mode duel yang lama ada di syahadah.js. */
import { alamat, letakSel } from './monopoli-lembar.js';

export const LEBAR = 1600, TINGGI = 1130;
const HIJAU = '#0f6244', TUA = '#0a3d2b', EMAS = '#c9921a', TERANG = '#ffc322', KREM = '#fffaf0', ABU = '#5d6d65', ARAB = /[\u0600-\u06FF]/;

export const MIN_JAWAB = 6;
const PREDIKAT = [[85, 'Mumtaz', 3], [75, 'Jayyid Jiddan', 3], [65, 'Jayyid', 2], [50, 'Maqbul', 1]];
export const predikat = (benar, jawab) => {
  const persen = jawab ? Math.round(benar / jawab * 100) : 0, p = jawab >= MIN_JAWAB && PREDIKAT.find(([n]) => persen >= n);
  return { persen, nama: p ? p[1] : null, bintang: p ? p[2] : 0 };
};
// Kode tetap: syahadah yang sama selalu berkode sama.
export const kodeSyahadah = (...bahan) => { let h = 2166136261; for (const c of bahan.join('|')) h = Math.imul(h ^ c.codePointAt(0), 16777619); return `TBG-${(h >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(-7)}`; };

const bintang = (g, x, y, r, dalam = 0.765) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * dalam : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const lima = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
// Huruf terbesar yang muat di `maks` px, lalu ditulis.
const tulis = (g, teks, x, y, maks, px, huruf) => { let z = px; do { g.font = huruf.replace('#', z); z -= 2; } while (z > 14 && g.measureText(teks).width > maks); g.fillText(teks, x, y); };
const BADAN = '#px "DM Sans", sans-serif', TEBAL = `700 ${BADAN}`, JUDUL = '700 #px "Poppins", "DM Sans", sans-serif', NAMA = '600 #px "Crimson Pro", Georgia, serif', KITAB = '700 #px "Noto Naskh Arabic", Amiri, serif', RUQAA = '700 #px "Aref Ruqaa", "Noto Naskh Arabic", serif';

/* `gambar`: { logo, tokoh: { img, x, y, w } } dari siapkanGambar(); boleh kosong. `urutan`: peringkat di permainan. */
export const gambarSyahadahPapan = (kanvas, { nama, materi, hasil, benar, jawab, urutan, pemain, tanggal, kode, gambar = {}, t }) => {
  kanvas.width = LEBAR; kanvas.height = TINGGI;
  const g = kanvas.getContext('2d'); if (!g) return false;
  const C = LEBAR / 2, kisi = (x0, y0, x1, y1, u, warna, tebal) => { g.strokeStyle = warna; g.lineWidth = tebal; for (let y = y0; y <= y1; y += u) for (let x = x0; x <= x1; x += u) { bintang(g, x, y, u * 0.36); g.stroke(); } };
  // Bingkai hijau bermotif, kertas krem di dalamnya.
  g.fillStyle = HIJAU; g.fillRect(0, 0, LEBAR, TINGGI); kisi(0, 5, LEBAR, TINGGI, 40, 'rgba(255,195,34,.42)', 1.8);
  g.fillStyle = TERANG; g.beginPath(); g.roundRect(58, 58, LEBAR - 116, TINGGI - 116, 34); g.fill();
  const kertas = g.createLinearGradient(0, 60, 0, TINGGI - 60); kertas.addColorStop(0, KREM); kertas.addColorStop(1, '#fbf6ea'); g.fillStyle = kertas; g.beginPath(); g.roundRect(65, 65, LEBAR - 130, TINGGI - 130, 28); g.fill();
  g.save(); g.beginPath(); g.roundRect(65, 65, LEBAR - 130, TINGGI - 130, 28); g.clip(); kisi(80, 85, LEBAR - 60, TINGGI - 60, 80, 'rgba(12,122,80,.09)', 2); g.restore();
  g.strokeStyle = HIJAU; g.lineWidth = 3; g.strokeRect(92, 92, LEBAR - 184, TINGGI - 184); g.strokeStyle = EMAS; g.lineWidth = 1.5; g.strokeRect(100, 100, LEBAR - 200, TINGGI - 200);
  for (const x of [92, LEBAR - 92]) for (const y of [92, TINGGI - 92]) for (const [r, c] of [[40, KREM], [34, HIJAU], [24, TERANG], [12, HIJAU]]) { bintang(g, x, y, r); g.fillStyle = c; g.fill(); }

  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  if (gambar.logo) { const h = 158, w = h * gambar.logo.width / gambar.logo.height; g.drawImage(gambar.logo, C - w / 2, 122, w, h); }
  g.fillStyle = HIJAU; tulis(g, hasil.nama ? 'شهادة إنجاز' : 'شهادة مشاركة', C, 362, 900, 72, RUQAA);
  g.fillStyle = EMAS; tulis(g, hasil.nama ? t('SYAHADAH LATIHAN IMTIHAN') : t('SYAHADAH KEIKUTSERTAAN'), C, 414, 900, 32, JUDUL);
  g.fillStyle = ABU; tulis(g, t('Diberikan kepada'), C, 466, 900, 25, BADAN);
  g.fillStyle = TUA; tulis(g, nama, C, 556, 1120, 92, ARAB.test(nama) ? KITAB : NAMA);
  g.strokeStyle = EMAS; g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(C + s * 34, 592); g.lineTo(C + s * 400, 592); g.stroke(); } bintang(g, C, 592, 15); g.fillStyle = EMAS; g.fill();
  g.fillStyle = ABU; tulis(g, t('yang telah menyelesaikan latihan imtihan di Talqeeh Boardgame dengan materi'), C, 640, 1080, 25, BADAN);
  g.fillStyle = TUA; tulis(g, materi, C, 690, 1000, 38, ARAB.test(materi) ? KITAB : TEBAL);

  // Tiga angka hasilnya.
  const kotak = (x, w, besar, kecil, utama) => {
    g.fillStyle = utama ? HIJAU : '#ffffff'; g.beginPath(); g.roundRect(x - w / 2, 726, w, 122, 22); g.fill(); g.strokeStyle = utama ? TERANG : '#f5e5c0'; g.lineWidth = utama ? 5 : 3; g.stroke();
    g.fillStyle = utama ? '#fbd56f' : TUA; tulis(g, besar, x, 786, w - 40, 48, JUDUL);
    if (utama && hasil.bintang) { for (let i = 0; i < 3; i++) { lima(g, x + (i - 1) * 42, 818, 17); g.fillStyle = i < hasil.bintang ? TERANG : 'rgba(255,255,255,.22)'; g.fill(); } } else { g.fillStyle = utama ? '#ffffff' : ABU; tulis(g, kecil, x, 826, w - 34, 24, BADAN); }
  };
  kotak(C - 304, 236, `${hasil.persen}%`, t('{b} dari {j} soal benar', { b: benar, j: jawab }));
  kotak(C, 340, hasil.nama || t('Peserta'), t('Talqeeh Boardgame'), true);
  kotak(C + 304, 236, t('Urutan {n}', { n: urutan }), t('dari {n} pemain', { n: pemain }));

  // Hadis menuntut ilmu (Shahih Muslim).
  g.fillStyle = HIJAU; g.direction = 'rtl'; tulis(g, 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', C, 908, 860, 33, KITAB); g.direction = 'ltr';
  g.fillStyle = ABU; tulis(g, t('HR. Muslim'), C, 942, 400, 20, BADAN);
  g.fillStyle = TUA; tulis(g, `${tanggal}   |   ${kode}`, C, 982, 860, 22, TEBAL);
  // Penegasan: ini syahadah latihan dari game, bukan dokumen resmi Universitas Al-Azhar.
  g.fillStyle = ABU; tulis(g, t('Sertifikat latihan dari game Talqeeh Boardgame, bukan ijazah atau sertifikat resmi Universitas Al-Azhar.'), C, 1012, 1000, 18, BADAN);

  // Tokoh pemain di kiri, stempel Talqeeh di kanan.
  if (gambar.tokoh) { const { img, x, y, w } = gambar.tokoh; g.fillStyle = 'rgba(6,40,28,.16)'; g.beginPath(); g.ellipse(256, 984, 92, 17, 0, 0, Math.PI * 2); g.fill(); g.drawImage(img, x, y, w, w, 116, 716, 280, 280); }
  const sx = LEBAR - 256, sy = 888; for (const [r, c] of [[112, EMAS], [105, KREM], [100, HIJAU], [80, TERANG], [76, TUA]]) { bintang(g, sx, sy, r, 0.86); g.fillStyle = c; g.fill(); }
  g.fillStyle = '#ffffff'; tulis(g, 'تلقيح', sx, sy - 6, 112, 46, RUQAA); g.fillStyle = '#fbd56f'; tulis(g, 'TALQEEH', sx, sy + 42, 110, 22, JUDUL);
  return true;
};

const muat = (src) => { const g = new Image(); g.src = src; return g.decode().then(() => g, () => null); };
/* Logo hijau dan tokoh pemain, plus huruf-hurufnya. `tokoh`: nama gambar di lembar tokoh, atau kanvas karakter buatan sendiri. */
export const siapkanGambar = async (tokoh) => {
  const sendiri = typeof tokoh !== 'string', [x, y, w] = sendiri ? [0, 0, tokoh.width] : letakSel('tokoh', tokoh);
  const huruf = ['700 40px "Poppins"', '600 60px "Crimson Pro"', '700 40px "DM Sans"', '400 40px "DM Sans"'].map(f => document.fonts?.load(f)), arab = ['700 60px "Aref Ruqaa"', '700 40px "Noto Naskh Arabic"'].map(f => document.fonts?.load(f, 'شهادة'));
  const [logo, img] = await Promise.all([muat('/assets/talqeeh-hitam.png'), sendiri ? tokoh : muat(alamat('tokoh')), Promise.race([Promise.allSettled([...huruf, ...arab]), new Promise(ok => setTimeout(ok, 4000))])]);
  let hijau = null;
  if (logo) { hijau = document.createElement('canvas'); hijau.width = logo.width; hijau.height = logo.height; const g = hijau.getContext('2d'); g.drawImage(logo, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = HIJAU; g.fillRect(0, 0, hijau.width, hijau.height); }
  return { logo: hijau, tokoh: img && { img, x, y, w } };
};
