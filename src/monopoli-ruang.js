/* Main bareng online di Talqeeh Boardgame, tanpa layar supaya bisa diuji (scripts/monopoli-ruang.test.mjs). Tampilannya di
   monopoli-ruang.jsx.

   Satu ruang = satu saluran Supabase Realtime bernama kode ruangnya: tidak ada tabel dan tidak ada fungsi server. HP yang sedang
   dapat giliran menghitung langkahnya sendiri, lalu mengirim keadaan papan yang utuh ke yang lain. Tiap keadaan bernomor urut `n`,
   jadi yang ketinggalan cukup mengambil nomor terakhir.

   Urutan pemain di saluran sama untuk semua orang ("kursi"). Di tiap HP urutannya diputar sampai pemilik HP-nya nomor 0 (lokal),
   karena semua layar permainan menganggap pemain nomor 0 itu diri sendiri. Kemajuan belajarnya (bab yang dibaca, soal yang
   keliru) milik masing-masing dan tidak pernah dikirim.

   Pemimpin = kursi paling depan yang sedang tersambung. Tugasnya menjalankan lawan komputer dan melewatkan giliran pemain yang
   terputus. Kalau pemimpinnya pergi, kursi berikutnya langsung menggantikan.

   HP yang terputus melihat semua temannya hilang. Ia tidak boleh mengira dirinya pemimpin lalu jalan sendirian, jadi selama terasing
   ia diam (`beku`), dan sesudah tersambung lagi ia memakai keadaan teman-temannya, berapa pun nomornya. */
import * as M from './monopoli.js';
import { KARTU, SLOT_LIONTIN, adaLiontin, liontinLawan } from './monopoli-liontin.js';
import { DADU_AWAL, adaDadu } from './monopoli-isi-dadu.js';
import { rapikanRupa } from './monopoli-rupa.js';
import { petaAda } from './monopoli-peta.js';
import { KEKELUARGAAN } from './kompetisi-config.js';
import { WARNA_CADANGAN } from './warna-cadangan.js';

export const KURSI_MAKS = 4;
export const DETAK = 8000;                    // tiap HP memberi kabar sekali per sekian ms
export const PUTUS = 25000;                   // tidak ada kabar selama ini = terputus
export const BATAS = { main: 90000, soal: 150000, baca: 240000, belum: 240000 };   // lama paling panjang untuk satu langkah
export const RAGU = 6000;                      // sesudah tersambung lagi, selama ini menunggu keadaan dari yang lain
export const TENGGANG = 20000;                // pemimpin baru turun tangan sesudah lewat batas + tenggang

/* ── Kode dan tautan ── Huruf yang mirip (0/O, 1/I/L) tidak dipakai, karena kodenya juga dibacakan dan diketik. */
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const acakAman = () => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 2 ** 32; };
export const buatKode = (acak = acakAman) => Array.from({ length: 5 }, () => HURUF[Math.floor(acak() * HURUF.length)]).join('');
export const buatId = (acak = acakAman) => Array.from({ length: 12 }, () => HURUF[Math.floor(acak() * HURUF.length)]).join('');
// Boleh kodenya saja, atau seluruh tautan yang ditempel. null kalau bukan kode ruang.
export const rapikanKode = (x) => {
  const s = String(x || ''), m = s.match(/ruang=([a-z0-9]+)/i), k = (m ? m[1] : s).toUpperCase().replace(/[\s-]/g, '');
  return k.length === 5 && [...k].every(h => HURUF.includes(h)) ? k : null;
};
export const tautanRuang = (asal, kode) => `${asal}/#/battle?ruang=${kode}`;

/* ── Data dari HP lain selalu dirapikan dulu ── */
const teks = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
/* Chat: teks biasa satu baris. Tanda pengubah arah tulisan dibuang supaya tidak bisa mengacak baris lain; penyambung huruf (U+200C dan
   U+200D) dibiarkan karena dipakai tulisan Arab dan emoji. */
