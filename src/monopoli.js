/* Talqeeh Boardgame (halaman /battle, src/pages/monopoli.jsx): aturan permainan tanpa React dan tanpa DOM supaya bisa diuji
   langsung (scripts/monopoli.test.mjs).

   TANPA DADU, disengaja: banyak ulama (termasuk mu'tamad Syafi'iyyah) melarang permainan dadu, sedangkan pemainnya mahasiswa
   Azhar. Langkah ditentukan soal yang dijawab: makin sulit soalnya, makin jauh jalannya. Jangan diganti dadu atau roda putar.

   Giliran: pilih satu dari tiga kartu soal → jawab. Benar: maju sejauh kartunya dan boleh buka rumah belajar. Salah: maju
   satu petak saja dan belum boleh membuka. Singgah di rumah belajar orang lain membayar biaya mampir.

   Pohon Talqeeh milik bersama: tumbuh satu tahap tiap ada yang menjawab benar. Di tahap kelima pohonnya berbuah, dan yang
   jawabannya membuat pohon berbuah memanen PANEN. Sesudah itu tumbuh lagi dari awal. */

// Semua angka dalam LE, dekat dengan harga sungguhan di Kairo akhir 2026 (penjelasannya di monopoli-uang.js).
export const MODAL = 25000;
export const BONUS_PUTARAN = 5000;   // kiriman orang tua
export const LANTAI_MAKS = 3;
export const PANEN = 2500;
export const RONDE = { singkat: 8, sedang: 12, panjang: 18 };

