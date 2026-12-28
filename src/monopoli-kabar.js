/* Kartu Kejutan Talqeeh Boardgame: kejadian sehari-hari Masisir. Teks Melayu dan Inggrisnya di i18n/monopoli.js.

   `gambar`: nama ikon (monopoli-ikon.js). `peta`: hanya keluar di map itu; tanpa `peta` = semua map.
   Akibatnya: uang (LE), bantuan, karneh, izin, pihak, atau `aksi` pada rumah lawan ('padam' | 'bongkar').
   `pilihan`: pemainnya memilih satu dari dua, dan masing-masing punya akibat dan `hasil` (kalimat sesudah dipilih). Salah satunya
   selalu tidak memakan uang, jadi yang uangnya habis tetap bisa memilih.

   Urutannya tetap; tiap permainan mulai dari kartu yang berbeda (kejutan di monopoli.js). Kartu baru ditambahkan di akhir, supaya
   nomor kartu di permainan yang tersimpan tidak bergeser. */
const KAIRO = ['kairo', 'malam'], MALAM = ['malam'], LAUT = ['iskandariyah'], GURUN = ['gurun'];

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

  // Semua map
  { gambar: 'wisma', teks: 'Teman pindahan flat, barunya di lantai lima tanpa lift.', pilihan: [
    { teks: 'Bantu angkat', hasil: 'Pinggang pegal, tapi pintu rumahnya selalu terbuka buatmu.', karneh: 1 },
    { teks: 'Izin, ada talaqqi', hasil: 'Talaqqinya dapat, catatannya lengkap.', bantuan: 1 }] },
  { gambar: 'uang', teks: 'Kiriman telat seminggu. Makan ful dan tho\'miyyah dulu.', uang: -400 },
  { gambar: 'piala', teks: 'Natijah keluar: najah tanpa madah ulangan! Orang rumah kirim hadiah.', uang: 2500 },
  { gambar: 'panci', teks: 'Anak rumah mau masak rendang malam ini, padahal besok ujian.', pilihan: [
    { teks: 'Ikut masak', hasil: 'Rendangnya jadi, sisanya laku di grup.', uang: 1200 },
    { teks: 'Belajar dulu', hasil: 'Belajarnya beres, rendangnya tetap disisakan.', bantuan: 1 }] },
  { gambar: 'berkas', teks: 'Berkas kurang satu stempel, disuruh balik bukroh. Ongkos lagi.', uang: -300 },
  { gambar: 'tenda', teks: 'Jaga stan bazar kekeluargaan seharian, dapat uang lelah.', uang: 1500 },
  { gambar: 'paket', teks: 'Adik kelas baru mendarat tengah malam, belum ada yang jemput.', pilihan: [
    { teks: 'Jemput ke bandara', hasil: 'Ongkosnya lumayan, tapi dia ingat terus kebaikanmu.', uang: -500, karneh: 2 },
    { teks: 'Titip ke senior', hasil: 'Dia sampai dengan selamat, kamu sempat muraja\'ah.', pihak: 1 }] },
  { gambar: 'panci', teks: 'Ramadan di Mesir: buka puasa di maidaturrahman, uang makan utuh.', uang: 1500 },
  { gambar: 'uang', teks: 'Kurs lagi naik pas kamu tukar uang kiriman.', uang: 1000 },
  { gambar: 'baju', teks: 'Musim dingin datang, jaket lama sudah tipis. Beli yang baru.', uang: -900 },
  { gambar: 'tas', teks: 'Ada jamaah umrah transit di Kairo, minta ditemani jalan-jalan.', pilihan: [
    { teks: 'Temani mereka', hasil: 'Seharian keliling, pulangnya dikasih uang saku.', uang: 1800 },
    { teks: 'Tetap masuk kuliah', hasil: 'Duktur ngasih kisi-kisi, untung kamu masuk.', bantuan: 2 }] },
  { gambar: 'kitab', teks: 'Khatam satu kitab di talaqqi, namamu masuk ijazah sanadnya.', bantuan: 1 },
  { gambar: 'kunci', teks: 'Kunci flat ketinggalan di dalam, panggil tukang kunci.', uang: -350 },
  { gambar: 'toa', teks: 'Kekeluargaan cari panitia acara akhir pekan ini.', pilihan: [
    { teks: 'Jadi panitia', hasil: 'Capek, tapi kenalanmu bertambah satu kekeluargaan.', karneh: 1 },
    { teks: 'Datang sebagai tamu', hasil: 'Pulang bawa nasi kotak, hemat uang makan.', uang: 500 }] },
  { gambar: 'komputer', teks: 'Internet rumah habis sebelum tanggalnya, patungan isi lagi.', uang: -250 },
  { gambar: 'buku', teks: 'Ada yang jual kitab bekas, murah dan masih bagus.', pilihan: [
    { teks: 'Borong', hasil: 'Rak bukumu penuh, begitu juga catatanmu.', uang: -700, bantuan: 2 },
    { teks: 'Pinjam punya teman', hasil: 'Gratis, asal dikembalikan minggu depan.', pihak: 1 }] },

  // Kairo, siang dan malam
  { gambar: 'tramco', peta: KAIRO, teks: 'Ketiduran di metro, kebablasan sampai Helwan.', uang: -150 },
  { gambar: 'rumah', peta: KAIRO, teks: 'Bawwab minta uang kebersihan dua kali bulan ini.', pilihan: [
    { teks: 'Kasih saja', hasil: 'Sekarang rumahmu dijaga betul.', uang: -300, izin: 1 },
    { teks: 'Tolak dengan senyum', hasil: 'Dia ketawa, lalu kalian ngeteh bareng.', uang: 0 }] },
  { gambar: 'menara', peta: KAIRO, teks: 'Ikut majelis di Husein, pulangnya dibagi kitab wakaf.', bantuan: 1 },
  { gambar: 'kampus', peta: KAIRO, teks: 'Kuliah penuh, tinggal kursi paling belakang.', pilihan: [
    { teks: 'Duduk di lantai depan', hasil: 'Suara dukturnya jelas, semua tercatat.', bantuan: 1 },
    { teks: 'Kursi belakang saja', hasil: 'Sebelahmu ternyata asyik, dapat undangan makan di rumahnya.', karneh: 1 }] },
  { gambar: 'panci', peta: KAIRO, teks: 'Jualan bakso buatan rumah, habis sebelum Magrib.', uang: 1400 },
  { gambar: 'teko', peta: MALAM, teks: 'Nongkrong di Husein sampai larut, tehnya kamu yang bayar.', uang: -250 },
  { gambar: 'teko', peta: MALAM, teks: 'Teman ngajak ngopi di Hay \'Asyir, tapi ada mudzakarah di rumah senior.', pilihan: [
    { teks: 'Ngopi', hasil: 'Obrolannya panjang, sekalian diajak menginap.', karneh: 1 },
    { teks: 'Mudzakarah', hasil: 'Bab yang susah akhirnya paham.', bantuan: 1 }] },

  // Rihlah Iskandariyah
  { gambar: 'payung', peta: LAUT, teks: 'Hujan dan angin laut seharian, payungmu terbalik.', uang: -200 },
  { gambar: 'abbas', peta: LAUT, teks: 'Ziarah ke Masjid Abul Abbas Al-Mursi, pulangnya dijamu jamaah.', uang: 600 },
  { gambar: 'tramco', peta: LAUT, teks: 'Tiket kereta yang murah habis, terpaksa ambil yang mahal.', uang: -450 },
  { gambar: 'panci', peta: LAUT, teks: 'Rombongan mau patungan ikan bakar di tepi laut.', pilihan: [
    { teks: 'Ikut patungan', hasil: 'Kenyang, dan rombongannya makin akrab.', uang: -500, karneh: 2 },
    { teks: 'Makan bekal sendiri', hasil: 'Nasi telur di pinggir laut, nikmat juga.', pihak: 1 }] },
  { gambar: 'perpus', peta: LAUT, teks: 'Sisa waktu cuma cukup buat satu tempat lagi.', pilihan: [
    { teks: 'Perpustakaan', hasil: 'Ketemu rujukan yang kamu cari-cari.', bantuan: 1 },
    { teks: 'Benteng Qaitbay', hasil: 'Fotomu dipakai buat brosur rihlah, dapat honor.', uang: 800 }] },

  // Rihlah Gurun
  { gambar: 'unta', peta: GURUN, teks: 'Naik unta di Giza, penuntunnya minta tambahan.', uang: -400 },
  { gambar: 'oasis', peta: GURUN, teks: 'Kurma Siwa oleh-olehmu laris di grup.', uang: 1300 },
  { gambar: 'berkas', peta: GURUN, teks: 'Paspor ketinggalan di penginapan, busnya balik lagi.', uang: -500 },
  { gambar: 'gunung', peta: GURUN, teks: 'Jam dua malam, rombongan mulai mendaki Jabal Musa.', pilihan: [
    { teks: 'Ikut mendaki', hasil: 'Matahari terbit di puncak, capeknya hilang.', uang: -300, bantuan: 2 },
    { teks: 'Tidur di penginapan', hasil: 'Bangun segar, sarapannya masih hangat.', uang: 300 }] },
  { gambar: 'tenda', peta: GURUN, teks: 'Semalam lagi di Dahab, atau pulang mengejar kuliah?', pilihan: [
    { teks: 'Semalam lagi', hasil: 'Langitnya penuh bintang, rombongannya makin akrab.', uang: -500, karneh: 2 },
    { teks: 'Pulang', hasil: 'Sampai tepat waktu, absenmu aman.', bantuan: 1 }] },
];
// Nomor kartu yang bisa keluar di sebuah map.
export const kejutanPeta = (peta) => KEJUTAN.map((_, i) => i).filter(i => !KEJUTAN[i].peta || KEJUTAN[i].peta.includes(peta));