export const PANJANG_CHAT = 120;
const SIMPAN_CHAT = 60, LAJU_CHAT = { n: 5, ms: 8000 };   // yang diingat, dan paling banyak sekian pesan per sekian ms
export const rapikanChat = (x) => [...teks(x, 1000).replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, PANJANG_CHAT).join('').trim();
export const rapikanNama = (x) => teks(x, 200).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const angka = (x, a, b, cadangan) => (Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : cadangan);
export const rapikanOrang = (x) => {
  if (!x || typeof x.id !== 'string' || !/^[A-Z0-9]{8,16}$/.test(x.id)) return null;
  const sendiri = x.keahlian === 'sendiri', a = x.aturan || {};
  return {
    id: x.id, v: angka(x.v, 0, 1e9, 0), buat: x.buat === true, saat: Number.isFinite(x.saat) ? x.saat : 0, main: teks(x.main, 16) || null, nama: rapikanNama(x.nama) || 'Pemain',
    kode: KEKELUARGAAN.some(k => k.kode === x.kode) ? x.kode : KEKELUARGAAN[0].kode, putri: x.putri === true, keahlian: sendiri || Object.hasOwn(M.KEAHLIAN, x.keahlian || '') ? x.keahlian : M.KEAHLIAN_AWAL,
    ...(sendiri && { rupa: rapikanRupa(x.rupa), kekuatan: (Array.isArray(x.kekuatan) ? x.kekuatan : []).filter(k => Object.hasOwn(M.KEKUATAN, k)).slice(0, M.SLOT) }),
    lv: angka(x.lv, 1, M.LEVEL_MAKS, 1), barang: Object.hasOwn(M.BARANG, x.barang || '') ? x.barang : M.BARANG_AWAL, liontin: [...new Set((Array.isArray(x.liontin) ? x.liontin : []).filter(adaLiontin))].slice(0, SLOT_LIONTIN), dadu: adaDadu(x.dadu) ? x.dadu : DADU_AWAL,
    aturan: { peta: petaAda(a.peta), ronde: Object.hasOwn(M.RONDE, a.ronde || '') ? a.ronde : 'sedang', bot: angka(a.bot, 0, KURSI_MAKS - 1, 0), judul: teks(a.judul, 160) },
  };
};
/* Yang membuat ruang selalu paling depan; sisanya menurut waktu masuknya. Yang paling depan jadi tuan ruangnya. */
export const urutOrang = (daftar) => [...daftar].sort((a, b) => b.buat - a.buat || a.saat - b.saat || (a.id < b.id ? -1 : 1));

/* ── Kursi ──
   Rumah di papan dibedakan dari warnanya, padahal teman main biasanya satu kekeluargaan. Yang warnanya sudah dipakai mendapat warna
   cadangan: kodenya jadi "kpj~2", dan warnaTim (kompetisi-art.jsx) mengenali akhirannya. */
