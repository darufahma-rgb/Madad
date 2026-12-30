/* Talqeeh — sambungan ke game "Talqeeh World" (halamannya: src/pages/seribu-menara.jsx).
   Game-nya satu file jadi di public/permainan/seribu-menara.html, dimuat di iframe satu asal. Keduanya bertukar pesan
   lewat postMessage: dari game { source: 'haromi', type, … }, ke game { source: 'talqeeh', type, … }.
   File ini tanpa React supaya bisa diuji langsung (scripts/seribu-menara.test.mjs). */

/* Talqeeh World dikunci sejak 30 Desember 2026: hilang dari semua menu, dan halamannya hanya memberi tahu bahwa game-nya sedang disiapkan.
   Progres pemain tidak disentuh. Membukanya lagi: ubah jadi false (dan hapus redirect /permainan/seribu-menara.html di vercel.json).
   Admin yang sudah masuk di tab yang sama tetap bisa mencobanya. */
export const WORLD_TERKUNCI = true;
export const worldTerbuka = () => { try { return !WORLD_TERKUNCI || !!sessionStorage.getItem('talqee_admin_token'); } catch { return !WORLD_TERKUNCI; } };

export const GAME_URL = '/permainan/seribu-menara.html?embed=1';
export const SAMPUL_URL = '/permainan/seribu-menara-sampul.jpg';
export const RUTE = '/seribu-menara';
export const RUTE_MAIN = '/seribu-menara?main=1';
// Talkhis yang dipasang pemain di game (localStorage). Disisihkan saat akun lain masuk di browser yang sama (src/auth.jsx);
// progresnya punya pemisah akun sendiri (src/game-progres.js).
export const KUNCI_TALKHIS = 'haromi-talkhis';
export const sedangMain = (path) => /^\/seribu-menara\?(?:.*&)?main=1(?:&|$)/.test(String(path || ''));

// Pelajaran yang jadi kasus di dalam game, dengan alamat latihannya di Talqeeh.
export const PELAJARAN = [
  ['Mantiq', '/mantiq'], ["Nisab Arba'", '/mantiq?mode=nisab'], ['Mawaris', '/mawaris'], ['Muqaranah', '/paths/muqaranah'],
  ["'Arudh", '/arudh'], ['Nahwu', '/maddah/nahwu'], ['Sharaf', '/maddah/sharaf'], ['Ulumul Hadits', '/maddah/mustholah-hadits'],
  ["Fiqih Syafi'i", '/maddah/fiqh-madzhabi'], ['Kaidah Fiqih', '/maddah/qawaid-fiqhiyyah'], ['Balaghah', '/maddah/balaghah'],
];

// Fitur yang jadi jurus di dalam game (Raksasa Imtihan) dan bisa dicoba dari layar rekapnya.
export const JURUS = ['/ai-partner', '/ai-partner/live', '/bank-soal', '/bank-talkhis', '/tahriri', '/syafawi'];
// Game boleh meminta pindah halaman, tapi hanya ke alamat di daftar ini.
const JALUR = new Set([...PELAJARAN.map(([, to]) => to), ...JURUS]);
export const jalurLatihan = (path) => (typeof path === 'string' && JALUR.has(path) ? path : null);

// Pesan diterima hanya kalau asalnya sama dengan halaman ini DAN pengirimnya memang iframe game.
// "null" (halaman tanpa asal, misalnya file atau iframe sandbox) ditolak dulu, karena dua "null" akan dianggap sama.
export const pesanGame = (e, { origin, jendela }) => {
  if (!origin || origin === 'null' || e?.origin !== origin) return null;
  if (!jendela || e.source !== jendela) return null;
  const d = e.data;
  return d && typeof d === 'object' && d.source === 'haromi' && typeof d.type === 'string' ? d : null;
};

/* Pesan game yang jadi catatan "pemain berhenti di mana" (window.logFunnelNanti, dihitung di api/_lib/game-funnel.js).
   Hanya nama langkah dari daftar tetap. Latihan yang diulang dari menu tidak dihitung, karena itu bukan pemain baru. */
const LANGKAH = ['lari', 'ngobrol', 'pukul', 'soal', 'paspor', 'sekre', 'ppmi'], KEGIATAN = ['kasus', 'jalanan', 'talaqqi', 'raksasa', 'narik', 'hidup', 'agenda', 'acara'];
export const tahapGame = (d) => {
  if (d.type === 'latihan') {
    if (d.ulang) return [];
    if (d.langkah === 'lewati') return LANGKAH.includes(d.di) ? [`game_lewat_${d.di}`] : [];
    return LANGKAH.includes(d.langkah) || d.langkah === 'selesai' ? [`game_latihan_${d.langkah}`] : [];
  }
  if (d.type === 'start') return ['game_mulai', d.mode === 'bebas' ? 'game_mulai_bebas' : 'game_mulai_utama'];
  if (d.type === 'beres') return KEGIATAN.includes(d.apa) ? ['game_beres', `game_beres_${d.apa}`] : [];
  if (d.type === 'hari') return d.hari >= 2 ? ['game_hari_kedua'] : [];
  return { rapor: ['game_rapor'], akhir: ['game_tamat'], kabur: ['game_kabur'] }[d.type] || [];
};
export const alatGame = ({ ios, sentuh }) => `game_alat_${ios ? 'iphone' : sentuh ? 'hp' : 'laptop'}`;

/* Talkhis yang dibawa dari Bank Talkhis (tombol "Main dari talkhis ini"). Cukup di memori: pindah halamannya lewat hash.
   Judul ditaruh di depan maddah, karena game memotong nama di 60 huruf dan bagian 1 dan 2 harus tetap berbeda. */
let titipan = null, langsung = false;
export const titipTalkhis = ({ maddah, judul, md }) => {
  const isi = String(md || '').trim();
  const nama = [judul, maddah].map(s => String(s || '').trim()).filter(Boolean).join(' · ');
  titipan = isi ? { nama: nama || 'Talkhis', md: isi } : null;
  langsung = !!titipan;
  return titipan;
};
export const ambilTalkhis = () => { const x = titipan; titipan = null; return x; };
// Benar satu kali saja: menutup game sebelum selesai dimuat tidak boleh membukanya lagi.
export const mauLangsungMain = () => { const x = langsung; langsung = false; return x; };

/* Cara membuat game memenuhi layar. 'api': tombol browser biasa. 'geser': iPhone, karena Safari tidak mengizinkan halaman
   masuk layar penuh; bilah alamatnya baru mengecil kalau halamannya digeser ke atas. '' : sudah penuh (dibuka dari ikon di
   Layar Utama) atau browsernya memang tidak bisa. */
export const caraPenuh = ({ api, ios, ikon }) => (ikon ? '' : api ? 'api' : ios ? 'geser' : '');
/* iPhone mendatar: bilah Safari sudah hilang kalau tinggi halaman hampir sama dengan sisi pendek layarnya. */
export const sudahLega = ({ lebar, tinggi, layar }) => lebar > tinggi && tinggi >= Math.min(...layar) - 24;

/* Jarak aman layar menurut game. Kalau isinya diputar 90 derajat searah jarum jam, sisi kiri game ada di atas HP. */
export const amanGame = ({ atas = 0, kanan = 0, bawah = 0, kiri = 0 }, diputar) => (diputar
  ? { l: atas, r: bawah, t: kanan, b: kiri }
  : { l: kiri, r: kanan, t: atas, b: bawah });
