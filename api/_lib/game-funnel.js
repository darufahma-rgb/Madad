/* Talqeeh World (#/seribu-menara): di langkah mana pemain berhenti.
   Langkahnya dikirim halaman game (src/seribu-menara.js: tahapGame) sebagai event 'visit' dengan detail 'game_…', jadi
   tabel funnel_events tidak perlu diubah. Satu baris per pengunjung per langkah per hari; pengunjung = ID acak browser.
   Tiap jalur di bawah menghitung orang yang SAMA dari langkah ke langkah, jadi selisihnya memang orang yang berhenti. */

const POLA = /^game_[a-z_]{1,25}$/;
const MAKS = 36;

/* Kiriman gabungan dari halaman game. null = bukan kiriman gabungan; [] = isinya tidak sah. */
export const gameDetails = (body) => {
  if (!Array.isArray(body?.details)) return null;
  const isi = [...new Set(body.details)];
  const sah = body.event === 'visit' && isi.length <= MAKS && isi.every(d => typeof d === 'string' && POLA.test(d));
  return sah ? isi : [];
};

/* [id, tulisan, tanda]. Siapa pun yang punya tanda langkah berikutnya dianggap melewati langkah ini juga: satu kiriman
   bisa saja hilang di jalan, dan itu tidak boleh terbaca sebagai pemain yang berhenti. */
const JALUR = [
  ['klik', 'Menekan Main', ['game_klik']],
  ['siap', 'Game selesai dimuat', ['game_siap']],
  ['masuk', 'Masuk dari menu', ['game_latihan_lari']],
  ['mulai', 'Mulai main', ['game_mulai']],
  ['beres', 'Menyelesaikan satu kegiatan', ['game_beres']],
];
const LATIHAN = [
  ['lari', 'Mendarat di bandara', ['game_latihan_lari']],
  ['ngobrol', 'Sampai ke pintu flat', ['game_latihan_ngobrol']],
  ['pukul', 'Selesai ngobrol', ['game_latihan_pukul']],
  ['soal', 'Mengalahkan haromi', ['game_latihan_soal']],
  ['paspor', 'Menjawab soal di konsuler', ['game_latihan_paspor']],
  ['sekre', 'Berkas dan jurusan beres', ['game_latihan_sekre']],
  ['ppmi', 'Kekeluargaan beres', ['game_latihan_ppmi']],
  ['selesai', 'Memilih tipe, hari pertama selesai', ['game_latihan_selesai']],
];
const UTAMA = [
  ['utama', 'Mulai misi utama', ['game_mulai_utama']],
  ['hari', 'Sampai hari kedua', ['game_hari_kedua']],
  ['rapor', 'Menamatkan sepekan', ['game_rapor']],
];
export const KEGIATAN = { kasus: 'Kasus pelajaran', jalanan: 'Misi jalanan', talaqqi: 'Talaqqi', raksasa: 'Raksasa Imtihan', narik: 'Narik tuktuk', hidup: 'Bab cerita', agenda: 'Agenda harian', acara: 'Acara PPMI' };
export const CUKUP = 30;  // di bawah ini satu dua orang saja sudah menggeser persentasenya jauh

const hitungJalur = (orang, jalur) => jalur.map(([id, label], i) => ({
  id, label, n: orang.filter(o => jalur.slice(i).some(([, , tanda]) => tanda.some(d => o.d.has(d)))).length,
}));

/* Langkah yang paling banyak ditinggal, dinilai dari bagiannya, bukan jumlah orangnya. Yang sengaja melewati latihan
   tidak dihitung berhenti. Langkah yang didatangi kurang dari CUKUP orang belum dinilai. */
export const bocorTerbesar = (jalur) => {
  let b = null;
  for (let i = 1; i < jalur.length; i++) {
    const dari = jalur[i - 1], hilang = dari.n - jalur[i].n - (dari.lewat || 0);
    if (dari.n < CUKUP || hilang <= 0) continue;
    const bagian = hilang / dari.n;
    if (!b || bagian > b.bagian) b = { dari: dari.label, ke: jalur[i].label, id: jalur[i].id, hilang, dariN: dari.n, bagian };
  }
  return b;
};

const ringkas = (semua, sampai) => {
  const punya = (d) => semua.filter(o => o.d.has(d)).length;
  const latihan = hitungJalur(semua.filter(o => o.d.has('game_latihan_lari')), LATIHAN)
    .map(l => ({ ...l, lewat: semua.filter(o => o.d.has(`game_lewat_${l.id}`) && !o.d.has('game_latihan_selesai')).length }));
  const jalur = hitungJalur(semua, JALUR);
  // Yang baru datang di hari terakhir periode belum sempat punya "hari lain", jadi tidak ikut dihitung.
  const sempat = semua.filter(o => o.main.size && [...o.main].sort()[0] < sampai);
  return {
    pemain: semua.length, jalur, latihan, utama: hitungJalur(semua.filter(o => UTAMA.some(([, , t]) => o.d.has(t[0]))), UTAMA),
    bocor: { jalur: bocorTerbesar(jalur), latihan: bocorTerbesar(latihan) },
    lima: punya('game_lima_menit'), limaBelas: punya('game_lima_belas_menit'), kabur: punya('game_kabur'), tamat: punya('game_tamat'),
    kegiatan: Object.keys(KEGIATAN).map(k => ({ id: k, label: KEGIATAN[k], n: punya(`game_beres_${k}`) })),
    balik: { n: sempat.filter(o => o.main.size > 1).length, dari: sempat.length },
  };
};

/* rows: baris funnel_events { day, event, detail, visitor } dalam periode; sampai: hari terakhir periode (YYYY-MM-DD).
   Dipecah per alat, karena masalah di satu alat (misalnya iPhone) bisa tertutup rata-ratanya. */
export const gameFunnel = (rows, sampai) => {
  const orang = new Map();
  for (const r of rows || []) {
    if (r.event !== 'visit' || !POLA.test(r.detail || '')) continue;
    let o = orang.get(r.visitor);
    if (!o) orang.set(r.visitor, o = { d: new Set(), main: new Set() });
    o.d.add(r.detail);
    if (r.detail === 'game_siap' && r.day) o.main.add(r.day);
  }
  const semua = [...orang.values()];
  const alat = (a) => ringkas(semua.filter(o => o.d.has(`game_alat_${a}`)), sampai);
  return { cukup: CUKUP, semua: ringkas(semua, sampai), hp: alat('hp'), iphone: alat('iphone'), laptop: alat('laptop') };
};