const jarak = (a, b) => { const k = (w) => [1, 3, 5].map(i => parseInt(w.slice(i, i + 2), 16)), x = k(a), y = k(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
const JARAK_AMAN = 90;
export const bedakanWarna = (kode, warnaTim) => {
  const pakai = [];
  return kode.map(k => {
    const jauh = (w) => Math.min(Infinity, ...pakai.map(x => jarak(x, w)));
    let hasil = k, w = warnaTim(k);
    if (jauh(w) < JARAK_AMAN) { const nilai = WARNA_CADANGAN.map(jauh), i = nilai.findIndex(x => x >= JARAK_AMAN), n = i >= 0 ? i : nilai.indexOf(Math.max(...nilai)); hasil = `${k}~${n + 1}`; w = WARNA_CADANGAN[n]; }
    pakai.push(w); return hasil;
  });
};
// Orang di ruang tunggu sebagai pemain, untuk digambar. Yang karakternya sama sudah berbeda baju, sama dengan nanti di papan.
export const tokohOrang = (daftar) => M.setelkan(daftar.map(o => ({ keahlian: o.keahlian, putri: o.putri, rupa: { kode: o.kode, putri: o.putri, sendiri: o.rupa } })));
/* `orang`: hasil urutOrang. → { kursi: [id atau null untuk komputer], pemain }. Lawan komputernya ditulis Komputer, tidak menyamar
   jadi orang. */
export const susunKursi = (orang, bot, warnaTim, acak = Math.random) => {
  const isi = orang.slice(0, KURSI_MAKS), nBot = Math.min(bot, KURSI_MAKS - isi.length), nama = [];
  for (const o of isi) { let n = o.nama; for (let i = 2; nama.some(x => x.toLowerCase() === n.toLowerCase()); i++) n = `${o.nama} ${i}`; nama.push(n); }
  const ahli = Object.keys(M.KEAHLIAN).filter(k => !isi.some(o => o.keahlian === k)).map(k => [acak(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const tim = KEKELUARGAAN.map(k => k.kode).filter(k => !isi.some(o => o.kode === k)).map(k => [acak(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const barang = M.BARANG_BIASA, lv = Math.round(isi.reduce((a, o) => a + o.lv, 0) / isi.length);
  const semua = [
    ...isi.map((o, i) => ({ id: o.id, kode: o.kode, p: { nama: nama[i], jenis: 'orang', keahlian: o.keahlian, lv: o.lv, barang: o.barang, liontin: o.liontin, dadu: o.dadu, rupa: { putri: o.putri, ...(o.keahlian === 'sendiri' && { sendiri: o.rupa }) }, ...(o.keahlian === 'sendiri' && { kekuatan: o.kekuatan }) } })),
    ...Array.from({ length: nBot }, (_, i) => ({ id: null, kode: tim[i], p: { nama: `Komputer ${i + 1}`, jenis: 'bot', keahlian: ahli[i], lv, barang: barang[i % barang.length], liontin: liontinLawan(i), rupa: { putri: i % 2 === 1 } } })),
  ];
  const kode = bedakanWarna(semua.map(x => x.kode), warnaTim);
  return { kursi: semua.map(x => x.id), pemain: semua.map((x, i) => ({ ...x.p, rupa: { kode: kode[i], ...x.p.rupa } })) };
};

/* ── Memutar kursi ── Semua nomor pemain di dalam keadaan permainan digeser `k`. Kemajuan belajar ditinggal. */
const putar = (s, k) => {
  const n = s.pemain.length, f = (i) => (i == null ? i : (((i - k) % n) + n) % n), { belajar, salah, geser, ...x } = s;
  return {
    ...x, giliran: f(s.giliran), duluan: f(s.duluan || 0), pemain: s.pemain.map((_, i) => s.pemain[(i + k + n) % n]),
    milik: Object.fromEntries(Object.entries(s.milik).map(([i, m]) => [i, { ...m, p: f(m.p) }])),
    ...(s.tiba && { tiba: { ...s.tiba, ...(s.tiba.pemilik != null && { pemilik: f(s.tiba.pemilik) }), ...(s.tiba.sasaran != null && { sasaran: f(s.tiba.sasaran) }) } }), ...(s.menang && { menang: { ...s.menang, siapa: f(s.menang.siapa) } }), ...(s.aktif && { aktif: s.aktif.map(a => ({ ...a, siapa: f(a.siapa) })) }), ...(s.nyala && { nyala: s.nyala.map(a => ({ ...a, siapa: f(a.siapa) })) }),
  };
};
// Dari saluran ke HP yang duduk di kursi `k`, dan sebaliknya. `geser` dipakai peringkat() supaya nilai seri urut sama di semua HP.
export const kelokal = (s, k) => { const x = putar(s, k); return { ...x, geser: k, pemain: x.pemain.map((p, i) => (p.jenis === 'bot' ? p : { ...p, jenis: i ? 'jauh' : 'aku' })) }; };
export const kesaluran = (s, k) => { const x = putar(s, -k); return { ...x, pemain: x.pemain.map(p => (p.jenis === 'bot' ? p : { ...p, jenis: 'orang' })) }; };

export const keadaanSah = (s, n) => {
  try {
    const nomor = (i) => Number.isInteger(i) && i >= 0 && i < n;
    return s?.v === 4 && Array.isArray(s.pemain) && s.pemain.length === n && nomor(s.giliran) && nomor(s.duluan ?? 0) && ['lempar', 'tiba', 'selesai'].includes(s.fase) && (s.fase !== 'tiba' || typeof s.tiba?.jenis === 'string') && (s.tiba?.jenis !== 'kejutan' || !!M.KEJUTAN[s.tiba.nomor] || Object.hasOwn(KARTU, s.tiba.sakti || ''))
      && [...(s.nyala || []), ...(s.aktif || [])].every(a => nomor(a?.siapa))
      && Number.isInteger(s.ronde) && Number.isInteger(s.rondeMaks) && s.pemain.every(p => p && typeof p.nama === 'string' && typeof p.rupa?.kode === 'string' && M.karakter(p.keahlian) && M.PETAK[p.pos] && Number.isFinite(p.uang))
      && !!s.milik && Object.entries(s.milik).every(([i, m]) => M.PETAK[i]?.kawasan && nomor(m.p) && m.lantai >= 1 && m.lantai <= M.MARKAZ);
  } catch { return false; }
};

/* ── Materi ── Yang bawaan cukup namanya. Yang lain ikut dikirim, dan di HP temannya hanya dipakai selama permainan itu. */
const BESAR_MAKS = 170000;   // batas satu pesan di Supabase 256 KB
const besar = (x) => new TextEncoder().encode(JSON.stringify(x)).length;
export const kemasMateri = (m) => {
  if (m.bawaan) return { id: m.id, bawaan: true };
  let x = { id: m.id, judul: m.judul, maddah: m.maddah, ringkas: m.ringkas, istilah: m.istilah, kartu: m.kartu, soal: m.soal };
  if (besar(x) > BESAR_MAKS) x = { ...x, kartu: [], soal: x.soal.map(({ examTip, examTipTranslation, ...q }) => q) };
  while (besar(x) > BESAR_MAKS && x.soal.length > 8) x = { ...x, soal: x.soal.slice(0, Math.floor(x.soal.length * 0.8)) };
  return x;
};
const petaTeks = (daftar, medan) => (Array.isArray(daftar) ? daftar : []).slice(0, 200).map(x => Object.fromEntries(medan.map(k => [k, teks(x?.[k], 6000)])));
export const bukaMateri = (x, bawaan) => {
  if (x?.bawaan) return bawaan.find(m => m.id === x.id) || null;
  if (!x || typeof x.id !== 'string') return null;
  const soal = (Array.isArray(x.soal) ? x.soal : []).slice(0, 200).map(q => ({ ...petaTeks([q], ['question', 'questionTranslation', 'explanation', 'hint', 'examTip', 'examTipTranslation', 'type', 'quick'])[0], options: Array.isArray(q?.options) ? q.options.map(o => teks(o, 1500)) : [], answer: q?.answer, level: Number(q?.level) || 2, ...(Number.isInteger(q?.bab) && { bab: q.bab }) }));
  const m = M.materiAi({ id: teks(x.id, 80), judul: x.judul, data: { maddah: x.maddah, summary: petaTeks(x.ringkas, ['heading', 'arabic', 'arabicTranslation', 'body', 'bodyTranslation']).map((r, i) => { const points = petaTeks(x.ringkas[i]?.points, ['nama', 'isi', 'ar', 'arti']); return points.length ? { ...r, points } : r; }), terms: petaTeks(x.istilah, ['term', 'def']), flashcards: petaTeks(x.kartu, ['q', 'a']), quiz: soal } });
  return m.soal.length ? { ...m, pinjam: true } : null;
};

// Mewakili pemain yang terputus: melempar dan membayar saja. Soalnya tidak dijawabkan, jadi catatan belajarnya tetap punyanya sendiri.
export const langkahWakil = (s, acak) => (s.fase === 'lempar' ? M.lempar(s, acak()) : M.lanjut(s));

/* ── Ruang ──
   `saluran({ topik, id, pada })` membuka sambungannya dan mengembalikan { kirim, tandai, segar, tutup }; `pada` = { pesan, hadir,
   status }. `onAwal(game)` dipanggil saat permainan dimulai atau saat HP ini masuk lagi ke permainan yang sedang jalan. */
export class Ruang {
  // Nomor di nama salurannya dinaikkan kalau keadaan papannya atau aturan menangnya tidak lagi sama dengan versi lama, supaya keduanya tidak bertemu.
  constructor({ kode, id, diri, saluran, bawaan, onAwal, kini = Date.now, otomatis = true }) {
    Object.assign(this, { kode, id, bawaan, onAwal, kini, status: 'sambung', orang: [], hadir: [], kabar: {}, game: null, antre: [], hidup: {}, lagi: {}, pamit: {}, apa: 'belum', pendengar: new Set(), sejak: kini(), coba: 0, chat: [], chatKe: 0, chatBelum: 0, dibisukan: new Set(), laju: {} });
    this.diri = rapikanOrang({ ...diri, id, v: 1, main: null });
    this.ch = saluran({ topik: `papan5-${kode}`, id, pada: { pesan: (j, x) => this.pesan(j, x), hadir: (x) => this.saatHadir(x), status: (x) => this.saatStatus(x) } });
    this.ch.tandai(this.diri);
    if (otomatis) this.jam = [setInterval(() => this.detak(), DETAK), setInterval(() => { if (this.game || !this.orang.length) this.ubah(); }, 2000)];
  }
  dengar(f) { this.pendengar.add(f); return () => this.pendengar.delete(f); }
  ubah() { this.versi = (this.versi || 0) + 1; for (const f of this.pendengar) f(this.versi); }
  kirim(jenis, isi) { return this.ch.kirim(jenis, { ...isi, dari: this.id }); }

  /* Ruang tunggu */
  ubahDiri(x) { this.diri = rapikanOrang({ ...this.diri, ...x, id: this.id, v: this.diri.v + 1 }); this.kabar[this.id] = this.diri; this.ch.tandai(this.diri); this.kirim('diri', { orang: this.diri }); this.susun(); }
  saatHadir(daftar) { this.hadir = daftar.map(rapikanOrang).filter(Boolean); this.susun(); if (!this.game && this.orang.some(o => o.main && o.id !== this.id)) this.minta(); }
  // Perubahan kecil dikabarkan lewat pesan supaya langsung kelihatan; tanda hadirnya menyusul. Yang dipakai yang paling baru.
  susun() { this.orang = urutOrang(this.hadir.filter(o => !this.pamit[o.id]).map(o => (this.kabar[o.id]?.v > o.v ? this.kabar[o.id] : o))); this.ubah(); }
  get tuan() { const a = this.orang[0]; return a && (a.buat || this.orang.length > 1) ? a : null; }
  get akuTuan() { return this.tuan?.id === this.id; }
  get penuh() { return !this.game && this.orang.filter(o => !o.main).findIndex(o => o.id === this.id) >= KURSI_MAKS; }
  // Yang bisa ikut kalau permainannya dimulai sekarang: yang sedang di ruang tunggu, bukan yang masih melihat hasil.
  get siap() { return this.orang.filter(o => !o.main).slice(0, KURSI_MAKS); }

  mulai({ s, kursi, materi }) {
    const awal = { g: buatId(), n: 1, oleh: kursi.indexOf(this.id), s, kursi, materi: kemasMateri(materi) };
    this.kirim('awal', awal); this.pasang({ ...awal, materi });
  }
  pasang({ g, n, oleh, s, kursi, materi }) {
    const t = this.kini(); this.game = { g, n, oleh, s, kursi, aku: kursi.indexOf(this.id), materi }; this.antre = []; this.apa = 'belum'; this.coba = 0; this.sejak = t;
    this.hidup = Object.fromEntries(kursi.map((_, i) => [i, t])); this.lagi = Object.fromEntries(kursi.map((_, i) => [i, 'belum'])); for (const id of kursi) delete this.pamit[id];
    this.ubahDiri({ main: g }); this.detak(); this.onAwal?.(this.game);
  }
  usai() { if (!this.game) return; this.game = null; this.antre = []; this.ubahDiri({ main: null }); }

  /* Chat */
  // Pengirimnya dikenali dari ruangnya sendiri, bukan dari isi pesannya. null = bukan orang di ruang ini.
  siapaChat(id) {
    const k = this.game ? this.game.kursi.indexOf(id) : -1, main = k >= 0 && this.game.s.pemain[k]; if (main) return { nama: main.nama, p: main, kode: main.rupa.kode };
    const o = this.orang.find(x => x.id === id) || (id === this.id ? this.diri : null), n = this.siap.findIndex(x => x.id === id); return o && { nama: o.nama, p: n >= 0 ? tokohOrang(this.siap)[n] : tokohOrang([o])[0], kode: o.kode };
  }
  get temanChat() { const ada = new Set([...(this.game?.kursi || []), ...this.orang.map(o => o.id)].filter(id => id && id !== this.id && !this.pamit[id])); return [...ada].map(id => ({ id, nama: this.siapaChat(id)?.nama })).filter(o => o.nama); }
  bolehChat(id) { const t = this.kini(), a = (this.laju[id] || []).filter(x => t - x < LAJU_CHAT.ms), boleh = a.length < LAJU_CHAT.n; this.laju[id] = boleh ? [...a, t] : a; return boleh; }
  catatChat(id, isi) {
    const o = this.siapaChat(id), x = rapikanChat(isi); if (!o || !x) return false; const aku = id === this.id, diam = this.dibisukan.has(id);
    this.chatKe += 1; this.chat = [...this.chat, { ...o, no: this.chatKe, id, teks: x, aku }].slice(-SIMPAN_CHAT); if (!aku && !diam) { this.chatBelum += 1; this.onChat?.(); } this.ubah(); return true;
  }
  // 'terkirim', 'putus', 'cepat' (terlalu beruntun), atau '' kalau isinya kosong.
  kirimChat(isi) {
    const x = rapikanChat(isi); if (!x) return ''; if (this.status !== 'siap') return 'putus'; if (!this.bolehChat(this.id)) return 'cepat';
    if (this.kirim('chat', { teks: x }) === false) return 'putus'; this.catatChat(this.id, x); return 'terkirim';
  }
  bacaChat() { if (this.chatBelum) { this.chatBelum = 0; this.ubah(); } }
  bisukanChat(id) { const b = new Set(this.dibisukan); if (!b.delete(id)) b.add(id); this.dibisukan = b; this.ubah(); }

  /* Selama main */
  get lokal() { return kelokal(this.game.s, this.game.aku); }
  kursiDari(i) { return (i + this.game.aku) % this.game.kursi.length; }   // nomor pemain di layar → kursi
  layarDari(k) { const n = this.game.kursi.length; return (k - this.game.aku + n) % n; }
  hadirKursi(k) { return !!this.game.kursi[k] && (k === this.game.aku || (!this.pamit[this.game.kursi[k]] && this.kini() - (this.hidup[k] || 0) < PUTUS)); }
  terputus(i) { const k = this.kursiDari(i); return !!this.game.kursi[k] && !this.hadirKursi(k); }
  // Semua yang lain diam, padahal servernya belum pernah bilang mereka pergi: berarti yang terputus HP ini sendiri.
  get terasing() {
    if (this.status !== 'siap') return true; const lain = this.game.kursi.map((id, k) => [id, k]).filter(([id, k]) => id && k !== this.game.aku && !this.pamit[id]);
    return lain.length > 0 && lain.every(([id, k]) => !this.hadirKursi(k) && this.hadir.some(o => o.id === id));
  }
  get bimbang() { return this.ragu != null && this.kini() - this.ragu < RAGU; }
  get beku() { return !!this.game && (this.bimbang || this.terasing); }
  bimbangkan() { if (!this.game) return; this.ragu = this.kini(); this.terakhirMinta = null; this.minta(); }
  sedang(i) { return this.lagi[this.kursiDari(i)]; }
  get pemimpin() { return this.game.kursi.findIndex((id, k) => id && this.hadirKursi(k) && (k === this.game.aku ? this.apa : this.lagi[k]) !== 'belum'); }
  get akuPemimpin() { return this.pemimpin === this.game.aku; }
  // Siapa yang harus menjalankan giliran ini: 'aku', 'bot' atau 'wakil' (HP ini yang mewakili), atau '' kalau menunggu orangnya.
  jalankan(s) {
    if (s.fase === 'selesai' || this.antre.length || this.beku) return '';
    const p = s.pemain[s.giliran]; if (p.jenis === 'aku') return 'aku'; if (!this.akuPemimpin) return ''; if (p.jenis === 'bot') return 'bot';
    return this.terputus(s.giliran) || this.kini() - this.sejak > BATAS[this.sedang(s.giliran)] + TENGGANG ? 'wakil' : '';
  }
  get sisaWaktu() { return BATAS[this.apa] - (this.kini() - this.sejak); }
  kabari(apa) { if (!this.game || this.apa === apa) return; this.apa = apa; this.detak(); this.ubah(); }

  langkah(lokal) {
    if (!this.game) return; const { g, aku } = this.game;
    Object.assign(this.game, { n: this.game.n + 1, oleh: aku, s: kesaluran(lokal, aku) }); this.antre = []; this.sejak = this.kini();
    this.kirim('langkah', { g, n: this.game.n, oleh: aku, s: this.game.s });
  }
  // Keadaan berikutnya untuk ditampilkan. Kalau ketinggalan banyak, langsung ke yang terakhir (`lompat`).
  ambil() { if (!this.antre.length) return null; const lompat = this.antre.length > 4 || this.antre.some(x => x.lompat), x = lompat ? this.antre[this.antre.length - 1] : this.antre[0]; this.antre = lompat ? [] : this.antre.slice(1); return { s: kelokal(x.s, this.game.aku), lompat }; }

  detak() {
    this.terakhirDetak = this.kini(); if (this.game && this.bimbang) this.minta(); else if (this.game) this.kirim('detak', { g: this.game.g, k: this.game.aku, n: this.game.n, apa: this.apa });
    else if (this.orang.some(o => o.main && o.id !== this.id)) this.minta();
  }
  minta() { const t = this.kini(); if (t - (this.terakhirMinta ?? -1e9) < 3000) return; this.terakhirMinta = t; this.coba += 1; this.kirim('minta', { n: this.game?.n || 0 }); }
  // Permainannya sudah jalan dan HP ini tidak ikut di dalamnya.
  get ketinggalan() { return !this.game && this.coba >= 3 && this.orang.some(o => o.main); }

  pesan(jenis, x) {
    if (!x || typeof x !== 'object' || x.dari === this.id) return;
    const g = this.game, sama = g && x.g === g.g, k = g ? g.kursi.indexOf(x.dari) : -1;
    if (k >= 0) { this.hidup[k] = this.kini(); if (jenis !== 'pergi') delete this.pamit[x.dari]; }
    if (jenis === 'diri') { const o = rapikanOrang(x.orang); if (o && o.id === x.dari && !(this.kabar[o.id]?.v > o.v)) { delete this.pamit[o.id]; this.kabar[o.id] = o; this.susun(); } }
    else if (jenis === 'pergi') { this.pamit[x.dari] = true; this.susun(); }
    else if (jenis === 'chat') { if (this.siapaChat(x.dari) && this.bolehChat(x.dari)) this.catatChat(x.dari, x.teks); }
    else if (jenis === 'awal') {
      if (x.untuk && x.untuk !== this.id) return; if (g && !x.untuk && g.s.fase !== 'selesai') return;
      const n = Array.isArray(x.kursi) ? x.kursi.length : 0, materi = bukaMateri(x.materi, this.bawaan); if (n < 2 || n > KURSI_MAKS || !x.kursi.includes(this.id) || !materi || !keadaanSah(x.s, n) || !Number.isInteger(x.n)) return;
      if (sama) return this.terima(x, true); this.ragu = null; this.pasang({ g: teks(x.g, 16), n: x.n, oleh: x.oleh, s: x.s, kursi: x.kursi, materi });
    } else if (jenis === 'langkah') { if (sama) this.terima(x); }
    else if (jenis === 'detak') {
      if (!sama || k < 0) return; const dulu = this.lagi[k]; this.lagi[k] = Object.hasOwn(BATAS, x.apa || '') ? x.apa : 'main';
      if (this.beku) return; if (x.n < g.n && (g.aku === g.oleh || this.akuPemimpin)) this.kirimLagi(); else if (x.n > g.n) this.minta();
      if (dulu !== this.lagi[k]) this.ubah();
    } else if (jenis === 'minta') {
      if (!g || k < 0 || this.beku || g.s.fase === 'selesai' && !x.n) return;
      if (g.kursi.findIndex((_, i) => i !== k && this.hadirKursi(i)) === g.aku) this.kirim('awal', { untuk: x.dari, g: g.g, n: g.n, oleh: g.oleh, s: g.s, kursi: g.kursi, materi: kemasMateri(g.materi) });
    } else if (jenis === 'emot' && sama && k >= 0) this.onEmot?.(this.layarDari(k), teks(x.kode, 20));
  }
  kirimLagi() { const t = this.kini(); if (t - (this.terakhirKirim || -1e9) < 1500) return; this.terakhirKirim = t; const { g, n, oleh, s } = this.game; this.kirim('langkah', { g, n, oleh, s }); }
  // Nomor yang sama dari dua HP hanya terjadi kalau dua-duanya sempat merasa jadi pemimpin; yang menang kursi yang lebih depan.
  terima(x, lompat) {
    const g = this.game, paksa = this.bimbang; if (!Number.isInteger(x.n) || !keadaanSah(x.s, g.kursi.length)) return;
    if (paksa) { this.ragu = null; if (x.n === g.n && x.oleh === g.oleh) return this.ubah(); } else if (x.n < g.n || (x.n === g.n && !(x.oleh < g.oleh))) return;
    lompat = lompat || x.n !== g.n + 1; Object.assign(g, { n: x.n, oleh: x.oleh, s: x.s }); this.antre.push({ s: x.s, lompat }); this.sejak = this.kini(); this.ubah();
  }
  emot(kode) { if (this.game) this.kirim('emot', { g: this.game.g, kode }); }

  saatStatus(x) { const lama = this.status; this.status = x; if (x === 'siap' && lama === 'putus') this.bimbangkan(); this.ubah(); }
  // HP-nya baru dibuka lagi. Kalau tadi sempat tertidur, keadaannya mungkin sudah basi.
  segar() { const tidur = this.kini() - (this.terakhirDetak ?? this.kini()); this.ch.segar(); if (tidur > DETAK * 2) this.bimbangkan(); this.detak(); }
  tutup() { this.jam?.forEach(clearInterval); this.kirim('pergi', {}); this.pendengar.clear(); this.onAwal = this.onEmot = this.onChat = null; this.ch.tutup(); }
}

/* Sambungan sungguhan lewat Supabase Realtime. Tanda hadir dibatasi 5 kali per 30 detik per HP, jadi yang beruntun ditahan dulu. */
export const saluranSupabase = (client) => ({ topik, id, pada }) => {
  let ch, usai = false, diri = null, jam = null, terakhir = 0;
  const tandai = () => { jam = null; terakhir = Date.now(); if (ch?.state === 'joined') ch.track(diri); };
  const buka = () => {
    const c = ch = client.channel(topik, { config: { broadcast: { self: false, ack: false }, presence: { key: id } } });
    c.on('broadcast', { event: '*' }, m => { if (c === ch) pada.pesan(m.event, m.payload); }).on('presence', { event: 'sync' }, () => { if (c === ch) pada.hadir(Object.values(c.presenceState()).map(x => x[x.length - 1])); })
      .subscribe(st => { if (usai || c !== ch) return; if (st === 'SUBSCRIBED') { tandai(); pada.status('siap'); } else pada.status('putus'); });
  };
  buka();
  return {
    kirim: (event, payload) => { if (ch.state !== 'joined') return false; ch.send({ type: 'broadcast', event, payload }); return true; },
    tandai: (x) => { diri = x; if (jam) return; const tunggu = 6500 - (Date.now() - terakhir); if (tunggu <= 0) tandai(); else jam = setTimeout(tandai, tunggu); },
    segar: () => { if (['joined', 'joining'].includes(ch.state)) return; const lama = ch; ch = null; client.removeChannel(lama).finally(() => { if (!usai) buka(); }); },
    // Pesan pamitnya diberi waktu sebentar supaya sempat terkirim.
    tutup: () => { usai = true; clearTimeout(jam); const c = ch; setTimeout(() => client.removeChannel(c), 400); },
  };
};
