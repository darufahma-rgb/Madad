/* Talqeeh — Bank bait untuk Lab Arudh (contoh di mesin taqthi' dan soal "Tebak Bahr").
   Setiap bait dicek di scripts/arudh.test.mjs: mesin harus membacanya sebagai bahr yang tertulis di sini. */

export const BAIT_BANK = [
  { bahr: 'thawil', sumber: "Imru'ul Qais", bait: 'قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ\nبِسِقْطِ اللِّوَى بَيْنَ الدَّخُولِ فَحَوْمَلِ' },
  { bahr: 'thawil', sumber: "Dinisbatkan kepada Imam Syafi'i", bait: 'أَخِي لَنْ تَنَالَ الْعِلْمَ إِلَّا بِسِتَّةٍ\nسَأُنْبِيكَ عَنْ تَفْصِيلِهَا بِبَيَانِ' },
  { bahr: 'thawil', bait: 'تَعَلَّمْ فَلَيْسَ الْمَرْءُ يُولَدُ عَالِمًا\nوَلَيْسَ أَخُو عِلْمٍ كَمَنْ هُوَ جَاهِلُ' },
  { bahr: 'thawil', bait: 'إِذَا لَمْ يَكُنْ عَوْنٌ مِنَ اللَّهِ لِلْفَتَى\nفَأَوَّلُ مَا يَجْنِي عَلَيْهِ اجْتِهَادُهُ' },
  { bahr: 'basith', sumber: 'Abul Baqa\' ar-Rundi', bait: 'لِكُلِّ شَيْءٍ إِذَا مَا تَمَّ نُقْصَانُ\nفَلَا يُغَرَّ بِطِيبِ الْعَيْشِ إِنْسَانُ' },
  { bahr: 'basith', sumber: 'Al-Mutanabbi', bait: 'الْخَيْلُ وَاللَّيْلُ وَالْبَيْدَاءُ تَعْرِفُنِي\nوَالسَّيْفُ وَالرُّمْحُ وَالْقِرْطَاسُ وَالْقَلَمُ' },
  { bahr: 'basith', sumber: 'Al-Bushiri (al-Burdah)', bait: 'أَمِنْ تَذَكُّرِ جِيرَانٍ بِذِي سَلَمِ\nمَزَجْتَ دَمْعًا جَرَى مِنْ مُقْلَةٍ بِدَمِ' },
  { bahr: 'basith', sumber: 'Al-Bushiri (al-Burdah)', bait: 'وَالنَّفْسُ كَالطِّفْلِ إِنْ تُهْمِلْهُ شَبَّ عَلَى\nحُبِّ الرَّضَاعِ وَإِنْ تَفْطِمْهُ يَنْفَطِمِ' },
  { bahr: 'basith', sumber: 'Al-Mutanabbi', bait: 'يَا مَنْ يَعِزُّ عَلَيْنَا أَنْ نُفَارِقَهُمْ\nوِجْدَانُنَا كُلَّ شَيْءٍ بَعْدَكُمْ عَدَمُ' },
  { bahr: 'kamil', sumber: 'Antarah', bait: 'هَلْ غَادَرَ الشُّعَرَاءُ مِنْ مُتَرَدَّمِ\nأَمْ هَلْ عَرَفْتَ الدَّارَ بَعْدَ تَوَهُّمِ' },
  { bahr: 'kamil', sumber: 'Al-Mutanabbi', bait: 'لَا يَسْلَمُ الشَّرَفُ الرَّفِيعُ مِنَ الْأَذَى\nحَتَّى يُرَاقَ عَلَى جَوَانِبِهِ الدَّمُ' },
  { bahr: 'kamil', sumber: 'Al-Mutanabbi', bait: 'وَإِذَا أَتَتْكَ مَذَمَّتِي مِنْ نَاقِصٍ\nفَهِيَ الشَّهَادَةُ لِي بِأَنِّي كَامِلُ' },
  { bahr: 'wafir', sumber: 'Suhaim bin Watsil', bait: 'أَنَا ابْنُ جَلَا وَطَلَّاعُ الثَّنَايَا\nمَتَى أَضَعِ الْعِمَامَةَ تَعْرِفُونِي' },
  { bahr: 'wafir', sumber: 'Al-Mutanabbi', bait: 'إِذَا غَامَرْتَ فِي شَرَفٍ مَرُومِ\nفَلَا تَقْنَعْ بِمَا دُونَ النُّجُومِ' },
  { bahr: 'wafir', bait: 'أُعَلِّمُهُ الرِّمَايَةَ كُلَّ يَوْمٍ\nفَلَمَّا اشْتَدَّ سَاعِدُهُ رَمَانِي' },
  { bahr: 'rajaz', sumber: 'Ibnu Malik (Alfiyah)', bait: 'قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ\nأَحْمَدُ رَبِّي اللَّهَ خَيْرَ مَالِكِ' },
  { bahr: 'rajaz', sumber: 'Ibnu Malik (Alfiyah)', bait: 'كَلَامُنَا لَفْظٌ مُفِيدٌ كَاسْتَقِمْ\nوَاسْمٌ وَفِعْلٌ ثُمَّ حَرْفٌ الْكَلِمْ' },
  { bahr: 'khafif', sumber: 'Al-Mutanabbi', bait: 'وَإِذَا كَانَتِ النُّفُوسُ كِبَاراً\nتَعِبَتْ فِي مُرَادِهَا الْأَجْسَامُ' },
  { bahr: 'ramal', sumber: 'Abu Nuwas', bait: 'قُلْ لِمَنْ يَبْكِي عَلَى رَسْمٍ دَرَسْ\nوَاقِفًا مَا ضَرَّ لَوْ كَانَ جَلَسْ' },
  { bahr: 'ramal', bait: 'كُلُّ مَنْ لَاقَيْتُ يَشْكُو دَهْرَهُ\nلَيْتَ شِعْرِي هَذِهِ الدُّنْيَا لِمَنْ' },
  { bahr: 'mutaqarib', sumber: 'Abul Qasim asy-Syabbi', bait: 'إِذَا الشَّعْبُ يَوْماً أَرَادَ الْحَيَاةَ\nفَلَا بُدَّ أَنْ يَسْتَجِيبَ الْقَدَرْ' },
  { bahr: 'mutaqarib', sumber: 'Abul Qasim asy-Syabbi', bait: 'وَمَنْ يَتَهَيَّبْ صُعُودَ الْجِبَالِ\nيَعِشْ أَبَدَ الدَّهْرِ بَيْنَ الْحُفَرْ' },
  { bahr: 'mutadarik', sumber: 'Al-Hushri al-Qairawani', bait: 'يَا لَيْلُ الصَّبُّ مَتَى غَدُهُ\nأَقِيَامُ السَّاعَةِ مَوْعِدُهُ' },
  { bahr: 'madid', sumber: 'Al-Muhalhil bin Rabi\'ah', bait: 'يا لَبَكرٍ أَنشِروا لي كُلَيباً\nيا لَبَكرٍ أَينَ أَينَ الفِرارُ' },
  { bahr: 'madid', sumber: "Syahid kitab 'arudh", bait: 'إِنَّما الذَّلفاءُ ياقوتَةٌ\nأُخرِجَت مِن كيسِ دِهقانِ' },
  { bahr: 'hazaj', sumber: "Syahid kitab 'arudh", bait: 'عَفا مِن آلِ لَيلى السَّهْـ\nـبُ فَالأَملاحُ فَالغَمرُ' },
  { bahr: 'sari', sumber: 'Al-Muraqqisy al-Akbar', bait: 'النَّشرُ مِسكٌ وَالوُجوهُ دَنا\nنيرٌ وَأَطرافُ الأَكُفِّ عَنَمْ' },
  { bahr: 'munsarih', sumber: "Syahid kitab 'arudh", bait: 'إِنَّ ابْنَ زَيْدٍ لا زَالَ مُسْتَعْمِلاً\nلِلْخَيْرِ يُفْشِي فِي مِصْرِهِ العُرُفَا' },
  { bahr: 'mudhari', sumber: "Syahid kitab 'arudh", bait: 'دَعَانِي إِلَى سُعَادٍ\nدَوَاعِي هَوَى سُعَادِ' },
  { bahr: 'muqtadhab', sumber: "Syahid kitab 'arudh", bait: 'أَقبَلَت فَلاحَ لَها\nعارِضانِ كَالبَرَدِ' },
  { bahr: 'mujtats', sumber: "Syahid kitab 'arudh", bait: 'البَطنُ مِنها خَميصٌ\nوَالوَجهُ مِثلُ الهِلالِ' },
];

