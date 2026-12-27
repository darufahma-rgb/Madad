/* Talqeeh Boardgame (halaman /battle, src/pages/monopoli.jsx): aturan permainan tanpa React dan tanpa DOM supaya bisa diuji
   langsung (scripts/monopoli.test.mjs).

   TANPA DADU, disengaja: banyak ulama (termasuk mu'tamad Syafi'iyyah) melarang permainan dadu, sedangkan pemainnya mahasiswa
   Azhar. Langkah ditentukan soal yang dijawab: makin sulit soalnya, makin jauh jalannya. Jangan diganti dadu atau roda putar,
   dan jangan ada undian: urutan kartu Kejutan tetap.

   Giliran: pilih satu dari tiga kartu soal → jawab. Benar: maju sejauh kartunya dan boleh membangun, sebanyak-banyaknya
   sejumlah tingkat soalnya (Sulit = langsung 3 lantai). Salah: maju satu petak saja dan belum boleh apa-apa.

   Yang dipinjam dari permainan sejenis (LINE Let's Get Rich): lantai keempat jadi markaz yang tidak bisa direbut, rumah lawan
   bisa diambil alih dengan dua kali nilainya, dan ada menang mendadak: satu baris papan atau tiga kawasan. Benar beruntun
   memberi giliran tambahan, dan di putaran-putaran terakhir (Musim Imtihan) biaya mampir dua kali lipat.

   Pohon Talqeeh milik bersama: tumbuh satu tahap tiap ada yang menjawab benar. Di tahap kelima pohonnya berbuah, dan yang
   jawabannya membuat pohon berbuah memanen PANEN. Sesudah itu tumbuh lagi dari awal. */

// Semua angka dalam LE, dekat dengan harga sungguhan di Kairo akhir 2026 (penjelasannya di monopoli-uang.js).
export const MODAL = 25000;
export const BONUS_PUTARAN = 5000;   // kiriman orang tua
export const BEKAL_BELAKANG = 1500;  // tambahan untuk tiap urutan jalan di belakang, karena tempat murahnya sudah keduluan
export const LANTAI_MAKS = 3;
export const MARKAZ = 4;             // lantai keempat: tidak bisa diambil alih atau dibongkar
export const PANEN = 2500;
export const TALANGAN = 6000;        // patungan kekeluargaan, sekali per pemain, saat uangnya habis
export const ONGKOS_TRAMCO = 500;
export const BERUNTUN = 3;           // sekian jawaban benar beruntun = main lagi
export const RONDE = { singkat: 8, sedang: 12, panjang: 18 };

