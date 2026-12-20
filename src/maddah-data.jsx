import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
/* Talqih — Maddah Data Structure
   55 mata kuliah S1 Al-Azhar + 17 maddah Ma'had.
   Prompt 3B: Semua 33 Maddah skeleton diisi lengkap.
*/

const MADDAH_CATEGORIES = [
  { id: "mahad",    label: "Ma'had Al-Azhar",             arabic: "المعهد الأزهري",      color: "green"  },
  { id: "qurani",   label: "Quran & Tafsir",              arabic: "القرآن والتفسير",     color: "violet" },
  { id: "haditsi",  label: "Hadits & Mustholah",          arabic: "الحديث والمصطلح",     color: "violet" },
  { id: "fiqhi",    label: "Fiqh & Ushul",                arabic: "الفقه والأصول",       color: "gold" },
  { id: "aqdi",     label: "Aqidah & Pemikiran",          arabic: "العقيدة والفكر",      color: "violet" },
  { id: "lughawi",  label: "Lughah Arabiyah",             arabic: "اللغة العربية",       color: "gold" },
  { id: "tarikhi",  label: "Tarikh, Dakwah & Tarbiyah",  arabic: "التاريخ والدعوة",     color: "violet" },
];

const MADDAH_PROMPT_KINDS = [
  { id: "pahami",     label: "Pahami Konsep",        icon: "lightbulb",     desc: "Untuk memahami materi baru atau konsep yang belum jelas" },
  { id: "hafal",      label: "Hafalan",               icon: "refresh",       desc: "Drill matan, mnemonic, dan jadwal murajaah" },
  { id: "latihan",    label: "Latihan & Drill",       icon: "target",        desc: "Soal latihan dengan tingkat bertahap" },
  { id: "ujian",      label: "Persiapan Ujian",       icon: "fileText",      desc: "Mock Tahriri & Syafawi, gaya soal Azhari" },
  { id: "talaqqi",    label: "Review Pasca-Talaqqi",  icon: "messageSquare", desc: "Review materi setelah talaqqi dengan syaikh" },
  { id: "eksplorasi", label: "Eksplorasi Mendalam",   icon: "compass",       desc: "Khilaf ulama, syawahid, aplikasi praktis" },
];

const MADDAHS = [

  /* ============================================================
     3 MADDAH LENGKAP (dari Prompt 3A)
     ============================================================ */

  {
    id: "tafsir-tahlili",
    name: "Tafsir Tahlili",
    nameArabic: "التفسير التحليلي",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca", "1", "2"],
    description: "Tafsir analitik per ayat — membahas asbabun nuzul, mufradat, balaghah, kaidah ushul yang relate, dan hubungan antar ayat. Pendekatan klasik mufassirin seperti Imam Thabari, Ibnu Katsir, Az-Zamakhsyari.",
    descriptionArabic: "التفسير الذي يتناول الآيات آية آية مع بيان أسباب النزول والمفردات والإعراب",
    kitabUtama: [
      { nama: "Tafsir Ibnu Katsir",   arabic: "تفسير ابن كثير",   penulis: "Ibnu Katsir" },
      { nama: "At-Tafsir Al-Munir",   arabic: "التفسير المنير",   penulis: "Wahbah Az-Zuhaili" },
      { nama: "Mafatih Al-Ghaib",     arabic: "مفاتيح الغيب",     penulis: "Fakhruddin Ar-Razi" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Navigasi teks Arab panjang, komparasi multi-tafsir",  why: "Tafsir Tahlili butuh AI yang bisa pegang konteks panjang (1 ayat bisa dibahas 5-10 halaman). Claude excel di sini, plus paham nuansa balaghah Qur'an." },
      { tool: "perplexity",  rank: 2, strength: "Cross-reference pendapat mufassir",                   why: "Saat butuh verifikasi pendapat Ibnu Katsir vs Az-Zamakhsyari vs mufassir kontemporer, Perplexity bagus untuk cek sumber primer." },
    ],
    tutorial: {
      overview: "Cara pakai AI untuk Tafsir Tahlili — dari ayat sampai pemahaman utuh.",
      steps: [
        { title: "Siapkan ayat & konteks",       body: "Tulis ayat lengkap dengan harakat. Sebutkan surah dan nomor ayat. Kalau memungkinkan, sebutkan juga bab/maudhu' yang sedang dipelajari." },
        { title: "Mulai dengan mufradat",         body: "Minta AI jelasin kata-kata kunci dulu (mufradat). Jangan langsung minta tafsir lengkap — itu overwhelm." },
        { title: "Lanjut ke i'rab & balaghah",   body: "Setelah paham kata, baru tanya i'rab kalimat dan keindahan balaghah-nya (kalau ada)." },
        { title: "Minta perbandingan tafsir",    body: "Tanya: 'Bagaimana mufassir klasik (Ibnu Katsir, Thabari) dan kontemporer (Quthb, Az-Zuhaili) memahami ayat ini?'" },
        { title: "Tutup dengan refleksi",        body: "Minta AI bantu kamu identifikasi: apa pelajaran utama dari ayat ini? Apa yang bisa diaplikasikan?" },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Metode Tafsir Tahlili",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan cara kerja التَّفْسِيرُ التَّحْلِيلِيُّ seperti yang diuji di kertas Azhar:
1. Ta'rif tafsir tahlili dan bedanya dengan tafsir ijmali, maudhu'i, dan muqaran.
2. Unsur-unsur yang dibahas per maqtha' (potongan ayat): الْمُنَاسَبَةُ، سَبَبُ النُّزُولِ، مَعَانِي الْمُفْرَدَاتِ، الْإِعْرَابُ، النُّكَتُ الْبَلَاغِيَّةُ، الْمَعْنَى الْإِجْمَالِيُّ، مَا يُسْتَفَادُ مِنَ الْآيَاتِ.
3. Bentuk soal yang lahir dari tiap unsur (mis. "مَا مُنَاسَبَةُ ... لِمَا قَبْلَهَا؟"، "مَا إِعْرَابُ ...؟"، "مَا سِرُّ ...؟").
4. Urutan kerja yang bisa kuikuti setiap kali membedah ayat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tafsir Tahlili Satu Maqtha' (Demonstrasi Lengkap)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah secara tahlili ayat [SEBUTKAN SURAT & AYAT, mis. Al-Hujurat 1-3]:
1. Tulis ayatnya hanya kalau kamu yakin redaksinya; kalau ragu, minta aku menempelkannya dari mushaf dulu.
2. Munasabah dengan ayat sebelumnya dan sabab nuzul (sebut riwayatnya hanya kalau yakin).
3. Makna mufradat kunci (Arab berharakat + arti) dan i'rab bagian yang penting.
4. Nukat balaghiyyah: taqdim-ta'khir, pengulangan, pilihan kata — jawab dengan pola "حِكْمَةُ ... / سِرُّ ...".
5. Makna ijmali lalu faedah dan hukum yang diambil.

Rujuk penjelasan Ibnu Katsir, Ar-Razi, atau Az-Zuhaili hanya kalau kamu yakin isinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Soal 'Hikmah' & 'Sirr' (Nukat Balaghiyyah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Tafsir Azhar banyak menanyakan "مَا حِكْمَةُ ..." dan "مَا سِرُّ ...". Ajari aku menjawabnya untuk surat [SEBUTKAN SURAT, mis. Al-Hujurat, Adz-Dzariyat]:
1. Jenis nukat yang sering ditanya: تَكْرَارُ النِّدَاءِ، التَّقْدِيمُ وَالتَّأْخِيرُ، الْعُدُولُ عَنْ ... إِلَى ...، الْمُغَايَرَةُ بَيْنَ الْجُمْلَتَيْنِ، الْإِفْرَادُ وَالْجَمْعُ، الِاسْتِفْهَامُ وَغَرَضُهُ.
2. Untuk tiap jenis: satu contoh dari surat itu dan kerangka jawaban 2–3 kalimat dalam bahasa Arab.
3. Kesalahan yang membuat jawaban "sirr" dianggap dangkal oleh mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Munasabah & Asbab An-Nuzul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua alat penting tafsir tahlili:
1. الْمُنَاسَبَةُ: ta'rif, jenis (antar ayat, antar surat, awal-akhir surat), dan cara menulis jawaban "مَا مُنَاسَبَةُ الْآيَةِ لِمَا قَبْلَهَا؟" dalam 2–3 kalimat.
2. أَسْبَابُ النُّزُولِ: faedahnya, kaidah "الْعِبْرَةُ بِعُمُومِ اللَّفْظِ لَا بِخُصُوصِ السَّبَبِ", dan sikap terhadap riwayat yang lemah.
3. Contoh keduanya dari surat [SEBUTKAN SURAT] — riwayat hanya yang kamu yakini sumbernya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Mufradat & I'rab Surat Muqarrar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan untuk ayat [SEBUTKAN SURAT & AYAT]:
1. Kolom: kata (Arab berharakat) | makna dalam konteks ayat | i'rab singkat bila sering ditanya | catatan balaghah.
2. Hanya kata yang memang penting untuk soal makna dan i'rab — jangan semua kata.
3. Setelah tabel: 5 soal "مَا مَعْنَى ...؟" dan "مَا إِعْرَابُ ...؟". Jangan beri jawabannya dulu.

Kalau kamu ragu pada redaksi ayatnya, minta aku menempelkannya dari mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Ringkasan Per Maqtha' untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Surat muqarrar-ku: [SEBUTKAN SURAT & BATAS AYAT]. Buatkan ringkasan hafalan per maqtha':
1. Bagi ke maqtha'-maqtha' sesuai tema.
2. Untuk tiap maqtha': tema, munasabah dengan sebelumnya, 2–3 nukat yang layak jadi soal "حِكْمَةُ/سِرُّ", dan faedahnya.
3. Semua istilah dan potongan ayat dalam Arab berharakat — potongan ayat hanya yang kamu yakini redaksinya.
4. Tutup dengan tabel satu halaman (maqtha' | tema | nukat | faedah).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar tafsirku: [SEBUTKAN SURAT & BATAS AYAT]. Buatkan jadwal muraja'ah:
1. Bagi per maqtha' sesuai beban (ayat panjang dipecah).
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: munasabah, makna mufradat, satu i'rab, satu nukat "سِرّ".
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | maqtha' | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Gaya Kertas: Qala Ta'ala ... Al-Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan seperti kertas Tafsir Tahlili Azhar untuk ayat [SEBUTKAN SURAT & AYAT]:
1. Kutip awal ayat dengan pola "قَالَ تَعَالَى: {...} الْآيَاتِ" — hanya redaksi yang kamu yakini.
2. Di bawahnya 6–8 sub-soal pendek dalam bahasa Arab: مُنَاسَبَةُ الْآيَةِ لِمَا قَبْلَهَا، مَا مَعْنَى ...، عَلَامَ يَدُلُّ ...، مَا إِعْرَابُ ...، مَا حِكْمَةُ ...، مَا سِرُّ الْمُغَايَرَةِ بَيْنَ ...، مَا الْمُرَادُ بِـ....
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per sub-soal dan beri jawaban model singkat dalam bahasa Arab.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill I'rab & Nukat dari Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih dua keterampilan yang sering ditanya untuk ayat [SEBUTKAN SURAT & AYAT]:
1. 5 soal i'rab: "مَا إِعْرَابُ ...؟" untuk kata atau jumlah yang penting.
2. 5 soal nukat: "مَا سِرُّ ...؟" atau "مَا حِكْمَةُ ...؟".
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi i'rab kata per kata dan tunjukkan kaitan i'rab dengan makna bila ada.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Tafsir Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menafsirkan ayat [SEBUTKAN SURAT & AYAT] secara tahlili (di bawah). Koreksi seperti dosen:
1. Unsur tahlili yang sudah ada dan yang terlewat (munasabah, mufradat, i'rab, nukat, faedah).
2. Kekeliruan makna atau istinbath, dengan alasan.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Versi perbaikan yang ringkas.

Tafsiranku:
[TEMPEL TAFSIRANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tafsir Tahlili (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Tafsir Tahlili dari muqarrar [SEBUTKAN SURAT & BATAS AYAT]:
1. Dua السؤال, masing-masing dua bagian (أ) dan (ب), tiap bagian mengutip awal ayat "قَالَ تَعَالَى: {...} الْآيَاتِ" — hanya redaksi yang kamu yakini.
2. Di tiap bagian 4–6 pertanyaan beruntun seperti kertas asli: حِكْمَةُ التَّكْرَارِ، مُنَاسَبَةُ ... لِمَا سَبَقَهُ، مَعْنَى ...، عَلَامَ يَدُلُّ ...، إِعْرَابُ ...، حِكْمَةُ تَقْدِيمِ ...، سِرُّ الْعُدُولِ أَوِ الْمُغَايَرَةِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Tafsir untuk muqarrar [SEBUTKAN SURAT & BATAS AYAT]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: bacakan (tulis) awal ayat lalu tanya makna, munasabah, atau sirr-nya.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), maqtha' yang lemah, dan 3 hal yang harus kuperbaiki.

Tulis ayat hanya yang kamu yakini redaksinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tafsir Tahlili",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN SURAT & BATAS AYAT]. Bantu aku menyusun strategi ujian:
1. Untuk tiap maqtha': jenis pertanyaan yang cocok (munasabah, makna, i'rab, hikmah/sirr, faedah) dan satu contoh redaksinya dalam bahasa Arab.
2. Nukat dan i'rab yang wajib kukuasai per maqtha'.
3. Cara menulis jawaban "سِرّ" dan "مُنَاسَبَة" yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim ayat tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi tafsir dan catatanku berantakan. Bantu aku:
1. Rapikan per ayat atau maqtha': munasabah → mufradat → i'rab → nukat → faedah, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah dan potongan ayat — potongan ayat hanya yang kamu yakini redaksinya.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi ayat [SEBUTKAN SURAT & AYAT], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru dari sisi makna, munasabah, dan nukat.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Bandingkan Penafsiran antar Mufassir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk ayat [SEBUTKAN SURAT & AYAT], bandingkan pendekatan mufassir:
1. Ibnu Katsir (bil ma'tsur), Ar-Razi dalam Mafatih Al-Ghaib (bir ra'yi dan kalam), dan Az-Zuhaili dalam At-Tafsir Al-Munir — hanya isi yang kamu yakini dari kitab itu.
2. Titik sepakat dan titik beda, dengan alasan perbedaannya.
3. Tabel: mufassir | pendekatan | pokok penafsiran | catatan.

Kalau kamu tidak yakin isi salah satu kitab untuk ayat ini, katakan terus terang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Ayat Ahkam: Istinbath Hukum dari Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari ayat [SEBUTKAN SURAT & AYAT], tunjukkan cara mufassir mengambil hukum:
1. Hukum-hukum yang diambil dan wajh dalalah-nya (dari lafazh apa hukum itu dipahami).
2. Khilaf fuqaha dalam memahami ayat ini dan sebabnya, bila ada.
3. Kaidah tafsir atau ushul yang terpakai.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Faedah Tarbawi & Dakwah dari Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Gali faedah dari ayat [SEBUTKAN SURAT & AYAT] seperti bagian "مَا يُسْتَفَادُ مِنَ الْآيَاتِ":
1. 5–7 faedah (akidah, akhlak, tarbiyah, dakwah), masing-masing ditulis dalam bahasa Arab singkat + arti.
2. Untuk tiap faedah: lafazh ayat yang menjadi sandarannya.
3. Satu penerapan nyata untuk kehidupan mahasiswa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "nahwu",
    name: "Nahwu",
    nameArabic: "النحو",
    category: "lughawi",
    fakultas: ["ushuluddin", "syariah", "lughah", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_lughah", "dirasat_ushuluddin"],
    tingkat: ["mustawa", "1", "2", "3", "4"],
    description: "Ilmu yang mempelajari kaidah penyusunan kalimat Arab — i'rab, kedudukan kata, hukum jumlah ismiyyah dan fi'liyyah. Pondasi semua ilmu syar'i.",
    descriptionArabic: "علم يبحث في قواعد تركيب الجملة العربية وإعرابها",
    kitabUtama: [
      { nama: "Al-Ajurrumiyyah",     arabic: "الآجرومية",        penulis: "Ibnu Ajurrum" },
      { nama: "Alfiyah Ibnu Malik",  arabic: "ألفية ابن مالك",   penulis: "Ibnu Malik" },
      { nama: "Qatr An-Nada",        arabic: "قطر الندى",         penulis: "Ibnu Hisyam" },
      { nama: "Syarh Ibnu 'Aqil",   arabic: "شرح ابن عقيل",      penulis: "Ibnu 'Aqil" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Hafal kaidah, drill matan, parsing kitab",     why: "Nahwu butuh hafalan matan klasik. NotebookLM bisa di-upload Alfiyah/Ajurrumiyyah lalu drill berdasarkan source — tidak halusinasi." },
      { tool: "claude",     rank: 2, strength: "I'rab kalimat, syarah ibarah klasik",           why: "Claude excellent parsing kalimat Arab berharakat, analisis i'rab kompleks, dan menjelaskan ibarah kitab klasik dengan akurat." },
    ],
    tutorial: {
      overview: "Cara pakai AI untuk Nahwu — dari kaidah sampai i'rab kompleks.",
      steps: [
        { title: "Pilih AI sesuai kebutuhan",    body: "Mau hafal matan? Pakai NotebookLM dengan upload PDF kitab. Mau i'rab? Pakai Claude untuk parsing kalimat." },
        { title: "Tulis kalimat dengan harakat", body: "Selalu tulis kalimat Arab dengan harakat lengkap saat minta i'rab. Ini critical untuk akurasi AI." },
        { title: "Tanya bertahap",               body: "Jangan langsung 'jelaskan bab x lengkap'. Mulai dari definisi → tanda → contoh → aplikasi." },
        { title: "Verifikasi dengan kitab",      body: "Setelah AI jawab, cek dengan Alfiyah Ibnu Malik atau syarah-nya. AI bisa salah kutip bait Alfiyah." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Nahwu (Marfu'at, Manshubat, Majrurat)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan peta besar (خَرِيطَة) ilmu Nahwu supaya aku punya kerangka utuh sebelum masuk detail bab:
1. Tiga kelompok besar: الْمَرْفُوعَات، الْمَنْصُوبَات، الْمَجْرُورَات — plus الْمَجْزُومَات untuk fi'il mudhari'.
2. Anggota tiap kelompok dengan istilah Arab berharakat dan artinya, masing-masing satu kalimat fungsi + satu contoh pendek.
3. Tandai bab yang biasanya dipelajari di tingkat awal dan yang di tingkat lanjut.
4. Tutup dengan 3 pertanyaan cepat untuk mengecek apakah aku sudah menangkap petanya.

Format: outline bercabang (kelompok → anggota → contoh), bukan paragraf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Konsep I'rab dan Bina secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan fondasi الْإِعْرَاب dan الْبِنَاء sampai aku bisa menerapkannya sendiri:
1. Ta'rif i'rab dan bina secara bahasa dan istilah (teks Arab berharakat + arti).
2. Tanda i'rab asli (harakat) dan tanda pengganti (huruf, hadzf) — kapan masing-masing dipakai.
3. Mana yang mu'rab dan mana yang mabni dari isim, fi'il, dan harf, beserta alasannya.
4. Demonstrasi: satu kalimat, i'rab kata per kata dengan redaksi i'rab yang biasa ditulis di lembar jawaban Azhar.
5. Satu kalimat latihan untukku — jangan beri jawabannya sebelum aku mencoba.

Format: subjudul per poin, contoh selalu berharakat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Bab Sulit: Isytighal, Tanazu', dan Naib Fa'il",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tiga bab yang sering bikin thalib bingung, satu per satu:
1. الِاشْتِغَال — kaidah inti, kapan isim yang didahulukan wajib nashab, wajib rafa', atau boleh dua-duanya.
2. التَّنَازُع — dua 'amil berebut satu ma'mul: pendapat Bashrah dan Kufah tentang 'amil yang diutamakan.
3. نَائِبُ الْفَاعِل — cara mengubah fi'il ma'lum ke majhul dan apa saja yang boleh menggantikan fa'il.

Untuk tiap bab: ta'rif, kaidah inti dalam 2–3 poin, 2 contoh berharakat, dan satu kesalahan yang paling sering dilakukan thalib.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Perbedaan Pendapat Bashrah vs Kufah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan khilaf madrasah Bashrah dan Kufah untuk topik [SEBUTKAN TOPIK, mis. 'amal "kana", rafa' fi'il mudhari'] :
1. Pendapat masing-masing madrasah dan 'illat-nya.
2. Contoh yang dipakai tiap pihak.
3. Pendapat mana yang dipegang dalam kitab muqarrar (mis. Syarh Ibnu 'Aqil atau Qatr An-Nada), kalau kamu yakin.
4. Kenapa khilaf ini penting saat membaca syarah.

Format: tabel perbandingan (Bashrah | Kufah) lalu kesimpulan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Matan Alfiyah per Bab dengan Pemahaman",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] dari Alfiyah Ibnu Malik.

Bantu aku menghafal bait Alfiyah bab [SEBUTKAN BAB, mis. al-mubtada' wal khabar] dengan paham, bukan sekadar hafal bunyi:
1. Tulis bait-baitnya berharakat hanya kalau kamu yakin teksnya persis. Kalau ragu, bilang dan minta aku menempelkan baitnya.
2. Pecah tiap bait jadi potongan makna, lalu tunjukkan kaidah yang dikandungnya.
3. Tandai kata kunci tiap bait yang menjadi inti kaidah.
4. Beri jembatan keledai untuk bait yang sulit.
5. Akhiri dengan tes: sebut awal bait, aku lanjutkan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Tanda I'rab untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan tanda i'rab:
1. Baris: isim mufrad, jamak taksir, jamak mudzakkar salim, jamak muannats salim, mutsanna, al-asma' al-khamsah, al-af'al al-khamsah, isim ghairu munsharif, fi'il mudhari' mu'tal akhir.
2. Kolom: rafa', nashab, jar/jazm — isi dengan tandanya (berharakat).
3. Satu contoh kata per baris.
4. Tandai dengan ⚠️ sel yang paling sering jadi jebakan, seperti jamak muannats salim yang dinashab dengan kasrah dan isim ghairu munsharif yang dijar dengan fathah.

Setelah tabel, uji aku dengan 5 kata acak: aku sebutkan tandanya, kamu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Kaidah Nahwu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. kalam, i'rab, mubtada' khabar, kana wa akhawatuha].

Buatkan jadwal muraja'ah:
1. Urutkan bab dari yang paling mendasar ke turunannya.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai hari imtihan.
3. Tiap sesi punya cara menguji diri yang konkret (i'rab 3 kalimat, sebut kaidah tanpa melihat, perbaiki kalimat salah).
4. Sisakan 2 hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "10 Soal I'rab Bertingkat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku 10 kalimat berharakat untuk di-i'rab, fokus bab [SEBUTKAN BAB, mis. al-manshubat atau "campuran"]:
1. Bertingkat: 4 mudah, 4 sedang, 2 sulit. Sebagian boleh diambil dari ayat yang kamu yakini teksnya.
2. Tandai kata yang harus di-i'rab dengan garis bawah atau tanda kurung, seperti instruksi أَعْرِبْ مَا تَحْتَهُ خَطٌّ.
3. JANGAN beri jawaban. Tunggu i'rab-ku.
4. Setelah aku jawab: koreksi kata per kata, tulis redaksi i'rab yang benar, dan jelaskan kaidah di balik kesalahanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Tashwib: Perbaiki Kalimat yang Salah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe صَوِّبِ الْخَطَأَ مَعَ التَّعْلِيلِ yang sering keluar di kertas ujian:
1. Buat satu paragraf pendek berharakat (4–6 kalimat) yang berisi 5 kesalahan nahwu, dari bab [SEBUTKAN BAB, mis. al-mubtada' wal khabar atau "campuran"].
2. Variasikan kesalahannya: tanda i'rab, muthabaqah (kesesuaian), 'amal nawasikh, idhafah, jamak dan mutsanna.
3. JANGAN tunjukkan letak kesalahan. Aku yang menemukan dan membetulkannya dengan ta'lil.
4. Setelah aku jawab: nilai per kesalahan (ketemu? benar? ta'lil tepat?), lalu tunjukkan yang terlewat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Tamtsil & Tahwil (Buat dan Ubah Kalimat)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan dua tipe soal yang sering keluar di ujian Nahwu Azhar, untuk bab [SEBUTKAN BAB, mis. kana wa akhawatuha, naib al-fa'il]:
1. مَثِّلْ لِمَا يَأْتِي فِي جُمَلٍ مُفِيدَةٍ — beri 5 perintah membuat contoh (mis. "khabar inna berupa jumlah fi'liyyah").
2. حَوِّلِ التَّرَاكِيبَ الْآتِيَةَ وَغَيِّرْ مَا يَلْزَمُ — beri 5 kalimat untuk diubah (mis. dari ma'lum ke majhul, atau dimasuki nasikh).
3. JANGAN beri jawaban. Tunggu jawabanku untuk kedua bagian.
4. Koreksi: benar/salah per nomor, perbaikan berharakat, dan kaidah yang dipakai.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Nahwu (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Nahwu untuk bab [SEBUTKAN BAB, mis. "semester ini" atau al-fa'il sampai al-mustatsna]:
1. Tiga atau empat السؤال, masing-masing dengan sub-soal أ- ب- ج-.
2. Pakai pola soal yang benar-benar keluar di kertas Nahwu Azhar: اُذْكُرْ ... مَعَ التَّمْثِيلِ، مَا حُكْمُ ... فِي الْجُمَلِ الْآتِيَةِ، مَثِّلْ لِمَا يَأْتِي فِي جُمَلٍ مُفِيدَةٍ، حَوِّلِ التَّرَاكِيبَ، اِسْتَخْرِجْ مِنَ النَّصِّ، صَوِّبِ الْخَطَأَ مَعَ التَّعْلِيلِ، أَعْرِبْ مَا تَحْتَهُ خَطٌّ.
3. Kalau fakultasku Syariah, tambahkan satu السؤال Sharaf (mis. زِنِ الْكَلِمَاتِ، اِضْبِطْ بِالشَّكْلِ، صواب أم خطأ مع التصحيح), karena kertas Nahwu di sana memuat bagian Sharaf.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Nahwu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Nahwu untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Ajukan satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, i'rab spontan satu kalimat, 'illat kaidah, atau syahid.
2. Tunggu jawabanku sebelum lanjut.
3. Beri umpan balik singkat seperti penguji (apa yang kurang dari jawabanku), lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang masih lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Nahwu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang paling cocok keluar (hafalan ta'rif dan pembagian, tamtsil, i'rab, tashwib, hukm) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Kaidah dan pembagian yang wajib hafal persis karena biasa ditanya dengan اُذْكُرْ.
3. Kesalahan yang paling sering menurunkan nilai: i'rab tanpa menyebut tanda, contoh yang bukan جُمْلَة مُفِيدَة, ta'lil yang tidak disebut.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal, bukan bocoran.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Nahwu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi poin kaidah yang terstruktur, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah dan contoh Arab yang kutulis tanpa harakat.
3. Tandai (?) bagian yang kelihatannya terpotong atau perlu kutanyakan lagi ke syaikh. Jangan menambal dengan tebakan.
4. Tutup dengan ringkasan 5 poin inti dan 3 pertanyaan untuk muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Setelah Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang kaidahnya dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa bagian mana yang tepat, kurang lengkap, atau keliru.
2. Koreksi yang keliru dengan kaidah yang benar dan contoh berharakat.
3. Ajukan 3 pertanyaan yang menguji pemahaman, bukan hafalan — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Telusuri Syawahid Kaidah (Al-Qur'an, Hadits, Syi'r)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk kaidah [SEBUTKAN KAIDAH, mis. jawaz taqdim al-khabar], tunjukkan syawahid-nya:
1. Syahid dari Al-Qur'an dan وَجْهُ الِاسْتِشْهَاد (bagian mana yang jadi bukti dan kenapa).
2. Syahid dari syi'r Arab yang masyhur di kitab nahwu, hanya bila kamu yakin baitnya.
3. Bagaimana ulama nahwu memakai syahid itu untuk menetapkan kaidah, dan adakah syahid yang diperselisihkan.

Lebih baik sedikit syahid yang pasti daripada banyak yang meragukan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Aplikasi Nahwu untuk Membaca Kitab Turats",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin nahwu-ku terpakai saat membaca kitab gundul. Dari teks di bawah:
1. Beri harakat lengkap.
2. I'rab kata-kata kunci yang menentukan makna.
3. Tunjukkan tempat yang bisa dibaca dua cara dan bagaimana i'rab mengubah maknanya.
4. Daftar pola nahwu yang sering muncul di kitab turats dari teks ini, supaya aku kenali lain kali.

Teks:
[TEMPEL TEKS GUNDUL]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Nahwu dengan Balaghah & Makna",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bagaimana pilihan nahwu melahirkan makna balaghi, untuk fenomena [SEBUTKAN FENOMENA, mis. taqdim wa ta'khir, hadzf, ta'rif wa tankir]:
1. Kaidah nahwunya: susunan asal dan kapan boleh menyimpang.
2. Makna balaghi yang muncul dari penyimpangan itu (mis. taqdim untuk ikhtishash).
3. Dua contoh ayat yang kamu yakini, dengan penjelasan maknanya.
4. Manfaatnya untuk tafsir dan memahami teks.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    }
  },

  {
    id: "ushul-fiqh",
    name: "Ushul Fiqh",
    nameArabic: "أصول الفقه",
    category: "fiqhi",
    fakultas: ["ushuluddin", "syariah", "dirasat", "dirasat-banin"],
    jurusan: ["dirasat_syariah"],
    tingkat: ["1", "2", "3", "4", "5", "pasca"],
    description: "Ilmu yang membahas dalil-dalil syar'i dan kaidah-kaidah istinbat hukum dari dalil tersebut. Pondasi semua ijtihad fiqhi.",
    descriptionArabic: "علم القواعد التي يتوصل بها إلى استنباط الأحكام الشرعية من أدلتها التفصيلية",
    kitabUtama: [
      { nama: "Al-Waraqat",     arabic: "الورقات",       penulis: "Imam Al-Juwayni" },
      { nama: "Lubbul Ushul",   arabic: "لب الأصول",     penulis: "Zakariya Al-Anshari" },
      { nama: "Jam'ul Jawami'", arabic: "جمع الجوامع",   penulis: "Tajuddin As-Subki" },
      { nama: "Al-Mustashfa",   arabic: "المستصفى",      penulis: "Imam Al-Ghazali" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis kaidah, navigasi kitab ushul, jadal antar madzhab", why: "Ushul Fiqh punya banyak istilah teknis dan struktur logis yang complex. Claude excel di reasoning bertingkat dan komparasi madzhab." },
      { tool: "notebooklm",  rank: 2, strength: "Drill matan Al-Waraqat, navigasi syarah",                   why: "Untuk hafal matan dan drill dengan source kitab, NotebookLM aman dari halusinasi." },
    ],
    tutorial: {
      overview: "Cara pakai AI untuk Ushul Fiqh — dari kaidah sampai aplikasi.",
      steps: [
        { title: "Identifikasi bab",               body: "Ushul Fiqh punya 4 bab utama: Mashadir (sumber), Dalalat (cara dalil tunjuk), Ijtihad, dan Hukum Syar'i. Identifikasi bab dulu sebelum tanya AI." },
        { title: "Bedakan istilah dengan teliti",  body: "Banyak istilah ushul mirip tapi beda (mis. 'illah vs hikmah, manthuq vs mafhum). Selalu minta AI jelaskan perbedaan." },
        { title: "Cek perbedaan madzhab",          body: "Hampir setiap masalah ushul ada khilaf antar madzhab. Selalu tanya komparasi Jumhur vs Hanafi vs Maliki vs Syafi'i vs Hanbali." },
        { title: "Aplikasi ke fiqh",               body: "Ushul tidak akan stick di kepala tanpa aplikasi. Selalu minta contoh aplikasi kaidah ushul ke masalah fiqh konkret." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ushul Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh Ushul Fiqh:
1. Ta'rif ushul fiqh بِالْمَعْنَى الْإِضَافِيِّ وَاللَّقَبِيِّ, غَايَتُهُ, dan bedanya dengan fiqh dan qawa'id fiqhiyyah.
2. Bagian besar: الْحُكْمُ الشَّرْعِيّ، الْأَدِلَّة، دَلَالَاتُ الْأَلْفَاظ، الِاجْتِهَادُ وَالتَّقْلِيد، التَّعَارُضُ وَالتَّرْجِيح.
3. Dua thariqah penulisan: mutakallimin dan fuqaha (Hanafiyah), dengan ciri masing-masing.
4. Siapa yang pertama menulis ushul fiqh, nama kitabnya, dan sebabnya — ini sering ditanyakan.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Hukum Syar'i dan Pembagiannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab الْحُكْمُ الشَّرْعِيّ yang jadi pintu ushul fiqh:
1. Ta'rif hukum syar'i menurut ushuliyyin dan menurut fuqaha, dan letak perbedaannya.
2. Hukum taklifi dan pembagian wajib: mu'ayyan vs mukhayyar, mudhayyaq vs muwassa', 'aini vs kifa'i — masing-masing dengan contoh.
3. Hukum wadh'i: sabab, syarth, mani', shihhah, fasad, rukhshah, 'azimah.
4. Satu soal pendek untuk mengujiku — jangan beri jawabannya dulu.

Format: subjudul per pembagian, contoh selalu dari nash atau furu' fiqh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dilalat Alfazh ('Am, Khash, Musytarak, Amr, Nahy)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab دَلَالَاتُ الْأَلْفَاظ untuk topik [SEBUTKAN TOPIK, mis. al-'am dan takhshish, al-musytarak, al-amr]:
1. Ta'rif (teks Arab berharakat + arti) dan pembagiannya.
2. وَجْهُ الْحَصْرِ pembagian itu bila ada — kertas ujian sering menanyakannya.
3. Kaidah utamanya dan khilaf ushuliyyin di dalamnya (mis. aqall al-jam', penggunaan musytarak untuk dua makna) dengan dalil tiap pendapat.
4. Perbedaan cara Hanafiyah dan mutakallimin bila ada.
5. Dua contoh dari nash.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Qiyas secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan qiyas sampai aku bisa menerapkannya:
1. Ta'rif dan empat rukun: ashl, far', hukm al-ashl, 'illah.
2. Syarat tiap rukun secara ringkas.
3. مَسَالِكُ الْعِلَّة: nash, ijma', sabr wa taqsim, munasabah — dengan contoh.
4. Satu qiyas lengkap dari furu' fiqh, diuraikan per rukun.
5. Kesalahan umum thalib: menyamakan 'illah dengan hikmah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kaidah Ushuliyyah Kunci",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal kaidah ushuliyyah bab [SEBUTKAN BAB, mis. al-amr wan-nahy, al-'am wal-khash]:
1. Daftar kaidahnya dalam redaksi Arab baku, berharakat + arti.
2. Untuk tiap kaidah: satu contoh penerapan pada nash atau furu'.
3. Tandai kaidah yang diperselisihkan dan siapa yang menyelisihinya, hanya kalau kamu yakin.
4. Tes: sebut awal kaidah, aku lanjutkan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Istilah Ushul yang Sering Tertukar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel istilah ushul untuk bab [SEBUTKAN BAB]:
1. Kolom: istilah (Arab berharakat) | ta'rif singkat | contoh.
2. Kelompokkan pasangan yang sering tertukar: 'am vs muthlaq, mujmal vs musykil, rukun vs syarat, muharram li dzatihi vs li ghairihi.
3. Setelah tabel: 5 soal مَيِّزِ الصَّوَابَ مِنَ الْخَطَأِ dan 3 soal أَكْمِلِ الْعِبَارَاتِ dari isi tabel. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. mabadi', al-hukm asy-syar'i, al-wajib]. Buatkan jadwal muraja'ah:
1. Urutkan dari mabadi' dan hukum syar'i ke adillah, dilalat, lalu ta'arudh.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, pembagian beserta wajh al-hashr, satu tathbiq.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Dirasah Nashshiyyah (Qala Asy-Syarih)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Ushul Azhar hampir selalu memuat الدِّرَاسَةُ النَّصِّيَّة: قَالَ الْمُصَنِّفُ / الشَّارِحُ "..." lalu beberapa pertanyaan. Dari potongan kitab muqarrar-ku di bawah:
1. Buat 4–5 soal seperti di kertas ujian: مَنْ هُوَ الْمُصَنِّفُ، مَا مَعْنَى قَوْلِهِ...، عَرِّفْ ... مَعَ التَّمْثِيلِ، اُذْكُرِ الْأَقْسَامَ، بَيِّنِ الْخِلَافَ مَعَ الدَّلِيلِ، مَيِّزِ الصَّوَابَ مِنَ الْخَطَأِ.
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Setelah aku jawab: nilai per soal, lengkapi yang kurang, dan tunjukkan redaksi yang lebih tepat.

Nash dari kitab:
[TEMPEL NASH KITAB]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Takhrij Furu' 'ala Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku melihat kaidah ushul di balik hukum fiqh, untuk bab [SEBUTKAN BAB, mis. al-amr, al-'am]:
1. Tulis 6 hukum furu' (sebagian yang diperselisihkan madzhab).
2. JANGAN beri jawaban. Untuk tiap nomor aku sebutkan kaidah ushul yang menjadi dasarnya dan cara penerapannya.
3. Koreksi per nomor: kaidah yang benar, cara kerjanya, dan bila khilaf furu'-nya lahir dari khilaf kaidah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Analisis Dilalah Nash",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menganalisis dilalah nash untuk bab [SEBUTKAN BAB, mis. al-'am wal-khash, al-mujmal wal-mubayyan]:
1. Beri 6 potongan ayat atau hadits yang kamu yakini teksnya, dengan sumbernya.
2. JANGAN beri jawaban. Aku tentukan jenis dilalah-nya ('am, khash, muthlaq, muqayyad, mujmal, amr, nahy) dan hukum yang diambil.
3. Koreksi per nomor dan jelaskan kaidah dilalah yang dipakai.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Ushul (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Ushul Fiqh untuk bab [SEBUTKAN BAB, mis. "semester ini" atau al-hukm asy-syar'i]:
1. Bagian soal umum dan bagian الدِّرَاسَةُ النَّصِّيَّة, masing-masing dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Ushul Azhar: عَرِّفْ ... بِالْمَعْنَى الْإِضَافِيِّ وَاللَّقَبِيِّ، مَا وَجْهُ الْحَصْرِ فِي...، حَرِّرْ مَحَلَّ النِّزَاعِ وَاذْكُرِ الْأَقْوَالَ مَعَ دَلِيلِ كُلِّ قَوْلٍ، اِشْرَحِ الْفَرْقَ بَيْنَ...، أَكْمِلِ الْعِبَارَاتِ، مَيِّزِ الصَّوَابَ مِنَ الْخَطَأِ.
3. Untuk dirasah nashshiyyah, tulis potongan nash hanya kalau kamu yakin redaksinya; kalau tidak, minta aku menempelkan nash dari kitabku.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Ushul Fiqh untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, pembagian, khilaf dengan dalil, atau penerapan kaidah pada furu'.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif, wajh al-hashr, tahrir mahall an-niza', al-farq baina, dirasah nashshiyyah, benar/salah) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Ta'rif dan pembagian yang wajib hafal persis.
3. Cara menulis jawaban khilaf yang dapat nilai penuh: tahrir mahall an-niza' → pendapat → dalil tiap pendapat → tarjih.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per mas'alah: ta'rif → pembagian → khilaf dan dalil → contoh, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi Ushul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan ta'rif yang benar dan contoh.
3. Ajukan 3 pertanyaan penerapan — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Ta'arudh & Tarjih antar Dalil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan التَّعَارُضُ وَالتَّرْجِيح:
1. Ta'rif ta'arudh dan syarat-syaratnya.
2. Cara penyelesaian: al-jam', an-naskh, at-tarjih, at-tasaqut — dan perbedaan urutannya antara Hanafiyah dan jumhur.
3. Beberapa murajjihat yang masyhur (dari sisi sanad, matan, dan hal luar).
4. Satu contoh dua nash yang tampak bertentangan dan cara ulama menyelesaikannya, dengan nash yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Istinbath Satu Hukum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ambil hukum [SEBUTKAN HUKUM, mis. wajibnya niat dalam wudhu], lalu bedah proses istinbath-nya:
1. Dalil yang dipakai dan jenisnya.
2. Dilalah atau kaidah ushul yang bekerja.
3. 'Illah bila ada qiyas.
4. Bila ada madzhab yang berbeda: di kaidah mana jalannya berpisah.

Tujuannya melihat ushul bekerja nyata, bukan teori.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Thariqah Mutakallimin vs Thariqah Fuqaha",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua metode penulisan ushul fiqh:
1. Thariqah al-mutakallimin dan thariqah al-fuqaha (Hanafiyah): ciri, cara berdalil, dan kelebihan masing-masing.
2. Thariqah penggabungan (al-jam' baina ath-thariqatain) yang muncul belakangan.
3. Contoh kitab tiap thariqah, hanya kalau kamu yakin.
4. Manfaatnya saat membaca kitab muqarrar dari thariqah yang berbeda.

Format: tabel perbandingan, lalu 3 poin manfaat.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    }
  },

  /* ============================================================
     BATCH 1 — QURANI & HADITSI (11 Maddah)
     ============================================================ */

  {
    id: "quran-tahfidz",
    name: "Al-Qur'an (Tahfidz & Tilawah)",
    nameArabic: "القرآن الكريم",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["1", "2", "3", "4", "pasca"],
    description: "Hafalan dan tilawah Al-Qur'an dengan tajwid yang benar. Persiapan tasmi', manajemen murajaah, dan penanganan mutasyabihat lafzhi.",
    descriptionArabic: "حفظ القرآن وتلاوته بالتجويد الصحيح",
    kitabUtama: [
      { nama: "Mushaf Madinah",           arabic: "المصحف المدني",               penulis: "Majma' Malik Fahd" },
      { nama: "At-Tibyan fi Adab Hamalatil Qur'an", arabic: "التبيان في آداب حملة القرآن", penulis: "Imam Nawawi" },
    ],
    recommendedAI: [
      { tool: "tarteel",    rank: 1, strength: "Koreksi tajwid real-time, drill hafalan interaktif",  why: "Tarteel mendengar bacaanmu langsung dan koreksi kalau ada kesalahan tajwid atau makhraj — spesialis hafalan dan tahsin Al-Qur'an, tidak ada AI lain yang bisa ini." },
      { tool: "notebooklm", rank: 2, strength: "Drill mutasyabihat, jadwal murajaah dari source",     why: "Upload mushaf atau daftar ayat mutasyabihat, lalu NotebookLM bisa drill tasmi' dari source yang tepat tanpa halusinasi teks ayat." },
      { tool: "gemini",     rank: 3, strength: "Cari audio murattil, tips tahsin tilawah",            why: "Gemini bisa browsing dan temukan referensi audio tilawah dari murattil tertentu untuk pendengar dan referensi tahsin." },
    ],
    tutorial: {
      overview: "AI bisa bantu sisi manajemen hafalan — bukan gantikan talaqqi musyafahah dengan guru.",
      steps: [
        { title: "Upload daftar mutasyabihat", body: "Buat dokumen berisi ayat-ayat yang mirip (mutasyabihat lafzhi) dan upload ke NotebookLM. Pakai sebagai bahan drill agar tidak salah di momen tasmi'." },
        { title: "Buat jadwal murajaah",       body: "Minta AI bantu susun jadwal spaced repetition sesuai jumlah hafalan yang dimiliki dan target murajaah harian." },
        { title: "Identifikasi titik rawan",   body: "Minta AI identifikasi tempat-tempat dalam surah yang sering keliru — permulaan juz, ayat setelah sajdah, tempat yang mirip dengan surah lain." },
        { title: "Tahsin tetap butuh guru",    body: "Untuk makhraj, sifat huruf, dan tajwid praktis, AI hanya bantu pemahaman teori. Latihan suara wajib dengan guru atau murattil rekaman." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Strategi Menghafal Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun strategi tahfidz yang cocok untuk ujian Azhar, yang diuji secara tahriri (menulis ayat dari hafalan) dan syafawi:
1. Prinsip hifzh jadid dan muraja'ah, dan porsi yang sehat untuk keduanya.
2. Metode menghafal: per ayat, per halaman mushaf, talqin, tasmi', dan menulis ulang dari hafalan.
3. Kenapa latihan menulis penting untuk ujian tahriri (rasm, harakat, dan ayat yang tertukar).
4. Kesalahan umum penghafal dan cara menghindarinya.

Format: poin bernomor, tiap poin dengan satu langkah praktis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manajemen Hafalan & Muraja'ah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan sistem menjaga hafalan:
1. Muraja'ah qarib (hafalan dekat) dan ba'id (hafalan lama): porsi dan frekuensinya.
2. Cara membagi waktu harian antara hafalan baru, muraja'ah, dan latihan menulis.
3. Cara menangani ayat mutasyabihat yang sering tertukar.
4. Tanda hafalan mulai melemah dan cara memulihkannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Ayat Mutasyabihat (Mirip)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bagian [SEBUTKAN SURAT/JUZ, mis. Al-Baqarah 1–100], bantu aku dengan ayat mutasyabihat lafzhi:
1. Daftar ayat yang mirip dengan surat dan nomor ayatnya, hanya yang kamu yakini.
2. Pembeda halusnya (tambahan huruf, urutan kata, penutup ayat).
3. Kaidah atau asosiasi untuk mengingat pembedanya.

Teks ayat wajib kucek ke mushaf. Kalau kamu ragu pada satu teks, tulis nomor ayatnya saja dan minta aku membuka mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Adab & Keutamaan Penghafal Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan, merujuk At-Tibyan fi Adab Hamalatil Qur'an bila kamu yakin isinya:
1. Keutamaan menghafal dan mempelajari Al-Qur'an.
2. Adab penghafal: terhadap mushaf, saat membaca, dan terhadap guru.
3. Ancaman melupakan hafalan menurut ulama dan cara menjaganya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Rencana Hafalan Terjadwal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Target hafalanku: [SEBUTKAN TARGET, mis. Al-Baqarah dan Ali 'Imran untuk imtihan]. Waktu yang tersedia: [SEBUTKAN WAKTU, mis. 8 pekan].

Buatkan rencana:
1. Pembagian hafalan harian yang realistis (per halaman mushaf Madinah).
2. Jadwal muraja'ah qarib dan ba'id.
3. Satu sesi menulis dari hafalan tiap pekan untuk persiapan ujian tahriri.
4. Cadangan waktu untuk bagian yang sulit.

Format: tabel (pekan | hafalan baru | muraja'ah | latihan menulis).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Teknik Mengikat Hafalan dengan Makna",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bagian [SEBUTKAN AYAT/SURAT], bantu aku menghafal dengan memahami:
1. Tema besar dan alur perpindahan antar kelompok ayat.
2. Makna ringkas tiap kelompok ayat.
3. Kata kunci pembuka tiap ayat sebagai "jangkar" hafalan.
4. Asosiasi untuk bagian yang sulit.

Jangan menuliskan teks ayat panjang dari ingatan; cukup sebut nomor ayat dan kata pembukanya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Hafalan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Hafalanku saat ini: [SEBUTKAN HAFALAN, mis. juz 1–3]. Bagian yang paling rawan: [SEBUTKAN BAGIAN RAWAN, mis. akhir Al-Baqarah].

Buatkan jadwal muraja'ah:
1. Siklus harian dan mingguan sehingga seluruh hafalan terulang.
2. Porsi lebih untuk bagian yang rawan.
3. Satu cara menguji diri tiap sesi (tasmi' ke teman, menulis, atau sambung ayat).

Format: tabel (hari | bagian | cara menguji).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Tahriri: Tulis Ayat dari Hafalan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ujian tahfidz Azhar berbentuk tahriri: اُكْتُبْ مِنْ قَوْلِهِ تَعَالَى ﴿...﴾ إِلَى قَوْلِهِ تَعَالَى ﴿...﴾. Latih aku untuk bagian [SEBUTKAN SURAT/JUZ]:
1. Beri 5 soal dengan format itu. Cukup sebut surat dan nomor ayat awal–akhir, plus 2–3 kata pembuka ayat awal yang kamu yakini.
2. Aku menulis ayatnya dari hafalan.
3. Untuk koreksi, aku akan menempelkan teks mushaf yang benar (dari Quran.com atau Tanzil). Bandingkan tulisanku kata per kata dengan teks itu — bukan dengan ingatanmu — lalu tandai kata yang hilang, bertambah, tertukar, atau salah harakat.
4. Nilai tiap soal dari 10.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Sambung Ayat & Tebak Posisi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Uji hafalanku untuk bagian [SEBUTKAN SURAT/JUZ]:
1. Sebut surat dan nomor ayat (bukan teks panjang), lalu aku membacakan atau menuliskan ayat itu dan ayat sesudahnya.
2. Sesekali balik: beri 2–3 kata pembuka ayat yang kamu yakini, aku sebutkan surat dan nomornya.
3. Satu soal sekali jalan, tunggu jawabanku.
4. Setelah 10 soal, rekap bagian yang goyah.

Aku akan mengecek teks ke mushaf. Jangan menulis teks ayat yang tidak kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Koreksi Tulisan Hafalanku dengan Teks Mushaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis ayat dari hafalan, dan aku menempelkan teks mushaf yang benar di bawahnya. Bandingkan keduanya:
1. Kata per kata: yang hilang, bertambah, tertukar urutan, atau salah huruf/harakat.
2. Kelompokkan kesalahan: hafalan (lafazh) vs penulisan (rasm dan harakat).
3. Pola kesalahanku dan saran latihan untuk memperbaikinya.
4. Nilai dari 10 seperti mushahhih ujian tahriri.

Gunakan hanya teks mushaf yang kutempel sebagai acuan.

Tulisanku:
[TEMPEL TULISAN HAFALAN]

Teks mushaf:
[TEMPEL TEKS MUSHAF]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Simulasi Ujian Tahriri Tahfidz",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan.

Buatkan satu kertas ujian tahriri tahfidz untuk bagian [SEBUTKAN BAGIAN, mis. Al-Baqarah dan Ali 'Imran]:
1. Lima السؤال, masing-masing (١٠ درجات) dengan sub-soal أ dan ب, format: اُكْتُبْ مِنْ قَوْلِهِ تَعَالَى ﴿...﴾ إِلَى قَوْلِهِ تَعَالَى ﴿...﴾.
2. Cukup sebut surat, nomor ayat awal–akhir, dan kata pembuka yang kamu yakini; sebar soal merata di seluruh bagian.
3. Aku menjawab dengan menulis. Setelah itu aku menempelkan teks mushaf untuk soal-soal itu, dan kamu menilai tulisanku berdasarkan teks tersebut.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Ujian Syafawi Tahfidz",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk bagian [SEBUTKAN BAGIAN]:
1. Satu permintaan sekali jalan, dalam bahasa Arab: اِقْرَأْ مِنْ قَوْلِهِ تَعَالَى... (sebut surat dan nomor ayat), atau "apa ayat sesudahnya", atau "di surat mana ayat ini".
2. Aku menjawab secara tertulis atau merekam bacaanku sendiri; untuk mengecek bacaan dengan suara, aku akan memakai guru atau aplikasi seperti Tarteel.
3. Setelah 8 permintaan: rekap bagian yang goyah dan rencana perbaikan.

Jangan menulis teks ayat yang tidak kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Strategi & Prioritas Muraja'ah Menjelang Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bagian yang diujikan: [SEBUTKAN BAGIAN]. Bagian yang paling goyah: [SEBUTKAN BAGIAN GOYAH].

Bantu aku menyusun strategi H-14 sampai H-1:
1. Pembagian muraja'ah harian dengan porsi lebih untuk bagian goyah.
2. Latihan menulis dari hafalan minimal tiga kali, dengan fokus pada awal dan akhir ayat karena soal tahriri dimulai dan diakhiri di sana.
3. Daftar mutasyabihat yang harus dicek ulang.
4. Tips menulis rapi dan tenang di ruang ujian.

Format: tabel harian.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Catat Koreksi dari Guru Tahfidz",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah setor ke guru, aku punya catatan koreksi (di bawah). Bantu aku:
1. Rapikan jadi daftar: surat dan ayat → jenis kesalahan → koreksi guru.
2. Kelompokkan: kesalahan hafalan, tajwid, dan makharij.
3. Rencana perbaikan untuk setoran berikutnya.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Rencana Perbaikan Pasca-Setor",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bagian [SEBUTKAN BAGIAN] yang baru kusetor, ayat yang masih goyah adalah [SEBUTKAN AYAT GOYAH, mis. Al-Baqarah 102, 164]. Bantu aku:
1. Latihan fokus untuk ayat-ayat itu (menulis ulang, sambung dari ayat sebelumnya, mengikat dengan makna).
2. Jadwal muraja'ah khusus 7 hari untuk ayat-ayat itu.
3. Cara menguji diri sebelum setoran ulang.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Tadabbur Ayat yang Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bagian [SEBUTKAN AYAT/SURAT] yang kuhafal, bantu aku tadabbur:
1. Makna dan pelajaran tiap kelompok ayat, merujuk tafsir yang mu'tabar bila kamu yakin.
2. Kaitan tema antar kelompok ayat.
3. Pesan praktis untuk kehidupan.

Cukup sebut nomor ayat; aku membaca teksnya dari mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Hafalan dengan Tilawah yang Indah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Cara memadukan hafalan yang kuat dengan tilawah yang fasih.
2. Peran tajwid, waqf, dan ibtida' dalam bacaan hafalan.
3. Latihan praktis: talaqqi, mendengarkan qari mu'tabar, merekam dan mengevaluasi bacaan sendiri.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Menjaga Hafalan Seumur Hidup",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Sistem muraja'ah jangka panjang setelah lulus ujian.
2. Cara menyatukan muraja'ah dengan ibadah harian (shalat sunnah, qiyamul lail).
3. Langkah mengembalikan hafalan yang mulai pudar.

Format: tiga bagian dengan langkah bernomor.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tajwid",
    name: "Tajwid",
    nameArabic: "التجويد",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["1", "2", "3"],
    description: "Ilmu cara membaca Al-Qur'an dengan benar — makhorijul huruf, sifat huruf, hukum nun mati, mad, waqaf. Tajwid praktis wajib dengan guru; AI bantu sisi teori.",
    descriptionArabic: "علم يبحث في كيفية النطق بكلمات القرآن صحيحاً",
    kitabUtama: [
      { nama: "Tuhfatul Athfal",     arabic: "تحفة الأطفال",       penulis: "Sulaiman Al-Jamzuri" },
      { nama: "Matan Al-Jazariyyah", arabic: "متن الجزرية",         penulis: "Ibnul Jazari" },
      { nama: "Hidayatul Mustafid",  arabic: "هداية المستفيد",      penulis: "Muhammad Makki Nashr" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill matan Tuhfatul Athfal & Jazariyyah", why: "Tajwid teori membutuhkan hafalan matan nazham. NotebookLM dengan file matan bisa dipakai drill tasmi' tanpa halusinasi teks." },
      { tool: "claude",     rank: 2, strength: "Penjelasan kaidah tajwid & contoh aplikasi", why: "Claude bagus untuk menjelaskan kaidah (mis. hukum idgham, iqlab) dengan contoh kata dari Al-Qur'an yang tepat." },
    ],
    tutorial: {
      overview: "Tajwid punya dua dimensi: teori (bisa dengan AI) dan praktik (wajib dengan guru).",
      steps: [
        { title: "Pahami teori dulu",              body: "Gunakan AI untuk memahami kaidah tajwid secara teori — hukum nun mati, mad, sifat huruf. Ini bisa dipelajari mandiri." },
        { title: "Praktik WAJIB dengan guru",      body: "Makhraj, sifat huruf, dan cara baca yang benar wajib talaqqi musyafahah langsung. AI tidak bisa menilai apakah bacaanmu sudah benar." },
        { title: "Hafal matan nazham",             body: "Tuhfatul Athfal dan Jazariyyah adalah matan pokok. Upload ke NotebookLM untuk drill hafalan dengan source yang akurat." },
        { title: "Latihan identifikasi hukum",    body: "Setelah paham teori, latih identifikasi hukum tajwid dari teks ayat. Claude bisa bantu koreksi analisismu." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh ilmu tajwid sesuai level kuliah (bukan level anak-anak):
1. Ta'rif tajwid lughatan wa ishthilahan, hukum mempelajarinya dan mengamalkannya, serta bedanya lahn jali dan lahn khafi.
2. Ta'rif الْحَرْف secara istilah dan yang dimaksud dalam ilmu tajwid.
3. Bab besar: makharij, shifat, hukum-hukum yang timbul dari pertemuan huruf (nun, mim, lam, mitslan-mutajanisan-mutaqariban), tafkhim dan tarqiq, mad, waqf dan ibtida'.
4. Kitab matan yang dipakai (mis. Tuhfatul Athfal, Al-Jazariyyah, Asy-Syathibiyyah) dan tingkatannya.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Makharij Al-Huruf secara Rinci",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan makharij seperti yang dituntut kertas ujian:
1. المَخَارِجُ الرَّئِيسَة dan الْفَرْعِيَّة beserta jumlahnya menurut pendapat yang dipilih (mis. Ibnu Al-Jazari), dan pendapat lain (mis. Sibawaih, Al-Farra').
2. Huruf pada tiap makhraj, dengan rincian lisan dan halq.
3. Perbedaan pendapat tentang makhraj lam, nun, dan ra' (satu makhraj atau tiga).
4. Beda ya' madiyyah dan ya' tahtiyyah (serta wawu), dengan contoh.

Format: tabel (makhraj ra'isi | makhraj far'i | huruf).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Shifat Al-Huruf dan Perbandingan Kekuatannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan shifat al-huruf:
1. Faedah mengetahui makhraj dan shifat (makhraj membedakan kadar/tempat, shifat membedakan huruf yang semakhraj).
2. Shifat berpasangan (hams-jahr, syiddah-tawassuth-rakhawah, isti'la'-istifal, ithbaq-infitah, idzlaq-ishmat) dan shifat tunggal (shafir, qalqalah, lin, inhiraf, takrir, tafasysyi, istithalah).
3. Perbandingan kekuatan huruf, mis. kenapa tha' lebih kuat dari dal, huruf shafir yang terkuat dan terlemah, dan shifat yang membedakan dhad dari zha'.
4. Makna "حُرُوفُ الْإِصْمَاتِ مَمْنُوعَةٌ مِنَ انْفِرَادِهَا أُصُولًا فِي بَنَاتِ الْأَرْبَعَةِ وَالْخَمْسَةِ".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Hukum Pertemuan Huruf, Lam, dan Mad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab [SEBUTKAN BAB, mis. al-mitslan wal-mutajanisan, anwa' al-lamat, al-mad] dengan rumus kertas ujian: ta'rif (حَدّ) → pembagian → hukum → contoh:
1. Ta'rif dan pembagian bab ini (mis. mitslan shaghir dan kabir; lam ta'rif, lam fi'il, lam harf; mad lazim kalimi mutsaqqal).
2. Hukum tiap bagian dan alasannya.
3. Contoh dari kata-kata Al-Qur'an yang kamu yakini (cukup kata, bukan ayat panjang).
4. Tiga kata untuk kutentukan hukumnya — jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Makharij & Shifat dengan Sistematis",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal makharij dan shifat:
1. Skema makharij (ra'isah → far'iyyah → huruf).
2. Daftar shifat berpasangan dengan huruf-hurufnya, dalam kalimat kumpulan yang masyhur bila ada (mis. فَحَثَّهُ شَخْصٌ سَكَتَ untuk hams).
3. Jembatan keledai untuk yang tidak punya kalimat kumpulan.
4. Tes: sebut huruf acak, aku sebutkan makhraj dan seluruh shifatnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syarah Bait Matan Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian meminta: اِشْرَحِ الْبَيْتَيْنِ، وَانْسُبْهُمَا إِلَى قَائِلِهِمَا، وَمَا الْمَخْرَجُ الَّذِي يَتَحَدَّثُ عَنْهُ. Untuk bait di bawah:
1. Beri harakat dan jelaskan maknanya kata per kata.
2. Kaidah tajwid yang dikandungnya, dengan contoh.
3. Matan dan nazhim-nya (mis. Asy-Syathibiyyah, Al-Jazariyyah), hanya kalau kamu yakin.
4. Kata kunci untuk menghafal baitnya.

Kalau teks yang kutempel tampak salah tulis, sebutkan — jangan mengganti dengan bait dari ingatanmu.

Bait:
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. makharij, shifat, al-lamat]. Buatkan jadwal muraja'ah:
1. Urutkan dari makharij dan shifat ke hukum-hukum turunan.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, isi kalimat rumpang (akmil), dan tentukan hukum 5 kata.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Bayyin Al-Hukm pada Kata Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe بَيِّنْ حُكْمَ مَا يَأْتِي (mis. أَحَطتُ، الَّذِي يُوَسْوِسُ، أَنْعَمْتَ):
1. Beri 10 kata atau potongan pendek dari Al-Qur'an yang kamu yakini tulisannya, dari bab [SEBUTKAN BAB, mis. al-mutajanisan, al-lamat, campuran].
2. JANGAN beri jawaban. Aku sebutkan hukumnya dan alasannya.
3. Koreksi per nomor: hukum yang benar dan letak hurufnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Akmil & Ikhtar Shifat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan dua bagian seperti kertas Tajwid, untuk bab [SEBUTKAN BAB, mis. shifat al-huruf]:
1. أَكْمِلْ مَا يَأْتِي — 5 kalimat rumpang (mis. "بِبَيَانِ مَخْرَجِ الْحَرْفِ تُعْرَفُ ......، وَبِبَيَانِ الصِّفَةِ تُعْرَفُ ......").
2. اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ — 5 soal tiga pilihan (mis. inhiraf adalah sifat dua huruf apa).
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Tamtsil (Beri Contoh untuk Tiap Istilah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe مَثِّلْ لِمَا يَأْتِي:
1. Sebut 6 istilah (mis. mitslan shaghir, mitslan kabir, mad lazim kalimi mutsaqqal, ikhfa' syafawi, lam syamsiyyah, qalqalah kubra).
2. JANGAN beri jawaban. Aku beri contoh kata dari Al-Qur'an untuk tiap istilah.
3. Koreksi per nomor: apakah contohku tepat dan kenapa. Kalau kamu ragu apakah kata contohku ada di Al-Qur'an, katakan dan minta aku mengecek ke mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tajwid (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Tajwid untuk bab [SEBUTKAN BAB, mis. "semester ini" atau makharij dan shifat]:
1. Tiga السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Tajwid Azhar: عَرِّفِ الْحَرْفَ اصْطِلَاحًا وَأَقْسَامَهُ، مَا الْمَخَارِجُ الرَّئِيسَةُ وَالْفَرْعِيَّةُ مَعَ بَيَانِ عَدَدِهَا، فَرِّقْ بَيْنَ...، بَيِّنْ حُكْمَ مَا يَأْتِي، اِشْرَحِ الْبَيْتَيْنِ وَانْسُبْهُمَا، مَا أَنْوَاعُ ... وَمَا حَدُّهَا وَحُكْمُهَا، مَثِّلْ لِمَا يَأْتِي، اِخْتَرْ، أَكْمِلْ.
3. Untuk soal syarah bait, kutip bait hanya kalau kamu yakin teksnya; kalau tidak, ganti dengan tipe soal lain.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Tajwid untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: makhraj dan shifat satu huruf, hukum satu kata, ta'rif, atau perbandingan kekuatan dua huruf.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

Bagian tilawah dengan suara tetap kulatih bersama guru atau aplikasi seperti Tarteel.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif dan pembagian, jumlah makharij, al-farq, bayyin al-hukm, syarah bait, tamtsil, akmil, ikhtar) dengan contoh redaksi Arabnya.
2. Angka dan daftar yang wajib hafal (jumlah makharij menurut tiap pendapat, huruf tiap shifat).
3. Bait matan yang sebaiknya dihafal karena sering diminta syarahnya.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tajwid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi: ta'rif → pembagian → hukum → contoh, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah dan contoh Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan ta'rif dan contoh yang benar.
3. Ajukan 3 pertanyaan penguji — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Tafkhim, Tarqiq, dan Keindahan Tilawah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Sumber tafkhim dan sumber tarqiq (dari shifat apa keduanya timbul) dan tingkatan tafkhim.
2. Huruf yang kadang tebal kadang tipis (ra', lam lafzh al-jalalah, alif) dan kaidahnya.
3. Hubungan tajwid dengan tahsin, dan cara melatih bacaan bersama guru atau dengan merekam diri.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tajwid Lanjut: Gharib Riwayat Hafsh & Waqf-Ibtida'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan topik lanjutan:
1. Bacaan khusus riwayat Hafsh 'an 'Ashim dari jalur Asy-Syathibiyyah (saktah, imalah, isymam, tashil), dengan letaknya hanya bila kamu yakin.
2. Waqf dan ibtida': pembagian waqf (tamm, kafi, hasan, qabih) dan tanda waqf di mushaf.
3. Kenapa bacaan-bacaan ini harus diambil lewat talaqqi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Talaqqi, Sanad, dan Batas Belajar Tajwid dari Teks",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Kenapa tajwid harus diambil secara musyafahah dan tidak cukup dari teori.
2. Konsep sanad bacaan dan ijazah Al-Qur'an.
3. Apa yang bisa dan tidak bisa dibantu AI dalam belajar tajwid, dan cara memakainya dengan benar.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tafsir-maudhui",
    name: "Tafsir Maudhu'i",
    nameArabic: "التفسير الموضوعي",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Tafsir tematik — mengumpulkan semua ayat tentang satu tema, mengurutkan, dan menafsirkan secara komprehensif. Berbeda dari tafsir tahlili yang per-ayat.",
    descriptionArabic: "تفسير الآيات حسب الموضوعات الجامعة",
    kitabUtama: [
      { nama: "Al-Bidayah fit Tafsir Al-Maudhu'i", arabic: "البداية في التفسير الموضوعي", penulis: "Abdul Hayy Al-Farmawi" },
      { nama: "At-Tafsir Al-Maudhu'i",             arabic: "التفسير الموضوعي",           penulis: "Mushthafa Muslim" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Kumpulkan & analisis ayat tematik lintas surah",  why: "Tafsir maudhu'i butuh AI yang bisa pegang banyak ayat sekaligus dan menganalisis perkembangan tema. Claude kuat di sintetis informasi lintas teks." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi ayat terkait tema yang mungkin terlewat", why: "Perplexity bisa membantu mencari ayat-ayat terkait tema yang mungkin belum terpikirkan, dengan referensi ke kitab tafsir." },
    ],
    tutorial: {
      overview: "Tafsir Maudhu'i berbeda dari Tahlili — ini lintas surah, bukan per ayat.",
      steps: [
        { title: "Tentukan tema dengan tepat",        body: "Pilih tema yang jelas batasannya (mis. 'Konsep Taqwa dalam Qur'an'). Tema yang terlalu luas akan menghasilkan analisis dangkal." },
        { title: "Kumpulkan semua ayat terkait",      body: "Minta AI bantu kumpulkan ayat-ayat yang membahas tema dari berbagai surah. Verifikasi ke Mu'jam Al-Mufahras." },
        { title: "Urutkan secara kronologis",         body: "Urutkan ayat berdasarkan makki-madani untuk melihat perkembangan konsep. AI bisa bantu identifikasi urutan nuzul." },
        { title: "Analisis & simpulkan",              body: "Setelah semua ayat terkumpul, analisis: apa yang dikatakan Qur'an tentang tema ini secara komprehensif?" },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Metode Tafsir Maudhu'i (Tematik)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan التَّفْسِيرُ الْمَوْضُوعِيُّ sebagai bekal ujian:
1. Ta'rif dan bedanya dengan التَّفْسِيرُ التَّحْلِيلِيُّ، الْإِجْمَالِيُّ، الْمُقَارَنُ.
2. Dua jenisnya: tafsir maudhu'i untuk satu tema lintas surat, dan tafsir maudhu'i untuk satu surat.
3. Langkah kerjanya menurut Al-Farmawi (Al-Bidayah fit Tafsir Al-Maudhu'i) — sebut langkah itu hanya kalau kamu yakin urutannya.
4. Faedah metode ini dan batasannya.

Format: tabel perbandingan metode, lalu daftar langkah bernomor.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kajian Tematik Satu Tema Muqarrar (Demonstrasi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kerjakan kajian tematik untuk tema muqarrar [SEBUTKAN TEMA, mis. Al-Ba'ts, 'Ishmah Al-Anbiya', Qawamah]:
1. Makna tema secara bahasa dan istilah, serta makna-maknanya dalam Al-Qur'an (الْوُجُوهُ وَالنَّظَائِرُ) bila ada.
2. Ayat-ayat pokok dengan nama surat dan nomor ayat. Tulis redaksi ayat hanya kalau kamu yakin; kalau ragu, sebut surat dan nomornya saja.
3. Susun unsur tema menjadi subbab, dengan ayat penguat di tiap subbab.
4. Kesimpulan pandangan Al-Qur'an tentang tema itu dalam 4–5 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Menjawab dengan Istisyhad Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal Tafsir Maudhu'i Azhar hampir selalu meminta "مُسْتَشْهِدًا بِالْآيَاتِ" atau "وَضِّحْ ذَلِكَ مِنْ خِلَالِ الْآيَاتِ". Ajari aku menulis jawaban seperti itu untuk tema [SEBUTKAN TEMA]:
1. Struktur jawaban: kalimat pembuka, poin-poin (مَسَالِكُ / مَظَاهِرُ / أَدِلَّةٌ), ayat penguat tiap poin, lalu wajh dalalah-nya.
2. Satu contoh jawaban lengkap dalam bahasa Arab + terjemah untuk soal "اُذْكُرْ ثَلَاثَةً مِنْ ...".
3. Kesalahan yang membuat nilai berkurang: ayat tanpa wajh dalalah, poin tumpang tindih, redaksi ayat keliru.

Tulis redaksi ayat hanya kalau kamu yakin; kalau ragu, sebut surat dan nomornya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Soal 'Allil & Syubhat dalam Tema Qur'ani",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering bertanya "عَلِّلْ لِمَا يَأْتِي" (mis. kenapa dipakai lafazh "الرِّجَالُ" bukan "الذُّكُورُ") dan "كَيْفَ تَرُدُّ عَلَى شُبْهَةِ ...". Untuk tema [SEBUTKAN TEMA]:
1. Jenis 'illah yang biasa ditanya: pilihan lafazh, taqdim, hikmah hukum, dan sebab pengkhususan.
2. Syubhat yang umum tentang tema ini dan kerangka bantahannya: nash, penjelasan ulama, lalu logika.
3. Dua contoh jawaban singkat dalam bahasa Arab + terjemah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Peta Hafalan per Tema Muqarrar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema-tema muqarrar semester ini: [SEBUTKAN TEMA-TEMA, mis. Al-Ba'ts; Tazyin Asy-Syaithan; Al-'Ilm]. Buatkan peta hafalan:
1. Satu tabel per tema: unsur atau poin | ayat penguat (surat:ayat) | kata kunci Arab berharakat.
2. Tandai poin yang biasa ditanya dengan angka ("tiga masalik", "tiga mazhahir").
3. Redaksi ayat hanya yang kamu yakini; selebihnya cukup rujukan surat:ayat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Ayat Kunci per Tema",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tema [SEBUTKAN TEMA], bantu aku menghafal ayat-ayat pokoknya:
1. Pilih 5–7 ayat terpenting beserta surat:ayat dan satu kalimat alasan kenapa ayat itu pokok.
2. Untuk tiap ayat: potongan kunci yang wajib kutulis di lembar jawaban (hanya redaksi yang kamu yakini).
3. Setelah itu kuis: kamu sebut poin, aku sebut ayatnya. Satu per satu, tunggu jawabanku.

Kalau ragu pada redaksi, minta aku mengecek di mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tafsir Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema muqarrar-ku: [SEBUTKAN TEMA-TEMA]. Buatkan jadwal muraja'ah:
1. Bagi per tema dan subbab sesuai beban.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: sebut poin + ayat, satu soal 'allil, satu soal ✓/✗.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | tema | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Uraian Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 4 soal uraian untuk tema [SEBUTKAN TEMA] dengan redaksi Arab seperti kertas asli:
1. Pola: "فِي ضَوْءِ دِرَاسَتِكَ ... اُذْكُرْ ثَلَاثَةً مِنْ ... مُسْتَشْهِدًا بِالْآيَاتِ"، "كَيْفَ قَرَّرَ الْقُرْآنُ ...؟ وَضِّحْ مِنْ خِلَالِ الْآيَاتِ"، "عَرِّفْ ... وَاذْكُرْ شُرُوطَهُ مَعَ التَّدْلِيلِ".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: poin yang kurang, ayat yang tidak tepat, dan wajh dalalah yang tidak dijelaskan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shahih-Khatha' & Ikhtiyar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari tema [SEBUTKAN TEMA-TEMA], buat drill seperti bagian akhir kertas ujian:
1. 6 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
2. 5 soal "اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ مِنْ بَيْنِ الْأَقْوَاسِ" dengan 4 pilihan.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dan nilai ta'lil-ku, bukan hanya tandanya.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Kajian Tematik Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab satu soal atau menulis kajian tematik (di bawah). Koreksi seperti mushahhih:
1. Poin yang sudah tepat, yang kurang, dan yang tumpang tindih.
2. Ayat penguat: tepat atau tidak, dan apakah wajh dalalah-nya sudah jelas.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tafsir Maudhu'i (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari tema muqarrar [SEBUTKAN TEMA-TEMA]:
1. Dua sampai tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Isi: uraian "مُسْتَشْهِدًا بِالْآيَاتِ"، "عَلِّلْ"، "كَيْفَ تَرُدُّ عَلَى شُبْهَةِ ..."، ditutup ✓/✗ مَعَ التَّعْلِيلِ dan اِخْتَرْ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tafsir Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk tema [SEBUTKAN TEMA-TEMA]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: minta poin tema, ayat penguatnya, atau 'illah sebuah lafazh.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), tema yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tafsir Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema muqarrar semester ini: [SEBUTKAN TEMA-TEMA]. Bantu aku menyusun strategi ujian:
1. Untuk tiap tema: jenis soal yang cocok (uraian + istisyhad, ta'rif + syarat, 'allil, syubhat, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Poin bernomor dan ayat yang wajib kukuasai per tema.
3. Cara membagi waktu antara soal uraian berbobot besar dan soal pendek.
4. Rencana H-7 sampai H-1.

Jangan mengklaim tema tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tafsir Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi satu tema tafsir maudhu'i dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: tema → unsur/subbab → ayat penguat (surat:ayat) → penjelasan syaikh.
2. Lengkapi harakat istilah. Redaksi ayat hanya yang kamu yakini.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu tema dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk ayat yang kupakai.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Tafsir Maudhu'i untuk Isu Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Terapkan metode tafsir maudhu'i pada isu [SEBUTKAN ISU, mis. lingkungan, koeksistensi dengan non-Muslim]:
1. Rumuskan tema dan kata kunci Qur'ani yang terkait.
2. Kumpulkan ayat pokok (surat:ayat) dan susun menjadi subbab.
3. Kesimpulan pandangan Al-Qur'an dan batas-batas penerapannya. Bedakan dengan jelas antara yang ditunjukkan ayat dan pendapat mufassir.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Maudhu'i Per-Surat (Kajian Satu Surat Utuh)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji surat [SEBUTKAN SURAT] dengan pendekatan maudhu'i satu surat:
1. Tema sentral (مِحْوَرُ السُّورَةِ) dan alasannya.
2. Bagian-bagian surat dan kaitan tiap bagian dengan tema sentral.
3. Munasabah awal dan akhir surat.
4. Pelajaran utama dalam 5 poin.

Sebut penafsiran ulama hanya yang kamu yakini sumbernya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Padukan Tema Qur'an dengan Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tema [SEBUTKAN TEMA], tunjukkan bagaimana sunnah menjelaskan ayat-ayatnya:
1. Ayat pokok (surat:ayat) dan hadits yang menafsirkan atau merinci — hadits hanya yang kamu yakini riwayat dan derajatnya; kalau ragu, sebut temanya saja dan tandai "perlu dicek".
2. Jenis penjelasan sunnah: tafshil mujmal, takhshish 'am, atau taqyid muthlaq.
3. Kesimpulan terpadu dalam 4–5 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "ulum-quran",
    name: "'Ulum Al-Qur'an",
    nameArabic: "علوم القرآن",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["2", "3", "4", "pasca", "1"],
    description: "Ilmu-ilmu yang berkaitan dengan Al-Qur'an — asbabun nuzul, makki-madani, nasikh-mansukh, mutasyabih, qiraat, i'jazul Qur'an, dan lainnya.",
    descriptionArabic: "العلوم المتعلقة بالقرآن الكريم",
    kitabUtama: [
      { nama: "Al-Itqan fi 'Ulumil Qur'an",    arabic: "الإتقان في علوم القرآن",    penulis: "As-Suyuthi" },
      { nama: "Manahilul 'Irfan",               arabic: "مناهل العرفان",             penulis: "Az-Zarqani" },
      { nama: "Mabahits fi 'Ulumil Qur'an",    arabic: "مباحث في علوم القرآن",     penulis: "Manna' Al-Qaththan" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Navigasi topik-topik ulumul Qur'an, komparasi pendapat", why: "'Ulum Al-Qur'an mencakup banyak cabang ilmu. Claude bisa membantu menjelaskan setiap cabang dengan mendalam dan membandingkan pendapat ulama." },
      { tool: "notebooklm",  rank: 2, strength: "Drill definisi, klasifikasi, dan hafal poin kunci",       why: "Upload Al-Itqan atau Mabahits untuk drill definisi istilah dan klasifikasi dengan source yang akurat." },
    ],
    tutorial: {
      overview: "'Ulum Al-Qur'an adalah ilmu-ilmu yang mengelilingi Al-Qur'an — bukan isi tafsirnya langsung.",
      steps: [
        { title: "Pahami peta cabang ilmu",   body: "As-Suyuthi dalam Al-Itqan mencantumkan 80 jenis ulumul Qur'an. Pahami dulu yang pokok: asbabun nuzul, makki-madani, nasikh-mansukh, qiraat, i'jaz." },
        { title: "Pelajari per cabang",       body: "Jangan coba pelajari semuanya sekaligus. Fokus ke 1 cabang per sesi, pahami definisi, klasifikasi, contoh, dan manfaatnya untuk tafsir." },
        { title: "Hubungkan ke tafsir",       body: "Setiap cabang 'ulum Al-Qur'an punya fungsi dalam tafsir. Minta AI jelaskan: 'Apa manfaat memahami asbabun nuzul untuk memahami ayat X?'" },
        { title: "Hafalkan istilah kunci",    body: "Banyak istilah teknis dalam ulumul Qur'an. Gunakan NotebookLM untuk drill definisi dan klasifikasi dengan source kitab." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ulum Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh 'Ulum Al-Qur'an:
1. Ta'rif Al-Qur'an menurut ushuliyyin dan fuqaha, asal kata "Al-Qur'an" dan pendapat yang rajih, serta nama-nama Al-Qur'an.
2. Bab-bab besar: al-wahy, nuzul dan tanjim, makki-madani, asbab an-nuzul, jam' dan rasm, al-ahruf as-sab'ah dan qira'at, nasikh-mansukh, muhkam-mutasyabih, 'am-khash, muthlaq-muqayyad, aqsam, taqdim-ta'khir, i'jaz.
3. Beda Al-Qur'an, hadits qudsi, dan hadits nabawi.
4. Kitab rujukan utama (mis. Al-Burhan karya Az-Zarkasyi, Al-Itqan karya As-Suyuthi, Manahil Al-'Irfan karya Az-Zarqani).

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Wahyu, Nuzul, dan Makki-Madani",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab-bab awal yang sering keluar:
1. الْوَحْي lughatan wa ishthilahan, dan beda makna mashdari dan makna maf'uli.
2. النُّزُول: makna bahasanya dan makna yang layak untuk nuzul Al-Qur'an; tahapan nuzul; hikmah tanjim.
3. Makki-Madani: tiga cara ulama mendefinisikannya, cara mengetahuinya (naql dan qiyas), serta dhawabith-nya (mis. soal lafazh كَلَّا).
4. Bantahan singkat atas klaim bahwa surat Makkiyyah identik dengan kekerasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Nasikh-Mansukh & Muhkam-Mutasyabih",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua bab ini:
1. Naskh: ta'rif, syarat, dan tiga jenisnya dari sisi hukum dan tilawah, dengan contoh.
2. Ayat yang diperselisihkan status naskh-nya (mis. ayat wasiat, ayat اتَّقُوا اللَّهَ حَقَّ تُقَاتِهِ): pendapat ulama dan yang rajih beserta alasannya — sebut ayat yang kamu yakini.
3. Muhkam-mutasyabih: ta'rif, sikap salaf dan khalaf terhadap mutasyabih, dan contohnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Asbab An-Nuzul & Kaidah-kaidah Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab [SEBUTKAN BAB, mis. asbab an-nuzul, al-'am wal-khash, al-muthlaq wal-muqayyad, aqsam al-Qur'an, at-taqdim wat-ta'khir]:
1. Ta'rif dan pembagiannya.
2. Kaidah utama dan khilaf ulama di dalamnya (mis. membawa muthlaq kepada muqayyad bila sebab dan hukumnya berbeda; qasam yang didahului huruf nafi) beserta tarjih-nya.
3. Contoh dari ayat yang kamu yakini, dengan surat dan nomornya.
4. Faedah bab ini untuk tafsir.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Istilah & Kitab 'Ulum Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal istilah bab [SEBUTKAN BAB]:
1. Daftar istilah dengan ta'rif singkat, berharakat + arti.
2. Kitab-kitab penting bab ini dan pengarangnya — kertas ujian sering bertanya "كِتَابُ ... لِـ...". Sebut hanya yang kamu yakini.
3. Jembatan keledai untuk pasangan yang mirip.
4. Tes: sebut istilah atau kitab, aku jawab ta'rif atau pengarangnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Dhawabith Makki-Madani",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan:
1. Kolom: aspek | dhabith atau ciri Makki | dhabith atau ciri Madani | catatan pengecualian.
2. Pisahkan dhawabith (kaidah yang hampir pasti) dari khasha'ish (ciri umum tema dan gaya).
3. Tandai ⚠️ dhabith yang sering dijadikan jebakan benar/salah.
4. Setelah tabel: 5 soal ضَعْ عَلَامَةَ (✓) أَوْ (✗). Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah 'Ulum Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. al-wahy, an-nuzul, makki-madani]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai urutan kitab muqarrar.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, pembagian, satu contoh ayat, dan satu khilaf beserta tarjih.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Ta'rif, Ikhtar, dan Benar-Salah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan tiga bagian untuk bab [SEBUTKAN BAB]:
1. عَرِّفْ — 3 istilah (lughatan wa ishthilahan bila relevan).
2. اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ — 5 soal tiga pilihan (mis. asal kata Al-Qur'an yang rajih, pengarang suatu kitab).
3. ضَعْ عَلَامَةَ (✓) أَوْ (✗) — 5 pernyataan, sebagian keliru secara halus.
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Tathbiq pada Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menerapkan bab [SEBUTKAN BAB, mis. an-naskh, at-taqdim wat-ta'khir, al-'am wal-khash] pada ayat:
1. Sebut 4 ayat yang kamu yakini (surat dan nomor, plus potongan pendek teksnya), dengan pertanyaan seperti بَيِّنِ الرَّاجِحَ مِنْ أَقْوَالِ الْعُلَمَاءِ فِي النَّسْخِ وَالْإِحْكَامِ atau اُذْكُرْ أَسْبَابَ التَّقْدِيمِ وَالتَّأْخِيرِ.
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi per ayat dengan pendapat ulama dan alasan tarjih.

Aku akan mengecek teks ayat ke mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Jawabanku dengan 'Ibarah Kitab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis jawaban untuk soal tentang [SEBUTKAN TOPIK]. Periksa seperti mushahhih:
1. Apakah ta'rif, pembagian, dan contohnya tepat.
2. Istilah dan redaksi baku kitab 'ulum al-Qur'an yang seharusnya kupakai.
3. Poin yang hilang dan yang keliru.
4. Beri nilai dari 10 dan tulis versi yang layak nilai penuh.

Jawabanku:
[TEMPEL JAWABAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri 'Ulum Al-Qur'an (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri 'Ulum Al-Qur'an untuk bab [SEBUTKAN BAB, mis. "semester ini" atau al-wahy sampai makki-madani]:
1. Tiga السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas 'Ulum Al-Qur'an Azhar: عَرِّفِ الْقُرْآنَ عِنْدَ الْأُصُولِيِّينَ وَالْفُقَهَاءِ، مَا تَعْرِيفُ ... لُغَةً وَاصْطِلَاحًا وَمَا الْفَرْقُ...، كَيْفَ تَرُدُّ عَلَى مَنْ زَعَمَ...، بَيِّنِ الرَّاجِحَ مِنْ أَقْوَالِ الْعُلَمَاءِ فِي الْآيَاتِ الْآتِيَةِ، اُذْكُرْ أَقْوَالَ الْعُلَمَاءِ مَعَ التَّمْثِيلِ وَالتَّرْجِيحِ، أَكْمِلْ، اِخْتَرْ، ضَعْ عَلَامَةَ (✓) أَوْ (✗).
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi 'Ulum Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi 'Ulum Al-Qur'an untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, pembagian, khilaf dan tarjih, atau contoh ayat.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian 'Ulum Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif, al-farq, radd syubhat, tarjih pada ayat, akmil, ikhtar, benar/salah) dengan contoh redaksi Arabnya.
2. Ta'rif, contoh ayat, dan nama kitab/pengarang yang wajib hafal.
3. Cara menulis jawaban khilaf yang dapat nilai penuh: pendapat → dalil → tarjih → contoh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi: ta'rif → pembagian → khilaf dan tarjih → contoh ayat, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan ta'rif dan contoh yang benar.
3. Ajukan 3 pertanyaan penguji — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "I'jaz Al-Qur'an & Sisi Kemukjizatannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan i'jaz Al-Qur'an:
1. Ta'rif i'jaz dan tahaddi beserta tahapannya.
2. Wajh i'jaz: bayani, tasyri'i, ghaibi, dan 'ilmi — dan pandangan ulama tentang mana yang utama, termasuk pendapat ash-sharfah dan bantahannya.
3. Kaitan i'jaz bayani dengan ilmu balaghah.
4. Sikap hati-hati terhadap "i'jaz 'ilmi" yang dipaksakan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan 'Ulum Al-Qur'an dengan Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk ayat [SEBUTKAN AYAT, mis. Al-Baqarah 180], tunjukkan bagaimana 'ulum al-Qur'an membantu tafsirnya:
1. Aspek yang relevan: makki/madani, asbab an-nuzul, naskh, 'am-khash, atau qira'at.
2. Bagaimana tiap aspek memperjelas atau mengubah makna.
3. Pendapat mufassir yang mu'tabar tentang ayat ini, hanya yang kamu yakini.

Jangan mengarang riwayat atau qira'at.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jam' Al-Qur'an, Rasm 'Utsmani, dan Al-Ahruf As-Sab'ah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Tahap jam' di masa Nabi ﷺ, Abu Bakar, dan 'Utsman: sebab, cara, dan hasilnya.
2. Rasm 'utsmani: kaidah-kaidahnya yang khas dan hukum mengikutinya.
3. Al-ahruf as-sab'ah: pendapat ulama tentang maknanya dan prinsip-prinsip yang diambil dari riwayatnya.
4. Jawaban atas syubhat seputar pengumpulan mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "manahij-mufassirin",
    name: "Manahij Al-Mufassirin",
    nameArabic: "مناهج المفسرين",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Metodologi para mufassir — mengenali dan membandingkan manhaj tafsir bil ma'tsur, bir ra'yi, fiqhi, sufi, 'ilmi, adabi-ijtima'i.",
    descriptionArabic: "مناهج العلماء في تفسير القرآن",
    kitabUtama: [
      { nama: "At-Tafsir wal Mufassirun",   arabic: "التفسير والمفسرون",         penulis: "Adz-Dzahabi" },
      { nama: "Manahijul Mufassirin",        arabic: "مناهج المفسرين",           penulis: "Manna' Al-Qaththan" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis mendalam ciri-ciri manhaj dari kutipan tafsir", why: "Membandingkan manhaj butuh kemampuan membaca ciri-ciri dari teks. Claude kuat untuk analisis komparatif gaya penulisan dan pendekatan tafsir." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi karakteristik spesifik mufassir",             why: "Perplexity bisa membantu verifikasi klaim tentang ciri khas suatu mufassir dengan referensi ke studi akademik." },
    ],
    tutorial: {
      overview: "Memahami manhaj mufassir membantu membaca kitab tafsir dengan lebih kritis dan terukur.",
      steps: [
        { title: "Pelajari pembagian utama manhaj",    body: "Ada 2 kategori besar: tafsir bil ma'tsur (berdasar riwayat) dan tafsir bir ra'yi (berdasar akal/ijtihad). Dalam setiap kategori ada varian lebih spesifik." },
        { title: "Kenali ciri-ciri tiap manhaj",       body: "Setiap manhaj punya ciri khas. Minta AI jelaskan tanda-tanda yang bisa dikenali dari kutipan tafsir — ini skill penting untuk ujian identifikasi." },
        { title: "Baca dari berbagai manhaj",          body: "Saat mempelajari satu ayat, coba baca dari 2-3 mufassir berbeda manhaj. Ini membuka wawasan luas tentang kekayaan interpretasi." },
        { title: "Timbang kelebihan dan kelemahan",   body: "Setiap manhaj ada plus-minusnya. Manhaj tafsir bir ra'yi madzmum (yang dicela) berbeda dari yang mahmud." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Manahij Al-Mufassirin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini seperti susunan At-Tafsir wal Mufassirun (Adz-Dzahabi):
1. Ta'rif tafsir dan ta'wil beserta perbedaannya menurut para ulama.
2. Tahapan sejarah tafsir: masa Nabi ﷺ, sahabat, tabi'in (madrasah Makkah, Madinah, Irak), lalu masa tadwin.
3. Pembagian besar: التَّفْسِيرُ بِالْمَأْثُورِ dan التَّفْسِيرُ بِالرَّأْيِ (الْمَحْمُودُ وَالْمَذْمُومُ), lalu corak-coraknya: fiqhi, kalami/i'tizali, sufi, 'ilmi, adabi-ijtima'i.
4. Untuk tiap corak: satu-dua kitab yang paling sering disebut.

Format: bagan bertingkat, lalu tabel corak | kitab | penulis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tafsir Masa Nabi, Sahabat & Tabi'in",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tafsir pada tiga masa awal, sesuai pertanyaan yang biasa keluar:
1. Pendapat ulama tentang seberapa banyak Al-Qur'an yang ditafsirkan Nabi ﷺ, dalil tiap pendapat, dan yang rajih.
2. Sumber tafsir sahabat, perbedaan tingkat pemahaman mereka, dan sebab banyaknya riwayat dari Ibnu 'Abbas, Ibnu Mas'ud, dan Ubay bin Ka'b.
3. Hukum tafsir sahabat: kapan berhukum marfu' dan kapan tidak.
4. Madrasah tafsir tabi'in, tokoh-tokohnya, dan sebab masuknya israiliyyat pada masa itu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tafsir bir Ra'yi: Dalil & Syarat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan التَّفْسِيرُ بِالرَّأْيِ seperti yang diuji:
1. Ta'rif, lalu pembagian mahmud dan madzmum.
2. Dalil pihak yang melarang dan pihak yang membolehkan, beserta wajh istidlal tiap dalil.
3. Ilmu yang wajib dikuasai mufassir, dan hal-hal yang wajib dihindarinya.
4. Kapan tafsir 'ilmi diterima dan kapan ditolak.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Membedah Manhaj Satu Kitab Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal ujian sering berbentuk "تَحَدَّثْ عَنْ تَفْسِيرِ ... مُبَيِّنًا ...". Ajari aku kerangka jawabannya untuk kitab [SEBUTKAN KITAB, mis. Mafatih Al-Ghaib, Al-Jami' li Ahkam Al-Qur'an, Al-Kasysyaf]:
1. Kerangka umum: الْمُؤَلِّفُ ← اسْمُ الْكِتَابِ ← الِاتِّجَاهُ ← الْمَنْهَجُ ← الْمَصَادِرُ ← الْمَوْقِفُ مِنَ الْمُخَالِفِينَ وَالْإِسْرَائِيلِيَّاتِ ← الْمَآخِذُ.
2. Isi kerangka itu untuk kitab ini.
3. Tahun wafat, madzhab, dan contoh hanya kalau kamu yakin; kalau ragu, tulis "perlu dicek di At-Tafsir wal Mufassirun".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Mufassir & Kitabnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan untuk mufassir di muqarrar-ku: [SEBUTKAN MUFASSIR, mis. Ath-Thabari, Ibnu Katsir, Az-Zamakhsyari, Ar-Razi, Al-Qurthubi, Abu Hayyan, Al-Alusi].
1. Kolom: nama | wafat | kitab (Arab berharakat) | ittijah | madzhab | ciri manhaj | kritik utama.
2. Isi kolom hanya dengan data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis "أَكْمِلْ" dan "اِخْتَرْ" 8 soal. Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Ta'rif & Istilah Manahij Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal persis:
1. Istilah: التَّفْسِيرُ، التَّأْوِيلُ، التَّفْسِيرُ بِالْمَأْثُورِ، التَّفْسِيرُ بِالرَّأْيِ، الْإِسْرَائِيلِيَّاتُ، الْوَضْعُ فِي التَّفْسِيرِ، التَّفْسِيرُ الْعِلْمِيُّ، التَّفْسِيرُ الْأَدَبِيُّ الِاجْتِمَاعِيُّ.
2. Untuk ta'rif yang ditanya lengkap dengan محترزات (mis. ta'rif Abu Hayyan): uraikan tiap qaid dan apa yang dikeluarkannya.
3. Tulis dalam Arab berharakat + terjemah, lalu uji aku satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Manahij Mufassirin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB & KITAB, mis. tafsir masa sahabat, tafsir bir ra'yi, Ar-Razi, Al-Qurthubi]. Buatkan jadwal muraja'ah:
1. Bagi per bab dan per kitab tafsir.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu "تَحَدَّثْ عَنْ ...", tiga soal أَكْمِلْ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal 'Tahaddats 'an Tafsir ...'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 3 soal uraian tentang kitab-kitab tafsir di muqarrar-ku ([SEBUTKAN KITAB]) dengan redaksi Arab seperti kertas asli:
1. Pola: "تَحَدَّثْ عَنْ تَفْسِيرِ ... مُبَيِّنًا ..."، "لِمَنْ هَذَا الْكِتَابُ؟ وَمَا مَنْهَجُ مُؤَلِّفِهِ؟ وَمَا مَذْهَبُهُ؟ وَهَلْ كَانَ مُنْصِفًا لِمُخَالِفِيهِ؟ مَعَ ذِكْرِ مِثَالٍ".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: unsur yang terlewat, data yang keliru, dan contoh yang kurang tepat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Akmil, Shahih-Khatha' & Ikhtiyar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill seperti bagian pendek kertas ujian:
1. 5 soal "أَكْمِلِ الْجُمَلَ التَّالِيَةَ" (mis. "يَنْتَمِي تَفْسِيرُ الْكَشَّافِ إِلَى الِاتِّجَاهِ ...").
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ تَصْوِيبِ الْخَطَأِ".
3. 5 soal "اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ مِمَّا بَيْنَ الْقَوْسَيْنِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat soal yang jawabannya kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Identifikasi Manhaj dari Kutipan Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel kutipan dari sebuah kitab tafsir. Latih aku mengenali manhajnya:
1. Tanyakan dulu: menurutku ini corak apa, dan apa buktinya dari teks? Tunggu jawabanku.
2. Setelah aku menjawab, tunjukkan ciri-ciri dalam kutipan: sumber yang dipakai, cara berdalil, sikap terhadap riwayat, fokus bahasa atau fiqh atau kalam.
3. Sebut kitab yang mungkin menjadi sumbernya hanya kalau kamu yakin.

Kutipan:
[TEMPEL KUTIPAN TAFSIR]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Manahij Mufassirin (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB & KITAB]:
1. Tiga atau empat السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Campuran: ta'rif + محترزات، "اُذْكُرْ أَقْوَالَ الْعُلَمَاءِ ... مَعَ ذِكْرِ الرَّاجِحِ"، "عَرِّفْ بِالْإِمَامِ ... مِنْ حَيْثُ اسْمُهُ وَمَوْلِدُهُ وَوَفَاتُهُ"، "تَحَدَّثْ عَنْ تَفْسِيرِ ..."، lalu أَكْمِلْ، ✓/✗ مَعَ التَّصْوِيبِ، اِخْتَرْ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Manahij Mufassirin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB & KITAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, tokoh dan kitabnya, ciri manhaj, atau kritik terhadap sebuah tafsir.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Manahij Mufassirin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB & KITAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab atau kitab: jenis soal yang cocok (ta'rif, aqwal + rajih, tarjamah mufassir, manhaj kitab, أَكْمِلْ/اِخْتَرْ) dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal persis (nama kitab, ittijah, madzhab) dan yang cukup dipahami.
3. Kerangka jawaban "تَحَدَّثْ عَنْ تَفْسِيرِ ..." yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Manahij Mufassirin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: bab → poin → tokoh/kitab → contoh yang disebut syaikh.
2. Lengkapi harakat nama kitab dan istilah.
3. Tandai (?) data yang terpotong atau meragukan (tahun wafat, nama kitab). Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang manhaj seorang mufassir atau satu bab dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Israiliyyat & Wadh' dalam Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dalami dua penyakit dalam tafsir:
1. الْإِسْرَائِيلِيَّاتُ: ta'rif, pembagian (maqbul, mardud, maskut 'anhu), sebab masuknya, dan sikap para mufassir terhadapnya.
2. الْوَضْعُ فِي التَّفْسِيرِ: sebab-sebabnya (termasuk ta'ashub madzhabi) dan tujuan pemalsuan atas nama Nabi ﷺ atau sahabat.
3. Contoh hanya yang kamu yakini disebut dalam kitab-kitab muqarrar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Dua Kitab Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan [SEBUTKAN DUA KITAB, mis. Jami' Al-Bayan dan Al-Kasysyaf]:
1. Penulis, ittijah, sumber, dan sikap terhadap riwayat.
2. Kelebihan dan kritik ulama terhadap masing-masing.
3. Tabel perbandingan, lalu kesimpulan: untuk kebutuhan apa tiap kitab paling berguna bagi mahasiswa.

Isi hanya dengan data yang kamu yakini; tandai "perlu dicek" bila ragu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Tafsir Adabi-Ijtima'i & 'Ilmi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Telaah dua corak tafsir modern:
1. التَّفْسِيرُ الْأَدَبِيُّ الِاجْتِمَاعِيُّ: ta'rif, tokoh madrasahnya, kelebihan, dan kritik ulama.
2. التَّفْسِيرُ الْعِلْمِيُّ: syarat diterimanya, kapan ditolak, dan contoh penafsiran yang dikritik.
3. Kesimpulan: kapan kedua corak ini bermanfaat dan kapan menyimpang, dalam 3–4 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "qiraat",
    name: "Qira'at",
    nameArabic: "القراءات",
    category: "qurani",
    fakultas: ["ushuluddin", "dirasat", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Ilmu variasi bacaan Al-Qur'an dari 7 atau 10 imam qira'at yang mutawatir. Qira'at praktis wajib dengan guru bersanad; AI bantu sisi teori.",
    descriptionArabic: "علم اختلافات القراءات القرآنية المتواترة",
    kitabUtama: [
      { nama: "Asy-Syathibiyyah (Hirzul Amani)", arabic: "الشاطبية (حرز الأماني)",      penulis: "Imam Asy-Syathibi" },
      { nama: "An-Nasyr fil Qira'atil 'Asyr",   arabic: "النشر في القراءات العشر",     penulis: "Ibnul Jazari" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill matan Syathibiyyah, pahami ushul qira'at",   why: "Upload matan Syathibiyyah ke NotebookLM untuk drill hafalan nazham dengan source akurat." },
      { tool: "claude",     rank: 2, strength: "Penjelasan konsep ushul dan farsy qira'at sab'ah", why: "Claude bisa menjelaskan perbedaan qira'at antar imam dengan sistematis dan cara membaca masing-masing secara teori." },
    ],
    tutorial: {
      overview: "Qira'at adalah cabang ilmu yang butuh sanad. AI hanya membantu sisi teori.",
      steps: [
        { title: "Pahami 7 imam qira'at dulu",       body: "Hafal nama 7 imam qira'at sab'ah beserta 2 perawi masing-masing (14 riwayat). Ini dasar sebelum belajar perbedaan qira'at." },
        { title: "Bedakan ushul dan farsy",           body: "Ushul = kaidah umum (berlaku di banyak tempat). Farsy = perbedaan khusus di kata-kata tertentu. Pahami ushul dulu, baru farsy." },
        { title: "Praktik WAJIB dengan sanad",       body: "Qira'at adalah ibadah yang harus ditransmisikan dengan sanad. Tidak boleh mengambil qira'at dari buku atau AI saja." },
        { title: "Matan Syathibiyyah untuk teori",   body: "Untuk memahami teori, hafal matan Syathibiyyah. Gunakan NotebookLM dengan file matan untuk drill." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ilm Al-Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif عِلْمُ الْقِرَاءَاتِ menurut Ibnu Al-Jazari (hanya kalau kamu yakin redaksinya), objek, faedah, dan hukum mempelajarinya.
2. Istilah dasar: الْقِرَاءَةُ، الرِّوَايَةُ، الطَّرِيقُ، الْوَجْهُ — dan bedanya.
3. Sejarah pembukuan: dari masa sahabat, Ibnu Mujahid (tujuh imam), sampai Ibnu Al-Jazari (sepuluh imam) — hanya yang kamu yakini.
4. Kitab pokok: Asy-Syathibiyyah, Ad-Durrah, An-Nasyr, Thayyibah An-Nasyr.

Ingatkan bahwa bacaan praktis diambil dari guru bersanad; AI hanya membantu sisi teori.

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Syarat Qira'at Shahihah & Klasifikasinya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْقِرَاءَةُ الصَّحِيحَةُ dan pembagian qira'at:
1. Tiga syarat qira'at shahihah: sesuai bahasa Arab walau satu wajah, sesuai rasm salah satu mushaf 'Utsmani walau secara ihtimal, dan sanadnya shahih (atau mutawatir menurut pendapat lain).
2. Pembagian: الْمُتَوَاتِرَةُ، الْمَشْهُورَةُ، الْآحَادُ، الشَّاذَّةُ، الْمُدْرَجَةُ، الْمَوْضُوعَةُ — ta'rif dan hukum membacanya dalam shalat.
3. Khilaf ulama tentang syarat tawatur, dengan dalil tiap pendapat.
4. Contoh qira'at syadzdzah yang masyhur di kitab-kitab — hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Al-Ahruf As-Sab'ah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan hadits "أُنْزِلَ الْقُرْآنُ عَلَى سَبْعَةِ أَحْرُفٍ":
1. Riwayat haditsnya dan derajatnya — redaksi dan mukharrij hanya yang kamu yakini.
2. Pendapat-pendapat ulama tentang makna "sab'ah ahruf" dan dalil tiap pendapat, serta yang dirajihkan kebanyakan muhaqqiq.
3. Hubungan ahruf sab'ah dengan qira'at sab'ah — kenapa keduanya tidak sama.
4. Hikmah turunnya Al-Qur'an dengan tujuh huruf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Faedah Perbedaan Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan فَوَائِدُ اخْتِلَافِ الْقِرَاءَاتِ:
1. Faedah dari sisi makna (menambah makna, menjelaskan yang mujmal), hukum fiqh, bahasa, dan kemudahan bagi umat.
2. Untuk tiap faedah: satu contoh ayat dengan perbedaan bacaannya — hanya contoh yang kamu yakini, dengan nama imam yang membacanya.
3. Beda اخْتِلَافُ تَنَوُّعٍ dan اخْتِلَافُ تَضَادٍّ, dan kenapa perbedaan qira'at termasuk yang pertama.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Imam Qira'at & Perawinya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan sepuluh imam qira'at:
1. Kolom: imam (Arab berharakat) | kota | dua perawinya | wafat.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Beri cara menghafal urutannya (mis. susunan dalam Asy-Syathibiyyah dan Ad-Durrah).
4. Lalu uji aku: kamu sebut imam, aku sebut kota dan perawinya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Ta'rif & Istilah Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal persis:
1. Istilah: الْقِرَاءَاتُ، الْقِرَاءَةُ، الرِّوَايَةُ، الطَّرِيقُ، الْأُصُولُ، الْفَرْشُ، الْمُتَوَاتِرُ، الشَّاذُّ، الْإِمَالَةُ، التَّقْلِيلُ، الصِّلَةُ، التَّسْهِيلُ.
2. Tulis dalam Arab berharakat + terjemah, dengan satu contoh untuk istilah yang memungkinkan (hanya contoh yang kamu yakini).
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB, mis. muqaddimah, ushul riwayah Hafsh dan Warsy, farsy surat Al-Baqarah]. Buatkan jadwal:
1. Teori: bagi per bab dengan jadwal ulang H+1, H+3, H+7.
2. Praktik: jadwal setor atau muraja'ah bacaan kepada guru bersanad — AI tidak menggantikannya.
3. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | teori | praktik | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Klasifikasi Qira'at & Syaratnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 6 kasus pendek: tiap kasus menggambarkan sebuah bacaan (sanad, kesesuaian rasm, kesesuaian bahasa) tanpa menyebut ayat tertentu kalau tidak perlu.
1. Untuk tiap kasus aku menentukan: masuk kategori apa, dan boleh dibaca dalam shalat atau tidak.
2. Satu kasus sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan dari syarat qira'at shahihah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "اُذْكُرْ شُرُوطَ الْقِرَاءَةِ الصَّحِيحَةِ مَعَ التَّوْضِيحِ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Tawjih Qira'at pada Ayat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjelaskan تَوْجِيهُ الْقِرَاءَاتِ (alasan bahasa dan makna) untuk perbedaan bacaan pada satu ayat (ayat, bacaan, dan penjelasanku di bawah — diambil dari kitab muqarrar). Koreksi seperti dosen:
1. Apakah alasan bahasanya (nahwu, sharaf, lughah) tepat?
2. Apakah dampak maknanya kujelaskan dengan benar?
3. Tambahan faedah yang terlewat.

Jangan mengubah atau menambah data bacaan dan nama imam dari ingatan; nilai berdasarkan yang kutempel.

Ayat, bacaan, dan penjelasanku:
[TEMPEL PENJELASANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Qira'at (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif; "اُذْكُرْ شُرُوطَ ..."؛ "مَا الْمُرَادُ بِالْأَحْرُفِ السَّبْعَةِ؟ اُذْكُرْ أَقْوَالَ الْعُلَمَاءِ وَالرَّاجِحَ"؛ "اُذْكُرْ فَوَائِدَ اخْتِلَافِ الْقِرَاءَاتِ مَعَ التَّمْثِيلِ"؛ ✓/✗ مَعَ التَّعْلِيلِ.
3. Contoh bacaan hanya yang kamu yakini.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Qira'at (Teori)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk sisi teori muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, imam dan perawinya, syarat, atau hukum sebuah bacaan.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

Ujian bacaan (talaqqi lisan) tetap dilatih dengan guru bersanad.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, syarat, aqwal + rajih, faedah + contoh, imam & perawi, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal persis (imam, perawi, istilah).
3. Rencana H-7 sampai H-1, termasuk jadwal muraja'ah bacaan dengan guru.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: kaidah ushul atau farsy → imam yang membaca → contoh dari syaikh → bait matan bila ada.
2. Lengkapi harakat istilah. Jangan mengubah atau melengkapi bait matan dan data bacaan dari ingatan.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi kepada syaikh.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syarah Bait Matan Qira'at (Asy-Syathibiyyah/Ad-Durrah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel satu atau beberapa bait matan qira'at dari muqarrar-ku. Bantu aku memahaminya:
1. Makna kosakata dan susunan baitnya.
2. Rumus (الرُّمُوزُ) yang dipakai penazham dan imam yang ditunjuknya — jelaskan hanya dari teks yang kutempel dan kaidah rumus yang kamu yakini.
3. Kaidah bacaan yang disimpulkan dan contohnya.
4. Tandai bagian yang perlu kupastikan kepada syaikh.

Bait:
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pengaruh Qira'at pada Tafsir & Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji hubungan qira'at dengan tafsir dan fiqh:
1. Contoh perbedaan bacaan yang memengaruhi penafsiran atau hukum (mis. dalam ayat wudhu) — hanya contoh yang kamu yakini, dengan nama imam yang membacanya.
2. Bagaimana mufassir dan fuqaha memanfaatkan kedua bacaan.
3. Kaidah: qira'at yang mutawatir sama-sama Al-Qur'an dan dua bacaan berfungsi seperti dua ayat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Tokoh & Kitab Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Telaah tokoh atau kitab [SEBUTKAN TOKOH/KITAB, mis. Ibnu Mujahid, Asy-Syathibi, Ibnu Al-Jazari, An-Nasyr]:
1. Biografi atau latar penulisan — hanya fakta yang kamu yakini.
2. Sumbangannya bagi ilmu qira'at dan cara penyusunan kitabnya.
3. Pengaruhnya pada pengajaran qira'at hingga sekarang, termasuk di Al-Azhar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Menjawab Syubhat seputar Qira'at",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk syubhat [SEBUTKAN SYUBHAT, mis. perbedaan qira'at dianggap bukti Al-Qur'an berubah, qira'at dianggap ijtihad qari]:
1. Ringkas syubhatnya secara adil.
2. Jawaban ilmiah dalam poin: sanad dan tawatur, ahruf sab'ah, rasm 'Utsmani, dan ijma' — rujukan hanya yang kamu yakini.
3. Satu jawaban singkat yang santun untuk orang awam.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "hadits-tahlili",
    name: "Hadits Tahlili",
    nameArabic: "الحديث التحليلي",
    category: "haditsi",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca", "1", "2"],
    description: "Analisis hadits per hadits — sanad, rijal, matan, syarah, dan istinbat hukum. Berbeda dari Tafsir: fokus pada sanad/matan bukan ayat/munasabah.",
    descriptionArabic: "تحليل أحاديث النبي ﷺ سنداً ومتناً",
    kitabUtama: [
      { nama: "Fathul Bari",          arabic: "فتح الباري",        penulis: "Ibnu Hajar Al-'Asqalani" },
      { nama: "Syarh Shahih Muslim",  arabic: "شرح صحيح مسلم",    penulis: "Imam Nawawi" },
      { nama: "Subulus Salam",        arabic: "سبل السلام",        penulis: "Ash-Shan'ani" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis sanad & matan, syarah hadits, komparasi syurrah", why: "Hadits Tahlili butuh AI yang bisa analisis teks Arab panjang dan membandingkan pendapat syurrah. Claude sangat kuat di komparasi tekstual." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi takhrij dan derajat hadits",                    why: "Perplexity bisa membantu verifikasi di mana hadits diriwayatkan dan derajatnya dengan referensi ke kitab hadits." },
    ],
    tutorial: {
      overview: "Analisis hadits punya langkah berbeda dari tafsir — sanad dulu, baru matan, baru syarah.",
      steps: [
        { title: "Identifikasi komponen hadits", body: "Setiap hadits punya: sanad (rantai perawi) dan matan (teks). Analisis keduanya terpisah tapi saling kait." },
        { title: "Analisis sanad & rijal",       body: "Minta AI jelaskan perawi-perawi dalam sanad dan statusnya (tsiqah/dha'if). Tapi verifikasi ke kitab rijal (Mizan Al-I'tidal, Tahdzib) — AI bisa salah." },
        { title: "Syarah dengan kitab syurrah",  body: "Untuk memahami hadits, bandingkan pendapat Ibnu Hajar (Fathul Bari) dan Imam Nawawi (Syarh Muslim). Claude bisa bantu bandingkan keduanya." },
        { title: "Istinbat hukum dari hadits",   body: "Langkah terakhir: hukum apa yang bisa diambil dari hadits? Minta AI jelaskan pendapat para fuqaha yang menggunakan hadits ini." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Metode Syarah Hadits Tahlili",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan langkah membedah satu hadits secara tahlili seperti yang diuji di kertas Azhar:
1. Unsur-unsurnya: تَخْرِيجُ الْحَدِيثِ، التَّعْرِيفُ بِالرَّاوِي الْأَعْلَى، غَرِيبُ الْحَدِيثِ، ضَبْطُ الْأَلْفَاظِ (تَشْكِيلٌ)، الْمَعْنَى الْإِجْمَالِيُّ، شَرْحُ الْجُمَلِ، الْأَحْكَامُ وَالْفَوَائِدُ، دَفْعُ التَّعَارُضِ.
2. Bentuk soal yang lahir dari tiap unsur (mis. "مَنِ الرَّاوِي الْأَعْلَى؟"، "مَا مَعْنَى: مُتَّفَقٌ عَلَيْهِ؟"، "اِشْرَحْ قَوْلَهُ ﷺ ...").
3. Urutan kerja yang bisa kuikuti setiap kali membedah hadits.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syarah Tahlili Satu Hadits (Demonstrasi Lengkap)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah secara tahlili hadits yang kutempel di bawah (dari muqarrar-ku):
1. Takhrij singkat dan derajatnya, hanya kalau kamu yakin; kalau ragu, katakan "perlu dicek".
2. Rawi a'la: nama lengkap dan satu-dua keterangan penting tentangnya.
3. Gharib al-hadits: kata sulit (Arab berharakat + makna).
4. Syarah per jumlah, lalu makna ijmali.
5. Hukum dan faedah yang diambil, dengan wajh dalalah-nya.

Rujuk Fathul Bari, Syarh An-Nawawi, atau Subulus Salam hanya kalau kamu yakin isinya. Jangan mengubah atau melengkapi matan dari ingatan.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Gharib Al-Hadits & Tasykil Matan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Hadits Azhar sering meminta "شَكِّلِ الْحَدِيثَ" dan "بَيِّنْ فِي سَطْرٍ مَعْنَى ...". Untuk hadits di bawah:
1. Tulis ulang matan dengan harakat lengkap, tanpa mengubah satu kata pun.
2. Jelaskan harakat yang rawan salah dan alasannya (i'rab singkat).
3. Kata gharib: makna dalam satu baris bahasa Arab + arti Indonesia.
4. Tutup dengan 3 soal "بَيِّنْ فِي سَطْرٍ مَعْنَى ...". Jangan beri jawabannya dulu.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Mukhtalif Al-Hadits & Khilaf Fuqaha",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering bertanya "ظَاهِرُ الْحَدِيثِ يُفِيدُ تَعَارُضًا مَعَ حَدِيثِ ... وَضِّحْ" dan "اُذْكُرْ أَقْوَالَ الْأَئِمَّةِ وَدَلِيلَ كُلٍّ وَالرَّاجِحَ". Ajari aku untuk bab [SEBUTKAN BAB, mis. Thaharah, Shalat, Buyu']:
1. Metode dafʿ at-ta'arudh: الْجَمْعُ، النَّسْخُ، التَّرْجِيحُ، التَّوَقُّفُ — dengan urutannya.
2. Satu contoh hadits yang tampak bertentangan dari bab ini, hanya yang kamu yakini riwayatnya.
3. Kerangka jawaban khilaf: الْأَقْوَالُ ← الْأَدِلَّةُ ← الْمُنَاقَشَةُ ← الرَّاجِحُ وَسَبَبُهُ.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Hadits Muqarrar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari hadits-hadits muqarrar yang kutempel di bawah, buatkan kartu hafalan:
1. Satu kartu per hadits: potongan awal matan (persis dari teks yang kutempel) | rawi a'la | mukharrij | tema | 2 hukum pokok.
2. Tandai kata yang harakatnya rawan salah.
3. Setelah kartu: kuis "hadits ini diriwayatkan oleh siapa?" dan "sempurnakan matannya". Jangan beri jawaban dulu.

Hadits-hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Ringkasan Syarah per Hadits untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan ringkasan syarah yang siap dihafal untuk hadits di bawah:
1. Tabel: jumlah (potongan matan) | syarahnya dalam 1–2 kalimat Arab | arti Indonesia.
2. Daftar hukum dan faedah bernomor.
3. Khilaf penting bila ada: pendapat | dalil | yang rajih.
4. Istilah kunci dengan harakat.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar hadits-ku: [SEBUTKAN JUMLAH HADITS & BAB, mis. 12 hadits bab Buyu']. Buatkan jadwal muraja'ah:
1. Bagi per hadits sesuai panjang matan dan syarahnya.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: tasykil matan, rawi a'la, satu gharib, satu hukum.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | hadits | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Gaya Kertas Hadits Tahlili",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan seperti kertas Hadits Tahlili Azhar dari hadits yang kutempel:
1. Awali dengan pola "عَنْ ... قَالَ: قَالَ رَسُولُ اللَّهِ ﷺ: ..." memakai matan persis yang kutempel.
2. Di bawahnya 6–8 sub-soal dalam bahasa Arab: مَنِ الرَّاوِي الْأَعْلَى؟، شَكِّلْ ...، بَيِّنْ فِي سَطْرٍ مَعْنَى ...، اِشْرَحْ قَوْلَهُ ﷺ ...، مَا يُسْتَفَادُ مِنَ الْحَدِيثِ، اُذْكُرْ أَقْوَالَ الْأَئِمَّةِ فِي ....
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per sub-soal dan beri jawaban model singkat dalam bahasa Arab.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shahih-Khatha' dengan Ta'lil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari hadits-hadits muqarrar bab [SEBUTKAN BAB], buat drill seperti kertas ujian:
1. 8 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ" tentang rawi, makna, dan hukum.
2. 4 soal "اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ" dan 2 soal "اِخْتَرِ الْإِجَابَةَ الْخَاطِئَةَ".
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dan nilai ta'lil-ku, bukan hanya tandanya.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Syarah Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba mensyarah hadits di bawah secara tahlili. Koreksi seperti dosen:
1. Unsur yang sudah ada dan yang terlewat (rawi, gharib, syarah jumlah, hukum, khilaf).
2. Kekeliruan makna atau istinbath, dengan alasan.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Versi perbaikan yang ringkas.

Hadits:
[TEMPEL HADITS]

Syarahku:
[TEMPEL SYARAHKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Hadits Tahlili (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Hadits Tahlili dari hadits-hadits muqarrar yang kutempel:
1. Tiga atau empat السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Campuran: teks hadits + sub-soal (الرَّاوِي الْأَعْلَى، شَكِّلْ، بَيِّنْ مَعْنَى، اِشْرَحْ)، "ظَاهِرُ الْحَدِيثِ يُفِيدُ تَعَارُضًا مَعَ ... وَضِّحْ"، أَقْوَالُ الْأَئِمَّةِ وَالرَّاجِحُ، ✓/✗ مَعَ التَّعْلِيلِ، أَكْمِلْ، اِخْتَرْ.
3. Matan hanya dari teks yang kutempel.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

Hadits muqarrar:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Hadits untuk muqarrar bab [SEBUTKAN BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: minta aku membaca awal hadits, menyebut rawinya, atau menjelaskan satu jumlah.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), hadits yang lemah, dan 3 hal yang harus kuperbaiki.

Kutip matan hanya yang kamu yakini redaksinya; kalau ragu, tanyakan dengan menyebut tema haditsnya saja.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Hadits Tahlili",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN JUMLAH HADITS & BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap hadits: jenis pertanyaan yang cocok (rawi, tasykil, gharib, syarah, hukum, khilaf, ta'arudh) dan satu contoh redaksinya dalam bahasa Arab.
2. Hadits yang punya khilaf atau ta'arudh — siapkan kerangka jawabannya.
3. Cara menulis jawaban syarah dan khilaf yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim hadits tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi syarah hadits dan catatanku berantakan. Bantu aku:
1. Rapikan per hadits: rawi → gharib → syarah jumlah → hukum → khilaf, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah. Jangan mengubah atau melengkapi matan dari ingatan.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang syarah sebuah hadits dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru dari sisi makna, hukum, dan khilaf.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Bandingkan Syarah Ibnu Hajar & An-Nawawi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk hadits di bawah, bandingkan pendekatan syurrah:
1. Ibnu Hajar dalam Fathul Bari, An-Nawawi dalam Syarh Shahih Muslim, dan Ash-Shan'ani dalam Subulus Salam — hanya isi yang kamu yakini dari kitab itu.
2. Titik sepakat dan titik beda, dengan alasan perbedaannya.
3. Tabel: pensyarah | fokus syarah | pokok penjelasan | catatan.

Kalau kamu tidak yakin isi salah satu kitab untuk hadits ini, katakan terus terang.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Istinbath Hukum & Qawa'id dari Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari hadits di bawah, tunjukkan cara fuqaha mengambil hukum:
1. Hukum-hukum yang diambil dan wajh dalalah-nya (dari lafazh apa hukum itu dipahami).
2. Kaidah ushul atau kaidah fiqh yang terpakai.
3. Khilaf madzhab yang bersandar pada hadits ini dan sebabnya (perbedaan riwayat, pemahaman lafazh, atau dalil lain).

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kontekstualisasi Hadits: Jawab Syubhat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Hadits di bawah sering dipakai untuk syubhat atau disalahpahami. Bantu aku:
1. Sebutkan kesalahpahaman atau syubhat yang umum tentang hadits ini.
2. Jawab dengan kaidah memahami hadits: jalur riwayat lain, konteks (sabab wurud), dan kaidah bahasa.
3. Rujukan ulama hanya yang kamu yakini.
4. Rangkum jawaban dalam 3–4 kalimat Arab + arti, gaya jawaban ujian.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "hadits-maudhui",
    name: "Hadits Maudhu'i",
    nameArabic: "الحديث الموضوعي",
    category: "haditsi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Hadits tematik — mengumpulkan dan menganalisis hadits berdasarkan tema tertentu, termasuk menyelesaikan hadits yang tampak bertentangan.",
    descriptionArabic: "جمع الأحاديث وتحليلها حسب الموضوعات",
    kitabUtama: [
      { nama: "Riyadhus Shalihin",       arabic: "رياض الصالحين",       penulis: "Imam Nawawi" },
      { nama: "At-Targhib wat Tarhib",   arabic: "الترغيب والترهيب",   penulis: "Al-Mundziri" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Kumpulkan, sintesis, dan analisis hadits tematik", why: "Hadits maudhu'i butuh AI yang bisa mengelola banyak hadits sekaligus dan menganalisis konsistensi atau kontradiksi antar hadits dalam satu tema." },
      { tool: "notebooklm",  rank: 2, strength: "Navigasi kitab hadits tematik yang di-upload",    why: "Upload Riyadhus Shalihin atau kitab tematik lain untuk drill dan navigasi hadits berdasarkan bab." },
    ],
    tutorial: {
      overview: "Hadits maudhu'i mirip tafsir maudhu'i tapi berbasis hadits — kumpulkan, klasifikasi, analisis tema.",
      steps: [
        { title: "Tentukan tema dengan batas jelas",  body: "Pilih tema yang spesifik (mis. 'Keutamaan Sabar' bukan 'Akhlak'). Tema terlalu luas akan sulit dikelola." },
        { title: "Kumpulkan hadits terkait",          body: "Minta AI bantu kumpulkan hadits dengan berbagai redaksi yang membahas tema. Verifikasi ke Mu'jam Al-Mufahras lil Alfazh Al-Hadits." },
        { title: "Nilai derajat setiap hadits",       body: "Untuk tiap hadits, pastikan derajatnya (shahih/hasan/dha'if). Jangan pakai hadits dha'if sebagai hujjah hukum." },
        { title: "Analisis mukhtaliful hadits",       body: "Kalau ada hadits yang tampak bertentangan dalam tema yang sama, pakai metode jam'u, naskh, atau tarjih." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Metode Hadits Maudhu'i (Tematik)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْحَدِيثُ الْمَوْضُوعِيُّ sebagai bekal ujian:
1. Ta'rif-nya, dan bedanya dengan الشَّرْحُ التَّحْلِيلِيُّ.
2. Nasy'ah (awal kemunculan) metode ini dan faedah-faedahnya.
3. Langkah menulis bahts maudhu'i: memilih tema, mengumpulkan hadits, memeriksa derajat, menyusun unsur, lalu menyimpulkan.
4. Hati-hati dengan kata "مَوْضُوعِيّ" (tematik) dan "مَوْضُوع" (hadits palsu) — jelaskan bedanya.

Format: tabel perbandingan, lalu langkah bernomor.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kajian Tematik Satu Tema Muqarrar (Demonstrasi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kerjakan kajian hadits tematik untuk tema muqarrar [SEBUTKAN TEMA, mis. Al-Usrah, Al-Israf, Al-Bi'ah, Al-Kaba'ir]:
1. Makna tema secara bahasa dan istilah.
2. Hadits-hadits pokok beserta mukharrij-nya — hanya yang kamu yakini riwayat dan derajatnya. Kalau ragu, sebut tema haditsnya dan tandai "perlu dicek"; jangan menyusun matan dari ingatan.
3. Susun unsur tema menjadi subbab (hakikat, bentuk, hukum, dampak, solusi), dengan dalil di tiap subbab.
4. Masalah fiqh yang terkait tema dan pendapat ulama, lalu kesimpulan dalam 4–5 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Soal 'Min Khilal Dirasatika li Maudhu' ...'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal Hadits Maudhu'i Azhar biasanya berbentuk "مِنْ خِلَالِ دِرَاسَتِكَ لِمَوْضُوعِ ... أَجِبْ" lalu beberapa pertanyaan: hakikat, bentuk, hukum, hikmah, dan dalil. Untuk tema [SEBUTKAN TEMA]:
1. Jenis pertanyaan yang mungkin muncul, masing-masing dengan redaksi Arab.
2. Kerangka jawaban tiap jenis: hukum + dalil + wajh dalalah, atau hikmah bernomor.
3. Satu contoh jawaban lengkap dalam bahasa Arab + terjemah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Masalah Fiqh & Khilaf dalam Tema Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema hadits sering memuat masalah hukum (mis. menyamakan pemberian kepada anak laki-laki dan perempuan, israf air dalam wudhu, salam dengan selain lafazh salam). Untuk tema [SEBUTKAN TEMA]:
1. Daftar masalah hukum yang ada di tema ini.
2. Untuk tiap masalah: pendapat ulama, dalil tiap pendapat, dan yang rajih beserta alasannya.
3. Hadits yang tampak bertentangan dan cara menjamaknya.

Sebut hadits hanya yang kamu yakini riwayatnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Peta Hafalan per Tema Muqarrar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema-tema muqarrar semester ini: [SEBUTKAN TEMA-TEMA, mis. As-Salam; Al-Bi'ah; Al-Israf; Al-Ihtikar]. Buatkan peta hafalan:
1. Satu tabel per tema: unsur | hukum atau poin | dalil (hadits dan mukharrij-nya) | kata kunci Arab berharakat.
2. Tandai poin yang biasa ditanya dengan angka ("ثَلَاثَةٌ مِنْ حُقُوقِ ...").
3. Hadits hanya yang kamu yakini; sisanya tandai "cek di kitab muqarrar".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kartu Hafalan Hadits Kunci & Gharib-nya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari hadits-hadits muqarrar yang kutempel di bawah, buatkan kartu hafalan:
1. Satu kartu per hadits: potongan kunci matan (persis dari teks yang kutempel) | tema | rawi dan mukharrij | poin yang diambil.
2. Kata gharib dan maknanya — kertas ujian menanyakannya lewat soal "أَكْمِلْ".
3. Setelah kartu: kuis 6 soal أَكْمِلْ. Jangan beri jawaban dulu.

Hadits-hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Hadits Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema muqarrar-ku: [SEBUTKAN TEMA-TEMA]. Buatkan jadwal muraja'ah:
1. Bagi per tema sesuai jumlah hadits dan masalah fiqh-nya.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu hukum + dalil, satu hikmah, tiga soal أَكْمِلْ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | tema | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Uraian Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 3 soal uraian untuk tema [SEBUTKAN TEMA] dengan redaksi Arab seperti kertas asli:
1. Pola: "مِنْ خِلَالِ دِرَاسَتِكَ لِمَوْضُوعِ ... أَجِبْ عَمَّا يَلِي" lalu 2–3 pertanyaan: "مَا حَقِيقَةُ ... وَصُوَرُهُ؟"، "مَا حُكْمُ ... مَعَ ذِكْرِ الدَّلِيلِ"، "وَضِّحِ الْحِكْمَةَ مِنْ ...".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: poin yang kurang, dalil yang tidak tepat, dan hukum yang keliru.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shahih-Khatha' & Akmil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari tema [SEBUTKAN TEMA-TEMA], buat drill seperti bagian pendek kertas ujian:
1. 6 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ لِلْخَطَأِ".
2. 5 soal "أَكْمِلْ مَا يَأْتِي", termasuk makna kata gharib dalam hadits muqarrar.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dan nilai ta'lil-ku.

Hanya buat soal yang jawabannya kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Rancang Bahts Maudhu'i (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "اُذْكُرْ عَنَاصِرَ الْخُطُوَاتِ اللَّازِمَةِ لِكِتَابَةِ بَحْثٍ مَوْضُوعِيٍّ". Aku sudah mencoba menyusun rancangan bahts untuk sebuah tema (di bawah). Koreksi seperti dosen:
1. Langkah dan unsur yang sudah tepat, dan yang terlewat.
2. Urutan subbab: apakah logis (hakikat, bentuk, hukum, dampak, solusi)?
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Versi perbaikan yang ringkas.

Rancanganku:
[TEMPEL RANCANGANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Hadits Maudhu'i (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari tema muqarrar [SEBUTKAN TEMA-TEMA]:
1. Dua sampai tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Isi: ta'rif hadits maudhu'i atau bedanya dengan tahlili; "مِنْ خِلَالِ دِرَاسَتِكَ لِمَوْضُوعِ ..." dengan pertanyaan hukum + dalil, hikmah, dan dampak; lalu ✓/✗ مَعَ التَّعْلِيلِ dan أَكْمِلْ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Hadits Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk tema [SEBUTKAN TEMA-TEMA]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: hukum suatu masalah dan dalilnya, hikmah, atau makna kata dalam hadits.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), tema yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Hadits Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tema muqarrar semester ini: [SEBUTKAN TEMA-TEMA]. Bantu aku menyusun strategi ujian:
1. Untuk tiap tema: jenis soal yang cocok (hakikat & bentuk, hukum + dalil, hikmah, khilaf, ✓/✗, أَكْمِلْ) dan satu contoh redaksinya dalam bahasa Arab.
2. Masalah hukum dan dalil yang wajib kukuasai per tema.
3. Cara menulis jawaban hukum + dalil yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim tema tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Hadits Maudhu'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi satu tema hadits dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: tema → unsur/subbab → hadits (seperti yang kucatat) → hukum dan penjelasan syaikh.
2. Lengkapi harakat istilah. Jangan mengubah atau melengkapi matan hadits dari ingatan.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu tema dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk hukum dan dalil yang kusebut.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Hadits Maudhu'i untuk Isu Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Terapkan metode hadits maudhu'i pada isu [SEBUTKAN ISU, mis. krisis air, konsumerisme, etos kerja]:
1. Rumuskan tema dan kata kunci pencarian hadits.
2. Hadits pokok beserta mukharrij dan derajatnya — hanya yang kamu yakini; tandai "perlu dicek" bila ragu.
3. Susun menjadi subbab dan simpulkan tuntunan Nabi ﷺ. Bedakan dengan jelas antara yang ditunjukkan hadits dan penerapan kontemporer.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Padukan Tema Hadits dengan Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tema [SEBUTKAN TEMA], tunjukkan hubungan hadits-haditsnya dengan Al-Qur'an:
1. Ayat pokok (surat:ayat) yang menjadi dasar tema.
2. Fungsi hadits terhadap ayat: menegaskan, merinci, mengkhususkan, atau menambah hukum.
3. Kesimpulan terpadu dalam 4–5 poin.

Redaksi ayat dan hadits hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Syarah Tematik & Tahlili untuk Satu Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk hadits di bawah, tunjukkan beda hasil dua pendekatan:
1. Syarah tahlili: per jumlah, gharib, dan hukum.
2. Syarah maudhu'i: tempat hadits ini dalam tema besarnya dan hadits-hadits pendampingnya.
3. Tabel: aspek | tahlili | maudhu'i — lalu kapan tiap pendekatan paling berguna.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "mustholah-hadits",
    name: "Mustholah Hadits",
    nameArabic: "مصطلح الحديث",
    category: "haditsi",
    fakultas: ["ushuluddin", "dirasat", "dirasat-banin", "syariah"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["1", "2", "3", "4", "pasca"],
    description: "Ilmu klasifikasi hadits — shahih, hasan, dha'if, mawdhu', kaidah-kaidah ilmu rijal, dan terminologi muhadditsin.",
    descriptionArabic: "علم قواعد تصنيف الأحاديث وأحوال الرواة",
    kitabUtama: [
      { nama: "Nukhbatul Fikar",             arabic: "نخبة الفكر",              penulis: "Ibnu Hajar Al-'Asqalani" },
      { nama: "Taysir Mustholahil Hadits",   arabic: "تيسير مصطلح الحديث",    penulis: "Mahmud Ath-Thahhan" },
      { nama: "Al-Baiquniyyah",              arabic: "المنظومة البيقونية",     penulis: "Al-Baiquni" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill definisi, matan Baiquniyyah, klasifikasi hadits", why: "Mustholah butuh banyak hafalan definisi dan klasifikasi. NotebookLM dengan source kitab bisa drill akurat tanpa memperoleh definisi yang salah." },
      { tool: "claude",     rank: 2, strength: "Penjelasan istilah dan perbedaan antar kategori hadits", why: "Claude bagus untuk menjelaskan nuansa perbedaan antar istilah yang mirip (mis. mursal vs munqathi') dengan contoh konkret." },
    ],
    tutorial: {
      overview: "Mustholah adalah kamus bahasa para muhadditsin — hafal istilah dan klasifikasi adalah fondasi.",
      steps: [
        { title: "Hafal klasifikasi utama dulu",    body: "Mulai dari 3 kategori besar: shahih, hasan, dha'if. Setelah itu pelajari sub-kategori dari masing-masing." },
        { title: "Bedakan istilah yang mirip",      body: "Banyak istilah yang mirip tapi beda makna: mursal vs munqathi', mawdhu' vs mathruk, mashhur vs mustafidh. Minta AI jelaskan perbedaannya." },
        { title: "Hafal matan Baiquniyyah",         body: "Matan Baiquniyyah adalah nazham 34 bait yang merangkum mustholah secara komprehensif. Gunakan NotebookLM untuk drill." },
        { title: "Aplikasi ke hadits nyata",        body: "Latih mengklasifikasikan hadits nyata berdasarkan kaidah mustholah. Ini skill yang diuji di Azhar." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ulum / Mustholah Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh ilmu Mustholah Hadits:
1. Ta'rif عِلْمُ الْحَدِيثِ رِوَايَةً dan دِرَايَةً, مَوْضُوعُهُ, dan siapa yang pertama menulisnya — sering ditanyakan.
2. Istilah dasar: الْحَدِيث، الْخَبَر، الْأَثَر، السَّنَد، الْإِسْنَاد، الْمَتْن، الْمُسْنِد، الْمُحَدِّث، الْحَافِظ، الْحُجَّة.
3. Pembagian khabar: dari sisi jalur (mutawatir, ahad) dan dari sisi diterima-ditolak (maqbul, mardud), lalu cabang-cabangnya.
4. Sebab tertolaknya hadits: saqth fis-sanad dan tha'n fir-rawi, dengan jenis-jenis di bawahnya.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Hadits Shahih, Hasan, dan Dha'if",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tiga jenis ini dengan rumus yang dipakai kertas ujian: ta'rif lughatan wa ishthilahan → syarat → hukum → mushannafat.
1. الصَّحِيحُ لِذَاتِهِ dan لِغَيْرِهِ: ta'rif, lima syarat, hukum, kitab yang memuatnya, dan maratib ash-shahih.
2. الْحَسَنُ لِذَاتِهِ dan لِغَيْرِهِ: ta'rif, bedanya dengan shahih, dan dari mana "tarqiyah"-nya terjadi.
3. الضَّعِيف: ta'rif, jenis yang bisa naik (yanjabir) dan yang tidak, serta syarat mengamalkannya dalam fadha'il al-a'mal.
4. Tiga pernyataan benar/salah untuk mengujiku — jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dha'if karena Terputusnya Sanad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan jenis hadits yang tertolak karena سَقْطٌ فِي السَّنَدِ:
1. الْمُعَلَّق، الْمُرْسَل، الْمُعْضَل، الْمُنْقَطِع: ta'rif, letak keterputusan, dan hukumnya (termasuk khilaf berhujjah dengan mursal).
2. الْمُدَلَّس dan الْمُرْسَلُ الْخَفِيّ: bedanya dengan saqth yang jelas.
3. Gambar sanad sederhana (teks: Nabi ﷺ ← sahabat ← tabi'i ← ... ← mushannif) untuk menunjukkan letak gugurnya perawi pada tiap jenis.
4. Pasangan yang paling sering tertukar dan cara membedakannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Jarh wa Ta'dil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan ilmu الْجَرْحُ وَالتَّعْدِيل:
1. Ta'rif jarh dan ta'dil, serta 'adalah dan dhabth sebagai dua syarat perawi.
2. Maratib ta'dil dan maratib jarh dengan lafazh Arab tiap tingkat, serta hukum hadits dari tiap tingkat.
3. Kaidah bila jarh dan ta'dil bertentangan pada satu perawi (jarh mufassar, dll).
4. Syarat tahammul dan ada' (mis. apakah Islam dan baligh disyaratkan saat tahammul).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Maratib Jarh wa Ta'dil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal maratib ta'dil dan jarh sesuai kitab muqarrar-ku (mis. Taysir Mustholahil Hadits), kalau kamu yakin urutannya:
1. Urutkan dari tertinggi ke terendah, dengan lafazh Arab berharakat + arti untuk tiap tingkat.
2. Hukum hadits dari perawi di tiap tingkat.
3. Jembatan keledai untuk urutannya.
4. Tes: sebut lafazh acak, aku sebutkan tingkat dan hukumnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Jenis Hadits: Ta'rif, Hukum, Mushannafat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan jenis hadits untuk bab [SEBUTKAN BAB, mis. al-maqbul, al-mardud bi saqth]:
1. Kolom: jenis (Arab berharakat) | ta'rif ishthilahi singkat | hukum | kitab yang memuatnya (bila ada dan kamu yakin).
2. Kelompokkan per pembagian.
3. Tandai ⚠️ pasangan yang sering tertukar (mis. mursal vs munqathi', hasan li ghairihi vs shahih li ghairihi).
4. Setelah tabel: 5 soal أَكْمِلْ ("الْحَدِيثُ الْمُعَلَّقُ اصْطِلَاحًا هُوَ ......"). Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Mustholah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. mabadi', al-khabar, ash-shahih, al-hasan]. Buatkan jadwal muraja'ah:
1. Urutkan dari istilah dasar ke pembagian khabar, lalu jenis mardud.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif persis, syarat, hukum, dan mushannafat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Klasifikasi Hadits dari Keadaan Sanad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menentukan jenis hadits dari keadaan sanadnya:
1. Tulis 8 deskripsi sanad (mis. "seorang tabi'i berkata: Rasulullah ﷺ bersabda...", "dua perawi berturut-turut gugur di tengah sanad"), tanpa mengarang nama perawi tertentu.
2. JANGAN beri jawaban. Aku sebutkan jenisnya dan hukumnya.
3. Koreksi per nomor dan tunjukkan letak cacatnya dengan gambar sanad teks.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Ta'rif Istilah & Isian (Akmil)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan dua bagian untuk bab [SEBUTKAN BAB]:
1. عَرِّفْ بِالْمُصْطَلَحَاتِ الْآتِيَةِ — 5 istilah (mis. al-khabar, al-hujjah, al-hasan li ghairihi, al-ahad, ashahh al-asanid).
2. أَكْمِلْ — 5 kalimat rumpang seperti "أَوَّلُ مُصَنَّفٍ فِي الصَّحِيحِ الْمُجَرَّدِ هُوَ ......".
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: tunjukkan qayd (batasan) dalam ta'rif yang terlewat, karena itu yang dipotong nilainya oleh mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Benar-Salah & Pilihan Ganda Mustholah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Mustholah sering memuat bagian panjang benar-salah dan pilihan. Untuk bab [SEBUTKAN BAB]:
1. 10 pernyataan ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّصْوِيبِ, sebagian keliru secara halus (mis. jumlah syarat, pendapat Ibnu Ash-Shalah, urutan maratib).
2. 5 soal اِخْتَرِ الْجَوَابَ الصَّحِيحَ dengan tiga pilihan.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per nomor dengan alasan singkat.

Untuk fakta seperti jumlah hadits atau nama mushannif, pakai hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Mustholah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Mustholah Hadits untuk bab [SEBUTKAN BAB, mis. "semester ini" atau al-khabar sampai adh-dha'if]:
1. Tiga atau empat السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Mustholah Azhar: عَرِّفْ ... لُغَةً وَاصْطِلَاحًا وَاذْكُرْ شُرُوطَهُ وَحُكْمَهُ وَأَهَمَّ مُصَنَّفَاتِهِ، عَرِّفْ بِالْمُصْطَلَحَاتِ الْآتِيَةِ، اُذْكُرْ مَرَاتِبَ...، مَا الْفَرْقُ بَيْنَ...، أَكْمِلْ، ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّصْوِيبِ، اِخْتَرِ الْجَوَابَ الصَّحِيحَ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Mustholah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Mustholah untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, syarat, beda dua istilah, atau jenis hadits dari satu gambaran sanad.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, terutama qayd ta'rif yang terlewat, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Mustholah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif + syurut + hukm + mushannafat, maratib, al-farq, akmil, benar/salah) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Ta'rif yang wajib hafal persis, lengkap dengan qayd-nya.
3. Cara menulis jawaban ta'rif yang dapat nilai penuh: lughatan → ishthilahan → syarh al-qayd → contoh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Mustholah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per istilah: ta'rif → syarat → hukum → contoh atau kitab, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — terutama qayd dalam ta'rif.
2. Koreksi yang keliru dengan ta'rif yang benar.
3. Ajukan 3 pertanyaan yang menguji pemahaman — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Telaah Kitab-Kitab Hadits Induk",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan kitab-kitab hadits induk seperti yang dibahas di bab mushannafat:
1. Shahih Al-Bukhari dan Shahih Muslim: syarat masing-masing dan alasan jumhur mengunggulkan Al-Bukhari.
2. Sunan yang empat, Al-Muwaththa', dan Musnad Ahmad: ciri dan kedudukannya.
3. Kitab mustakhraj dan mustadrak: ta'rif, contoh, dan faedahnya.
4. Istilah muttafaq 'alaih, asy-syaikhan, al-jama'ah.

Untuk angka seperti jumlah hadits, sebut hanya bila kamu yakin dan sebut pendapat siapa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bagaimana Ulama Menilai Satu Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk hadits di bawah, tunjukkan cara kerja ilmu mustholah:
1. Langkah menilai hadits: takhrij, meneliti ittishal, 'adalah dan dhabth perawi, syudzudz, dan 'illah.
2. Kalau kamu yakin status hadits ini dan siapa yang menilainya, sebutkan beserta alasannya. Kalau tidak yakin, katakan terus terang dan jelaskan saja langkah yang harus kutempuh untuk mengeceknya.
3. Istilah mustholah yang terpakai dalam penilaian itu.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syubhat seputar Hadits & Jawabannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan secara ilmiah syubhat [SEBUTKAN SYUBHAT, mis. "hadits baru ditulis dua abad setelah Nabi ﷺ"]:
1. Sajikan syubhatnya secara jujur beserta argumennya.
2. Jawaban ulama hadits: sejarah penulisan dan hafalan, sistem isnad, dan ilmu rijal.
3. Bagian syubhat yang mengandung kebenaran parsial dan bagaimana ulama menyikapinya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "manahij-muhadditsin",
    name: "Manahij Al-Muhadditsin",
    nameArabic: "مناهج المحدثين",
    category: "haditsi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Metodologi para muhadditsin — manhaj Bukhari, Muslim, Tirmidzi, Abu Dawud, Nasa'i, Ibnu Majah dalam menyusun kitab-kitab hadits.",
    descriptionArabic: "مناهج العلماء في رواية وتدوين الحديث",
    kitabUtama: [
      { nama: "Manhaj An-Naqd fi 'Ulumil Hadits", arabic: "منهج النقد في علوم الحديث", penulis: "Nuruddin 'Itr" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Komparasi mendalam manhaj antar imam hadits",    why: "Membandingkan manhaj 6 imam membutuhkan kemampuan menyintesis banyak informasi. Claude kuat dalam analisis komparatif tekstual." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi syarat dan karakteristik spesifik imam", why: "Perplexity bisa membantu verifikasi klaim spesifik tentang syarat seorang imam dengan referensi ke kitab muqaddimah atau studi akademik." },
    ],
    tutorial: {
      overview: "Memahami manhaj setiap imam membantu kita membaca kitab hadits mereka dengan lebih tepat.",
      steps: [
        { title: "Baca muqaddimah tiap kitab",    body: "Setiap imam hadits menjelaskan manhajnya di muqaddimah. Ini primer — baca muqaddimah Shahih Bukhari, muqaddimah Muslim, dan pengantar Tirmidzi di akhir kitabnya." },
        { title: "Pahami syarat shahih tiap imam", body: "Bukhari dan Muslim punya syarat berbeda. Memahami ini menjelaskan kenapa hadits yang ada di Bukhari tidak ada di Muslim dan sebaliknya." },
        { title: "Kenali ciri-ciri unik tiap kitab", body: "Tirmidzi selalu menyebutkan derajat hadits dan pendapat fuqaha. Abu Dawud fokus ke hadits hukum. Kenali karakter masing-masing." },
        { title: "Banding untuk memahami lebih dalam", body: "Saat mempelajari satu hadits, lihat bagaimana kitab berbeda meriiwayatkan. Ini buka perspektif tentang transmisi hadits." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Manahij Al-Muhadditsin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif مَنَاهِجُ الْمُحَدِّثِينَ secara bahasa dan istilah, dan kitab-kitab yang membahasnya.
2. Cara penyusunan karya hadits: الْجَوَامِعُ، السُّنَنُ، الْمَسَانِيدُ، الْمَعَاجِمُ، الْمُسْتَدْرَكَاتُ، الْمُسْتَخْرَجَاتُ، الْأَجْزَاءُ، كُتُبُ الرِّجَالِ وَالتَّوَارِيخِ — ta'rif singkat tiap jenis dan satu contoh.
3. Karya-karya terkenal per abad hijriah (abad 3 sampai 6) — hanya yang kamu yakini abadnya.

Format: bagan jenis karya, lalu tabel abad | kitab | penulis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manhaj Al-Bukhari & Muslim",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua Shahih seperti yang diuji:
1. Nama ilmiah lengkap Shahih Al-Bukhari dan penjelasan tiap kata dalam nama itu.
2. Syarat Al-Bukhari (termasuk soal liqa' dan mu'asharah) dan siapa imam yang pertama menyebutkannya.
3. Keistimewaan Shahih Muslim dibanding Al-Bukhari: cara penyajian hadits, penggabungan jalur, syarat rijal, dan persambungan sanad.
4. Tarajim al-abwab Al-Bukhari: kenapa disebut "فِقْهُ الْبُخَارِيِّ فِي تَرَاجِمِهِ".

Sebut data yang diperselisihkan ulama sebagai khilaf, jangan sebagai kepastian.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manhaj Sunan, Mu'jam & Mustadrak",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan manhaj kitab-kitab berikut sesuai muqarrar-ku: [SEBUTKAN KITAB, mis. Sunan Abi Dawud, Mu'jam Ath-Thabarani, Mustadrak Al-Hakim, Shahih Ibni Hibban]:
1. Untuk tiap kitab: penulis, cara penyusunan, syarat, dan istilah khususnya.
2. Kalau muqarrar memuat risalah Abu Dawud kepada penduduk Makkah, jelaskan maksud "وَمَا لَمْ أَذْكُرْ فِيهِ شَيْئًا فَهُوَ صَالِحٌ" dan pendapat ulama tentangnya.
3. Penilaian ulama tentang derajat hadits di kitab itu (mis. tasahul Al-Hakim, urutan Ibnu Khuzaimah dan Ibnu Hibban).

Data yang kamu tidak yakini, tandai "perlu dicek di muqarrar".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Soal 'Bima Tufassir ...' & Tarjamah Imam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering bertanya "بِمَ تُفَسِّرُ ..." (menjelaskan sebab suatu fakta) dan "عَرِّفْ بِالْإِمَامِ ... مَعَ ذِكْرِ ثَلَاثَةِ مُصَنَّفَاتٍ لَهُ". Ajari aku menjawab keduanya untuk imam dan kitab di muqarrar-ku: [SEBUTKAN IMAM & KITAB].
1. Kerangka tarjamah: nama dan nasab, kelahiran dan wafat, guru dan murid, karya, dan pujian ulama.
2. Kerangka jawaban "بِمَ تُفَسِّرُ": fakta, sebab-sebab yang mungkin, lalu kesimpulan.
3. Satu contoh jawaban dalam bahasa Arab + terjemah.

Tahun dan nama hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Kitab Hadits & Manhajnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan kitab-kitab di muqarrar-ku: [SEBUTKAN KITAB-KITAB].
1. Kolom: kitab (Arab berharakat) | penulis | wafat | jenis karya | cara penyusunan | syarat | penilaian ulama.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "صَوَابٌ أَوْ خَطَأٌ". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah Jenis Karya Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal persis:
1. Istilah: الْجَامِعُ، السُّنَنُ، الْمُسْنَدُ، الْمُعْجَمُ، الْمُسْتَدْرَكُ، الْمُسْتَخْرَجُ، الْجُزْءُ، الْأَطْرَافُ، التَّصْنِيفُ عَلَى الطَّبَقَاتِ، التَّصْنِيفُ عَلَى الْأَبْوَابِ.
2. Untuk tiap istilah: satu contoh kitab.
3. Tulis dalam Arab berharakat + terjemah, lalu uji aku satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Manahij Muhadditsin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN IMAM & KITAB]. Buatkan jadwal muraja'ah:
1. Bagi per imam dan kitab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu tarjamah, satu manhaj kitab, lima soal صواب/خطأ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Uraian Manhaj Kitab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 3 soal uraian tentang kitab-kitab di muqarrar-ku ([SEBUTKAN KITAB]) dengan redaksi Arab seperti kertas asli:
1. Pola: "عَرِّفْ بِطَرِيقَةِ التَّصْنِيفِ عَلَى ... ثُمَّ وَضِّحْ مَنْهَجَ الْإِمَامِ ... فِي ..."، "بَيِّنِ الْمُمَيِّزَاتِ الَّتِي تَمَيَّزَ بِهَا ... عَنْ ..."، "اِشْرَحْ هَذِهِ الْعِبَارَةَ بِالتَّفْصِيلِ".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: unsur yang terlewat, data yang keliru, dan perbandingan yang kurang tajam.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shawab-Khatha' Kitab & Imam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari muqarrar [SEBUTKAN IMAM & KITAB], buat 10 pernyataan seperti kertas ujian: "ضَعْ كَلِمَةَ (صَوَابٌ) أَوْ (خَطَأٌ)".
1. Campur tentang abad penulisan, cara penyusunan, syarat, derajat hadits, dan penilaian ulama.
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan dan betulkan pernyataan yang salah.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Qira'ah Muqaddimah Kitab Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah bertanya tentang pengalaman membaca sebuah kitab hadits dan muqaddimah-nya. Aku tempel potongan muqaddimah atau halaman dari kitab yang kubaca. Bantu aku:
1. Tanyakan dulu: menurutku apa manhaj penulis dari teks ini? Tunggu jawabanku.
2. Setelah itu tunjukkan petunjuk manhaj di teks: cara penyusunan, syarat, istilah, dan jenis riwayat (marfu', mauquf, maqthu').
3. Bantu aku menulis "وَصْفُ التَّجْرِبَةِ": pentingnya dan pelajaran yang diambil, dalam 4–5 kalimat Arab.

Teks:
[TEMPEL TEKS KITAB]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Manahij Muhadditsin (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN IMAM & KITAB]:
1. Dua atau tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Campuran: ta'rif; "عَرِّفْ بِالْإِمَامِ ... مَعَ ذِكْرِ ثَلَاثَةِ مُصَنَّفَاتٍ لَهُ"; manhaj kitab; "بِمَ تُفَسِّرُ ..."; syarah sebuah ungkapan imam; lalu 10 pernyataan صواب/خطأ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Manahij Muhadditsin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN IMAM & KITAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: tarjamah imam, syarat kitab, cara penyusunan, atau perbandingan dua kitab.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), kitab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Manahij Muhadditsin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN IMAM & KITAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap imam dan kitab: jenis soal yang cocok (tarjamah, manhaj, syarat, perbandingan, بِمَ تُفَسِّرُ, صواب/خطأ) dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal persis dan yang cukup dipahami.
3. Kerangka jawaban manhaj kitab yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Manahij Muhadditsin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: imam → kitab → cara penyusunan → syarat → penilaian ulama → contoh yang disebut syaikh.
2. Lengkapi harakat nama kitab dan istilah.
3. Tandai (?) data yang terpotong atau meragukan (tahun, nama, jumlah hadits). Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang manhaj satu kitab hadits dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Sejarah Tadwin & Perkembangan Karya Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Telusuri perkembangan penyusunan hadits dari masa ke masa:
1. Penulisan di masa Nabi ﷺ dan sahabat, tadwin resmi, lalu masa keemasan abad ketiga.
2. Pergeseran bentuk karya dari abad ke abad, dan sebab melemahnya perhatian pada 'ulum al-hadits di abad-abad tertentu.
3. Garis waktu dengan kitab-kitab penanda — hanya yang kamu yakini tahunnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Manhaj Dua Kitab Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan [SEBUTKAN DUA KITAB, mis. Shahih Ibni Khuzaimah dan Shahih Ibni Hibban]:
1. Penulis, cara penyusunan, syarat, dan istilah.
2. Penilaian ulama: mana yang lebih ketat dan alasannya.
3. Tabel perbandingan, lalu kapan tiap kitab paling berguna saat meneliti hadits.

Isi hanya data yang kamu yakini; tandai "perlu dicek" bila ragu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Manhaj Kitab dengan Penilaian Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan kenapa memahami manhaj penulis penting ketika menilai hadits yang ada di kitabnya:
1. Contoh: diamnya Abu Dawud, "حَسَنٌ صَحِيحٌ" At-Tirmidzi, tashih Al-Hakim, dan "الْحِسَانُ" dalam Mashabih As-Sunnah.
2. Kesalahan yang terjadi kalau istilah penulis dipahami dengan istilah umum.
3. Kaidah praktis dalam 4–5 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "takhrij-hadits",
    name: "Takhrij Hadits",
    nameArabic: "تخريج الحديث",
    category: "haditsi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Praktikum mencari sumber hadits dari kitab-kitab utama dan menilai derajatnya. AI bisa membantu penelusuran, tapi verifikasi ke kitab asli wajib.",
    descriptionArabic: "إخراج الأحاديث من مصادرها الأصلية",
    kitabUtama: [
      { nama: "Ushul At-Takhrij wa Dirasatil Asanid", arabic: "أصول التخريج ودراسة الأسانيد", penulis: "Mahmud Ath-Thahhan" },
      { nama: "Tuhfatul Asyraf",                       arabic: "تحفة الأشراف",                 penulis: "Al-Mizzi" },
    ],
    recommendedAI: [
      { tool: "perplexity",  rank: 1, strength: "Cari sumber hadits di web dengan referensi kitab", why: "Perplexity bisa membantu menemukan di mana hadits diriwayatkan dengan mengacu ke sumber online terpercaya." },
      { tool: "claude",      rank: 2, strength: "Analisis jalur sanad dan evaluasi derajat",        why: "Setelah menemukan sumber, Claude bisa membantu menganalisis struktur sanad dan penilaian ulama terhadap jalur hadits." },
    ],
    tutorial: {
      overview: "Takhrij adalah ilmu praktis — prosesnya bertahap dan WAJIB diverifikasi ke sumber primer.",
      steps: [
        { title: "Pahami metode takhrij",           body: "Ada 5 metode: via lafal pertama, via kata-kata langka dalam matan, via perawi atas (sahabat), via tema, via status hadits. Pilih metode yang paling efisien." },
        { title: "Gunakan alat bantu digital",      body: "Dorar.net, sunnah.com, dan aplikasi hadits digital adalah alat takhrij. AI bisa bantu menelusuri, tapi bukan pengganti verifikasi manual." },
        { title: "WAJIB verifikasi ke kitab asli",  body: "AI bisa halusinasi tentang sanad hadits. Selalu konfirmasi dengan membuka langsung kitab hadits aslinya atau platform terpercaya (Dorar.net, Al-Maktabah Asy-Syamilah)." },
        { title: "Nilai derajat setelah takhrij",   body: "Setelah menemukan sumber, nilai derajat berdasarkan rijal dan komentar ulama. Ini langkah terpisah dari menemukan sumber." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Ta'rif, Anwa' & Fawaid Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dasar-dasar التَّخْرِيجُ seperti yang diuji di kertas Azhar:
1. Ta'rif secara bahasa dan istilah.
2. Dua jenisnya: التَّخْرِيجُ بِالرِّوَايَةِ dan التَّخْرِيجُ بِالْعَزْوِ, serta ungkapan istilah untuk menulis hasil takhrij pada tiap jenis (mis. "أَخْرَجَهُ ... فِي ... كِتَابِ ... بَابِ ...").
3. Tugas-tugas mukharrij (وَظَائِفُ الْمُخَرِّجِ) dan maksud "الطُّرُقُ" serta "الْقَوَاعِدُ" dalam ilmu takhrij.
4. Faedah-faedah takhrij.

Rujukan pokok: Ushul At-Takhrij wa Dirasat Al-Asanid (Ath-Thahhan).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Thuruq At-Takhrij (Metode Takhrij)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan metode-metode takhrij:
1. Metode-metode klasik menurut Ath-Thahhan: lewat rawi a'la, lewat awal matan, lewat kata yang jarang, lewat tema, dan lewat sifat sanad atau matan — dengan contoh kitab alat untuk tiap metode.
2. Takhrij dengan komputer: keunggulan dan kritiknya.
3. Cara memilih metode yang tepat dari keadaan hadits yang ada di tanganku.

Format: tabel metode | kapan dipakai | kitab alat | kelebihan | kekurangan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Kitab-kitab Sumber Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal ujian sering berbentuk "تَحَدَّثْ عَنْ كِتَابِ ... مُبَيِّنًا ...". Ajari aku kerangka jawabannya untuk kitab [SEBUTKAN KITAB, mis. Tuhfat Al-Asyraf, Nashb Ar-Rayah, Al-Badr Al-Munir, Al-Kamil]:
1. Kerangka: الْمُؤَلِّفُ وَوَفَاتُهُ ← سَبَبُ التَّأْلِيفِ ← طَرِيقَةُ التَّرْتِيبِ ← طَرِيقَةُ التَّخْرِيجِ مِنْهُ ← مَنْهَجُهُ الْعَامُّ ← هَلْ هُوَ مَصْدَرٌ أَصْلِيٌّ؟ ← اصْطِلَاحَاتُهُ.
2. Isi kerangka itu untuk kitab ini.
3. Nama lengkap, tahun wafat, dan istilah khusus penulis hanya kalau kamu yakin; kalau ragu, tulis "perlu dicek di muqarrar".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Mutaba'at & Syawahid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْمُتَابَعَاتُ وَالشَّوَاهِدُ:
1. Ta'rif mutaba'ah secara bahasa dan istilah, pembagiannya (تَامَّةٌ وَقَاصِرَةٌ), ta'rif tiap bagian, dan faedahnya.
2. Bedanya dengan syahid.
3. Kapan mutaba'at wajib ditampilkan dalam hasil takhrij, dan bagaimana mengurutkannya.
4. Satu skema sanad sederhana yang menunjukkan letak mutaba'ah tammah dan qashirah — pakai nama rawi rekaan yang jelas ditandai sebagai contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Kitab Takhrij & Penulisnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan kitab-kitab di muqarrar-ku: [SEBUTKAN KITAB-KITAB].
1. Kolom: kitab (Arab berharakat) | penulis | wafat | metode takhrij yang memakainya | cara penyusunan | sumber asli atau bukan.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal (kitab ↔ penulis ↔ metode). Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Ta'rif & Istilah Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal persis:
1. Istilah: التَّخْرِيجُ، التَّخْرِيجُ بِالرِّوَايَةِ، التَّخْرِيجُ بِالْعَزْوِ، الْمَصْدَرُ الْأَصْلِيُّ، الْأَطْرَافُ، الْمُتَابَعَةُ التَّامَّةُ وَالْقَاصِرَةُ، الشَّاهِدُ، الِاعْتِبَارُ.
2. Ungkapan baku penulisan hasil takhrij beserta maknanya.
3. Tulis dalam Arab berharakat + terjemah, lalu uji aku satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB & KITAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab teori dan per kitab sumber.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu "تَحَدَّثْ عَنْ كِتَابِ ...", dan satu latihan takhrij praktis.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Takhrij Praktis (Aku Cari, AI Periksa)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba mentakhrij hadits di bawah dan menuliskan hasilnya. Periksa seperti dosen:
1. Apakah metode yang kupilih tepat untuk keadaan hadits ini? Ada metode yang lebih cepat?
2. Apakah redaksi hasil takhrij-ku sesuai ungkapan baku (kitab, bab, nomor, jalur)?
3. Apakah urutan sumber dan mutaba'at-nya benar?
4. Jangan mengarang nomor hadits atau letak bab. Kalau kamu tidak yakin, katakan dan minta aku mengecek di kitabnya.

Hadits:
[TEMPEL HADITS]

Hasil takhrij-ku:
[TEMPEL HASIL TAKHRIJKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Pilih Metode & Kitab yang Tepat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 8 kasus pendek: tiap kasus menjelaskan keadaan hadits yang ada di tanganku (mis. hanya tahu rawi sahabatnya, hanya ingat awal matan, hanya ingat satu kata yang jarang, hadits dari kitab fiqh Hanafi).
1. Untuk tiap kasus aku harus menjawab: metode takhrij yang tepat dan kitab alatnya.
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan dan sebut alternatif bila ada.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Ta'rif, Taqsim & 'Allil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat 6 soal pendek dengan redaksi Arab seperti kertas asli:
1. Pola: "عَرِّفْ ... لُغَةً وَاصْطِلَاحًا"، "بَيِّنْ تَقْسِيمَهُ ثُمَّ عَرِّفْ كُلَّ قِسْمٍ"، "اُذْكُرْ فَائِدَتَيْنِ فَقَطْ"، "مَتَى يَلْزَمُ ...؟"، "هَلْ يُعَدُّ ... مَصْدَرًا أَصْلِيًّا؟ مَعَ التَّعْلِيلِ".
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi per soal dan beri jawaban model singkat dalam bahasa Arab.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Takhrij (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB & KITAB]:
1. Tiga atau empat السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Campuran: ta'rif + anwa' + fawaid; "تَحَدَّثْ عَنْ كِتَابِ ... مُبَيِّنًا اسْمَ مُؤَلِّفِهِ وَطَرِيقَةَ تَرْتِيبِهِ وَطَرِيقَةَ التَّخْرِيجِ مِنْهُ"; soal mutaba'at; soal takhrij dengan komputer (مَيْزَتَيْنِ وَمَأْخَذًا).
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB & KITAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, kitab dan penulisnya, cara takhrij dari sebuah kitab, atau kasus "hadits ini kamu takhrij lewat metode apa?".
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB & KITAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab atau kitab: jenis soal yang cocok (ta'rif + taqsim, tahaddats 'an kitab, mutaba'at, metode) dan satu contoh redaksinya dalam bahasa Arab.
2. Data kitab yang wajib hafal persis dan yang cukup dipahami.
3. Kerangka jawaban "تَحَدَّثْ عَنْ كِتَابِ ..." yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Takhrij",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi atau praktikum takhrij dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: bab → poin → kitab dan contoh yang disebut syaikh → langkah praktik.
2. Lengkapi harakat nama kitab dan istilah.
3. Tandai (?) data yang terpotong atau meragukan (nomor hadits, tahun wafat). Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu bab atau satu kitab takhrij dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Takhrij Digital: Cara Pakai & Batasannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ajari aku takhrij dengan perangkat digital secara bertanggung jawab:
1. Cara mencari hadits di perpustakaan digital (mis. Al-Maktabah Asy-Syamilah) atau situs hadits: kata kunci, variasi lafazh, dan penyaringan.
2. Keunggulan dan kritik metode ini — seperti yang ditanyakan di ujian.
3. Langkah verifikasi wajib: cocokkan dengan edisi cetak, cek nomor dan bab, dan jangan menerima hukum hadits dari situs tanpa sumber.
4. Kenapa jawaban AI (termasuk jawabanku ini) juga harus diverifikasi ke kitab.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Studi Kasus Takhrij dan Dirasat Sanad Lengkap",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dampingi aku mengerjakan takhrij lengkap untuk hadits di bawah, langkah demi langkah:
1. Tanyakan dulu metode yang ingin kupakai, lalu tunggu jawabanku.
2. Bimbing tiap langkah: mencari di kitab alat, merujuk ke sumber asli, mengumpulkan jalur, menyusun mutaba'at dan syawahid, lalu dirasat sanad.
3. Jangan menyebut nomor hadits, letak bab, atau hukum rawi yang tidak kamu yakini — minta aku mengeceknya dan melaporkan hasilnya.
4. Di akhir, bantu aku menulis hasil takhrij dengan ungkapan baku.

Hadits:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Takhrij sebagai Benteng dari Hadits Palsu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ada hadits yang sering beredar di media sosial (di bawah). Bantu aku memeriksanya dengan kaidah takhrij:
1. Langkah takhrij yang harus kulakukan dan kitab yang kurujuk, termasuk kitab-kitab tentang hadits maudhu' dan hadits yang masyhur di lisan orang.
2. Tanda-tanda palsu pada matan dan sanad menurut ulama hadits.
3. Jangan memvonis derajatnya kalau kamu tidak yakin — tunjukkan cara aku memastikannya sendiri.
4. Cara menyampaikan hasilnya kepada orang awam dengan santun.

Hadits yang beredar:
[TEMPEL HADITS]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  /* ============================================================
     BATCH 2 — FIQHI & AQDI (9 Maddah)
     ============================================================ */

  {
    id: "fiqh-madzhabi",
    name: "Fiqh (Madzhabi)",
    nameArabic: "الفقه المذهبي",
    category: "fiqhi",
    fakultas: ["syariah", "dirasat", "dirasat-banin", "ushuluddin"],
    jurusan: ["dirasat_syariah", "dirasat_ushuluddin"],
    tingkat: ["1", "2", "3", "4", "5", "pasca"],
    description: "Fiqh berdasarkan satu madzhab (Syafi'i/Hanafi/Maliki/Hanbali) — thaharah, shalat, zakat, puasa, haji, muamalat. Fondasi hukum ibadah dan muamalah Masisir.",
    descriptionArabic: "الفقه على مذهب من المذاهب الأربعة",
    kitabUtama: [
      { nama: "Al-Yaqut An-Nafis / Fathul Qarib", arabic: "الياقوت النفيس / فتح القريب", penulis: "Syafi'i: Ibnu Hajar Al-Haitsami / Ibnu Qasim Al-Ghazi" },
      { nama: "Nurul Idhah",                       arabic: "نور الإيضاح",                 penulis: "Hanafi: Asy-Shurunbulali" },
      { nama: "Mukhtashar Al-Khalil",              arabic: "مختصر خليل",                  penulis: "Maliki: Khalil ibn Ishaq" },
      { nama: "Akhshar Al-Mukhtasharat",           arabic: "أخصر المختصرات",              penulis: "Hanbali: Ibnu Balban" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill matan fiqh madzhab, navigasi kitab yang di-upload", why: "Upload matan kitab madzhab yang dipelajari — NotebookLM bisa drill dan menjawab pertanyaan spesifik berdasarkan teks." },
      { tool: "claude",     rank: 2, strength: "Penjelasan furu' fiqh, dalil, dan pendapat dalam madzhab", why: "Claude bagus untuk menjelaskan detail masalah fiqh dengan dalilnya dan variasi pendapat dalam satu madzhab." },
    ],
    tutorial: {
      overview: "Fiqh madzhabi adalah pondasi — pelajari madzhab yang sesuai dengan kurikulummu.",
      steps: [
        { title: "Kenali madzhab yang dipelajari",    body: "Di Al-Azhar, Fakultas Syariah biasanya pelajari fiqh Syafi'i dan Hanafi. Pastikan kamu tahu madzhab mana yang jadi fokus per matakuliah." },
        { title: "Upload matan kitab ke NotebookLM",  body: "Upload PDF kitab fiqh madzhab (Fathul Qarib, dll) ke NotebookLM untuk drill berbasis teks asli — hindari halusinasi." },
        { title: "Pahami struktur bab fiqh",          body: "Fiqh terstruktur: thaharah → shalat → zakat → puasa → haji → muamalat → munakahat → jinayat. Pelajari per bab, jangan loncat-loncat." },
        { title: "Tanya dalil setiap masalah",        body: "Saat belajar furu' fiqh, selalu tanya: 'Dalil apa yang dipakai madzhab ini?' Ini penting untuk ujian dan pemahaman mendalam." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Kitab Fiqh & Sistematika Bab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Beri aku peta besar fiqh madzhab ini supaya tiap bab yang kupelajari punya tempat:
1. Sistematika bab fiqh: 'ibadat → mu'amalat → munakahat → jinayat dan qadha', dengan sub-bab utama masing-masing.
2. Jenjang kitab madzhab ini: matan, syarah, hasyiyah — sebut contohnya hanya kalau kamu yakin.
3. Istilah tarjih dalam madzhab ini (mis. الْأَظْهَر، الْأَصَحّ، الْمَذْهَب، الْمُعْتَمَد untuk Syafi'iyah) dan artinya.
4. Tandai bab yang biasanya dipelajari di tingkat awal.

Format: outline bercabang, bukan paragraf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Mas'alah Fiqh secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Jelaskan mas'alah [SEBUTKAN MAS'ALAH, mis. mengusap khuff, wasiat lebih dari sepertiga] sampai aku bisa menjawab soal ujiannya:
1. Ta'rif lughatan dan ishthilahan (teks Arab berharakat + arti).
2. Hukumnya dalam madzhab ini beserta dalil dan wajh istidlal-nya.
3. Syarat, rukun, dan pembatalnya bila ada.
4. Khilaf di dalam madzhab (antar qaul atau wajh) dan mana yang mu'tamad.
5. Satu kasus penerapan singkat untuk mengujiku — jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Istilah & Kategori Hukum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan istilah hukum yang terus muncul di kitab fiqh:
1. الْأَحْكَامُ التَّكْلِيفِيَّة (wajib, mandub, mubah, makruh, haram) dan الْأَحْكَامُ الْوَضْعِيَّة (sabab, syarth, mani', shihhah, buthlan).
2. Pasangan yang sering tertukar: fardh 'ain vs kifayah, rukun vs syarat, batil vs fasid, 'azimah vs rukhshah.
3. Untuk tiap istilah: arti singkat dan satu contoh dari bab ibadah.
4. Tutup dengan 5 pernyataan benar/salah untuk mengujiku.

Format: tabel (istilah | arti | contoh).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Pendapat di Dalam Madzhab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Kertas ujian sering meminta ذِكْرُ الْخِلَافِ دَاخِلَ الْمَذْهَبِ. Untuk mas'alah [SEBUTKAN MAS'ALAH], jelaskan:
1. Pendapat-pendapat di dalam madzhab ini dan istilahnya (qaul qadim/jadid, wajh, riwayat).
2. Siapa yang memegang tiap pendapat, hanya kalau kamu yakin penisbatannya.
3. Dalil atau ta'lil tiap pendapat.
4. Pendapat yang mu'tamad dan istilah tarjih yang dipakai kitab untuk menandainya.

Format: tabel (pendapat | pemilik | dalil/ta'lil | status), lalu satu paragraf kesimpulan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Syarat & Rukun dengan Mnemonic",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Bantu aku menghafal [SEBUTKAN YANG DIHAFAL, mis. rukun shalat, syarat wajib zakat]:
1. Daftar lengkap menurut madzhab ini, berharakat + arti, dengan urutan yang benar bila urutan penting.
2. Tandai butir yang diperselisihkan dengan madzhab lain.
3. Jembatan keledai berbahasa Indonesia untuk seluruh daftar.
4. Tes: sebut nomor acak, aku sebutkan butirnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Ringkas Hukum per Bab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Buatkan tabel hafalan untuk bab [SEBUTKAN BAB, mis. nawaqidh al-wudhu', al-wadi'ah]:
1. Kolom: kasus | hukum | syarat/qayd | dalil atau ta'lil singkat.
2. Istilah Arab berharakat, isi tiap sel ringkas.
3. Tandai ⚠️ kasus yang sering tertukar hukumnya.
4. Setelah tabel, 5 soal ضَعْ عَلَامَةَ (✓) أَوْ (✗) dari isi tabel.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Bab Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. thaharah, shalat, zakat]. Buatkan jadwal muraja'ah:
1. Kelompokkan bab yang saling berkaitan.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif lughatan wa ishthilahan, hukum + dalil, dan satu kasus.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Kasus Fiqh (Bayyin Al-Hukm)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Latih aku dengan soal tipe بَيِّنِ الْحُكْمَ فِيمَا يَأْتِي مَعَ التَّوْجِيهِ untuk bab [SEBUTKAN BAB]:
1. Tulis 8 kasus pendek, sebagian kasus kontemporer (mis. operasi medis, transaksi digital).
2. JANGAN beri jawaban. Aku tulis hukumnya beserta taujih (dalil atau ta'lil).
3. Setelah aku jawab: nilai per kasus (hukum benar? taujih tepat?), tulis jawaban yang benar menurut madzhab ini, dan sebut bila ada khilaf di dalam madzhab.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Dirasah Nashshiyyah (Qala Al-Mushannif)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Kertas Fiqh Azhar hampir selalu memuat soal قَالَ الْمُصَنِّفُ: "..." lalu meminta syarah nash dan istinbath hukumnya. Dari potongan kitab muqarrar-ku di bawah:
1. Buat 4–5 soal seperti di kertas ujian: اِشْرَحِ النَّصَّ شَرْحًا وَافِيًا، اِسْتَخْرِجِ الْأَحْكَامَ، اُذْكُرِ الْخِلَافَ دَاخِلَ الْمَذْهَبِ، مَا مَعْنَى قَوْلِهِ...، مَا الْحُكْمُ لَوْ... (satu kasus turunan).
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Setelah aku jawab: nilai per soal, lengkapi syarah yang kurang, dan tunjukkan redaksi yang lebih tepat.

Nash dari kitab:
[TEMPEL NASH KITAB]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Jawabanku dengan 'Ibarah Kitab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Aku menulis jawaban untuk soal tentang [SEBUTKAN MAS'ALAH]. Periksa seperti mushahhih:
1. Apakah hukumnya tepat menurut madzhab ini, dan apakah dalil atau ta'lil-nya disebut.
2. Istilah dan redaksi baku kitab fiqh yang seharusnya kupakai.
3. Poin yang hilang dan yang keliru.
4. Beri nilai dari 10 dan tulis ulang jawabanku dalam versi yang layak nilai penuh.

Jawabanku:
[TEMPEL JAWABAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Fiqh (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]), persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Fiqh untuk bab [SEBUTKAN BAB, mis. "semester ini" atau thaharah sampai zakat]:
1. Tiga atau empat السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Fiqh Azhar: عَرِّفْ ... لُغَةً وَاصْطِلَاحًا، بَيِّنِ الْحُكْمَ مَعَ الِاسْتِدْلَالِ، قَالَ الْمُصَنِّفُ "..." ثُمَّ اشْرَحْ وَاسْتَخْرِجِ الْأَحْكَامَ، ضَعْ عَلَامَةَ (✓) أَوْ (✗)، اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ مَعَ التَّوْجِيهِ، آرَاءُ الْفُقَهَاءِ مَعَ الرَّأْيِ الرَّاجِحِ.
3. Untuk soal قال المصنف, tulis potongan nash hanya kalau kamu yakin redaksinya; kalau tidak, buat soal tipe lain.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]), persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Fiqh untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, hukum dan dalilnya, syarat atau rukun, atau satu kasus.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif, bayyin al-hukm, dirasah nashshiyyah, benar/salah, pilihan) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Ta'rif, syarat, dan rukun yang wajib hafal persis.
3. Cara menulis jawaban fiqh yang dapat nilai penuh: hukum → dalil → wajh istidlal → khilaf bila diminta.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per mas'alah: hukum → dalil → ta'lil → catatan khilaf, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi Fiqh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatannya menurut madzhab ini: mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan dalil atau ta'lil yang benar.
3. Ajukan 3 kasus untuk menguji pemahamanku — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Telusuri Dalil & Wajh Istidlal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Untuk hukum [SEBUTKAN HUKUM, mis. batalnya wudhu karena menyentuh lawan jenis]:
1. Dalil utama madzhab ini dan وَجْهُ الِاسْتِدْلَال-nya.
2. Dalil yang tampak bertentangan dan cara madzhab ini menjawabnya (jam', takhshish, naskh, atau tarjih).
3. Kaidah ushul yang bekerja di balik istidlal itu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Fiqh Kontemporer & Takhrij Kasus Baru",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Kertas ujian mulai memuat kasus modern (mis. pasien yang saluran kencingnya dipindah lewat operasi). Untuk kasus [SEBUTKAN KASUS]:
1. Bab fiqh klasik tempat kasus ini bisa ditakhrij.
2. Mas'alah klasik yang paling mirip dan hukumnya dalam madzhab ini.
3. Titik persamaan dan perbedaannya, serta apakah qiyas-nya kuat.
4. Kesimpulan sebagai latihan akademik, dengan catatan bahwa fatwa tetap ditanyakan ke lembaga fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Lintas Madzhab (Pengantar Muqaran)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk mas'alah [SEBUTKAN MAS'ALAH], bandingkan madzhab empat:
1. Tahrir mahall an-niza': apa yang disepakati dan di mana titik khilafnya.
2. Pendapat tiap madzhab beserta dalil utamanya.
3. Sebab khilaf (perbedaan memahami nash, perbedaan kaidah, dll).

Format: tabel (madzhab | hukum | dalil utama), lalu sebab khilaf dalam 2–3 poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    }
  },

  {
    id: "fiqh-muqaran",
    name: "Fiqh Muqaran",
    nameArabic: "الفقه المقارن",
    category: "fiqhi",
    fakultas: ["syariah", "dirasat"],
    jurusan: ["dirasat_syariah"],
    tingkat: ["1", "3", "4", "5", "pasca"],
    description: "Perbandingan fiqh antar 4 madzhab — dalil, wajh istidlal, tarjih ulama. Ilmu inti di Fakultas Syariah. Cocok juga dipadukan dengan fitur Muqaranah di Talqeeh.",
    descriptionArabic: "مقارنة الفقه بين المذاهب",
    kitabUtama: [
      { nama: "Bidayatul Mujtahid",            arabic: "بداية المجتهد",              penulis: "Ibnu Rusyd Al-Hafid" },
      { nama: "Al-Fiqh Al-Islami wa Adillatuh", arabic: "الفقه الإسلامي وأدلته",    penulis: "Wahbah Az-Zuhaili" },
      { nama: "Al-Mughni",                     arabic: "المغني",                    penulis: "Ibnu Qudamah Al-Maqdisi" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Komparasi madzhab, analisis dalil, identifikasi sebab khilaf", why: "Fiqh Muqaran butuh AI yang bisa menyintesis pendapat 4 madzhab sekaligus beserta dalilnya. Claude kuat dalam analisis multi-perspektif." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi pendapat dan referensi kitab madzhab",              why: "Perplexity membantu verifikasi apakah pendapat yang disebut akurat dengan referensi ke kitab madzhab yang dapat diakses." },
    ],
    tutorial: {
      overview: "Fiqh Muqaran butuh pemahaman fiqh madzhabi dulu — ini level lanjut setelah dasar madzhab.",
      steps: [
        { title: "Rumuskan masalah dengan jelas",      body: "Tentukan masalah yang diperbandingkan dengan spesifik (mis. 'Hukum isbal sarung dalam shalat' bukan 'Pakaian dalam Islam')." },
        { title: "Kumpulkan pendapat 4 madzhab",       body: "Untuk tiap madzhab: apa pendapatnya, dalil apa yang digunakan, cara istidlal bagaimana. Claude bisa bantu ini, tapi verifikasi ke Bidayatul Mujtahid atau kitab muqaranah." },
        { title: "Identifikasi sebab khilaf",          body: "Kebanyakan khilaf bersumber dari: perbedaan riwayat hadits, perbedaan pemahaman lafal, atau perbedaan kaidah ushul. Identifikasi akar perbedaan." },
        { title: "Manfaatkan fitur Muqaranah Talqeeh",  body: "Untuk menyusun muqaranah terstruktur, gunakan fitur Muqaranah di Talqeeh. AI membantu draft, kamu verify dan lengkapi." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Pahami Metode Fiqh Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan fiqh muqaran dan cara kerjanya:
1. Ta'rif fiqh muqaran dan bedanya dengan fiqh madzhabi.
2. Langkah muqaranah yang dituntut kertas ujian: تَحْرِيرُ مَحَلِّ النِّزَاعِ → الْأَقْوَال → الْأَدِلَّة وَوَجْهُ الدَّلَالَة → سَبَبُ الْخِلَاف → الْمُنَاقَشَة → الرَّاجِح وَسَبَبُ التَّرْجِيح.
3. Adab muqaranah: jujur memaparkan pendapat lawan dan tanpa tatabbu' ar-rukhash.
4. Karakter kitab rujukan seperti Bidayatul Mujtahid dan Al-Mughni, kalau kamu yakin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Muqaranah Satu Mas'alah (Demonstrasi Lengkap)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Lakukan muqaranah lengkap untuk mas'alah [SEBUTKAN MAS'ALAH, mis. kadar mengusap kepala dalam wudhu, diyat al-janin], dengan urutan jawaban ujian:
1. Tahrir mahall an-niza': apa yang disepakati dan di mana khilafnya.
2. Jumlah pendapat dan pemiliknya — kertas ujian sering menguji jumlahnya (mis. "tiga pendapat").
3. Satu atau dua dalil tiap pendapat dengan wajh ad-dalalah.
4. Sebab khilaf.
5. Munaqasyah singkat dan pendapat rajih beserta sebab tarjih, dengan adab terhadap madzhab lain.

Format: judul untuk tiap langkah; tabel ringkas di akhir (pendapat | pemilik | dalil).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Sebab Ikhtilaf Fuqaha",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan أَسْبَابُ اخْتِلَافِ الْفُقَهَاء:
1. Sebab terkait dalil: sampai atau tidaknya hadits, penilaian keshahihannya, perbedaan qira'at atau riwayat.
2. Sebab terkait lafazh: musytarak (mis. qur'), haqiqah dan majaz, huruf ma'ani (mis. ba' dalam وَامْسَحُوا بِرُءُوسِكُمْ).
3. Sebab terkait kaidah ushul: mafhum mukhalafah, 'am-khash, qiyas, qaul shahabi.
4. Untuk tiap sebab, satu mas'alah contoh yang biasa muncul di kertas ujian.

Format: tabel (sebab | penjelasan | mas'alah contoh).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Adab Ikhtilaf & Sikap Bermadzhab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan adab menyikapi perbedaan madzhab:
1. Khilaf yang mu'tabar dan yang tidak.
2. Ikhtilaf tanawwu' dan ikhtilaf tadhadd.
3. Talfiq dan tatabbu' ar-rukhash: pengertian dan sikap ulama.
4. Sikap pertengahan: menghormati madzhab tanpa ta'ashshub.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Muqaranah per Mas'alah untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bab [SEBUTKAN BAB, mis. nawaqidh al-wudhu', ad-diyat], buatkan tabel hafalan per mas'alah:
1. Kolom: mas'alah | disepakati atau diperselisihkan | jumlah pendapat | pemilik tiap pendapat | pendapat rajih.
2. Tandai ⚠️ mas'alah yang sering dijadikan jebakan "بِالِاتِّفَاقِ" padahal ada khilaf, atau sebaliknya.
3. Setelah tabel: 5 soal اِخْتَرْ dengan pilihan (بالاتفاق – على قولين – على ثلاثة أقوال). Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Sebab-Sebab Ikhtilaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal sebab-sebab ikhtilaf:
1. Daftar sebab dikelompokkan, dengan istilah Arab berharakat + arti.
2. Satu mas'alah contoh untuk tiap sebab dari bab yang kupelajari: [SEBUTKAN BAB].
3. Jembatan keledai untuk kelompoknya.
4. Tes: sebut mas'alah, aku sebutkan sebab khilafnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Fiqh Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Mas'alah yang sudah kupelajari: [SEBUTKAN MAS'ALAH]. Buatkan jadwal muraja'ah:
1. Kelompokkan per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: jumlah dan pemilik pendapat, satu dalil tiap pendapat, sebab khilaf, dan rajih.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | mas'alah | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Muqaranah Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis muqaranah untuk mas'alah [SEBUTKAN MAS'ALAH] (di bawah). Periksa seperti mushahhih:
1. Apakah tahrir mahall an-niza', jumlah pendapat, dan penisbatannya tepat.
2. Apakah dalil tiap pendapat benar dan wajh ad-dalalah-nya disebut.
3. Apakah sebab khilaf dan tarjih beralasan.
4. Beri nilai dari 10 dan tunjukkan langkah yang terlewat.

Muqaranah-ku:
[TEMPEL MUQARANAH]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Akmil & Benar-Salah Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan dua bagian seperti kertas Fiqh Muqaran, untuk bab [SEBUTKAN BAB]:
1. أَكْمِلِ الْعِبَارَاتِ — 5 kalimat rumpang (mis. "اِخْتَلَفَ الْفُقَهَاءُ فِي ... عَلَى ثَلَاثَةِ أَقْوَالٍ: الْأَوَّلُ ......").
2. ضَعْ عَلَامَةَ (✓) أَوْ (✗) — 5 pernyataan, sebagian keliru pada klaim "اِتَّفَقَ الْفُقَهَاءُ" atau pada penisbatan pendapat.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Munaqasyah Dalil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering meminta مُنَاقَشَةُ اسْتِدْلَالِ ... بِقَوْلِهِ تَعَالَى.... Latih aku untuk bab [SEBUTKAN BAB]:
1. Sajikan 4 istidlal dari satu madzhab dengan dalil yang kamu yakini.
2. JANGAN beri jawaban. Aku tulis munaqasyah-nya: sisi lemah wajh ad-dalalah, jawaban pihak lain, dan tanggapan balik.
3. Koreksi penalaran munaqasyah-ku dan tunjukkan jawaban yang dipakai ulama.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Fiqh Muqaran (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Fiqh Muqaran untuk bab [SEBUTKAN BAB, mis. "semester ini" atau thaharah, al-jinayat]:
1. Tiga atau empat السؤال.
2. Minimal satu soal berpola: دَرَسْتَ أَنَّ لِلْفُقَهَاءِ فِي ... أَقْوَالًا ثَلَاثَةً — ١- اُذْكُرِ الْأَقْوَالَ ٢- دَلِيلٌ وَاحِدٌ لِكُلِّ قَوْلٍ مَعَ وَجْهِ الدَّلَالَةِ ٣- سَبَبُ الْخِلَافِ ٤- الْقَوْلُ الرَّاجِحُ وَسَبَبُ التَّرْجِيحِ, dengan bobot per butir.
3. Soal lain dari pola yang keluar di kertas asli: أَكْمِلِ الْعِبَارَاتِ، ضَعْ عَلَامَةَ (✓) أَوْ (✗)، اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ (بالاتفاق – على قولين – على ثلاثة أقوال)، مُنَاقَشَةُ الِاسْتِدْلَالِ.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Fiqh Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Fiqh Muqaran untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: jumlah dan pemilik pendapat, dalil satu pendapat, sebab khilaf, atau rajih.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), mas'alah yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Fiqh Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Mas'alah semester ini: [SEBUTKAN MAS'ALAH]. Bantu aku menyusun strategi ujian:
1. Untuk tiap mas'alah: jumlah pendapat, pemiliknya, dan satu dalil kunci — dalam bentuk ringkas untuk dihafal.
2. Tipe soal yang cocok per mas'alah (muqaranah lengkap, akmil, benar/salah, pilihan jumlah pendapat) dengan contoh redaksi Arabnya.
3. Cara menulis jawaban muqaranah yang dapat nilai penuh: ikuti persis urutan butir yang diminta soal.
4. Rencana H-7 sampai H-1.

Jangan mengklaim mas'alah tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Fiqh Muqaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per mas'alah: tahrir mahall an-niza' → pendapat dan pemilik → dalil → sebab khilaf → rajih.
2. Lengkapi harakat istilah dan dalil Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi mas'alah [SEBUTKAN MAS'ALAH], aku menjelaskan ulang muqaranah-nya (di bawah). Tolong:
1. Periksa penisbatan pendapat, dalil, dan tarjih: mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru.
3. Ajukan 3 pertanyaan penguji — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Fiqh Muqaran untuk Masalah Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk masalah [SEBUTKAN MASALAH, mis. transaksi digital, transplantasi organ]:
1. Mas'alah klasik yang menjadi dasar takhrij-nya dan pendapat madzhab empat di sana.
2. Pendapat ulama kontemporer dan dalil atau qiyas masing-masing.
3. Keputusan lembaga fatwa atau majma' fiqh, hanya bila kamu yakin isinya dan tahunnya.

Ini latihan akademik; fatwa untuk diamalkan tetap ditanyakan ke lembaga fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Manhaj Tarjih Ulama",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan cara ulama melakukan tarjih, karena tiap soal muqaranah meminta الرَّاجِحُ وَسَبَبُ التَّرْجِيحِ:
1. Murajjihat dari sisi sanad, matan, dilalah, dan hal luar (mis. 'amal ahl al-Madinah, qiyas yang mendukung).
2. Kapan jam' didahulukan atas tarjih.
3. Contoh penerapan pada satu mas'alah dari bab [SEBUTKAN BAB].
4. Kalimat baku untuk menulis sebab tarjih di lembar jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Fiqh Muqaran dengan Ushul & Maqashid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk mas'alah [SEBUTKAN MAS'ALAH]:
1. Kaidah ushul tiap madzhab yang melahirkan hukum yang berbeda.
2. Peran pertimbangan maqashid dalam tarjih, dan batas-batasnya.
3. Kenapa penguasaan ushul menjadi syarat muqaranah yang benar.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "qawaid-fiqhiyyah",
    name: "Qawa'id Fiqhiyyah",
    nameArabic: "القواعد الفقهية",
    category: "fiqhi",
    fakultas: ["syariah", "dirasat"],
    jurusan: ["dirasat_syariah"],
    tingkat: ["3", "4", "5", "pasca"],
    description: "Kaidah-kaidah umum fiqh yang menghimpun furu' — al-umuru bi maqashidiha, al-yaqinu la yazulu bisy syakk, al-masyaqqatu tajlibut taysir, dan lainnya.",
    descriptionArabic: "القواعد العامة التي تجمع فروع الفقه",
    kitabUtama: [
      { nama: "Al-Asybah wan Nazha'ir",       arabic: "الأشباه والنظائر",           penulis: "As-Suyuthi" },
      { nama: "Al-Wajiz fi Idhah Qawa'idil Fiqh", arabic: "الوجيز في إيضاح قواعد الفقه", penulis: "Muhammad Shidqi Al-Burnu" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill hafal kaidah dan turunannya",             why: "Upload Al-Asybah atau kitab manzhumah kaidah untuk drill hafalan dan aplikasi kaidah dengan source yang akurat." },
      { tool: "claude",     rank: 2, strength: "Aplikasi kaidah ke furu' fiqh dan kasus baru",  why: "Claude bagus untuk membantu mengaplikasikan kaidah ke kasus-kasus fiqh konkret dan menjelaskan hubungan kaidah induk dengan turunannya." },
    ],
    tutorial: {
      overview: "Qawa'id Fiqhiyyah adalah abstraksi dari furu' — hafal kaidah, lalu latih aplikasinya.",
      steps: [
        { title: "Hafal 5 kaidah asasiyah dulu", body: "5 kaidah utama: al-umuru bi maqashidiha, al-yaqin la yazulu bisy syakk, al-masyaqqatu tajlibut taysir, ad-dhararu yuzal, al-'adatu muhakkamah. Ini fondasi." },
        { title: "Pahami kaidah turunan",        body: "Dari setiap kaidah asasiyyah lahir banyak kaidah turunan (furu'). Pelajari perlahan — jangan coba hafal semua sekaligus." },
        { title: "Latihan aplikasi ke furu'",    body: "Kaidah baru 'hidup' saat diaplikasikan ke kasus fiqh. Selalu latih: 'Kaidah mana yang berlaku di kasus X?'" },
        { title: "Perhatikan pengecualian",      body: "Setiap kaidah ada pengecualian (mustatsna). Hafal pengecualian yang paling penting — ini yang sering muncul di ujian." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Qawa'id Fiqhiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْقَاعِدَةُ الْفِقْهِيَّةُ secara bahasa dan istilah, lalu bedanya dengan الضَّابِطُ الْفِقْهِيُّ، الْقَاعِدَةُ الْأُصُولِيَّةُ، dan النَّظَرِيَّةُ الْفِقْهِيَّةُ.
2. Faedah mempelajarinya, dan hukum berhujjah dengan qawa'id fiqhiyyah.
3. Lima kaidah besar (الْقَوَاعِدُ الْكُلِّيَّةُ الْكُبْرَى) dan kaidah-kaidah cabang yang biasa masuk di bawah masing-masing.
4. Kitab-kitab penting per madzhab — hanya yang kamu yakini penulisnya.

Format: bagan, lalu tabel perbandingan qaidah | dhabith | qaidah ushuliyyah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syarah Satu Kaidah Besar secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Syarah kaidah [SEBUTKAN KAIDAH, mis. الْأُمُورُ بِمَقَاصِدِهَا] dengan urutan yang biasa diuji:
1. Lafazh kaidah dengan harakat, dan lafazh-lafazh lain yang semakna (bila ada).
2. Makna mufradat dan makna ijmali.
3. Dalil dari Al-Qur'an, sunnah, dan ijma' — hanya yang kamu yakini redaksinya.
4. Kaidah-kaidah cabangnya, contoh furu' dari beberapa bab fiqh, dan pengecualian (الْمُسْتَثْنَيَاتُ).

Rujuk Al-Asybah wan Nazha'ir (As-Suyuthi) atau Al-Wajiz (Al-Burnu) hanya kalau kamu yakin isinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Kaidah Cabang & Pengecualiannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk kaidah besar [SEBUTKAN KAIDAH], jelaskan kaidah-kaidah cabangnya:
1. Lafazh tiap kaidah cabang dengan harakat dan maknanya.
2. Hubungannya dengan kaidah induk: penjelas, pengkhusus, atau pembatas.
3. Satu contoh furu' dan satu pengecualian untuk tiap kaidah cabang.
4. Kenapa kaidah fiqhiyyah disebut "أَغْلَبِيَّةٌ" dan bukan "كُلِّيَّةٌ" mutlak.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Mengembalikan Furu' ke Kaidahnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ajari aku keterampilan inti maddah ini: melihat satu masalah fiqh lalu menentukan kaidah yang menaunginya.
1. Langkah berpikir: kenali 'illah atau alasan hukumnya, lalu cocokkan dengan kaidah.
2. Lima contoh furu' dari bab yang berbeda, dengan kaidahnya dan alasan pemilihannya.
3. Contoh masalah yang bisa masuk ke dua kaidah sekaligus, dan cara menjelaskannya di lembar jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Lafazh Kaidah Besar & Dalilnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan lima kaidah besar:
1. Satu kartu per kaidah: lafazh berharakat | makna singkat | satu dalil kunci | dua furu' | satu pengecualian.
2. Dalil hanya yang kamu yakini redaksinya.
3. Lalu uji aku: kamu sebut awal kaidah, aku lengkapi lafazhnya dan dalilnya. Satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Kaidah Cabang + Furu' untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaidah-kaidah di muqarrar-ku: [SEBUTKAN KAIDAH-KAIDAH]. Buatkan tabel hafalan:
1. Kolom: kaidah (Arab berharakat) | kaidah induknya | makna | 2 furu' | pengecualian.
2. Tandai kaidah yang lafazhnya mirip dan mudah tertukar.
3. Setelah tabel: kuis 8 soal "أَكْمِلِ الْقَاعِدَةَ" dan "اُذْكُرِ الْقَاعِدَةَ الَّتِي تَنْدَرِجُ تَحْتَهَا الْمَسْأَلَةُ". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Qawa'id",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN KAIDAH-KAIDAH]. Buatkan jadwal muraja'ah:
1. Bagi per kaidah induk beserta cabangnya.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: tulis lafazh dan dalil, lalu kembalikan lima furu' acak ke kaidahnya.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | kaidah | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kembalikan Furu' ke Kaidah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari kaidah-kaidah [SEBUTKAN KAIDAH-KAIDAH], buat 8 masalah fiqh singkat dari berbagai bab.
1. Untuk tiap masalah aku harus menyebut: kaidah yang menaunginya dan wajh indiraj-nya (kenapa masuk di bawah kaidah itu).
2. Satu masalah sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan, dan sebut kaidah lain yang juga mungkin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shahih-Khatha', Mitsal & Akmil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari kaidah [SEBUTKAN KAIDAH-KAIDAH], buat drill seperti bagian pendek kertas ujian:
1. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
2. 4 soal "مَثِّلْ لِمَا يَأْتِي" (mis. contoh pengecualian dari sebuah kaidah).
3. 4 soal "أَكْمِلْ" lafazh kaidah.
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Syarah Kaidah Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba mensyarah satu kaidah atau menjawab satu soal (di bawah). Koreksi seperti mushahhih:
1. Unsur syarah yang sudah ada dan yang terlewat: lafazh, makna, dalil, cabang, furu', dan pengecualian.
2. Ketepatan dalil dan contoh furu'.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Qawa'id (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari kaidah-kaidah [SEBUTKAN KAIDAH-KAIDAH]:
1. Tiga atau empat السؤال dengan bobot درجة, redaksi Arab seperti kertas Azhar.
2. Campuran: ta'rif dan beda qaidah–dhabith; "اِشْرَحِ الْقَاعِدَةَ ... مُبَيِّنًا مَعْنَاهَا وَدَلِيلَهَا وَمَا يَتَفَرَّعُ عَنْهَا"; "اُذْكُرِ الْقَاعِدَةَ الَّتِي تَنْدَرِجُ تَحْتَهَا الْمَسَائِلُ الْآتِيَةُ"; "مَثِّلْ"; ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Qawa'id",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk kaidah [SEBUTKAN KAIDAH-KAIDAH]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: sebutkan lafazh kaidah, dalilnya, contoh furu', atau kembalikan satu masalah ke kaidahnya.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), kaidah yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Qawa'id",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN KAIDAH-KAIDAH]. Bantu aku menyusun strategi ujian:
1. Untuk tiap kaidah: jenis soal yang cocok (syarah lengkap, furu', pengecualian, أَكْمِلْ, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Lafazh dan dalil yang wajib hafal persis.
3. Kerangka syarah kaidah yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Qawa'id",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per kaidah: lafazh → makna → dalil → cabang → furu' → pengecualian, mengikuti urutan syaikh.
2. Lengkapi harakat lafazh kaidah dan istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu kaidah dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk contoh furu' yang kupakai.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Sejarah & Perkembangan Qawa'id Fiqhiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Telusuri sejarah ilmu qawa'id fiqhiyyah:
1. Akar kaidah dalam nash dan ucapan para imam, lalu masa pembukuan.
2. Kitab-kitab penting per madzhab dan ciri penyusunannya — hanya yang kamu yakini penulis dan isinya.
3. Kodifikasi modern, misalnya kaidah-kaidah di awal Majallat Al-Ahkam Al-'Adliyyah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Qawa'id untuk Masalah Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Terapkan kaidah-kaidah fiqh pada masalah kontemporer [SEBUTKAN MASALAH, mis. vaksin berbahan najis, transaksi digital]:
1. Kaidah yang relevan dan wajh indiraj-nya.
2. Batas penerapan kaidah: kapan kaidah tidak cukup tanpa dalil khusus.
3. Tegaskan bahwa ini latihan akademik, bukan fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Qawa'id dengan Maqashid Syariah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan hubungan qawa'id fiqhiyyah dengan maqashid syariah:
1. Kaidah-kaidah yang mencerminkan penjagaan lima dharuriyyat, serta kaidah raf'ul haraj.
2. Tabel: kaidah | maqshad yang dijaga | contoh furu'.
3. Kesimpulan tentang bagaimana keduanya membantu mujtahid.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "ahwal-syakhsiyah",
    name: "Ahwal Syakhshiyah",
    nameArabic: "الأحوال الشخصية",
    category: "fiqhi",
    fakultas: ["syariah", "dirasat"],
    jurusan: ["dirasat_syariah"],
    tingkat: ["2", "3", "4", "5", "pasca"],
    description: "Hukum keluarga Islam — nikah, talaq, 'iddah, ruju', nafaqah, hadhanah, dan faraidh (pembagian warisan).",
    descriptionArabic: "أحكام الأسرة والميراث",
    kitabUtama: [
      { nama: "Al-Ahwal Asy-Syakhshiyyah", arabic: "الأحوال الشخصية",     penulis: "Muhammad Abu Zahrah" },
      { nama: "Fiqhus Sunnah",             arabic: "فقه السنة",            penulis: "Sayyid Sabiq (bab munakahat-mawarits)" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis kasus keluarga, hitung faraidh, khilaf munakahat", why: "Ahwal Syakhshiyah punya banyak kasus dengan variabel kompleks. Claude kuat menangani kasus berlapis dan menjelaskan jalur hukumnya." },
      { tool: "notebooklm",  rank: 2, strength: "Drill kaidah mawarits dan tabel ashabah",                  why: "Upload tabel ahli waris dan kaidah faraidh ke NotebookLM untuk drill langkah-langkah hitung warisan secara sistematis." },
    ],
    tutorial: {
      overview: "Ahwal Syakhshiyah mencakup dua besar: munakahat (keluarga) dan mawarits (warisan).",
      steps: [
        { title: "Pahami bab munakahat dulu",        body: "Mulai dari: syarat & rukun nikah → wali → mahar → larangan nikah → hak & kewajiban suami-istri → talaq-fasakh → 'iddah → ruju'." },
        { title: "Mawarits butuh metode tersendiri",  body: "Faraidh/mawarits adalah hitungan — ada langkah: siapa ahli waris, siapa yang dapat, berapa bagian, siapa yang terhijab. Pelajari bertahap." },
        { title: "Latihan hitung warisan berulang",  body: "Satu-satunya cara mahir faraidh adalah latihan kasus berulang. Minta AI beri kasus dari mudah ke kompleks." },
        { title: "Perhatikan perbedaan madzhab",     body: "Masalah nikah dan warisan adalah area dengan banyak khilaf antar madzhab. Pastikan tahu yang berlaku sesuai kurikulummu." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ahwal Syakhshiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Beri aku kerangka utuh Ahwal Syakhshiyah:
1. Bab-bab: khithbah → zawaj (rukun, syarat, mahar, wali, saksi, muharramat) → huquq az-zaujain dan nafaqah → furqah (thalaq, khulu', ila', zhihar, li'an, fasakh) → 'iddah dan raj'ah → hadhanah → wasiat → mawarits.
2. Bab yang biasanya dipelajari di tiap tingkat, kalau kamu yakin.
3. Posisi undang-undang keluarga (mis. di Mesir) dalam kurikulum, seperti wasiat wajibah.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Khithbah dan Akad Nikah Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Jelaskan dengan urutan jawaban ujian (ta'rif → syarh at-ta'rif → hukum dan dalil → khilaf → rajih):
1. Khithbah: ta'rif, hukumnya, syarat perempuan yang boleh dikhithbah, ta'ridh dan tashrih, khithbah atas khithbah orang lain, dan perempuan yang melamar laki-laki.
2. Hukum menikah dalam keadaan normal (hal al-i'tidal): dua pendapat fuqaha dan dalilnya.
3. Rukun dan syarat akad; kedudukan wali dan saksi (syarat shihhah atau in'iqad).
4. Akad yang disertai syarat atau khiyar: sah atau batal.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Furqah: Thalaq, Ila', Zhihar, Li'an, dan 'Iddah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Jelaskan bab [SEBUTKAN BAB, mis. al-ila', al-li'an, thalaq al-ghadhban, ar-raj'ah]:
1. Ta'rif ishthilahi dan syarh at-ta'rif (penjelasan tiap qayd).
2. Rukun dan syarat secara ijmal.
3. Hukum dan dalilnya, serta khilaf fuqaha dengan pendapat yang rajih dan sebab tarjih.
4. آثَار (akibat hukum) bab ini secara rinci dengan dalil — kertas ujian sering memintanya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dasar Ilmu Faraidh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dasar faraidh:
1. Ta'rif faraidh; asbab al-irts yang disepakati dan yang diperselisihkan, dengan dalil; syarat dan mawani'.
2. Ashhab al-furudh: siapa saja dan bagiannya, dengan syarat tiap bagian.
3. 'Ashabah dan jenisnya.
4. Hijab: ta'rif, jenis (hirman dan nuqshan), dan beda antara al-hajb, al-man', dan 'adam al-irts.
5. Wasiat wajibah: pengertian, sebab diwajibkan, dan sandaran fiqhnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ashhab Al-Furudh & Bagiannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal ashhab al-furudh:
1. Tabel: ahli waris | bagian-bagian yang mungkin (1/2, 1/4, 1/8, 2/3, 1/3, 1/6) | syarat tiap bagian | yang menghijabnya.
2. Dalil Al-Qur'an untuk bagian pokok (sebut surat dan nomor ayat yang kamu yakini).
3. Jembatan keledai untuk siapa mendapat 1/2, 1/4, dan seterusnya.
4. Tes: sebut ahli waris dan keadaan, aku sebutkan bagiannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Ta'rif, Rukun, dan Syarat Bab Keluarga",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Bantu aku menghafal bab [SEBUTKAN BAB, mis. al-li'an, al-ila', ar-raj'ah]:
1. Ta'rif ishthilahi dalam redaksi baku, berharakat, dengan qayd yang ditandai.
2. Rukun dan syarat secara ijmal, bernomor.
3. Jembatan keledai.
4. Tes: aku tulis ta'rif-nya dari ingatan, kamu koreksi qayd yang hilang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Ahwal Syakhshiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. khithbah, zawaj, ila', li'an]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai urutan kitab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, hukum dan dalil, satu kasus; untuk faraidh, dua soal hitung.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Hitung Waris (Bayyin Nashib Kull Warits)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe بَيِّنْ نَصِيبَ كُلِّ وَارِثٍ مِمَّا يَأْتِي seperti di kertas ujian:
1. Beri 5 kasus, masing-masing dengan daftar ahli waris dan jumlah tirkah (mis. "زوجة – بنت – جدة، التركة ٣٨٤ دينارًا"); campurkan kasus hijab, 'ashabah, 'aul, dan radd.
2. JANGAN beri jawaban. Aku tulis: bagian tiap ahli waris, ashl al-mas'alah, lalu nilai uangnya.
3. Koreksi langkah demi langkah dan hitung ulang angkanya dengan teliti sebelum menilai.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Kasus Nikah, Thalaq, dan 'Iddah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Latih aku dengan kasus untuk bab [SEBUTKAN BAB]:
1. Tulis 6 kasus pendek (mis. suami bersumpah tidak mendekati istrinya, akad nikah dengan syarat khiyar).
2. JANGAN beri jawaban. Aku tulis hukumnya dengan dalil atau taujih.
3. Koreksi per kasus: hukum menurut madzhab ini, khilaf penting bila ada, dan dalilnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Ikhtar & Ta'rif Faraidh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan seperti bagian pilihan di kertas Ahwal Syakhshiyah:
1. 6 soal اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ dengan empat pilihan (mis. "مَا تَفُوتُ بِهِ أَهْلِيَّةُ الْإِرْثِ مَعَ قِيَامِ سَبَبِهِ: شرط – سبب – مانع – حجب"), termasuk kasus bagian singkat.
2. 3 soal عَرِّفْ (mis. al-faraidh, ashhab al-furudh, al-hajb).
3. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi per nomor.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Ahwal Syakhshiyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]), persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri untuk bab [SEBUTKAN BAB, mis. "semester ini", khithbah sampai li'an, atau faraidh]:
1. Empat السؤال (umumnya ٢٥ درجة masing-masing untuk bab nikah dan furqah).
2. Pakai pola yang benar-benar keluar: عَرِّفْ ... اصْطِلَاحًا مَعَ شَرْحِ التَّعْرِيفِ، اُذْكُرِ الْأَرْكَانَ إِجْمَالًا، اِخْتَلَفَ الْفُقَهَاءُ فِي ... عَلَى قَوْلَيْنِ اُذْكُرْهُمَا مَعَ الِاسْتِدْلَالِ، مَا الرَّأْيُ الرَّاجِحُ بَعْدَ سَرْدِ الْمَذَاهِبِ مُبَيِّنًا سَبَبَ الرُّجْحَانِ، وَضِّحْ آثَارَ ... مَعَ الدَّلِيلِ.
3. Kalau babnya faraidh: tambahkan satu السؤال hitung بَيِّنْ نَصِيبَ كُلِّ وَارِثٍ dengan 3–5 kasus bertirkah, dan pastikan setiap kasus bisa dihitung dengan angka bulat.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Ahwal Syakhshiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]), persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, rukun, hukum dan dalil, satu kasus, atau bagian satu ahli waris.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Ahwal Syakhshiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif dengan syarh, arkan, khilaf dan rajih, atsar, hitung waris) dengan contoh redaksi Arabnya.
2. Ta'rif dan daftar yang wajib hafal persis.
3. Untuk faraidh: urutan kerja hitung yang aman (tentukan yang terhijab → furudh → 'ashabah → ashl al-mas'alah → 'aul/radd → nilai uang).
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per mas'alah: ta'rif → rukun/syarat → hukum dan dalil → khilaf → atsar, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH] (madzhab [SEBUTKAN MADZHAB, mis. Syafi'i]).

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatan hukumnya: mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan dalil.
3. Ajukan 3 pertanyaan, termasuk satu kasus — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Ahwal Syakhshiyah & Undang-undang Keluarga",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk isu [SEBUTKAN ISU, mis. wasiat wajibah, thalaq al-ghadhban, hak hadhanah]:
1. Hukumnya dalam fiqh madzhab empat.
2. Pengaturannya dalam undang-undang keluarga Mesir dan Indonesia (KHI), hanya pasal dan isi yang kamu yakini.
3. Pendapat fiqh yang dipilih undang-undang itu dan alasannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kasus Waris Khusus ('Aul, Radd, 'Umariyyatan, Musytarakah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan kasus waris khusus:
1. 'Aul dan radd: kapan terjadi, cara menyelesaikannya, dan siapa yang tidak mendapat radd.
2. Al-'Umariyyatan (Al-Gharrawain) dan Al-Musytarakah: kasusnya, pendapat sahabat dan fuqaha, dan cara hitungnya.
3. Warisan kakek bersama saudara (al-jadd wal-ikhwah) secara ringkas.

Untuk tiap kasus: satu contoh hitung lengkap dengan angka tirkah, dan periksa ulang angkanya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hikmah Syariah dalam Hukum Keluarga",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk hukum [SEBUTKAN HUKUM, mis. 'iddah, bagian waris laki-laki dan perempuan]:
1. Hikmah dan maqashid yang disebut ulama.
2. Bagaimana hukum ini menjaga maslahat keluarga.
3. Jawaban ilmiah atas syubhat yang sering diajukan, termasuk data kasus waris di mana perempuan mendapat bagian sama atau lebih.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tauhid",
    name: "Tauhid",
    nameArabic: "التوحيد",
    category: "aqdi",
    fakultas: ["ushuluddin", "syariah", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["1", "2", "3", "4", "pasca"],
    description: "Ilmu tentang keesaan Allah — 20 sifat wajib, sifat mustahil dan jaiz bagi Allah, kenabian, dan sam'iyyat. Pendekatan Al-Azhar: Asy'ari-Maturidi.",
    descriptionArabic: "علم التوحيد وأصول الإيمان",
    kitabUtama: [
      { nama: "Jawharatut Tauhid",          arabic: "جوهرة التوحيد",           penulis: "Al-Laqqani" },
      { nama: "Ummul Barahin (Al-Wasithiyyah)", arabic: "أم البراهين",         penulis: "As-Sanusi" },
      { nama: "Kifayatul 'Awam",            arabic: "كفاية العوام",            penulis: "Al-Fudhali" },
      { nama: "Al-'Aqidah Ath-Thahawiyyah", arabic: "العقيدة الطحاوية",       penulis: "Imam Ath-Thahawi" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill matan Jawharatut Tauhid dan Ummul Barahin", why: "Tauhid membutuhkan hafalan matan nazham. NotebookLM dengan upload kitab bisa drill tasmi' dengan akurat tanpa memperoleh definisi sifat yang keliru." },
      { tool: "claude",     rank: 2, strength: "Penjelasan sifat, dalil aqli-naqli, komparasi firaq", why: "Claude bagus menjelaskan argumen logis untuk sifat Allah dan membandingkan pandangan Asy'ariyyah dengan pendekatan lain." },
    ],
    tutorial: {
      overview: "Tauhid di Al-Azhar menggunakan pendekatan Asy'ari-Maturidi — hafal matan, pahami dalil, aplikasikan.",
      steps: [
        { title: "Hafal 20 sifat wajib dulu",          body: "20 sifat wajib bagi Allah adalah pondasi. Hafal nama Arab + makna setiap sifat + lawannya (sifat mustahil). Mulai dengan Ummul Barahin." },
        { title: "Pahami dalil aqli untuk setiap sifat", body: "Setiap sifat wajib bisa dibuktikan secara akal ('aqlan) dan syariat (naqlan). Minta AI jelaskan dalil aqli — ini yang sering diuji." },
        { title: "Belajar sifat rasul secara bersamaan", body: "Sifat wajib/mustahil/jaiz bagi Rasul punya pola sama. Pelajari bersamaan dengan sifat Allah." },
        { title: "Sam'iyyat: berdasar Nash",             body: "Sam'iyyat (alam kubur, hari kiamat, surga-neraka) tidak bisa dibuktikan dengan akal — hanya dengan nash. Fokus pada dalil Al-Qur'an dan hadits shahih." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Tauhid / Aqidah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh ilmu Tauhid menurut manhaj Asy'ari-Maturidi yang dipakai Azhar:
1. Ta'rif ilmu tauhid, مَوْضُوعُهُ، وَثَمَرَتُهُ — tiga hal yang sering diminta di kertas ujian.
2. Tiga bagian besar: الْإِلٰهِيَّات، النُّبُوَّات، السَّمْعِيَّات, dengan isi utama masing-masing.
3. Hukum akal: وَاجِب، مُسْتَحِيل، جَائِز — arti dan satu contoh.
4. Firqah yang biasa dibahas dalam bab-bab itu (mis. Mu'tazilah, Musyabbihah, falasifah) dan di bab mana mereka muncul.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Sifat-sifat Allah beserta Ta'alluq-nya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan sifat [SEBUTKAN SIFAT, mis. al-qudrah, al-iradah, al-'ilm] seperti yang dituntut kertas ujian:
1. Ta'rif sifat ini menurut jumhur mutakallimin (teks Arab berharakat + arti).
2. Dalil 'aqli dan dalil naqli-nya.
3. Ta'alluq-nya: dengan apa sifat ini berta'alluq dan kenapa tidak dengan yang lain (mis. kenapa iradah hanya berta'alluq dengan mumkin).
4. Pendapat firqah yang menyelisihi dan jawaban Ahlussunnah.
5. Satu soal ميِّز الصواب من الخطأ untuk mengujiku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dalil Wujud Allah (Huduts & Imkan)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan jalan pembuktian wujud Ash-Shani':
1. دَلِيلُ الْحُدُوثِ: susun premis kecil, premis besar, dan kesimpulannya; jelaskan makna الْعَالَم dan الْحَادِث; apakah premis besarnya butuh dalil.
2. دَلِيلُ الْإِمْكَانِ: susunannya dan bedanya dengan dalil huduts.
3. Dua jalan istidlal (dari diri manusia dan dari alam) dengan dua contoh dalil tiap jalan.
4. Jawaban atas orang yang menolak wujud Allah karena tidak terindra.

Format: tiap dalil ditulis sebagai premis bernomor, lalu penjelasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Nubuwwat & Sam'iyyat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua bab ini sesuai yang dituntut kertas ujian:
1. Nubuwwat: makna nubuwwah dan risalah menurut Ahlussunnah dibanding falasifah; sifat wajib, mustahil, dan jaiz bagi rasul; 'ishmah (sebelum dan sesudah bi'tsah).
2. Mu'jizat: ta'rif, syarat-syaratnya, dan bedanya dengan karamah dan sihir.
3. Sam'iyyat: istilah yang sering diminta ta'rif-nya (الْإِسْلَام، الْإِيمَان، السَّاعَة، الْبَعْث، الصِّرَاط) dan kenapa ditetapkan dengan dalil naqli.
4. Satu syubhat tentang kenabian (mis. klaim bahwa Nabi ﷺ hanya diutus untuk bangsa Arab) dan jawabannya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Sifat Wajib, Mustahil, dan Jaiz",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal sifat-sifat Allah:
1. Susun per kelompok: نَفْسِيَّة، سَلْبِيَّة، مَعَانٍ، مَعْنَوِيَّة — berharakat + arti.
2. Pasangkan tiap sifat wajib dengan lawannya (mustahil), lalu sifat jaiz.
3. Tandai sifat yang punya ta'alluq dan yang tidak.
4. Jembatan keledai berbahasa Indonesia per kelompok.
5. Tes: sebut sifat acak, aku sebutkan kelompok dan lawannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Sifat, Ta'rif, Dalil, dan Ta'alluq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan sifat-sifat Allah:
1. Kolom: sifat (Arab berharakat) | ta'rif singkat | dalil 'aqli ringkas | ta'alluq (atau "tidak berta'alluq").
2. Tandai ⚠️ poin yang sering keliru, mis. qudrah hanya berta'alluq dengan mumkin, dan baqa' berarti tidak ada akhir.
3. Setelah tabel: 5 soal ميِّز الصواب من الخطأ مع تصويب الخطأ dari isi tabel. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Aqidah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. mabadi' ilmu tauhid, dalil wujud, sifat ma'ani]. Buatkan jadwal muraja'ah:
1. Urutkan dari mabadi' dan dalil wujud ke sifat, lalu nubuwwat dan sam'iyyat.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, susun dalil 'aqli tanpa melihat, jawab satu syubhat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Menyusun Dalil 'Aqli",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menyusun dalil 'aqli seperti yang diminta kertas ujian (اُذْكُرِ الدَّلِيلَ الْعَقْلِيَّ عَلَى...):
1. Sebut 6 sifat atau perkara (mis. wujud, qidam, wahdaniyyah, 'ilm), satu per satu.
2. Untuk tiap nomor, aku susun dalilnya dalam bentuk premis dan kesimpulan.
3. Tunggu jawabanku sebelum lanjut ke nomor berikutnya.
4. Koreksi: premis yang kurang, lompatan logika, dan versi dalil yang rapi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Ta'rif & Benar-Salah dengan Tashwib",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan dua bagian untuk bab [SEBUTKAN BAB]:
1. عَرِّفِ الْمُصْطَلَحَاتِ الْآتِيَةَ — 5 istilah.
2. مَيِّزِ الصَّوَابَ مِنَ الْخَطَأِ مَعَ تَصْوِيبِ الْخَطَأِ — 7 pernyataan, sebagian keliru secara halus (mis. tertukar ta'alluq, tertukar kelompok sifat, pendapat firqah dinisbatkan ke Ahlussunnah).
3. JANGAN beri jawaban. Tunggu jawabanku untuk kedua bagian.
4. Koreksi per nomor dan jelaskan letak kekeliruannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Radd Syubhat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Tauhid sering meminta بَيَانُ مَذْهَبِ ... وَالرَّدُّ عَلَيْهِ. Latih aku untuk bab [SEBUTKAN BAB, mis. al-jihah, ru'yatullah, af'al al-'ibad]:
1. Sajikan 3 syubhat atau pendapat firqah (mis. Musyabbihah, Mu'tazilah, falasifah) secara jujur, lengkap dengan argumen mereka.
2. JANGAN beri jawaban. Aku tulis bantahannya dengan dalil 'aqli dan naqli.
3. Koreksi: argumen yang lemah, dalil yang terlewat, dan susunan jawaban yang layak nilai penuh.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tauhid (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Tauhid untuk bab [SEBUTKAN BAB, mis. "semester ini" atau dalil wujud sampai sifat ma'ani]:
1. Tiga atau empat السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Tauhid Azhar: اُكْتُبْ مُذَكِّرَاتٍ مُخْتَصَرَةً عَمَّا يَأْتِي، عَرِّفِ الصِّفَةَ وَاذْكُرْ دَلِيلَهَا عَقْلًا وَنَقْلًا، اُذْكُرْ تَعَلُّقَاتِ...، بَيِّنْ مَذْهَبَ ... مَعَ الرَّدِّ، كَيْفَ تَرُدُّ عَلَى...، مَيِّزِ الصَّوَابَ مِنَ الْخَطَأِ مَعَ التَّصْوِيبِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tauhid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Tauhid untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif sifat, susunan dalil, ta'alluq, atau jawaban atas syubhat.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tauhid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif, dalil 'aqli/naqli, ta'alluq, radd syubhat, benar/salah) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Ta'rif dan susunan dalil yang wajib hafal persis.
3. Cara menulis jawaban kalam yang dapat nilai penuh: ta'rif → dalil 'aqli → dalil naqli → pendapat penyelisih → jawaban.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tauhid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per pokok bahasan: ta'rif → dalil → ta'alluq → pendapat penyelisih dan jawabannya, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah kalam.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatannya menurut manhaj Asy'ari-Maturidi: mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru, terutama susunan dalil dan istilah kalam.
3. Ajukan 3 pertanyaan yang menguji pemahaman — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Perbedaan Aliran Kalam (Asy'ari, Maturidi, Mu'tazilah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan aliran kalam untuk isu [SEBUTKAN ISU, mis. sifat Allah, af'al al-'ibad, ru'yatullah, al-husn wal-qubh]:
1. Tahrir mahall an-niza': apa yang disepakati dan di mana titik khilafnya.
2. Pendapat Asy'ariyah, Maturidiyah, dan Mu'tazilah beserta dalil masing-masing.
3. Perbedaan kecil antara Asy'ariyah dan Maturidiyah bila ada.
4. Jawaban Ahlussunnah atas dalil Mu'tazilah.

Format: tabel (aliran | pendapat | dalil), lalu jawaban dalam 2–3 poin. Sajikan berimbang dan ilmiah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tsamarah Aqidah dalam Kehidupan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan buah (ثَمَرَة) dari bab [SEBUTKAN BAB, mis. sifat al-iradah, qadha' dan qadar] dalam kehidupan seorang muslim:
1. Bagaimana pemahaman yang benar tentang bab ini membentuk sikap terhadap usaha, musibah, dan takdir.
2. Kesalahan pemahaman yang umum di masyarakat dan akibatnya.
3. Kaitannya dengan ibadah dan akhlak.

Tetap berpijak pada penjelasan ulama Ahlussunnah, bukan motivasi umum.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Matan Aqidah (Jawharah / Sanusiyyah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku memahami potongan matan aqidah di bawah (mis. dari Jawharatut Tauhid atau Ummul Barahin):
1. Beri harakat lengkap.
2. Jelaskan maksud tiap bait atau kalimat.
3. Istilah kalam yang muncul dan artinya.
4. Kaitkan dengan bab yang dibahas di kitab muqarrar-ku.

Kalau teks yang kutempel tampak terpotong atau salah tulis, sebutkan — jangan mengganti dengan bait dari ingatanmu.

Teks matan:
[TEMPEL TEKS MATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "firaq",
    name: "'Aqidah & Firaq",
    nameArabic: "العقيدة والفرق",
    category: "aqdi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Studi aliran-aliran dalam Islam — Asy'ariyyah, Maturidiyyah, Mu'tazilah, Khawarij, Syiah, Murji'ah. Analisis pokok pemikiran dan sejarah kemunculan.",
    descriptionArabic: "دراسة الفرق الإسلامية",
    kitabUtama: [
      { nama: "Al-Milal wan Nihal",         arabic: "الملل والنحل",          penulis: "Asy-Syahrastani" },
      { nama: "Al-Farqu bainal Firaq",       arabic: "الفرق بين الفرق",       penulis: "Al-Baghdadi" },
      { nama: "Maqalatul Islamiyyin",        arabic: "مقالات الإسلاميين",    penulis: "Al-Asy'ari" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis pokok pemikiran, sebab kemunculan, dan banding aliran", why: "Firaq membutuhkan analisis pemikiran teologis yang kompleks. Claude kuat dalam menjelaskan perbedaan doktrin antar aliran dengan nuansa." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi tokoh dan sejarah kemunculan firaq",                  why: "Perplexity bisa membantu verifikasi tanggal, tokoh, dan konteks historis lahirnya aliran-aliran tertentu." },
    ],
    tutorial: {
      overview: "Pelajari firaq dengan pendekatan akademis — pahami, bukan sekadar menyalahkan.",
      steps: [
        { title: "Pahami konteks historis dulu",    body: "Setiap firaq muncul dalam konteks politik-sosial tertentu. Tanpa memahami konteks, akan sulit memahami kenapa orang percaya pada doktrin tertentu." },
        { title: "Pelajari pokok pemikiran per firqah", body: "Setiap firqah punya beberapa masalah pokok. Pahami: apa yang mereka yakini dan mengapa." },
        { title: "Bandingkan dengan Ahlus Sunnah",  body: "Setelah memahami firqah, identifikasi: apa yang berbeda dengan Ahlus Sunnah wal Jama'ah dan mengapa dianggap menyimpang." },
        { title: "Jaga objektivitas akademis",      body: "Ilmu ini mudah disalahgunakan. Studi firaq di Azhar adalah akademis — bukan untuk mencap-cap seseorang tapi untuk memahami sejarah pemikiran." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ilm Al-Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis dan adil:
1. Ta'rif الْفِرْقَةُ، الْمِلَّةُ، النِّحْلَةُ dan tujuan mempelajari firaq.
2. Sebab-sebab munculnya perpecahan: politik (masalah imamah), pemahaman nash, pengaruh luar, dan fanatisme.
3. Firaq pokok yang dibahas: الْخَوَارِجُ، الشِّيعَةُ، الْمُعْتَزِلَةُ، الْمُرْجِئَةُ، الْجَبْرِيَّةُ، الْقَدَرِيَّةُ، lalu posisi Ahlussunnah (Asy'ariyyah & Maturidiyyah).
4. Kitab rujukan: Maqalat Al-Islamiyyin (Al-Asy'ari), Al-Farq bain Al-Firaq (Al-Baghdadi), Al-Milal wa An-Nihal (Asy-Syahrastani) — dan ciri tiap kitab, hanya yang kamu yakini.

Format: bagan, lalu tabel firqah | masa muncul | masalah pokok | tokoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Firqah secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah firqah [SEBUTKAN FIRQAH, mis. Khawarij, Mu'tazilah, Murji'ah, Syiah Imamiyah] dengan urutan yang biasa diuji:
1. Ta'rif, sebab penamaan, dan sejarah kemunculan.
2. Sekte-sekte pecahannya yang penting.
3. Pokok-pokok akidahnya (أُصُولُهَا) — dipaparkan dari sumber firaq yang kamu yakini.
4. Tanggapan Ahlussunnah terhadap tiap pokok, dengan dalil naqli dan 'aqli.

Paparkan secara adil. Jangan memvonis kafir; sebut hukum sebuah pendapat hanya sebagaimana dijelaskan ulama muktabar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Al-Ushul Al-Khamsah Mu'tazilah & Jawabannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْأُصُولُ الْخَمْسَةُ عِنْدَ الْمُعْتَزِلَةِ: التَّوْحِيدُ، الْعَدْلُ، الْوَعْدُ وَالْوَعِيدُ، الْمَنْزِلَةُ بَيْنَ الْمَنْزِلَتَيْنِ، الْأَمْرُ بِالْمَعْرُوفِ وَالنَّهْيُ عَنِ الْمُنْكَرِ.
1. Maksud tiap ushul menurut Mu'tazilah dan konsekuensinya (mis. menafikan sifat, khalq Al-Qur'an).
2. Jawaban Asy'ariyyah dan Maturidiyyah untuk tiap ushul.
3. Tabel ringkas: ushul | maksud menurut Mu'tazilah | jawaban Ahlussunnah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manhaj Ahlussunnah: Asy'ariyyah & Maturidiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan posisi Ahlussunnah wal Jama'ah:
1. Ta'rif Ahlussunnah dan kenapa Asy'ariyyah dan Maturidiyyah disebut mewakili manhaj mayoritas umat.
2. Biografi singkat Abu Al-Hasan Al-Asy'ari dan Abu Manshur Al-Maturidi — hanya yang kamu yakini.
3. Masalah-masalah yang diperselisihkan antara keduanya (mis. at-takwin, al-husn wal qubh) dan bahwa perbedaannya tidak prinsipil.
4. Sikap Ahlussunnah terhadap akal dan naql, serta terhadap sesama Muslim yang berbeda.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Firaq, Pokok & Tokoh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Firaq di muqarrar-ku: [SEBUTKAN FIRAQ]. Buatkan tabel hafalan:
1. Kolom: firqah (Arab berharakat) | sebab penamaan | pendiri/tokoh | pokok akidah | sekte pecahan.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "إِلَى أَيِّ فِرْقَةٍ يُنْسَبُ هَذَا الْقَوْلُ؟". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah Kunci Ilmu Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar istilah yang harus kuhafal:
1. Istilah: التَّحْكِيمُ، الْإِمَامَةُ، الرَّفْضُ، التَّقِيَّةُ، الْإِرْجَاءُ، الْجَبْرُ، الْكَسْبُ، التَّأْوِيلُ، التَّفْوِيضُ، الْمَنْزِلَةُ بَيْنَ الْمَنْزِلَتَيْنِ، خَلْقُ الْقُرْآنِ.
2. Untuk tiap istilah: ta'rif singkat (Arab berharakat + terjemah) dan firqah yang terkait.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Firaq di muqarrar-ku: [SEBUTKAN FIRAQ]. Buatkan jadwal muraja'ah:
1. Bagi per firqah.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: sebab kemunculan, tiga pokok akidah, dan satu jawaban Ahlussunnah.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | firqah | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Nisbah Pendapat ke Firqah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 8 pernyataan akidah dari firaq di muqarrar-ku ([SEBUTKAN FIRAQ]) dengan redaksi Arab "إِلَى أَيِّ فِرْقَةٍ يُنْسَبُ هَذَا الْقَوْلُ؟".
1. Untuk tiap pernyataan aku menyebut firqahnya dan pokok akidah yang melatarinya.
2. Satu pernyataan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan. Hanya pakai nisbah yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menjawab Syubhat Firaq (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab satu pendapat firqah dengan manhaj Ahlussunnah (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Apakah pendapat firqah itu kupaparkan dengan adil?
2. Dalil naqli dan 'aqli yang kupakai: kuat, lemah, atau kurang.
3. Apakah bahasaku ilmiah dan beradab, tanpa vonis yang berlebihan?
4. Perkiraan nilai dan versi perbaikan dalam poin.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari firqah [SEBUTKAN FIRQAH], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَبَيِّنْ سَبَبَ تَسْمِيَتِهَا" dan 1 soal "اُذْكُرْ أُصُولَ ... وَرُدَّ عَلَيْهَا".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Firaq (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN FIRAQ]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ نَشْأَةِ ..."، "اُذْكُرْ أُصُولَ ... وَرُدَّ عَلَيْهَا"، "قَارِنْ بَيْنَ ..."، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN FIRAQ]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: sebab kemunculan, pokok akidah, tokoh, atau jawaban Ahlussunnah.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), firqah yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN FIRAQ]. Bantu aku menyusun strategi ujian:
1. Untuk tiap firqah: jenis soal yang cocok (nasy'ah, ushul + radd, perbandingan, istilah, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "اُذْكُرْ أُصُولَ ... وَرُدَّ عَلَيْهَا" yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Firaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per firqah: nasy'ah → sekte → pokok akidah → jawaban Ahlussunnah yang disampaikan syaikh.
2. Lengkapi harakat nama dan istilah.
3. Tandai (?) nama tokoh, tahun, atau pendapat yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu firqah dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk apakah aku adil memaparkan pendapat mereka.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Faktor Kemunculan & Pelajaran bagi Persatuan Umat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji perpecahan umat dari sisi sebab dan pelajarannya:
1. Pola yang berulang dalam kemunculan firaq (politik, penafsiran nash, fanatisme).
2. Adab berbeda pendapat menurut ulama Ahlussunnah, dan batas antara khilaf yang ditoleransi dan penyimpangan akidah.
3. Pelajaran bagi mahasiswa dalam menjaga persatuan tanpa mengorbankan akidah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Gema Pemikiran Firaq Lama dalam Wacana Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan satu gagasan firqah klasik dengan wacana modern yang mirip: [SEBUTKAN GAGASAN, mis. takfir Khawarij dan ekstremisme modern, rasionalisme Mu'tazilah dan pemikiran liberal].
1. Gagasan klasiknya dan dalil yang mereka pakai.
2. Bentuk modernnya dan kemiripan metodologisnya — hati-hati agar tidak menyamaratakan.
3. Jawaban Ahlussunnah yang tetap relevan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Kitab Maqalat & Milal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan manhaj penulisan tiga kitab firaq: Maqalat Al-Islamiyyin (Al-Asy'ari), Al-Farq bain Al-Firaq (Al-Baghdadi), dan Al-Milal wa An-Nihal (Asy-Syahrastani).
1. Tujuan penulisan, cara penyusunan, dan sikap penulis terhadap firaq yang dibahas.
2. Kelebihan dan catatan ulama terhadap masing-masing.
3. Kapan tiap kitab paling berguna bagi mahasiswa.

Isi kitab hanya yang kamu yakini; tandai "perlu dicek" bila ragu.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "filsafat-islam",
    name: "Filsafat Islam",
    nameArabic: "الفلسفة الإسلامية",
    category: "aqdi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Pemikiran filsafat dalam tradisi Islam — Al-Kindi, Al-Farabi, Ibnu Sina, Ibnu Rusyd. Serta kritik Al-Ghazali dalam Tahafutul Falasifah.",
    descriptionArabic: "الفلسفة في التراث الإسلامي",
    kitabUtama: [
      { nama: "Tahafutul Falasifah",    arabic: "تهافت الفلاسفة",    penulis: "Imam Al-Ghazali" },
      { nama: "Tahafutut Tahafut",      arabic: "تهافت التهافت",     penulis: "Ibnu Rusyd" },
    ],
    recommendedAI: [
      { tool: "claude",   rank: 1, strength: "Analisis pemikiran filosofis, argumen kompleks", why: "Filsafat Islam membutuhkan kemampuan memahami dan memformulasikan ulang argumen-argumen abstrak. Claude unggul dalam penalaran filsafat." },
      { tool: "chatgpt",  rank: 2, strength: "Diskusi konsep abstrak dan dialog Socrates",     why: "ChatGPT baik untuk diskusi filosofis interaktif di mana kamu bisa menguji pemikiranmu melalui dialog." },
    ],
    tutorial: {
      overview: "Filsafat Islam adalah ilmu yang butuh teliti dan sabar — tidak bisa di-rush.",
      steps: [
        { title: "Mulai dari Al-Kindi sebagai filsuf pertama",  body: "Al-Kindi adalah filsuf Muslim pertama. Pahami pendekatannya sebelum masuk ke Al-Farabi dan Ibnu Sina yang lebih kompleks." },
        { title: "Pahami argumen sebelum setuju/tidak",         body: "Filsafat mengharuskan kamu memahami argumen dengan baik sebelum menerima atau menolak. Minta AI jelaskan, lalu kritisi." },
        { title: "Pahami kritik Al-Ghazali dengan seimbang",    body: "Al-Ghazali mengkritik 20 masalah filosof dalam Tahafut. Pahami apa yang dikritik dan bagaimana Ibnu Rusyd merespons." },
        { title: "Hubungkan dengan kalam",                      body: "Filsafat Islam tidak bisa dipisah dari kalam. Selalu tanya: bagaimana topik ini berkaitan dengan aqidah?" },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Al-Falsafah Al-Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْفَلْسَفَةُ الْإِسْلَامِيَّةُ dan perdebatan tentang penamaannya (Islamiyyah atau 'Arabiyyah).
2. Bedanya dengan 'ilmu al-kalam dan tasawwuf dari sisi sumber, manhaj, dan tujuan.
3. Tokoh-tokoh pokok: Al-Kindi, Al-Farabi, Ibnu Sina, Ibnu Bajjah, Ibnu Thufail, Ibnu Rusyd — satu gagasan kunci untuk tiap tokoh.
4. Tema-tema besar: التَّوْفِيقُ بَيْنَ الدِّينِ وَالْفَلْسَفَةِ، الْوُجُودُ، الْعَقْلُ وَالْمَعْرِفَةُ، النَّفْسُ، النُّبُوَّةُ.

Tahun dan karya hanya yang kamu yakini.

Format: tabel tokoh | masa | karya | gagasan kunci.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Filosof Muslim secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah pemikiran [SEBUTKAN FILOSOF, mis. Al-Farabi, Ibnu Sina, Ibnu Rusyd] dengan urutan yang biasa diuji:
1. Biografi singkat dan karya penting — hanya yang kamu yakini.
2. Pemikirannya tentang wujud (mis. نَظَرِيَّةُ الْفَيْضِ، الْوَاجِبُ وَالْمُمْكِنُ), jiwa, dan kenabian.
3. Usahanya mempertemukan agama dan filsafat.
4. Kritik ulama Ahlussunnah terhadap bagian yang bertentangan dengan akidah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Polemik Al-Ghazali & Ibnu Rusyd",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan perdebatan dalam Tahafut Al-Falasifah dan Tahafut At-Tahafut:
1. Tujuan Al-Ghazali menulis Tahafut dan tiga masalah yang ia nilai paling berat: qidam al-'alam, ilmu Allah terhadap juz'iyyat, dan kebangkitan jasmani.
2. Jawaban Ibnu Rusyd untuk masalah-masalah itu secara ringkas.
3. Penilaian yang adil atas perdebatan ini, dan pelajaran metodologisnya.

Isi kedua kitab hanya yang kamu yakini; tandai "perlu dicek" bila ragu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Istilah Metafisika: Wujud, Jauhar & 'Aradh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan istilah pokok yang sering muncul di soal:
1. الْوُجُودُ وَالْمَاهِيَّةُ، الْوَاجِبُ وَالْمُمْكِنُ وَالْمُمْتَنِعُ، الْجَوْهَرُ وَالْعَرَضُ، الْعِلَّةُ وَالْمَعْلُولُ، الْقِدَمُ وَالْحُدُوثُ.
2. Untuk tiap istilah: ta'rif (Arab berharakat + terjemah) dan contoh penggunaannya dalam argumen tentang Allah dan alam.
3. Bedanya pemakaian istilah ini di kalangan filosof dan mutakallimin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Filosof, Karya & Gagasan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Filosof di muqarrar-ku: [SEBUTKAN FILOSOF-FILOSOF]. Buatkan tabel hafalan:
1. Kolom: filosof (Arab berharakat) | wafat | karya utama | gagasan khas | kritik ulama.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "إِلَى مَنْ يُنْسَبُ هَذَا الرَّأْيُ؟". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah Filsafat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan istilah dari bab [SEBUTKAN BAB, mis. al-wujud, an-nafs, at-taufiq bain ad-din wal falsafah]:
1. Ta'rif tiap istilah dalam Arab berharakat + terjemah, dan tokoh yang terkait.
2. Satu contoh kalimat penggunaan istilah dalam jawaban ujian.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Filsafat Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per tokoh dan per tema.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu istilah, satu gagasan + nisbahnya, dan satu kritik.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Nisbah Gagasan ke Filosof",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 8 pernyataan gagasan dari filosof di muqarrar-ku ([SEBUTKAN FILOSOF-FILOSOF]) dengan redaksi Arab "إِلَى مَنْ يُنْسَبُ ...؟".
1. Untuk tiap pernyataan aku menyebut filosofnya dan menjelaskan maksudnya.
2. Satu pernyataan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan. Hanya pakai nisbah yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Argumen Filsafat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu argumen filsafat (argumen dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah premis dan kesimpulannya kususun ulang dengan benar?
2. Apakah kritikku tepat dari sisi mantiq dan akidah?
3. Istilah filsafat yang kupakai: tepat atau tidak.
4. Versi perbaikan yang ringkas.

Argumen dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "اِشْرَحْ رَأْيَ ... فِي ..." dan 1 soal "قَارِنْ بَيْنَ ... وَ ... فِي ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Filsafat Islam (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "اِشْرَحْ رَأْيَ ... ثُمَّ نَاقِشْهُ"، "قَارِنْ بَيْنَ ..."، "مَا مَوْقِفُ الْغَزَالِيِّ مِنْ ...؟"، "عَرِّفْ ..."، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Filsafat Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: istilah, gagasan tokoh, atau kritik terhadapnya.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Filsafat Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap tokoh atau tema: jenis soal yang cocok (syarah + munaqasyah, perbandingan, istilah, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "اِشْرَحْ ... ثُمَّ نَاقِشْهُ" yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Filsafat Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per tokoh atau tema: gagasan → argumen → istilah → kritik yang disampaikan syaikh.
2. Lengkapi harakat nama dan istilah.
3. Tandai (?) nama, tahun, atau gagasan yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang gagasan satu filosof dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pengaruh Filsafat Islam terhadap Eropa",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji jalur pengaruh filsafat Islam ke Eropa abad pertengahan:
1. Jalur penerjemahan (Andalusia, Sisilia) dan karya yang diterjemahkan — hanya yang kamu yakini.
2. Pengaruh Ibnu Sina dan Ibnu Rusyd pada pemikir Eropa.
3. Pelajaran bagi umat hari ini tentang hubungan ilmu dan iman.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Sikap Ulama terhadap Filsafat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Petakan sikap ulama terhadap filsafat:
1. Yang menolak, yang memilah, dan yang menerima — dengan tokoh dan alasannya, hanya yang kamu yakini.
2. Posisi mantiq sebagai alat, dan perbedaan pendapat tentang hukum mempelajarinya.
3. Sikap moderat yang bisa diambil mahasiswa: mengambil yang bermanfaat dan menolak yang bertentangan dengan akidah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Filsafat Islam & Pertanyaan Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Gunakan warisan filsafat dan kalam Islam untuk menjawab pertanyaan [SEBUTKAN PERTANYAAN, mis. apakah alam butuh pencipta, apa itu kesadaran, dari mana makna hidup].
1. Argumen klasik yang relevan (mis. dalil huduts, dalil imkan) dan tokohnya.
2. Cara menyampaikannya dengan bahasa yang dipahami orang masa kini.
3. Keberatan yang biasa diajukan dan jawabannya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "mantiq",
    name: "Mantiq",
    nameArabic: "المنطق",
    category: "aqdi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["2", "3", "4", "pasca", "1"],
    description: "Ilmu logika klasik — kulli-juz'i, tasawwur-tashdiq, qadhiyyah, qiyas (silogisme), burhan. Alat berpikir untuk ilmu kalam dan ushul fiqh.",
    descriptionArabic: "علم المنطق وقواعد التفكير الصحيح",
    kitabUtama: [
      { nama: "Matan As-Sullam Al-Munawraq",  arabic: "متن السلم المنورق",      penulis: "Al-Akhdhari" },
      { nama: "Idhahul Mubham fi Ma'ani As-Sullam", arabic: "إيضاح المبهم",    penulis: "Al-Khadhari Bik" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill matan As-Sullam dan terminologi mantiq",      why: "Mantiq membutuhkan hafalan matan dan terminologi. NotebookLM dengan source kitab bisa drill definisi istilah secara akurat." },
      { tool: "claude",     rank: 2, strength: "Penjelasan qiyas dan susun argumen logis",           why: "Claude kuat dalam menjelaskan struktur argumen logis dan membantu menyusun qiyas mantiqi yang valid." },
    ],
    tutorial: {
      overview: "Mantiq adalah ilmu alat (ala) — dipelajari bukan untuk tujuan sendiri tapi untuk membantu ilmu-ilmu lain.",
      steps: [
        { title: "Mulai dari konsep dasar",           body: "Tasawwur vs tashdiq, kulli vs juz'i, kulliyatul khams. Ini fondasi sebelum masuk qiyas." },
        { title: "Pahami qadhiyyah (proposisi)",      body: "Qadhiyyah adalah pernyataan yang bisa benar atau salah. Pahami jenisnya sebelum masuk ke silogisme." },
        { title: "Kuasai qiyas (silogisme) Aristoteles", body: "Qiyas mantiqi berbeda dari qiyas ushuli. Qiyas mantiqi = premis mayor + minor + kesimpulan. Latih susun qiyas yang valid." },
        { title: "Kenali mughalathah (sesat pikir)", body: "Mantiq tidak lengkap tanpa mengenal mughalathah (fallacies). Ini berguna untuk menilai argumen orang lain." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh ilmu Mantiq seperti urutan kitab muqarrar (mis. As-Sullam Al-Munawraq dan syarahnya, kalau kamu yakin):
1. Ta'rif عِلْمُ الْمَنْطِقِ, مَوْضُوعُهُ, dan فَائِدَتُهُ — soal pembuka yang sering keluar ("عَرِّفْ عِلْمَ الْمَنْطِقِ، وَمَا فَائِدَتُهُ؟").
2. Pembagian الْعِلْمُ الْحَادِثُ menjadi تَصَوُّرٌ dan تَصْدِيقٌ, serta yang dharuri dan nazhari.
3. Dua bagian besar: التَّصَوُّرَات (ujungnya الْقَوْلُ الشَّارِحُ) dan التَّصْدِيقَات (ujungnya الْحُجَّةُ/الْقِيَاسُ), dengan bab-bab di bawahnya.
4. Urutan belajar yang ideal dari dalalah sampai qiyas.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dalalah & Pembagian Lafazh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab الدَّلَالَةُ dan الْأَلْفَاظُ dengan contoh yang biasa dipakai kitab:
1. الدَّلَالَةُ اللَّفْظِيَّةُ الْوَضْعِيَّةُ dan tiga bagiannya: الْمُطَابَقَةُ، التَّضَمُّنُ، الِالْتِزَامُ — contoh lafazh "الْإِنْسَانُ" dan "الْحَيَوَانُ".
2. اللَّفْظُ الْمُفْرَدُ dan الْمُرَكَّبُ: ta'rif, dan mengapa lafazh "إِمَّا أَنْ يَكُونَ مُفْرَدًا أَوْ مُرَكَّبًا" (soal عَلِّلْ).
3. الْكُلِّيُّ dan الْجُزْئِيُّ: ta'rif dengan qayd "نَفْسُ تَصَوُّرِهِ", beserta kulli yang hanya punya satu fard.
4. Nisbah lafazh ke makna: الْمُتَوَاطِئُ، الْمُشَكِّكُ، الْمُشْتَرَكُ، الْمُتَرَادِفُ، الْمُتَبَايِنُ.
5. Tiga pernyataan benar/salah untuk mengujiku — jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Al-Kulliyat Al-Khams & Ta'rif (Qaul Syarih)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْكُلِّيَّاتُ الْخَمْسُ dan الْقَوْلُ الشَّارِحُ:
1. الْجِنْسُ، النَّوْعُ، الْفَصْلُ، الْخَاصَّةُ، الْعَرَضُ الْعَامُّ: ta'rif + contoh, serta alasan "الْكُلِّيَّاتُ مَحْصُورَةٌ فِي خَمْسٍ".
2. Jins qarib/ba'id, jins 'ali/safil, نَوْعُ الْأَنْوَاعِ dan جِنْسُ الْأَجْنَاسِ; fashl muqawwim dan muqassim, dan mengapa "الْفَصْلُ الْمُقَوِّمُ لِلْعَالِي مُقَوِّمٌ لِلسَّافِلِ دُونَ عَكْسٍ".
3. النِّسَبُ الْأَرْبَعُ antara dua kulli: التَّسَاوِي، التَّبَايُنُ، الْعُمُومُ وَالْخُصُوصُ الْمُطْلَقُ، الْعُمُومُ وَالْخُصُوصُ الْوَجْهِيُّ — dengan contoh.
4. Ta'rif: الْحَدُّ التَّامُّ، الْحَدُّ النَّاقِصُ، الرَّسْمُ التَّامُّ، الرَّسْمُ النَّاقِصُ، dan syarat-syarat ta'rif (jami' mani', lebih jelas, tanpa daur, dll), serta mengapa الْعَرَضُ الْعَامُّ tidak masuk ta'rif.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Qadhaya & Qiyas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bagian التَّصْدِيقَات:
1. الْقَضِيَّةُ: ta'rif, pembagian الْحَمْلِيَّةُ dan الشَّرْطِيَّةُ (مُتَّصِلَةٌ dan مُنْفَصِلَةٌ), serta bagian qadhiyah hamliyah (مَوْضُوعٌ، مَحْمُولٌ، نِسْبَةٌ).
2. Pembagian dari sisi kuantitas dan kualitas: كُلِّيَّةٌ/جُزْئِيَّةٌ، مُوجَبَةٌ/سَالِبَةٌ، الشَّخْصِيَّةُ dan الْمُهْمَلَةُ — plus contoh tiap jenis.
3. التَّنَاقُضُ dan الْعَكْسُ الْمُسْتَوِي: ta'rif dan syaratnya.
4. الْقِيَاسُ: ta'rif, الْحَدُّ الْأَصْغَرُ/الْأَكْبَرُ/الْأَوْسَطُ, الْأَشْكَالُ الْأَرْبَعَةُ, dan syarat produktif syakl pertama.
5. Satu contoh qiyas syakl pertama yang lengkap (muqaddimah shughra, kubra, natijah).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif Istilah Mantiq Persis",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal ta'rif istilah bab [SEBUTKAN BAB, mis. ad-dalalah, al-kulliyat, al-qaul asy-syarih]:
1. Tabel: istilah (Arab berharakat) | ta'rif persis seperti di kitab muqarrar, kalau kamu yakin redaksinya | qayd (batasan) di dalamnya dan apa yang dikeluarkannya.
2. Tandai ⚠️ ta'rif yang sering tertukar (mis. al-kulli vs al-juz'i, al-hadd vs ar-rasm).
3. Setelah tabel: 5 soal أَكْمِلْ ("الْجُزْئِيُّ هُوَ مَا ......"). Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Skema Pembagian (Taqsimat) Mantiq untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Susun semua taqsim Mantiq yang sudah kupelajari dalam satu skema hafalan:
1. Pembagian ilmu, dalalah, lafazh, kulli, kulliyat khams, nisab arba', ta'rif, qadhiyah — masing-masing sebagai bagan teks bercabang dengan istilah Arab berharakat.
2. Di bawah tiap cabang: satu contoh pendek yang mudah diingat.
3. Jembatan keledai untuk urutan yang panjang (mis. kulliyat khams, nisab arba').
4. Tes: sebutkan satu cabang secara acak, aku sebutkan saudara-saudaranya dan induknya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. mabadi', ad-dalalah, al-kulliyat, al-qaul asy-syarih]. Buatkan jadwal muraja'ah:
1. Urutkan dari mabadi' ke tashawwurat, lalu tashdiqat.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: ta'rif persis, satu soal عَلِّلْ, dan satu soal مَثِّلْ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill 'Allil (Jelaskan Alasannya)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Mantiq Azhar memuat soal عَلِّلْ مَا يَأْتِي. Latih aku untuk bab [SEBUTKAN BAB]:
1. Tulis 8 pernyataan bergaya kertas ujian, mis. "اللَّفْظُ إِمَّا أَنْ يَكُونَ مُفْرَدًا أَوْ مُرَكَّبًا"، "لَا يَدْخُلُ الْعَرَضُ الْعَامُّ فِي التَّعْرِيفَاتِ الْمُعْتَبَرَةِ".
2. JANGAN beri jawaban. Aku tuliskan alasannya.
3. Koreksi per nomor: alasan yang tepat, dan qayd atau istilah yang kurang dari jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Mitsal (Beri Contoh untuk Tiap Istilah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih soal مَثِّلْ لِمَا يَأْتِي untuk bab [SEBUTKAN BAB]:
1. Beri 8 permintaan contoh bergaya kertas ujian, mis. "كُلِّيَّيْنِ النِّسْبَةُ بَيْنَهُمَا التَّبَايُنُ"، "فَصْلٍ مُقَسِّمٍ لِغَيْرِهِ"، "قَضِيَّةٍ حَمْلِيَّةٍ كُلِّيَّةٍ سَالِبَةٍ"، "دَلَالَةٍ لَفْظِيَّةٍ تَضَمُّنِيَّةٍ".
2. JANGAN beri jawaban. Aku tulis contohnya dalam bahasa Arab.
3. Koreksi: apakah contohku tepat, dan kalau keliru, jelaskan kenapa serta beri contoh yang benar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Benar-Salah & Pilihan Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan untuk bab [SEBUTKAN BAB] seperti bagian بَيِّنِ الصَّوَابَ وَالْخَطَأَ di kertas ujian:
1. 10 pernyataan ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّصْوِيبِ, sebagian keliru secara halus (mis. "دَلَالَةُ الْحَيَوَانِ عَلَى النَّامِي دَلَالَةٌ مُطَابِقِيَّةٌ"، "التَّعْرِيفُ بِالرَّسْمِ أَكْمَلُ مِنَ التَّعْرِيفِ بِالْحَدِّ").
2. 5 soal اِخْتَرِ الْجَوَابَ الصَّحِيحَ dengan tiga pilihan.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Mantiq (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Mantiq untuk bab [SEBUTKAN BAB, mis. "semester ini" atau mabadi' sampai al-qaul asy-syarih]:
1. Empat السؤال seperti kertas asli, mis. bobot ٢٦ + ٣٠ + ٢٤ + ٢٠ درجة.
2. Pola yang keluar di kertas Mantiq Azhar: عَرِّفْ ... وَمَا فَائِدَتُهُ، مَا الْمَقْصُودُ بِـ...؟ وَمَا شُرُوطُهُ مَعَ التَّمْثِيلِ، اُذْكُرْ مِثَالًا لِـ... مَعَ التَّعْلِيلِ، عَلِّلْ مَا يَأْتِي، مَثِّلْ لِمَا يَأْتِي، بَيِّنِ الصَّوَابَ وَالْخَطَأَ فِيمَا يَأْتِي.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Mantiq untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, beri contoh, jelaskan alasan, atau tentukan nisbah antara dua kulli.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji — terutama qayd ta'rif dan ketepatan contoh — lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif + faedah, عَلِّلْ، مَثِّلْ، benar-salah, tentukan jenis ta'rif) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Ta'rif yang wajib hafal persis, lengkap dengan qayd-nya.
3. Cara menjawab soal عَلِّلْ dan مَثِّلْ supaya dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per istilah: ta'rif → penjelasan qayd → pembagian → contoh, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Ubah pembagian yang ada di catatan menjadi bagan teks bercabang.
4. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — terutama qayd dalam ta'rif dan ketepatan contoh.
2. Koreksi yang keliru dengan ta'rif dan contoh yang benar.
3. Ajukan 3 pertanyaan yang menguji pemahaman — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Susun & Uji Qiyas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku memakai qiyas manthiqi:
1. Beri 6 pasang muqaddimah dalam bahasa Arab dari berbagai syakl, sebagian tidak produktif.
2. JANGAN beri jawaban. Untuk tiap pasang aku tentukan: syakl-nya, apakah produktif, dan natijahnya.
3. Koreksi dengan menunjuk الْحَدُّ الْأَوْسَطُ dan syarat syakl yang terpenuhi atau dilanggar.
4. Tutup dengan beda qiyas manthiqi dan qiyas ushuli (fiqh) secara singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Polemik Hukum Belajar Mantiq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan khilaf ulama tentang hukum mempelajari Mantiq:
1. Pendapat-pendapat yang disebut dalam muqaddimah As-Sullam Al-Munawraq dan tokoh yang dinisbatkan — hanya kalau kamu yakin penisbatannya.
2. Alasan tiap pendapat, termasuk beda mantiq yang tercampur falsafah dan mantiq yang bersih darinya.
3. Pendapat yang dikuatkan dan syarat-syaratnya menurut kitab itu.
4. Mengapa Al-Azhar mengajarkan Mantiq sebagai ilmu alat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Mantiq sebagai Alat di Ushul & Kalam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tunjukkan bagaimana Mantiq dipakai di maddah lain:
1. Ta'rif di kitab ushul fiqh dan tauhid: tunjukkan jins dan fashl-nya pada satu ta'rif, mis. ta'rif al-hukm asy-syar'i.
2. Dalil 'aqli di ilmu tauhid (mis. dalil huduts al-'alam) disusun sebagai qiyas: tunjukkan muqaddimah dan natijahnya.
3. Kesalahan berpikir yang dicegah Mantiq, dengan contoh dari diskusi sehari-hari.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tasawwuf",
    name: "Tasawwuf",
    nameArabic: "التصوف",
    category: "aqdi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    tingkat: ["3", "4", "pasca"],
    description: "Ilmu tazkiyatun nafs dan thariqah para sufi — maqamat, ahwal, muraqabah. Tasawwuf amali butuh mursyid; AI bantu sisi ilmu.",
    descriptionArabic: "علم تزكية النفس وسلوك السائرين",
    kitabUtama: [
      { nama: "Ihya 'Ulumiddin",          arabic: "إحياء علوم الدين",         penulis: "Imam Al-Ghazali" },
      { nama: "Al-Hikam",                  arabic: "الحِكَم",                   penulis: "Ibnu 'Atha'illah As-Sakandari" },
      { nama: "Ar-Risalah Al-Qusyairiyyah", arabic: "الرسالة القشيرية",        penulis: "Imam Al-Qusyairi" },
    ],
    recommendedAI: [
      { tool: "claude",   rank: 1, strength: "Analisis konsep tasawwuf, syarah Al-Hikam, komparasi maqamat", why: "Tasawwuf punya teks-teks klasik yang kaya dan padat makna. Claude kuat dalam interpretasi teks klasik dan penjelasan konsep spiritual dengan nuansa." },
      { tool: "chatgpt",  rank: 2, strength: "Refleksi tazkiyah dan diskusi spiritual",                      why: "ChatGPT baik untuk diskusi reflektif tentang tazkiyatun nafs dan mengaitkan ajaran tasawwuf dengan kehidupan praktis." },
    ],
    tutorial: {
      overview: "Tasawwuf ada dua dimensi: ilmu (bisa dipelajari) dan amali (butuh mursyid). AI bantu yang pertama.",
      steps: [
        { title: "Bedakan tasawwuf ilmi dan amali",   body: "Tasawwuf ilmi (teori: maqamat, ahwal, tazkiyah) bisa dipelajari dari kitab dan AI. Tasawwuf amali (suluk, wirid, thariqah) butuh bimbingan mursyid." },
        { title: "Mulai dari Ihya 'Ulumiddin",        body: "Al-Ghazali menulis Ihya dengan pendekatan seimbang. Ini titik masuk yang aman dan direkomendasikan Azhar." },
        { title: "Syarah Al-Hikam dengan teliti",     body: "Al-Hikam (Ibnu 'Atha'illah) padat dan sering disalahpahami. Selalu minta syarah dari mufassir yang mu'tamad." },
        { title: "Tasawwuf amali tetap butuh mursyid", body: "Untuk suluk, wirid hizib, dan thariqah tertentu, AI tidak bisa menggantikan bimbingan mursyid yang bersanad." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar ilmu tasawwuf sebagai maddah akademik:
1. Ta'rif tasawwuf menurut beberapa imam, asal kata "صُوفِيّ", dan maudhu' serta tujuannya.
2. Kedudukan tasawwuf dalam agama: kaitannya dengan maqam ihsan dan keterikatannya dengan Al-Qur'an dan sunnah.
3. Tahapan sejarah: zuhud masa awal, tasawwuf sunni, lalu tasawwuf falsafi — beserta tokoh dan kitab penandanya.
4. Tema-tema pokok: maqamat, ahwal, wasa'il al-ma'rifah, dan adab murid.

Format: bagan, lalu tabel masa | ciri | tokoh | kitab.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Maqamat & Ahwal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "عَرِّفِ الْمَقَامَ وَالْحَالَ، وَاذْكُرِ الْفَرْقَ بَيْنَهُمَا مَعَ التَّمْثِيلِ، ثُمَّ فَصِّلِ الْقَوْلَ فِي مَقَامِ ...". Jelaskan:
1. Ta'rif الْمَقَامُ dan الْحَالُ, dan perbedaannya (kasb vs mawhibah, tetap vs berubah), masing-masing dengan contoh.
2. Urutan maqamat menurut Ar-Risalah Al-Qusyairiyyah atau muqarrar-ku — sebut urutan hanya kalau kamu yakin.
3. Rincian maqam [SEBUTKAN MAQAM, mis. At-Taubah, Az-Zuhd, At-Tawakkul]: ta'rif, syarat atau rukun, dalil Al-Qur'an dan sunnah, serta ucapan imam sufi yang kamu yakini sumbernya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Wasa'il Al-Ma'rifah & Tasawwuf Falsafi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan pembahasan sarana-sarana pengetahuan (وَسَائِلُ الْمَعْرِفَةِ) seperti di muqarrar:
1. Sarana indra, akal (qiyas dan istiqra'), wahyu, dan dzauq atau kasyf — batas tiap sarana.
2. Argumen yang dibahas di muqarrar (mis. dari Syaikh Abdul Halim Mahmud) tentang batas akal dalam perkara di balik alam — sebut isinya hanya kalau kamu yakin; kalau tidak, minta aku menempelkan ringkasan dari diktat.
3. Beda tasawwuf sunni dan falsafi, serta sikap para ulama terhadap istilah-istilah falsafi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Menjawab Syubhat tentang Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal ujian pernah meminta bantahan atas klaim bahwa tasawwuf membuat umat lemah dan meninggalkan jihad. Ajari aku menjawab syubhat semacam itu:
1. Syubhat yang umum tentang tasawwuf: dianggap bid'ah, menyebabkan kelemahan, dan praktik menyimpang yang dinisbatkan kepadanya.
2. Kerangka bantahan: bedakan tasawwuf yang terikat syariat dari penyimpangan, lalu dalil, bukti sejarah, dan ucapan para imam sufi — hanya yang kamu yakini.
3. Satu jawaban model dalam bahasa Arab + terjemah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif & Istilah Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal:
1. Istilah: التَّصَوُّفُ، الْمَقَامُ، الْحَالُ، التَّوْبَةُ، الزُّهْدُ، الْوَرَعُ، التَّوَكُّلُ، الرِّضَا، الْمُرَاقَبَةُ، الْإِخْلَاصُ، الْكَشْفُ، الذَّوْقُ.
2. Untuk tiap istilah: ta'rif dalam Arab berharakat + terjemah, dan satu dalil atau ucapan imam yang kamu yakini sumbernya.
3. Lalu uji aku satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Tokoh & Kitab Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan tokoh di muqarrar-ku: [SEBUTKAN TOKOH, mis. Al-Junaid, Al-Qusyairi, Al-Ghazali, Ibnu 'Atha'illah, Abdul Halim Mahmud].
1. Kolom: tokoh | wafat | kitab utama (Arab berharakat) | gagasan pokok | posisinya dalam sejarah tasawwuf.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 6 soal. Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB, mis. maqamat & ahwal, wasa'il al-ma'rifah, syubhat]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: dua ta'rif, satu farq, dan satu uraian singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Uraian Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 3 soal uraian dari bab [SEBUTKAN BAB] dengan redaksi Arab seperti kertas asli:
1. Pola: kutipan pembuka ("تُعَدُّ ... جَوْهَرَ الطَّرِيقِ الصُّوفِيِّ، فِي ضَوْءِ هَذِهِ الْعِبَارَةِ ...")، "عَرِّفْ ... وَاذْكُرِ الْفَرْقَ ... مَعَ التَّمْثِيلِ"، "تَحَدَّثَ الْإِمَامُ ... عَنْ ...، تَنَاوَلْ ذَلِكَ بِاخْتِصَارٍ"، "زَعَمَ ... فَكَيْفَ تَرُدُّ؟".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: unsur yang terlewat, ta'rif yang kurang persis, dan contoh yang kurang tepat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Farq & Tamtsil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku membedakan istilah yang mirip:
1. 6 pasangan istilah (mis. maqam–hal, zuhud–wara', khauf–raja', tasawwuf sunni–falsafi): aku harus menyebut bedanya dan memberi satu contoh untuk masing-masing.
2. Satu pasangan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan, lalu lanjut ke pasangan berikutnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menjawab Mandiri (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab satu soal tasawwuf (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Unsur yang sudah tepat dan yang terlewat.
2. Ta'rif, dalil, dan ucapan imam: tepat atau tidak, dan apakah sumbernya jelas.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tasawwuf (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB]:
1. Tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Isi: satu soal besar maqamat dan ahwal (ta'rif, farq, tamtsil, rincian satu maqam); satu soal pemikiran tokoh di muqarrar; satu soal bantahan syubhat terhadap tasawwuf.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, farq, dalil sebuah maqam, atau ucapan seorang imam.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + farq + tamtsil, rincian maqam, pemikiran tokoh, bantahan syubhat) dan satu contoh redaksinya dalam bahasa Arab.
2. Ta'rif dan dalil yang wajib hafal persis.
3. Cara menulis uraian panjang (bobot 50) yang rapi dan dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tasawwuf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: bab → ta'rif → dalil → ucapan imam → penjelasan dan nasihat syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi, terutama ucapan yang dinisbatkan kepada imam. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu pembahasan dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Telaah Hikmah dari Al-Hikam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel satu hikmah dari Al-Hikam karya Ibnu 'Atha'illah. Bantu aku mendalaminya:
1. Terjemah dan makna kata-kata kuncinya.
2. Penjelasan maknanya, dikaitkan dengan maqam atau hal yang relevan.
3. Dalil Al-Qur'an atau sunnah yang sejalan — hanya yang kamu yakini.
4. Satu penerapan nyata untuk kehidupan mahasiswa.

Hikmah:
[TEMPEL HIKMAH]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tasawwuf, Syariat & Akhlak",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan hubungan tasawwuf dengan syariat dan akhlak:
1. Kenapa para imam sufi menegaskan bahwa jalan ini terikat pada Al-Qur'an dan sunnah — ucapan mereka hanya yang kamu yakini sumbernya.
2. Hubungan fiqh (lahir) dan tasawwuf (batin) dalam ibadah.
3. Ciri penyimpangan yang ditolak para ulama, dan cara membedakannya dari tasawwuf yang lurus.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Rencana Tazkiyah Pribadi (Sisi Ilmu)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin menerapkan pelajaran tasawwuf untuk memperbaiki diri, fokus pada [SEBUTKAN SIFAT, mis. riya', malas ibadah, marah].
1. Penjelasan penyakit hati ini menurut kitab-kitab tasawwuf yang kamu yakini isinya.
2. Langkah muhasabah harian yang sederhana dan realistis untuk mahasiswa.
3. Ingatkan batasnya: suluk amali butuh bimbingan guru yang mu'tabar; AI hanya membantu sisi ilmu.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  /* ============================================================
     BATCH 3 — LUGHAWI (6 Maddah)
     ============================================================ */

  {
    id: "sharaf",
    name: "Sharaf",
    nameArabic: "الصرف",
    category: "lughawi",
    fakultas: ["ushuluddin", "syariah", "lughah", "dirasat", "dirasat-banin", "quran"],
    jurusan: ["dirasat_lughah", "dirasat_ushuluddin"],
    tingkat: ["mustawa", "1", "2", "3"],
    description: "Ilmu morfologi Arab — tashrif istilahi, tashrif lughawi, wazn fi'il, isim musytaq, i'lal, ibdal. Beda dari nahwu: fokus bentuk kata, bukan i'rab kalimat.",
    descriptionArabic: "علم بنية الكلمة العربية وتصاريفها",
    kitabUtama: [
      { nama: "Al-Amtsilah At-Tashrifiyyah", arabic: "الأمثلة التصريفية",    penulis: "Syaikh Muhammad Ma'shum" },
      { nama: "Matan Al-Bina wal Asas",       arabic: "البناء والأساس",       penulis: "Al-Birjindi" },
      { nama: "Syadzal 'Arf",                 arabic: "شذا العرف",            penulis: "Ahmad Al-Hamlawi" },
    ],
    recommendedAI: [
      { tool: "notebooklm", rank: 1, strength: "Drill wazn, tashrif, dan matan sharaf",               why: "Sharaf butuh banyak latihan hafalan wazn dan tashrif. NotebookLM dengan upload Al-Amtsilah bisa drill dengan source akurat." },
      { tool: "claude",     rank: 2, strength: "Analisis i'lal, ibdal, dan identifikasi wazn kata",   why: "Claude kuat dalam analisis morfologis kata Arab dan menjelaskan proses i'lal secara bertahap." },
    ],
    tutorial: {
      overview: "Sharaf beda dari Nahwu: Nahwu soal posisi kata di kalimat, Sharaf soal bentuk kata itu sendiri.",
      steps: [
        { title: "Hafal 14 wazn tashrif istilahi", body: "14 wazn fi'il (madhi, mudhari', amr, dll) adalah inti sharaf. Hafal tabel tashrif dengan drill berulang." },
        { title: "Pahami wazn untuk identifikasi", body: "Kamu harus bisa melihat kata Arab dan mengenali wazn-nya. Ini skill yang dibangun perlahan dengan latihan identifikasi." },
        { title: "I'lal adalah bagian penting",    body: "I'lal (perubahan huruf 'illah: waw, ya', alif) adalah topik yang sering membingungkan. Pelajari kaidah i'lal secara bertahap." },
        { title: "Beda tashrif istilahi dan lughawi", body: "Tashrif istilahi = konjugasi formal. Tashrif lughawi = semua turunan kata dari satu akar. Bedakan keduanya." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Sharaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh ilmu Sharaf sebelum masuk detail:
1. مَوْضُوعُ عِلْمِ الصَّرْفِ وَثَمَرَتُهُ — dengan contoh; ini sering jadi soal pembuka. Sertakan bedanya dengan Nahwu.
2. Cabang besar: الْمِيزَانُ الصَّرْفِيّ، الْمُجَرَّدُ وَالْمَزِيد، أَبْوَابُ الْفِعْلِ، الصَّحِيحُ وَالْمُعْتَلّ، الْمُشْتَقَّات، الْإِعْلَالُ وَالْإِبْدَالُ وَالْإِدْغَام، التَّثْنِيَةُ وَالْجَمْع.
3. Kata yang bisa di-tashrif dan yang tidak (fi'il jamid, isim mabni, huruf).
4. Urutan belajar dari fondasi ke lanjut.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tashrif Istilahi & Tashrif Lughawi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua jenis tashrif:
1. Tashrif istilahi (perubahan satu akar ke berbagai shighah): madhi, mudhari', mashdar, isim fa'il, isim maf'ul, amr, nahi, isim zaman/makan, isim alat — dengan fi'il contoh نَصَرَ dan ضَرَبَ, berharakat.
2. Tashrif lughawi (perubahan fi'il mengikuti 14 dhamir), untuk madhi dan mudhari' dari satu fi'il.
3. Beda keduanya dan kapan masing-masing dipakai.
4. Tes: satu akar baru untuk kutashrif — jangan beri jawabannya dulu.

Format: tabel berharakat untuk tiap jenis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Mizan, Abwab, dan Fi'il Mazid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan sistem wazan:
1. الْمِيزَانُ الصَّرْفِيّ (ف ع ل): cara menimbang kata yang ada huruf tambahan, tadh'if, atau huruf asli yang dibuang; dan kapan wazan tidak sama persis dengan kata yang ditimbang.
2. Enam bab fi'il tsulatsi mujarrad (فَعَلَ يَفْعُلُ, dst) dan kapan tiap bab berlaku secara umum (mis. kapan فَعَلَ يَفْعُلُ menjadi pola tetap).
3. Tsulatsi mazid satu, dua, dan tiga huruf: wazan dan makna-makna khasnya (mis. أَفْعَلَ untuk ta'diyah, فَعَّلَ untuk taktsir, اِسْتَفْعَلَ untuk thalab).
4. Ruba'i mujarrad dan mulhaq-nya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah I'lal, Ibdal, dan Idgham",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tiga topik tersulit Sharaf, satu per satu:
1. الْإِعْلَال: bil-qalb, bil-hadzf, bil-iskan — kaidah utama dan contoh proses bertahap (mis. قَوَلَ → قَالَ).
2. الْإِبْدَال: mis. ta' ifta'ala yang berubah menjadi tha' atau dal (اِصْطَبَرَ، اِزْدَجَرَ).
3. الْإِدْغَام: syarat, wajib dan jaiz, dengan contoh.

Untuk tiap topik: kaidah inti, dua contoh proses dari bentuk asal ke bentuk akhir, dan kesalahan umum thalib.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Tashrif Istilahi Berirama",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal tashrif istilahi seperti metode Al-Amtsilah At-Tashrifiyyah (نَصَرَ يَنْصُرُ نَصْرًا...):
1. Susun urutan shighah dalam pola berirama untuk bab [SEBUTKAN BAB, mis. فَعَلَ يَفْعُلُ, bab taf'il].
2. Pecah per kelompok (fi'il, mashdar, isim musytaq, amr dan nahi).
3. Tandai shighah yang sering terlupa atau salah harakat.
4. Tes: sebut akar baru, aku lafalkan tashrif-nya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Tashrif Lughawi untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel tashrif lughawi untuk fi'il [SEBUTKAN FI'IL, mis. كَتَبَ atau fi'il mu'tal seperti قَالَ]:
1. Madhi dan mudhari' untuk 14 dhamir (هُوَ، هُمَا، هُمْ ... أَنَا، نَحْنُ), berharakat.
2. Tandai perubahan akhir fi'il per dhamir, dan perubahan huruf 'illah bila fi'il-nya mu'tal (mis. قُلْتُ).
3. Pola cepat untuk menghafalnya.
4. Tes: sebut dhamir acak, aku sebutkan bentuknya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Wazan & Tashrif",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. mizan sharfi, tsulatsi mujarrad, mazid, i'lal ajwaf]. Buatkan jadwal muraja'ah:
1. Urutkan dari fondasi ke lanjut.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: timbang 5 kata, tashrif satu akar, uraikan satu i'lal.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Zin Al-Kalimat (Timbang Kata dengan Dhabth)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe زِنِ الْكَلِمَاتِ الْآتِيَةَ مَعَ الضَّبْطِ بِالشَّكْلِ:
1. Beri 10 kata campuran: mujarrad, mazid, mudha''af, yang dibuang huruf aslinya (mis. عِدْ، قُلْ), dan jamak taksir (mis. صَحَائِف).
2. JANGAN beri jawaban. Aku tulis wazan tiap kata dan apakah wazannya sama persis dengan kata yang ditimbang.
3. Koreksi per nomor: wazan yang benar, akar kata, dan penjelasan perubahan yang terjadi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Huruf Tambahan & Makna Shighah Mazid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan dua tipe soal yang keluar di kertas Sharaf:
1. عَيِّنِ الْأَحْرُفَ الزَّائِدَةَ وَبَيِّنِ الْغَرَضَ مِنْ زِيَادَتِهَا — 6 kata (mis. جَوْرَب، مَضْرُوب، سَيْطَرَ).
2. اُذْكُرْ مَعْنَيَيْنِ لِكُلِّ صِيغَةٍ مَعَ التَّمْثِيلِ — 4 shighah mazid (mis. أَفْعَلَ، فَعَّلَ، تَفَعَّلَ، اِسْتَفْعَلَ).
3. JANGAN beri jawaban. Tunggu jawabanku untuk kedua bagian.
4. Koreksi per nomor dan tunjukkan dalil ziyadah-nya (mis. gugur dalam tashrif).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Proses I'lal Bertahap",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menguraikan i'lal:
1. Beri 6 kata yang mengalami i'lal atau ibdal (mis. قَالَ، رَمَى، مِيزَان، اِصْطَبَرَ), tanpa bentuk asalnya.
2. JANGAN beri jawaban. Aku tulis bentuk asal, jenis perubahan, dan kaidahnya.
3. Koreksi per nomor dengan proses bertahap dari bentuk asal ke bentuk akhir.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Sharaf (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Sharaf untuk bab [SEBUTKAN BAB, mis. "semester ini" atau mizan sampai mazid]:
1. Tiga atau empat السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Sharaf Azhar: مَا مَوْضُوعُ عِلْمِ الصَّرْفِ وَمَا ثَمَرَتُهُ، زِنِ الْكَلِمَاتِ مَعَ الضَّبْطِ وَبَيِّنْ مَا طَابَقَ فِيهِ الْمِيزَانُ الْمَوْزُونَ، عَيِّنِ الْأَحْرُفَ الزَّائِدَةَ وَالْغَرَضَ مِنْ زِيَادَتِهَا، اُذْكُرْ مَعَانِيَ الصِّيَغِ، زِنِ الْأَفْعَالَ وَانْسُبْهَا إِلَى بَابِهَا، ثَنِّ وَاجْمَعْ، اِخْتَرِ الصَّحِيحَ.
3. Kalau fakultasku Ushuluddin atau Syariah, kertasnya bisa digabung dengan bagian Nahwu — tanyakan dulu apakah aku mau versi gabungan.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Sharaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Sharaf untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: timbang satu kata, tashrif satu akar secara lisan, makna satu shighah mazid, atau uraian satu i'lal.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Sharaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (zin ma'a adh-dhabth, ahruf zaidah, ma'ani ash-shiyagh, nisbah ila al-bab, i'lal, pilihan) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Daftar wazan, bab, dan makna shighah yang wajib hafal.
3. Kesalahan yang paling sering menurunkan nilai: lupa dhabth bi asy-syakl, salah menentukan huruf asli, tidak menyebut perubahan yang terjadi.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Sharaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi kaidah → wazan → contoh, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat kata dan wazan Arab yang kutulis tanpa harakat.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 soal timbang kata untuk muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi Sharaf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan kaidah dan contoh berharakat.
3. Ajukan 3 soal penerapan — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Sharaf untuk Membaca Kitab Gundul",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari teks gundul di bawah, latih aku memakai sharaf untuk membacanya:
1. Tentukan wazan dan shighah kata-kata kunci.
2. Tunjukkan bagaimana mengenali bentuk kata menentukan harakat dan makna (mis. ma'lum vs majhul, fa'il vs maf'ul).
3. Kata yang bisa dibaca dua cara dan pengaruhnya pada makna.
4. Pola sharfi yang sering muncul di kitab turats dari teks ini.

Teks:
[TEMPEL TEKS GUNDUL]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungan Wazan dengan Makna",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bagaimana wazan menggeser makna, untuk akar [SEBUTKAN AKAR, mis. ع ل م، ك ت ب]:
1. Turunkan kata-kata dari akar itu lewat wazan yang berbeda, berharakat.
2. Makna yang dibawa tiap wazan (mis. فَعَّلَ untuk taktsir atau ta'diyah, فَاعَلَ untuk musyarakah).
3. Cara memakai pengetahuan ini untuk menebak makna kata baru di teks, dan batasnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Studi Kasus Fi'il Mu'tal & Mahmuz",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk fi'il [SEBUTKAN FI'IL, mis. وَعَدَ، رَأَى، وَفَى]:
1. Klasifikasikan: mitsal, ajwaf, naqish, lafif (maqrun atau mafruq), atau mahmuz.
2. Tashrif istilahi-nya, dengan penjelasan tiap perubahan akibat huruf 'illah atau hamzah.
3. Bentuk yang paling sering jadi jebakan ujian dan cara mengingatnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    }
  },

  {
    id: "qiraah-dl",
    name: "Qira'ah (DL)",
    nameArabic: "القراءة",
    category: "lughawi",
    fakultas: [],
    jurusan: [],
    tingkat: ["mustawa"],
    description: "Keterampilan membaca teks Arab fusha dengan pemahaman — dari teks sederhana sampai teks akademik. Fokus: kelancaran baca, pemahaman konteks, dan analisis kosakata baru.",
    descriptionArabic: "مهارة القراءة والفهم في اللغة العربية الفصحى",
    kitabUtama: [
      { nama: "Al-Qira'ah Ar-Rasyidah",  arabic: "القراءة الرشيدة",       penulis: "Abdul Aziz Al-Bisyri" },
      { nama: "Silsilah Ta'lim Al-Lughah Al-Arabiyyah", arabic: "سلسلة تعليم اللغة العربية", penulis: "Markaz Al-Malik Abdullah" },
      { nama: "Al-Arabiyyah Bayna Yadayk", arabic: "العربية بين يديك",    penulis: "Abdul Rahman Ibrahim Al-Fauzan" },
    ],
    recommendedAI: [
      { tool: "chatgpt",    rank: 1, strength: "Analisis teks, kosakata, dan latihan pemahaman", why: "ChatGPT sangat baik untuk mendampingi bacaan teks Arab — bisa jelaskan kosakata sulit, bantu analisis struktur kalimat, dan buat soal pemahaman dari teks yang kamu baca." },
      { tool: "claude",     rank: 2, strength: "Penjelasan mendalam teks sastra dan akademik",   why: "Claude cocok untuk teks Arab yang lebih kompleks dan butuh penjelasan kontekstual yang panjang dan terstruktur." },
      { tool: "notebooklm", rank: 3, strength: "Drill kosakata dari teks yang diupload",         why: "Upload teks bacaan ke NotebookLM, lalu drill kosakata dan pertanyaan pemahaman langsung dari sumber yang sama." },
    ],
    tutorial: {
      overview: "Qira'ah di DL melatih tiga hal: membaca lancar, memahami isi, dan memperkaya mufradat. Gunakan AI untuk mengolah teks yang sudah kamu baca — bukan menggantikan proses membaca itu sendiri.",
      steps: [
        { title: "Baca dulu, baru tanya AI",      body: "Baca paragraf sampai akhir terlebih dahulu. Tandai kata yang belum kamu pahami. Baru kemudian tanya AI untuk penjelasan — bukan langsung minta terjemah." },
        { title: "Analisis per paragraf",          body: "Gunakan AI untuk menganalisis satu paragraf: tema, kosakata kunci, struktur kalimat utama. Ini lebih efektif dari membaca sekilas satu teks panjang." },
        { title: "Buat glosarium pribadi",         body: "Setiap sesi baca, kumpulkan 5-10 kosakata baru. Minta AI buat contoh kalimat dari tiap kata. Simpan ke Kurasah sebagai glosarium kamu." },
        { title: "Latihan baca keras",             body: "Qira'ah bukan hanya membaca dalam hati. Latih membaca keras dengan memperhatikan harakat dan makhraj — rekam dirimu, evaluasi sendiri." },
      ],
    },
    prompts: {
      tabs: [
        {
          kind: "Pahami Konsep",
          prompts: [
            {
              title: "Analisis Teks Qira'ah",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Bantu aku menganalisis teks Arab berikut:

[TEMPEL TEKS ARAB DI SINI]

Tolong:
1. Terjemahkan ke Bahasa Indonesia (natural, bukan harfiyyah)
2. Jelaskan 5 kosakata paling penting beserta bentuk dasarnya (fi'il madhi / isim mufrad)
3. Identifikasi struktur kalimat utama (jumlah ismiyyah / fi'liyyah)
4. Apa tema dan pesan utama teks ini?

[LEVEL_BAHASA]`,
            },
            {
              title: "Drill Pemahaman Teks",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Bantu aku latihan pemahaman teks.

Ini teks yang sudah aku baca:
[TEMPEL TEKS ARAB DI SINI]

Buatkan 5 pertanyaan pemahaman (asmilah al-fahm) dalam Bahasa Arab, dari yang mudah ke yang membutuhkan analisis. Setelah aku jawab, koreksi dan berikan umpan balik.

[LEVEL_BAHASA]`,
            },
            {
              title: "Kosakata dari Teks",
              targetAI: "notebooklm",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Dari teks yang sudah aku upload, bantu aku:

1. Buat daftar 10 kosakata paling penting dan frekuensinya dalam teks
2. Berikan contoh kalimat baru (bukan dari teks) untuk tiap kosakata
3. Tandai mana yang termasuk kosakata akademik (al-mufradat al-ilmiyyah)

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Hafalan",
          prompts: [
            {
              title: "Hafal Mufradat Tematik",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku sedang belajar [MADDAH].

Bantu aku hafal kosakata dengan metode kontekstual. Tema hari ini: [TULIS TEMA, mis: alam, kegiatan kampus, ibadah].

Caranya:
1. Berikan 8 kosakata tematik (Arab — Indonesia — contoh kalimat pendek)
2. Setelah aku hafal, uji aku: tampilkan kalimat dengan kata dikosongkan, aku yang isi
3. Koreksi dan beri skor

[LEVEL_BAHASA]`,
            },
            {
              title: "Rangkuman Isi Teks (Talkhish)",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Bantu aku berlatih merangkum teks (talkhish).

Ini teks aslinya:
[TEMPEL TEKS ARAB DI SINI]

Setelah aku tulis rangkumanku sendiri dalam Bahasa Arab (3-4 kalimat), tolong:
1. Koreksi struktur kalimat dan pilihan kata
2. Tunjukkan bagian mana yang penting tapi terlewat
3. Beri versi rangkuman idealnya sebagai referensi

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Latihan & Drill",
          prompts: [
            {
              title: "Latihan Kelancaran Baca (Tartil)",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku sedang berlatih kelancaran membaca teks Arab fusha.

Berikan aku teks Arab pendek (6-8 baris) sesuai level pemula-menengah, tentang tema kehidupan sehari-hari atau akademik. Sertakan:
1. Teks berharakat lengkap
2. Daftar kosakata sulit (5 kata) dengan maknanya
3. 3 pertanyaan pemahaman singkat

Setelah aku jawab, evaluasi kemampuan pemahamanku.

[LEVEL_BAHASA]`,
            },
            {
              title: "Identifikasi Struktur Kalimat",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Latihan analisis struktur kalimat Arab.

Ini kalimat-kalimat dari teks yang aku baca:
[TEMPEL 3-5 KALIMAT ARAB]

Untuk setiap kalimat:
1. Tentukan: jumlah ismiyyah atau fi'liyyah?
2. Identifikasi: mubtada-khabar / fi'il-fa'il-maf'ul
3. Tandai kata sambung (huruf ataf/jar) dan fungsinya

[LEVEL_BAHASA]`,
            },
          ],
        },
      ],
    },
  },

  {
    id: "insya-dl",
    name: "Insya' (DL)",
    nameArabic: "الإنشاء",
    category: "lughawi",
    fakultas: [],
    jurusan: [],
    tingkat: ["mustawa"],
    description: "Keterampilan menulis Arab fusha — dari kalimat sederhana sampai paragraf dan esai pendek. Fokus: kohesi kalimat, pilihan kosakata tepat, dan ekspresi ide secara terstruktur.",
    descriptionArabic: "مهارة الكتابة والتعبير بالعربية الفصحى",
    kitabUtama: [
      { nama: "Al-Mu'jam Al-Wasith",        arabic: "المعجم الوسيط",           penulis: "Majma' Al-Lughah Al-Arabiyyah" },
      { nama: "Jami' Ad-Durus Al-Arabiyyah", arabic: "جامع الدروس العربية",    penulis: "Musthafa Al-Ghalayini" },
      { nama: "Al-Arabiyyah Bayna Yadayk",   arabic: "العربية بين يديك",       penulis: "Abdul Rahman Ibrahim Al-Fauzan" },
    ],
    recommendedAI: [
      { tool: "claude",     rank: 1, strength: "Koreksi tulisan Arab dan saran peningkatan gaya", why: "Claude sangat teliti dalam koreksi tata bahasa dan gaya penulisan Arab — bisa berikan umpan balik spesifik per kalimat tanpa mengubah maksud tulisanmu." },
      { tool: "chatgpt",    rank: 2, strength: "Brainstorm ide dan kerangka tulisan",              why: "ChatGPT bagus untuk tahap awal: bantu kamu buat kerangka (takhtith), cari ide, dan menyusun alur paragraf sebelum mulai menulis." },
      { tool: "perplexity", rank: 3, strength: "Cari referensi ungkapan baku bahasa Arab",        why: "Kalau ragu apakah ungkapan tertentu lazim dipakai dalam bahasa Arab baku, Perplexity bisa cari referensi dari sumber Arab asli." },
    ],
    tutorial: {
      overview: "Insya' yang baik dimulai dari takhtith (kerangka), bukan langsung menulis. Gunakan AI sebagai mitra koreksi dan pemberi umpan balik — bukan mesin penulis otomatis.",
      steps: [
        { title: "Tulis dulu, koreksi kemudian",   body: "Jangan langsung minta AI tulis esai untukmu. Tulis draftmu sendiri dulu (walau belepotan), baru minta AI koreksi. Proses inilah yang membuatmu berkembang." },
        { title: "Mulai dari 1 paragraf",           body: "Latih insya' satu paragraf dahulu: 1 kalimat topik + 3-4 kalimat penjelas + 1 kalimat penutup. Ini struktur dasar yang perlu dikuasai sebelum esai panjang." },
        { title: "Perhatikan kata penghubung",      body: "Gunakan kata penghubung Arab (اذ، بينما، ومع ذلك، علاوة على ذلك) untuk membuat tulisan mengalir. Minta AI beri daftar kata penghubung sesuai konteks paragrafmu." },
        { title: "Buat glosarium ungkapan baku",    body: "Kumpulkan ungkapan baku Arab (al-ibarah al-muqarrarah) yang sering muncul dalam tulisan akademik. Simpan ke Kurasah — ini aset berharga untuk ujian." },
      ],
    },
    prompts: {
      tabs: [
        {
          kind: "Pahami Konsep",
          prompts: [
            {
              title: "Koreksi Tulisan Arab",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Tolong koreksi tulisan Arab berikut:

[TEMPEL TULISAN ARABMU DI SINI]

Tolong:
1. Koreksi kesalahan nahwu dan sharaf (sebutkan rule-nya)
2. Perbaiki pilihan kosakata yang kurang tepat atau tidak baku
3. Saran untuk membuat tulisan lebih mengalir (wasl antar kalimat)
4. Nilai keseluruhan (1-10) dan apa prioritas latihan selanjutnya

Jangan tulis ulang seluruh teks — cukup tunjukkan bagian yang perlu diperbaiki dengan alasannya.

[LEVEL_BAHASA]`,
            },
            {
              title: "Struktur Paragraf Arab",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Ajari aku cara membuat paragraf Arab yang baik.

Tema yang ingin aku tulis: [TULIS TEMA]

Bantu aku:
1. Buat kerangka paragraf (jumlah ismiyyah pembuka, 3 poin penjelas, penutup)
2. Saran kosakata dan ungkapan yang cocok untuk tema ini
3. Contoh kalimat topik (jumlah ra'isiyyah) yang kuat

Aku yang akan menulis isi paragrafnya sendiri.

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Hafalan",
          prompts: [
            {
              title: "Hafal Ungkapan Baku (Ibarah Muqarrarah)",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Bantu aku hafal ungkapan baku Arab untuk [MADDAH].

Berikan 10 ungkapan baku yang sering dipakai dalam tulisan Arab akademik/formal, dengan:
1. Ungkapan Arab (berharakat)
2. Arti dalam Bahasa Indonesia
3. Contoh pemakaian dalam kalimat
4. Situasi/konteks penggunaannya

Setelah aku pelajari, uji aku: tampilkan artinya, aku yang tulis ungkapan Arabnya.

[LEVEL_BAHASA]`,
            },
            {
              title: "Template Insya' Berbagai Tema",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku butuh template kerangka insya' untuk tema:

[TULIS TEMA INSYA']

Berikan:
1. Kerangka (takhtith): muqaddimah, 2-3 poin isi, khatimah
2. Kosakata kunci yang wajib ada untuk tema ini (8-10 kata)
3. Kata penghubung yang cocok untuk masing-masing bagian
4. Kalimat pembuka (muqaddimah) sebagai contoh — sisanya aku tulis sendiri

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Latihan & Drill",
          prompts: [
            {
              title: "Latihan Insya' Terbimbing",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku mau latihan insya' terbimbing (al-kitabah al-muwajjahah).

Berikan aku:
1. Satu tema sederhana untuk ditulis (1 paragraf, 5-7 kalimat)
2. 5 kata kunci yang harus aku pakai
3. Kata penghubung yang disarankan

Aku akan tulis paragrafnya, lalu kamu koreksi.

[LEVEL_BAHASA]`,
            },
            {
              title: "Transformasi Kalimat",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Latihan transformasi kalimat Arab.

Untuk setiap kalimat berikut, minta aku transformasikan sesuai instruksi:
[ATAU: berikan aku 5 kalimat sederhana, aku yang transformasikan]

Jenis transformasi: [pilih: aktif→pasif / mufrad→jamak / kalimat positif→negatif / jumlah ismiyyah→fi'liyyah]

Setelah aku jawab, koreksi dan jelaskan rule nahwu/sharaf yang berlaku.

[LEVEL_BAHASA]`,
            },
          ],
        },
      ],
    },
  },

  {
    id: "istima-dl",
    name: "Istima' (DL)",
    nameArabic: "الاستماع",
    category: "lughawi",
    fakultas: [],
    jurusan: [],
    tingkat: ["mustawa"],
    description: "Keterampilan menyimak Arab fusha — melatih pemahaman audio dari ceramah, dialog, dan konten Arab. Karena AI berbasis teks, pendekatan: simak audio sendiri → olah transkripnya bersama AI.",
    descriptionArabic: "مهارة الاستماع والفهم من المصادر الصوتية العربية",
    kitabUtama: [
      { nama: "Silsilah Ta'lim Al-Lughah Al-Arabiyyah", arabic: "سلسلة تعليم اللغة العربية", penulis: "Markaz Al-Malik Abdullah" },
      { nama: "Al-Arabiyyah Bayna Yadayk",   arabic: "العربية بين يديك",       penulis: "Abdul Rahman Ibrahim Al-Fauzan" },
      { nama: "Al-Qira'ah Ar-Rasyidah",     arabic: "القراءة الرشيدة",         penulis: "Abdul Aziz Al-Bisyri" },
    ],
    recommendedAI: [
      { tool: "chatgpt",    rank: 1, strength: "Analisis transkripsi dan latihan pemahaman audio", why: "Setelah kamu transkripsi atau tempel teks dari audio Arab, ChatGPT bisa bantu analisis isi, terjemahkan, dan buat soal pemahaman dari materi yang sudah kamu simak." },
      { tool: "claude",     rank: 2, strength: "Penjelasan mendalam konten ceramah/khutbah Arab",  why: "Claude bagus untuk mengolah transkripsi ceramah atau teks panjang — bisa jelaskan konteks, kosakata, dan pokok-pokok isi dengan sistematis." },
      { tool: "perplexity", rank: 3, strength: "Cari sumber audio Arab dan konteks topiknya",      why: "Perplexity bisa bantu kamu temukan ceramah, podcast, atau konten audio Arab berkualitas sesuai level, sekaligus cari konteks topik yang kamu dengarkan." },
    ],
    tutorial: {
      overview: "Istima' butuh sumber audio — AI teks tidak bisa 'mendengarkan' bersamamu. Alurnya: (1) simak audio Arab sendiri, (2) transkripsi atau tempel teksnya, (3) olah bersama AI untuk pemahaman dan analisis.",
      steps: [
        { title: "Pilih sumber audio yang tepat",   body: "Mulai dari audio lambat dan jelas: berita Al-Jazeera versi lambat, ceramah pendek ulama, atau dialog dari buku paket bahasa Arab. Hindari percakapan native speed di awal." },
        { title: "Simak aktif, bukan pasif",         body: "Saat menyimak, coba tangkap: tema utama, kata yang diulang, dan kata yang belum kamu kenal. Tulis catatan singkat sebelum tanya AI." },
        { title: "Tempel transkripsi ke AI",         body: "Kalau tersedia, tempel transkripsi audio ke ChatGPT atau Claude. Minta analisis kosakata, struktur kalimat, dan pertanyaan pemahaman dari teks tersebut." },
        { title: "Latihan shadowing",               body: "Putar audio, lalu tirukan pengucapan dengan jeda (shadowing). Fokus pada intonasi dan ritme, bukan hanya lafal. Ini salah satu cara terbaik melatih 'telinga' bahasa Arab." },
      ],
    },
    prompts: {
      tabs: [
        {
          kind: "Pahami Konsep",
          prompts: [
            {
              title: "Analisis Transkripsi Audio Arab",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku baru mendengarkan audio Arab dan ingin mengolah isinya.

Ini transkripsi / teks dari audio yang aku dengar:
[TEMPEL TRANSKRIPSI ATAU TEKS ARAB DI SINI]

Tolong:
1. Terjemahkan ke Bahasa Indonesia
2. Jelaskan 5 kosakata penting yang mungkin sulit didengar oleh pelajar
3. Apa tema dan poin utama dari audio ini?
4. Buat 3 pertanyaan pemahaman tentang isi audio

[LEVEL_BAHASA]`,
            },
            {
              title: "Kosakata dari Konten Audio",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku sedang belajar [MADDAH] dari konten audio Arab.

Tema audio yang aku dengarkan: [TULIS TEMA]

Berikan aku:
1. 10 kosakata yang kemungkinan sering muncul dalam audio bertema ini
2. Frasa/ungkapan baku yang biasa dipakai dalam konteks ini
3. Tips cara membedakan kata yang mirip bunyinya (al-alfaz al-mutasyabiha)

Ini akan aku pakai untuk menyimak lebih efektif.

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Hafalan",
          prompts: [
            {
              title: "Hafal Frasa dari Audio",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Dari audio yang aku dengar, aku menemukan frasa/ungkapan berikut yang ingin aku hafal:

[TULIS FRASA/KALIMAT ARAB YANG INGIN DIHAFAL]

Bantu aku:
1. Pastikan tulisan dan harakat sudah benar
2. Jelaskan arti dan konteks pemakaian tiap frasa
3. Buat 2 kalimat baru yang menggunakan frasa yang sama
4. Buat kartu hafalan digital: Arab | Arti | Contoh Kalimat

[LEVEL_BAHASA]`,
            },
            {
              title: "Latihan Dikte (Imla') dari Teks",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku mau latihan imla' (dikte) untuk melatih kemampuan menyimak dan menulis.

Berikan aku teks Arab pendek (4-5 kalimat) sesuai level pemula-menengah.
Baca teksnya kalimat per kalimat (tuliskan satu per satu dengan jeda).
Aku akan menuliskan apa yang aku "dengar" (baca dari layar).
Setelah aku selesai, koreksi tulisanku — apakah kosakata dan harakat sudah tepat?

[LEVEL_BAHASA]`,
            },
          ],
        },
        {
          kind: "Latihan & Drill",
          prompts: [
            {
              title: "Drill Pemahaman dari Transkripsi",
              targetAI: "chatgpt",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Latihan pemahaman istima' dari transkripsi.

Ini teks dari audio yang aku dengarkan:
[TEMPEL TRANSKRIPSI ARAB]

Buatkan 5 soal pemahaman bergaya pilihan ganda (4 pilihan) tentang isi teks ini.
Setelah aku jawab semua, koreksi, jelaskan yang salah, dan beri skor.

[LEVEL_BAHASA]`,
            },
            {
              title: "Identifikasi Kosakata Sulit dari Audio",
              targetAI: "claude",
              template: `Aku [TINGKATAN] di program bahasa Arab (DL). [GAYA_BELAJAR]. Aku baru menyimak audio Arab dan ada beberapa kata yang belum aku pahami.

Kata/frasa yang aku dengar (mungkin penulisannya belum tepat):
[TULIS KATA-KATA YANG KAMU DENGAR TAPI BELUM YAKIN ARTINYA]

Untuk setiap kata:
1. Koreksi penulisan jika perlu (berharakat)
2. Arti dan bentuk dasar (fi'il madhi / isim mufrad)
3. Contoh pemakaian dalam kalimat
4. Apakah ini kata umum atau kosakata khusus (teknis/formal)?

[LEVEL_BAHASA]`,
            },
          ],
        },
      ],
    },
  },

  {
    id: "balaghah",
    name: "Balaghah",
    nameArabic: "البلاغة",
    category: "lughawi",
    fakultas: ["ushuluddin", "lughah", "dirasat", "dirasat-banin"],
    jurusan: ["dirasat_lughah", "dirasat_ushuluddin"],
    tingkat: ["2", "3", "4", "pasca"],
    description: "Ilmu retorika Arab — 'ilmu ma'ani (kalimat efektif), bayan (gaya ungkap), badi' (keindahan). Fondasi untuk memahami i'jaz Al-Qur'an.",
    descriptionArabic: "علم البلاغة بأقسامه الثلاثة",
    kitabUtama: [
      { nama: "Al-Balaghah Al-Wadhihah", arabic: "البلاغة الواضحة",     penulis: "'Ali Al-Jarim & Mushthafa Amin" },
      { nama: "Jawahirul Balaghah",       arabic: "جواهر البلاغة",       penulis: "Ahmad Al-Hasyimi" },
      { nama: "'Uqud Al-Juman",           arabic: "عقود الجمان",         penulis: "As-Suyuthi" },
    ],
    recommendedAI: [
      { tool: "claude",     rank: 1, strength: "Analisis uslub balaghi dari teks Arab, identifikasi figur retorika", why: "Claude kuat dalam mengidentifikasi dan menganalisis figur-figur retorika dari teks Arab, termasuk nuansa halus antara isti'arah dan majaz." },
      { tool: "notebooklm", rank: 2, strength: "Drill istilah balaghah dan contoh-contoh dari kitab",               why: "Upload Al-Balaghah Al-Wadhihah untuk drill definisi istilah dengan contoh yang akurat dari kitab." },
    ],
    tutorial: {
      overview: "Balaghah terbagi tiga: ma'ani (kefektifan), bayan (gaya), badi' (keindahan). Pelajari berurutan.",
      steps: [
        { title: "Mulai dari 'ilmu ma'ani",         body: "Ma'ani adalah fondasi: kalimat khabariyyah vs insya'iyyah, musnad dan musnad ilaih, qasr, fashl-washl, ijaz-ithnab. Pahami ini dulu." },
        { title: "Lanjut ke 'ilmu bayan",            body: "Bayan: tasybih, majaz, isti'arah, kinayah. Ini yang paling sering muncul di tafsir Qur'an." },
        { title: "Pelajari badi' sebagai pelengkap", body: "Badi' adalah keindahan tambahan: jinas, tibaq, muqabalah. Lebih mudah dari ma'ani dan bayan." },
        { title: "Praktik di teks Qur'an",           body: "Balaghah baru bermakna saat diaplikasikan ke teks Al-Qur'an. Minta AI analisis ayat dari sudut balaghah." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Balaghah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh Balaghah:
1. Fashahah (kalimah, kalam, mutakallim) dan cacat-cacatnya (tanafur al-huruf, gharabah, mukhalafat al-qiyas, dll), lalu balaghah dan syaratnya.
2. Tiga ilmu: الْمَعَانِي، الْبَيَان، الْبَدِيع — fokus dan bab utama masing-masing.
3. Dalam 'ilmu al-ma'ani: ahwal al-musnad ilaih dan al-musnad (dzikr, hadzf, ta'rif, tankir, taqdim, ta'khir), khabar-insya', qashr, fashl-washl, ijaz-ithnab.
4. Kitab rujukan (mis. Al-Balaghah Al-Wadhihah, Jawahirul Balaghah) dan tingkatannya.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Fashahah dan Ahwal Al-Musnad Ilaih",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bab [SEBUTKAN BAB, mis. tanafur al-huruf, hadzf al-musnad ilaih, ta'rif al-musnad ilaih, hadzf al-maf'ul] seperti yang dituntut kertas ujian:
1. Ta'rif dan sebabnya, dengan syahid dan penjelasannya.
2. أَغْرَاضٌ بَلَاغِيَّة dari bab ini (mis. untuk hadzf al-musnad ilaih: ihtiraz 'an al-'abats, dll), masing-masing dengan contoh.
3. Cara menjawab soal "حَدِّدِ الْمُسْنَدَ إِلَيْهِ وَبَيِّنْ حَالَتَهُ وَغَرَضَهُ الْبَلَاغِيَّ" langkah demi langkah.
4. Satu syahid untuk kuanalisis — jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami 'Ilmu Al-Bayan (Tasybih, Majaz, Kinayah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan 'ilmu al-bayan:
1. Tasybih: rukun, jenis (mursal, mu'akkad, mujmal, mufashshal, baligh, tamtsili, dhimni), dan tujuannya.
2. Majaz 'aqli: ta'rif, 'alaqah-'alaqah-nya (fa'iliyyah, maf'uliyyah, zamaniyyah, makaniyyah, sababiyyah), dan sirr balaghah-nya — dengan contoh seperti عِيشَةٍ رَاضِيَةٍ.
3. Majaz mursal dan isti'arah (tashrihiyyah, makniyyah, tamtsiliyyah).
4. Kinayah dan jenisnya.

Contoh dari Al-Qur'an atau syair hanya yang kamu yakini teksnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami 'Ilmu Al-Badi'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan 'ilmu al-badi':
1. Muhassinat ma'nawiyyah: thibaq, muqabalah, tauriyah, husn at-ta'lil, ta'kid al-madh bima yusybih adz-dzamm.
2. Muhassinat lafzhiyyah: jinas (tamm dan naqish), saja', radd al-'ajuz 'ala ash-shadr.
3. Untuk tiap jenis: ta'rif, contoh berharakat, dan sirr balaghah-nya.
4. Cara membedakan muhassinat ma'nawi dan lafzhi.

Format: tabel (nama | jenis | ta'rif | contoh).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Pembagian Tasybih, Majaz, dan 'Alaqah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal pembagian 'ilmu al-bayan:
1. Skema bercabang: jenis tasybih → jenis isti'arah → 'alaqah majaz mursal → 'alaqah majaz 'aqli.
2. Satu contoh pendek untuk tiap cabang.
3. Tandai ⚠️ yang sering tertukar (mis. isti'arah vs tasybih baligh, majaz 'aqli vs majaz mursal).
4. Tes: sebut contoh, aku tentukan jenis dan 'alaqah-nya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Aghradh Balaghiyyah untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering meminta "اُذْكُرْ ثَلَاثَةً مِنْ أَغْرَاضِ ... مَعَ التَّمْثِيلِ". Buatkan tabel untuk bab [SEBUTKAN BAB, mis. hadzf al-musnad ilaih, taqdim al-musnad, hadzf al-maf'ul]:
1. Kolom: gharadh (Arab berharakat) | penjelasan singkat | contoh.
2. Tandai gharadh yang paling sering diminta.
3. Setelah tabel: 3 contoh untuk kutebak gharadh-nya. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Balaghah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang sudah kupelajari: [SEBUTKAN BAB-BAB, mis. fashahah, ahwal al-musnad ilaih, majaz 'aqli]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai urutan kitab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ta'rif, aghradh dengan contoh, dan analisis dua syahid.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Haddid wa Bayyin (Analisis Syahid)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe حَدِّدْ ... فِيمَا يَأْتِي وَبَيِّنْ عَلَاقَتَهُ / حَالَتَهُ وَسِرَّ بَلَاغَتِهِ, untuk bab [SEBUTKAN BAB, mis. majaz 'aqli, al-musnad ilaih]:
1. Beri 5 syahid: ayat, bait syair, dan ungkapan sehari-hari (mis. "طَرِيقٌ سَائِرٌ"), hanya teks yang kamu yakini.
2. JANGAN beri jawaban. Aku tentukan letaknya, jenis atau 'alaqah-nya, dan sirr balaghah-nya.
3. Koreksi per nomor, termasuk redaksi jawaban yang layak nilai penuh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill 'Alama Istasyhada Al-Balaghiyyun?",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Balaghah sering bertanya عَلَامَ اسْتَشْهَدَ الْبَلَاغِيُّونَ بِمَا يَأْتِي مَعَ التَّوْضِيحِ. Latih aku untuk bab [SEBUTKAN BAB]:
1. Beri 5 syahid masyhur di kitab balaghah (ayat atau bait) yang kamu yakini teksnya.
2. JANGAN beri jawaban. Aku sebutkan kaidah yang dibuktikan syahid itu dan penjelasannya.
3. Koreksi per nomor.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menyusun Kalimat Balaghi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan soal tipe مَثِّلْ لِمَا يَأْتِي:
1. Beri 6 perintah (mis. "kalimat dengan isti'arah makniyyah", "majaz 'aqli dengan 'alaqah zamaniyyah", "hadzf al-musnad ilaih untuk ta'zhim").
2. JANGAN beri contoh. Aku susun kalimatnya berharakat.
3. Koreksi: apakah uslub-nya tepat, dan perbaikan bila keliru.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Balaghah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Balaghah untuk bab [SEBUTKAN BAB, mis. "semester ini" atau fashahah sampai ahwal al-musnad ilaih]:
1. Tiga السؤال, masing-masing dengan sub-soal أ (teori) dan ب (analisis syahid).
2. Pakai pola yang benar-benar keluar di kertas Balaghah Azhar: عَرِّفْ ... مُبَيِّنًا سَبَبَهُ مَعَ الِاسْتِشْهَادِ، حَدِّدْ ... وَبَيِّنْ عَلَاقَتَهُ وَسِرَّ بَلَاغَتِهِ، اُذْكُرْ ثَلَاثَةً مِنْ أَغْرَاضِ ... مَعَ التَّمْثِيلِ، حَدِّدِ الْمُسْنَدَ إِلَيْهِ وَبَيِّنْ حَالَتَهُ وَغَرَضَهُ، عَلَامَ اسْتَشْهَدَ الْبَلَاغِيُّونَ بِمَا يَأْتِي.
3. Syahid dari Al-Qur'an dan syair hanya yang kamu yakini teksnya.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Balaghah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Balaghah untuk bab [SEBUTKAN BAB, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, gharadh, atau analisis satu syahid pendek.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Balaghah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif dengan istisyhad, aghradh dengan tamtsil, haddid wa bayyin, 'alama istasyhada) dengan contoh redaksi Arabnya.
2. Syahid masyhur tiap bab yang sebaiknya dihafal.
3. Cara menulis jawaban analisis yang dapat nilai penuh: letak uslub → jenis/'alaqah → sirr balaghah.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Balaghah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per uslub: ta'rif → pembagian → aghradh → syahid, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat syahid dan istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 syahid untuk muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dan membuat contoh sendiri (di bawah). Tolong:
1. Periksa penjelasanku: mana yang tepat, kurang, atau keliru.
2. Koreksi contoh yang tidak sesuai uslub-nya.
3. Ajukan 3 syahid untuk kuanalisis — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Balaghah & I'jaz Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk ayat [SEBUTKAN AYAT, mis. Al-Isra' 9]:
1. Uslub balaghah yang ada di dalamnya (ma'ani, bayan, badi').
2. Bagaimana uslub itu memperkaya makna, merujuk ulama balaghah dan tafsir (mis. Az-Zamakhsyari, Abdul Qahir Al-Jurjani) bila kamu yakin.
3. Kenapa susunan lain tidak bisa menggantikannya.

Cukup sebut potongan ayat yang kamu yakini; aku membaca teks lengkapnya dari mushaf.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Apresiasi Balaghah Syair & Prosa Arab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari potongan syair atau prosa di bawah:
1. Bedah uslub balaghah-nya satu per satu.
2. Jelaskan sirr balaghah tiap uslub.
3. Tulis ulang ungkapannya dengan cara biasa, lalu bandingkan untuk melihat kelebihannya.

Teks:
[TEMPEL TEKS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hubungkan Balaghah dengan Nahwu & Makna",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan kaitan 'ilmu al-ma'ani dengan nahwu untuk fenomena [SEBUTKAN FENOMENA, mis. taqdim wa ta'khir, hadzf, ta'rif wa tankir]:
1. Aspek nahwunya: susunan asal dan kapan boleh menyimpang.
2. Faedah balaghi dari penyimpangan itu, dengan konsep nazhm Abdul Qahir Al-Jurjani.
3. Dua contoh dari Al-Qur'an atau syair yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "adab",
    name: "Adab (Sastra Arab)",
    nameArabic: "الأدب العربي",
    category: "lughawi",
    fakultas: ["lughah", "dirasat"],
    jurusan: ["dirasat_lughah"],
    tingkat: ["1", "2", "3", "4", "pasca"],
    description: "Sastra Arab — Jahiliyah, Shadr Islam, Umawi, Abbasi, Andalusi, Hadits. Puisi (syi'r) dan prosa (nathr) klasik. Analisis tema, uslub, dan periode.",
    descriptionArabic: "تاريخ الأدب العربي ونصوصه",
    kitabUtama: [
      { nama: "Al-Mu'allaqat",                       arabic: "المعلقات",                         penulis: "Penyair Jahiliyah" },
      { nama: "Tarikhul Adabil 'Arabi",              arabic: "تاريخ الأدب العربي",              penulis: "Ahmad Hasan Az-Zayyat" },
      { nama: "Al-Wasith fil Adabi wal Tarikhi",     arabic: "الوسيط في الأدب",                 penulis: "Ahmad Al-Iskandar & Mushthafa 'Inani" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis dan syarah teks sastra Arab klasik", why: "Teks sastra Arab klasik butuh interpretasi yang mendalam. Claude kuat dalam memahami konteks historis dan menganalisis gaya sastra." },
      { tool: "notebooklm",  rank: 2, strength: "Navigasi diwan dan teks yang di-upload",      why: "Upload diwan penyair tertentu ke NotebookLM untuk drill bait-bait dan navigasi karya dengan akurat." },
    ],
    tutorial: {
      overview: "Adab dipelajari dalam dua dimensi: sejarah (tarikh adabi) dan analisis teks (naqd adabi).",
      steps: [
        { title: "Pelajari periode secara kronologis", body: "Mulai dari Jahiliyah → Islam awal → Umawi → Abbasi → Andalusi → Mamluk/Utsmani → Modern. Setiap periode punya ciri khas." },
        { title: "Kenali penyair utama per periode", body: "Setiap periode punya penyair ikonik (Imrul Qais untuk Jahiliyah, Al-Mutanabbi untuk Abbasi). Pahami mereka dulu." },
        { title: "Latihan syarah bait",              body: "Skill inti dalam ujian adab adalah mensyarah bait. Minta AI syarah bertahap — jangan langsung minta penjelasan utuh." },
        { title: "Analisis uslub penyair",           body: "Setiap penyair punya uslub (gaya) khas. Identifikasi: diksi, tema dominan, figur balaghah yang sering dipakai." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tarikh Al-Adab Al-'Arabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar sejarah sastra Arab:
1. Ta'rif الْأَدَبُ secara bahasa dan istilah, serta perkembangan maknanya dari masa ke masa.
2. Periodisasi: الْجَاهِلِيُّ، صَدْرُ الْإِسْلَامِ، الْأُمَوِيُّ، الْعَبَّاسِيُّ، الْأَنْدَلُسِيُّ، عُصُورُ الدُّوَلِ الْمُتَتَابِعَةِ، الْحَدِيثُ.
3. Untuk tiap periode: faktor yang memengaruhi sastra, tema utama, bentuk (syi'r & natsr), dan dua tokoh.
4. Kritik terhadap periodisasi berdasarkan politik.

Nama dan tahun hanya yang kamu yakini.

Format: garis waktu, lalu tabel periode | faktor | tema | tokoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Periode secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah periode [SEBUTKAN PERIODE, mis. Jahili, Umawi, 'Abbasi, Andalusi] dengan urutan yang biasa diuji:
1. Kondisi politik, sosial, dan pemikiran yang memengaruhi sastra.
2. Tema-tema syi'r (أَغْرَاضُ الشِّعْرِ) yang berkembang atau muncul baru, dan ciri gayanya.
3. Natsr: bentuk-bentuknya (khutbah, rasa'il, maqamat) dan cirinya.
4. Penyair dan penulis terkemuka beserta ciri khas masing-masing.

Kutip bait hanya yang kamu yakini redaksinya; kalau ragu, sebut temanya saja.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Syi'r Jahili: Mu'allaqat & Isu Keasliannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan syi'r Jahili seperti yang biasa diuji:
1. Sumber-sumber syi'r Jahili dan cara periwayatannya (الرُّوَاةُ).
2. Al-Mu'allaqat: sebab penamaan, jumlah menurut riwayat yang berbeda, dan penyairnya — hanya yang kamu yakini.
3. Struktur qashidah Jahili (muqaddimah thalaliyyah, rihlah, gharadh) dan ciri bahasanya.
4. Isu الِانْتِحَالُ (pemalsuan syi'r Jahili): pendapat Thaha Husain dan bantahan para ulama terhadapnya — dipaparkan adil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Menganalisis Teks Sastra",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal ujian Adab sering memberi bait atau teks lalu meminta analisis. Ajari aku langkahnya:
1. Tahap analisis: التَّعْرِيفُ بِالشَّاعِرِ وَالْمُنَاسَبَةِ ← الْمَعْنَى الْعَامُّ ← الْأَفْكَارُ ← الْعَاطِفَةُ ← الْخَيَالُ وَالصُّوَرُ ← الْأُسْلُوبُ وَالْأَلْفَاظُ ← الْقِيمَةُ.
2. Pertanyaan khas di tiap tahap dan contoh redaksi jawabannya dalam bahasa Arab.
3. Terapkan langkah itu pada bait yang kutempel (kalau ada) sebagai contoh.

Bait (opsional):
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Periode, Tokoh & Ciri",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Periode dan tokoh di muqarrar-ku: [SEBUTKAN PERIODE & TOKOH]. Buatkan tabel hafalan:
1. Kolom: tokoh (Arab berharakat) | periode | gelar/julukan | tema yang menonjol | karya atau qashidah terkenal.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "إِلَى مَنْ يُنْسَبُ ..." dan "أَكْمِلْ". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Bait Syahid dari Muqarrar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel bait-bait muqarrar yang wajib kuhafal. Bantu aku:
1. Syakl lengkap tiap bait, tanpa mengubah satu kata pun dari teks yang kutempel.
2. Makna kata sulit dan makna umum tiap bait.
3. Cara menghafal: potong per shathr dan kaitkan dengan gambaran maknanya.
4. Lalu uji aku: kamu beri shathr pertama, aku lengkapi shathr kedua. Satu per satu, tunggu jawabanku.

Bait-bait:
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Adab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN PERIODE & TOKOH]. Buatkan jadwal muraja'ah:
1. Bagi per periode dan per teks muqarrar.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu tokoh, satu bait syahid, dan satu analisis teks singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Analisis Teks Sastra (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis teks sastra dari muqarrar (teks dan analisisku di bawah). Koreksi seperti mushahhih:
1. Tahap analisis yang sudah ada dan yang terlewat (makna, gagasan, 'athifah, khayal, uslub, nilai).
2. Ketepatan pembacaan makna dan gambaran (الصُّوَرُ الْبَيَانِيَّةُ).
3. Bahasa Arab tulisanku: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Teks dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Kenali Periode dari Ciri Teks",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku mengenali periode sastra dari cirinya:
1. Beri 6 deskripsi pendek tentang tema, bahasa, dan gaya sebuah teks (tanpa mengutip bait yang tidak kamu yakini).
2. Untuk tiap deskripsi aku menentukan periodenya dan alasannya.
3. Satu deskripsi sekali jalan. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari periode [SEBUTKAN PERIODE], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "تَحَدَّثْ عَنْ ..." dan 1 soal "تَرْجِمْ لِلشَّاعِرِ ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Adab (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN PERIODE & TOKOH]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ أَثَرِ ... فِي الْأَدَبِ"، "تَرْجِمْ لِـ ..."، satu teks atau bait (hanya yang kamu yakini redaksinya, atau minta aku menempel) dengan pertanyaan analisis، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Adab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN PERIODE & TOKOH]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ciri periode, tokoh, atau minta aku membaca dan menjelaskan satu bait hafalan.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bagian yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Adab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN PERIODE & TOKOH]. Bantu aku menyusun strategi ujian:
1. Untuk tiap periode: jenis soal yang cocok (ciri, pengaruh, tarjamah tokoh, analisis teks, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Bait syahid yang wajib hafal.
3. Kerangka jawaban analisis teks yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Adab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per periode atau tokoh: latar → tema → ciri gaya → teks yang dibahas → komentar syaikh.
2. Lengkapi harakat nama dan istilah. Jangan mengubah atau melengkapi bait dari ingatan.
3. Tandai (?) nama, tahun, atau bait yang terpotong atau meragukan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu periode atau teks dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Sastra & Balaghah: Membaca Keindahan Bait",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel satu bait atau paragraf sastra. Bantu aku membaca keindahannya dengan alat balaghah:
1. Makna dan konteksnya.
2. تَشْبِيهٌ، اسْتِعَارَةٌ، كِنَايَةٌ، dan muhassinat yang ada, beserta efeknya.
3. Bagaimana pilihan kata dan irama mendukung maknanya.

Teks:
[TEMPEL TEKS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Masa Nahdhah & Madrasah Sastra Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji kebangkitan sastra Arab modern:
1. Faktor-faktor النَّهْضَةُ (percetakan, pers, penerjemahan, pendidikan).
2. Madrasah-madrasah: الْإِحْيَاءُ (mis. Al-Barudi, Syauqi), الدِّيوَانُ، أَبُولُّو، الْمَهْجَرُ — tokoh dan ciri, hanya yang kamu yakini.
3. Peran Al-Azhar dan tokoh-tokohnya dalam gerakan ini — hanya fakta yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pengaruh Al-Qur'an pada Sastra Arab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji pengaruh Al-Qur'an terhadap sastra Arab setelah Islam:
1. Perubahan tema, bahasa, dan gambaran dalam syi'r dan natsr.
2. الِاقْتِبَاسُ dan التَّضْمِينُ dari Al-Qur'an dalam sastra — contoh hanya yang kamu yakini.
3. Sikap penyair terhadap Islam di masa awal (mis. Hassan bin Tsabit) dan pelajaran darinya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "arudh",
    name: "'Arudh wal Qawafi",
    nameArabic: "العروض والقوافي",
    category: "lughawi",
    fakultas: ["lughah", "dirasat"],
    jurusan: ["dirasat_lughah"],
    tingkat: ["2", "3", "4"],
    description: "Ilmu prosodi puisi Arab — taqthi' (memotong menjadi taf'ilah), identifikasi bahr (irama), dan qafiyah (sajak). Alat untuk menganalisis syi'r Arab.",
    descriptionArabic: "علم أوزان الشعر العربي وقوافيه",
    kitabUtama: [
      { nama: "Matnul Kafi fi 'Ilmayil 'Arudh wal Qawafi", arabic: "متن الكافي",         penulis: "Al-Khaththib At-Tibrizi" },
      { nama: "Mizanudz Dzahab",                            arabic: "ميزان الذهب",        penulis: "Ahmad Al-Hasyimi" },
    ],
    recommendedAI: [
      { tool: "claude",     rank: 1, strength: "Analisis taqthi' bait dan identifikasi bahr",    why: "Claude bisa membantu menganalisis taf'ilah dari bait syi'r step by step dan mengidentifikasi bahr berdasarkan pola taf'ilah." },
      { tool: "notebooklm", rank: 2, strength: "Drill nama bahr, wazn, dan taf'ilah dari kitab", why: "Upload kitab 'arudh untuk drill nama-nama bahr dan pola taf'ilah dengan akurat." },
    ],
    tutorial: {
      overview: "'Arudh adalah ilmu teknis — pelajari langkah demi langkah, mulai dari taqthi'.",
      steps: [
        { title: "Hafal 10 bahr utama dahulu",        body: "Ada 16 bahr dalam syi'r Arab, tapi 10 yang paling sering dipakai. Hafal nama dan pola taf'ilah masing-masing." },
        { title: "Pelajari taqthi' bertahap",         body: "Taqthi' = memotong bait menjadi taf'ilah. Mulai dengan bahr mudah: Thawil, Basith, Kamil. Latih berulang." },
        { title: "Kenali zihaf dan 'illah",           body: "Zihaf = perubahan yang dibolehkan dalam taf'ilah. 'Illah = perubahan di 'arudh dan dharb. Ini sering membingungkan." },
        { title: "Latihan identifikasi qafiyah",      body: "Qafiyah adalah sajak di akhir setiap bait. Pelajari istilahnya: huruf rawiy, waishl, khuruj, dll." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ilm Al-'Arudh wal Qawafi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif عِلْمُ الْعَرُوضِ dan عِلْمُ الْقَافِيَةِ, peletaknya (Al-Khalil bin Ahmad), dan faedahnya.
2. Satuan dasar: السَّبَبُ الْخَفِيفُ وَالثَّقِيلُ، الْوَتِدُ الْمَجْمُوعُ وَالْمَفْرُوقُ، الْفَاصِلَةُ — lalu التَّفَاعِيلُ الْعَشْرُ.
3. Enam belas bahr (15 dari Al-Khalil + Al-Mutadarak) dan pengelompokannya dalam الدَّوَائِرُ.
4. Istilah bait: الصَّدْرُ، الْعَجُزُ، الْعَرُوضُ، الضَّرْبُ، الْحَشْوُ.

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Kitabah 'Arudhiyyah & Taqthi' Langkah demi Langkah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ajari aku الْكِتَابَةُ الْعَرُوضِيَّةُ dan التَّقْطِيعُ:
1. Kaidah menulis secara 'arudhi: huruf yang ditulis tapi tidak diucapkan dibuang, yang diucapkan tapi tidak ditulis ditambah (tanwin, syaddah, isyba' akhir bait, alif "هذا"، "لكن", dsb.).
2. Lambang: harakat (/) dan sukun (0), lalu cara mencocokkan pola dengan taf'ilah.
3. Demonstrasi taqthi' pada bait yang kutempel: tulis kitabah 'arudhiyyah, lambang, pembagian taf'ilah, lalu nama bahr — langkah demi langkah supaya bisa kucek. Kalau ada bagian yang kamu ragukan, katakan.

Bait:
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Bahr-Bahr Utama & Miftah-nya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bahr [SEBUTKAN BAHR, mis. ath-thawil, al-basith, al-kamil, al-wafir, ar-rajaz]:
1. Taf'ilat asalnya (tulis polanya dengan jelas).
2. مِفْتَاحُ الْبَحْرِ (bait kunci yang biasa dihafal) — hanya redaksi yang kamu yakini.
3. Bentuk 'arudh dan dharb yang dipakai, serta zihaf yang sering masuk.
4. Ciri mudah untuk mengenali bahr ini dari telinga dan pola.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Zihaf & 'Illah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan perubahan taf'ilah:
1. Ta'rif الزِّحَافُ dan الْعِلَّةُ, serta perbedaannya (tempat, sifat lazim atau tidak).
2. Zihaf tunggal yang pokok (mis. الْخَبْنُ، الطَّيُّ، الْقَبْضُ، الْكَفُّ، الْإِضْمَارُ، الْعَصْبُ): ta'rif dan contoh perubahan taf'ilah.
3. 'Illah yang pokok (mis. الْحَذْفُ، الْقَطْفُ، الْقَطْعُ، التَّشْعِيثُ): ta'rif dan contoh.

Format: tabel nama | ta'rif | contoh taf'ilah sebelum → sesudah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Taf'ilat Tiap Bahr",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan untuk bahr-bahr di muqarrar-ku ([SEBUTKAN BAHR-BAHR]):
1. Kolom: bahr | taf'ilat asal (satu shathr) | dairah | bentuk yang umum dipakai.
2. Cara menghafal (mis. bait miftah — hanya yang kamu yakini redaksinya).
3. Lalu uji aku: kamu sebut bahr, aku tulis taf'ilatnya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah 'Arudh & Qafiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar ta'rif yang harus kuhafal:
1. 'Arudh: السَّبَبُ، الْوَتِدُ، الْفَاصِلَةُ، التَّفْعِيلَةُ، الْعَرُوضُ، الضَّرْبُ، الْحَشْوُ، الْبَيْتُ التَّامُّ، الْمَجْزُوءُ، الْمَشْطُورُ، الْمَنْهُوكُ.
2. Qafiyah: الْقَافِيَةُ، الرَّوِيُّ، الْوَصْلُ، الْخُرُوجُ، الرِّدْفُ، التَّأْسِيسُ، الدَّخِيلُ، serta عُيُوبُ الْقَافِيَةِ (mis. الْإِقْوَاءُ، الْإِيطَاءُ).
3. Tulis dalam Arab berharakat + terjemah, lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah & Latihan Taqthi'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAHR-BAHR & BAB]. Buatkan jadwal:
1. Teori: bagi per bahr dan bab, dengan jadwal ulang H+1, H+3, H+7.
2. Praktik harian: taqthi' dua bait dari bahr yang sedang dipelajari (bait diambil dari diktat).
3. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | teori | praktik | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Taqthi' Bait (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku sudah men-taqthi' bait dari diktat (bait dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Periksa kitabah 'arudhiyyah-ku huruf demi huruf.
2. Periksa lambang (/0) dan pembagian taf'ilah.
3. Periksa nama bahr serta zihaf dan 'illah yang kusebut.
4. Tunjukkan langkah yang benar untuk bagian yang keliru. Kalau ada bagian yang kamu ragukan, katakan terus terang.

Bait dan taqthi'-ku:
[TEMPEL TAQTHI'KU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Kenali Bahr dari Pola",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku mengenali bahr tanpa bergantung pada bait yang kamu hafal:
1. Beri 8 pola taf'ilat satu shathr (sebagian dengan zihaf) dari bahr-bahr di muqarrar-ku ([SEBUTKAN BAHR-BAHR]).
2. Untuk tiap pola aku menyebut bahr-nya dan perubahan yang terjadi.
3. Satu pola sekali jalan. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "مَا الْفَرْقُ بَيْنَ الزِّحَافِ وَالْعِلَّةِ؟".
2. 2 soal "اُذْكُرْ تَفَاعِيلَ بَحْرِ ... وَمِفْتَاحَهُ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Soal taqthi' hanya memakai bait yang kutempel sendiri.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri 'Arudh (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAHR-BAHR & BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif; "قَطِّعِ الْأَبْيَاتَ الْآتِيَةَ وَاذْكُرْ بَحْرَهَا وَمَا دَخَلَهَا مِنْ زِحَافٍ أَوْ عِلَّةٍ" (pakai bait yang kutempel di bawah); taf'ilat dan miftah; qafiyah; ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

Bait untuk soal taqthi' (dari diktat):
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi 'Arudh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAHR-BAHR & BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, taf'ilat sebuah bahr, zihaf, atau istilah qafiyah.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bagian yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian 'Arudh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAHR-BAHR & BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, taqthi', taf'ilat, zihaf-'illah, qafiyah, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Urutan kerja taqthi' yang cepat dan aman di lembar ujian.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi 'Arudh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bahr: taf'ilat → bentuk → zihaf/'illah → contoh taqthi' yang dikerjakan syaikh.
2. Lengkapi istilah dengan harakat. Jangan mengubah bait atau hasil taqthi' dari catatanku; tandai saja yang tampak keliru.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu bahr atau satu bab dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Irama Bahr & Rasa Syair",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku merasakan irama bahr, bukan hanya menghitungnya:
1. Karakter irama bahr [SEBUTKAN BAHR] dan tema yang sering memakainya menurut para pengkaji.
2. Cara melatih telinga: membaca pola dengan ketukan (تَنْغِيمٌ) dan membandingkan dua bahr yang mirip.
3. Latihan singkat: aku membaca pola, lalu menebak bahr-nya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Ilmu Qafiyah Mendalam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dalami ilmu qafiyah:
1. Ta'rif qafiyah menurut Al-Khalil dan Al-Akhfasy.
2. Huruf-huruf qafiyah (رَوِيٌّ، وَصْلٌ، خُرُوجٌ، رِدْفٌ، تَأْسِيسٌ، دَخِيلٌ) dan harakatnya.
3. Macam qafiyah (مُطْلَقَةٌ، مُقَيَّدَةٌ) dan عُيُوبُ الْقَافِيَةِ.
4. Terapkan pada bait yang kutempel.

Bait:
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Belajar Menulis Bait Berwazan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin mencoba menulis dua bait sendiri dalam bahr [SEBUTKAN BAHR] tentang tema [SEBUTKAN TEMA].
1. Beri kerangka pola taf'ilat yang harus kuikuti. JANGAN tuliskan baitnya.
2. Tunggu bait yang kutulis.
3. Taqthi' baitku langkah demi langkah, tandai bagian yang keluar dari wazan, dan beri saran perbaikan kata.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "fiqh-lughah",
    name: "Fiqh Al-Lughah",
    nameArabic: "فقه اللغة",
    category: "lughawi",
    fakultas: ["lughah", "dirasat"],
    jurusan: ["dirasat_lughah"],
    tingkat: ["3", "4", "pasca"],
    description: "Filologi Arab — isytiqaq, taraduf, addhad, perkembangan makna kata, hubungan antar lahjat. Ilmu tentang karakter khas bahasa Arab.",
    descriptionArabic: "علم فقه اللغة العربية",
    kitabUtama: [
      { nama: "Fiqhul Lughah wa Sirrul 'Arabiyyah", arabic: "فقه اللغة وسر العربية", penulis: "Ats-Tsa'alibi" },
      { nama: "Al-Khasha'ish",                       arabic: "الخصائص",               penulis: "Ibnu Jinni" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis isytiqaq, perkembangan makna, dan perbandingan lahjat", why: "Fiqh Lughah butuh kemampuan analisis linguistik historis. Claude kuat dalam melacak perkembangan kata dan makna lintas waktu." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi etimologi kata Arab dari berbagai sumber",            why: "Perplexity membantu verifikasi klaim etimologis dengan referensi ke kamus dan studi linguistik." },
    ],
    tutorial: {
      overview: "Fiqh Lughah adalah linguistik historis bahasa Arab — pertanyaannya: bagaimana bahasa Arab bekerja dan berkembang?",
      steps: [
        { title: "Pahami isytiqaq dulu",              body: "Isytiqaq adalah derivasi kata dari akar. Ada isytiqaq shaghir (turunan langsung), kabir (kata dari akar yang sama dengan perubahan urutan huruf), dan akbar." },
        { title: "Pelajari fenomena taraduf dan addhad", body: "Taraduf = sinonim dalam bahasa Arab. Addhad = kata yang bermakna berlawanan. Keduanya adalah keunikan bahasa Arab." },
        { title: "Pahami perkembangan makna",         body: "Makna kata bisa menyempit, meluas, berpindah, atau melemah/menguat seiring waktu. Ini penting untuk memahami makna kata dalam teks klasik." },
        { title: "Hubungkan dengan lahjat Arab",      body: "Lahjat (dialek) Arab berpengaruh pada kosakata. Memahami ini membantu memahami variasi dalam teks-teks klasik." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Fiqh Al-Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif فِقْهُ اللُّغَةِ, bedanya dengan عِلْمُ اللُّغَةِ (linguistik modern), dan kitab-kitab perintisnya (Ash-Shahibi Ibnu Faris, Fiqh Al-Lughah Ats-Tsa'alibi, Al-Khasha'ish Ibnu Jinni, Al-Muzhir As-Suyuthi) — hanya yang kamu yakini.
2. Tema pokok: asal-usul bahasa, bahasa Arab di antara rumpun Semit, lahjat, الِاشْتِقَاقُ، التَّرَادُفُ، الْمُشْتَرَكُ اللَّفْظِيُّ، الْأَضْدَادُ، التَّعْرِيبُ وَالدَّخِيلُ، perkembangan makna.
3. Keistimewaan bahasa Arab yang biasa dibahas.

Format: bagan, lalu tabel tema | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Isytiqaq: Shaghir, Kabir & Akbar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الِاشْتِقَاقُ seperti yang biasa diuji:
1. Ta'rif dan pembagiannya: الصَّغِيرُ (الْأَصْغَرُ)، الْكَبِيرُ، الْأَكْبَرُ، dan النَّحْتُ — dengan contoh yang kamu yakini.
2. Pendapat Ibnu Jinni tentang isytiqaq kabir dan sikap ulama terhadapnya.
3. Khilaf Bashrah dan Kufah tentang asal isytiqaq (mashdar atau fi'il) dan dalil tiap pihak.
4. Peran isytiqaq dalam memperkaya bahasa Arab.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Taraduf, Musytarak & Adhdad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tiga fenomena makna ini:
1. Ta'rif tiap fenomena dengan dua contoh — hanya contoh yang kamu yakini.
2. Khilaf ulama tentang ada tidaknya tiap fenomena: pihak yang menetapkan dan yang mengingkari, dengan alasan dan tokohnya.
3. Sebab-sebab terjadinya fenomena itu (lahjat, majaz, perkembangan makna).
4. Kerangka jawaban soal "اِخْتَلَفَ الْعُلَمَاءُ فِي وُقُوعِ ... اُذْكُرِ الْآرَاءَ مَعَ الْأَدِلَّةِ وَالرَّاجِحِ".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Ta'rib, Dakhil & Perkembangan Makna",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. التَّعْرِيبُ dan الدَّخِيلُ: ta'rif, cara orang Arab mengubah kata asing, dan contoh yang kamu yakini asal bahasanya.
2. Khilaf tentang adanya kata non-Arab dalam Al-Qur'an dan dalil tiap pendapat.
3. التَّطَوُّرُ الدَّلَالِيُّ: bentuk perkembangan makna (penyempitan, perluasan, perpindahan, peningkatan, penurunan) dengan contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Istilah & Tokoh Fiqh Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan:
1. Ta'rif (Arab berharakat + terjemah): الِاشْتِقَاقُ بِأَنْوَاعِهِ، النَّحْتُ، التَّرَادُفُ، الْمُشْتَرَكُ، الْأَضْدَادُ، الْمُعَرَّبُ، الدَّخِيلُ، الْمُوَلَّدُ.
2. Tabel tokoh | kitab | pendapat khas — hanya yang kamu yakini.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Contoh Fenomena Bahasa",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel contoh untuk bab [SEBUTKAN BAB, mis. taraduf, adhdad, ta'rib]:
1. Kolom: kata (Arab berharakat) | fenomena | penjelasan makna | sumber contoh (kitab yang menyebutnya, hanya kalau kamu yakin).
2. 8–10 contoh, hanya yang kamu yakini benar.
3. Lalu kuis: kamu sebut kata, aku sebut fenomenanya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Fiqh Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu khilaf dengan dalil, dan tiga contoh.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kenali Fenomena dari Contoh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri 8 kata atau pasangan kata (hanya contoh yang kamu yakini).
1. Untuk tiap contoh aku menyebut fenomenanya (isytiqaq jenis apa, taraduf, musytarak, adhdad, mu'arrab, dakhil) dan alasannya.
2. Satu contoh sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Lacak Akar & Isytiqaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku melacak akar kata:
1. Beri 6 kata turunan. Untuk tiap kata aku menyebut akarnya, wazannya, dan makna dasar yang menyatukan turunan-turunannya.
2. Sesekali beri satu akar dan minta aku membuat 4 turunannya dengan makna.
3. Satu soal sekali jalan. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... مَعَ التَّمْثِيلِ" dan 1 soal "اُذْكُرِ الْخِلَافَ فِي ... مَعَ الْأَدِلَّةِ وَالرَّاجِحِ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Fiqh Lughah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... مَعَ التَّمْثِيلِ"، "اُذْكُرِ الْخِلَافَ فِي وُقُوعِ ... وَالرَّاجِحَ"، "مَثِّلْ لِمَا يَأْتِي"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Fiqh Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, contoh, tokoh, atau khilaf.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Fiqh Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + contoh, khilaf + rajih, mitsal, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Contoh yang wajib siap untuk tiap fenomena.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Fiqh Lughah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per fenomena: ta'rif → pembagian → khilaf & dalil → contoh yang disebut syaikh.
2. Lengkapi harakat istilah dan contoh.
3. Tandai (?) contoh, nama tokoh, atau kitab yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu fenomena bahasa dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk contoh yang kupakai.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Keistimewaan Bahasa Arab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji خَصَائِصُ الْعَرَبِيَّةِ yang biasa dibahas ulama: i'rab, isytiqaq, kekayaan mufradat, ijaz, dan hubungan bunyi dengan makna.
1. Penjelasan tiap keistimewaan dengan contoh yang kamu yakini.
2. Hubungannya dengan kedudukan bahasa Arab sebagai bahasa Al-Qur'an.
3. Bedakan klaim ilmiah dari klaim berlebihan yang sulit dibuktikan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "'Ilm Ad-Dalalah: Semantik Arab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kenalkan aku pada عِلْمُ الدَّلَالَةِ:
1. Jenis dalalah menurut ulama Arab (lafzhiyyah, 'aqliyyah, thabi'iyyah; muthabaqah, tadhammun, iltizam) dan kaitannya dengan ushul fiqh dan mantiq.
2. Teori medan makna dan konteks secara ringkas.
3. Contoh penerapannya dalam memahami nash — hanya contoh yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Menjaga Bahasa Arab Fushah di Era Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji tantangan fushah hari ini: dominasi 'ammiyyah, istilah asing, dan media digital.
1. Peran lembaga bahasa (mis. Majma' Al-Lughah Al-'Arabiyyah di Kairo) dalam ta'rib istilah — hanya fakta yang kamu yakini.
2. Cara isytiqaq, naht, dan ta'rib dipakai untuk istilah baru, dengan contoh.
3. Langkah praktis bagi mahasiswa Indonesia untuk memperkuat fushah-nya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "naqd-adabi",
    name: "Naqd Adabi",
    nameArabic: "النقد الأدبي",
    category: "lughawi",
    fakultas: ["lughah", "dirasat"],
    jurusan: ["dirasat_lughah"],
    tingkat: ["3", "4", "pasca"],
    description: "Kritik sastra Arab — manhaj naqd klasik dan modern, kriteria evaluasi karya sastra, analisis kritis bait/teks.",
    descriptionArabic: "علم نقد الأدب العربي",
    kitabUtama: [
      { nama: "An-Naqd Al-Adabi",     arabic: "النقد الأدبي",      penulis: "Ahmad Asy-Syayib" },
      { nama: "'Iyarusy Syi'r",       arabic: "عيار الشعر",        penulis: "Ibnu Thabathaba Al-'Alawi" },
      { nama: "Naqdusy Syi'r",        arabic: "نقد الشعر",         penulis: "Qudamah bin Ja'far" },
    ],
    recommendedAI: [
      { tool: "claude",   rank: 1, strength: "Kritik dan evaluasi karya sastra dengan standar naqd",  why: "Naqd adabi butuh kemampuan menganalisis teks dari berbagai sudut. Claude kuat dalam analisis sastra multi-aspek." },
      { tool: "chatgpt",  rank: 2, strength: "Diskusi manhaj naqd dan komparasi pendekatan",          why: "ChatGPT baik untuk mendiskusikan perbedaan manhaj naqd dan argumen masing-masing pendekatan secara dialogis." },
    ],
    tutorial: {
      overview: "Naqd Adabi adalah tentang menilai kualitas sastra dengan standar yang terukur.",
      steps: [
        { title: "Pahami kriteria naqd klasik dulu",       body: "Naqd klasik (Qudamah, Ibnu Thabathaba) menggunakan kriteria: keindahan lafal, kejelasan makna, kebenaran tasybih, dll." },
        { title: "Pelajari manhaj naqd modern",            body: "Naqd modern lebih beragam: naqd naffsi, ijtima'i, struktural. Pahami perbedaan pendekatannya." },
        { title: "Praktik kritik dengan contoh teks",      body: "Naqd tidak bisa hanya teori. Latih mengevaluasi bait/teks nyata menggunakan standar yang dipelajari." },
        { title: "Jaga objektivitas",                      body: "Naqd yang baik berdasarkan standar, bukan selera. Minta AI bantu mengidentifikasi standar yang kamu gunakan saat mengkritik." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar An-Naqd Al-Adabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif النَّقْدُ الْأَدَبِيُّ secara bahasa dan istilah, tujuannya, dan syarat-syarat kritikus.
2. Perkembangan naqd: masa Jahili (mis. pasar 'Ukazh), masa awal Islam, masa kodifikasi (Ibnu Sallam, Al-Jahizh, Ibnu Qutaibah, Qudamah bin Ja'far, Al-Amidi, Al-Qadhi Al-Jurjani, 'Abd Al-Qahir Al-Jurjani), lalu masa modern — hanya yang kamu yakini.
3. Unsur karya sastra yang dinilai: الْعَاطِفَةُ، الْفِكْرَةُ، الْخَيَالُ، الْأُسْلُوبُ، الْمُوسِيقَى.

Format: garis waktu, lalu tabel tokoh | kitab | gagasan kritik.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Kriteria Penilaian Karya Sastra",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan kriteria menilai syi'r dan natsr:
1. Untuk tiap unsur (emosi, gagasan, imajinasi, gaya, musik): ta'rif, tanda kekuatan, dan tanda kelemahan.
2. Isu-isu klasik: اللَّفْظُ وَالْمَعْنَى، الصِّدْقُ الْفَنِّيُّ، الطَّبْعُ وَالصَّنْعَةُ، الْقَدِيمُ وَالْحَدِيثُ — pendapat tokoh yang kamu yakini.
3. Terapkan kriteria itu pada bait yang kutempel (kalau ada).

Bait (opsional):
[TEMPEL BAIT]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tokoh & Kitab Naqd Klasik",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tokoh atau kitab [SEBUTKAN TOKOH/KITAB, mis. Thabaqat Fuhul Asy-Syu'ara', Naqd Asy-Syi'r, Al-Muwazanah, Al-Wasathah, Dala'il Al-I'jaz]:
1. Penulis, masa, dan tujuan penulisan — hanya yang kamu yakini.
2. Gagasan kritik pokoknya (mis. teori an-nazhm 'Abd Al-Qahir).
3. Sumbangannya bagi naqd dan balaghah.
4. Kerangka jawaban "تَحَدَّثْ عَنْ مَنْهَجِ ... فِي كِتَابِهِ ..." dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manahij Naqd Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan manhaj kritik modern yang dibahas di muqarrar: التَّارِيخِيُّ، النَّفْسِيُّ، الِاجْتِمَاعِيُّ، الْفَنِّيُّ، dan pendekatan struktural secara ringkas.
1. Ta'rif tiap manhaj, tokohnya, dan cara kerjanya pada teks.
2. Kelebihan dan kekurangan masing-masing.
3. Sikap kritis dari sudut pandang nilai Islam dan tradisi naqd Arab.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Manahij Naqd & Cirinya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan manhaj kritik:
1. Kolom: manhaj (Arab berharakat) | fokus | tokoh | kelebihan | kekurangan.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Lalu kuis: kamu beri deskripsi cara membaca teks, aku sebut manhajnya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah & Tokoh Naqd",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan:
1. Istilah (Arab berharakat + terjemah): عَمُودُ الشِّعْرِ، الطَّبْعُ، الصَّنْعَةُ، السَّرِقَاتُ الشِّعْرِيَّةُ، الْمُوَازَنَةُ، النَّظْمُ، الْوَحْدَةُ الْعُضْوِيَّةُ، الصِّدْقُ الْفَنِّيُّ.
2. Tabel tokoh | kitab | gagasan kunci — hanya yang kamu yakini.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Naqd Adabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab, tokoh, dan manhaj.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu istilah, satu tokoh + kitab, dan satu kritik bait singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Kritik Teks Sastra (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis kritik atas satu teks sastra (teks dan kritikku di bawah). Koreksi seperti mushahhih:
1. Apakah semua unsur penilaian kubahas dengan bukti dari teks?
2. Apakah penilaianku adil dan berdasar kriteria, bukan selera?
3. Bahasa Arab tulisanku: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Teks dan kritikku:
[TEMPEL KRITIKKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Kenali Manhaj dari Contoh Kritik",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri 6 potongan kritik pendek (buatanmu, bukan kutipan tokoh) yang masing-masing memakai satu manhaj.
1. Untuk tiap potongan aku menyebut manhajnya dan buktinya.
2. Satu potongan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "تَحَدَّثْ عَنْ قَضِيَّةِ ... عِنْدَ النُّقَّادِ الْقُدَامَى".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Naqd Adabi (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif; "تَحَدَّثْ عَنْ قَضِيَّةِ اللَّفْظِ وَالْمَعْنَى ..."؛ "تَحَدَّثْ عَنْ مَنْهَجِ ... فِي كِتَابِهِ"؛ satu bait (hanya yang kamu yakini redaksinya, atau minta aku menempel) untuk dikritik؛ ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Naqd Adabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: istilah, tokoh dan kitab, isu kritik, atau manhaj.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Naqd Adabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, isu kritik, tokoh + manhaj, kritik teks, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban kritik teks yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Naqd Adabi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: isu atau manhaj → tokoh dan kitab → contoh teks → penilaian syaikh.
2. Lengkapi harakat nama dan istilah. Jangan mengubah atau melengkapi bait dari ingatan.
3. Tandai (?) nama, kitab, atau pendapat yang terpotong atau meragukan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu isu kritik atau satu tokoh dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Naqd, Balaghah & I'jaz Al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji hubungan kritik sastra dengan balaghah dan i'jaz Al-Qur'an:
1. Bagaimana kajian i'jaz mendorong lahirnya teori kritik (mis. an-nazhm 'Abd Al-Qahir Al-Jurjani).
2. Konsep-konsep yang dipakai bersama naqd dan balaghah.
3. Satu contoh analisis ayat dengan konsep an-nazhm — ayat hanya yang kamu yakini redaksinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Pertikaian Kritik Klasik",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji satu pertikaian kritik klasik: [SEBUTKAN PERTIKAIAN, mis. Abu Tammam vs Al-Buhturi, pembela dan pengkritik Al-Mutanabbi, qadim vs muhdats].
1. Latar pertikaian dan pihak-pihaknya — hanya fakta yang kamu yakini.
2. Argumen tiap pihak dan kitab yang lahir darinya.
3. Pelajaran metodologis bagi kritikus hari ini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kritik Modern & Teori Barat: Sikap Seimbang",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji masuknya teori kritik Barat ke kritik Arab modern:
1. Aliran yang berpengaruh dan tokoh Arab yang membawanya — hanya yang kamu yakini.
2. Manfaat yang bisa diambil untuk membaca teks sastra.
3. Batas penerapannya pada teks suci dan sikap para ulama terhadap hal itu.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  /* ============================================================
     BATCH 4 — TARIKHI & DAKWAH (6 Maddah)
     ============================================================ */

  {
    id: "sirah-nabawiyah",
    name: "Sirah Nabawiyah",
    nameArabic: "السيرة النبوية",
    category: "tarikhi",
    fakultas: ["ushuluddin", "syariah", "dirasat", "dirasat-banin", "quran"],
    jurusan: [],
    tingkat: ["1", "2", "3", "4"],
    description: "Sejarah hidup Rasulullah ﷺ dari sebelum kelahiran sampai wafat, dengan analisis pelajaran dakwah, syariat, dan hikmah setiap peristiwa.",
    descriptionArabic: "سيرة النبي محمد ﷺ",
    kitabUtama: [
      { nama: "Ar-Rahiqul Makhtum",    arabic: "الرحيق المختوم",     penulis: "Shafiyurrahman Al-Mubarakfuri" },
      { nama: "Sirah Ibnu Hisyam",     arabic: "سيرة ابن هشام",     penulis: "Ibnu Hisyam" },
      { nama: "Fiqhus Sirah",          arabic: "فقه السيرة",         penulis: "Muhammad Said Al-Buthi" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis peristiwa, hikmah, dan istinbat pelajaran dakwah", why: "Sirah butuh AI yang bisa menganalisis konteks historis dan menarik pelajaran. Claude kuat dalam analisis sebab-akibat historis dan istinbat hikmah." },
      { tool: "notebooklm",  rank: 2, strength: "Navigasi kronologi dan detail peristiwa dari kitab",       why: "Upload Ar-Rahiqul Makhtum untuk navigasi detail kronologi peristiwa dengan akurat." },
    ],
    tutorial: {
      overview: "Sirah bukan sekedar sejarah — ia sumber hukum, akhlak, dan manhaj dakwah.",
      steps: [
        { title: "Pahami kronologi dasar dulu",          body: "Fase Makkah (13 tahun) dan fase Madinah (10 tahun) adalah kerangka. Pahami urutan peristiwa besar sebelum masuk detail." },
        { title: "Belajar dari sudut fiqhus sirah",      body: "Al-Buthi dalam Fiqhus Sirah mengajarkan cara mengambil pelajaran dari setiap peristiwa. Jangan baca sirah seperti novel sejarah biasa." },
        { title: "Hafal kronologi ghazwah",              body: "Ghazwah (peperangan) bersama Rasul ada 27. Minta AI bantu tabel kronologi dengan hikmah singkat masing-masing." },
        { title: "Hubungkan sirah dengan Al-Qur'an",     body: "Banyak ayat Al-Qur'an turun berkaitan dengan peristiwa sirah. Pahami asbabun nuzul akan lebih hidup dengan latar sirah." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Sirah Nabawiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh Sirah Nabawiyah:
1. Fase: sebelum bi'tsah → dakwah Makkah (sirriyyah lalu jahriyyah) → hijrah → Madinah → wafat.
2. Peristiwa kunci tiap fase, dengan tahun yang disepakati; bila diperselisihkan, sebut pendapat yang masyhur.
3. Sumber sirah: Al-Qur'an, hadits, kitab maghazi dan sirah (mis. Sirah Ibnu Hisyam), serta cara menilai riwayatnya.
4. Tujuan belajar sirah menurut ulama: teladan, fiqh, dan dakwah.

Format: timeline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Periode Makkah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan periode dakwah Makkah:
1. Turunnya wahyu pertama, dakwah sirriyyah, lalu jahriyyah.
2. Bentuk penentangan Quraisy dan tahapannya: celaan, penyiksaan, boikot.
3. Hijrah ke Habasyah, 'Am al-Huzn, perjalanan ke Tha'if, Isra' Mi'raj, dan Bai'at 'Aqabah.
4. Pelajaran (عِبَر) dakwah dari tiap tahap.

Sebut riwayat yang kuat; bila suatu kisah populer tetapi riwayatnya lemah, beri tanda.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Periode Madinah & Pembangunan Masyarakat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan periode Madinah:
1. Hijrah dan tiga langkah pertama: membangun masjid, mempersaudarakan Muhajirin dan Anshar, dan Shahifah Madinah.
2. Ghazawat besar (Badr, Uhud, Khandaq, Khaibar): sebab, jalannya, hasil, dan pelajaran.
3. Shulh Hudaibiyah, Fath Makkah, dan Haji Wada'.
4. Perkembangan hukum yang turun terkait peristiwa-peristiwa ini.

Format: satu subjudul per peristiwa, dengan poin sebab → peristiwa → 'ibrah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Mengambil 'Ibrah dan Menilai Riwayat Sirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan manhaj belajar sirah:
1. Beda standar periwayatan sirah dan hadits hukum menurut ulama.
2. Contoh kisah sirah yang masyhur di masyarakat tetapi riwayatnya dikritik ulama, hanya bila kamu yakin.
3. Cara menarik 'ibrah dan fiqh dari peristiwa tanpa berlebihan menafsirkan.
4. Contoh satu peristiwa yang diurai menjadi fakta → 'ibrah → hukum.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kronologi Peristiwa Penting",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal timeline sirah untuk periode [SEBUTKAN PERIODE, mis. Madinah, atau "seluruhnya"]:
1. Urutan peristiwa dengan tahun (sebelum hijrah atau hijriah).
2. Tandai tahun yang diperselisihkan.
3. Jembatan keledai untuk urutan peristiwa dan ghazawat.
4. Tes: sebut peristiwa acak, aku sebutkan tahunnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Ghazawat untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan ghazawat utama:
1. Kolom: ghazwah | tahun | sebab | jumlah pasukan (bila masyhur) | hasil | ayat yang turun terkait (sebut surat saja bila yakin) | 'ibrah.
2. Tandai ⚠️ fakta yang sering tertukar antarperang.
3. Setelah tabel: 5 soal benar/salah dari isi tabel. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Sirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Periode yang sudah kupelajari: [SEBUTKAN PERIODE, mis. sebelum bi'tsah, dakwah Makkah]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai kronologi.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: urutan peristiwa, sebab-akibat, dan 'ibrah.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | periode | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kronologi & Sebab-Akibat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 10 soal campuran untuk periode [SEBUTKAN PERIODE]:
1. Urutkan peristiwa, sebab suatu peristiwa, tokoh yang terlibat, dan benar/salah.
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Mengambil 'Ibrah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menjawab soal tipe مَا الْعِبَرُ الْمُسْتَفَادَةُ مِنْ...:
1. Sebut 5 peristiwa dari periode [SEBUTKAN PERIODE].
2. JANGAN beri jawaban. Aku tulis 3 'ibrah untuk tiap peristiwa.
3. Koreksi: 'ibrah yang tepat, yang terlalu umum, dan yang terlewat — terutama 'ibrah fiqh dan dakwah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Esai Sirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku satu soal esai tipe تَحَدَّثْ عَنْ... dari periode [SEBUTKAN PERIODE] (mis. strategi dakwah Nabi ﷺ di Makkah). Setelah aku menulis jawabanku:
1. Periksa ketepatan fakta dan riwayatnya.
2. Nilai susunannya: muqaddimah, uraian peristiwa, 'ibrah, dan penutup.
3. Tunjukkan poin penting yang terlewat.
4. Beri nilai dari 10.

Tunggu jawabanku sebelum memberi contoh jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Sirah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Sirah untuk periode [SEBUTKAN PERIODE, mis. "semester ini" atau periode Madinah]:
1. Tiga atau empat السؤال dengan sub-soal.
2. Pola soal: تَحَدَّثْ عَنْ...، اُذْكُرْ أَسْبَابَ...، مَا الْعِبَرُ الْمُسْتَفَادَةُ مِنْ...، رَتِّبِ الْأَحْدَاثَ، ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّصْوِيبِ، اِخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Sirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Sirah untuk periode [SEBUTKAN PERIODE, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: peristiwa, tahun, sebab, tokoh, atau 'ibrah.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bagian yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Sirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Periode semester ini: [SEBUTKAN PERIODE]. Bantu aku menyusun strategi ujian:
1. Peristiwa utama tiap periode dan tipe soal yang cocok (tahaddats 'an, asbab, 'ibar, tartib, benar/salah) dengan contoh redaksi Arabnya.
2. Tahun dan angka yang wajib hafal.
3. Cara menulis jawaban sirah yang dapat nilai penuh: fakta berurutan, lalu 'ibrah bernomor.
4. Rencana H-7 sampai H-1.

Jangan mengklaim peristiwa tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi timeline: peristiwa → sebab → akibat → 'ibrah, mengikuti urutan penjelasan syaikh.
2. Lengkapi nama tokoh dan tempat yang kutulis setengah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi periode [SEBUTKAN PERIODE], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatan fakta dan urutannya.
2. Koreksi yang keliru dan beri tanda pada kisah yang riwayatnya lemah.
3. Ajukan 3 pertanyaan "kenapa" — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Sirah sebagai Teladan Kepemimpinan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk peristiwa [SEBUTKAN PERISTIWA, mis. musyawarah sebelum Uhud, Shulh Hudaibiyah]:
1. Sikap dan keputusan Nabi ﷺ dalam peristiwa itu, dari riwayat yang kuat.
2. Pelajaran kepemimpinan: musyawarah, ketegasan, kelembutan, dan menjaga janji.
3. Penerapannya dalam organisasi dan dakwah hari ini, tanpa memaksakan analogi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Fiqh As-Sirah (Pelajaran Hukum & Dakwah)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk peristiwa [SEBUTKAN PERISTIWA]:
1. Hukum fiqh yang diambil ulama dari peristiwa itu.
2. Ayat yang turun terkait peristiwa itu (sebut surat dan nomor ayat bila yakin).
3. Pelajaran dakwah dan relevansinya untuk muslim hari ini.

Pisahkan fakta sirah dari kesimpulan fiqh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Syama'il: Akhlak & Kepribadian Nabi ﷺ",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan akhlak Nabi ﷺ dalam aspek [SEBUTKAN ASPEK, mis. terhadap keluarga, terhadap musuh, dalam kepemimpinan]:
1. Sifat beliau dalam aspek itu, dengan contoh peristiwa dari riwayat yang kuat.
2. Bagaimana akhlak itu menjadi teladan praktis.
3. Langkah kecil untuk meneladaninya sehari-hari.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tarikh-tasyri",
    name: "Tarikh Tasyri'",
    nameArabic: "تاريخ التشريع",
    category: "tarikhi",
    fakultas: ["syariah", "dirasat", "dirasat-banin", "ushuluddin"],
    jurusan: [],
    tingkat: ["1", "2", "3", "4", "5", "pasca"],
    description: "Sejarah legislasi Islam — fase Nabi, Sahabat, Tabi'in, kodifikasi madzhab, dan fiqh modern. Memahami bagaimana hukum Islam berkembang.",
    descriptionArabic: "تاريخ التشريع الإسلامي عبر العصور",
    kitabUtama: [
      { nama: "Tarikhut Tasyri' Al-Islami",  arabic: "تاريخ التشريع الإسلامي", penulis: "Manna' Al-Qaththan" },
      { nama: "Tarikhul Fiqhil Islami",      arabic: "تاريخ الفقه الإسلامي",  penulis: "Muhammad Ali As-Sayis" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis fase-fase tasyri', perbandingan metode istinbat", why: "Tarikh tasyri' butuh AI yang bisa menjelaskan perkembangan historis dan membandingkan pendekatan di berbagai fase. Claude kuat dalam analisis historis." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi tanggal, tokoh, dan konteks historis",          why: "Perplexity membantu verifikasi detail historis dengan referensi ke sumber akademik." },
    ],
    tutorial: {
      overview: "Tarikh Tasyri' adalah sejarah bagaimana hukum Islam terbentuk dan berkembang.",
      steps: [
        { title: "Pahami 5 fase tasyri' secara urut",      body: "Fase Nabi → Sahabat → Tabi'in → Kodifikasi madzhab → Era kontemporer. Masing-masing punya ciri istinbat berbeda." },
        { title: "Pahami ciri istinbat tiap fase",         body: "Sahabat berijtihad lebih bebas karena faham konteks wahyu. Tabi'in mulai ada khilaf lebih banyak. Pahami kenapa." },
        { title: "Pelajari sejarah kodifikasi madzhab",    body: "Bagaimana dan mengapa 4 madzhab terbentuk? Ini penting untuk memahami struktur fiqh sampai hari ini." },
        { title: "Hubungkan dengan fiqh muqaran",         body: "Memahami sejarah madzhab membuat fiqh muqaran lebih bermakna — kamu tahu dari mana setiap pendapat berasal." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tarikh Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh Tarikh Tasyri':
1. Ta'rif الشَّرِيعَة، الْفِقْه، التَّشْرِيع dan bedanya; beda التَّشْرِيعُ السَّمَاوِيّ dan التَّشْرِيعُ الْوَضْعِيّ.
2. Fase-fase: masa Nabi ﷺ (Makkah dan Madinah) → kibar sahabat → shighar sahabat dan kibar tabi'in → masa imam madzhab (Abbasiyah) → taqlid → kebangkitan modern.
3. Untuk tiap fase: sumber hukum yang dipakai dan satu ciri utamanya.
4. الْأُسُسُ الَّتِي تَقُومُ عَلَيْهَا الشَّرِيعَة (mis. 'adam al-haraj, taqlil at-takalif, at-tadarruj) — ini sering ditanyakan.

Format: timeline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tasyri' Masa Nabi ﷺ",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tasyri' di masa Nabi ﷺ:
1. Periode Makkah (penanaman aqidah dan akhlak) dan periode Madinah (hukum 'amali) — dengan contoh.
2. Sumber hukum saat itu dan khilaf ulama tentang ijtihad Nabi ﷺ.
3. Ciri tasyri' masa ini: tadarruj, menjawab peristiwa, dan naskh — dengan contoh pengharaman khamr secara bertahap.
4. Bantahan atas klaim bahwa syariat diambil dari hukum Romawi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tasyri' Masa Sahabat & Tabi'in",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tasyri' masa sahabat dan tabi'in:
1. Sumber hukum yang berkembang (ijma', qiyas, ra'y) dan contoh ijtihad sahabat yang masyhur.
2. Keistimewaan sahabat dalam memahami syariat, dan pengaruh tersebarnya mereka ke berbagai kota.
3. Sebab-sebab khilaf di masa sahabat (mis. sebagian sahabat mengetahui sunnah yang tidak diketahui yang lain).
4. Pengaruh meluasnya periwayatan hadits dan bercampurnya Arab dengan non-Arab terhadap fiqh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Madrasah Hadits vs Ra'y dan Masa Imam Madzhab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan abad kedua hijriah dan masa keemasan fiqh:
1. مَدْرَسَةُ أَهْلِ الْحَدِيثِ di Hijaz dan مَدْرَسَةُ أَهْلِ الرَّأْيِ di Irak: tokoh, manhaj, dan sebab munculnya masing-masing.
2. Faktor bangkitnya fiqh di masa Abbasiyah, termasuk perhatian para khalifah terhadap fiqh dan fuqaha.
3. Ushul tiap madzhab empat secara ringkas, dengan satu madzhab (mis. Maliki) dijelaskan lebih rinci.
4. Pembukuan fiqh, hadits, dan ushul di masa ini.

Format: tabel perbandingan dua madrasah, lalu poin untuk masa Abbasiyah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kronologi Fase Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal urutan fase tarikh tasyri':
1. Timeline fase dengan rentang waktu (hijriah) dan satu ciri utama tiap fase.
2. Tokoh kunci tiap fase.
3. Jembatan keledai untuk urutan fasenya.
4. Tes: sebut ciri atau tokoh, aku tebak fasenya.

Pakai angka tahun hanya yang kamu yakini; kalau diperselisihkan, sebut perkiraannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Ushul Madzhab Empat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian sering meminta بَيِّنِ الْأُصُولَ الَّتِي قَامَ عَلَيْهَا الْمَذْهَبُ ... إِجْمَالًا. Buatkan tabel hafalan:
1. Kolom: madzhab | imam dan wafatnya | ushul yang dipegang | ciri khas | kitab pokok madzhab.
2. Tandai ushul yang khas satu madzhab (mis. 'amal ahl al-Madinah, istihsan).
3. Setelah tabel: 5 soal ضَعْ عَلَامَةَ (✓) أَوْ (✗) dari isi tabel. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tarikh Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Fase yang sudah kupelajari: [SEBUTKAN FASE, mis. masa Nabi, masa sahabat, abad kedua]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai kronologi.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: ciri fase, sebab-sebab (asbab), dan tokoh.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | fase | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Benar-Salah Tarikh Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 10 pernyataan ضَعْ عَلَامَةَ (✓) أَوْ (✗) untuk fase [SEBUTKAN FASE]:
1. Sebagian keliru secara halus (mis. sebab yang ditukar antarfase, madrasah yang ditukar, "tidak ada khilaf" padahal ada).
2. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi per nomor: benar/salah, pembetulannya, dan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Soal Asbab & Mazhahir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas Tarikh Tasyri' banyak meminta sebab (أَسْبَاب), faktor (عَوَامِل), dan wujud (مَظَاهِر). Untuk fase [SEBUTKAN FASE]:
1. Buat 5 soal esai pendek, mis. "تَكَلَّمْ فِي أَسْطُرٍ عَنْ مَظَاهِرِ عِنَايَةِ الْعَبَّاسِيِّينَ بِالْفِقْهِ".
2. JANGAN beri jawaban. Aku jawab tiap soal dalam poin-poin.
3. Koreksi: poin yang benar, yang terlewat, dan yang keliru fase.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Esai Analisis Sejarah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku satu soal esai analitis dari fase [SEBUTKAN FASE] (mis. sebab munculnya madrasah ahl ar-ra'y di Irak). Setelah aku menulis jawabanku:
1. Periksa ketepatan fakta sejarahnya.
2. Nilai susunan argumennya: muqaddimah, sebab-sebab, contoh, dan kesimpulan.
3. Tunjukkan poin penting yang terlewat.
4. Beri nilai dari 10 dan versi jawaban yang layak nilai penuh.

Tunggu jawabanku sebelum memberi contoh jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tarikh Tasyri' (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Tarikh Tasyri' untuk fase [SEBUTKAN FASE, mis. "semester ini" atau masa Nabi sampai abad kedua]:
1. Empat السؤال dengan sub-soal.
2. Pakai pola yang benar-benar keluar di kertas Tarikh Tasyri' Azhar: اُذْكُرِ الْأُسُسَ...، عَرِّفْ ... لُغَةً وَاصْطِلَاحًا، بَيِّنِ الْفَرْقَ بَيْنَ...، بَيِّنِ الْأُصُولَ الَّتِي قَامَ عَلَيْهَا الْمَذْهَبُ ... إِجْمَالًا وَتَكَلَّمْ عَنِ اثْنَيْنِ مِنْهَا تَفْصِيلًا، تَكَلَّمْ فِي أَسْطُرٍ عَنْ...، ضَعْ عَلَامَةَ (✓) أَوْ (✗).
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tarikh Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Tarikh Tasyri' untuk fase [SEBUTKAN FASE, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ciri fase, sebab suatu perkembangan, tokoh, atau ushul suatu madzhab.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), fase yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tarikh Tasyri'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Fase semester ini: [SEBUTKAN FASE]. Bantu aku menyusun strategi ujian:
1. Untuk tiap fase: tipe soal yang cocok (ta'rif, asbab dan 'awamil, mazhahir, al-farq, ushul madzhab, benar/salah) dan satu contoh redaksi soalnya dalam bahasa Arab.
2. Daftar "sebab" dan "ciri" yang wajib hafal dalam bentuk poin.
3. Cara menulis jawaban sejarah yang dapat nilai penuh: poin bernomor, tiap poin dengan satu contoh atau tokoh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim topik tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi fase → ciri → sebab → tokoh, mengikuti urutan penjelasan syaikh.
2. Lengkapi harakat istilah Arab.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi fase [SEBUTKAN FASE], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatan fakta sejarahnya: mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru.
3. Ajukan 3 pertanyaan "kenapa" yang menguji pemahaman — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pelajaran Tarikh Tasyri' untuk Fiqh Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tunjukkan relevansi tarikh tasyri' untuk masa kini:
1. Cara ulama tiap fase merespons perubahan zaman, dengan contoh konkret.
2. Dalil-dalil yang diperselisihkan (mashlahah mursalah, 'urf, dll) dan syarat berhujjah dengannya.
3. Bahaya memahami fiqh tanpa konteks sejarahnya, dan bahaya sebaliknya: membatalkan hukum atas nama "konteks".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Tokoh Tasyri' Mendalam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tokoh [SEBUTKAN TOKOH, mis. Imam Asy-Syafi'i, Umar bin Al-Khaththab]:
1. Masa hidupnya dan fase tasyri' tempat ia berperan.
2. Kontribusinya dan manhaj khasnya, dengan contoh ijtihad.
3. Karya dan warisannya.
4. Kaitannya dengan bab yang biasa ditanyakan di ujian.

Sebut tahun dan nama kitab hanya bila kamu yakin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Sebab Kemajuan & Kemunduran Ijtihad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Analisis perjalanan ijtihad:
1. Faktor kemajuan fiqh di masa keemasan.
2. Sebab munculnya masa taqlid dan wacana "tertutupnya pintu ijtihad", serta bagaimana ulama menanggapinya.
3. Upaya kebangkitan di era modern: kodifikasi (mis. Majallah Al-Ahkam Al-'Adliyyah), ijtihad jama'i, lembaga fatwa.

Format: tiga bagian dengan poin bernomor.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tarikh-islam",
    name: "Tarikh Islam",
    nameArabic: "التاريخ الإسلامي",
    category: "tarikhi",
    fakultas: ["lughah", "dirasat", "dirasat-banin", "ushuluddin"],
    jurusan: [],
    tingkat: ["1", "2", "3", "4", "pasca"],
    description: "Sejarah Islam dari Khulafa Ar-Rasyidun sampai Daulah Utsmaniyyah dan masa modern. Analisis sebab kemajuan dan kemunduran.",
    descriptionArabic: "تاريخ الإسلام عبر الدول والعصور",
    kitabUtama: [
      { nama: "Al-Bidayah wan Nihayah",      arabic: "البداية والنهاية",          penulis: "Ibnu Katsir" },
      { nama: "Tarikhul Umam wal Muluk",     arabic: "تاريخ الأمم والملوك",      penulis: "Imam Ath-Thabari" },
      { nama: "Tarikhul Islam",              arabic: "تاريخ الإسلام",            penulis: "Imam Adz-Dzahabi" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis sebab-akibat historis dan evaluasi daulah",  why: "Tarikh Islam butuh kemampuan menganalisis faktor-faktor kompleks yang mempengaruhi kemajuan dan kemunduran daulah. Claude kuat dalam analisis historis multi-faktor." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi tanggal, nama tokoh, dan peristiwa sejarah", why: "Perplexity membantu verifikasi detail historis dengan referensi ke sumber akademik." },
    ],
    tutorial: {
      overview: "Pelajari tarikh Islam bukan sebagai hafalan nama-tanggal, tapi sebagai pelajaran sebab-akibat.",
      steps: [
        { title: "Pahami kerangka daulah secara urut",  body: "Khulafa → Umawi → Abbasi → Fatimiyyah/Saljuq → Mamluk → Utsmani → Modern. Pahami urutan ini sebagai tulang punggung." },
        { title: "Analisis setiap daulah secara mendalam", body: "Untuk setiap daulah: kapan berdiri, puncak kejayaan, tokoh penting, dan sebab kemunduran." },
        { title: "Cari pola sebab-akibat",              body: "Tarikh Islam punya pola berulang: masuknya 'ashabiyyah baru, kemunduran moral, tekanan eksternal. Identifikasi pola ini." },
        { title: "Hubungkan dengan kondisi hari ini",   body: "Tarikh bukan hafalan mati. Tanya: apa yang bisa dipelajari dari kemajuan/kemunduran daulah X untuk umat hari ini?" },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Sejarah Peradaban Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku kerangka utuh Tarikh Islam:
1. Periode: Khulafa' Rasyidin → Umawiyyah (Damaskus dan Andalus) → 'Abbasiyyah → dinasti-dinasti (Fathimiyyah, Ayyubiyyah, Mamalik) → 'Utsmaniyyah → masa modern.
2. Rentang waktu (hijriah dan masehi), ibu kota, dan satu ciri utama tiap periode.
3. Sumber-sumber sejarah Islam (mis. Tarikh Ath-Thabari, Al-Bidayah wan Nihayah) dan cara menyikapi riwayat sejarah.
4. Tujuan belajar tarikh: 'ibrah, bukan hafalan tanggal semata.

Format: timeline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Masa Khulafa' Rasyidin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan masa Khulafa' Rasyidin:
1. Cara pengangkatan tiap khalifah dan ciri kepemimpinannya.
2. Pencapaian: jam' al-Qur'an, futuhat, diwan dan administrasi, penanggalan hijriah.
3. Fitnah yang terjadi: sebab-sebabnya dan sikap Ahlussunnah terhadap para sahabat.
4. Munculnya firqah-firqah akibat perselisihan tentang khilafah.

Pisahkan riwayat yang kuat dari yang lemah, terutama dalam kisah fitnah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Daulah Umawiyyah & 'Abbasiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua daulah besar:
1. Umawiyyah: berdirinya, khalifah-khalifah penting (mis. 'Abdul Malik, 'Umar bin 'Abdul 'Aziz), perluasan wilayah, arabisasi administrasi, dan sebab keruntuhannya.
2. 'Abbasiyyah: berdirinya, masa keemasan ilmu (Baitul Hikmah, penerjemahan, tadwin), dan sebab kelemahan serta keruntuhannya (1258 M).
3. Perbandingan keduanya dalam politik, ilmu, dan administrasi.

Format: tabel perbandingan, lalu poin sebab kemajuan dan kemunduran.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tadwin Ilmu & Peradaban Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan perkembangan ilmu dalam peradaban Islam:
1. Tadwin as-sunnah dan ilmu-ilmu syar'i: tahapan dari abad pertama sampai abad ketiga hijriah dan karya-karya terpentingnya.
2. Ilmu-ilmu 'aqli dan eksakta (kedokteran, astronomi, matematika) dan tokohnya, hanya yang kamu yakini.
3. Peran pusat-pusat ilmu: Madinah, Kufah, Baghdad, Kairo (Al-Azhar), Cordoba.
4. Pengaruh peradaban Islam terhadap Eropa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kronologi & Tokoh Tiap Periode",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal timeline tarikh Islam untuk periode [SEBUTKAN PERIODE, mis. Umawiyyah, atau "seluruhnya"]:
1. Urutan periode atau khalifah dengan tahun (hijriah dan masehi).
2. Tokoh kunci dan satu peristiwa penting masing-masing.
3. Jembatan keledai untuk urutannya.
4. Tes: sebut tokoh atau peristiwa, aku sebutkan periode dan tahunnya.

Pakai tahun hanya yang kamu yakini; kalau diperselisihkan, sebut perkiraannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Pencapaian Tiap Periode",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan:
1. Kolom: periode | ibu kota | pemimpin penting | pencapaian | sebab kemunduran.
2. Tandai ⚠️ fakta yang sering tertukar antarperiode.
3. Setelah tabel: 5 soal ضَعْ عَلَامَةَ (✓) أَوْ (✗) dari isi tabel. Jangan beri jawabannya dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tarikh Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Periode yang sudah kupelajari: [SEBUTKAN PERIODE]. Buatkan jadwal muraja'ah:
1. Urutkan sesuai kronologi.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri per sesi: urutan, sebab-akibat, dan tokoh.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | periode | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kronologi & Benar-Salah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat latihan untuk periode [SEBUTKAN PERIODE]:
1. 5 soal mengurutkan peristiwa atau mencocokkan tokoh dengan periode.
2. 5 pernyataan ضَعْ عَلَامَةَ (✓) أَوْ (✗), sebagian keliru secara halus (mis. tokoh ditukar abadnya).
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi per nomor dengan alasan singkat.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Sebab-Akibat & Radd",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku dengan dua tipe soal esai pendek untuk periode [SEBUTKAN PERIODE]:
1. 3 soal tipe بَيِّنْ أَسْبَابَ... / اُكْتُبْ عَمَّا يَأْتِي.
2. 2 soal tipe كَيْفَ تَرُدُّ عَلَى مَنْ يَزْعُمُ... (mis. tuduhan terhadap sahabat atau tokoh ulama).
3. JANGAN beri jawaban. Aku jawab dalam poin-poin.
4. Koreksi: poin benar, yang terlewat, dan yang keliru fakta.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Esai Sejarah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku satu soal esai analitis dari periode [SEBUTKAN PERIODE] (mis. faktor kemajuan ilmu di masa 'Abbasiyyah). Setelah aku menulis jawabanku:
1. Periksa ketepatan fakta sejarahnya.
2. Nilai susunan argumennya: muqaddimah, sebab-sebab, contoh, kesimpulan.
3. Tunjukkan poin penting yang terlewat.
4. Beri nilai dari 10 dan versi jawaban yang layak nilai penuh.

Tunggu jawabanku sebelum memberi contoh jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tarikh Islam (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Tarikh Islam untuk periode [SEBUTKAN PERIODE, mis. "semester ini" atau Khulafa' Rasyidin sampai Umawiyyah]:
1. Tiga السؤال dengan sub-soal.
2. Pola soal: عَرِّفْ ... لُغَةً وَاصْطِلَاحًا، بَيِّنْ آرَاءَ الْعُلَمَاءِ فِي...، بَيِّنْ أَسْبَابَ...، اُكْتُبْ عَمَّا يَأْتِي، كَيْفَ تَرُدُّ عَلَى مَنْ يَزْعُمُ...، ضَعْ عَلَامَةَ (✓) أَوْ (✗).
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Tarikh Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi Tarikh Islam untuk periode [SEBUTKAN PERIODE, mis. "semester ini"]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: peristiwa, tokoh, sebab kemajuan atau kemunduran, atau pencapaian.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan bertahap.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), periode yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tarikh Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Periode semester ini: [SEBUTKAN PERIODE]. Bantu aku menyusun strategi ujian:
1. Untuk tiap periode: tipe soal yang cocok (asbab, uktub 'amma ya'ti, radd, benar/salah) dengan contoh redaksi Arabnya.
2. Tahun, nama, dan daftar sebab yang wajib hafal.
3. Cara menulis jawaban sejarah yang dapat nilai penuh: poin bernomor, tiap poin dengan satu bukti atau contoh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim topik tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan jadi timeline: periode → tokoh → peristiwa → sebab dan akibat → 'ibrah.
2. Lengkapi nama tokoh dan tempat yang kutulis setengah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi periode [SEBUTKAN PERIODE], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa ketepatan fakta dan urutannya.
2. Koreksi yang keliru.
3. Ajukan 3 pertanyaan "kenapa" — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "'Ibrah dari Sejarah Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk peristiwa atau periode [SEBUTKAN PERISTIWA]:
1. Fakta ringkasnya dari riwayat yang kuat.
2. 'Ibrah yang diambil ulama dan sejarawan muslim.
3. Relevansinya dengan keadaan umat hari ini, tanpa memaksakan analogi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Telaah Tokoh Sejarah Mendalam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk tokoh [SEBUTKAN TOKOH, mis. 'Umar bin 'Abdul 'Aziz, Shalahuddin Al-Ayyubi, Harun Ar-Rasyid]:
1. Masa hidupnya dan konteks zamannya.
2. Kebijakan dan pencapaian pentingnya.
3. Kritik yang pernah diajukan terhadapnya dan jawabannya bila ada.
4. Pelajaran kepemimpinan darinya.

Sebut tahun dan angka hanya bila kamu yakin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Sebab Kemajuan & Kemunduran Peradaban",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Analisis periode [SEBUTKAN PERIODE]:
1. Faktor kemajuan: politik, ekonomi, ilmu, dan akhlak.
2. Faktor kemunduran: internal dan eksternal.
3. Kerangka Ibnu Khaldun tentang naik-turunnya daulah bila relevan.
4. Pelajaran untuk kebangkitan umat.

Format: tabel (faktor | kemajuan | kemunduran), lalu 3 poin pelajaran.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "hadharah",
    name: "Hadharah Islamiyyah",
    nameArabic: "الحضارة الإسلامية",
    category: "tarikhi",
    fakultas: ["lughah", "dirasat"],
    jurusan: [],
    tingkat: ["3", "4", "pasca"],
    description: "Peradaban Islam — institusi keilmuan, seni, arsitektur, sains, dan kontribusi ke peradaban global. Kajian tentang warisan intelektual dan budaya Islam.",
    descriptionArabic: "الحضارة الإسلامية في مختلف جوانبها",
    kitabUtama: [
      { nama: "Madzahirul Hadharatis Islamiyyah", arabic: "مظاهر الحضارة الإسلامية", penulis: "Ahmad Shalabi" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis mendalam aspek-aspek peradaban Islam",     why: "Hadharah mencakup banyak aspek (ilmu, seni, institusi). Claude kuat dalam sintesis informasi multi-disiplin." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi kontribusi ilmiah dan referensi modern", why: "Perplexity membantu verifikasi klaim tentang kontribusi ilmuwan Muslim dengan referensi ke sumber akademik dan sejarah sains." },
    ],
    tutorial: {
      overview: "Hadharah Islam bukan nostalgia — ini memahami warisan yang masih relevan.",
      steps: [
        { title: "Pahami dimensi-dimensi peradaban",      body: "Hadharah mencakup: ilmu pengetahuan, institusi sosial, seni dan arsitektur, hukum, ekonomi. Pelajari tiap dimensi." },
        { title: "Fokus pada institusi keilmuan",         body: "Bayt Al-Hikmah, madrasah, ribath, dan observatorium adalah institusi kunci. Pahami fungsi dan kontribusinya." },
        { title: "Kenali ilmuwan Muslim besar",           body: "Al-Kindi, Al-Farabi, Ibnu Sina, Al-Biruni, Al-Khwarizmi, Ibnu Rusyd — kenali kontribusi spesifik masing-masing." },
        { title: "Hubungkan dengan masa kini",            body: "Peradaban Islam punya kontribusi langsung ke Renaisans Eropa. Memahami ini memberikan perspektif tentang sumbangan Islam untuk dunia." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Al-Hadharah Al-Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْحَضَارَةُ dan bedanya dengan الثَّقَافَةُ dan الْمَدَنِيَّةُ, serta ciri khas peradaban Islam.
2. Dasar-dasar peradaban Islam: akidah, ilmu, akhlak, dan syariat.
3. Bidang-bidang yang dibahas (مَظَاهِرُ الْحَضَارَةِ): pemerintahan dan administrasi, peradilan, ekonomi, pendidikan dan perpustakaan, ilmu pengetahuan, seni dan arsitektur, kehidupan sosial.
4. Pusat-pusat peradaban (Madinah, Damaskus, Baghdad, Kairo, Cordoba) dan ciri masing-masing.

Nama, tahun, dan angka hanya yang kamu yakini.

Format: bagan, lalu tabel bidang | contoh lembaga atau tokoh | sumbangan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Sumbangan Ilmiah Peradaban Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk bidang [SEBUTKAN BIDANG, mis. kedokteran, matematika, astronomi, kimia, geografi]:
1. Tokoh-tokoh utama dan karya pentingnya — hanya yang kamu yakini.
2. Sumbangan nyata mereka dan bagaimana ilmu itu berpindah ke Eropa.
3. Faktor yang mendorong kemajuan ilmu dalam peradaban Islam (perintah menuntut ilmu, penerjemahan, perpustakaan, dukungan penguasa).
4. Kerangka jawaban "تَحَدَّثْ عَنْ أَثَرِ الْمُسْلِمِينَ فِي عِلْمِ ..." dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Lembaga Pemerintahan & Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan lembaga-lembaga dalam sejarah peradaban Islam:
1. الْخِلَافَةُ، الْوِزَارَةُ، الدَّوَاوِينُ، الْقَضَاءُ، الْحِسْبَةُ، الشُّرْطَةُ، الْبَرِيدُ — ta'rif dan fungsi tiap lembaga.
2. Lembaga sosial dan ilmu: الْوَقْفُ، الْبِيمَارِسْتَانُ، الْمَدَارِسُ (mis. An-Nizhamiyyah)، الْمَكْتَبَاتُ.
3. Contoh sejarah untuk tiap lembaga — hanya yang kamu yakini.

Format: tabel lembaga | fungsi | contoh sejarah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Seni & Arsitektur Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan seni dan arsitektur dalam peradaban Islam:
1. Ciri arsitektur masjid dan unsurnya (mihrab, menara, kubah, riwaq), dengan contoh bangunan terkenal — hanya yang kamu yakini.
2. Seni khat, zakhrafah (ornamen geometris dan tumbuhan), dan hubungannya dengan pandangan Islam tentang gambar makhluk bernyawa.
3. Pengaruh budaya lokal pada gaya arsitektur di berbagai kawasan (Andalusia, Mesir, Persia, Nusantara).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Tokoh & Sumbangannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tokoh di muqarrar-ku: [SEBUTKAN TOKOH-TOKOH]. Buatkan tabel hafalan:
1. Kolom: tokoh (Arab berharakat) | bidang | karya | sumbangan | kota.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "إِلَى مَنْ يُنْسَبُ ..." dan "أَكْمِلْ". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah & Lembaga Peradaban",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar istilah yang harus kuhafal:
1. Istilah: الْحَضَارَةُ، الدِّيوَانُ، الْحِسْبَةُ، الْمُحْتَسِبُ، الْوَقْفُ، الْبِيمَارِسْتَانُ، بَيْتُ الْحِكْمَةِ، الْخَانُ، الرِّبَاطُ، الْكُتَّابُ.
2. Untuk tiap istilah: ta'rif singkat (Arab berharakat + terjemah) dan satu contoh sejarah yang kamu yakini.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Hadharah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bidang peradaban.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu istilah, dua tokoh + sumbangannya, dan satu uraian singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "تَحَدَّثْ عَنْ ..." dan 1 soal "عَرِّفْ ... وَاذْكُرْ وَظِيفَتَهُ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Faktor Kemajuan & Kemunduran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menganalisis sebab kemajuan dan kemunduran peradaban:
1. Tanyakan padaku faktor-faktor kemajuan peradaban Islam di [SEBUTKAN MASA/KOTA, mis. Baghdad 'Abbasiyah, Cordoba]. JANGAN beri jawaban dulu.
2. Tunggu jawabanku, lalu lengkapi dan koreksi dengan fakta yang kamu yakini.
3. Lanjutkan dengan pertanyaan tentang sebab kemundurannya, dengan cara yang sama.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Esai Peradaban (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis esai jawaban tentang satu bidang peradaban (soal dan esaiku di bawah). Koreksi seperti mushahhih:
1. Poin yang sudah tepat, yang kurang, dan fakta yang perlu kucek.
2. Susunan esai: pembuka, isi berpoin, penutup.
3. Bahasa Arab tulisanku: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan esaiku:
[TEMPEL ESAIKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Hadharah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ أَثَرِ الْمُسْلِمِينَ فِي ..."، "عَرِّفْ ... وَاذْكُرْ وَظَائِفَهُ"، "عَلِّلْ"، "أَكْمِلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. Hanya fakta yang kamu yakini.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Hadharah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: lembaga, tokoh, sumbangan ilmiah, atau ciri arsitektur.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Hadharah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bidang: jenis soal yang cocok (lembaga, tokoh, sumbangan, faktor, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Tokoh dan istilah yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Hadharah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bidang: lembaga atau ilmu → tokoh → sumbangan → contoh yang disebut syaikh.
2. Lengkapi harakat nama dan istilah.
3. Tandai (?) nama, tahun, atau tempat yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu bidang peradaban dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pelajaran Peradaban untuk Kebangkitan Umat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tarik pelajaran dari sejarah peradaban Islam untuk hari ini:
1. Nilai-nilai yang membuat peradaban Islam maju (ilmu, keterbukaan, wakaf, keadilan).
2. Pelajaran dari masa kemundurannya.
3. Tiga langkah nyata yang bisa dimulai mahasiswa dan komunitasnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Dialog Peradaban Islam & Barat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji hubungan peradaban Islam dan Barat secara berimbang:
1. Jalur perpindahan ilmu ke Eropa (Andalusia, Sisilia, Perang Salib) — hanya fakta yang kamu yakini.
2. Pengakuan sebagian sejarawan Barat atas sumbangan Muslim — kutipan hanya yang kamu yakini sumbernya.
3. Sikap seimbang: mengakui sumbangan tanpa membesar-besarkan, dan mengambil yang bermanfaat dari peradaban lain.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Warisan Peradaban di Sekitarku",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin mengenal warisan peradaban Islam yang bisa kukunjungi di [SEBUTKAN KOTA, mis. Kairo, kampung halamanku].
1. Tempat-tempat bersejarah yang terkait bab di muqarrar (masjid, madrasah, bimaristan, wakaf) — hanya yang kamu yakini keberadaannya.
2. Apa yang harus kuperhatikan di sana untuk memperdalam pelajaran.
3. Pertanyaan refleksi setelah berkunjung.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "dakwah",
    name: "Dakwah & I'lam",
    nameArabic: "الدعوة والإعلام",
    category: "tarikhi",
    fakultas: ["dirasat", "ushuluddin"],
    jurusan: [],
    tingkat: ["2", "3", "4", "pasca"],
    description: "Ilmu dan skill dakwah — ushul & manhaj dakwah, komunikasi Islam, media dakwah modern, dakwah para rasul sebagai model.",
    descriptionArabic: "علم الدعوة وأصولها",
    kitabUtama: [
      { nama: "Ushulud Da'wah",   arabic: "أصول الدعوة",    penulis: "Abdul Karim Zaidan" },
      { nama: "Fiqhud Da'wah",    arabic: "فقه الدعوة",     penulis: "Mushthafa Masyhur" },
    ],
    recommendedAI: [
      { tool: "chatgpt",  rank: 1, strength: "Susun materi dakwah, konten kreatif, strategi komunikasi",  why: "Dakwah butuh skill komunikasi dan konten. ChatGPT bagus untuk membantu draft materi khutbah, ceramah, atau konten dakwah digital." },
      { tool: "claude",   rank: 2, strength: "Analisis manhaj dakwah dan istinbat dari sirah",             why: "Claude kuat dalam menganalisis manhaj dakwah para nabi dan rasul dari teks Al-Qur'an dan sirah." },
    ],
    tutorial: {
      overview: "Dakwah adalah ilmu dan seni — pelajari prinsipnya, lalu latih penyampaiannya.",
      steps: [
        { title: "Pahami ushul dakwah dulu",           body: "Sebelum bicara teknik, pahami fondasi: niat, target sasaran, pesan yang disampaikan, dan sarana yang tepat." },
        { title: "Pelajari manhaj dakwah para nabi",   body: "Al-Qur'an menceritakan manhaj dakwah Nabi Ibrahim, Musa, Isa, dan Nabi Muhammad ﷺ. Pelajari pola umumnya." },
        { title: "Kenali karakteristik sasaran",       body: "Dakwah yang efektif dimulai dari memahami siapa yang diajak. Apa kebutuhan, pertanyaan, dan tantangan mereka?" },
        { title: "Adaptasi ke media modern",           body: "Prinsip dakwah klasik berlaku untuk media apapun. Minta AI bantu adaptasi prinsip dakwah ke platform digital." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ad-Da'wah wal I'lam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الدَّعْوَةُ dan الْإِعْلَامُ, serta hubungan keduanya (الْإِعْلَامُ الْإِسْلَامِيُّ).
2. Unsur komunikasi dakwah: الْمُرْسِلُ (da'i)، الرِّسَالَةُ، الْوَسِيلَةُ، الْمُسْتَقْبِلُ (mad'u)، الْأَثَرُ.
3. Tema pokok: sifat da'i, klasifikasi mad'u, uslub dakwah, media dakwah, dan etika penyiaran Islam.
4. Kitab rujukan seperti Ushul Ad-Da'wah ('Abd Al-Karim Zaidan) — sebut isinya hanya kalau kamu yakin.

Format: bagan, lalu tabel unsur | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Uslub Dakwah: Hikmah, Mau'izhah & Mujadalah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tiga uslub dakwah dalam ayat "ادْعُ إِلَى سَبِيلِ رَبِّكَ بِالْحِكْمَةِ وَالْمَوْعِظَةِ الْحَسَنَةِ وَجَادِلْهُمْ بِالَّتِي هِيَ أَحْسَنُ" (An-Nahl: 125):
1. Makna tiap uslub menurut para mufassir — hanya yang kamu yakini.
2. Sasaran yang cocok untuk tiap uslub dan contohnya dari sirah.
3. Uslub lain yang dibahas di muqarrar (targhib-tarhib, kisah, perumpamaan, tanya jawab) dengan contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Sifat Da'i & Klasifikasi Mad'u",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua rukun manusia dalam dakwah:
1. صِفَاتُ الدَّاعِيَةِ: ilmu, ikhlas, keteladanan, sabar, hikmah, kasih sayang — masing-masing dengan dalil yang kamu yakini.
2. أَصْنَافُ الْمَدْعُوِّينَ: dari sisi akidah (Muslim, non-Muslim), pengetahuan (ulama, awam), kedudukan (pemimpin, rakyat), dan usia — serta pendekatan untuk tiap golongan.
3. Kesalahan da'i yang sering membuat mad'u menjauh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami I'lam Islami & Etika Media",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْإِعْلَامُ الْإِسْلَامِيُّ:
1. Ta'rif, tujuan, dan ciri-cirinya.
2. Prinsip etika media dari Al-Qur'an dan sunnah: tabayyun, kejujuran, larangan ghibah dan fitnah, menjaga aib — dalil hanya yang kamu yakini.
3. Tantangan media modern (hoaks, sensasi, algoritma) dan sikap da'i menghadapinya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Unsur & Uslub",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. arkan ad-da'wah, asalib ad-da'wah, al-i'lam al-islami]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (unsur, sifat, uslub, prinsip etika) beserta dalil kunci — hanya yang kamu yakini.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tabel Golongan Mad'u & Pendekatannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan:
1. Kolom: golongan mad'u | ciri | uslub yang cocok | contoh dari sirah (hanya yang kamu yakini).
2. Setelah tabel: kuis — kamu gambarkan satu mad'u, aku tentukan golongan dan pendekatannya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Dakwah & I'lam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar + dalil, dan satu kasus dakwah pendek.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Pilih Pendekatan untuk Mad'u",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 6 kasus mad'u yang berbeda (mis. pemuda ragu agama, pejabat, orang tua awam, non-Muslim yang penasaran).
1. Untuk tiap kasus aku menentukan uslub, wasilah, dan kalimat pembuka yang tepat, beserta alasannya.
2. Satu kasus sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan dari muqarrar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاسْتَدِلَّ لَهُ" dan 1 soal "اُذْكُرْ صِفَاتِ ... مَعَ الدَّلِيلِ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Susun Materi Kultum (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menyusun materi kultum atau konten dakwah singkat (di bawah). Koreksi seperti dosen:
1. Apakah uslub dan bahasanya cocok untuk sasaran yang kusebut?
2. Apakah dalilnya tepat, dan apakah ada klaim yang perlu dicek?
3. Struktur: pembuka yang menarik, satu pesan inti, dan penutup yang mengajak.
4. Versi perbaikan yang ringkas.

Sasaran dan materiku:
[TEMPEL MATERIKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Dakwah & I'lam (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاسْتَدِلَّ لَهُ"، "اُذْكُرْ صِفَاتِ الدَّاعِيَةِ مَعَ الدَّلِيلِ"، "تَحَدَّثْ عَنْ أَصْنَافِ الْمَدْعُوِّينَ"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN BAB-BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: ta'rif, dalil, sifat da'i, atau "bagaimana kamu berdakwah kepada ...".
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Dakwah & I'lam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + dalil, daftar, golongan mad'u, etika media, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Dalil yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Dakwah & I'lam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → dalil → rincian (sifat, golongan, uslub) → kisah dan contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) dalil, kisah, atau nama yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu bab dakwah dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk dalil yang kupakai.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Dakwah Para Rasul sebagai Model",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji manhaj dakwah Nabi [SEBUTKAN NABI, mis. Nuh, Ibrahim, Musa, Muhammad ﷺ] dari Al-Qur'an:
1. Ayat-ayat pokok (surat:ayat; redaksi hanya yang kamu yakini) dan situasi mad'u-nya.
2. Uslub yang dipakai dan kesabarannya menghadapi penolakan.
3. Lima pelajaran untuk da'i hari ini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Tantangan Dakwah Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji tantangan dakwah [SEBUTKAN TANTANGAN, mis. keraguan agama di kalangan muda, polarisasi, dakwah yang terlalu keras atau terlalu longgar]:
1. Akar masalahnya dari sisi mad'u, da'i, dan lingkungan.
2. Prinsip dari muqarrar yang relevan.
3. Tiga pendekatan praktis yang santun dan berdasar ilmu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Rancang Konten Dakwah Digital yang Beretika",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku merancang satu seri konten dakwah untuk [SEBUTKAN PLATFORM] dengan sasaran [SEBUTKAN SASARAN].
1. Pesan inti tiap konten dan uslub yang dipakai.
2. Format yang sesuai platform (durasi, visual, caption).
3. Checklist etika sebelum mengunggah: sumber dalil dicek, tidak membuka aib, tidak memancing debat kusir.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "adyan",
    name: "Adyan (Perbandingan Agama)",
    nameArabic: "الأديان والمذاهب",
    category: "tarikhi",
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: [],
    tingkat: ["3", "4", "pasca"],
    description: "Studi perbandingan agama dari perspektif Islam — Yahudi, Nasrani, Hindu, Buddha. Akademis, objektif, dan dengan adab dialog yang benar.",
    descriptionArabic: "دراسة مقارنة الأديان",
    kitabUtama: [
      { nama: "Izharul Haq",         arabic: "إظهار الحق",        penulis: "Rahmatullah Al-Hindi" },
      { nama: "Al-Jawabus Shahih",   arabic: "الجواب الصحيح",    penulis: "Ibnu Taimiyyah" },
    ],
    recommendedAI: [
      { tool: "claude",      rank: 1, strength: "Analisis komparatif teologis dan adab dialog antaragama", why: "Adyan butuh kemampuan memahami perspektif agama lain dengan akurat dan akademis. Claude kuat dalam presentasi multi-perspektif yang seimbang." },
      { tool: "perplexity",  rank: 2, strength: "Verifikasi data tentang ajaran agama dari sumber terpercaya", why: "Perplexity membantu memverifikasi klaim tentang ajaran agama tertentu dengan referensi ke sumber akademik." },
    ],
    tutorial: {
      overview: "Adyan dipelajari untuk memahami, bukan untuk menyerang. Objektivitas dan adab adalah kunci.",
      steps: [
        { title: "Pahami dari sumber primer agama itu sendiri", body: "Belajar tentang agama lain dari sumber mereka sendiri (Taurat, Injil, Veda), bukan hanya dari kritik Muslim. Ini membangun pemahaman yang adil." },
        { title: "Gunakan pendekatan akademis",                 body: "Pisahkan antara: (1) apa yang diyakini penganut agama itu, (2) apa yang kita yakini tentang agama itu, (3) apa yang kata akademisi." },
        { title: "Adab dalam dialog adalah fardu",             body: "Dialog antaragama wajib dengan hikmah, jujur, dan hormat. Al-Qur'an sendiri memerintahkan mujadalah billatii hiya ahsan." },
        { title: "Bedakan antara polemik dan akademik",        body: "Polemik (menyerang) berbeda dari kajian akademis. Di Azhar, kita belajar untuk memahami, bukan untuk debat yang tidak produktif." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Muqaranat Al-Adyan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis dan objektif:
1. Ta'rif ilmu perbandingan agama, tujuannya, dan manhaj kajian: memakai sumber agama itu sendiri, adil, lalu menimbangnya dengan dalil.
2. Pembagian agama: samawi dan wadh'i, serta pokok bahasan tiap agama di muqarrar (sumber kitab, akidah, syariat, sejarah).
3. Adab mengkaji agama lain: jujur mengutip, membedakan ajaran dari perilaku sebagian pemeluknya, dan tidak menghina.

Format: bagan, lalu tabel agama | kitab suci | pokok akidah | catatan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Yahudi: Kitab, Akidah & Klaim Pokok",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan agama Yahudi sesuai muqarrar:
1. Sumber-sumbernya: Perjanjian Lama (termasuk Sifr At-Takwin) dan Talmud — isi dan kedudukannya bagi mereka.
2. Pokok akidah dan klaim teologis yang dibahas di muqarrar, misalnya klaim "bangsa pilihan" dan janji-janji kepada Nabi Ibrahim ‘alaihissalam, beserta tanggapan ilmiah dari Al-Qur'an dan analisis teks.
3. Sikap kita terhadap teks kitab suci mereka.

Bedakan dengan jelas agama Yahudi sebagai keyakinan dari gerakan politik modern. Kutip teks hanya yang kamu yakini sumbernya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Nasrani: Injil & Trinitas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan agama Nasrani sesuai muqarrar:
1. Perjanjian Baru: empat Injil — penulis yang dinisbatkan, waktu penulisan menurut kajian, ciri tiap Injil, dan perbedaan di antaranya.
2. Akidah Trinitas: ringkasan menurut sumber mereka sendiri, sejarah perumusannya di konsili-konsili, lalu diskusi objektif dari sisi teks dan akal.
3. Kerangka jawaban soal "اُكْتُبْ مُقَارَنَةً لِلْأَنَاجِيلِ الْأَرْبَعَةِ مَعَ بَيَانِ مُلَاحَظَتِكَ" dan "لَخِّصْ عَقِيدَةَ التَّثْلِيثِ وَنَاقِشْهَا مُنَاقَشَةً مَوْضُوعِيَّةً".

Tahun dan data sejarah hanya yang kamu yakini; tandai "perlu dicek" bila ragu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Adab Hiwar & Diskusi Objektif",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian meminta "مُنَاقَشَةً مَوْضُوعِيَّةً". Ajari aku berdiskusi secara objektif:
1. Dasar hiwar dalam Al-Qur'an (mis. ajakan kepada kalimat yang sama) — ayat hanya yang kamu yakini redaksinya.
2. Langkah munaqasyah: paparkan pendapat mereka dari sumber mereka, tunjukkan titik lemah dari teks dan akal, lalu tegaskan pandangan Islam dengan dalil.
3. Kesalahan yang membuat jawaban tidak objektif: generalisasi, sumber tidak jelas, dan bahasa menghina.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Kitab & Pokok Ajaran",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel hafalan untuk agama di muqarrar-ku: [SEBUTKAN AGAMA & BAB, mis. Yahudi: Taurat, Talmud; Nasrani: Injil, Trinitas].
1. Kolom: kitab atau konsep (Arab berharakat) | isi singkat | kedudukan bagi pemeluknya | poin tanggapan ilmiah.
2. Isi hanya data yang kamu yakini; tandai "cek" bila ragu.
3. Setelah tabel: kuis "تَحَدَّثْ بِاخْتِصَارٍ عَنْ ..." — satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Istilah Kunci Perbandingan Agama",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar istilah yang harus kuhafal:
1. Istilah: الْعَهْدُ الْقَدِيمُ، الْعَهْدُ الْجَدِيدُ، الْأَسْفَارُ، التَّلْمُودُ، الْأَنَاجِيلُ، التَّثْلِيثُ، الْأُقْنُومُ، الْمَجَامِعُ، التَّحْرِيفُ، الْأَدْيَانُ السَّمَاوِيَّةُ وَالْوَضْعِيَّةُ.
2. Untuk tiap istilah: ta'rif dalam Arab berharakat + terjemah, dan satu kalimat konteks.
3. Lalu uji aku satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Adyan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN AGAMA & BAB]. Buatkan jadwal muraja'ah:
1. Bagi per agama dan per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: dua "تَحَدَّثْ بِاخْتِصَارٍ", satu tabel perbandingan, satu munaqasyah singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal 'Tahaddats bi Ikhtishar'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat soal seperti kertas ujian: "تَحَدَّثْ بِاخْتِصَارٍ عَنِ النِّقَاطِ التَّالِيَةِ" dengan 4 poin dari bab [SEBUTKAN BAB], masing-masing 5 درجة.
1. JANGAN beri jawaban. Tunggu jawabanku.
2. Koreksi per poin: isi yang kurang, data yang keliru, dan panjang jawaban (ringkas tapi lengkap).
3. Beri jawaban model singkat dalam bahasa Arab untuk tiap poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Munaqasyah Objektif (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab soal munaqasyah (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Apakah pendapat pihak lain kupaparkan dengan adil dan dari sumber mereka?
2. Kekuatan argumen dari teks dan akal: mana yang kuat, lemah, atau terlewat.
3. Apakah bahasaku objektif dan beradab?
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Muqaranah dalam Tabel",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menyusun perbandingan untuk [SEBUTKAN TOPIK, mis. empat Injil, konsep ketuhanan tiga agama samawi].
1. Beri aku kolom-kolom perbandingan yang tepat, lalu minta aku mengisinya. JANGAN beri isinya dulu.
2. Tunggu tabelku, lalu koreksi isian yang keliru atau kosong.
3. Minta aku menulis "مُلَاحَظَاتٌ" (catatan analitis) dari tabel itu, lalu nilai.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Adyan (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN AGAMA & BAB]:
1. Empat السؤال dengan bobot (total 100), redaksi Arab seperti kertas asli.
2. Isi: "تَحَدَّثْ بِاخْتِصَارٍ عَنِ النِّقَاطِ التَّالِيَةِ"; satu kutipan klaim lalu "فِي ضَوْءِ هَذِهِ الْعِبَارَةِ أَجِبْ"; "اُكْتُبْ مُقَارَنَةً ... مَعَ بَيَانِ مُلَاحَظَتِكَ"; "لَخِّصْ ... وَنَاقِشْهَا مُنَاقَشَةً مَوْضُوعِيَّةً".
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Adyan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan syafawi.

Berperanlah sebagai mumtahin syafawi untuk muqarrar [SEBUTKAN AGAMA & BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab: tentang kitab, konsep akidah, sejarah, atau tanggapan ilmiah.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Adyan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN AGAMA & BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (tahaddats bi ikhtishar, rad 'ala za'm, muqaranah, munaqasyah) dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal persis dan argumen yang wajib dikuasai.
3. Kerangka jawaban munaqasyah dan muqaranah yang dapat nilai penuh.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Adyan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan menjadi: agama → bab → pandangan mereka (dari sumber mereka) → tanggapan ilmiah yang disampaikan syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) data yang terpotong atau meragukan (nama kitab, tahun, kutipan). Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi, aku menjelaskan ulang satu pembahasan dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru — termasuk apakah aku adil memaparkan pandangan pihak lain.
2. Koreksi yang keliru dengan alasan.
3. Ajukan 3 pertanyaan gaya kertas ujian — satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Konsep Tauhid sebagai Pembeda Utama",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan konsep ketuhanan dalam Islam, Yahudi, dan Nasrani secara objektif:
1. Pandangan tiap agama menurut sumbernya sendiri.
2. Titik temu dan titik pisah.
3. Argumen tauhid dari Al-Qur'an dan akal — ayat hanya yang kamu yakini redaksinya.
4. Tabel ringkas untuk muraja'ah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Toleransi & Koeksistensi dalam Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan bagaimana Islam memadukan keteguhan akidah dengan hidup berdampingan secara damai:
1. Dasar dari Al-Qur'an dan sunnah, serta contoh dari sejarah — hanya yang kamu yakini.
2. Beda toleransi dalam muamalah dengan mencampuradukkan akidah.
3. Penerapan untuk mahasiswa yang hidup di tengah masyarakat majemuk.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kritik Teks Kitab Suci: Metode Ulama Muslim",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan metode ulama Muslim dalam mengkaji kitab-kitab suci sebelumnya:
1. Pandangan Al-Qur'an tentang kitab-kitab terdahulu dan konsep tahrif.
2. Metode kritik: sanad kitab, perbedaan naskah, dan pertentangan internal — seperti yang dibahas dalam Izhar Al-Haq atau Al-Jawab Ash-Shahih, hanya isi yang kamu yakini.
3. Sikap kita: tidak membenarkan dan tidak mendustakan yang tidak ada dalilnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },
  {
    id: "tsaqafah-islamiyah",
    name: "Tsaqafah Islamiyah",
    nameArabic: "الثقافة الإسلامية",
    descriptionArabic: "الوعي الشامل بمكونات الحضارة الإسلامية وتحدياتها المعاصرة",
    description: "Wawasan peradaban & pemikiran Islam secara menyeluruh",
    category: "aqdi",
    kitabUtama: [
      { nama: "Al-Tsaqafah Al-Islamiyah", arabic: "الثقافة الإسلامية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["1"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tsaqafah Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الثَّقَافَةُ secara bahasa dan istilah, lalu ta'rif الثَّقَافَةُ الْإِسْلَامِيَّةُ, dan bedanya dengan الْحَضَارَةُ dan الْمَدَنِيَّةُ.
2. Sumber-sumber tsaqafah Islamiyah (Al-Qur'an, sunnah, ijma', turats ulama, pengalaman sejarah umat).
3. Ciri-ciri khasnya (خَصَائِصُ): رَبَّانِيَّةٌ، شُمُولٌ، وَسَطِيَّةٌ، إِنْسَانِيَّةٌ، ثَبَاتٌ وَمُرُونَةٌ.
4. Pentingnya mempelajari tsaqafah Islamiyah bagi mahasiswa.

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Unsur & Ciri Khas Tsaqafah Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk ciri khas [SEBUTKAN CIRI, mis. ar-rabbaniyyah, asy-syumul, al-wasathiyyah]:
1. Ta'rif ciri itu (Arab berharakat + terjemah).
2. Dalil dari Al-Qur'an dan sunnah — hanya yang kamu yakini redaksinya.
3. Wujudnya dalam akidah, ibadah, akhlak, dan muamalah.
4. Bandingkan dengan pandangan peradaban lain secara adil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tantangan: Ghazw Fikri & Taghrib",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan tantangan yang dibahas di muqarrar:
1. Ta'rif الْغَزْوُ الْفِكْرِيُّ dan التَّغْرِيبُ, serta sarana-sarananya.
2. Dampaknya terhadap identitas pemuda Muslim.
3. Cara menghadapinya tanpa menutup diri: mengambil yang bermanfaat dari peradaban lain dan menolak yang berbenturan dengan Islam.
4. Kerangka jawaban soal "كَيْفَ نُوَاجِهُ ..." dalam poin.

Bahas secara akademis dan berimbang.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Sumber & Ciri Khas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. ta'rif & sumber, khasha'ish, tantangan]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (sumber, ciri, sarana ghazw fikri) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tsaqafah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar bernomor, dan satu soal perbandingan.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "فَرِّقْ بَيْنَ الثَّقَافَةِ وَالْحَضَارَةِ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Tantangan Pemikiran (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu fenomena budaya atau pemikiran yang kutemui (fenomena dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah fenomenanya kugambarkan dengan adil?
2. Apakah kaitannya dengan ciri-ciri tsaqafah Islamiyah dan tantangan ghazw fikri tepat?
3. Sikap yang kuusulkan: seimbang atau terlalu menutup atau terlalu longgar?
4. Versi perbaikan yang ringkas.

Fenomena dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tsaqafah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاذْكُرْ مَصَادِرَهَا"، "تَحَدَّثْ عَنْ خَصَائِصِ ..."، "فَرِّقْ بَيْنَ"، "كَيْفَ نُوَاجِهُ ...؟"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tsaqafah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, sumber, khasha'ish, perbandingan, tantangan) dan satu contoh redaksinya dalam bahasa Arab.
2. Daftar bernomor yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tsaqafah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif (tsaqafah, hadharah, madaniyyah) → sumber & ciri khas → tantangan → contoh dan nasihat syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi, termasuk nama tokoh atau gerakan yang disebut. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Tsaqafah Islamiyah untuk Mahasiswa di Perantauan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menerapkan pelajaran tsaqafah dalam kehidupanku sebagai mahasiswa asing di Mesir dan nanti di tanah air:
1. Nilai-nilai tsaqafah Islamiyah yang paling relevan dan alasannya.
2. Cara bersikap terhadap budaya lokal Mesir, budaya asal, dan budaya global secara seimbang.
3. Satu gagasan kegiatan sederhana untuk komunitas mahasiswa yang menguatkan tsaqafah Islamiyah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "khithabah",
    name: "Khithabah (Seni Berpidato)",
    nameArabic: "الخطابة",
    descriptionArabic: "فن الخطاب والإلقاء وأساليب التأثير في المستمعين",
    description: "Ilmu & seni menyampaikan pidato/khutbah yang efektif",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Al-Khithabah", arabic: "الخطابة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["1", "2"],
    fakultas: ["dakwah", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ilmu Khithabah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini seperti yang diuji:
1. Ta'rif الْخَطَابَةُ secara bahasa dan istilah, unsur-unsurnya (khatib, khutbah, pendengar), dan jenis-jenis khutbah.
2. Hubungan khithabah dengan ilmu-ilmu syar'i dan bahasa lainnya (tafsir, hadits, fiqh, balaghah, sirah).
3. Sejarah khithabah: masa jahiliah, masa Nabi ﷺ, masa Khulafa' Rasyidin, lalu masa sesudahnya.
4. Khutbah Jumat: rukun, syarat, dan sunnahnya.

Format: bagan, lalu tabel masa | ciri khithabah | contoh tokoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Rukun Khutbah Jumat & Sifat Khatib",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "اُذْكُرْ أَرْكَانَ خُطْبَةِ الْجُمُعَةِ" dan "اُذْكُرْ مَا يَجِبُ عَلَى الْخَطِيبِ أَنْ يَتَحَلَّى بِهِ مَعَ الِاسْتِدْلَالِ". Jelaskan:
1. Rukun khutbah Jumat menurut madzhab yang dipakai di muqarrar-ku — sebut perbedaan madzhab secara singkat bila ada.
2. Syarat dan sunnah khutbah.
3. Sifat-sifat khatib (ilmu, ikhlas, keteladanan, kefasihan, keberanian, penguasaan diri, dan lainnya), masing-masing dengan satu dalil dari Al-Qur'an atau sunnah — dalil hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Khithabah Masa Nabi ﷺ & Khulafa' Rasyidin",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua masa ini seperti yang ditanyakan kertas ujian:
1. Ciri-ciri menonjol khithabah di masa Nabi ﷺ: tema, gaya, panjang khutbah, dan pengaruhnya.
2. Sebab-sebab majunya khithabah di masa Khulafa' Rasyidin.
3. Contoh khutbah yang masyhur dari masa itu — kutip hanya potongan yang kamu yakini riwayatnya; kalau ragu, sebut temanya saja.

Tulis jawaban dalam poin-poin yang siap dipakai di lembar jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Rukun, Syarat & Sifat Khatib + Dalilnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan:
1. Rukun khutbah Jumat, syarat, dan sunnahnya — dalam Arab berharakat + terjemah.
2. Sifat-sifat khatib, masing-masing dengan satu dalil singkat (hanya yang kamu yakini).
3. Ciri khithabah masa Nabi ﷺ dan sebab majunya di masa Khulafa' Rasyidin.
4. Lalu uji aku: kamu sebut judul daftar, aku sebutkan isinya. Satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Latihan & Muraja'ah Khithabah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan jadwal yang menggabungkan muraja'ah teori dan latihan menulis khutbah sampai imtihan:
1. Teori: bagi per bab dengan jadwal ulang H+1, H+3, H+7.
2. Praktik: tiap minggu menulis satu khutbah Jumat lengkap dengan tema yang berbeda.
3. Cara menguji diri tiap sesi: satu daftar bernomor + dalil, dan satu kerangka khutbah dalam 10 menit.
4. Dua hari terakhir untuk simulasi ujian.

Format: tabel (hari | teori | praktik | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Tulis Khutbah Jumat Lengkap",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "اُكْتُبْ خُطْبَةَ جُمُعَةٍ كَامِلَةَ الْأَرْكَانِ وَالشُّرُوطِ". Latih aku untuk tema [SEBUTKAN TEMA KHUTBAH]:
1. Beri aku kerangka kosong: muqaddimah dengan rukun-rukunnya, isi khutbah pertama, lalu khutbah kedua. JANGAN tuliskan khutbahnya.
2. Tunggu khutbah yang kutulis dalam bahasa Arab.
3. Periksa: rukun yang terpenuhi atau terlewat, ketepatan dalil, runtutnya gagasan, dan bahasa Arabnya (maksimal 8 koreksi).
4. Beri nilai dari 20 seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Evaluasi Teks Khutbah (Aku Tempel, AI Nilai)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Nilai teks khutbah di bawah (tulisanku atau khutbah yang kudengar) memakai teori khithabah:
1. Rukun dan syarat: terpenuhi atau tidak.
2. Unsur khutbah yang efektif: pembukaan, kesatuan tema, dalil, contoh, dan penutup.
3. Kekuatan dan kelemahan gaya bahasa.
4. Tiga saran perbaikan yang konkret.

Teks khutbah:
[TEMPEL KHUTBAH]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Teori Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 5 soal teori dengan redaksi Arab seperti kertas asli:
1. Pola: "اُذْكُرْ بِإِيجَازٍ فِي ضَوْءِ مَا دَرَسْتَ ..."، "اُذْكُرْ ... مَعَ الِاسْتِدْلَالِ لِكُلِّ مَا تَذْكُرُ"، "وَضِّحْ أَسْبَابَ ..."، "وَضِّحِ الْعَلَاقَةَ بَيْنَ الْخَطَابَةِ وَبَيْنَ ...".
2. Satu soal sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi per soal dan beri jawaban model singkat dalam bahasa Arab.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Khithabah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri Khithabah:
1. Empat السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Isi: rukun khutbah Jumat dan sifat khatib dengan dalil; sejarah khithabah (masa Nabi ﷺ dan Khulafa' Rasyidin); hubungan khithabah dengan ilmu syar'i; lalu "اُكْتُبْ خُطْبَةَ جُمُعَةٍ كَامِلَةَ الْأَرْكَانِ وَالشُّرُوطِ".
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih — termasuk khutbah yang kutulis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Khithabah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun strategi ujian Khithabah:
1. Untuk tiap bab: jenis soal yang cocok dan satu contoh redaksinya dalam bahasa Arab.
2. Daftar dan dalil yang wajib hafal.
3. Persiapan soal menulis khutbah: 3 tema yang kukuasai, dengan muqaddimah, dalil, dan penutup yang sudah siap kuhafal.
4. Cara membagi waktu antara soal teori dan menulis khutbah.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Khithabah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → daftar bernomor → dalil → contoh dan nasihat syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Khithabah di Era Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menerapkan teori khithabah pada ceramah atau kajian online:
1. Unsur khithabah yang tetap berlaku dan yang perlu disesuaikan (durasi, pembukaan, bahasa visual).
2. Ubah satu tema khutbah [SEBUTKAN TEMA KHUTBAH] menjadi ceramah video 7 menit: kerangka, kalimat pembuka, dan penutup.
3. Rambu syar'i dan etika: sumber ilmu, dalil yang shahih, dan adab berbeda pendapat.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "ushul-dakwah",
    name: "Ushul Dakwah wa Manahijuha",
    nameArabic: "أصول الدعوة ومناهجها",
    descriptionArabic: "الأسس والمناهج العلمية للدعوة إلى الله",
    description: "Fondasi, metode, dan strategi dakwah Islam",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Ushul Ad-Da'wah", arabic: "أصول الدعوة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["1"],
    fakultas: ["dakwah", "dirasat", "ushuluddin"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Ushul Dakwah wa Manahijuha",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الدَّعْوَةُ secara bahasa dan istilah, hukumnya, dan dalilnya — ayat hanya yang kamu yakini redaksinya.
2. Rukun dakwah: الدَّاعِي، الْمَدْعُوُّ، مَوْضُوعُ الدَّعْوَةِ، الْوَسَائِلُ وَالْأَسَالِيبُ.
3. Beda istilah الْمَنْهَجُ، الْأُسْلُوبُ، الْوَسِيلَةُ dalam ilmu dakwah, dengan satu contoh untuk tiap istilah.
4. Pembagian manahij dakwah yang biasa diajarkan: الْمَنْهَجُ الْعَاطِفِيُّ، الْعَقْلِيُّ، الْحِسِّيُّ (التَّجْرِيبِيُّ).

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manhaj 'Athifi, 'Aqli & Hissi (Tajribi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "قَارِنْ بَيْنَ الْمَنْهَجِ الْعَاطِفِيِّ وَالْمَنْهَجِ التَّجْرِيبِيِّ أَوِ الْحِسِّيِّ مِنْ حَيْثُ: تَعْرِيفُهُ، مَوَاطِنُ اسْتِعْمَالِهِ، أَبْرَزُ خَصَائِصِهِ". Jelaskan ketiga manhaj:
1. Ta'rif tiap manhaj.
2. Sasaran dakwah dan situasi yang cocok untuk tiap manhaj (مَوَاطِنُ الِاسْتِعْمَالِ).
3. Ciri-ciri menonjol (الْخَصَائِصُ).
4. Contoh penggunaannya dalam Al-Qur'an atau sirah — hanya yang kamu yakini.

Format: tabel perbandingan tiga kolom, lalu jawaban model singkat dalam bahasa Arab + terjemah untuk soal di atas.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Adab Da'i saat Berbeda Pendapat & Manhaj terhadap Turats",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua tema yang pernah diuji:
1. آدَابُ الدَّاعِيَةِ عِنْدَ الْخِلَافِ: sebutkan adab-adabnya, masing-masing dengan dalil atau contoh dari salaf — hanya yang kamu yakini sumbernya.
2. الِاسْتِفَادَةُ مِنْ كُتُبِ التُّرَاثِ: cara berinteraksi dengan turats Islam (آلِيَّاتُ التَّعَامُلِ) dan cara terbaik membaca kitab turats (الطَّرِيقَةُ الْمُثْلَى فِي الْقِرَاءَةِ).
3. Untuk tiap tema: kerangka jawaban dalam poin yang siap ditulis di lembar ujian.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Rukun & Daftar Bernomor",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. manahij dakwah, adab da'i, rukun dakwah]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Semua daftar bernomor di bab itu (rukun, khasha'ish, adab, aliyat) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku: kamu sebut judul daftar, aku sebutkan isinya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Ushul Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar bernomor, satu soal perbandingan.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Soal Uraian Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 3 soal uraian dari bab [SEBUTKAN BAB] dengan redaksi Arab seperti kertas asli:
1. Pola: "... اِشْرَحْ ذَلِكَ مُبَيِّنًا الْآتِيَ"، "تَحَدَّثْ عَنْ ثَلَاثَةٍ مِنْهَا مُعَزِّزًا إِجَابَتَكَ بِالْأَمْثِلَةِ"، "قَارِنْ بَيْنَ ... مِنْ حَيْثُ ...".
2. Cantumkan bobot درجة tiap soal.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi: poin yang kurang, contoh yang lemah, dan susunan jawaban.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Studi Kasus Dakwah Nabi ﷺ",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku membaca manhaj dakwah dari sirah. Ambil peristiwa [SEBUTKAN PERISTIWA, mis. dakwah di Thaif, surat kepada Heraklius]:
1. Ceritakan peristiwanya singkat — hanya detail yang kamu yakini riwayatnya.
2. Tanyakan padaku: manhaj apa yang dipakai (عاطفي/عقلي/حسي), uslub dan wasilahnya, serta pelajaran untuk da'i. JANGAN beri jawaban dulu.
3. Tunggu jawabanku, lalu koreksi dan lengkapi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Rancang Strategi Dakwah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menyusun rencana dakwah untuk sasaran tertentu (di bawah). Koreksi seperti dosen:
1. Apakah manhaj, uslub, dan wasilah yang kupilih cocok dengan keadaan mad'u?
2. Rukun dakwah mana yang sudah dan belum kuperhatikan?
3. Risiko dan adab yang terlewat.
4. Versi perbaikan yang ringkas.

Rencanaku:
[TEMPEL RENCANAKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Ushul Dakwah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Isi: satu soal "اِشْرَحْ ... مُبَيِّنًا الْآتِيَ" dengan dua bagian; satu soal "تَحَدَّثْ عَنْ ثَلَاثَةٍ ... مُعَزِّزًا إِجَابَتَكَ بِالْأَمْثِلَةِ"; satu soal "قَارِنْ بَيْنَ ... مِنْ حَيْثُ: تَعْرِيفُهُ، مَوَاطِنُ اسْتِعْمَالِهِ، خَصَائِصُهُ".
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Ushul Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, daftar + contoh, perbandingan, syarah) dan satu contoh redaksinya dalam bahasa Arab.
2. Cara menulis jawaban "مُعَزِّزًا بِالْأَمْثِلَةِ" dan jawaban perbandingan berbentuk tabel yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Ushul Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → daftar bernomor → dalil → contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Terapkan Manhaj Dakwah di Media Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin berdakwah kepada [SEBUTKAN SASARAN, mis. mahasiswa umum, remaja, komunitas pekerja] lewat media sosial.
1. Manhaj yang paling cocok (عاطفي/عقلي/حسي) untuk sasaran ini dan alasannya.
2. Tiga contoh konten dengan uslub yang berbeda.
3. Adab da'i yang harus dijaga, terutama saat ada perbedaan pendapat di kolom komentar.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "nizham-islamiyah",
    name: "Nizham Islamiyah (Sistem Islam)",
    nameArabic: "النظم الإسلامية",
    descriptionArabic: "الأنظمة السياسية والاجتماعية والاقتصادية في الإسلام",
    description: "Sistem-sistem dalam Islam: politik, sosial, ekonomi, pendidikan",
    category: "tarikhi",
    kitabUtama: [
      { nama: "An-Nuzhum Al-Islamiyyah", arabic: "النظم الإسلامية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["2", "1"],
    fakultas: ["dakwah", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar An-Nuzhum Al-Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis:
1. Ta'rif النِّظَامُ dan النُّظُمُ الْإِسْلَامِيَّةُ, serta sumber-sumbernya.
2. Sistem-sistem yang biasa dibahas: النِّظَامُ السِّيَاسِيُّ، الِاقْتِصَادِيُّ، الِاجْتِمَاعِيُّ، الْقَضَائِيُّ، الْإِدَارِيُّ.
3. Untuk tiap sistem: prinsip-prinsip pokoknya dan satu contoh penerapannya dalam sejarah — hanya yang kamu yakini.
4. Ciri umum sistem Islam: bersumber dari wahyu, menyeluruh, menjaga keadilan dan maslahat.

Format: tabel sistem | prinsip | contoh sejarah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami An-Nizham As-Siyasi: Prinsip & Lembaga",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan sistem politik dalam kajian fiqh siyasah klasik, seperti yang dibahas di muqarrar:
1. Prinsip pokok: الشُّورَى، الْعَدْلُ، الْمُسَاوَاةُ، الْحُرِّيَّةُ، الطَّاعَةُ فِي الْمَعْرُوفِ — dengan dalil yang kamu yakini.
2. Lembaga dan jabatan dalam sejarah (khilafah, wizarah, qadha', hisbah, diwan) dan fungsinya.
3. Cara pemilihan pemimpin dalam sejarah Khulafa' Rasyidin — hanya detail yang kamu yakini riwayatnya.

Bahas secara akademis dan berimbang; ini kajian sejarah dan pemikiran, bukan fatwa politik.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami An-Nizham Al-Iqtishadi & Al-Ijtima'i",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua sistem ini:
1. Ekonomi: prinsip kepemilikan, larangan riba dan ihtikar, zakat dan baitul mal, serta keadilan distribusi — dengan dalil yang kamu yakini.
2. Sosial: keluarga sebagai dasar, jaminan sosial (التَّكَافُلُ الِاجْتِمَاعِيُّ), hak dan kewajiban anggota masyarakat.
3. Bandingkan singkat dengan sistem kapitalis dan sosialis secara adil.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Jenis & Prinsip Tiap Sistem",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. nizham siyasi, nizham iqtishadi]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor: prinsip, lembaga, sumber pemasukan baitul mal, dan lainnya — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Nizham Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per sistem.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar prinsip, dan satu soal perbandingan.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاذْكُرْ ..." dan 1 soal "قَارِنْ بَيْنَ".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Penerapan Prinsip (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis bagaimana satu prinsip sistem Islam (mis. syura, takaful, larangan ihtikar) bisa diterapkan pada satu persoalan (persoalan dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah prinsipnya kupahami dan kudasarkan pada dalil dengan tepat?
2. Apakah penerapannya realistis dan tidak menabrak nash?
3. Versi perbaikan yang ringkas.

Tetap akademis; jangan memberi fatwa politik.

Persoalan dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Nizham Islamiyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاذْكُرْ مَصَادِرَهُ"، "تَحَدَّثْ عَنْ مَبَادِئِ ..."، "قَارِنْ بَيْنَ ..."، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Nizham Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap sistem: jenis soal yang cocok (ta'rif, prinsip + dalil, lembaga, perbandingan, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Prinsip dan dalil yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Nizham Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per sistem: ta'rif → prinsip & dalil → lembaga → contoh sejarah dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) nama, tahun, atau peristiwa yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Nilai Sistem Islam & Tantangan Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji secara akademis bagaimana nilai-nilai sistem Islam berdialog dengan persoalan modern [SEBUTKAN PERSOALAN, mis. kemiskinan, tata kelola lembaga, jaminan sosial].
1. Nilai dan prinsip yang relevan, dengan dalil yang kamu yakini.
2. Contoh lembaga atau praktik modern di negeri Muslim yang menerapkannya — hanya yang kamu yakini.
3. Batas pembahasan: kajian akademik, bukan fatwa atau sikap politik praktis.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "jughrafiyah-islami",
    name: "Jughrafiyah Alam Islami",
    nameArabic: "جغرافية العالم الإسلامي",
    descriptionArabic: "توزيع المسلمين في العالم وخصائص المناطق الإسلامية",
    description: "Geografi dunia Islam: persebaran, karakteristik & signifikansi",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Jughrafiyyat Al-'Alam Al-Islami", arabic: "جغرافية العالم الإسلامي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Jughrafiyah Al-'Alam Al-Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Batas "العالم الإسلامي" dan cara para geograf mendefinisikannya (negara mayoritas Muslim, anggota OKI, dan minoritas Muslim).
2. Pembagian kawasan: Asia Barat & Timur Tengah, Afrika Utara, Afrika sub-Sahara, Asia Tengah, Asia Selatan, Asia Tenggara, dan komunitas minoritas di Eropa & Amerika.
3. Keistimewaan letak dunia Islam: posisi di tengah benua, selat dan terusan penting, serta kekayaan alamnya.
4. Faktor masuknya Islam ke tiap kawasan (dakwah, perdagangan, hijrah).

Angka (jumlah penduduk, persentase, luas) hanya kalau kamu yakin; sebut sebagai perkiraan dan tahun datanya, lalu sarankan aku mengecek sumber resmi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Kawasan secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah kawasan [SEBUTKAN KAWASAN, mis. Asia Tenggara, Afrika Barat, Asia Tengah] dengan urutan yang biasa diuji:
1. Letak dan negara-negaranya.
2. Cara dan masa masuknya Islam — hanya fakta sejarah yang kamu yakini.
3. Ciri alam, penduduk, dan ekonomi yang penting.
4. Peluang dan tantangan dakwah di kawasan itu.

Angka hanya sebagai perkiraan dengan tahun datanya; jangan mengarang statistik.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Peran Letak & Sumber Daya Dunia Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْأَهَمِّيَّةُ الِاسْتِرَاتِيجِيَّةُ dunia Islam:
1. Jalur laut dan selat penting (mis. Terusan Suez, Selat Hormuz, Selat Malaka, Bab Al-Mandab) dan perannya.
2. Sumber daya alam utama dan pengaruhnya bagi ekonomi dunia.
3. Kerangka jawaban soal "بَيِّنْ أَهَمِّيَّةَ مَوْقِعِ الْعَالَمِ الْإِسْلَامِيِّ" dalam poin.

Data yang tidak kamu yakini, tandai "perlu dicek".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Kawasan, Negara & Ciri",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kawasan di muqarrar-ku: [SEBUTKAN KAWASAN-KAWASAN]. Buatkan tabel hafalan:
1. Kolom: kawasan | negara utama | ibu kota | cara masuknya Islam | satu ciri penting.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "أَكْمِلْ" dan "اِخْتَرْ". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Jughrafiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN KAWASAN-KAWASAN]. Buatkan jadwal muraja'ah:
1. Bagi per kawasan.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: menggambar peta sederhana dari ingatan, menyebut negara, dan satu uraian singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | kawasan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari kawasan [SEBUTKAN KAWASAN], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "تَحَدَّثْ عَنْ ..." dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 3 soal "أَكْمِلْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat soal yang jawabannya kamu yakini benar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Analisis Peluang & Tantangan Dakwah per Kawasan (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis peluang dan tantangan dakwah di satu kawasan (analisisku di bawah). Koreksi seperti dosen:
1. Apakah faktor geografi, penduduk, dan sejarah yang kupakai tepat?
2. Apakah analisisku adil dan tidak menggeneralisasi masyarakat setempat?
3. Data yang perlu kucek ulang.
4. Versi perbaikan yang ringkas.

Analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Jughrafiyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN KAWASAN-KAWASAN]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ ..."، "بَيِّنْ أَهَمِّيَّةَ ..."، "عَلِّلْ"، "أَكْمِلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. Hanya fakta yang kamu yakini.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Jughrafiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN KAWASAN-KAWASAN]. Bantu aku menyusun strategi ujian:
1. Untuk tiap kawasan: jenis soal yang cocok dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal dan cara mengingatnya (peta, singkatan, tabel).
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Jughrafiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per kawasan: letak → negara → masuknya Islam → ciri → tantangan.
2. Lengkapi istilah Arab dengan harakat.
3. Tandai (?) angka, nama tempat, atau tahun yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Komunitas Muslim Minoritas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji komunitas Muslim minoritas di [SEBUTKAN NEGARA/KAWASAN]:
1. Sejarah kehadiran Muslim di sana — hanya fakta yang kamu yakini.
2. Tantangan utama (pendidikan agama, identitas, integrasi) dan lembaga yang melayani mereka.
3. Pelajaran bagi da'i lulusan Al-Azhar yang akan berdakwah di sana.

Angka hanya sebagai perkiraan dengan tahun datanya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tiarat-fikriyyah",
    name: "Tiarat Fikriyyah (Arus Pemikiran)",
    nameArabic: "التيارات الفكرية",
    descriptionArabic: "دراسة التيارات الفكرية المعاصرة وموقف الإسلام منها",
    description: "Analisis aliran-aliran pemikiran modern yang mempengaruhi dunia Islam",
    category: "aqdi",
    kitabUtama: [
      { nama: "At-Tiarat Al-Fikriyyah", arabic: "التيارات الفكرية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tiarat Fikriyyah Mu'ashirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis dan berimbang:
1. Ta'rif التَّيَّارَاتُ الْفِكْرِيَّةُ dan pentingnya mengkaji arus pemikiran bagi da'i.
2. Arus-arus yang biasa dibahas: الْعَلْمَانِيَّةُ، اللِّيبْرَالِيَّةُ، الْمَارْكْسِيَّةُ، الْحَدَاثَةُ، الْإِلْحَادُ، الْقَوْمِيَّةُ، serta arus ekstrem yang mengatasnamakan agama.
3. Untuk tiap arus: asal-usul, pokok pemikiran, dan pintu masuknya ke dunia Islam — secara ringkas.
4. Kerangka umum menilai arus pemikiran: paparkan dengan adil, uji dengan dalil dan akal, lalu tunjukkan sikap Islam yang moderat.

Format: tabel arus | asal | pokok pemikiran | titik benturan dengan Islam.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Arus secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah arus [SEBUTKAN ARUS, mis. sekularisme, liberalisme, ateisme] dengan urutan yang biasa diuji:
1. Ta'rif secara bahasa dan istilah (Arab berharakat + terjemah).
2. Latar kemunculan dan tokoh-tokoh pokoknya — nama dan tahun hanya yang kamu yakini.
3. Pokok-pokok pemikirannya (الْأُسُسُ وَالْأَفْكَارُ), dipaparkan secara adil.
4. Pengaruhnya di dunia Islam dan sikap Islam terhadapnya, dengan dalil dan argumen akal.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Wasathiyyah Azhar Menghadapi Arus Ekstrem",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua kutub ekstrem yang dibahas dalam kajian arus pemikiran: ekstrem yang meninggalkan agama dan ekstrem yang berlebihan dalam beragama (الْغُلُوُّ وَالتَّطَرُّفُ).
1. Ciri-ciri pemikiran tiap kutub.
2. Makna الْوَسَطِيَّةُ dan dalilnya — ayat dan hadits hanya yang kamu yakini.
3. Cara da'i menghadapi keduanya: ilmu, hikmah, dan dialog.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif & Pokok Tiap Arus",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan untuk arus-arus di muqarrar-ku: [SEBUTKAN ARUS-ARUS].
1. Satu kartu per arus: ta'rif (Arab berharakat) | asal | 3 pokok pemikiran | titik benturan dengan Islam | satu argumen bantahan.
2. Tokoh dan tahun hanya yang kamu yakini.
3. Lalu uji aku: kamu sebut satu pernyataan, aku tebak arusnya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tiarat Fikriyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Arus di muqarrar-ku: [SEBUTKAN ARUS-ARUS]. Buatkan jadwal muraja'ah:
1. Bagi per arus.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, pokok pemikiran, dan satu bantahan dalam poin.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | arus | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kenali Arus dari Pernyataan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 8 pernyataan pendek yang mewakili pemikiran arus-arus di muqarrar-ku ([SEBUTKAN ARUS-ARUS]).
1. Untuk tiap pernyataan aku harus menyebut: arusnya, pokok pemikiran yang tercermin, dan satu tanggapan singkat.
2. Satu pernyataan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari arus [SEBUTKAN ARUS], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَبَيِّنْ نَشْأَتَهُ" dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 1 soal "مَا مَوْقِفُ الْإِسْلَامِ مِنْ ...؟ نَاقِشْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menanggapi Syubhat Fikriyyah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menanggapi satu pemikiran atau syubhat (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Apakah pemikiran itu kupaparkan dengan adil?
2. Kekuatan argumenku dari dalil dan akal: mana yang kuat, lemah, atau terlewat.
3. Apakah bahasaku ilmiah, moderat, dan beradab?
4. Perkiraan nilai dan versi perbaikan dalam poin.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tiarat Fikriyyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari arus-arus di muqarrar-ku ([SEBUTKAN ARUS-ARUS]):
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَبَيِّنْ نَشْأَتَهُ وَأَبْرَزَ أَفْكَارِهِ"، "مَا مَوْقِفُ الْإِسْلَامِ مِنْ ...؟"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tiarat Fikriyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Arus di muqarrar semester ini: [SEBUTKAN ARUS-ARUS]. Bantu aku menyusun strategi ujian:
1. Untuk tiap arus: jenis soal yang cocok (ta'rif + nasy'ah, pokok pemikiran, sikap Islam, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "مَوْقِفُ الْإِسْلَامِ مِنْ ..." yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tiarat Fikriyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per arus: ta'rif → nasy'ah → pokok pemikiran → pengaruh → sikap Islam.
2. Lengkapi harakat istilah.
3. Tandai (?) nama tokoh, tahun, atau kutipan yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Arus Pemikiran di Media Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ada unggahan populer yang membawa gagasan dari arus pemikiran tertentu (ringkasannya kutempel di bawah). Bantu aku:
1. Kenali arusnya dan gagasan pokok yang dibawa.
2. Pisahkan bagian yang bisa diterima dari bagian yang berbenturan dengan Islam, beserta alasannya.
3. Susun tanggapan singkat yang santun untuk orang awam (5–7 kalimat), tanpa menyerang pribadi.

Ringkasan unggahan:
[TEMPEL UNGGAHAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "ilmu-ijtima",
    name: "Ilmu Ijtima' (Sosiologi Islam)",
    nameArabic: "علم الاجتماع الإسلامي",
    descriptionArabic: "دراسة المجتمع والظواهر الاجتماعية من منظور إسلامي",
    description: "Sosiologi dari perspektif Islam: masyarakat, keluarga, perubahan sosial",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Ilm Al-Ijtima' Al-Islami", arabic: "علم الاجتماع الإسلامي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ilm Al-Ijtima' Al-Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif عِلْمُ الِاجْتِمَاعِ, objek kajiannya, dan hubungannya dengan dakwah.
2. Peran Ibnu Khaldun dalam Al-Muqaddimah (mis. konsep الْعَصَبِيَّةُ dan siklus negara) — hanya isi yang kamu yakini.
3. Bedanya dengan sosiologi Barat modern: sumber pengetahuan, pandangan tentang manusia, dan nilai.
4. Tema pokok: keluarga, kelompok sosial, lembaga sosial, perubahan sosial, dan masalah sosial.

Format: bagan, lalu tabel tema | konsep kunci | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Konsep Sosial secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah konsep [SEBUTKAN KONSEP, mis. al-usrah, at-taghayyur al-ijtima'i, adh-dhabth al-ijtima'i, at-takaful] dengan urutan yang biasa diuji:
1. Ta'rif secara bahasa dan istilah (Arab berharakat + terjemah).
2. Pandangan Islam, dengan dalil yang kamu yakini.
3. Unsur-unsur atau faktor-faktornya.
4. Contoh nyata dalam masyarakat Muslim hari ini, dan peran da'i di dalamnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Perubahan Sosial & Masalah Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua tema ini:
1. التَّغَيُّرُ الِاجْتِمَاعِيُّ: ta'rif, faktor-faktornya, dan sunnatullah dalam perubahan masyarakat (dalil yang kamu yakini).
2. الْمُشْكِلَاتُ الِاجْتِمَاعِيَّةُ: satu masalah (mis. perceraian, kemiskinan, narkoba) — sebab, dampak, dan solusi Islam.
3. Kerangka jawaban soal "بَيِّنْ عَوَامِلَ ..." dan "كَيْفَ عَالَجَ الْإِسْلَامُ ...؟" dalam poin.

Data statistik hanya kalau kamu yakin, sebut tahun dan sumbernya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif & Konsep Kunci",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. al-usrah, at-taghayyur, al-musykilat]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (faktor, unsur, fungsi, solusi) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Ilmu Ijtima'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar faktor, dan satu analisis fenomena singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَبَيِّنْ ..." dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 1 soal "كَيْفَ عَالَجَ الْإِسْلَامُ ...؟".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Analisis Fenomena Sosial (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu fenomena sosial dengan konsep dari muqarrar (fenomena dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah konsep sosiologi yang kupakai tepat?
2. Apakah sebab, dampak, dan solusi Islam yang kutulis lengkap dan berdalil?
3. Apakah analisisku adil dan tidak menggeneralisasi?
4. Versi perbaikan yang ringkas.

Fenomena dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Ilmu Ijtima' (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَبَيِّنْ عَنَاصِرَهُ"، "بَيِّنْ عَوَامِلَ ..."، "كَيْفَ عَالَجَ الْإِسْلَامُ ...؟"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Ilmu Ijtima'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, faktor, solusi Islam, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Daftar bernomor yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Ilmu Ijtima'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → pandangan Islam & dalil → faktor/unsur → contoh fenomena dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) nama tokoh, teori, atau data yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Dakwah sebagai Perubahan Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk masyarakat [SEBUTKAN MASYARAKAT, mis. desa asalku, komunitas mahasiswa], bantu aku merancang dakwah yang memperhatikan kenyataan sosial:
1. Peta sosial singkat: kelompok, lembaga, dan masalah utama.
2. Konsep sosiologi dari muqarrar yang relevan dan dalil yang mendukung pendekatan bertahap.
3. Langkah perubahan yang realistis dalam 6 bulan, beserta cara mengukur hasilnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "manahij-bahs",
    name: "Manahij Bahts Ilmi",
    nameArabic: "مناهج البحث العلمي",
    descriptionArabic: "أساليب البحث العلمي وكتابة الرسائل الأكاديمية",
    description: "Metodologi penelitian ilmiah untuk karya akademis Islam",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Manahij Al-Bahts Al-Ilmi", arabic: "مناهج البحث العلمي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Manahij Al-Bahts Al-'Ilmi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْبَحْثُ الْعِلْمِيُّ dan الْمَنْهَجُ, serta syarat-syarat peneliti (صِفَاتُ الْبَاحِثِ).
2. Manahij utama: الِاسْتِقْرَائِيُّ، الِاسْتِنْبَاطِيُّ، الْوَصْفِيُّ، التَّارِيخِيُّ، التَّحْلِيلِيُّ، الْمُقَارَنُ — ta'rif, kapan dipakai, dan satu contoh judul penelitian syar'i untuk tiap manhaj.
3. Sumbangan ulama Muslim terhadap metodologi ilmiah (mis. manhaj muhadditsin dalam kritik riwayat).

Format: tabel manhaj | ta'rif | kapan dipakai | contoh judul.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Langkah Penelitian dari Judul sampai Kesimpulan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan خُطُوَاتُ الْبَحْثِ الْعِلْمِيِّ seperti yang biasa diuji:
1. Memilih tema dan syarat judul yang baik.
2. Rencana penelitian (الْخُطَّةُ): latar belakang, rumusan masalah, tujuan, pentingnya, kajian terdahulu (الدِّرَاسَاتُ السَّابِقَةُ), manhaj, dan sistematika bab.
3. Mengumpulkan bahan dari sumber asli dan sekunder, lalu mencatat.
4. Menulis, menyusun kesimpulan dan rekomendasi, serta daftar pustaka.

Format: daftar langkah bernomor dengan satu kalimat contoh untuk tiap langkah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Etika Ilmiah, Kutipan & Takhrij dalam Tulisan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْأَمَانَةُ الْعِلْمِيَّةُ dan teknik penulisan:
1. Cara mengutip langsung dan tidak langsung, serta menulis catatan kaki (الْهَوَامِشُ) untuk kitab turats: judul, penulis, penerbit/tahqiq, jilid, halaman.
2. Cara menulis rujukan ayat dan takhrij hadits di dalam penelitian.
3. Bentuk plagiarisme (السَّرِقَةُ الْعِلْمِيَّةُ) dan cara menghindarinya.
4. Aturan memakai AI secara jujur dalam penelitian: sebut penggunaannya dan verifikasi setiap rujukan ke sumber asli.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Manahij & Langkah Penelitian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah): الْبَحْثُ، الْمَنْهَجُ، الْفَرَضِيَّةُ، الْمُشْكِلَةُ، الْمَصْدَرُ، الْمَرْجِعُ.
2. Daftar bernomor: sifat peneliti, langkah penelitian, unsur rencana penelitian — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah & Latihan Menulis",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal yang menggabungkan muraja'ah teori dan latihan menulis:
1. Teori: bagi per bab dengan jadwal ulang H+1, H+3, H+7.
2. Praktik mingguan: satu rumusan masalah, satu catatan kaki kitab turats, satu paragraf kajian terdahulu.
3. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | teori | praktik | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Rumuskan Judul & Masalah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menyusun judul, rumusan masalah, dan manhaj untuk rencana penelitian (di bawah). Koreksi seperti pembimbing:
1. Apakah judulnya jelas, terbatas, dan layak diteliti?
2. Apakah rumusan masalah bisa dijawab, dan manhajnya cocok?
3. Kajian terdahulu yang sebaiknya kucari — sebut judul hanya kalau kamu yakin ada; selain itu beri kata kunci pencarian.
4. Versi perbaikan yang ringkas.

Rencanaku:
[TEMPEL RENCANAKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menulis Catatan Kaki & Daftar Pustaka",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku menulis rujukan dengan benar:
1. Beri 5 data rujukan berbeda (kitab turats bertahqiq, buku modern, jurnal, tesis, situs) dalam bentuk mentah — pakai data rekaan yang jelas ditandai sebagai contoh.
2. Minta aku menuliskannya sebagai catatan kaki dan entri daftar pustaka. JANGAN beri jawaban dulu. Tunggu jawabanku.
3. Koreksi urutan, tanda baca, dan unsur yang hilang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "قَارِنْ بَيْنَ الْمَنْهَجِ الِاسْتِقْرَائِيِّ وَالِاسْتِنْبَاطِيِّ".
2. 2 soal "اُذْكُرْ" (mis. langkah atau sifat peneliti).
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Manahij Bahts (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif; "اُذْكُرْ خُطُوَاتِ ..."؛ "قَارِنْ بَيْنَ ..."؛ satu soal praktik (mis. menyusun rencana penelitian singkat untuk judul tertentu); ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Manahij Bahts",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, langkah, perbandingan manhaj, praktik) dan satu contoh redaksinya dalam bahasa Arab.
2. Cara menjawab soal praktik (menyusun rencana penelitian) dalam waktu terbatas.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Manahij Bahts",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → langkah atau jenis → contoh judul dan tips dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Cari Tema Penelitian Dakwah yang Layak",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tertarik meneliti bidang [SEBUTKAN BIDANG, mis. dakwah digital, dakwah di masyarakat minoritas, metode khutbah].
1. Tawarkan 5 calon judul yang terbatas dan layak, masing-masing dengan manhaj yang cocok.
2. Untuk tiap judul: pertanyaan penelitian dan sumber data yang realistis bagi mahasiswa.
3. Kata kunci untuk mencari kajian terdahulu. Jangan menyebut judul penelitian yang tidak kamu yakini ada.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "maqashid-syariah",
    name: "Maqashid Syariah",
    nameArabic: "مقاصد الشريعة",
    descriptionArabic: "الغايات والأهداف الكلية للشريعة الإسلامية",
    description: "Tujuan-tujuan syariat Islam & aplikasinya dalam ijtihad kontemporer",
    category: "fiqhi",
    kitabUtama: [
      { nama: "Maqashid Asy-Syariah", arabic: "مقاصد الشريعة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Maqashid Syariah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif مَقَاصِدُ الشَّرِيعَةِ secara bahasa dan istilah, dan bedanya dengan 'illah dan hikmah.
2. Cara mengetahui maqashid (طُرُقُ الْكَشْفِ عَنِ الْمَقَاصِدِ), dengan satu contoh untuk tiap cara.
3. Pembagian maqashid dari sisi tingkatan (ضَرُورِيَّاتٌ، حَاجِيَّاتٌ، تَحْسِينِيَّاتٌ) dan dari sisi cakupan (عَامَّةٌ، خَاصَّةٌ، جُزْئِيَّةٌ).
4. Tokoh dan kitab penting — Al-Juwaini, Al-Ghazali, Asy-Syathibi (Al-Muwafaqat), Ibnu 'Asyur — hanya yang kamu yakini.

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Adh-Dharuriyyat Al-Khams: Hifzh min Janib Al-Wujud wal 'Adam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan lima dharuriyyat: حِفْظُ الدِّينِ، النَّفْسِ، الْعَقْلِ، النَّسْلِ، الْمَالِ.
1. Untuk tiap dharurah: penjagaan dari sisi keberadaan (مِنْ جَانِبِ الْوُجُودِ) dan dari sisi ketiadaan (مِنْ جَانِبِ الْعَدَمِ), masing-masing dengan satu hukum sebagai contoh.
2. Urutan kelima dharurah dan khilaf ulama tentang urutannya.
3. Dalil yang menunjukkan penjagaan tiap dharurah — ayat dan hadits hanya yang kamu yakini.

Format: tabel dharurah | min janib al-wujud | min janib al-'adam | dalil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Maqashid dalam Ijtihad & Tarjih",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan fungsi maqashid bagi mujtahid:
1. Peran maqashid dalam memahami nash, qiyas, dan masalah baru.
2. Kaidah saat maslahat bertentangan: mendahulukan dharuri atas haji, kulli atas juz'i, dan kaidah "دَرْءُ الْمَفَاسِدِ مُقَدَّمٌ عَلَى جَلْبِ الْمَصَالِحِ".
3. Batas penggunaan maqashid: kenapa maqashid tidak boleh dipakai untuk menggugurkan nash yang qath'i.
4. Dua contoh penerapan yang benar dan satu contoh penyalahgunaan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Tingkatan & Contoh Hukum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan:
1. Ta'rif maqashid menurut beberapa ulama, dengan penisbatan hanya kalau kamu yakin.
2. Tingkatan dharuri, haji, dan tahsini: ta'rif dan dua contoh hukum untuk tiap tingkatan.
3. Lima dharuriyyat beserta contoh hukum "min janib al-wujud" dan "min janib al-'adam".
4. Lalu uji aku: kamu sebut satu hukum, aku tentukan maqshad dan tingkatannya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Maqashid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, lima hukum yang dikembalikan ke maqshad-nya, dan satu soal 'allil.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Kembalikan Hukum ke Maqshad-nya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 10 hukum syar'i dari berbagai bab (ibadah, muamalah, jinayat, keluarga).
1. Untuk tiap hukum aku harus menyebut: maqshad yang dijaga, tingkatannya (dharuri/haji/tahsini), dan dari sisi wujud atau 'adam.
2. Satu hukum sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill 'Allil, Shahih-Khatha' & Akmil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 4 soal "عَلِّلْ" (mis. "عَلِّلْ: تَقْدِيمُ الضَّرُورِيِّ عَلَى الْحَاجِيِّ").
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 4 soal "أَكْمِلْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Kasus dengan Maqashid (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis sebuah kasus dengan pendekatan maqashid (kasus dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah maslahat dan mafsadatnya kupetakan dengan benar, termasuk tingkatannya?
2. Apakah kaidah tarjih antar-maslahat kupakai dengan tepat?
3. Apakah analisisku tetap berada di bawah nash, atau justru menabraknya?
4. Versi perbaikan yang ringkas. Tegaskan bahwa ini latihan akademik, bukan fatwa.

Kasus dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Maqashid (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاذْكُرْ ..."، "بَيِّنْ كَيْفَ حَفِظَتِ الشَّرِيعَةُ ... مِنْ جَانِبِ الْوُجُودِ وَالْعَدَمِ"، "عَلِّلْ"، "قَارِنْ بَيْنَ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Maqashid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, pembagian + contoh, 'allil, perbandingan, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Contoh hukum yang wajib siap untuk tiap dharurah dan tiap tingkatan.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Maqashid",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → pembagian → dalil → contoh hukum yang disebut syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi, terutama penisbatan pendapat ke ulama tertentu. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Maqashid untuk Membaca Isu Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Pakai kacamata maqashid untuk isu [SEBUTKAN ISU, mis. kesehatan publik, lingkungan, keamanan data].
1. Maqashid yang terkait dan tingkatannya.
2. Maslahat dan mafsadat yang saling berhadapan, lalu kaidah tarjihnya.
3. Batas: bagian mana yang sudah diatur nash dan tidak bisa diubah dengan alasan maslahat.
4. Tegaskan bahwa ini kajian akademik, bukan fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "istisyraq",
    name: "Istisyraq wa Tabsyir",
    nameArabic: "الاستشراق والتبشير",
    descriptionArabic: "دراسة الاستشراق والتبشير وسبل التعامل معهما",
    description: "Kajian orientalisme & misionarisme: sejarah, metode & respons Islam",
    category: "aqdi",
    kitabUtama: [
      { nama: "Al-Istisyraq", arabic: "الاستشراق والتبشير", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Istisyraq & Tabsyir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis dan berimbang:
1. Ta'rif الِاسْتِشْرَاقُ dan التَّبْشِيرُ secara bahasa dan istilah, serta hubungan keduanya.
2. Sejarah kemunculan dan fase-fasenya (pendorong keagamaan, politik-kolonial, dan akademik).
3. Tujuan-tujuan (الْأَهْدَافُ) dan sarana-sarananya (الْوَسَائِلُ): lembaga kajian, penerbitan, ensiklopedia, dan pendidikan.
4. Bedakan orientalis yang bersikap objektif dari yang memusuhi — contoh tokoh hanya yang kamu yakini.

Format: bagan, lalu tabel fase | pendorong | ciri.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Metode Orientalis & Titik Lemahnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan manhaj yang dipakai sebagian orientalis dalam mengkaji Islam, seperti yang dibahas di muqarrar:
1. Ciri-ciri metodologisnya (mis. memakai sumber lemah, menggeneralisasi, menafsirkan dengan kerangka luar Islam, mencari "pengaruh asing").
2. Untuk tiap ciri: satu contoh klaim yang dikenal dan titik lemah metodologisnya — nisbat ke tokoh tertentu hanya kalau kamu yakin.
3. Kerangka menilai sebuah tulisan orientalis secara adil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Respons Ulama & Jawaban atas Syubhat Pokok",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk syubhat [SEBUTKAN SYUBHAT, mis. sumber Al-Qur'an, otentisitas sunnah, penyebaran Islam dengan pedang]:
1. Ringkas syubhatnya secara adil.
2. Jawaban ilmiah dalam poin: dalil naqli, bukti sejarah, dan logika — rujukan hanya yang kamu yakini.
3. Tokoh Muslim yang dikenal menjawab syubhat itu, hanya kalau kamu yakin.
4. Satu jawaban model dalam bahasa Arab + terjemah, gaya jawaban ujian.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Tujuan, Sarana & Fase",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan:
1. Ta'rif istisyraq dan tabsyir (Arab berharakat + terjemah).
2. Daftar bernomor: tujuan, sarana, fase sejarah, dan ciri manhaj — hanya poin yang kamu yakini sesuai kajian umum; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku: kamu sebut judul daftar, aku sebutkan isinya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Istisyraq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar bernomor, satu jawaban syubhat dalam poin.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Menjawab Syubhat Orientalis (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab satu syubhat (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Apakah syubhatnya kuringkas dengan adil?
2. Poin bantahan yang kuat, lemah, atau terlewat — dan dalil atau bukti yang kurang.
3. Apakah bahasaku ilmiah dan beradab?
4. Perkiraan nilai dan versi perbaikan dalam poin.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاذْكُرْ ..." dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 1 soal "كَيْفَ تَرُدُّ عَلَى ...؟".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Istisyraq (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif + tujuan/sarana; "تَحَدَّثْ عَنْ مَرَاحِلِ ..."؛ satu kutipan klaim lalu "كَيْفَ تَرُدُّ عَلَى هَذِهِ الشُّبْهَةِ؟"؛ ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Istisyraq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, daftar, sejarah, bantahan syubhat, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban bantahan syubhat yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Istisyraq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → sejarah → tujuan & sarana → syubhat dan bantahannya.
2. Lengkapi harakat istilah.
3. Tandai (?) nama tokoh, tahun, atau judul karya yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Wacana Orientalis di Media Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ada konten populer yang membawa klaim khas orientalis (ringkasannya kutempel di bawah). Bantu aku:
1. Kenali klaim intinya dan kaitkan dengan syubhat klasik yang sudah kupelajari.
2. Susun jawaban ilmiah dalam poin, dengan rujukan yang kamu yakini.
3. Ubah menjadi jawaban singkat yang santun untuk orang awam (5–7 kalimat), tanpa menyerang pribadi.

Ringkasan konten:
[TEMPEL KONTEN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "akhlaq-islamiyah",
    name: "Akhlaq Islamiyah",
    nameArabic: "الأخلاق الإسلامية",
    descriptionArabic: "منظومة القيم والأخلاق في الإسلام وطرق تزكية النفس",
    description: "Etika & akhlak Islam: fondasi, nilai, dan pembentukan karakter",
    category: "aqdi",
    kitabUtama: [
      { nama: "Al-Akhlaq Al-Islamiyyah", arabic: "الأخلاق الإسلامية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4", "2"],
    fakultas: ["dakwah", "dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Akhlaq Islamiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْخُلُقُ secara bahasa dan istilah (mis. ta'rif Al-Ghazali — hanya kalau kamu yakin redaksinya), dan bedanya dengan etika filsafat.
2. Sumber akhlak Islam dan ciri-cirinya: رَبَّانِيَّةٌ، شُمُولٌ، ثَبَاتٌ مَعَ مُرُونَةٍ، وَاقِعِيَّةٌ.
3. Apakah akhlak bisa diubah? Pendapat ulama dan dalilnya.
4. Pembagian akhlak: kepada Allah, kepada diri sendiri, kepada sesama, dan kepada makhluk lain.

Format: bagan, lalu tabel istilah | ta'rif | dalil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Akhlak secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah akhlak [SEBUTKAN AKHLAK, mis. ash-shidq, al-amanah, al-haya', al-hilm] dengan urutan yang biasa diuji:
1. Ta'rif secara bahasa dan istilah (Arab berharakat + terjemah).
2. Dalil dari Al-Qur'an dan sunnah — hanya yang kamu yakini redaksinya.
3. Bentuk-bentuknya (صُوَرُهُ) dan buahnya bagi individu dan masyarakat.
4. Lawannya (الْخُلُقُ الْمَذْمُومُ الْمُقَابِلُ), bahayanya, dan cara mengobatinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Sarana Pembentukan Akhlak",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan وَسَائِلُ اكْتِسَابِ الْأَخْلَاقِ seperti yang dibahas di muqarrar:
1. Sarana-sarananya: ibadah, mujahadah, teladan, lingkungan, pendidikan, dan muhasabah — masing-masing dengan dalil yang kamu yakini.
2. Peran ibadah dalam membentuk akhlak (shalat, puasa, zakat, haji).
3. Kesalahan umum dalam mendidik akhlak dan cara memperbaikinya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Akhlak Terpuji, Lawannya & Dalilnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Akhlak di muqarrar-ku: [SEBUTKAN AKHLAK-AKHLAK]. Buatkan kartu hafalan:
1. Satu kartu per akhlak: ta'rif (Arab berharakat) | satu dalil kunci | lawannya | dua buahnya.
2. Dalil hanya yang kamu yakini redaksinya.
3. Lalu uji aku: kamu sebut akhlaknya, aku sebut ta'rif dan dalilnya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Akhlaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab dan per akhlak.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif + dalil, satu "عَلِّلْ", satu penerapan nyata.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاسْتَدِلَّ لَهُ" dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 3 soal "أَكْمِلْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Diagnosa & Terapi Akhlak (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu kasus akhlak dan terapinya (kasus dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah penyakit akhlaknya kukenali dengan tepat, termasuk sebab-sebabnya?
2. Apakah terapi yang kuusulkan sesuai sarana pembentukan akhlak di muqarrar dan realistis?
3. Dalil yang kupakai: tepat atau tidak.
4. Versi perbaikan yang ringkas.

Kasus dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Akhlaq (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاسْتَدِلَّ لَهُ"، "اُذْكُرْ ثَمَرَاتِ ..."، "بَيِّنْ خَصَائِصَ الْأَخْلَاقِ فِي الْإِسْلَامِ"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Akhlaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + dalil, khasha'ish, tsamarat, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Dalil yang wajib hafal untuk tiap akhlak.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Akhlaq",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per akhlak: ta'rif → dalil → bentuk → buah → lawan dan terapinya → nasihat syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi, terutama kutipan ayat, hadits, dan qaul ulama. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Akhlak Da'i sebagai Dakwah bil Hal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghubungkan akhlak dengan dakwah:
1. Akhlak yang paling berpengaruh dalam keberhasilan da'i, dengan dalil dan contoh dari sirah — hanya yang kamu yakini.
2. Akhlak da'i di ruang digital: kejujuran informasi, menjaga lisan, dan menghadapi kritik.
3. Satu rencana latihan pribadi selama sebulan untuk satu akhlak pilihanku, dengan cara muhasabah harian.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "hadhir-alam-islami",
    name: "Hadhir Al-Alam Al-Islami",
    nameArabic: "حاضر العالم الإسلامي",
    descriptionArabic: "أحوال العالم الإسلامي المعاصر وتحدياته وفرص نهضته",
    description: "Kondisi & isu kontemporer dunia Islam: tantangan dan peluang",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Hadhir Al-Alam Al-Islami", arabic: "حاضر العالم الإسلامي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Hadhir Al-'Alam Al-Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini secara akademis dan berimbang:
1. Ruang lingkup kajian keadaan dunia Islam masa kini dan hubungannya dengan dakwah.
2. Faktor kekuatan (sumber daya, penduduk muda, letak, warisan peradaban) dan faktor kelemahan (perpecahan, ketertinggalan ilmu, ketergantungan ekonomi).
3. Lembaga kerja sama dunia Islam (mis. OKI, Rabithah 'Alam Islami, Al-Azhar) dan perannya — hanya yang kamu yakini.
4. Tema-tema besar di muqarrar dan hubungan antartema.

Angka dan peristiwa terkini hanya kalau kamu yakin; sebut tahunnya dan sarankan aku mengecek sumber terbaru, karena keadaan cepat berubah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Isu Dunia Islam secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah isu [SEBUTKAN ISU, mis. kemiskinan, pendidikan, persatuan umat, minoritas Muslim] dengan urutan yang biasa diuji:
1. Gambaran isu dan akar sejarahnya — hanya fakta yang kamu yakini.
2. Sebab-sebab (internal dan eksternal).
3. Dampaknya bagi umat dan bagi dakwah.
4. Jalan keluar yang ditawarkan para ulama dan lembaga Islam, dengan dalil yang kamu yakini.

Tetap berimbang; jangan memberi sikap politik praktis.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Peran Asia Tenggara & Indonesia di Dunia Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan posisi Asia Tenggara, khususnya Indonesia, dalam kajian dunia Islam:
1. Cara masuk dan menyebarnya Islam di kawasan ini — teori-teori yang dikenal, disajikan sebagai khilaf sejarah.
2. Ciri Islam di kawasan ini dan lembaga pendidikannya.
3. Hubungan pelajar kawasan ini dengan Al-Azhar dari masa ke masa — hanya fakta yang kamu yakini.
4. Kerangka jawaban soal "تَحَدَّثْ عَنِ الْإِسْلَامِ فِي جَنُوبِ شَرْقِ آسْيَا" dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Faktor, Lembaga & Isu Pokok",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. faktor kekuatan & kelemahan, lembaga Islam, isu minoritas]:
1. Istilah kunci dengan harakat + terjemah.
2. Daftar bernomor (faktor, lembaga dan tahun berdirinya, isu) — hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Hadhir Alam Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab atau isu.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu daftar faktor, satu isu (sebab-dampak-solusi), dan tiga soal ✓/✗.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "تَحَدَّثْ عَنْ ..." dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 1 soal "مَا سُبُلُ عِلَاجِ ...؟".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat soal yang jawabannya kamu yakini benar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Analisis Isu Kontemporer (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu isu dunia Islam dengan pola sebab-dampak-solusi (analisisku di bawah). Koreksi seperti dosen:
1. Apakah fakta yang kupakai tepat, dan mana yang perlu kucek ke sumber terbaru?
2. Apakah sebab dan dampaknya lengkap serta berimbang?
3. Apakah solusi yang kutawarkan realistis dan berdasar dalil?
4. Versi perbaikan yang ringkas.

Analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Hadhir Alam Islami (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ عَوَامِلِ ..."، "بَيِّنْ أَسْبَابَ ... وَسُبُلَ عِلَاجِهَا"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. Hanya fakta yang kamu yakini.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Hadhir Alam Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (faktor, sebab-dampak-solusi, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "الْأَسْبَابُ – الْآثَارُ – سُبُلُ الْعِلَاجِ" yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Hadhir Alam Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per isu: gambaran → sebab → dampak → solusi → contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) angka, tahun, nama lembaga, atau peristiwa yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Shahwah Islamiyah: Bacaan Kritis",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji الصَّحْوَةُ الْإِسْلَامِيَّةُ secara akademis dan berimbang:
1. Makna istilahnya dan tanda-tandanya menurut para penulis yang membahasnya — hanya yang kamu yakini.
2. Sisi positifnya dan penyimpangan yang perlu diwaspadai (termasuk ekstremisme).
3. Peran lembaga ilmu seperti Al-Azhar dalam menjaga kebangkitan agar tetap moderat.
4. Pelajaran bagi mahasiswa yang akan pulang berdakwah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "fiqh-dakwah",
    name: "Fiqh Dakwah",
    nameArabic: "فقه الدعوة",
    descriptionArabic: "الأحكام الشرعية المتعلقة بالدعوة والأمر بالمعروف",
    description: "Hukum-hukum & kaidah fiqh yang mengatur aktivitas dakwah",
    category: "fiqhi",
    kitabUtama: [
      { nama: "Fiqh Ad-Da'wah", arabic: "فقه الدعوة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dakwah"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Fiqh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif فِقْهُ الدَّعْوَةِ, bedanya dengan ushul dakwah, dan kedudukannya di antara ilmu syar'i.
2. Hukum dakwah (fardhu 'ain dan fardhu kifayah) beserta dalil dan syarat wajibnya — ayat dan hadits hanya yang kamu yakini.
3. Tema pokok: amar ma'ruf nahi munkar, fiqh al-aulawiyyat, fiqh al-muwazanat (maslahat-mafsadat), fiqh al-waqi', dan adab hiwar.
4. Kaidah fiqh yang paling sering dipakai da'i, masing-masing dengan satu contoh.

Format: bagan, lalu tabel tema | inti | kaidah terkait.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Amar Ma'ruf Nahi Munkar: Rukun, Syarat & Tingkatan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْأَمْرُ بِالْمَعْرُوفِ وَالنَّهْيُ عَنِ الْمُنْكَرِ seperti yang biasa diuji:
1. Hukumnya dan dalilnya, termasuk hadits tingkatan mengubah kemungkaran — redaksi hanya yang kamu yakini.
2. Rukun (الْمُحْتَسِبُ، الْمُحْتَسَبُ عَلَيْهِ، الْمُحْتَسَبُ فِيهِ، نَفْسُ الِاحْتِسَابِ) dan syarat tiap rukun.
3. Syarat kemungkaran yang boleh diingkari (mis. nyata, tanpa tajassus, bukan perkara khilafiyyah yang mu'tabar).
4. Kapan mengingkari kemungkaran justru tidak boleh karena menimbulkan kemungkaran yang lebih besar.

Rujuk Ihya' 'Ulumiddin (Al-Ghazali) hanya kalau kamu yakin isinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Fiqh Al-Aulawiyyat & Al-Muwazanat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua fiqh yang penting bagi da'i:
1. فِقْهُ الْأَوْلَوِيَّاتِ: ta'rif dan contoh prioritas (ushul sebelum furu', fardhu sebelum sunnah, yang disepakati sebelum yang diperselisihkan).
2. فِقْهُ الْمُوَازَنَاتِ: ta'rif, kaidahnya (mis. "دَرْءُ الْمَفَاسِدِ مُقَدَّمٌ عَلَى جَلْبِ الْمَصَالِحِ"، "يُتَحَمَّلُ الضَّرَرُ الْخَاصُّ لِدَفْعِ الضَّرَرِ الْعَامِّ"), dan cara menimbang.
3. Dalil dari sirah untuk keduanya — hanya peristiwa yang kamu yakini riwayatnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Rukun, Syarat & Kaidah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. amar ma'ruf nahi munkar, fiqh al-muwazanat]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (rukun, syarat, tingkatan, kaidah) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Fiqh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar syarat, dan satu kasus pendek.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Kasus Dakwah: Bayyin Al-Hukm wa At-Tasharruf",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 5 kasus dakwah pendek (di kampus, keluarga, masyarakat, media sosial) dengan redaksi soal Arab "بَيِّنِ الْحُكْمَ وَالتَّصَرُّفَ الصَّحِيحَ مَعَ التَّعْلِيلِ".
1. Satu kasus sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
2. Koreksi: apakah syarat mengingkari terpenuhi, tingkatan yang tepat, dan kaidah yang kupakai.
3. Tegaskan bahwa ini latihan akademik, bukan fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاذْكُرْ شُرُوطَهُ" dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 3 soal "أَكْمِلْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Timbang Maslahat-Mafsadat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menimbang maslahat dan mafsadat untuk satu situasi dakwah (situasi dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah maslahat dan mafsadatnya kupetakan lengkap, termasuk tingkatannya?
2. Apakah kaidah muwazanat dan aulawiyyat kupakai dengan tepat?
3. Kesimpulan yang lebih kuat, dengan alasan.
4. Tegaskan bahwa ini latihan akademik, bukan fatwa.

Situasi dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Fiqh Dakwah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاذْكُرْ حُكْمَهُ مَعَ الدَّلِيلِ"، "اُذْكُرْ شُرُوطَ ..."، satu kasus "بَيِّنِ الْحُكْمَ وَالتَّصَرُّفَ الصَّحِيحَ"، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Fiqh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + hukum + dalil, syarat, kasus, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban soal kasus yang dapat nilai penuh.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Fiqh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → hukum & dalil → syarat → kaidah → contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Fiqh Dakwah di Ruang Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Terapkan fiqh dakwah pada situasi [SEBUTKAN SITUASI, mis. menegur kesalahan tokoh publik di media sosial, konten viral yang keliru].
1. Syarat mengingkari yang terpenuhi atau tidak, dan tingkatan yang tepat.
2. Timbangan maslahat-mafsadat, termasuk risiko fitnah dan ghibah.
3. Adab menegur di ruang publik digital.
4. Tegaskan bahwa ini kajian akademik, bukan fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  // ── DIRASAT ISLAMIYAH BANIN — maddah baru ──────────────────────────
  {
    id: "muajam-lahjat",
    name: "Mu'ajam wa Lahjat",
    nameArabic: "المعاجم واللهجات",
    arabic: "المعاجم واللهجات",
    description: "Ilmu kamus Arab (mu'jam) dan kajian dialek-dialek bahasa Arab",
    descriptionArabic: "دراسة المعاجم العربية ومناهجها وأنواع اللهجات العربية",
    category: "lughawi",
    kitabUtama: [
      { nama: "Al-Mu'jam al-Wasith", arabic: "المعجم الوسيط", penulis: "Majma' al-Lughah al-Arabiyyah" },
      { nama: "Fiqh al-Lughah", arabic: "فقه اللغة", penulis: "Ats-Tsa'alibi" },
    ],
    tingkat: ["2"],
    fakultas: ["dirasat-banin", "lughah"],
    jurusan: [],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Al-Ma'ajim wal Lahajat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْمُعْجَمُ dan اللَّهْجَةُ, serta hubungan kajian lahjat dengan kajian kamus.
2. Sebab-sebab lahirnya penyusunan kamus Arab (menjaga bahasa Al-Qur'an, masuknya non-Arab, lahn).
3. Madrasah penyusunan kamus: التَّقْلِيبَاتُ الصَّوْتِيَّةُ (Al-'Ain), الْأَلْفَبَائِيَّةُ بِأَوَاخِرِ الْكَلِمَاتِ (Ash-Shihah, Lisan Al-'Arab), الْأَلْفَبَائِيَّةُ بِأَوَائِلِهَا (Asas Al-Balaghah, Al-Mu'jam Al-Wasith), dan kamus tematik (mu'jam al-ma'ani).
4. Lahjat Arab kuno yang biasa dibahas (mis. Tamim, Hijaz, Hudzail) dan fenomena khasnya.

Nama kamus dan penyusun hanya yang kamu yakini.

Format: tabel madrasah | kamus | penyusun | cara penyusunan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Kamus secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk kamus [SEBUTKAN KAMUS, mis. Al-'Ain, Ash-Shihah, Lisan Al-'Arab, Al-Qamus Al-Muhith, Al-Mu'jam Al-Wasith]:
1. Penyusun, masa, dan tujuan penyusunan — hanya yang kamu yakini.
2. Cara penyusunan dan cara mencari kata di dalamnya, langkah demi langkah.
3. Kelebihan dan kritik ulama terhadapnya.
4. Kerangka jawaban "تَحَدَّثْ عَنْ مُعْجَمِ ... مُبَيِّنًا مَنْهَجَهُ" dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Lahjat Arab Kuno & Fenomenanya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan fenomena lahjat yang dibahas di muqarrar (mis. الْكَشْكَشَةُ، الْعَنْعَنَةُ، الْفَحْفَحَةُ، التَّلْتَلَةُ، الِاسْتِنْطَاءُ):
1. Ta'rif tiap fenomena, kabilah yang dinisbatkan kepadanya, dan contoh — hanya yang kamu yakini.
2. Hubungan lahjat dengan qira'at dan dengan bahasa fushah.
3. Posisi lahjat Quraisy dan sebab-sebab keunggulannya menurut ulama.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kamus, Penyusun & Madrasahnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kamus di muqarrar-ku: [SEBUTKAN KAMUS-KAMUS]. Buatkan tabel hafalan:
1. Kolom: kamus (Arab berharakat) | penyusun | wafat | madrasah | cara mencari kata.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Lalu kuis 8 soal "إِلَى أَيِّ مَدْرَسَةٍ يَنْتَمِي ...؟" dan "مَنْ صَاحِبُ ...؟". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Mu'jam wa Lahajat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per madrasah kamus dan per bab lahjat.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu kamus + cara penyusunannya, satu fenomena lahjat, dan satu latihan mencari kata.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Mencari Kata di Kamus",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku mencari kata di kamus dengan cara penyusunan yang berbeda:
1. Beri 6 kata berimbuhan (mis. اسْتِخْرَاج، مُتَكَاتِبُونَ، مِيعَاد).
2. Untuk tiap kata aku menyebut: akarnya, lalu di bab dan fashl mana kata itu dicari dalam Ash-Shihah atau Lisan Al-'Arab, dan di huruf mana dalam Al-Mu'jam Al-Wasith.
3. Satu kata sekali jalan. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "قَارِنْ بَيْنَ مَنْهَجِ ... وَمَنْهَجِ ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Mu'jam wa Lahajat (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ مُعْجَمِ ... مُبَيِّنًا مَنْهَجَهُ"، "قَارِنْ بَيْنَ ..."، "أَيْنَ تَبْحَثُ عَنِ الْكَلِمَاتِ الْآتِيَةِ فِي ...؟"، "عَرِّفْ ... وَإِلَى مَنْ تُنْسَبُ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Mu'jam wa Lahajat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (manhaj kamus, perbandingan, praktik mencari kata, fenomena lahjat, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Data yang wajib hafal dan cara mengingatnya.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Mu'jam wa Lahajat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: kamus → penyusun → cara penyusunan → contoh pencarian kata; atau fenomena lahjat → kabilah → contoh.
2. Lengkapi harakat nama dan istilah.
3. Tandai (?) nama, tahun, atau contoh yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Kamus Arab Modern & Kamus Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku memakai kamus Arab secara cerdas hari ini:
1. Peran Majma' Al-Lughah Al-'Arabiyyah di Kairo dan Al-Mu'jam Al-Wasith dalam membakukan bahasa modern — hanya fakta yang kamu yakini.
2. Cara memakai kamus digital dan perpustakaan kamus daring dengan benar: mencari lewat akar, membandingkan beberapa kamus, dan mengecek contoh penggunaan.
3. Kesalahan umum mahasiswa saat memakai kamus dua bahasa, dan cara menghindarinya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tarbiyah-ilm-nafs",
    name: "Tarbiyah wa Ilm Nafs",
    nameArabic: "التربية وعلم النفس",
    arabic: "التربية وعلم النفس",
    description: "Ilmu pendidikan Islam dan psikologi — teori belajar, perkembangan jiwa, dan pembentukan karakter",
    descriptionArabic: "دراسة أسس التربية الإسلامية وعلم النفس في ضوء المنهج الإسلامي",
    category: "tarikhi",
    kitabUtama: [
      { nama: "At-Tarbiyah al-Islamiyyah", arabic: "التربية الإسلامية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["2"],
    fakultas: ["dirasat-banin", "lughah"],
    jurusan: [],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar At-Tarbiyah wa 'Ilm An-Nafs",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif التَّرْبِيَةُ secara bahasa dan istilah, serta tujuan pendidikan Islam.
2. Sumber dan prinsip pendidikan Islam (Al-Qur'an, sunnah, teladan salaf) — dalil hanya yang kamu yakini.
3. Tema psikologi pendidikan: perkembangan (النُّمُوُّ), belajar (التَّعَلُّمُ), motivasi, dan perbedaan individu (الْفُرُوقُ الْفَرْدِيَّةُ).
4. Tokoh pendidikan Muslim (mis. Al-Ghazali, Ibnu Sahnun, Az-Zarnuji, Ibnu Khaldun) dan gagasan pokoknya — hanya yang kamu yakini.

Format: bagan, lalu tabel tema | konsep kunci | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tahapan Perkembangan & Implikasi Pendidikannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan مَرَاحِلُ النُّمُوِّ seperti yang biasa diuji:
1. Tahapan dari kanak-kanak sampai dewasa: ciri fisik, akal, emosi, dan sosial tiap tahap.
2. Tuntunan Islam untuk tiap tahap (mis. pendidikan ibadah anak, masa baligh) — dalil hanya yang kamu yakini.
3. Implikasinya bagi guru dan orang tua.
4. Kerangka jawaban soal "تَحَدَّثْ عَنْ خَصَائِصِ مَرْحَلَةِ ... وَأَثَرِهَا فِي التَّرْبِيَةِ".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Teori Belajar & Pandangan Islam",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan نَظَرِيَّاتُ التَّعَلُّمِ yang dibahas di muqarrar (mis. behavioristik, kognitif, konstruktivis) secara ringkas:
1. Inti tiap teori dan contoh penerapannya di kelas.
2. Pandangan Islam tentang belajar: adab penuntut ilmu, peran guru, pengulangan, dan niat — dengan rujukan yang kamu yakini (mis. Ta'lim Al-Muta'allim).
3. Titik temu dan titik beda antara teori-teori itu dan pandangan Islam.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Prinsip & Tahapan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. ahdaf at-tarbiyah, marahil an-numuww, nazhariyyat at-ta'allum]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (tujuan, prinsip, ciri tiap tahap) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tarbiyah wa Ilm Nafs",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, ciri satu tahap perkembangan, dan satu kasus kelas singkat.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "قَارِنْ بَيْنَ ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Analisis Kasus Pendidikan (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu kasus di kelas atau keluarga (mis. murid kehilangan motivasi) dengan konsep dari muqarrar (kasus dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah tahap perkembangan dan teori belajar yang kupakai tepat?
2. Apakah solusinya sesuai prinsip pendidikan Islam dan realistis?
3. Versi perbaikan yang ringkas.

Kasus dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tarbiyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاذْكُرْ أَهْدَافَهَا"، "تَحَدَّثْ عَنْ خَصَائِصِ مَرْحَلَةِ ..."، "قَارِنْ بَيْنَ ..."، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tarbiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, tujuan, tahapan, teori, perbandingan, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Daftar bernomor yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tarbiyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → prinsip/teori → tahapan atau langkah → contoh kelas dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) nama tokoh, teori, atau kutipan yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pendidikan Islam & Tantangan Generasi Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji tantangan mendidik generasi digital, khususnya [SEBUTKAN TANTANGAN, mis. rentang perhatian pendek, kecanduan gawai, adab di media sosial]:
1. Penjelasan dari sisi psikologi perkembangan.
2. Prinsip pendidikan Islam yang relevan, dengan dalil yang kamu yakini.
3. Tiga langkah praktis untuk guru TPQ, madrasah, atau orang tua.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "manahij-tadris",
    name: "Manahij wa Thara'iq at-Tadris",
    nameArabic: "المناهج وطرائق التدريس",
    arabic: "المناهج وطرائق التدريس",
    description: "Kurikulum dan metode pengajaran — cara merancang pembelajaran yang efektif",
    descriptionArabic: "دراسة مناهج التعليم وأساليب التدريس الفعّالة في ضوء التربية الإسلامية",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Manahij wa Thara'iq at-Tadris", arabic: "المناهج وطرائق التدريس", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dirasat-banin", "lughah"],
    jurusan: [],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Al-Manahij wa Thara'iq At-Tadris",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْمَنْهَجُ (kurikulum) dalam arti sempit dan luas, serta ta'rif طَرِيقَةُ التَّدْرِيسِ dan bedanya dengan الْأُسْلُوبُ dan الِاسْتِرَاتِيجِيَّةُ.
2. Unsur kurikulum: الْأَهْدَافُ، الْمُحْتَوَى، الطَّرَائِقُ وَالْوَسَائِلُ، التَّقْوِيمُ — dan hubungan antarunsur.
3. Landasan kurikulum: keagamaan, filosofis, psikologis, dan sosial.
4. Jenis-jenis metode mengajar yang biasa dibahas (ceramah, diskusi, tanya jawab, demonstrasi, pemecahan masalah, pembelajaran kooperatif).

Format: bagan, lalu tabel istilah | ta'rif | contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tujuan Pembelajaran & Evaluasi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dua unsur yang sering diuji:
1. الْأَهْدَافُ: tingkatan tujuan (umum sampai perilaku), ranah kognitif-afektif-psikomotor, dan syarat tujuan perilaku yang baik — dengan contoh untuk pelajaran agama atau bahasa Arab.
2. التَّقْوِيمُ: ta'rif, jenis (diagnostik, formatif, sumatif), alat evaluasi, dan syarat tes yang baik (validitas, reliabilitas).
3. Kerangka jawaban soal "صُغْ ثَلَاثَةَ أَهْدَافٍ سُلُوكِيَّةٍ لِدَرْسِ ..." dalam contoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Metode Mengajar: Kelebihan, Kekurangan & Kapan Dipakai",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Untuk metode [SEBUTKAN METODE, mis. al-muhadharah, al-hiwar wal munaqasyah, hall al-musykilat, at-ta'allum at-ta'awuni]:
1. Ta'rif dan langkah-langkah pelaksanaannya.
2. Kelebihan (الْمَزَايَا) dan kekurangan (الْعُيُوبُ), serta cara menutup kekurangannya.
3. Materi dan situasi yang paling cocok.
4. Contoh dari cara mengajar Nabi ﷺ — hanya riwayat yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Unsur & Metode",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan daftar hafalan dari bab [SEBUTKAN BAB, mis. anashir al-manhaj, al-ahdaf, thara'iq at-tadris]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Daftar bernomor (unsur, landasan, kelebihan-kekurangan metode) — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah & Latihan Mengajar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal yang menggabungkan muraja'ah teori dan latihan:
1. Teori: bagi per bab dengan jadwal ulang H+1, H+3, H+7.
2. Praktik mingguan: menulis tiga tujuan perilaku, satu rencana pembelajaran singkat, dan lima soal evaluasi.
3. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | teori | praktik | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Rancang Rencana Pembelajaran (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menyusun rencana pembelajaran (خُطَّةُ الدَّرْسِ) untuk satu materi (di bawah). Koreksi seperti dosen:
1. Apakah tujuan perilakunya terukur dan mencakup ranah yang tepat?
2. Apakah metode, media, dan langkah kegiatannya cocok dengan tujuan dan usia murid?
3. Apakah evaluasinya mengukur tujuan yang ditulis?
4. Versi perbaikan yang ringkas.

Rencanaku:
[TEMPEL RENCANAKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 1 soal "اُذْكُرْ مَزَايَا وَعُيُوبَ طَرِيقَةِ ...".
2. 1 soal praktik "صُغْ ثَلَاثَةَ أَهْدَافٍ سُلُوكِيَّةٍ لِدَرْسِ ...".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Manahij Tadris (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: ta'rif + unsur kurikulum; "اُذْكُرْ مَزَايَا وَعُيُوبَ ..."؛ satu soal praktik (tujuan perilaku atau rencana pembelajaran singkat); ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Manahij Tadris",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif, unsur, kelebihan-kekurangan, praktik menyusun tujuan/rencana) dan satu contoh redaksinya dalam bahasa Arab.
2. Cara menjawab soal praktik dengan cepat dan rapi.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Manahij Tadris",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → unsur atau langkah → kelebihan-kekurangan → contoh praktik dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Metode Mengajar Ilmu Syar'i & Bahasa Arab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin mengajar [SEBUTKAN MATERI, mis. nahwu dasar, fiqh ibadah, tahsin] untuk [SEBUTKAN MURID, mis. santri SMP, jamaah dewasa].
1. Tujuan pembelajaran yang realistis untuk 4 pertemuan.
2. Metode dan media yang cocok, dengan alasan dari teori di muqarrar.
3. Cara evaluasi sederhana tiap pertemuan.
4. Adab guru menurut tradisi keilmuan Islam — rujukan hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "qaat-bahs",
    name: "Qaa'at Bahts (Seminar Penelitian)",
    nameArabic: "قاعة البحث",
    arabic: "قاعة البحث",
    description: "Seminar penelitian — praktik penulisan, presentasi, dan diskusi karya ilmiah",
    descriptionArabic: "ممارسة البحث العلمي وتقديمه ومناقشته في إطار أكاديمي",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Manahij al-Bahts al-Ilmi", arabic: "مناهج البحث العلمي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["4"],
    fakultas: ["dirasat-banin", "lughah"],
    jurusan: [],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Pahami Qa'at Al-Bahts & Tuntutannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan apa yang dituntut dari mahasiswa di قَاعَةُ الْبَحْثِ:
1. Tujuan mata kuliah ini dan bentuk tugasnya (menulis bahts pendek, presentasi, munaqasyah).
2. Kriteria penilaian yang lazim: pemilihan tema, rencana, sumber, penulisan, dokumentasi, presentasi, dan menjawab pertanyaan.
3. Kesalahan umum mahasiswa dan cara menghindarinya.
4. Pembagian waktu kerja dari memilih judul sampai hari presentasi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Menulis Bahts yang Kuat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Temaku: [SEBUTKAN TEMA BAHTS]. Bantu aku memahami struktur bahts yang kuat:
1. Unsur muqaddimah: pentingnya tema, sebab memilihnya, rumusan masalah, tujuan, kajian terdahulu, manhaj, dan sistematika.
2. Cara menyusun isi per mabhats agar argumennya runtut, dengan kalimat penghubung Arab yang baik.
3. Penutup: hasil (النَّتَائِجُ) dan rekomendasi (التَّوْصِيَاتُ), serta bedanya.
4. Aturan kutipan, catatan kaki, dan daftar pustaka.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Presentasi & Munaqasyah Ilmiah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ajari aku mempresentasikan dan mempertahankan bahts:
1. Susunan presentasi 10 menit: pembuka, masalah, manhaj, hasil utama, penutup.
2. Ungkapan Arab yang pantas untuk membuka, berpindah bagian, menjawab pertanyaan, dan mengakui kekurangan.
3. Adab munaqasyah: mendengar, berterima kasih atas kritik, menjawab dengan dalil, dan tidak membela diri secara berlebihan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Checklist Bahts & Presentasi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan checklist yang bisa kupakai berulang:
1. Checklist bahts: judul, muqaddimah, pembagian bab, kutipan, catatan kaki, daftar pustaka, bahasa, dan kerapian.
2. Checklist presentasi: durasi, slide, poin inti, dan persiapan pertanyaan.
3. Istilah Arab yang wajib kukenal (الْخُطَّةُ، الْإِشْكَالِيَّةُ، الدِّرَاسَاتُ السَّابِقَةُ، الْهَامِشُ، الْمَصَادِرُ وَالْمَرَاجِعُ، النَّتَائِجُ، التَّوْصِيَاتُ) dengan harakat + terjemah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Persiapan Bahts & Presentasi",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Tenggat penyerahan bahts-ku: [SEBUTKAN TENGGAT, mis. 6 minggu lagi]. Buatkan jadwal mundur:
1. Tahap: memilih judul dan rencana, mengumpulkan sumber, menulis per bab, revisi, menyiapkan presentasi, latihan munaqasyah.
2. Target mingguan yang realistis dan waktu cadangan.
3. Titik cek bersama dosen pembimbing.

Format: tabel (minggu | target | hasil yang harus ada).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Review Bahts (Aku Tempel, AI Evaluasi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku tempel draf bahts-ku atau satu bagiannya. Nilai seperti dosen pembimbing:
1. Kekuatan dan kelemahan struktur dan argumen.
2. Kutipan dan catatan kaki: lengkap atau tidak, dan klaim yang butuh rujukan.
3. Bahasa Arab: maksimal 8 koreksi terpenting.
4. Tiga perbaikan prioritas.

Jangan menulis ulang bahts-ku; tunjukkan saja cara memperbaikinya supaya tulisannya tetap karyaku.

Drafku:
[TEMPEL DRAF BAHTS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Munaqasyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Berperanlah sebagai penguji munaqasyah untuk bahts-ku (ringkasannya di bawah):
1. Ajukan pertanyaan satu per satu dalam bahasa Arab: tentang pemilihan tema, manhaj, sumber, hasil, dan kekurangan.
2. Tunggu jawabanku sebelum lanjut.
3. Setelah 6 pertanyaan: nilai caraku menjawab (isi, bahasa, sikap) dan beri 3 saran.

Ringkasan bahts-ku:
[TEMPEL RINGKASAN BAHTS]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat drill teori penulisan ilmiah dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ" dan 2 soal "اُذْكُرْ" (mis. unsur muqaddimah, syarat judul).
2. 1 soal praktik: perbaiki penulisan catatan kaki yang keliru (data rekaan yang ditandai sebagai contoh).
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Persiapan Hari Presentasi & Munaqasyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan presentasi dan munaqasyah.

Bahts-ku berjudul [SEBUTKAN JUDUL]. Bantu aku bersiap:
1. Susun kerangka presentasi 10 menit dalam bahasa Arab, dengan kalimat pembuka dan penutup. JANGAN tulis naskah lengkap; beri poin-poinnya saja.
2. Daftar 10 pertanyaan penguji yang paling mungkin, lalu minta aku menjawab satu per satu. Tunggu jawabanku.
3. Checklist H-1 dan pagi hari presentasi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Qa'at Bahts",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun strategi untuk bagian tertulis dan lisan maddah ini:
1. Jenis soal teori yang cocok (ta'rif, unsur, langkah, praktik penulisan rujukan, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Bagian penilaian yang paling berbobot dan cara memaksimalkannya.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Bimbingan Bahts",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru bimbingan dengan dosen dan catatannya berantakan. Bantu aku:
1. Ubah catatan menjadi daftar revisi yang jelas: bagian → masalah → tindakan.
2. Urutkan revisi dari yang paling penting.
3. Tandai (?) arahan yang kurang jelas dan perlu kutanyakan lagi. Jangan menebak maksud dosen.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Memakai AI dalam Penelitian secara Jujur",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun aturan pribadi memakai AI dalam bahts:
1. Penggunaan yang wajar: mencari kata kunci, merapikan struktur, memeriksa bahasa, dan menguji argumen.
2. Yang tidak boleh: menyuruh AI menulis bahts, menyalin rujukan yang tidak kuperiksa, dan mengutip sumber yang tidak kubaca.
3. Cara memverifikasi setiap rujukan ke sumber asli, dan cara menyebut penggunaan AI bila diminta dosen.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  // ── KULIYYAH USHULUDDIN — maddah baru ──────────────────────────────
  {
    id: "qadhaiya-fiqhiyyah",
    name: "Qadhaya Fiqhiyyah (Isu Fiqh Kontemporer)",
    nameArabic: "القضايا الفقهية",
    arabic: "القضايا الفقهية",
    description: "Isu-isu fiqh kontemporer — analisis masalah modern dalam perspektif hukum Islam",
    descriptionArabic: "دراسة المسائل الفقهية المعاصرة وتحليلها في ضوء أصول الشريعة الإسلامية",
    category: "fiqhi",
    kitabUtama: [
      { nama: "Al-Qadhaya Al-Fiqhiyyah Al-Mu'ashirah", arabic: "القضايا الفقهية المعاصرة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["ushuluddin"],
    jurusan: ["aqidah", "hadits"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Qadhaya Fiqhiyyah Mu'ashirah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna النَّوَازِلُ / الْقَضَايَا الْمُعَاصِرَةُ dan kenapa perlu ijtihad baru.
2. Perangkat ijtihad kontemporer: takhrij 'ala aqwal al-a'immah, qiyas, maslahah, sadd adz-dzari'ah, maqashid, qawa'id fiqhiyyah (mis. "الضَّرُورَاتُ تُبِيحُ الْمَحْظُورَاتِ"، "الْحَاجَةُ تُنَزَّلُ مَنْزِلَةَ الضَّرُورَةِ"), dan ijtihad jama'i di lembaga fatwa dan majma' fiqh.
3. Kelompok masalah yang biasa ada di muqarrar: ibadah (mis. pembatal puasa modern), muamalah (taqsith, 'inah, tawarruq), kedokteran (operasi plastik, bayi tabung, aborsi, penentuan jenis kelamin janin), dan keluarga (akad nikah online, tes kesehatan pranikah).

Format: bagan kelompok masalah, lalu daftar perangkat ijtihad dengan satu contoh penerapan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Menjawab Soal Khilaf Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian meminta langkah baku: "حَرِّرْ مَحَلَّ النِّزَاعِ، اعْرِضْ آرَاءَ الْفُقَهَاءِ، اسْتَدِلَّ لِكُلِّ رَأْيٍ بِدَلِيلَيْنِ، بَيِّنِ الْقَوْلَ الرَّاجِحَ وَفَصِّلْ سَبَبَ التَّرْجِيحِ". Ajari aku untuk masalah [SEBUTKAN MASALAH, mis. inhaler asma bagi orang puasa]:
1. Gambaran (تَصْوِيرُ) masalah secara medis atau teknis, secukupnya.
2. Tahrir mahall an-niza': bagian yang disepakati dan bagian yang diperselisihkan.
3. Pendapat-pendapat, dua dalil untuk tiap pendapat, dan munaqasyah singkat.
4. Pendapat yang rajih dan sebab tarjih-nya.

Sebut pendapat lembaga fatwa atau ulama tertentu hanya kalau kamu yakin; kalau ragu, sebut "sebagian ulama kontemporer".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Farq antar Akad Muamalah Kontemporer",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian pernah meminta "اُذْكُرِ الْفَرْقَ بَيْنَ الْبَيْعِ بِالتَّقْسِيطِ، وَبَيْعِ الْعِينَةِ، وَالتَّوَرُّقِ". Jelaskan:
1. Ta'rif tiap akad dan gambaran transaksinya dalam skema sederhana.
2. Hukum tiap akad dan dalilnya, termasuk khilaf bila ada.
3. Tabel perbedaan: jumlah pihak, kembali ke penjual atau tidak, tujuan, dan hukum.
4. Tambahkan akad lain di muqarrar-ku bila perlu: [SEBUTKAN AKAD LAIN, mis. murabahah lil amir bisy-syira'].

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Masalah, Hukum & Dalil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Masalah-masalah di muqarrar-ku: [SEBUTKAN MASALAH-MASALAH]. Buatkan tabel hafalan:
1. Kolom: masalah | disepakati atau diperselisihkan | pendapat | satu dalil kunci per pendapat | yang rajih.
2. Kolom khusus "دَلِيلٌ وَاحِدٌ" — karena kertas ujian pernah meminta satu dalil untuk tiap hukum.
3. Setelah tabel: kuis 8 soal "صَحٌّ أَوْ خَطَأٌ" tentang ada atau tidaknya khilaf. Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Qadhaya Fiqhiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Masalah di muqarrar-ku: [SEBUTKAN MASALAH-MASALAH]. Buatkan jadwal muraja'ah:
1. Bagi per kelompok (ibadah, muamalah, kedokteran, keluarga).
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu tahrir mahall an-niza', dua dalil, dan lima soal صح/خطأ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Analisis Masalah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab satu soal khilaf kontemporer dengan langkah baku (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Tahrir mahall an-niza': tepat atau tidak.
2. Pendapat dan dalil: lengkap atau tidak, dan apakah wajh dalalah-nya jelas.
3. Tarjih: apakah alasannya kuat.
4. Perkiraan nilai dan versi perbaikan yang ringkas.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Istadil & Shahih-Khatha'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari masalah-masalah di muqarrar-ku ([SEBUTKAN MASALAH-MASALAH]), buat drill seperti kertas ujian:
1. 5 soal "اسْتَدِلَّ لِكُلٍّ مِمَّا يَأْتِي بِدَلِيلٍ وَاحِدٍ".
2. 5 pernyataan "اُكْتُبْ (صَحٌّ) أَوْ (خَطَأٌ)" tentang ada atau tidaknya khilaf dan pendapat fuqaha.
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Qadhaya Fiqhiyyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN MASALAH-MASALAH]:
1. Empat السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Isi: satu soal khilaf dengan langkah baku (تحرير محل النزاع ← الآراء ← دليلان لكل رأي ← الراجح وسببه); satu soal "اُذْكُرِ الْفَرْقَ بَيْنَ ..."; satu soal "اسْتَدِلَّ لِكُلٍّ بِدَلِيلٍ وَاحِدٍ"; satu soal صح/خطأ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Qadhaya Fiqhiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN MASALAH-MASALAH]. Bantu aku menyusun strategi ujian:
1. Untuk tiap masalah: jenis soal yang cocok (khilaf dengan langkah baku, farq, istadil, صح/خطأ) dan satu contoh redaksinya dalam bahasa Arab.
2. Masalah yang disepakati dan yang diperselisihkan — karena soal صح/خطأ sering menguji ini.
3. Cara membagi waktu untuk empat soal berbobot sama.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Qadhaya Fiqhiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per masalah: gambaran → tahrir mahall an-niza' → pendapat dan dalil → yang dirajihkan syaikh dan alasannya.
2. Lengkapi harakat istilah.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi, terutama nama lembaga fatwa atau keputusan majma'. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Analisis Nazilah Baru dengan Perangkat Ijtihad",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku berlatih menganalisis masalah baru yang belum ada di muqarrar: [SEBUTKAN NAZILAH BARU, mis. kripto, transaksi paylater, donor ASI lewat bank ASI].
1. Tashwir masalah secara teknis dan pertanyaan yang harus dijawab ahli sebelum menghukumi.
2. Takyif fiqhi: akad atau masalah klasik yang paling dekat.
3. Kemungkinan pendapat dan dalil tiap pendapat, lalu kaidah dan maqashid yang terkait.
4. Tegaskan bahwa ini latihan akademik, bukan fatwa, dan sebut lembaga yang berwenang memberi fatwa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "falsafah-yunaniyah",
    name: "Falsafah Yunaniyah (Filsafat Yunani)",
    nameArabic: "الفلسفة اليونانية",
    arabic: "الفلسفة اليونانية",
    description: "Filsafat Yunani kuno — pemikiran Socrates, Plato, Aristoteles dan pengaruhnya terhadap filsafat Islam",
    descriptionArabic: "دراسة الفلسفة الإغريقية القديمة وأثرها في الفكر الإسلامي",
    category: "aqdi",
    kitabUtama: [
      { nama: "Al-Falsafah Al-Yunaniyyah", arabic: "الفلسفة اليونانية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["ushuluddin"],
    jurusan: ["aqidah"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Al-Falsafah Al-Yunaniyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الْفَلْسَفَةُ secara bahasa dan istilah, dan sebab munculnya filsafat di Yunani.
2. Periode-periodenya: filosof alam sebelum Socrates (mis. Thales, Heraclitus, Pythagoras, Demokritos), kaum Sofis, lalu masa Socrates–Plato–Aristoteles, dan aliran sesudahnya (Stoa, Epikuros, Neoplatonisme).
3. Untuk tiap periode: persoalan pokok yang dibahas (asal alam, pengetahuan, etika, metafisika).
4. Jalur masuknya filsafat Yunani ke dunia Islam melalui gerakan penerjemahan.

Nama, tahun, dan pendapat hanya yang kamu yakini.

Format: garis waktu, lalu tabel filosof | persoalan | pendapat pokok.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Filosof secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah pemikiran [SEBUTKAN FILOSOF, mis. Socrates, Plato, Aristoteles] dengan urutan yang biasa diuji:
1. Biografi singkat dan karya penting — hanya yang kamu yakini.
2. Pemikirannya tentang wujud (metafisika), pengetahuan (epistemologi), dan akhlak/politik — mis. نَظَرِيَّةُ الْمُثُلِ Plato, الْمُحَرِّكُ الْأَوَّلُ dan الْعِلَلُ الْأَرْبَعُ Aristoteles.
3. Pengaruhnya pada filosof dan mutakallimin Muslim.
4. Kritik ulama Muslim terhadap bagian yang bertentangan dengan akidah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Pengaruh Filsafat Yunani & Sikap Ulama",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan pertemuan filsafat Yunani dengan pemikiran Islam:
1. Gerakan penerjemahan (mis. Bait Al-Hikmah) dan penerjemah pentingnya — hanya yang kamu yakini.
2. Filosof Muslim yang terpengaruh (Al-Kindi, Al-Farabi, Ibnu Sina, Ibnu Rusyd) dan bentuk pengaruhnya.
3. Sikap ulama: yang mengambil manfaat (mis. mantiq sebagai alat) dan yang mengkritik — termasuk kritik Al-Ghazali dalam Tahafut Al-Falasifah, hanya isi yang kamu yakini.
4. Kerangka jawaban soal "بَيِّنْ أَثَرَ الْفَلْسَفَةِ الْيُونَانِيَّةِ فِي ..." dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Filosof & Pendapatnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Filosof di muqarrar-ku: [SEBUTKAN FILOSOF-FILOSOF]. Buatkan tabel hafalan:
1. Kolom: filosof (nama Arab berharakat) | periode | pendapat pokok (أَصْلُ الْوُجُودِ، الْمَعْرِفَةُ، الْأَخْلَاقُ) | istilah khas.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis 8 soal "إِلَى مَنْ يُنْسَبُ هَذَا الرَّأْيُ؟". Jangan beri jawaban dulu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Falsafah Yunaniyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per periode dan per filosof.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu istilah, satu pendapat + nisbahnya, dan satu kritik.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Nisbah Pendapat ke Filosof",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat 8 pernyataan pendapat filsafat dari filosof di muqarrar-ku ([SEBUTKAN FILOSOF-FILOSOF]), dengan redaksi Arab "إِلَى مَنْ يُنْسَبُ ...؟".
1. Untuk tiap pernyataan aku menyebut filosofnya dan menjelaskan maksud pendapat itu.
2. Satu pernyataan sekali jalan. JANGAN beri jawaban. Tunggu jawabanku.
3. Koreksi dengan alasan. Hanya pakai nisbah yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "اِشْرَحْ رَأْيَ ... فِي ..." dan 1 soal "قَارِنْ بَيْنَ أَفْلَاطُونَ وَأَرِسْطُو فِي ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Falsafah Yunaniyah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "اِشْرَحْ رَأْيَ ... فِي ... ثُمَّ نَاقِشْهُ"، "قَارِنْ بَيْنَ ..."، "بَيِّنْ أَثَرَ ... فِي الْفِكْرِ الْإِسْلَامِيِّ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Falsafah Yunaniyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap filosof atau bab: jenis soal yang cocok (syarah pendapat, perbandingan, pengaruh, munaqasyah, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "اِشْرَحْ ... ثُمَّ نَاقِشْهُ" yang dapat nilai penuh: paparan adil, lalu kritik dari sisi akal dan akidah.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Falsafah Yunaniyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per filosof: latar → pendapat pokok → istilah khas → pengaruh → kritik yang disampaikan syaikh.
2. Lengkapi nama dan istilah dalam huruf Arab berharakat.
3. Tandai (?) nama, tahun, atau pendapat yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Kritik Mutakallimin terhadap Filsafat Yunani",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kaji satu masalah yang diperdebatkan antara filosof dan mutakallimin: [SEBUTKAN MASALAH, mis. qidam al-'alam, ilmu Allah terhadap juz'iyyat, kebangkitan jasmani].
1. Pendapat filosof Yunani dan pengikutnya di dunia Islam.
2. Jawaban mutakallimin Ahlussunnah (Asy'ari-Maturidi), dengan dalil naqli dan 'aqli.
3. Pelajaran metodologis: kapan akal dan filsafat menjadi alat yang bermanfaat, dan kapan melampaui batas.

Isi kitab dan penisbatan pendapat hanya yang kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "ilm-nafs",
    name: "Ilm Nafs (Psikologi Islam)",
    nameArabic: "علم النفس",
    arabic: "علم النفس",
    description: "Psikologi dari perspektif Islam — jiwa, kepribadian, dan kesehatan mental dalam pandangan Al-Qur'an dan Sunnah",
    descriptionArabic: "دراسة النفس الإنسانية من المنظور الإسلامي في ضوء القرآن والسنة",
    category: "aqdi",
    kitabUtama: [
      { nama: "Ilm Al-Nafs Al-Islami", arabic: "علم النفس الإسلامي", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["ushuluddin"],
    jurusan: ["aqidah"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar 'Ilm An-Nafs Al-Islami",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif عِلْمُ النَّفْسِ, objek kajiannya, dan hubungannya dengan akidah, tasawwuf, dan dakwah.
2. Istilah-istilah jiwa dalam Al-Qur'an dan sunnah: النَّفْسُ، الرُّوحُ، الْقَلْبُ، الْعَقْلُ — bedanya menurut para ulama.
3. Aliran-aliran psikologi modern secara ringkas (behaviorisme, psikoanalisis, humanistik, kognitif) dan catatan terhadapnya.
4. Sumbangan ulama Muslim (mis. Al-Ghazali, Ibnu Sina, Ibnu Qayyim) — hanya isi yang kamu yakini.

Format: bagan, lalu tabel istilah | makna | dalil.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Tingkatan Nafs & Konsep Kepribadian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Tingkatan nafs yang disebut dalam Al-Qur'an: الْأَمَّارَةُ بِالسُّوءِ، اللَّوَّامَةُ، الْمُطْمَئِنَّةُ — dengan ayatnya (surat:ayat, redaksi hanya kalau kamu yakin).
2. Faktor pembentuk kepribadian: fitrah, lingkungan, pendidikan, dan ikhtiar manusia.
3. Motivasi (الدَّوَافِعُ) dan emosi (الِانْفِعَالَاتُ) dalam pandangan Islam, serta cara mengelolanya.
4. Kerangka jawaban soal "بَيِّنْ مَرَاتِبَ النَّفْسِ فِي الْقُرْآنِ" dalam poin.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Kesehatan Jiwa & Penyakit Hati",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الصِّحَّةُ النَّفْسِيَّةُ dari sudut pandang Islam, sebagai kajian akademik:
1. Ta'rif dan tanda-tanda jiwa yang sehat.
2. Penyakit hati yang dibahas ulama (hasad, riya', ghadhab, putus asa) — sebab dan terapinya menurut kitab yang kamu yakini isinya.
3. Beda penyakit hati (akhlak) dengan gangguan jiwa klinis, dan kenapa gangguan klinis butuh penanganan tenaga profesional di samping pendekatan agama.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Istilah & Dalil Kunci",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan dari bab [SEBUTKAN BAB, mis. maratib an-nafs, ad-dawafi', ash-shihhah an-nafsiyyah]:
1. Ta'rif yang wajib hafal persis (Arab berharakat + terjemah).
2. Dalil kunci untuk tiap konsep — hanya yang kamu yakini redaksinya.
3. Daftar bernomor (faktor, jenis, tanda) — kalau ragu, minta aku menempel dari diktat.
4. Lalu uji aku satu per satu. Tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Ilm Nafs",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif + dalil, satu perbandingan dengan aliran modern, dan satu soal 'allil.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "عَرِّفْ ... وَاسْتَدِلَّ لَهُ" dan 1 soal "قَارِنْ بَيْنَ نَظْرَةِ الْإِسْلَامِ وَ ... فِي ...".
2. 2 soal "عَلِّلْ".
3. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Analisis Kasus (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis satu kasus rekaan dengan konsep dari muqarrar (kasus dan analisisku di bawah). Koreksi seperti dosen:
1. Apakah konsep yang kupakai (tingkatan nafs, motivasi, emosi, penyakit hati) tepat?
2. Apakah saran yang kutulis sesuai tuntunan Islam dan realistis?
3. Apakah aku sudah membedakan masalah akhlak dari gejala yang butuh bantuan profesional?
4. Versi perbaikan yang ringkas.

Ini latihan akademik, bukan konsultasi. Kalau kasusnya menyangkut diriku sendiri dan terasa berat, sarankan aku bicara dengan orang tepercaya atau tenaga profesional.

Kasus dan analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Ilm Nafs (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "عَرِّفْ ... وَاسْتَدِلَّ لَهُ"، "بَيِّنْ مَرَاتِبَ ..."، "قَارِنْ بَيْنَ ..."، "عَلِّلْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Ilm Nafs",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap bab: jenis soal yang cocok (ta'rif + dalil, tingkatan, perbandingan dengan aliran modern, 'allil, ✓/✗) dan satu contoh redaksinya dalam bahasa Arab.
2. Dalil yang wajib hafal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Ilm Nafs",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per bab: ta'rif → dalil → pandangan ulama → perbandingan dengan psikologi modern → contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) nama tokoh, teori, atau kutipan yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Dialog Psikologi Islam & Psikologi Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan pandangan Islam dan satu aliran psikologi modern tentang [SEBUTKAN TEMA, mis. motivasi, kecemasan, pembentukan kebiasaan].
1. Pandangan aliran modern itu, dipaparkan secara adil.
2. Pandangan Islam, dengan dalil yang kamu yakini.
3. Titik temu yang bisa dimanfaatkan dan titik beda yang prinsipil.
4. Satu penerapan sehat untuk kehidupan mahasiswa.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "wasail-tabligh",
    name: "Wasail Tabligh ad-Da'wah",
    nameArabic: "وسائل تبليغ الدعوة",
    arabic: "وسائل تبليغ الدعوة",
    description: "Media dan sarana penyampaian dakwah — dari mimbar hingga media digital",
    descriptionArabic: "دراسة وسائل الإعلام والتواصل المستخدمة في نشر الدعوة الإسلامية",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Wasail At-Tabligh wa Ad-Da'wah", arabic: "وسائل التبليغ والدعوة", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["ushuluddin", "dakwah"],
    jurusan: ["hadits", "dakwah-ushuluddin"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Wasail Tabligh Ad-Da'wah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini seperti yang diuji:
1. Ta'rif الْوَسَائِلُ secara bahasa dan istilah, dan bedanya dengan uslub dan manhaj dakwah.
2. Pembagian wasail dakwah (kertas ujian menanyakan tiga bagiannya), sebab-sebab keragaman wasail, dan ciri-ciri wasail dakwah.
3. Kaidah "الْوَسَائِلُ لَهَا أَحْكَامُ الْمَقَاصِدِ" dan penerapannya.
4. Wasail pokok: al-qaul (dan jenis-jenisnya), qudwah hasanah, ad-dars ad-dini, kisah, radio, televisi satelit, dan internet.

Format: bagan, lalu tabel wasilah | ciri | kelebihan | dhawabith.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Wasail Klasik: Qaul, Qudwah, Dars & Qishshah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan wasail klasik seperti yang ditanyakan kertas ujian:
1. الْقَوْلُ: kenapa menjadi wasilah pertama (dalil dari Al-Qur'an, ayat hanya yang kamu yakini), jenis-jenisnya, dan dhawabith-nya.
2. الْقُدْوَةُ الْحَسَنَةُ: ta'rif istilah dan ciri-ciri uslub ini.
3. الدَّرْسُ الدِّينِيُّ: faedahnya dan cara memanfaatkannya dalam dakwah.
4. الْقِصَّةُ: faktor keberhasilan kisah dalam dakwah.

Tulis poin-poin yang siap dipakai untuk soal "أَكْمِلْ" dan "اُذْكُرْ".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Wasail Modern: Radio, TV & Internet",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan wasail modern sesuai muqarrar:
1. Radio: tujuan dan peluangnya dalam dakwah.
2. Televisi satelit: pentingnya sebagai wasilah dakwah, tantangan, dan syaratnya.
3. Internet: sisi-sisi pentingnya dalam dakwah, biaya dan jangkauannya, serta etika dan bahayanya.
4. Beberapa pernyataan yang sering keliru dipahami (mis. tentang biaya dakwah lewat internet atau sejarah TV satelit), dengan penjelasan yang benar.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif, Aqsam & Poin Bernomor",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kertas ujian penuh soal "اُذْكُرْ ... إِجْمَالًا" dan "أَكْمِلْ: (١) ... (٢) ...". Buatkan daftar hafalan:
1. Ta'rif (Arab berharakat + terjemah): الْوَسَائِلُ، الْقُدْوَةُ، الدَّرْسُ الدِّينِيُّ.
2. Semua daftar bernomor di muqarrar: aqsam al-wasail, khasha'ish, asbab tanawwu', anwa' al-qaul, fawa'id ad-dars, dan lainnya — hanya poin yang kamu yakini; kalau ragu, minta aku menempel dari diktat.
3. Lalu uji aku dengan soal أَكْمِلْ, satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Wasail Tabligh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB, mis. ta'rif & aqsam, al-qaul, al-qudwah, internet]. Buatkan jadwal muraja'ah:
1. Bagi per wasilah atau bab.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu ta'rif, satu daftar bernomor, lima soal صح/خطأ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Shahih-Khatha' ma'a At-Tashwib & Akmil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill seperti kertas ujian:
1. 5 pernyataan "ضَعْ (صَحّ) أَوْ (خَطَأ) مَعَ تَصْوِيبِ الْخَطَأِ إِنْ وُجِدَ".
2. 5 soal "أَكْمِلْ مَا يَأْتِي" dengan dua titik isian: (١) ... (٢) ....
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dengan alasan.

Hanya buat soal yang jawabannya kamu yakini sesuai muqarrar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Rancang Wasilah Dakwah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku merancang pemakaian satu wasilah dakwah untuk sasaran tertentu, atau menjawab satu soal uraian (di bawah). Koreksi seperti dosen:
1. Apakah wasilah dan sasarannya cocok, dan apakah dhawabith syar'i-nya terpenuhi?
2. Poin yang kuat, lemah, atau terlewat bila dibandingkan dengan teori di muqarrar.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Versi perbaikan yang ringkas.

Rancangan atau jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Wasail Tabligh (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB]:
1. Tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Dua soal pertama masing-masing berisi 4 pertanyaan pendek: عَرِّفْ ...، اُذْكُرْ ... إِجْمَالًا، مَا أَهَمُّ ...؟، اِشْرَحْ كَيْفَ يُمْكِنُ تَوْظِيفُ ...؛ soal ketiga: صح/خطأ مع التصويب dan أَكْمِلْ.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Wasail Tabligh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap wasilah atau bab: jenis soal yang cocok (ta'rif, daftar bernomor, syarah pemanfaatan, صح/خطأ, أَكْمِلْ) dan satu contoh redaksinya dalam bahasa Arab.
2. Daftar bernomor yang wajib hafal, karena soal "اُذْكُرْ" dan "أَكْمِلْ" mendominasi.
3. Cara menjawab 8 pertanyaan pendek dalam waktu terbatas.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Wasail Tabligh",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per wasilah: ta'rif → daftar bernomor (ciri, faedah, dhawabith) → contoh dari syaikh.
2. Lengkapi harakat istilah.
3. Tandai (?) daftar yang poinnya kurang atau terpotong. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Strategi Dakwah Digital yang Beradab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku ingin berdakwah lewat [SEBUTKAN PLATFORM, mis. Instagram, TikTok, YouTube] untuk sasaran [SEBUTKAN SASARAN, mis. pelajar SMA].
1. Terapkan teori wasail di muqarrar: ciri wasilah yang baik, dhawabith al-qaul, dan qudwah.
2. Rencana konten 4 minggu yang realistis, dengan format yang cocok untuk platform itu.
3. Rambu syar'i dan etika: menjaga sumber ilmu, tidak memancing debat, dan menjaga niat.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "syubhat-sunnah",
    name: "Syubhat Hawla as-Sunnah",
    nameArabic: "شبهات حول السنة",
    arabic: "شبهات حول السنة",
    description: "Kajian dan bantahan atas syubhat (keraguan) seputar otentisitas dan kehujjahan Sunnah Nabi",
    descriptionArabic: "دراسة الشبهات المثارة حول السنة النبوية والرد عليها بالحجج العلمية",
    category: "haditsi",
    kitabUtama: [
      { nama: "As-Sunnah An-Nabawiyyah bayna Ahl al-Fiqh wa Ahl al-Hadits", arabic: "السنة النبوية بين أهل الفقه وأهل الحديث", penulis: "Muhammad Al-Ghazali" },
    ],
    tingkat: ["3", "4", "2"],
    fakultas: ["ushuluddin", "dirasat"],
    jurusan: ["hadits", "dirasat_ushuluddin"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Syubhat Hawla As-Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Jalan-jalan yang ditempuh para penyerang sunnah (سُبُلُ الطَّعْنِ فِي السُّنَّةِ): terhadap kehujjahan sunnah, terhadap para sahabat dan perawi (mis. Abu Hurairah), terhadap tadwin, terhadap hadits tertentu (sihir, lalat, sujud matahari), dan terhadap manhaj kritik muhadditsin.
2. Siapa saja pengusungnya secara umum: sebagian orientalis, kelompok yang hanya berpegang pada Al-Qur'an, dan lainnya — tanpa menisbatkan ucapan tertentu kepada tokoh kalau kamu tidak yakin.
3. Manhaj ilmiah membantah syubhat, dalam poin-poin.

Format: bagan kategori syubhat, lalu daftar manhaj bantahan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Cara Membantah Syubhat atas Satu Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Soal ujian sering berbentuk: teks hadits, lalu "كَيْفَ تُفَنِّدُ الشُّبُهَاتِ الْمُثَارَةَ حَوْلَ الْحَدِيثِ فِي نِقَاطٍ مَعَ التَّدْلِيلِ عَلَيْهَا؟". Ajari aku untuk hadits [SEBUTKAN HADITS MUQARRAR, mis. hadits lalat, hadits sihir Nabi ﷺ]:
1. Ringkas syubhat-syubhatnya secara adil, satu per satu.
2. Bantahan per syubhat dalam poin: kesahihan riwayat, makna yang benar menurut syurrah, kaidah bahasa, dan kaidah akidah.
3. Tulis jawaban model dalam bahasa Arab + terjemah, bernomor sesuai syubhat.

Kutip matan hanya yang kamu yakini redaksinya; kalau ragu, minta aku menempelkannya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Syubhat seputar Sahabat & 'Adalah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan syubhat seputar sahabat seperti yang diuji:
1. Syubhat terhadap Abu Hurairah: sifat-sifatnya, sebab banyaknya riwayat, dan jawaban atas keraguan yang dilontarkan.
2. 'Adalah ash-shahabah: maknanya, dalilnya, dan kenapa riwayat sahabat diterima tanpa menanyakan 'adalah mereka.
3. Jawaban atas klaim bahwa pemalsuan hadits dimulai di masa Nabi ﷺ atau bahwa sahabat saling mendustakan, dan atas sikap tawaqquf terhadap sahabat yang terlibat fitnah.

Format: syubhat → bantahan bernomor → dalil.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Tabel Hafalan Syubhat & Bantahan Ringkas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari syubhat-syubhat di muqarrar-ku ([SEBUTKAN SYUBHAT, mis. hadits lalat, sihir, Abu Hurairah, sujud matahari, wadh' di masa Umawi]), buatkan tabel hafalan:
1. Kolom: syubhat (satu kalimat) | pengusungnya secara umum | 3–4 poin bantahan | dalil kunci.
2. Poin bantahan ditulis dalam Arab singkat + arti.
3. Setelah tabel: uji aku — kamu sebut syubhat, aku sebut poin bantahannya. Satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Syubhat Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Syubhat di muqarrar-ku: [SEBUTKAN SYUBHAT]. Buatkan jadwal muraja'ah:
1. Bagi per kelompok syubhat.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: tulis bantahan satu syubhat dalam poin, lalu tiga soal ✓/✗ مَعَ التَّعْلِيلِ.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Latihan Bantah Syubhat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku mencoba menjawab soal syubhat (soal dan jawabanku di bawah). Koreksi seperti mushahhih:
1. Apakah syubhat-nya kuringkas dengan adil dan lengkap?
2. Poin bantahan yang kuat, lemah, atau terlewat — dan dalil yang kurang.
3. Bahasa Arab tulisanku bila kutulis dalam Arab: maksimal 5 koreksi.
4. Perkiraan nilai dan versi perbaikan dalam poin.

Soal dan jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Shahih-Khatha' ma'a At-Ta'lil & Ma Qauluka",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari muqarrar [SEBUTKAN SYUBHAT], buat drill seperti kertas ujian:
1. 6 pernyataan "صَحٌّ أَمْ خَطَأٌ مَعَ التَّعْلِيلِ".
2. 3 soal pendek "مَا قَوْلُكَ فِيمَنْ زَعَمَ ..." atau "بِمَ تُفَسِّرُ ...".
3. JANGAN beri jawaban. Tunggu jawabanku.
4. Koreksi dan nilai ta'lil-ku, bukan hanya tandanya.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Syubhat Sunnah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN SYUBHAT]:
1. Dua atau tiga السؤال dengan bobot درجة, redaksi Arab seperti kertas asli.
2. Campuran: teks hadits + "كَيْفَ تُفَنِّدُ الشُّبُهَاتِ ... فِي نِقَاطٍ"، "لَخِّصْ قَوْلَ ... ثُمَّ فَصِّلِ الْقَوْلَ فِي الرَّدِّ"، "بَيِّنِ الشُّبْهَةَ مَعَ الرَّدِّ عَلَيْهَا بِاخْتِصَارٍ"، lalu ✓/✗ مَعَ التَّعْلِيلِ.
3. Kutip matan hanya yang kamu yakini redaksinya.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Syubhat Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN SYUBHAT]. Bantu aku menyusun strategi ujian:
1. Untuk tiap syubhat: bentuk soal yang cocok dan satu contoh redaksinya dalam bahasa Arab.
2. Kerangka jawaban "فِي نِقَاطٍ مَعَ التَّدْلِيلِ" yang dapat nilai penuh, dan cara membagi waktu antara soal besar dan ✓/✗.
3. Rencana H-7 sampai H-1.

Jangan mengklaim syubhat tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Syubhat Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per syubhat: teks syubhat → pengusung → poin bantahan → dalil yang disebut syaikh.
2. Lengkapi harakat istilah. Jangan mengubah atau melengkapi matan hadits dari ingatan.
3. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Syubhat di Media Sosial & Cara Menjawabnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ada unggahan atau video yang meragukan sunnah (ringkasannya kutempel di bawah). Bantu aku:
1. Kenali syubhat intinya dan kaitkan dengan kategori syubhat yang sudah kupelajari.
2. Susun jawaban ilmiah dalam poin, dengan dalil dan rujukan yang kamu yakini.
3. Ubah menjadi jawaban singkat yang santun untuk orang awam (5–7 kalimat), tanpa menyerang pribadi.

Ringkasan unggahan:
[TEMPEL UNGGAHAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tarikh-dakwah",
    name: "Tarikh ad-Da'wah al-Islamiyyah",
    nameArabic: "تاريخ الدعوة الإسلامية",
    arabic: "تاريخ الدعوة الإسلامية",
    description: "Sejarah perjalanan dakwah Islam dari masa Nabi hingga era kontemporer",
    descriptionArabic: "دراسة مسيرة الدعوة الإسلامية عبر العصور من عهد النبي ﷺ حتى العصر الحديث",
    category: "tarikhi",
    kitabUtama: [
      { nama: "Tarikh Ad-Da'wah Al-Islamiyyah", arabic: "تاريخ الدعوة الإسلامية", penulis: "Manhaj Al-Azhar" },
    ],
    tingkat: ["3", "4"],
    fakultas: ["ushuluddin", "dakwah"],
    jurusan: ["dakwah-ushuluddin"],
    recommendedAI: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tarikh Ad-Da'wah Al-Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Fase-fase dakwah: masa Nabi ﷺ (Makkah dan Madinah), Khulafa' Rasyidin, Umawiyah, 'Abbasiyah, hingga masa modern.
2. Untuk tiap fase: ciri dakwah, sarana, tokoh, dan kawasan yang dicapai.
3. Faktor-faktor tersebarnya Islam (dakwah, akhlak pedagang, ulama, hijrah) dan bantahan terhadap klaim "Islam tersebar dengan pedang".

Tahun dan nama hanya yang kamu yakini.

Format: garis waktu, lalu tabel fase | ciri | tokoh | kawasan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Dakwah Nabi ﷺ: Fase Makkah & Madinah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan dakwah Nabi ﷺ seperti yang biasa diuji:
1. Tahapan: dakwah sirriyyah, jahriyyah, kepada kabilah-kabilah, hijrah, lalu dakwah kepada raja-raja.
2. Ciri dakwah Makkah (fokus akidah, sabar) dan Madinah (membangun masyarakat) dengan contoh.
3. Pelajaran manhaj dari tiap tahap bagi da'i.
4. Kerangka jawaban "تَحَدَّثْ عَنْ مَرَاحِلِ الدَّعْوَةِ فِي الْعَهْدِ الْمَكِّيِّ" dalam poin.

Peristiwa hanya yang kamu yakini riwayatnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Masuknya Islam ke Satu Kawasan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan sejarah dakwah di [SEBUTKAN KAWASAN, mis. Mesir, Afrika Utara, Asia Tenggara, Anak Benua India]:
1. Masa dan jalur masuknya Islam — sajikan teori-teori yang ada sebagai khilaf sejarah bila memang diperselisihkan.
2. Tokoh dan lembaga yang berperan.
3. Faktor keberhasilan dan tantangannya.
4. Pelajaran bagi da'i hari ini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Kronologi & Tokoh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan tabel kronologi dari bab [SEBUTKAN BAB, mis. dakwah Nabi ﷺ, masa Khulafa', penyebaran ke Asia]:
1. Kolom: tahun (H/M) | peristiwa | tokoh | pelajaran dakwah.
2. Isi hanya data yang kamu yakini; kosongkan dan tandai "cek" kalau ragu.
3. Setelah tabel: kuis urutkan peristiwa dan tebak tokoh. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tarikh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per fase atau kawasan.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: garis waktu dari ingatan, satu tokoh, dan satu pelajaran dakwah.
4. Dua hari terakhir untuk latihan soal gaya kertas ujian.

Format: tabel (hari | bahan | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "تَحَدَّثْ عَنْ ..." dan 2 soal "عَلِّلْ".
2. 5 pernyataan "ضَعْ عَلَامَةَ (✓) أَوْ (✗) مَعَ التَّعْلِيلِ".
3. 3 soal "رَتِّبِ الْأَحْدَاثَ الْآتِيَةَ" atau "أَكْمِلْ".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat soal yang jawabannya kamu yakini benar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Analisis Faktor Keberhasilan Dakwah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menganalisis faktor keberhasilan atau hambatan dakwah pada satu fase atau kawasan (analisisku di bawah). Koreksi seperti dosen:
1. Apakah fakta sejarah yang kupakai tepat, dan mana yang perlu kucek?
2. Apakah faktornya lengkap (da'i, mad'u, sarana, kondisi politik dan sosial)?
3. Apakah pelajaran yang kutarik relevan untuk dakwah hari ini?
4. Versi perbaikan yang ringkas.

Analisisku:
[TEMPEL ANALISISKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tarikh Dakwah (Gaya Kertas Azhar)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian tahriri dari muqarrar [SEBUTKAN BAB-BAB]:
1. Tiga atau empat السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli.
2. Campuran: "تَحَدَّثْ عَنْ مَرَاحِلِ ..."، "بَيِّنْ عَوَامِلَ انْتِشَارِ الْإِسْلَامِ فِي ..."، "عَلِّلْ"، "رَتِّبْ"، ✓/✗ مَعَ التَّعْلِيلِ.
3. Hanya fakta yang kamu yakini.
4. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian Tarikh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap fase atau kawasan: jenis soal yang cocok dan satu contoh redaksinya dalam bahasa Arab.
2. Tahun dan tokoh yang wajib hafal, serta cara mengingatnya.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Tarikh Dakwah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per fase: peristiwa → tokoh → sarana dakwah → pelajaran yang disampaikan syaikh.
2. Lengkapi harakat nama dan istilah.
3. Tandai (?) tahun, nama, atau peristiwa yang terpotong atau meragukan. Jangan menambal dengan tebakan.
4. Tutup dengan 5 poin inti dan 3 pertanyaan muraja'ah.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Pelajaran Sejarah Dakwah untuk Da'i Masa Kini",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ambil satu episode sejarah dakwah [SEBUTKAN EPISODE, mis. dakwah para pedagang di Nusantara, dakwah di Afrika Barat] dan bantu aku:
1. Ringkas episodenya — hanya fakta yang kamu yakini.
2. Tarik 4–5 pelajaran manhaj yang relevan untuk dakwah hari ini.
3. Rancang satu penerapan nyata untuk komunitasku.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  /* ============================================================
     MADDAH BANAT (Dirasat Islamiyah wal 'Arabiyah Banat — Ushuluddin), ditambahkan 2026-10 dari soal imtihan asli
     ============================================================ */

  {
    id: "milal-nihal",
    name: "Milal wa Nihal",
    nameArabic: "الملل والنحل",
    descriptionArabic: "دراسة الأديان والمذاهب القديمة: الوضعية والسماوية، وعقائدها، ونقدها في ضوء الإسلام",
    description: "Agama-agama dan aliran kuno (Mesir kuno, India, Persia) — keyakinan, tokoh, dan kritiknya",
    category: "aqdi",
    kitabUtama: [
      { nama: "Al-Milal wa an-Nihal", arabic: "الملل والنحل", penulis: "Asy-Syahrastani" },
    ],
    tingkat: ["1"],
    fakultas: ["dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Milal wa Nihal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna الْمِلَلُ dan النِّحَلُ secara bahasa dan istilah, dan bedanya dengan ilmu perbandingan agama modern.
2. Pembagian agama: samawi dan wadh'i (buatan manusia), dengan contoh dari muqarrar-ku: [SEBUTKAN BAB, mis. agama Mesir kuno, Hindu/Weda, Buddha, Zoroaster, Mani, Mazdak].
3. Untuk tiap agama: asal-usul singkat, tokoh pendiri (kalau ada), keyakinan pokok, dan titik kritiknya dari sudut akidah Islam.

Format: tabel agama | wilayah & masa | keyakinan pokok | titik kritik. Jangan menambah klaim sejarah yang tidak kamu yakini; tandai yang diperdebatkan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Agama Kuno secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah [SEBUTKAN AGAMA, mis. agama Mesir kuno, Weda, Buddha, Zoroaster] dengan urutan yang biasa diuji:
1. Konsep ketuhanan dan kitab/teks sucinya.
2. Pandangan tentang penciptaan alam, jiwa, dan akhirat (mis. nirwana, reinkarnasi, kebangkitan).
3. Ritual dan etika pokoknya.
4. Simbol dan istilah khasnya, dengan makna masing-masing.
5. Kritik dari sudut tauhid, dalam poin.

Istilah ditulis dalam bahasa Arab seperti di muqarrar + terjemah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan Agama Persia: Zoroaster, Mani, Mazdak",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buat perbandingan الزَّرَادُشْتِيَّةُ، الْمَانَوِيَّةُ، الْمَزْدَكِيَّةُ:
1. Tokoh, masa, dan klaim kenabian masing-masing.
2. Konsep dua prinsip (cahaya dan gelap) dan perbedaannya di tiap aliran.
3. Etika: sikap terhadap jasad, makanan, harta, dan pernikahan.
4. Titik kritik dari sudut tauhid.

Format: tabel perbandingan, lalu 5 pernyataan ✓/✗ untuk menguji pemahamanku (jawaban di akhir).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Agama & Keyakinannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Agama dan aliran di muqarrar-ku: [SEBUTKAN]. Buatkan kartu hafalan:
1. Satu kartu per agama: pendiri | wilayah | konsep tuhan | konsep akhirat | 2 istilah khas (Arab + makna).
2. Lalu uji aku: kamu sebut istilahnya (mis. النِّرْفَانَا، الْفِيدَا), aku sebut agama dan maknanya. Satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Milal wa Nihal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah:
1. Bagi per agama.
2. Jadwal ulang H+1, H+3, H+7, lalu mingguan sampai imtihan.
3. Cara menguji diri tiap sesi: satu soal "كَيْفَ ..."/"مَا مَعْنَى ..." dan tiga pernyataan ✓/✗.

Format: tabel (hari | agama | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 3 soal esai pendek, mis. "كَيْفَ حَلَّ الْكَهَنَةُ مُشْكِلَةَ ..."، "مَا مَعْنَى الرُّمُوزِ فِي ..."، "وَضِّحِي أَهَمَّ مُعْتَقَدَاتِ ...".
2. 5 pernyataan "ضَعِي عَلَامَةَ (✓) أَوْ (✗)".
3. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi dengan alasan.

Hanya buat pernyataan yang kamu yakini benar atau salahnya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Kritik Akidah (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menulis kritik terhadap satu keyakinan [SEBUTKAN, mis. dualisme Zoroaster, reinkarnasi] (tulisanku di bawah). Koreksi seperti dosen:
1. Apakah keyakinannya kujelaskan dengan adil sebelum dikritik?
2. Apakah argumenku tepat dari sudut akal dan dalil?
3. Bagian yang lemah atau berlebihan.
4. Versi perbaikan yang ringkas.

Tulisanku:
[TEMPEL TULISANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Milal wa Nihal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian dari muqarrar [SEBUTKAN BAB-BAB]:
1. Dua السؤال dengan bobot درجة (total 100), redaksi Arab seperti kertas asli (bentuk muannats kalau aku mahasiswi).
2. Campuran: soal esai "كَيْفَ/مَا/وَضِّحِي" dan ✓/✗.
3. JANGAN beri jawaban. Tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun strategi ujian:
1. Untuk tiap agama: poin yang paling mungkin ditanyakan dan satu contoh redaksi soalnya.
2. Daftar istilah Arab yang wajib kukenal.
3. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar". Susun berdasarkan pola soal.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku per agama: asal-usul → konsep tuhan → penciptaan → akhirat → ritual → kritik. Lengkapi harakat istilah. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi; jangan menambal dengan tebakan. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Jejak Agama Kuno di Pemikiran Modern",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku melihat relevansi maddah ini hari ini:
1. Gagasan dari agama kuno yang muncul lagi dalam spiritualitas modern (mis. reinkarnasi, meditasi tanpa tuhan).
2. Cara dialog yang santun dan argumentatif dengan penganutnya.
3. Tiga bacaan lanjutan dari ulama muslim — hanya judul yang kamu yakini ada.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "tarikh-sunnah",
    name: "Tarikh as-Sunnah",
    nameArabic: "تاريخ السنة",
    descriptionArabic: "تاريخ السنة النبوية: حجيتها، وروايتها في عهد الصحابة، وتدوينها عبر القرون، وأعلام المحدثين",
    description: "Sejarah Sunnah: kehujjahan, periwayatan sahabat, pembukuan per abad, dan tokoh-tokoh hadits",
    category: "haditsi",
    kitabUtama: [
      { nama: "As-Sunnah qabla at-Tadwin", arabic: "السنة قبل التدوين", penulis: "Muhammad 'Ajjaj al-Khathib" },
    ],
    tingkat: ["1"],
    fakultas: ["dirasat", "ushuluddin"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Tarikh as-Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna السُّنَّةُ secara bahasa dan menurut ahli hadits, ushul, dan fiqh — tabel perbandingan.
2. Kehujjahan sunnah dan kedudukannya terhadap Al-Qur'an (bayan taqrir, tafsir, tafshil, takhshish, taqyid, dan hukum yang tidak disebut Al-Qur'an).
3. Garis waktu: sunnah di masa Nabi ﷺ → periwayatan sahabat → tadwin abad 1, 2, 3 Hijriah, dengan metode penyusunan tiap abad.

Format: bagan garis waktu, lalu tabel abad | metode | contoh kitab | tokoh.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Larangan & Izin Menulis Hadits",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan masalah كِتَابَةُ الْحَدِيثِ seperti yang diuji:
1. Hadits-hadits larangan dan hadits-hadits izin — hanya yang kamu yakini redaksinya.
2. Cara para ulama mengompromikan keduanya (nasakh, larangan khusus, kekhawatiran tercampur dengan Al-Qur'an, dll.), dengan pemilik pendapatnya.
3. Bukti perhatian Nabi ﷺ terhadap tulis-menulis.
4. Siapa yang pertama membukukan sunnah secara resmi dan atas perintah siapa.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Manhaj Sahabat dalam Periwayatan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan:
1. Manhaj sahabat dalam meriwayatkan hadits: tatsabbut, menyedikitkan riwayat, meriwayatkan dengan makna — dan siapa pelopornya.
2. Sebab perbedaan sahabat dalam banyak-sedikitnya riwayat, dengan contoh (Abu Hurairah, Anas, Jabir, dll.).
3. Pusat-pusat hadits (دُورُ الْحَدِيثِ) di Madinah, Makkah, Kufah, Bashrah, Syam, dan Mesir beserta sahabat pemimpinnya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Tokoh, Abad & Kitab",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu hafalan:
1. Tokoh: nama | abad | peran (mis. pelopor tadwin, imam jarh wa ta'dil, pemimpin dar al-hadits) | ucapan ulama tentangnya yang masyhur.
2. Metode penyusunan per abad (shahifah, mushannaf, musnad, shahih, sunan) dengan contoh kitab.
3. Lalu uji aku dengan soal "أَكْمِلِي": kamu sebut perannya, aku sebut nama tokohnya. Satu per satu.

Hanya fakta yang kamu yakini; tandai yang diperselisihkan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Tarikh as-Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar-ku mencakup [SEBUTKAN BAB-BAB]. Buatkan jadwal muraja'ah H+1, H+3, H+7, lalu mingguan. Tiap sesi: satu soal pilihan ganda, dua ✓/✗ dengan pembetulan, dan dua "أَكْمِلِي".

Format: tabel (hari | bab | cara menguji | durasi).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 4 soal pilihan ganda (أ/ب/ج), mis. tentang definisi sunnah menurut ulama tertentu atau sahabat paling banyak riwayat.
2. 5 pernyataan "بَيِّنِي الصَّوَابَ وَالْخَطَأَ مَعَ تَصْوِيبِ الْخَطَأِ".
3. 5 soal "أَكْمِلِي".
4. JANGAN beri jawaban. Tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Kompromi Dalil (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku menjawab soal "كَيْفَ تُوَفِّقِينَ بَيْنَ ..." (jawabanku di bawah). Koreksi seperti dosen: ketepatan dalil, kelengkapan pendapat ulama, susunan jawaban, dan beri versi perbaikan.

Jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Tarikh as-Sunnah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan satu kertas ujian dari muqarrar [SEBUTKAN BAB-BAB]: tiga atau empat السؤال (total 100 درجة) — esai (dalil kehujjahan, kompromi dalil, metode tadwin), pilihan ganda, صواب/خطأ dengan pembetulan, dan أَكْمِلِي. JANGAN beri jawaban; tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Susun: poin yang paling sering ditanyakan per bab dengan contoh redaksinya, daftar tokoh dan kitab wajib hafal, dan rencana H-7 sampai H-1. Jangan mengklaim soal "pasti keluar".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku menjadi garis waktu per abad: peristiwa → tokoh → metode → kitab. Lengkapi harakat nama dan istilah. Tandai (?) yang meragukan; jangan menambal dengan tebakan. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Dari Tadwin ke Hadits Digital",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Hubungkan sejarah tadwin dengan masa kini: bagaimana prinsip tatsabbut sahabat diterapkan saat menerima hadits di media sosial, dan cara memeriksa sebuah hadits secara bertahap sebelum menyebarkannya.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "qashash-quran",
    name: "Qashash al-Qur'an",
    nameArabic: "القصص القرآني",
    descriptionArabic: "دراسة القصص في القرآن الكريم: خصائصها، وأهدافها، وفوائد التكرار فيها، مع تحليل قصص الأنبياء والأمم",
    description: "Kisah-kisah Al-Qur'an: ciri, tujuan, rahasia pengulangan, dan analisis kisah para nabi & umat",
    category: "qurani",
    kitabUtama: [
      { nama: "Al-Qashash al-Qur'ani", arabic: "القصص القرآني", penulis: "Muqarrar Qism at-Tafsir" },
    ],
    tingkat: ["1"],
    fakultas: ["dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Qashash al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna الْقَصَصُ secara bahasa dan istilah, dan perbedaan kisah Al-Qur'an dengan kisah lainnya.
2. Macam-macam kisah dalam Al-Qur'an (para nabi, umat terdahulu, peristiwa di masa Nabi ﷺ).
3. Tujuan-tujuan kisah (mis. kesatuan risalah, meneguhkan hati Nabi ﷺ, pelajaran bagi umat) dan rahasia pengulangannya.
4. Kapan waktu dan tempat disebut dalam kisah, dan kapan tidak.

Format: bagan, lalu tabel tujuan | contoh kisah | ayat (hanya yang kamu yakini redaksinya).

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Satu Kisah secara Tuntas",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah kisah [SEBUTKAN KISAH, mis. kaum Hud, kaum Shalih, Ashhabul Kahfi, Dzul Qarnain, Ashhabul Ukhdud, Qarun, haditsul ifki, perang Tabuk] dengan urutan:
1. Surah dan ayat tempat kisah ini disebut.
2. Alur singkat dan tokoh-tokohnya.
3. Pertanyaan "mengapa" yang biasa diuji (mis. mengapa perbuatan sebagian dinisbatkan kepada seluruh kaum, mengapa dua azab disebut bersama).
4. Pelajaran dan hukum yang diambil.

Jangan menambah detail israiliyyat; kalau ada riwayat lemah, sebutkan bahwa itu lemah.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Rahasia Pengulangan Kisah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan فَائِدَةُ التَّكْرَارِ فِي الْقَصَصِ الْقُرْآنِيِّ dengan contoh kisah Nabi Musa atau Nabi Hud di beberapa surah: apa yang ditambahkan atau ditekankan di tiap tempat dan mengapa. Format tabel surah | bagian kisah | fokus | hikmah.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Kisah & Ayatnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Kisah di muqarrar-ku: [SEBUTKAN]. Buatkan kartu: kisah | surah | 3 poin alur | 2 pelajaran | satu pertanyaan "عَلَامَ يَدُلُّ ..." beserta jawabannya. Lalu uji aku satu per satu dan tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Qashash",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan jadwal muraja'ah per kisah (H+1, H+3, H+7, lalu mingguan sampai imtihan). Tiap sesi: satu soal esai pendek, dua pilihan ganda, dua ✓/✗.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari kisah [SEBUTKAN], buat drill dengan redaksi Arab seperti kertas ujian:
1. 4 soal esai pendek ("مَا الْفَرْقُ ..."، "مِنْ أَيْنَ عَرَفْنَا ..."، "لِمَ ..."، "مَا مَظَاهِرُ ...").
2. 5 pilihan ganda (أ/ب/ج).
3. 5 pernyataan ✓/✗.
4. JANGAN beri jawaban; tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Menjawab Esai (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ini jawabanku untuk soal [TULIS SOAL]. Koreksi seperti dosen: ketepatan isi, ayat yang kupakai, susunan poin, dan beri versi perbaikan yang siap ditulis di kertas ujian.

Jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Qashash",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan kertas ujian dari muqarrar [SEBUTKAN KISAH]: soal esai 80 درجة (8 poin), pilihan ganda 10 درجة, ✓/✗ 10 درجة, redaksi Arab seperti kertas asli. JANGAN beri jawaban; tunggu jawabanku seluruhnya, lalu nilai.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN KISAH]. Susun poin yang paling mungkin ditanyakan per kisah beserta contoh redaksi soal, dan rencana H-7 sampai H-1. Jangan mengklaim soal "pasti keluar".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku per kisah: ayat → alur → pertanyaan penting → pelajaran. Lengkapi harakat ayat hanya yang kamu yakini; tandai (?) yang perlu kucek di mushaf. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Kisah Al-Qur'an untuk Dakwah & Mengajar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun satu kajian 15 menit dari kisah [SEBUTKAN] untuk remaja: pembuka, alur kisah, tiga pelajaran yang relevan dengan kehidupan sekarang, dan penutup — tetap setia pada ayat dan tafsir yang mu'tabar.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "syubhat-quran",
    name: "Syubhat Hawla al-Qur'an",
    nameArabic: "شبهات حول القرآن",
    descriptionArabic: "دراسة الشبهات المثارة حول القرآن الكريم: موثوقيته، والوحي، ودعوى التناقض، والرد عليها",
    description: "Syubhat seputar Al-Qur'an: otentisitas, wahyu, klaim kontradiksi ayat — beserta bantahannya",
    category: "qurani",
    kitabUtama: [
      { nama: "Manahil al-'Irfan (bab syubhat)", arabic: "مناهل العرفان", penulis: "Az-Zarqani" },
    ],
    tingkat: ["2"],
    fakultas: ["dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Syubhat Hawla al-Qur'an",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna istilah "شُبُهَاتٌ حَوْلَ الْقُرْآنِ" dan kapan benih pertamanya muncul (dengan dalil dari Al-Qur'an tentang tuduhan kaum musyrik).
2. Macam-macam syubhat: terhadap sumber wahyu, terhadap otentisitas dan pengumpulan, klaim kontradiksi ayat, dan klaim pengaruh tradisi jahiliyah/agama lain.
3. Manhaj ilmiah membantah syubhat, dalam poin.
4. Tokoh umat yang tampil membantah syubhat — hanya yang kamu yakini.

Format: bagan kategori, lalu tabel syubhat | klaim | inti bantahan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Klaim Kontradiksi Ayat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْأَسْبَابُ الْمُوهِمَةُ لِلِاخْتِلَافِ وَالتَّنَاقُضِ (mis. perbedaan topik, perbedaan keadaan/waktu, perbedaan sisi) dengan contoh pasangan ayat — misalnya ayat yang menetapkan pertanyaan di hari kiamat dan yang menafikannya, makanan penghuni neraka (ضَرِيعٌ dan غِسْلِينٌ), atau bahan penciptaan Adam. Untuk tiap contoh: kedua ayat, letak kesan kontradiksi, dan jawaban ulama. Kutip ayat hanya yang kamu yakini redaksinya.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Syubhat Sumber Wahyu",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bahas syubhat yang mengklaim Al-Qur'an berasal dari Nabi ﷺ sendiri atau dari orang lain (mis. Waraqah bin Naufal, ahli kitab), termasuk argumen dari ayat-ayat teguran ('Abasa) dan dari syiar haji. Untuk tiap syubhat: klaim dengan adil, lalu bantahan berlapis (sejarah, bahasa, isi Al-Qur'an). Jangan menisbatkan ucapan kepada tokoh tertentu kalau tidak yakin.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Syubhat & Bantahannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Syubhat di muqarrar-ku: [SEBUTKAN]. Buatkan kartu: syubhat | klaim singkat | 3 poin bantahan | ayat kunci. Lalu uji aku satu per satu dan tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Syubhat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan jadwal muraja'ah per syubhat (H+1, H+3, H+7, lalu mingguan sampai imtihan). Tiap sesi: satu soal "كَيْفَ تَرُدِّينَ ..." dan tiga pernyataan صواب/خطأ.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 5 soal esai pendek ("اذْكُرِي ..."، "كَيْفَ رَدَّ الْعُلَمَاءُ ..."، "وَضِّحِي ...").
2. 2 soal "أَكْمِلِي".
3. 10 pernyataan "أَعِيدِي كِتَابَةَ الْعِبَارَاتِ مَعَ بَيَانِ الصَّوَابِ وَالْخَطَأِ".
4. JANGAN beri jawaban; tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Membantah Syubhat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ini bantahanku terhadap syubhat [SEBUTKAN]. Koreksi seperti dosen: apakah syubhat kujelaskan dengan adil, kekuatan argumen dan ayatnya, susunan poin, dan versi perbaikan yang siap ditulis.

Bantahanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Syubhat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan kertas ujian dari muqarrar [SEBUTKAN BAB-BAB]: soal pertama 70 درجة (10 poin esai/أكملي), soal kedua 30 درجة (10 pernyataan صواب/خطأ). JANGAN beri jawaban; tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Susun syubhat yang paling sering ditanyakan dengan inti bantahannya, ayat yang wajib hafal, dan rencana H-7 sampai H-1. Jangan mengklaim soal "pasti keluar".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku per syubhat: klaim → ayat/dalil yang dipakai penyerang → bantahan berpoin → ayat pendukung. Tandai (?) yang meragukan; jangan menambal dengan tebakan. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Menghadapi Syubhat di Media Sosial",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun jawaban singkat (maks. 150 kata, bahasa Indonesia santun) untuk satu syubhat tentang Al-Qur'an yang sering beredar di media sosial, berdasarkan bantahan di muqarrar, plus satu rujukan yang kamu yakini ada.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "dakhil-tafsir",
    name: "Dakhil fi Tafsir",
    nameArabic: "الدخيل في التفسير",
    descriptionArabic: "دراسة ما دخل كتب التفسير وليس منه: الإسرائيليات والأحاديث الموضوعة، وأماراتها، ونقدها، وواجب المفسر تجاهها",
    description: "Riwayat yang menyusup ke kitab tafsir: Isra'iliyyat dan hadits maudhu', tanda-tandanya, serta cara ulama membantahnya",
    category: "qurani",
    kitabUtama: [
      { nama: "Al-Isra'iliyyat wal Maudhu'at fi Kutub at-Tafsir", arabic: "الإسرائيليات والموضوعات في كتب التفسير", penulis: "Muhammad Abu Syahbah" },
      { nama: "Al-Isra'iliyyat fi at-Tafsir wal Hadits", arabic: "الإسرائيليات في التفسير والحديث", penulis: "Muhammad Husain Adz-Dzahabi" },
    ],
    tingkat: ["3"],
    fakultas: ["ushuluddin"],
    jurusan: [],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Dakhil fi Tafsir",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Ta'rif الدَّخِيلُ secara lughah dan istilah, lalu lawannya: الْأَصِيلُ.
2. Dua bagian besarnya: دَخِيلُ النَّقْلِ (Isra'iliyyat dan hadits maudhu') dan دَخِيلُ الرَّأْيِ, masing-masing dengan satu contoh.
3. Hubungan الدَّخِيلُ dengan الْإِسْرَائِيلِيَّاتُ, dan kenapa keduanya tidak sama.
4. Sebab-sebab dakhil masuk dan menyebar di kitab tafsir.

Format: bagan pembagian, lalu tabel istilah | ta'rif Arab berharakat | arti. Kalau ta'rif di muqarrar-ku berbeda, ikuti muqarrar.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Isra'iliyyat dan Hukum Meriwayatkannya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan الْإِسْرَائِيلِيَّاتُ:
1. Ta'rif dan asal penamaannya.
2. Pembagiannya: yang sesuai syariat kita, yang bertentangan, dan yang didiamkan, dengan satu contoh untuk tiap bagian.
3. Hukum meriwayatkannya: dalil yang melarang, dalil yang membolehkan, dan cara ulama mengompromikannya.
4. Sikap para sahabat terhadap cerita ahli kitab.

Kutip ayat dan hadits hanya yang kamu yakini redaksinya; yang tidak yakin tulis "cocokkan dengan muqarrar".

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bedah Satu Riwayat Batil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bedah riwayat ini: [SEBUTKAN, mis. قِصَّةُ الْغَرَانِيقِ]. Urutannya:
1. Ringkasan riwayatnya. Sebut jelas sejak awal bahwa ini batil menurut para ulama yang membantahnya.
2. Kritik sanad.
3. Kritik matan: pertentangannya dengan Al-Qur'an, sunnah sahih, kemaksuman nabi, dan akal.
4. Tafsir ayat yang benar.

Format: tabel sisi kritik | penjelasan. Jangan menyebut nama perawi atau penulis kitab yang tidak kamu yakini.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Ta'rif dan Pembagian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bab yang kuhafal: [SEBUTKAN BAB]. Buatkan 10 kartu: sisi depan pertanyaan Arab pendek, sisi belakang jawabannya dalam Arab berharakat dan artinya. Utamakan ta'rif, pembagian, dan daftar sebab. Lalu uji aku satu per satu, tunggu jawabanku sebelum lanjut.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Hafal Daftar Sebab dan Tanda Hadits Maudhu'",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ini daftar dari muqarrar-ku (أَسْبَابُ الْوَضْعِ، أَمَارَاتُ الْوَضْعِ، atau جُهُودُ الْعُلَمَاءِ):
[TEMPEL DAFTAR]

1. Ringkas tiap poin jadi 2–4 kata Arab berharakat tanpa mengubah jumlah dan urutannya.
2. Buatkan jembatan keledai untuk urutannya.
3. Uji aku dengan soal "أَكْمِلْ", satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 3 soal ta'rif dan hubungan istilah ("عَرِّفْ ... لُغَةً وَاصْطِلَاحًا، وَمَا الْعَلَاقَةُ بَيْنَ ...؟").
2. 3 soal uraian ("اذْكُرْ ... مَعَ بَيَانِ ...").
3. 4 soal "أَكْمِلِ الْعِبَارَاتِ الْآتِيَةَ".
JANGAN beri jawaban; tunggu jawabanku, lalu koreksi satu per satu.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Membantah Riwayat (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ini bantahanku terhadap riwayat [SEBUTKAN]. Koreksi seperti dosen:
1. Apakah kritik sanad dan kritik matannya sudah lengkap dan tidak tercampur.
2. Poin yang kurang atau keliru; kalau kamu tidak yakin, tulis "cocokkan dengan muqarrar".
3. Versi perbaikan yang siap kutulis di lembar ujian.

Bantahanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Dakhil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan kertas ujian dua jam dari muqarrar [SEBUTKAN BAB-BAB], total 100 درجة:
1. Soal pertama 40 درجة: (أ) ta'rif dan hubungan istilah, (ب) pembagian beserta sebab-sebabnya.
2. Soal kedua 40 درجة: (أ) kewajiban mufassir, (ب) satu contoh riwayat batil beserta bantahannya.
3. Soal ketiga 20 درجة: empat kalimat "أَكْمِلْ".
JANGAN beri jawaban; tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi dan Strategi Ujian Dakhil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Bantu aku menyusun:
1. Untuk tiap bab: bentuk soal yang cocok dan satu contoh redaksinya dalam Arab.
2. Ta'rif dan daftar yang wajib kuhafal persis.
3. Kerangka jawaban soal "بَيِّنْ بُطْلَانَ ..." yang urut dan hemat waktu.
4. Rencana H-7 sampai H-1.

Jangan mengklaim soal tertentu "pasti keluar".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah Dakhil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku mengikuti urutan penjelasan dosen. Untuk tiap riwayat: ringkasan → kritik sanad → kritik matan → tafsir yang benar. Beri tanda "batil" pada setiap riwayat batil supaya tidak terbaca sebagai fakta. Tandai (?) bagian yang meragukan, jangan menambal dengan tebakan. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Menyaring Kisah Nabi yang Beredar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku sering mendengar kisah ini di ceramah atau media sosial: [SEBUTKAN KISAH]. Bantu aku memeriksanya:
1. Bagian mana yang ada di Al-Qur'an atau hadits sahih, dan mana yang hanya tambahan cerita.
2. Termasuk bagian Isra'iliyyat yang mana, dan bolehkah diceritakan.
3. Jawaban santun maks. 150 kata untuk orang yang bertanya.

Kalau kamu tidak yakin dengan derajat riwayatnya, tulis "perlu dicek ke kitab takhrij".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },

  {
    id: "falsafah-ammah",
    name: "Falsafah 'Ammah",
    nameArabic: "الفلسفة العامة",
    descriptionArabic: "مدخل إلى الفلسفة: تعريفها، ونشأتها، وأقسامها، ومذاهبها الكبرى، وعلاقتها بالدين",
    description: "Pengantar filsafat: definisi, faktor kemunculan, pembagian ilmu filsafat, aliran besar, dan hubungannya dengan agama",
    category: "aqdi",
    kitabUtama: [
      { nama: "Madkhal ila al-Falsafah", arabic: "مدخل إلى الفلسفة", penulis: "Muqarrar Qism al-'Aqidah wal-Falsafah" },
    ],
    tingkat: ["2"],
    fakultas: ["dirasat"],
    jurusan: ["dirasat_ushuluddin"],
    prompts: {
      pahami: [
        {
          title: "Peta Besar Falsafah 'Ammah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Beri aku peta besar maddah ini:
1. Makna الْفَلْسَفَةُ secara bahasa dan istilah, perbedaan pemikiran orang biasa dan pemikiran filosof.
2. Faktor-faktor munculnya aktivitas berfilsafat pada manusia.
3. Pembagian ilmu filsafat menurut Plato, Aristoteles, kaum Stoa, dan filosof muslim (al-Kindi, al-Farabi).
4. Keberatan terhadap filsafat dan bantahannya, serta hubungan filsafat dengan agama di tiap masa.

Format: bagan, lalu tabel tokoh | pembagian ilmu | catatan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Aliran-aliran Besar Filsafat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan aliran: الْمِثَالِيَّةُ (subjektif dan objektif), الْمَادِّيَّةُ، الْعَقْلِيَّةُ، الْحِسِّيَّةُ (mis. John Locke), dan keraguan metodis Descartes. Untuk tiap aliran: tesis pokok, tokoh, contoh, dan kritik dari sudut akidah Islam. Format tabel perbandingan.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Metafisika & Sumber Pengetahuan",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan: cakupan metafisika menurut Aristoteles; sumber pengetahuan (indra, akal, intuisi/ilham) dan pandangan al-Ghazali tentang ilmu ilham kaum sufi; serta kedudukan wahyu sebagai sumber pengetahuan dalam pandangan muslim.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Kartu Hafalan Tokoh & Tesisnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan kartu: tokoh | masa | aliran | tesis pokok | karya terkenal (hanya yang kamu yakini). Lalu uji aku dengan pilihan ganda gaya kertas ujian, satu per satu, tunggu jawabanku.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Jadwal Muraja'ah Falsafah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan jadwal muraja'ah per bab (H+1, H+3, H+7, lalu mingguan). Tiap sesi: satu soal "قَارِنِي بَيْنَ ...", dua pilihan ganda, dua ✓/✗.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Soal Gaya Kertas Azhar",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Dari bab [SEBUTKAN BAB], buat drill dengan redaksi Arab seperti kertas ujian:
1. 2 soal "قَارِنِي بَيْنَ ...".
2. 2 soal "اذْكُرِي ... مَعَ الرَّدِّ عَلَيْهَا".
3. 5 pilihan ganda dan 5 pernyataan ✓/✗.
4. JANGAN beri jawaban; tunggu jawabanku, lalu koreksi.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Latihan Perbandingan (Aku Coba, AI Koreksi)",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ini jawabanku untuk soal perbandingan [TULIS SOAL]. Koreksi seperti dosen: ketepatan isi, kelengkapan sisi perbandingan, dan versi perbaikan dalam bentuk tabel yang siap ditulis.

Jawabanku:
[TEMPEL JAWABANKU]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Falsafah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH], persiapan imtihan tahriri.

Buatkan kertas ujian dari muqarrar [SEBUTKAN BAB-BAB]: perbandingan 30 درجة, faktor/keberatan 30 درجة, pilihan ganda 20 درجة, ✓/✗ 20 درجة. JANGAN beri jawaban; tunggu jawabanku seluruhnya, lalu nilai seperti mushahhih.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi & Strategi Ujian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Muqarrar semester ini: [SEBUTKAN BAB-BAB]. Susun poin yang paling mungkin ditanyakan per bab dengan contoh redaksinya, daftar tokoh dan karya wajib hafal, dan rencana H-7 sampai H-1. Jangan mengklaim soal "pasti keluar".

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Kuliah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Rapikan catatanku per bab: istilah (Arab + makna) → tokoh → tesis → kritik. Tandai (?) yang meragukan; jangan menambal dengan tebakan. Tutup dengan 5 poin inti.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Filsafat & Iman: Dialog yang Sehat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menjawab pertanyaan teman: "Apakah belajar filsafat merusak iman?" — dengan sikap ulama Al-Azhar, manfaat dan batasannya, dan contoh ulama yang memakai filsafat untuk membela akidah. Bahasa Indonesia santun, maks. 250 kata.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },
  /* ============================================================
     Ushuluddin Tingkat 1 (syu'bah 'amm): maddah dari jadwal kuliah yang belum ada
     ============================================================ */

  {
    id: "nuzhum-islamiyyah",
    name: "Nuzhum Islamiyyah",
    nameArabic: "النظم الإسلامية",
    category: "aqdi",
    fakultas: ["ushuluddin"],
    jurusan: [],
    tingkat: ["1"],
    description: "Sistem-sistem dalam Islam: dasar dan ciri khas nizham Islam, lalu bagaimana syariat mengatur pemerintahan, ekonomi, sosial dan keluarga, serta peradilan. Daftar bab mengikuti muqarrar dosenmu.",
    descriptionArabic: "دراسة النُّظُم الإسلامية وأسسها وخصائصها ومجالاتها",
    kitabUtama: [],
    recommendedAI: [
      { tool: "claude", rank: 1, strength: "Menyusun kerangka bab dan membandingkan sistem", why: "Nuzhum butuh uraian yang runtut dan perbandingan. Claude kuat menyusun kerangka dan menjelaskan alasan di balik tiap aturan." },
      { tool: "notebooklm", rank: 2, strength: "Drill dari catatan dan muqarrar milikmu", why: "Unggah muqarrar atau catatan talaqqi agar jawaban terikat ke sumbermu, bukan ke ingatan AI." },
    ],
    tutorial: {
      overview: "Nuzhum Islamiyyah dipelajari sebagai kerangka: setiap nizham punya dasar, tujuan, dan ciri khas. Mulai dari peta besar, baru masuk ke tiap nizham.",
      steps: [
        { title: "Mulai dari daftar bab muqarrar", body: "Tulis bab-bab yang diajarkan dosenmu. Jangan minta AI menebak isi muqarrar; kamu yang memegang daftar babnya." },
        { title: "Pahami satu nizham sekali waktu", body: "Untuk tiap nizham ikuti tiga pertanyaan: apa dasarnya, apa tujuannya, apa ciri khasnya dibanding sistem lain." },
        { title: "Hafal ta'rif dan istilah", body: "Ta'rif dan istilah Arab biasanya ditanyakan persis. Hafal redaksi dari muqarrar, bukan dari AI." },
        { title: "Latih soal uraian dan perbandingan", body: "Soal biasanya meminta ta'rif, uraian, atau perbandingan. Latih menjawab dengan kerangka yang rapi, lalu minta dikoreksi." },
      ],
    },
    prompts: {
      pahami: [
        {
          title: "Peta Besar Nuzhum Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Susun kerangka utuh materi Nuzhum Islamiyyah (النُّظُمُ الْإِسْلَامِيَّةُ) sesuai bab muqarrar yang kutulis di bawah:
1. Ta'rif النِّظَامُ dan النُّظُمُ الْإِسْلَامِيَّةُ, serta kedudukannya dalam syariat.
2. Sumber-sumber nizham dalam Islam dan ciri khasnya (الْخَصَائِصُ) — hanya yang kamu yakin ada di materi pelajaran ini; tandai yang perlu kucek ke muqarrar.
3. Susun bab-bab yang kutulis menjadi outline bercabang dan tunjukkan hubungan antar nizham.
4. Urutan belajar yang paling masuk akal sebelum imtihan.

Bab muqarrar-ku: [TEMPEL DAFTAR BAB MUQARRAR]. Jangan menambah bab yang tidak kutulis.

Format: outline bercabang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Pahami Satu Nizham: Dasar, Tujuan, Ciri",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Jelaskan satu nizham dengan kerangka tetap — nizham yang sedang kupelajari: [SEBUTKAN NIZHAM, mis. nizham hukum, ekonomi, sosial, atau peradilan]:
1. الْأَسَاسُ: dasar nizham itu dalam nash dan prinsip syariat. Sebut ayat atau hadits hanya kalau kamu yakin; kalau ragu, tulis "perlu dicek".
2. الْمَقَاصِدُ: tujuan yang hendak dicapai dan hikmahnya.
3. الْخَصَائِصُ: ciri khas yang membedakannya dari sistem lain, dengan contoh singkat.
4. Dua soal pemahaman di akhir untuk mengujiku — jangan beri jawabannya dulu.

Format: empat bagian bernomor.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Ciri Khas Sistem Islam dan Contohnya",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku memahami ciri-ciri khas sistem Islam yang disebut di muqarrar-ku (daftar ciri dari muqarrar: [TEMPEL CIRI-CIRI DARI MUQARRAR]):
1. Untuk tiap ciri: jelaskan maknanya dengan bahasa sederhana, lalu satu contoh penerapannya di salah satu nizham.
2. Bedakan ciri yang saling mirip supaya tidak tertukar di jawaban ujian.
3. Satu kalimat penjelasan yang bisa kuhafal untuk tiap ciri.
4. Kalau ada ciri yang tidak kamu pahami konteksnya, bilang saja; jangan mengarang.

Format: tabel (ciri | makna | contoh | satu kalimat hafalan).

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      hafal: [
        {
          title: "Hafal Ta'rif dan Istilah Nuzhum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menghafal ta'rif dan istilah bab [SEBUTKAN BAB]:
1. Tabel: istilah (Arab berharakat) | ta'rif persis seperti di muqarrar kalau kamu yakin redaksinya | kata kunci yang wajib ada.
2. Tandai ⚠️ istilah yang sering tertukar.
3. Setelah tabel: 5 soal أَكْمِلْ untuk menguji hafalanku. Jangan beri jawabannya dulu.

Kalau redaksi muqarrar tidak kamu ketahui, tulis "cocokkan dengan muqarrar", jangan menebak.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Skema Bab untuk Dihafal",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Ubah daftar bab dan poin penting muqarrarku menjadi satu skema hafalan:
1. Bagan teks bercabang: nizham → dasar → tujuan → ciri, dengan istilah Arab berharakat.
2. Tiap cabang diberi satu penanda singkat supaya mudah diingat.
3. Jembatan keledai untuk deretan yang panjang.
4. Tes lisan: sebut satu cabang acak, aku menyebut cabang induk dan saudaranya.

Materiku: [TEMPEL POIN MUQARRAR].

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      latihan: [
        {
          title: "Drill Ta'rif dan Uraian",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih aku untuk bab [SEBUTKAN BAB] dengan soal bergaya kertas ujian:
1. 8 soal campuran: عَرِّفْ، اُذْكُرْ، عَدِّدْ، بَيِّنْ — jangan beri jawabannya.
2. Aku menjawab satu per satu; kamu menunggu jawabanku sebelum lanjut.
3. Koreksi per soal: bagian yang tepat, yang kurang, dan kata kunci yang seharusnya ada.
4. Di akhir: skor dan tiga bagian yang perlu kuulang.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Drill Perbandingan Dua Nizham atau Dua Pendapat",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Latih soal perbandingan untuk [SEBUTKAN DUA NIZHAM ATAU DUA POIN YANG DIBANDINGKAN]:
1. Beri 5 permintaan perbandingan bergaya ujian (قَارِنْ بَيْنَ ... وَ ...). JANGAN beri jawabannya.
2. Aku menulis jawabanku dalam bentuk tabel perbandingan; tunggu jawabanku.
3. Koreksi: aspek yang terlewat, perbandingan yang tidak adil, dan susunan jawaban yang lebih rapi.
4. Beri satu kerangka jawaban perbandingan yang bisa kupakai di ujian.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      ujian: [
        {
          title: "Mock Imtihan Tahriri Nuzhum Islamiyyah",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Buatkan satu kertas ujian tahriri Nuzhum Islamiyyah untuk bab [SEBUTKAN BAB]:
1. Empat السؤال bergaya kertas Azhar dengan bobot nilai, memuat soal ta'rif, uraian, perbandingan, dan benar-salah dengan alasan.
2. Soal hanya dari bab yang kusebut; jangan memasukkan bab lain.
3. JANGAN beri jawaban. Tunggu seluruh jawabanku, lalu nilai seperti mushahhih dan beri skor per soal.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Simulasi Imtihan Syafawi Nuzhum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Berperanlah sebagai mumtahin syafawi Nuzhum Islamiyyah untuk bab [SEBUTKAN BAB]:
1. Satu pertanyaan sekali jalan, dalam bahasa Arab sederhana atau Indonesia sesuai pilihanku: ta'rif, tujuan, atau ciri.
2. Tunggu jawabanku sebelum lanjut.
3. Umpan balik singkat seperti penguji, lalu naikkan kesulitan.
4. Setelah 8 pertanyaan: nilai kesiapanku (dari 10), bab yang lemah, dan 3 hal yang harus kuperbaiki.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Kisi-kisi dan Strategi Ujian Nuzhum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku menyusun strategi ujian Nuzhum Islamiyyah. Bab semester ini: [SEBUTKAN BAB-BAB]:
1. Untuk tiap bab: tipe soal yang cocok (ta'rif, uraian, perbandingan, benar-salah) dan satu contoh redaksi soal.
2. Ta'rif dan istilah yang wajib kuhafal persis.
3. Cara menyusun jawaban uraian supaya urut dan hemat waktu.
4. Rencana H-7 sampai H-1.

Jangan mengklaim bab tertentu "pasti keluar". Susun dari pola soal, bukan tebakan.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      talaqqi: [
        {
          title: "Rapikan Catatan Talaqqi Nuzhum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Aku baru talaqqi dan catatanku berantakan. Bantu aku:
1. Rapikan per nizham: ta'rif → dasar → tujuan → ciri, mengikuti urutan penjelasan dosen.
2. Lengkapi harakat pada istilah Arab.
3. Ubah poin yang berderet menjadi bagan atau tabel.
4. Tandai (?) bagian yang terpotong atau perlu kutanyakan lagi. Jangan menambal dengan tebakan.

Catatanku:
[TEMPEL CATATAN]

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Verifikasi Pemahaman Pasca-Talaqqi Nuzhum",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Setelah talaqqi bab [SEBUTKAN BAB], aku menjelaskan ulang dengan bahasaku sendiri (di bawah). Tolong:
1. Periksa mana yang tepat, kurang, atau keliru, terutama kata kunci ta'rif dan ciri.
2. Koreksi yang keliru dengan penjelasan yang benar; kalau tidak yakin, tulis "cocokkan dengan dosen".
3. Ajukan 3 pertanyaan yang menguji pemahaman, satu per satu, tunggu jawabanku.

Penjelasanku:
[TEMPEL PENJELASAN]

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
      eksplorasi: [
        {
          title: "Penerapan Nizham dalam Kasus Masa Kini",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bantu aku melihat penerapan nizham [SEBUTKAN NIZHAM] pada masalah masa kini:
1. Tiga kasus nyata yang relevan dan bagaimana prinsip nizham itu menjawabnya.
2. Bedakan mana yang disepakati ulama dan mana yang masih diperselisihkan; kalau kamu tidak yakin, tulis "perlu dicek ke referensi".
3. Jangan menjatuhkan fatwa atau hukum final. Cukup jelaskan alur berpikirnya.

Format: tiga kasus, tiap kasus berisi masalah, prinsip, dan catatan kehati-hatian.

[METODE]

[LEVEL_BAHASA]`,
        },
        {
          title: "Bandingkan dengan Sistem Lain secara Adil",
          targetAI: "claude",
          template: `Aku [TINGKATAN] di [FAKULTAS][JURUSAN] Al-Azhar, [GAYA_BELAJAR]. Belajar [MADDAH].

Bandingkan nizham [SEBUTKAN NIZHAM] dalam Islam dengan sistem lain yang dikenal sekarang:
1. Jelaskan sistem pembanding apa adanya, tanpa karikatur.
2. Tabel: aspek | sistem Islam | sistem pembanding | catatan.
3. Tandai klaim yang rawan salah dengan "perlu dicek", dan jangan mengarang data atau angka.
4. Tutup dengan tiga hal yang perlu kuketahui sebelum membahasnya di ujian atau diskusi.

[METODE]

[LEVEL_BAHASA]`,
        },
      ],
    },
  },
];

/* ============================================================
   HELPER FUNCTIONS
   ============================================================ */

// Peta eksplisit: maddah id yang muncul di tiap firqah Dakwah Islamiyah
// Sumber: jadwal resmi Kuliyyah Dakwah Islamiyah Al-Azhar
const DAKWAH_MADDAH_MAP = {
  "1": [
    "tauhid", "tasawwuf", "ulum-quran", "firaq", "nahwu",
    "tsaqafah-islamiyah", "mantiq",
    "tajwid", "hadits-tahlili", "fiqh-lughah",
    "khithabah", "fiqh-madzhabi", "ushul-dakwah",
  ],
  "2": [
    "adyan", "sirah-nabawiyah", "tauhid", "nahwu",
    "filsafat-islam", "ulum-quran", "nizham-islamiyah",
    "tajwid", "dakwah", "hadits-tahlili",
    "khithabah", "fiqh-madzhabi", "firaq", "fiqh-lughah",
  ],
  "3": [
    "adyan", "jughrafiyah-islami", "ulum-quran",
    "ushul-fiqh", "balaghah", "tiarat-fikriyyah", "nizham-islamiyah",
    "tajwid", "ahwal-syakhsiyah", "dakwah", "ilmu-ijtima",
    "hadits-tahlili", "manahij-bahs", "hadharah",
  ],
  "4": [
    "maqashid-syariah", "istisyraq", "akhlaq-islamiyah",
    "tiarat-fikriyyah", "hadhir-alam-islami", "qawaid-fiqhiyyah", "ushul-fiqh",
    "tajwid", "adab", "fiqh-dakwah", "ahwal-syakhsiyah",
    "tasawwuf", "manahij-bahs",
  ],
};

// Peta eksplisit: maddah per firqah Dirasat Islamiyah wal Arabiyah (Banin)
// Sumber: Jadwal Imtihan Fashl Thani — update ketika jadwal Fashl Awwal tersedia
const DIRASAT_BANIN_MADDAH_MAP = {
  "1": [
    "quran-tahfidz", "hadits-tahlili", "tafsir-tahlili", "manahij-mufassirin",
    "tarikh-tasyri", "tajwid", "nahwu", "tauhid",
    "ushul-fiqh", "fiqh-lughah", "tarikh-islam",
  ],
  "2": [
    "quran-tahfidz", "tauhid", "naqd-adabi", "tafsir-tahlili",
    "tafsir-maudhui", "fiqh-madzhabi", "muajam-lahjat",
    "nahwu", "tarbiyah-ilm-nafs",
  ],
  "3": [
    "quran-tahfidz", "tauhid", "naqd-adabi", "nahwu",
    "tafsir-tahlili", "ushul-fiqh", "balaghah",
    "hadits-tahlili", "fiqh-madzhabi",
  ],
  "4": [
    "quran-tahfidz", "tauhid", "tafsir-tahlili", "qaat-bahs",
    "nahwu", "ushul-fiqh", "fiqh-muqaran",
    "balaghah", "manahij-tadris", "naqd-adabi",
  ],
};

// Peta maddah per jurusan_firqah Kuliyyah Ushuluddin
// Sumber: Jadwal Imtihan Fashl Thani, Firqah 3 — firqah lain fallback ke firqah 3
const USHULUDDIN_MADDAH_MAP = {
  "tafsir_3": [
    "quran-tahfidz", "khithabah", "tajwid", "ulum-quran",
    "tafsir-tahlili", "tasawwuf", "tafsir-maudhui",
    "hadits-tahlili", "manahij-mufassirin",
    "tauhid", // kertas ujian Tk 3 qism "التفسير والحديث"
    "dakhil-tafsir", // kertas ujian Tk 3 qism "التفسير", Januari 2026
  ],
  "aqidah_3": [
    "quran-tahfidz", "qadhaiya-fiqhiyyah", "manahij-muhadditsin", "firaq",
    "tauhid", "tasawwuf", "filsafat-islam", "tiarat-fikriyyah",
    "manahij-mufassirin", "falsafah-yunaniyah", "khithabah", "ilm-nafs",
  ],
  "hadits_3": [
    "quran-tahfidz", "qadhaiya-fiqhiyyah", "manahij-muhadditsin",
    "mustholah-hadits", "hadits-tahlili", "tasawwuf",
    "tafsir-maudhui", "hadits-maudhui", "wasail-tabligh", "syubhat-sunnah",
    // Ditambah dari kertas ujian Bank Soal (Tk 3 qism Hadits, 2024/2025)
    "takhrij-hadits", "manahij-mufassirin", "sirah-nabawiyah", "tauhid", "khithabah",
  ],
  // Tk 4 — dari kertas ujian Bank Soal (2023/2024–2025/2026)
  "tafsir_4": [
    "quran-tahfidz", "manahij-mufassirin", "tafsir-tahlili", "tafsir-maudhui",
    "ulum-quran", "hadits-maudhui", "takhrij-hadits",
  ],
  "hadits_4": [
    "quran-tahfidz", "syubhat-sunnah", "tafsir-maudhui", "sirah-nabawiyah", "takhrij-hadits",
    "manahij-muhadditsin", "ushul-dakwah", "hadits-tahlili", "adyan",
  ],
  "dakwah_3": [
    "quran-tahfidz", "khithabah", "manahij-muhadditsin", "adyan",
    "tarikh-dakwah", "tsaqafah-islamiyah", "tafsir-maudhui",
    "tiarat-fikriyyah", "wasail-tabligh",
  ],
  // Aqidah & Dakwah Tk 4 — belum ada data jadwal; memakai daftar Tk 3 jurusan yang sama.
  "aqidah_4": null, "dakwah_4": null,
};

// Tk 1–2 Ushuluddin masih umum (kertas ujian: "القسم: عامة"), belum per jurusan → pakai tag fakultas & tingkat,
// ditambah maddah yang terbukti diujikan di Tk 1 tetapi tag tingkatnya mulai Tk 2.
const USHULUDDIN_UMUM_EXTRA = { "1": ["mantiq", "ulum-quran"], "2": [] };

const getMaddahsForProfile = (profile) => {
  if (!profile) return MADDAHS;

  if (profile.faculty === "dakwah") {
    const level = profile.level || "1";
    const allowedIds = DAKWAH_MADDAH_MAP[level] || DAKWAH_MADDAH_MAP["1"];
    return MADDAHS.filter(m => allowedIds.includes(m.id));
  }

  if (profile.faculty === "dirasat-banin") {
    const level = profile.level || "1";
    const allowedIds = DIRASAT_BANIN_MADDAH_MAP[level] || DIRASAT_BANIN_MADDAH_MAP["1"];
    return MADDAHS.filter(m => allowedIds.includes(m.id));
  }

  if (profile.faculty === "ushuluddin") {
    const major = profile.major || "tafsir";  // "tafsir" | "aqidah" | "hadits" | "dakwah"
    const level = profile.level || "3";
    if (level === "1" || level === "2") {
      const extra = USHULUDDIN_UMUM_EXTRA[level] || [];
      return MADDAHS.filter(m =>
        ((m.fakultas || []).includes("ushuluddin") && (m.tingkat || []).includes(level)) || extra.includes(m.id));
    }
    const key   = `${major}_${level}`;
    // Fallback: kalau key null/tidak ada, pakai jurusan yang sama firqah 3
    const allowedIds = USHULUDDIN_MADDAH_MAP[key]
      || USHULUDDIN_MADDAH_MAP[`${major}_3`]
      || USHULUDDIN_MADDAH_MAP["tafsir_3"];
    return MADDAHS.filter(m => allowedIds.includes(m.id));
  }

  return MADDAHS.filter(m => {
    const facultyMatch = !profile.faculty || (m.fakultas || []).includes(profile.faculty);
    const levelMatch   = !profile.level  || (m.tingkat || []).includes(profile.level);

    // Filter qism khusus Banat (Dirasat Islamiyah):
    // - Hanya berlaku kalau user di fakultas "dirasat" DAN punya major (qism).
    // - Maddah dengan jurusan kosong = berlaku semua qism (lolos).
    // - Maddah dengan jurusan terisi = hanya lolos kalau cocok qism user.
    let jurusanMatch = true;
    const isBanatDirasat = profile.faculty === "dirasat" && profile.major;
    if (isBanatDirasat && Array.isArray(m.jurusan) && m.jurusan.length > 0) {
      jurusanMatch = m.jurusan.includes(profile.major);
    }

    return facultyMatch && levelMatch && jurusanMatch;
  });
};

const getMaddahById = (id) => MADDAHS.find(m => m.id === id);

const getMaddahsByCategory = () => {
  const grouped = {};
  MADDAH_CATEGORIES.forEach(cat => {
    grouped[cat.id] = {
      category: cat,
      maddahs: MADDAHS.filter(m => m.category === cat.id),
    };
  });
  return grouped;
};

const getMaddahCompletionCount = () => {
  const total       = MADDAHS.length;
  const withContent = MADDAHS.filter(m => m.prompts && Object.values(m.prompts).some(arr => arr.length > 0)).length;
  return { total, withContent };
};

Object.assign(window, {
  MADDAHS,
  MADDAH_CATEGORIES,
  MADDAH_PROMPT_KINDS,
  getMaddahsForProfile,
  getMaddahById,
  getMaddahsByCategory,
  getMaddahCompletionCount,
});