// Ciri cepat tiap bahr, ditampilkan setelah menjawab.
export const CIRI = {
  thawil: "Dua taf'ilah bergantian: فعولن lalu مفاعيلن. Pembukanya //0/0 (atau //0/), dan 'arudh-nya selalu مفاعلن.",
  basith: "Bergantian مستفعلن lalu فاعلن. Akhir shatr pertama hampir selalu فعِلن (///0).",
  kamil: "Tiga متفاعلن (///0//0) per shatr. Sering disukunkan jadi مُتْفاعلن (/0/0//0), jadi cari tiga mutaharrik beruntun di awal taf'ilah.",
  wafir: "Dua مفاعلتن (//0///0), lalu ditutup فعولن (//0/0). Cirinya tiga mutaharrik beruntun di tengah taf'ilah.",
  rajaz: "Tiga مستفعلن (/0/0//0) per shatr, sering berubah jadi متفعلن atau مستعلن. Bahr Alfiyah dan nazham ilmu.",
  khafif: "فاعلاتن، مستفع لن، فاعلاتن. Taf'ilah pertama dan terakhir sering dikhabn jadi فعِلاتن.",
  ramal: "Tiga فاعلاتن (/0//0/0) per shatr; shatr pertama biasanya ditutup فاعلن.",
  mutaqarib: "Empat فعولن (//0/0) per shatr; taf'ilah terakhir sering memendek jadi فعو atau فعولْ.",
  mutadarik: "Empat فاعلن yang hampir selalu berubah jadi فعِلن (///0) atau فعْلن (/0/0). Iramanya seperti derap kuda (khabab).",
  madid: "Bergantian فاعلاتن lalu فاعلن: فاعلاتن فاعلن فاعلاتن per shatr. Selalu majzu', jadi hanya tiga taf'ilah. Kebalikan dari basith.",
  hazaj: "Hanya مفاعيلن (//0/0/0), dua kali per shatr. Selalu majzu', sering jadi مفاعيلُ (//0/0/) karena kaff.",
  sari: "Dua مستفعلن lalu ditutup فاعلن (/0//0) atau فعِلن (///0). Mirip rajaz, tapi taf'ilah ketiganya pendek.",
  munsarih: "مستفعلن مفعولاتُ مستفعلن. Cirinya taf'ilah tengah yang berakhir dengan huruf berharakat (/0/0/0/), dan dharb-nya biasanya مستعلن (/0///0).",
  mudhari: "مفاعيلُ فاعلاتن, dua taf'ilah per shatr. مفاعيلُ hampir selalu makfuf atau maqbudh, jadi pembukanya //0/0/.",
  muqtadhab: "Dua taf'ilah per shatr: مفعولاتُ yang hampir selalu jadi فاعلاتُ (/0//0/), lalu مستفعلن yang jadi مفتعلن (/0///0).",
  mujtats: "مستفع لن فاعلاتن, dua taf'ilah per shatr. Kebalikan dari mudhari': dibuka /0/0//0, ditutup /0//0/0.",
};

// Pilihan pengecoh: semua bahr yang ada contoh baitnya.
export const PILIHAN = ['thawil', 'basith', 'kamil', 'wafir', 'rajaz', 'khafif', 'ramal', 'mutaqarib', 'mutadarik', 'sari', 'hazaj', 'munsarih', 'madid', 'mudhari', 'muqtadhab', 'mujtats'];
