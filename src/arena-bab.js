/* Bacaan per bab untuk paket soal bawaan (arena-paket.js), dibaca dulu sebelum soalnya keluar di Talqeeh Boardgame.
   `soal`: nomor soal paketnya yang jawabannya ada di bab itu. Tiap soal ada di tepat satu bab, dan isinya diambil dari
   penjelasan soal-soal itu sendiri. `arab` dan `arti`: judulnya dalam bahasa Arab dan terjemahannya.
   `poin`: satu hal per kartu. nama: istilahnya, isi: penjelasannya, ar dan arti: contoh Arab dan terjemahannya, ket: maksud contohnya. */
export const BAB_PAKET = {
  'balaghah-majaz': [
    {
      judul: 'Hakikat, majaz, dan majaz mursal', arab: 'الْحَقِيقَةُ وَالْمَجَازُ الْمُرْسَلُ', arti: 'Hakikat dan majaz mursal', soal: [9, 10, 1, 11, 13],
      poin: [
        { nama: 'Hakikat', isi: `Lafadz yang dipakai pada makna asalnya, yaitu makna yang ditetapkan untuknya dalam istilah percakapan.`, ar: 'أَسَدٌ', arti: 'Singa', ket: 'Yang dimaksud memang hewan buasnya, jadi ini hakikat.' },
        { nama: 'Majaz', isi: `Lafadz yang dipakai pada selain makna asalnya. Majaz baru sah kalau ada dua hal: 'alaqah dan qarinah.` },
        { nama: `'Alaqah`, isi: `Hubungan antara makna asal dan makna yang dimaksud. Inilah alasan sebuah kata boleh dipakai untuk makna lain.` },
        { nama: 'Qarinah', isi: `Tanda yang mencegah makna asal. Ada yang lafdziyyah (tertulis di kalimatnya) dan ada yang haliyyah (dipahami dari keadaannya).` },
        { nama: `Isti'arah atau majaz mursal?`, isi: `Lihat 'alaqahnya. Kalau musyabahah (keserupaan), namanya isti'arah. Kalau selain keserupaan, namanya majaz mursal. Inilah beda pokok keduanya.` },
        { nama: 'Kenapa disebut mursal', isi: `Mursal artinya lepas: tidak terikat pada 'alaqah keserupaan saja. 'Alaqahnya banyak: sababiyyah, musabbabiyyah, juz'iyyah, kulliyyah, i'tibar ma kana, i'tibar ma yakun, mahalliyyah, haliyyah, dan aliyyah.` },
      ],
    },
    {
      judul: 'Sebab dan akibat, sebagian dan keseluruhan', arab: 'السَّبَبِيَّةُ وَالْمُسَبَّبِيَّةُ وَالْجُزْئِيَّةُ وَالْكُلِّيَّةُ', arti: 'Sebab, akibat, sebagian, dan keseluruhan', soal: [2, 5, 4, 0, 14],
      poin: [
        { nama: 'Sababiyyah', isi: 'Yang disebut sebabnya, yang dimaksud akibatnya.', ar: '«رَعَيْنَا الْغَيْثَ»', arti: 'Kami menggembalakan hujan', ket: 'Disebut hujan, maksudnya rumput. Hujan adalah sebab tumbuhnya rumput.' },
        { nama: 'Musabbabiyyah', isi: 'Kebalikannya: yang disebut akibatnya, yang dimaksud sebabnya.', ar: '{وَيُنَزِّلُ لَكُم مِّنَ السَّمَاءِ رِزْقًا}', arti: 'Dia menurunkan rezeki untukmu dari langit', ket: 'Disebut rezeki, maksudnya hujan. Rezeki adalah akibat dari hujan.' },
        { nama: `Juz'iyyah`, isi: 'Yang disebut sebagian, yang dimaksud seluruhnya.', ar: '«أَرْسَلَ الْحَاكِمُ عُيُونًا»', arti: 'Pemimpin itu mengirim mata-mata', ket: 'Disebut mata, maksudnya orang yang memata-matai.' },
        { nama: 'Kulliyyah', isi: 'Yang disebut seluruhnya, yang dimaksud sebagian.', ar: '{يَجْعَلُونَ أَصَابِعَهُمْ فِي آذَانِهِم}', arti: 'Mereka menyumbat telinga dengan jari-jarinya', ket: 'Disebut jari, padahal yang masuk telinga cuma ujungnya.' },
        { nama: 'Kulliyyah, contoh lain', isi: 'Polanya sama: yang disebut seluruhnya, padahal yang dimaksud sebagian.', ar: '«شَرِبْتُ مَاءَ النِّيلِ»', arti: 'Aku minum air Sungai Nil', ket: 'Disebut air Nil, padahal yang diminum cuma seteguk.' },
      ],
    },
    {
      judul: 'Waktu, tempat, dan alat', arab: 'اعْتِبَارُ مَا كَانَ وَمَا يَكُونُ وَالْمَحَلِّيَّةُ وَالْحَالِّيَّةُ وَالْآلِيَّةُ', arti: 'Keadaan dulu, keadaan nanti, tempat, isi tempat, dan alat', soal: [3, 6, 7, 8, 12],
      poin: [
        { nama: `I'tibar ma kana`, isi: 'Dinamai menurut keadaannya yang dulu.', ar: '{وَآتُوا الْيَتَامَى أَمْوَالَهُمْ}', arti: 'Berikanlah kepada anak-anak yatim harta mereka', ket: 'Hartanya diserahkan sesudah baligh, saat mereka tidak lagi disebut yatim.' },
        { nama: `I'tibar ma yakun`, isi: 'Dinamai menurut keadaannya nanti.', ar: '{إِنِّي أَرَانِي أَعْصِرُ خَمْرًا}', arti: 'Aku bermimpi memeras khamr', ket: 'Yang diperas anggur, yang nantinya jadi khamr.' },
        { nama: 'Mahalliyyah', isi: 'Yang disebut tempatnya, yang dimaksud orang di dalamnya.', ar: '{فَلْيَدْعُ نَادِيَهُ}', arti: 'Maka biarlah ia memanggil majelisnya', ket: 'Yang dipanggil orang-orang di majelis itu, bukan tempatnya.' },
        { nama: 'Haliyyah', isi: 'Kebalikan mahalliyyah: yang disebut isinya, yang dimaksud tempatnya.', ar: '{فَفِي رَحْمَتِ اللَّهِ هُمْ فِيهَا خَالِدُونَ}', arti: 'Mereka berada dalam rahmat Allah, kekal di dalamnya', ket: 'Disebut rahmat, maksudnya surga, tempat rahmat itu.' },
        { nama: 'Aliyyah', isi: 'Yang disebut alatnya, yang dimaksud hasilnya.', ar: '{وَاجْعَل لِّي لِسَانَ صِدْقٍ فِي الْآخِرِينَ}', arti: 'Jadikanlah aku buah tutur yang baik bagi generasi kemudian', ket: 'Disebut lisan, maksudnya sebutan yang baik. Lisan adalah alat untuk menyebutnya.' },
      ],
    },
  ],
  'nahwu-fail': [
    {
      judul: 'Mengenal fa\'il', arab: 'الْفَاعِلُ', arti: `Fa'il, yang melakukan perbuatan`, soal: [9, 3, 0, 10, 8],
      poin: [
        { nama: `Fa'il`, isi: `Isim yang didahului fi'il tamm atau yang serupa fi'il, dan disandarkan kepadanya. I'rabnya selalu marfu'.` },
        { nama: `Yang merafa'kan fa'il`, isi: `Fi'il tamm atau yang serupa dengannya: isim fa'il, shifah musyabbahah, mashdar, dan isim tafdhil. Huruf nashab tidak pernah merafa'kan fa'il.` },
        { nama: `Fa'il tidak boleh di depan`, isi: `Menurut ulama Bashrah, fa'il tidak boleh mendahului fi'ilnya. Kalau isimnya di depan, ia jadi mubtada'.`, ar: '«زَيْدٌ نَجَحَ»', arti: 'Zaid berhasil', ket: `«زَيْدٌ» adalah mubtada'. Fa'ilnya dhamir tersembunyi, taqdirnya «هُوَ» (dia).` },
        { nama: `Fa'il berupa dhamir yang tampak`, isi: `Fa'il bisa berupa huruf yang menempel di akhir fi'ilnya.`, ar: '«قُمْتُ»', arti: 'Aku berdiri', ket: `Fa'ilnya ta' mutakallim, mabni atas dhammah di posisi rafa'.` },
        { nama: `Fa'il yang wajib tersembunyi`, isi: `Misalnya pada fi'il amr untuk satu orang laki-laki.`, ar: '«اِقْرَأْ كِتَابَكَ»', arti: 'Bacalah bukumu', ket: `Fa'ilnya tidak ditulis, taqdirnya «أَنْتَ» (kamu).` },
      ],
    },
    {
      judul: 'Fi\'il mengikuti fa\'ilnya', arab: 'إِفْرَادُ الْفِعْلِ وَتَاءُ التَّأْنِيثِ', arti: `Fi'il tetap mufrad, dan ta' tanda muannats`, soal: [1, 5, 7, 13],
      poin: [
        { nama: `Fi'il tetap mufrad`, isi: `Kalau fa'ilnya isim zhahir, fi'ilnya tetap mufrad walaupun fa'ilnya mutsanna atau jamak.`, ar: '«حَضَرَ الطُّلَّابُ»', arti: 'Para pelajar hadir', ket: `Fi'ilnya bukan «حَضَرُوا». Memberi tanda jamak pada fi'il seperti ini adalah lughah «أَكَلُونِي الْبَرَاغِيثُ» yang jarang.` },
        { nama: `Ta' ta'nits yang wajib`, isi: `Kalau fa'ilnya dhamir yang kembali ke muannats.`, ar: '«هِنْدٌ قَامَتْ»', arti: 'Hindun telah berdiri', ket: 'Sama dengan «الشَّمْسُ طَلَعَتْ» (matahari telah terbit).' },
        { nama: `Boleh ada, boleh tidak (1)`, isi: `Kalau fa'ilnya muannats majazi yang zhahir. Muannats majazi artinya muannats yang bukan perempuan sungguhan.`, ar: '«طَلَعَتِ الشَّمْسُ» أَوْ «طَلَعَ الشَّمْسُ»', arti: 'Matahari telah terbit', ket: 'Dua-duanya benar.' },
        { nama: `Boleh ada, boleh tidak (2)`, isi: `Kalau fa'ilnya muannats haqiqi tetapi terpisah dari fi'ilnya.`, ar: '«حَضَرَ الْيَوْمَ فَاطِمَةُ» أَوْ «حَضَرَتِ الْيَوْمَ فَاطِمَةُ»', arti: 'Hari ini Fatimah hadir', ket: 'Pemisahnya kata «الْيَوْمَ» (hari ini).' },
      ],
    },
    {
      judul: 'Na\'ibul fa\'il', arab: 'نَائِبُ الْفَاعِلِ', arti: `Pengganti fa'il`, soal: [2, 11, 12, 4, 6, 14],
      poin: [
        { nama: `Na'ibul fa'il`, isi: `Kalau fa'il dibuang, maf'ul bih naik menggantikannya. I'rabnya jadi marfu'.`, ar: '«كَتَبَ التِّلْمِيذُ الدَّرْسَ» ← «كُتِبَ الدَّرْسُ»', arti: 'Murid itu menulis pelajaran, menjadi: pelajaran itu ditulis', ket: `«الدَّرْسَ» yang tadinya manshub jadi «الدَّرْسُ».` },
        { nama: `Majhul dari fi'il madhi`, isi: 'Dhammah di awal dan kasrah sebelum akhir.', ar: '«ضَرَبَ» ← «ضُرِبَ»', arti: 'Memukul, menjadi: dipukul' },
        { nama: `Majhul dari fi'il mudhari'`, isi: 'Dhammah di awal dan fathah sebelum akhir.', ar: '«يَكْتُبُ» ← «يُكْتَبُ»', arti: 'Menulis, menjadi: ditulis' },
        { nama: 'Siapa yang menggantikan', isi: `Menurut jumhur Bashrah, selama ada maf'ul bih sharih, dialah yang wajib jadi na'ibul fa'il, bukan zharf atau jar majrur.` },
        { nama: `Kalau maf'ulnya dua`, isi: `Yang pertama naik jadi na'ibul fa'il dan yang kedua tetap manshub.`, ar: '«أُعْطِيَ الْفَقِيرُ دِرْهَمًا»', arti: 'Orang fakir itu diberi satu dirham', ket: `«الْفَقِيرُ» marfu', «دِرْهَمًا» tetap manshub.` },
        { nama: `Kalau fi'ilnya lazim`, isi: `Fi'il lazim tidak punya maf'ul bih, jadi yang menggantikan zharf, mashdar, atau jar majrur.`, ar: '«جُلِسَ فِي الدَّارِ»', arti: 'Ada yang duduk di rumah itu', ket: `Na'ibul fa'ilnya jar majrur «فِي الدَّارِ».` },
      ],
    },
  ],
  'ushul-amr': [
    {
      judul: 'Amr dan hukum asalnya', arab: 'الْأَمْرُ', arti: 'Perintah', soal: [9, 2, 0, 5],
      poin: [
        { nama: 'Amr', isi: `Tuntutan melakukan perbuatan dari pihak yang lebih tinggi. Permohonan dari bawah ke atas namanya du'a'.`, ar: 'طَلَبُ الْفِعْلِ عَلَى جِهَةِ الِاسْتِعْلَاءِ', arti: 'Tuntutan melakukan perbuatan dari pihak yang lebih tinggi' },
        { nama: 'Empat shighat amr', isi: `Fi'il amr «أَقِيمُوا» (dirikanlah), mudhari' dengan lam amr «لِيُنفِقْ» (hendaklah ia berinfak), isim fi'il amr «صَهْ» (diamlah), dan mashdar pengganti fi'il «إِحْسَانًا» (berbuat baiklah).` },
        { nama: 'Yang bukan amr', isi: `Fi'il madhi seperti «قَامَ زَيْدٌ» (Zaid telah berdiri) itu berita, bukan amr.` },
        { nama: 'Hukum asalnya wajib', isi: 'Kaidah jumhur: amr mutlak yang tanpa qarinah menunjukkan wajib.', ar: 'الْأَصْلُ فِي الْأَمْرِ لِلْوُجُوبِ', arti: 'Hukum asal perintah adalah wajib' },
        { nama: 'Dalil terkuatnya', isi: 'Yang menyalahi perintah diancam azab, dan ancaman hanya ada pada meninggalkan yang wajib.', ar: '{فَلْيَحْذَرِ الَّذِينَ يُخَالِفُونَ عَنْ أَمْرِهِ أَن تُصِيبَهُمْ فِتْنَةٌ}', arti: 'Hendaklah orang-orang yang menyalahi perintahnya takut akan ditimpa fitnah' },
      ],
    },
    {
      judul: 'Saat amr tidak bermakna wajib', arab: 'دَلَالَاتُ الْأَمْرِ', arti: 'Makna-makna perintah', soal: [1, 3, 6, 4, 7, 8],
      poin: [
        { nama: 'Ibahah (mubah)', isi: 'Amr yang datang sesudah larangan menunjukkan mubah.', ar: '{فَإِذَا قُضِيَتِ الصَّلَاةُ فَانتَشِرُوا فِي الْأَرْضِ}', arti: 'Apabila shalat telah ditunaikan, bertebaranlah di muka bumi', ket: `Datang sesudah larangan jual beli saat adzan Jum'at.` },
        { nama: 'Nadb (sunnah)', isi: 'Kalau ada qarinahnya, amr bisa bermakna sunnah.', ar: '{فَكَاتِبُوهُمْ إِنْ عَلِمْتُمْ فِيهِمْ خَيْرًا}', arti: 'Buatlah perjanjian kitabah dengan mereka jika kamu mengetahui ada kebaikan pada mereka', ket: 'Menurut jumhur sunnah, karena orang tidak dipaksa melepas hartanya.' },
        { nama: 'Irsyad (bimbingan)', isi: 'Amr bisa bermakna bimbingan untuk kemaslahatan.', ar: '{وَأَشْهِدُوا إِذَا تَبَايَعْتُمْ}', arti: 'Adakanlah saksi apabila kamu berjual beli', ket: 'Nabi ﷺ sendiri pernah membeli kuda tanpa saksi.' },
        { nama: 'Segera atau ditunda?', isi: 'Amr mutlak tidak menuntut segera (faur) dan tidak pula menuntut ditunda (tarakhi). Keduanya butuh qarinah.' },
        { nama: 'Berulang atau sekali?', isi: 'Amr yang dikaitkan dengan syarat atau sebab yang berulang ikut berulang bersama sebabnya, seperti shalat setiap masuk waktunya.' },
        { nama: 'Sarana kewajiban', isi: 'Sarana yang tanpanya kewajiban tidak sempurna ikut wajib, seperti bersuci untuk shalat.', ar: '«مَا لَا يَتِمُّ الْوَاجِبُ إِلَّا بِهِ فَهُوَ وَاجِبٌ»', arti: 'Sesuatu yang kewajiban tidak sempurna tanpanya, hukumnya wajib' },
      ],
    },
    {
      judul: 'Nahy dan akibatnya', arab: 'النَّهْيُ', arti: 'Larangan', soal: [10, 11, 12, 13, 14],
      poin: [
        { nama: 'Nahy', isi: 'Tuntutan menahan diri dari perbuatan, dari pihak yang lebih tinggi.', ar: 'طَلَبُ الْكَفِّ عَنِ الْفِعْلِ عَلَى جِهَةِ الِاسْتِعْلَاءِ', arti: 'Tuntutan menahan diri dari perbuatan dari pihak yang lebih tinggi' },
        { nama: 'Shighatnya', isi: `Fi'il mudhari' yang didahului «لَا» nahiyah (jangan).`, ar: '{وَلَا تَقْرَبُوا الزِّنَا}', arti: 'Janganlah kamu mendekati zina' },
        { nama: 'Hukum asalnya haram', isi: 'Nahy mutlak yang tanpa qarinah menunjukkan haram. Bisa berpaling ke makruh atau irsyad kalau ada qarinah.', ar: 'الْأَصْلُ فِي النَّهْيِ التَّحْرِيمُ', arti: 'Hukum asal larangan adalah haram' },
        { nama: 'Ibadahnya rusak', isi: 'Kalau larangannya kembali ke dzat atau rukun ibadah, seperti shalat wanita haid.' },
        { nama: 'Ibadahnya sah tetapi berdosa', isi: 'Kalau larangannya karena perkara di luar ibadah. Contohnya shalat di tanah ghashab menurut jumhur. Riwayat yang masyhur dari madzhab Hanbali: tidak sah.' },
      ],
    },
  ],
};
