/* Mas'alah contoh yang tampil di halaman depan. Dipisah dari src/muqaranah-data.jsx supaya pengunjung baru tidak ikut
   mengunduh seluruh mas'alah; isinya tetap satu sumber, dipakai di kedua tempat. */
export const MUQARANAH_CONTOH = {
  id: "qunut-shubuh",
  title: "Hukum Qunut dalam Shalat Shubuh",
  titleArabic: "حكم القنوت في صلاة الصبح",
  category: "fiqh",
  question: "Apakah qunut dalam shalat Shubuh disyariatkan secara terus-menerus (dawam), atau hanya saat ada musibah (qunut nazilah), atau tidak disyariatkan sama sekali?",
  views: [
    {
      scholar: "Imam Asy-Syafi'i",
      scholarArabic: "الإمام الشافعي",
      school: "Syafi'iyyah",
      position: "Qunut Shubuh disunnahkan secara terus-menerus (dawam), dibaca setelah i'tidal di rakaat kedua.",
      evidence: {
        arabic: "عَنْ أَنَسِ بْنِ مَالِكٍ أَنَّ النَّبِيَّ ﷺ قَنَتَ شَهْرًا ثُمَّ تَرَكَهُ وَأَمَّا فِي الصُّبْحِ فَلَمْ يَزَلْ يَقْنُتُ حَتَّى فَارَقَ الدُّنْيَا",
        translation: "Dari Anas bin Malik bahwa Nabi ﷺ qunut sebulan kemudian meninggalkannya, adapun dalam Shubuh beliau terus qunut hingga meninggal dunia.",
        notes: "Diriwayatkan Al-Baihaqi dan dinyatakan shahih oleh sebagian ulama.",
      },
      reasoning: "Riwayat dawam qunut Shubuh dinilai shahih oleh Syafi'iyyah. Qunut Shubuh merupakan sunnah muakkadah yang tidak boleh ditinggalkan secara sengaja.",
      source: "Al-Umm · Mughni Al-Muhtaj · Al-Majmu' (An-Nawawi)",
    },
    {
      scholar: "Imam Ahmad bin Hanbal",
      scholarArabic: "الإمام أحمد بن حنبل",
      school: "Hanabilah",
      position: "Tidak ada qunut dalam shalat Shubuh kecuali saat qunut nazilah (musibah umum). Kalau dilakukan secara terus-menerus, itu bid'ah.",
      evidence: {
        arabic: "عَنِ ابْنِ مَسْعُودٍ قَالَ: مَا قَنَتَ رَسُولُ اللَّهِ ﷺ فِي شَيْءٍ مِنَ الصَّلَوَاتِ إِلَّا فِي الْوِتْرِ",
        translation: "Dari Ibnu Mas'ud: Rasulullah ﷺ tidak qunut di shalat apa pun kecuali witir.",
        notes: "Diriwayatkan Abu Dawud dan selainnya.",
      },
      reasoning: "Riwayat Ibnu Mas'ud yang menolak qunut selain witir dinilai lebih kuat. Qunut nazilah boleh di semua shalat fardhu saat ada musibah besar yang menimpa kaum Muslimin.",
      source: "Al-Mughni (Ibnu Qudamah) · Kasysyaful Qina'",
    },
    {
      scholar: "Imam Malik",
      scholarArabic: "الإمام مالك",
      school: "Malikiyyah",
      position: "Qunut Shubuh disunnahkan secara terus-menerus, dibaca sebelum ruku' di rakaat kedua.",
      evidence: {
        arabic: "عَمَلُ أَهْلِ الْمَدِينَةِ",
        translation: "Amalan penduduk Madinah (yang merupakan hujjah menurut Imam Malik).",
        notes: "Imam Malik menjadikan amal ahlul Madinah sebagai dalil yang kuat.",
      },
      reasoning: "Penduduk Madinah yang mewarisi praktik Nabi secara langsung terus melakukan qunut Shubuh. Ini menunjukkan qunut Shubuh adalah sunnah yang valid.",
      source: "Al-Muwattha' · Al-Mudawwanah · Bidayatul Mujtahid",
    },
    {
      scholar: "Imam Abu Hanifah",
      scholarArabic: "الإمام أبو حنيفة",
      school: "Hanafiyyah",
      position: "Tidak ada qunut dalam shalat Shubuh. Qunut hanya ada dalam shalat witir, dan dawam qunut Shubuh dianggap tidak memiliki dasar yang kuat.",
      evidence: {
        arabic: "لَمْ يَثْبُتْ عِنْدَنَا حَدِيثٌ صَحِيحٌ فِي قُنُوتِ الصُّبْحِ",
        translation: "Tidak ada pada kami hadits yang shahih tentang qunut Shubuh.",
        notes: "Hanafiyyah menilai riwayat qunut Shubuh tidak sampai derajat shahih yang menjadi hujjah.",
      },
      reasoning: "Riwayat yang mendukung qunut Shubuh dinilai lemah atau tidak shahih. Shalat Shubuh tidak berbeda dengan shalat lain yang tidak ada qunutnya.",
      source: "Badai' As-Shanai' · Al-Hidayah (Al-Marginani)",
    },
  ],
  notes: "Khilaf ini adalah contoh klasik perbedaan dalam menilai keshahihan hadits. Syafi'iyyah dan Malikiyyah menilai dawam qunut Shubuh shahih; Hanafiyyah dan Hanabilah menilai sebaliknya. Konsekuensi praktis: makmum yang berbeda madzhab dengan imam biasanya mengikuti imam untuk menjaga persatuan shalat berjamaah.",
  rangkuman: "Doa qunut setelah ruku' di shalat Shubuh — sunnah atau bid'ah? Syafi'i: sunnah yang dianjurkan setiap Shubuh. Maliki: sunnah tapi sebelum ruku'. Hanafi: tidak disunnahkan di Shubuh, hanya saat ada bencana (nazilah). Hanbali: tidak sunnah di Shubuh. Jadi kalau kamu Syafi'i dan imam tidak qunut — atau sebaliknya — itu bukan masalah, keduanya berdalil kuat. Tidak perlu protes atau risih.",
};