const lahan = (nama, kawasan, harga, gambar) => ({ jenis: 'lahan', nama, kawasan, harga, gambar });
export const PETAK = [
  { jenis: 'mulai', nama: 'Mulai', gambar: 'mulai' },
  lahan('Darrasah', 'azhar', 3000, 'flat'),
  lahan("Bu'uts", 'azhar', 3000, 'kampus'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan('Husein', 'azhar', 4000, 'menara'),
  lahan('Bawabah', 'asyir', 5000, 'flat'),
  { jenis: 'kitab', nama: 'Maktabah', gambar: 'kitab', harga: 500 },
  lahan('Suq Sayyarat', 'asyir', 5000, 'pasar'),
  { jenis: 'kejutan', nama: 'Kejutan', gambar: 'kejutan' },
  lahan('Mutsallats', 'asyir', 6000, 'flat'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan("Hay Sabi'", 'nasr', 7000, 'flat'),
  { jenis: 'ahwah', nama: 'Ahwah', gambar: 'ahwah' },
  lahan("Rab'ah", 'nasr', 7000, 'flat'),
  lahan('Wisma Nusantara', 'nasr', 8000, 'wisma'),
  { jenis: 'kejutan', nama: 'Kejutan', gambar: 'kejutan' },
  lahan('Sungai Nil', 'nil', 9000, 'nil'),
  lahan('KBRI Kairo', 'nil', 9000, 'kbri'),
  { jenis: 'syuun', nama: "Syu'un", gambar: 'syuun' },
  lahan('Piramida Giza', 'nil', 10000, 'piramida'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan('Kuliah Banin', 'kampus', 11000, 'kampus'),
  lahan('Kuliah Banat', 'kampus', 11000, 'kampus'),
  lahan("Jami' Al-Azhar", 'kampus', 12000, 'kubah'),
];
export const KAWASAN = {
  azhar: { nama: 'Darrasah dan Husein', warna: '#c2622d' },
  asyir: { nama: "Hay 'Asyir", warna: '#3f8fd6' },
  nasr: { nama: 'Madinat Nasr', warna: '#d9609b' },
  nil: { nama: 'Nil dan Giza', warna: '#e0a526' },
  kampus: { nama: 'Al-Azhar', warna: '#1a9e68' },
};

// Urutannya tetap (tidak diundi): tiap kali ada yang singgah di Kejutan, kartu berikutnya yang terbuka.
export const KEJUTAN = [
  { gambar: 'beasiswa', teks: 'Beasiswa cair, alhamdulillah. Traktir anak rumah koshari dulu.', uang: 5000 },
  { gambar: 'iuran', teks: 'Iuran rumah bulan ini: listrik, gas, dan internet.', uang: -600 },
  { gambar: 'catatan', teks: 'Senior kekeluargaan ngasih talkhisannya.', bantuan: 1 },
  { gambar: 'macet', teks: 'Tramco penuh terus, terpaksa naik taksi ke kuliah.', uang: -200 },
  { gambar: 'menang', teks: 'Menang lomba antar kekeluargaan.', uang: 3000 },
  { gambar: 'izin', teks: 'Waktunya perpanjang iqamah.', uang: -1500 },
  { gambar: 'rendang', teks: 'Titipan rendang dari rumah sampai, sebagian laku di grup.', uang: 1200 },
  { gambar: 'laptop', teks: 'Laptop ngadat menjelang imtihan, masuk servis.', uang: -2500 },
];
export const HADIAH_KARTU = 1000;

/* Tiga kartu soal per giliran. Jaraknya bergilir dengan pola tetap, jadi bisa dipikirkan, bukan ditebak. */
export const JARAK = [[1, 3, 5], [2, 4, 6], [1, 4, 6], [2, 3, 5]];
export const kartuSoal = (s) => JARAK[(s.ronde + s.giliran) % JARAK.length].map((langkah, i) => ({ tingkat: i + 1, langkah }));

export const mulai = ({ materi, pemain, rondeMaks = RONDE.sedang, peta = 'kairo' }) => ({
  v: 2, materi, peta, ronde: 1, rondeMaks, giliran: 0, fase: 'pilih', milik: {}, kejutan: 0, kartu: 0, jalan: null, tiba: null,
  pemain: pemain.map(p => ({ nama: p.nama, rupa: p.rupa, jenis: p.jenis, uang: MODAL, pos: 0, antre: false, bantuan: 1, keluar: false, benar: 0, jawab: 0 })),
});

/* Tahap pohon 0..5 dihitung dari jumlah jawaban benar semua pemain, jadi tidak perlu disimpan sendiri dan simpanan lama tetap
   cocok. Tahap 5 bertahan sampai jawaban benar berikutnya. */
export const TAHAP_BUAH = 5;
export const tahapPohon = (s) => { const n = s.pemain.reduce((a, p) => a + (p.benar || 0), 0); return n ? (n - 1) % TAHAP_BUAH + 1 : 0; };

const salin = (s) => ({ ...s, pemain: s.pemain.map(p => ({ ...p })), milik: { ...s.milik } });
export const lengkap = (s, kawasan, siapa) => PETAK.every((p, i) => p.kawasan !== kawasan || s.milik[i]?.p === siapa);
export const biayaMampir = (s, i) => {
  const m = s.milik[i];
  if (!m) return 0;
  const dasar = PETAK[i].harga * 0.3 * [1, 2, 3.2][m.lantai - 1] * (lengkap(s, PETAK[i].kawasan, m.p) ? 2 : 1);
  return Math.round(dasar / 50) * 50;
};
export const biayaLantai = (i) => Math.round(PETAK[i].harga * 0.6 / 50) * 50;
const nilaiPetak = (i, m) => PETAK[i].harga + biayaLantai(i) * (m.lantai - 1);
export const kekayaan = (s, siapa) => (s.pemain[siapa].keluar ? 0
  : s.pemain[siapa].uang + Object.entries(s.milik).reduce((n, [i, m]) => (m.p === siapa ? n + nilaiPetak(+i, m) : n), 0));
export const peringkat = (s) => s.pemain.map((_, i) => i)
  .sort((a, b) => kekayaan(s, b) - kekayaan(s, a) || s.pemain[b].benar - s.pemain[a].benar || a - b);

/* Uang kurang: rumah belajar yang paling murah ditutup dulu dan kembali separuh nilainya. Masih kurang juga → keluar. */
const bayar = (s, siapa, jumlah, ke = null) => {
  const p = s.pemain[siapa], tutup = [];
  while (p.uang < jumlah) {
    const punya = Object.entries(s.milik).filter(([, m]) => m.p === siapa).sort((a, b) => nilaiPetak(+a[0], a[1]) - nilaiPetak(+b[0], b[1]));
    if (!punya.length) break;
    const [i, m] = punya[0];
    p.uang += Math.floor(nilaiPetak(+i, m) / 2);
    delete s.milik[i]; tutup.push(+i);
  }
  const dibayar = Math.min(p.uang, jumlah);
  p.uang -= dibayar;
  if (ke != null) s.pemain[ke].uang += dibayar;
  if (dibayar < jumlah) p.keluar = true;
  return { dibayar, tutup, bangkrut: p.keluar };
};

/* Jawaban atas kartu yang dipilih. Pion dipindah di sini; `jalan` dipakai layar untuk menganimasikan langkahnya. */
export const jawab = (lama, kartu, benar) => {
  if (lama.fase !== 'pilih') return lama;
  const s = salin(lama), p = s.pemain[s.giliran];
  p.jawab += 1; if (benar) p.benar += 1;
  const langkah = benar ? kartu.langkah : p.antre ? 0 : 1;
  const dari = p.pos, ke = (dari + langkah) % PETAK.length;
  if (langkah) p.antre = false;
  p.pos = ke;
  const lewatMulai = dari + langkah >= PETAK.length, panen = benar && tahapPohon(s) === TAHAP_BUAH;
  if (lewatMulai) p.uang += BONUS_PUTARAN;
  if (panen) p.uang += PANEN;
  const tiba = langkah ? singgah(s, ke, benar) : { jenis: 'antre' };   // singgah() mengubah s, jadi dihitung sebelum s disalin
  return { ...s, fase: 'tiba', jalan: { dari, langkah, benar, lewatMulai, panen }, tiba };
};

const singgah = (s, i, benar) => {
  const siapa = s.giliran, p = s.pemain[siapa], petak = PETAK[i], m = s.milik[i];
  if (petak.jenis === 'lahan') {
    if (!m) return { jenis: 'kosong', petak: i, harga: petak.harga, boleh: benar && p.uang >= petak.harga, sebab: !benar ? 'salah' : p.uang < petak.harga ? 'uang' : null };
    if (m.p === siapa) {
      const biaya = biayaLantai(i), penuh = m.lantai >= LANTAI_MAKS;
      return { jenis: 'punyaku', petak: i, harga: biaya, boleh: benar && !penuh && p.uang >= biaya, sebab: penuh ? 'penuh' : !benar ? 'salah' : p.uang < biaya ? 'uang' : null };
    }
    const biaya = biayaMampir(s, i);
    return { jenis: 'mampir', petak: i, pemilik: m.p, harga: biaya, ...bayar(s, siapa, biaya, m.p) };
  }
  if (petak.jenis === 'kartu') { p.uang += HADIAH_KARTU; s.kartu += 1; return { jenis: 'kartu', petak: i, nomor: s.kartu - 1, uang: HADIAH_KARTU }; }
  if (petak.jenis === 'kejutan') {
    const nomor = s.kejutan % KEJUTAN.length, k = KEJUTAN[nomor];
    s.kejutan += 1;
    if (k.bantuan) p.bantuan += k.bantuan;
    const akibat = k.uang < 0 ? bayar(s, siapa, -k.uang) : {};
    if (k.uang > 0) p.uang += k.uang;
    return { jenis: 'kejutan', petak: i, nomor, uang: k.uang || 0, ...akibat };
  }
  if (petak.jenis === 'kitab') return { jenis: 'kitab', petak: i, harga: petak.harga, boleh: p.uang >= petak.harga, sebab: p.uang < petak.harga ? 'uang' : null };
  if (petak.jenis === 'ahwah') { p.bantuan += 1; return { jenis: 'ahwah', petak: i }; }
  if (petak.jenis === 'syuun') { p.antre = true; return { jenis: 'syuun', petak: i }; }
  return { jenis: 'mulai', petak: i };
};

// Tombol utama di petak: buka rumah belajar, tambah lantai, atau beli diktat.
export const ambil = (lama) => {
  const t = lama.tiba;
  if (lama.fase !== 'tiba' || !t?.boleh || t.selesai) return lama;
  const s = salin(lama), p = s.pemain[s.giliran];
  p.uang -= t.harga;
  if (t.jenis === 'kosong') s.milik[t.petak] = { p: s.giliran, lantai: 1 };
  if (t.jenis === 'punyaku') s.milik[t.petak] = { p: s.giliran, lantai: s.milik[t.petak].lantai + 1 };
  if (t.jenis === 'kitab') p.bantuan += 1;
  return { ...s, tiba: { ...t, boleh: false, selesai: true } };
};

export const pakaiBantuan = (lama) => {
  if (lama.fase !== 'pilih' || lama.pemain[lama.giliran].bantuan < 1) return lama;
  const s = salin(lama); s.pemain[s.giliran].bantuan -= 1; return s;
};

export const lanjut = (lama) => {
  if (lama.fase !== 'tiba') return lama;
  const s = { ...salin(lama), jalan: null, tiba: null, fase: 'pilih' };
  for (let i = 0; i < s.pemain.length; i++) if (s.pemain[i].keluar) for (const k of Object.keys(s.milik)) if (s.milik[k].p === i) delete s.milik[k];
  const sisa = s.pemain.filter(p => !p.keluar);
  if (sisa.length < 2 || !sisa.some(p => p.jenis !== 'bot')) return { ...s, fase: 'selesai' };
  do {
    s.giliran += 1;
    if (s.giliran >= s.pemain.length) { s.giliran = 0; s.ronde += 1; }
  } while (s.pemain[s.giliran].keluar);
  return s.ronde > s.rondeMaks ? { ...s, ronde: s.rondeMaks, fase: 'selesai' } : s;
};

/* ── Lawan komputer ── */
export const PELUANG_BOT = [0.82, 0.62, 0.42];   // peluang benar per tingkat soal
const nilaiSinggah = (s, i, benar) => {
  const p = PETAK[i], m = s.milik[i], u = s.pemain[s.giliran].uang;
  if (p.jenis === 'lahan') {
    if (!m) return benar && u >= p.harga + 2000 ? p.harga * 0.6 : 0;
    if (m.p === s.giliran) return benar && m.lantai < LANTAI_MAKS && u >= biayaLantai(i) + 3000 ? p.harga * 0.5 : 250;
    return -biayaMampir(s, i);
  }
  return { kartu: HADIAH_KARTU, kejutan: 700, ahwah: 500, kitab: 250, syuun: -2250, mulai: 500 }[p.jenis];
};
export const pilihBot = (s) => {
  const pos = s.pemain[s.giliran].pos, n = PETAK.length;
  const skor = (k) => PELUANG_BOT[k.tingkat - 1] * (nilaiSinggah(s, (pos + k.langkah) % n, true) + (pos + k.langkah >= n ? BONUS_PUTARAN : 0))
    + (1 - PELUANG_BOT[k.tingkat - 1]) * nilaiSinggah(s, (pos + 1) % n, false);
  return kartuSoal(s).reduce((a, b) => (skor(b) > skor(a) ? b : a));
};
export const botAmbil = (s) => !!s.tiba?.boleh && s.tiba.jenis !== 'kitab' && s.pemain[s.giliran].uang - s.tiba.harga >= 2000;

/* ── Soal: yang pernah salah muncul lagi ──
   ingat = { [nomor soal]: { k: kotak 0..3, t: urutan terakhir ditanyakan } }, disimpan per materi antar permainan.
   Salah → kotak 0 dan muncul lagi setelah JEDA_ULANG soal lain. Benar → naik satu kotak. Kotak 2 ke atas = dikuasai. */
export const JEDA_ULANG = 3;
export const kelompokTingkat = (q) => Math.min(3, Math.max(1, Math.round(Number(q?.level) || 2)));   // level 3 dan 4 = Sulit
const urutan = (ingat) => Math.max(0, ...Object.values(ingat || {}).map(x => x.t || 0));

export const pilihSoal = (soal, ingat, tingkat, acak = Math.random) => {
  const kini = urutan(ingat) + 1;
  const calon = soal.map((q, i) => {
    const r = ingat?.[i], jarak = r ? kini - r.t : Infinity;
    let nilai = Math.abs(kelompokTingkat(q) - tingkat) * -100;
    if (!r) nilai += 50;
    else if (r.k === 0) nilai += jarak > JEDA_ULANG ? 70 : -400;
    else nilai += Math.min(jarak, 60) - r.k * 25 - (jarak <= JEDA_ULANG ? 400 : 0);
    return { i, nilai: nilai + acak() * 8 };
  });
  return calon.reduce((a, b) => (b.nilai > a.nilai ? b : a)).i;
};
export const catatSoal = (ingat, i, benar) => ({
  ...ingat, [i]: { k: benar ? Math.min(3, (ingat?.[i]?.k ?? 0) + (ingat?.[i] ? 1 : 2)) : 0, t: urutan(ingat) + 1 },
});
export const dikuasai = (soal, ingat) => soal.filter((_, i) => (ingat?.[i]?.k ?? 0) >= 2).length;

export const acakPilihan = (q, acak = Math.random) => {
  if (q.type === 'tf') return q;
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) };
};
export const buangDua = (q, acak = Math.random) => {   // bantuan: sisakan dua pilihan
  const salah = q.options.map((_, i) => i).filter(i => i !== q.answer);
  while (salah.length > 1) salah.splice(Math.floor(acak() * salah.length), 1);
  return q.options.map((_, i) => i).filter(i => i !== q.answer && !salah.includes(i));
};

const teks = (v, n = 1500) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export const soalSah = (daftar) => (Array.isArray(daftar) ? daftar : []).filter(q => teks(q?.question) && Array.isArray(q.options)
  && q.options.length >= 2 && q.options.length <= 5 && q.options.every(o => teks(o)) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);

/* Materi siap main dari paket bawaan (arena-paket.js) atau hasil AI. Soal bawaan tidak punya level; diambil dari tahap Arena-nya. */
export const materiPaket = (p) => ({
  id: p.id, judul: p.title, maddah: p.maddah, bawaan: true, ringkas: p.summary || [], istilah: p.terms || [], kartu: p.flashcards || [],
  soal: soalSah(p.quiz.map((q, i) => ({ ...q, level: q.level || p.stages.find(x => x.quizIndices.includes(i))?.id || 2 }))),
});
export const materiAi = ({ id, judul, data, tanggal }) => ({
  id, judul: teks(judul, 160) || 'Muqarrar', maddah: teks(data.maddah, 120), tanggal,
  ringkas: data.summary || [], istilah: data.terms || [], kartu: data.flashcards || [], soal: soalSah(data.quiz),
});
/* Isi petak Kartu Ilmu, bergiliran: flashcard, istilah, lalu ringkasan. */
export const daftarKartu = (m) => [
  ...m.kartu.map(x => ({ judul: x.q, isi: x.a })), ...m.istilah.map(x => ({ judul: x.term, isi: x.def })),
  ...m.ringkas.map(x => ({ judul: x.heading, arab: x.arabic, isi: x.body })),
].filter(x => teks(x.judul) && teks(x.isi));

// Simpanan yang rusak diabaikan, bukan bikin halaman gagal. Simpanan v1 memakai harga mainan (modal 500); dikali 50 jadi harga v2.
const naikV2 = (s) => {
  const x = (o) => o && Object.fromEntries(Object.entries(o).map(([k, n]) => [k, ['uang', 'harga', 'dibayar'].includes(k) && typeof n === 'number' ? n * 50 : n]));
  return { ...s, v: 2, pemain: s.pemain.map(x), tiba: x(s.tiba) };
};
export const bacaSimpanan = (raw) => {
  try {
    let s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (s?.v === 1 && Array.isArray(s.pemain)) s = naikV2(s);
    return s?.v === 2 && Array.isArray(s.pemain) && s.pemain.length >= 2 && s.pemain[s.giliran] && ['pilih', 'tiba'].includes(s.fase) && s.pemain.every(p => PETAK[p.pos]) ? s : null;
  } catch { return null; }
};

/* Memilih `n` tokoh yang warnanya gampang dibedakan dari `awal` dan satu sama lain. `calon`: [{ kode, warna: [alas, kepala] }]
   dalam urutan acak; yang pertama cukup beda langsung dipakai, kalau tidak ada dipilih yang paling beda. */
const jarakWarna = (a, b) => { const k = (w) => [1, 3, 5].map(i => parseInt(w.slice(i, i + 2), 16)), x = k(a), y = k(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
export const pilihBeda = (calon, awal, n) => {
  const pakai = [awal], hasil = []; let sisa = [...calon];
  while (hasil.length < n && sisa.length) {
    const nilai = (c) => Math.min(...pakai.map(p => Math.min(jarakWarna(c.warna[0], p[0]), jarakWarna(c.warna[1], p[1]) * 1.2)));
    const c = sisa.find(x => nilai(x) > 105) || sisa.reduce((a, b) => (nilai(b) > nilai(a) ? b : a));
    hasil.push(c.kode); pakai.push(c.warna); sisa = sisa.filter(x => x !== c);
  }
  return hasil;
};