const lahan = (nama, kawasan, harga, gambar) => ({ jenis: 'lahan', nama, kawasan, harga, gambar });
export const PETAK = [
  { jenis: 'mulai', nama: 'Mulai', gambar: 'mulai' },
  lahan('Darrasah', 'azhar', 3000, 'flat'),
  lahan("Bu'uts", 'azhar', 3000, 'kampus'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan('Husein', 'azhar', 4000, 'menara'),
  lahan('Bawabah', 'asyir', 5000, 'flat'),
  { jenis: 'tramco', nama: 'Mahattah', gambar: 'tramco' },
  lahan('Suq Sayyarat', 'asyir', 5000, 'pasar'),
  { jenis: 'kejutan', nama: 'Kejutan', gambar: 'kejutan' },
  lahan('Mutsallats', 'asyir', 6000, 'flat'),
  { jenis: 'kitab', nama: 'Maktabah', gambar: 'kitab', harga: 500 },
  lahan("Hay Sabi'", 'nasr', 7000, 'flat'),
  { jenis: 'daurah', nama: 'Daurah', gambar: 'daurah' },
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
// Tempat yang bisa disewa di tiap sisi papan; menguasai semuanya di satu sisi langsung menang.
export const SISI_PAPAN = [0, 1, 2, 3].map(n => PETAK.map((_, i) => i).filter(i => PETAK[i].kawasan && Math.floor(i / 6) === n));

/* Keahlian tokoh: satu per pemain, dipilih sebelum main. */
export const KEAHLIAN = {
  nawar: { nama: 'Jago Nawar', ket: 'Sewa flat dan tambah lantai 15% lebih murah.', gambar: 'uang' },
  bahts: { nama: 'Rajin Bahts', ket: 'Cukup 2 jawaban benar beruntun untuk main lagi, bukan 3.', gambar: 'kitab' },
  ramah: { nama: 'Banyak Kenalan', ket: 'Numpang belajar di rumah lawan cuma bayar separuh.', gambar: 'kampus' },
  juragan: { nama: 'Juragan Flat', ket: 'Yang numpang di rumahmu bayar 40% lebih mahal.', gambar: 'rumah' },
};
export const KEAHLIAN_AWAL = 'nawar';

// Urutannya tetap (tidak diundi): tiap kali ada yang singgah di Kejutan, kartu berikutnya yang terbuka.
export const KEJUTAN = [
  { gambar: 'beasiswa', teks: 'Beasiswa cair, alhamdulillah. Traktir anak rumah koshari dulu.', uang: 5000 },
  { gambar: 'padam', teks: 'Mati listrik bergilir. Pilih satu rumah lawan: numpang di sana gratis sampai putaran depan.', aksi: 'padam' },
  { gambar: 'karneh', teks: 'Karneh Azhar baru jadi. Sekali numpang di rumah lawan, gratis.', karneh: 1 },
  { gambar: 'iuran', teks: 'Iuran rumah bulan ini: listrik, gas, dan internet.', uang: -600 },
  { gambar: 'catatan', teks: 'Senior kekeluargaan ngasih talkhisannya.', bantuan: 1 },
  { gambar: 'bongkar', teks: 'Petugas baladiyah datang. Pilih satu rumah lawan: satu lantainya dibongkar.', aksi: 'bongkar' },
  { gambar: 'macet', teks: 'Tramco penuh terus, terpaksa naik taksi ke kuliah.', uang: -200 },
  { gambar: 'menang', teks: 'Menang lomba antar kekeluargaan.', uang: 3000 },
  { gambar: 'izin', teks: 'Waktunya perpanjang iqamah.', uang: -1500 },
  { gambar: 'rendang', teks: 'Titipan rendang dari rumah sampai, sebagian laku di grup.', uang: 1200 },
  { gambar: 'laptop', teks: 'Laptop ngadat menjelang imtihan, masuk servis.', uang: -2500 },
];
export const HADIAH_KARTU = 1000;

/* Tiga kartu soal per giliran. Jaraknya bergilir dengan pola tetap, jadi bisa dipikirkan, bukan ditebak. */
export const JARAK = [[1, 3, 5], [2, 4, 6], [1, 4, 6], [2, 3, 5]];
export const kartuSoal = (s) => JARAK[(s.ronde + s.giliran + (s.ekstra || 0)) % JARAK.length].map((langkah, i) => ({ tingkat: i + 1, langkah }));

export const mulai = ({ materi, pemain, rondeMaks = RONDE.sedang, peta = 'kairo' }) => ({
  v: 3, materi, peta, ronde: 1, rondeMaks, giliran: 0, ekstra: 0, fase: 'pilih', milik: {}, kejutan: 0, kartu: 0, jalan: null, tiba: null, daurah: null,
  pemain: pemain.map((p, i) => ({ nama: p.nama, rupa: p.rupa, jenis: p.jenis, keahlian: p.keahlian, uang: MODAL + i * BEKAL_BELAKANG, pos: 0, antre: false, bantuan: 1, karneh: 0, runtun: 0, keluar: false, benar: 0, jawab: 0 })),
});

/* Tahap pohon 0..5 dihitung dari jumlah jawaban benar semua pemain, jadi tidak perlu disimpan sendiri dan simpanan lama tetap
   cocok. Tahap 5 bertahan sampai jawaban benar berikutnya. */
export const TAHAP_BUAH = 5;
export const tahapPohon = (s) => { const n = s.pemain.reduce((a, p) => a + (p.benar || 0), 0); return n ? (n - 1) % TAHAP_BUAH + 1 : 0; };

const N = PETAK.length;
const salin = (s) => ({ ...s, pemain: s.pemain.map(p => ({ ...p })), milik: Object.fromEntries(Object.entries(s.milik).map(([i, m]) => [i, { ...m }])) });
const bulat = (n) => Math.round(n / 50) * 50;
const ahli = (s, siapa, k) => s.pemain?.[siapa]?.keahlian === k;

/* Musim Imtihan: seperempat putaran terakhir, semua biaya mampir dua kali lipat. */
export const lamaMusim = (rondeMaks) => Math.round(rondeMaks / 4);
export const musimImtihan = (s) => s.ronde > s.rondeMaks - lamaMusim(s.rondeMaks);
export const padam = (s, i) => (s.milik[i]?.padam || 0) >= s.ronde;

export const lengkap = (s, kawasan, siapa) => PETAK.every((p, i) => p.kawasan !== kawasan || s.milik[i]?.p === siapa);
export const biayaMampir = (s, i) => {
  const m = s.milik[i];
  if (!m || padam(s, i)) return 0;
  return bulat(PETAK[i].harga * 0.3 * [1, 2.2, 3.6, 6][m.lantai - 1] * (lengkap(s, PETAK[i].kawasan, m.p) ? 2 : 1)
    * (s.daurah?.petak === i ? s.daurah.kali : 1) * (musimImtihan(s) ? 2 : 1) * (ahli(s, m.p, 'juragan') ? 1.4 : 1));
};
export const biayaLantai = (i) => bulat(PETAK[i].harga * 0.6);
// Nilai rumah belajar setinggi `lantai`, dan harga membangunnya dari `dari` lantai untuk pemain itu.
const nilaiLantai = (i, lantai) => (lantai ? PETAK[i].harga + biayaLantai(i) * (Math.min(lantai, LANTAI_MAKS) - 1) + (lantai >= MARKAZ ? PETAK[i].harga : 0) : 0);
export const hargaBangun = (s, i, siapa, dari, ke) => bulat((nilaiLantai(i, ke) - nilaiLantai(i, dari)) * (ahli(s, siapa, 'nawar') ? 0.85 : 1));
export const hargaRebut = (s, i) => nilaiLantai(i, s.milik[i].lantai) * 2;
export const kekayaan = (s, siapa) => (s.pemain[siapa].keluar ? 0
  : s.pemain[siapa].uang + Object.entries(s.milik).reduce((n, [i, m]) => (m.p === siapa ? n + nilaiLantai(+i, m.lantai) : n), 0));
export const peringkat = (s) => s.pemain.map((_, i) => i)
  .sort((a, b) => (s.menang?.siapa === b) - (s.menang?.siapa === a) || kekayaan(s, b) - kekayaan(s, a) || s.pemain[b].benar - s.pemain[a].benar || a - b);
export const butuhRuntun = (s, siapa) => (ahli(s, siapa, 'bahts') ? BERUNTUN - 1 : BERUNTUN);

/* ── Menang mendadak ── */
export const KAWASAN_MENANG = 3;
const kawasanMilik = (s, siapa) => Object.keys(KAWASAN).filter(k => lengkap(s, k, siapa));
export const cekMenang = (s) => {
  for (let siapa = 0; siapa < s.pemain.length; siapa++) {
    if (s.pemain[siapa].keluar) continue;
    const baris = SISI_PAPAN.findIndex(b => b.every(i => s.milik[i]?.p === siapa));
    if (baris >= 0) return { siapa, jenis: 'baris', petak: SISI_PAPAN[baris] };
    const k = kawasanMilik(s, siapa); if (k.length >= KAWASAN_MENANG) return { siapa, jenis: 'kawasan', petak: PETAK.map((_, i) => i).filter(i => k.includes(PETAK[i].kawasan)) };
  }
  return null;
};
// Siapa yang kurang satu tempat lagi untuk menang, dan tempatnya. Markaz lawan tidak bisa diambil, jadi tidak dihitung.
export const ancaman = (s) => {
  const hasil = [];
  s.pemain.forEach((p, siapa) => {
    if (p.keluar) return;
    const cek = (petak, jenis) => { const kurang = petak.filter(i => s.milik[i]?.p !== siapa); if (kurang.length === 1 && s.milik[kurang[0]]?.lantai !== MARKAZ && !hasil.some(h => h.siapa === siapa && h.petak === kurang[0])) hasil.push({ siapa, petak: kurang[0], jenis }); };
    SISI_PAPAN.forEach(b => cek(b, 'baris'));
    const punya = kawasanMilik(s, siapa);
    if (punya.length === KAWASAN_MENANG - 1) for (const k of Object.keys(KAWASAN)) if (!punya.includes(k)) cek(PETAK.map((_, i) => i).filter(i => PETAK[i].kawasan === k), 'kawasan');
  });
  return hasil;
};

/* Uang kurang: rumah belajar yang paling murah ditutup dulu dan kembali separuh nilainya. Masih kurang juga: sekali ditalangi
   patungan kekeluargaan, sesudah itu keluar. */
const bayar = (s, siapa, jumlah, ke = null) => {
  const p = s.pemain[siapa], tutup = [];
  while (p.uang < jumlah) {
    const punya = Object.entries(s.milik).filter(([, m]) => m.p === siapa).sort((a, b) => nilaiLantai(+a[0], a[1].lantai) - nilaiLantai(+b[0], b[1].lantai));
    if (!punya.length) break;
    const [i, m] = punya[0];
    p.uang += Math.floor(nilaiLantai(+i, m.lantai) / 2);
    delete s.milik[i]; tutup.push(+i);
  }
  const dibayar = Math.min(p.uang, jumlah), talang = dibayar < jumlah && !p.talang;
  p.uang -= dibayar;
  if (ke != null) s.pemain[ke].uang += dibayar;
  if (talang) { p.talang = true; p.uang += TALANGAN; } else if (dibayar < jumlah) p.keluar = true;
  return { dibayar, tutup, talang, bangkrut: p.keluar };
};

/* Jawaban atas kartu yang dipilih. Pion dipindah di sini; `jalan` dipakai layar untuk menganimasikan langkahnya. */
export const jawab = (lama, kartu, benar) => {
  if (lama.fase !== 'pilih') return lama;
  const s = salin(lama), p = s.pemain[s.giliran];
  p.jawab += 1; if (benar) p.benar += 1;
  p.runtun = benar ? (p.runtun || 0) + 1 : 0; s.lagi = p.runtun >= butuhRuntun(s, s.giliran); if (s.lagi) p.runtun = 0;
  const langkah = benar ? kartu.langkah : p.antre ? 0 : 1, panen = benar && tahapPohon(s) === TAHAP_BUAH;
  if (langkah) p.antre = false;
  if (panen) p.uang += PANEN;
  return langkah ? pindah(s, langkah, { benar, tingkat: kartu.tingkat, panen }) : { ...s, fase: 'tiba', jalan: { dari: p.pos, langkah, benar, lewatMulai: false, panen }, tiba: { jenis: 'antre' } };
};
const pindah = (s, langkah, ket) => {
  const p = s.pemain[s.giliran], dari = p.pos, lewatMulai = dari + langkah >= N;
  p.pos = (dari + langkah) % N;
  if (lewatMulai) p.uang += BONUS_PUTARAN;
  const tiba = singgah(s, p.pos, ket.benar, ket.tingkat);   // singgah() mengubah s, jadi dihitung sebelum s disalin
  return { ...s, fase: 'tiba', jalan: { dari, langkah, lewatMulai, panen: false, ...ket }, tiba };
};

/* `pilih`: pemain boleh memilih satu dari `pilih.petak` untuk `pilih.aksi` (pilihPetak). `pilihan`: lantai yang boleh dibangun
   beserta harganya (ambil). `rebut`: harga mengambil alih rumah yang baru disinggahi (rebut). */
const milikSiapa = (s, f) => Object.entries(s.milik).filter(([i, m]) => f(m, +i)).map(([i]) => +i);
const singgah = (s, i, benar, tingkat = 1) => {
  const siapa = s.giliran, p = s.pemain[siapa], petak = PETAK[i], m = s.milik[i];
  if (petak.jenis === 'lahan') {
    if (m && m.p !== siapa) {
      if (p.karneh > 0 && biayaMampir(s, i) > 0) p.karneh -= 1;
      else { const biaya = bulat(biayaMampir(s, i) * (ahli(s, siapa, 'ramah') ? 0.5 : 1)), h = biaya ? bayar(s, siapa, biaya, m.p) : { dibayar: 0, tutup: [] }; return { jenis: 'mampir', petak: i, pemilik: m.p, harga: biaya, padam: padam(s, i), ...h, rebut: tawarRebut(s, i, benar && !h.talang && !h.bangkrut) }; }
      return { jenis: 'mampir', petak: i, pemilik: m.p, harga: 0, dibayar: 0, tutup: [], karneh: true, rebut: tawarRebut(s, i, benar) };
    }
    const kini = m?.lantai || 0, sampai = kini === LANTAI_MAKS ? MARKAZ : Math.min(LANTAI_MAKS, kini + tingkat), pilihan = [];
    if (kini < MARKAZ) for (let l = kini + 1; l <= sampai; l++) pilihan.push({ lantai: l, harga: hargaBangun(s, i, siapa, kini, l) });
    const harga = pilihan[0]?.harga || 0;
    return { jenis: m ? 'punyaku' : 'kosong', petak: i, harga, pilihan, boleh: benar && pilihan.length > 0 && p.uang >= harga, sebab: !pilihan.length ? 'penuh' : !benar ? 'salah' : p.uang < harga ? 'uang' : null };
  }
  const memilih = (aksi, petakBoleh, ket) => ({ petak: i, ...ket, pilih: benar && petakBoleh.length ? { aksi, petak: petakBoleh } : null, sebab: !benar ? 'salah' : petakBoleh.length ? null : 'kosong' });
  if (petak.jenis === 'kartu') { p.uang += HADIAH_KARTU; s.kartu += 1; return { jenis: 'kartu', petak: i, nomor: s.kartu - 1, uang: HADIAH_KARTU }; }
  if (petak.jenis === 'kejutan') {
    const nomor = s.kejutan % KEJUTAN.length, k = KEJUTAN[nomor];
    s.kejutan += 1;
    if (k.bantuan) p.bantuan += k.bantuan;
    if (k.karneh) p.karneh = (p.karneh || 0) + k.karneh;
    const akibat = k.uang < 0 ? bayar(s, siapa, -k.uang) : {};
    if (k.uang > 0) p.uang += k.uang;
    const kena = k.aksi === 'padam' ? milikSiapa(s, (q, j) => q.p !== siapa && !padam(s, j)) : k.aksi === 'bongkar' ? milikSiapa(s, q => q.p !== siapa && q.lantai > 1 && q.lantai < MARKAZ) : [];
    return { jenis: 'kejutan', petak: i, nomor, uang: k.uang || 0, ...akibat, pilih: kena.length ? { aksi: k.aksi, petak: kena } : null, sebab: k.aksi && !kena.length ? 'kosong' : null };
  }
  if (petak.jenis === 'kitab') return { jenis: 'kitab', petak: i, harga: petak.harga, boleh: p.uang >= petak.harga, sebab: p.uang < petak.harga ? 'uang' : null };
  if (petak.jenis === 'tramco') return { jenis: 'tramco', ...memilih('tramco', p.uang >= ONGKOS_TRAMCO ? PETAK.map((_, j) => j).filter(j => j !== i) : [], { harga: ONGKOS_TRAMCO }) };
  if (petak.jenis === 'daurah') return { jenis: 'daurah', ...memilih('daurah', milikSiapa(s, q => q.p === siapa), { kali: kaliDaurah(s) }) };
  if (petak.jenis === 'syuun') { p.antre = true; return { jenis: 'syuun', petak: i }; }
  return { jenis: 'mulai', ...memilih('bangun', milikSiapa(s, (q, j) => q.p === siapa && q.lantai < MARKAZ && p.uang >= hargaBangun(s, j, siapa, q.lantai, q.lantai + 1))) };
};
const tawarRebut = (s, i, boleh) => (boleh && s.milik[i].lantai < MARKAZ ? { harga: hargaRebut(s, i), boleh: s.pemain[s.giliran].uang >= hargaRebut(s, i) } : null);
export const kaliDaurah = (s) => Math.min(5, (s.daurah?.kali || 1) + 1);   // tiap daurah berikutnya makin ramai

// Tombol utama di petak: membangun sampai `lantai` (bawaannya pilihan pertama), atau beli diktat.
export const ambil = (lama, lantai) => {
  const t = lama.tiba;
  if (lama.fase !== 'tiba' || !t?.boleh || t.selesai) return lama;
  const s = salin(lama), p = s.pemain[s.giliran], x = t.pilihan ? (lantai == null ? t.pilihan[0] : t.pilihan.find(q => q.lantai === lantai)) : t;
  if (!x || p.uang < x.harga) return lama;
  p.uang -= x.harga;
  if (t.jenis === 'kitab') p.bantuan += 1; else s.milik[t.petak] = { ...s.milik[t.petak], p: s.giliran, lantai: x.lantai };
  s.menang = cekMenang(s);
  return { ...s, tiba: { ...t, boleh: false, selesai: true, jadi: x.lantai } };
};
// Mengambil alih rumah lawan yang baru disinggahi: pemiliknya menerima dua kali nilainya.
export const rebut = (lama) => {
  const t = lama.tiba;
  if (lama.fase !== 'tiba' || !t?.rebut?.boleh || t.selesai) return lama;
  const s = salin(lama);
  s.pemain[s.giliran].uang -= t.rebut.harga; s.pemain[t.pemilik].uang += t.rebut.harga;
  s.milik[t.petak].p = s.giliran; s.menang = cekMenang(s);
  return { ...s, tiba: { ...t, selesai: true } };
};
export const pilihPetak = (lama, i) => {
  const t = lama.tiba, aksi = t?.pilih?.aksi;
  if (lama.fase !== 'tiba' || !aksi || t.selesai || !t.pilih.petak.includes(i)) return lama;
  const s = salin(lama), p = s.pemain[s.giliran], m = s.milik[i];
  if (aksi === 'tramco') { p.uang -= ONGKOS_TRAMCO; return pindah(s, (i - p.pos + N) % N, { benar: true, tingkat: lama.jalan?.tingkat || 1, tramco: true }); }
  if (aksi === 'daurah') s.daurah = { petak: i, kali: t.kali };
  if (aksi === 'padam') m.padam = s.ronde + 1;
  if (aksi === 'bongkar') m.lantai -= 1;
  if (aksi === 'bangun') { p.uang -= hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1); m.lantai += 1; }
  return { ...s, tiba: { ...t, pilih: null, selesai: true, kena: i, aksi } };
};

export const pakaiBantuan = (lama) => {
  if (lama.fase !== 'pilih' || lama.pemain[lama.giliran].bantuan < 1) return lama;
  const s = salin(lama); s.pemain[s.giliran].bantuan -= 1; return s;
};

export const lanjut = (lama) => {
  if (lama.fase !== 'tiba') return lama;
  const s = { ...salin(lama), jalan: null, tiba: null, lagi: false, fase: 'pilih' }, p = s.pemain[s.giliran];
  if (s.menang) return { ...s, fase: 'selesai' };
  for (let i = 0; i < s.pemain.length; i++) if (s.pemain[i].keluar) for (const k of Object.keys(s.milik)) if (s.milik[k].p === i) delete s.milik[k];
  const sisa = s.pemain.filter(x => !x.keluar);
  if (sisa.length < 2 || !sisa.some(x => x.jenis !== 'bot')) return { ...s, fase: 'selesai' };
  if (lama.lagi && !p.keluar && !p.antre) return { ...s, ekstra: (s.ekstra || 0) + 1 };
  s.ekstra = 0;
  do {
    s.giliran += 1;
    if (s.giliran >= s.pemain.length) { s.giliran = 0; s.ronde += 1; }
  } while (s.pemain[s.giliran].keluar);
  return s.ronde > s.rondeMaks ? { ...s, ronde: s.rondeMaks, fase: 'selesai' } : s;
};

/* Kejadian besar di antara dua keadaan, untuk diumumkan di layar (monopoli-semarak.jsx). Urut dari yang harus dilihat dulu. */
export const kejadian = (a, b) => {
  const k = [], taruh = (jenis, siapa, x) => k.push({ jenis, siapa, ...x });
  if (b.jalan?.panen && a.fase === 'pilih') taruh('panen', b.giliran);
  for (const [i, m] of Object.entries(b.milik)) { const l = a.milik[i]; if (l && l.p !== m.p) taruh('rebut', m.p, { dari: l.p, petak: +i }); if (m.lantai === MARKAZ && l?.lantai !== MARKAZ) taruh('markaz', m.p, { petak: +i }); }
  b.pemain.forEach((p, i) => { for (const w of kawasanMilik(b, i)) if (!lengkap(a, w, i) && b.menang?.siapa !== i) taruh('kawasan', i, { kawasan: w }); if (p.talang && !a.pemain[i].talang) taruh('talang', i); if (p.keluar && !a.pemain[i].keluar) taruh('bangkrut', i); });
  if (b.daurah && (a.daurah?.petak !== b.daurah.petak || a.daurah?.kali !== b.daurah.kali)) taruh('daurah', b.giliran, { petak: b.daurah.petak, kali: b.daurah.kali });
  if (b.menang && !a.menang) { taruh('menang', b.menang.siapa, { cara: b.menang.jenis }); return k; }
  if (b.fase === 'selesai') return k;
  if (musimImtihan(b) && !musimImtihan(a)) taruh('musim', null);
  const lama = ancaman(a); for (const x of ancaman(b)) if (!lama.some(y => y.siapa === x.siapa && y.petak === x.petak)) taruh('awas', x.siapa, { petak: x.petak, cara: x.jenis });
  if ((b.ekstra || 0) > (a.ekstra || 0)) taruh('lagi', b.giliran);
  return k;
};

/* ── Lawan komputer ── */
export const PELUANG_BOT = [0.82, 0.62, 0.42];   // peluang benar per tingkat soal
// Seberapa penting petak itu: melengkapi baris atau kawasan sendiri, atau mencegah lawan menang.
const genting = (s, i, siapa) => {
  let n = 0;
  for (const x of ancaman(s)) if (x.petak === i) n += x.siapa === siapa ? 30000 : 9000;
  const sekawasan = PETAK.map((_, j) => j).filter(j => j !== i && PETAK[j].kawasan === PETAK[i].kawasan);
  return n + (sekawasan.every(j => s.milik[j]?.p === siapa) ? 4000 : 0);
};
const nilaiSinggah = (s, i, benar, tingkat = 1) => {
  const p = PETAK[i], m = s.milik[i], u = s.pemain[s.giliran].uang, g = p.kawasan ? genting(s, i, s.giliran) : 0;
  if (p.jenis === 'lahan') {
    if (!m) return benar && u >= p.harga + 2000 ? p.harga * (0.5 + tingkat * 0.12) + g : 0;
    if (m.p === s.giliran) return benar && m.lantai < MARKAZ && u >= hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1) + 3000 ? p.harga * (m.lantai === LANTAI_MAKS ? 0.9 : 0.5) : 250;
    const biaya = s.pemain[s.giliran].karneh ? 0 : biayaMampir(s, i);
    return -biaya + (benar && m.lantai < MARKAZ && u - biaya >= hargaRebut(s, i) + 1500 ? g : 0);
  }
  const punya = Object.values(s.milik).some(q => q.p === s.giliran);
  return { kartu: HADIAH_KARTU, kejutan: 700, kitab: 250, tramco: benar ? 2200 : 0, daurah: benar && punya ? 2600 : 0, syuun: -2250, mulai: benar && punya ? 1800 : 500 }[p.jenis];
};
export const pilihBot = (s) => {
  const pos = s.pemain[s.giliran].pos;
  const skor = (k) => PELUANG_BOT[k.tingkat - 1] * (nilaiSinggah(s, (pos + k.langkah) % N, true, k.tingkat) + (pos + k.langkah >= N ? BONUS_PUTARAN : 0))
    + (1 - PELUANG_BOT[k.tingkat - 1]) * nilaiSinggah(s, (pos + 1) % N, false);
  return kartuSoal(s).reduce((a, b) => (skor(b) > skor(a) ? b : a));
};
// Lantai yang mau dibangun bot (0 = tidak), mau mengambil alih atau tidak, dan petak yang dipilihnya (-1 = dilewati).
export const botAmbil = (s) => {
  const t = s.tiba; if (!t?.boleh || t.jenis === 'kitab' || t.selesai) return 0;
  const sisa = genting(s, t.petak, s.giliran) >= 9000 ? 0 : 2000;
  return t.pilihan.filter(x => s.pemain[s.giliran].uang - x.harga >= sisa).pop()?.lantai || 0;
};
export const botRebut = (s) => {
  const t = s.tiba; if (!t?.rebut?.boleh || t.selesai) return false;
  const u = s.pemain[s.giliran].uang, sisa = u - t.rebut.harga; return genting(s, t.petak, s.giliran) >= 4000 ? sisa >= 1000 : t.rebut.harga <= u * 0.7 && sisa >= 4000;
};
export const botPilih = (s) => {
  const x = s.tiba?.pilih; if (!x) return -1;
  const nilai = {
    tramco: (i) => nilaiSinggah(s, i, true, s.jalan?.tingkat || 1) + (i < s.pemain[s.giliran].pos ? BONUS_PUTARAN : 0) - 900,
    daurah: (i) => biayaMampir(s, i), padam: (i) => biayaMampir(s, i), bongkar: (i) => PETAK[i].harga * s.milik[i].lantai,
    bangun: (i) => (s.pemain[s.giliran].uang - hargaBangun(s, i, s.giliran, s.milik[i].lantai, s.milik[i].lantai + 1) >= 2000 ? PETAK[i].harga * s.milik[i].lantai : -1),
  }[x.aksi];
  const i = x.petak.reduce((a, b) => (nilai(b) > nilai(a) ? b : a)); return nilai(i) > 0 ? i : -1;
};
/* Satu langkah bot sesudah tiba di petak: hasilnya keadaan baru, atau null kalau sudah tidak ada yang mau dilakukan. */
export const botTiba = (s) => {
  const p = botPilih(s); if (p >= 0 && !s.tiba.selesai) return pilihPetak(s, p);
  const l = botAmbil(s); if (l) return ambil(s, l);
  return botRebut(s) ? rebut(s) : null;
};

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
// v3: isi dan urutan petaknya berubah, jadi giliran yang sedang singgah diselesaikan dulu.
const naikV2 = (s) => {
  const x = (o) => o && Object.fromEntries(Object.entries(o).map(([k, n]) => [k, ['uang', 'harga', 'dibayar'].includes(k) && typeof n === 'number' ? n * 50 : n]));
  return { ...s, v: 2, pemain: s.pemain.map(x), tiba: x(s.tiba) };
};
export const bacaSimpanan = (raw) => {
  try {
    let s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (s?.v === 1 && Array.isArray(s.pemain)) s = naikV2(s);
    if (s?.v === 2 && Array.isArray(s.pemain)) s = { ...lanjut(s), v: 3 };
    return s?.v === 3 && Array.isArray(s.pemain) && s.pemain.length >= 2 && s.pemain[s.giliran] && ['pilih', 'tiba'].includes(s.fase) && s.pemain.every(p => PETAK[p.pos]) ? s : null;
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
