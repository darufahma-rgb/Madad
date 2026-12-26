/* Soal bawaan Arena Imtihan, dipakai monopoli (src/pages/monopoli.jsx) dan mode duel (src/pages/battle-page.jsx). */
/* ── PRESET MUQARRAR RESMI AL-AZHAR (Siap Langsung Dimainkan) ── */
export const PRESETS = [
  {
    id: 'balaghah-majaz',
    title: 'Ilmu Bayan: Hakikat & Majaz Mursal',
    titleArabic: 'الْبَيَان: الْحَقِيقَةُ وَالْمَجَازُ الْمُرْسَلُ',
    maddah: 'Balaghah (Fak. Lughah / Dirasat)',
    bossName: 'Syaikhul Balaghah: Al-\'Allamah Al-Bayani',
    bossLv: 38,
    bossRank: 'Rank S (Kibar Ulama)',
    bossRankCode: 'Rank S',
    bossHp: 100,
    bossAvatar: '👳‍♂️',
    stages: [
      {
        id: 1,
        levelNumber: 1,
        title: 'Level 1: Gerbang Mabadi\' Bayan',
        titleArabic: 'الْمَرْحَلَةُ الأُولَى: بَابُ الْمَبَادِئِ',
        location: 'Bab Al-Muzayyinin • Gerbang Masuk Al-Azhar',
        guardianName: 'Khadim Ruwaq: Thalib Tsani',
        guardianRank: 'Rank C (Mubtadi\')',
        guardianRankCode: 'Rank C',
        guardianAvatar: '📜',
        bossHp: 60,
        expReward: 35,
        quizIndices: [9, 10, 2],
        isFinal: false,
        lore: 'Ujian pertama menguji apakah lisan dan akalmu mampu membedakan hakikat dan majaz secara jernih di gerbang utama Al-Azhar.'
      },
      {
        id: 2,
        levelNumber: 2,
        title: 'Level 2: Ruwaq Alaqat As-Sababiyyah',
        titleArabic: 'الْمَرْحَلَةُ الثَّانِيَةُ: رِوَاقُ السَّبَبِيَّةِ',
        location: 'Ruwaq Al-Magharibah • Koridor Bayan',
        guardianName: 'Musa\'id Balaghah: Syaikh Bayani',
        guardianRank: 'Rank B (Mutawassith)',
        guardianRankCode: 'Rank B',
        guardianAvatar: '🌿',
        bossHp: 80,
        expReward: 50,
        quizIndices: [0, 4, 11, 13],
        isFinal: false,
        lore: 'Memasuki bilik diskusi para thalib. Uraikan dengan tajam perbedaan antara lafadz Sebab (Sababiyyah) dan Musabbab.'
      },
      {
        id: 3,
        levelNumber: 3,
        title: 'Level 3: Shahn Al-I\'tibar wal-Mahall',
        titleArabic: 'الْمَرْحَلَةُ الثَّالِثَةُ: صَحْنُ الِاعْتِبَارِ',
        location: 'Pelataran Shahn Al-Azhar Asy-Syarif',
        guardianName: 'Muhaqqiq Balaghah: Ustadz Adabi',
        guardianRank: 'Rank A (Mutaqaddim)',
        guardianRankCode: 'Rank A',
        guardianAvatar: '🏛️',
        bossHp: 90,
        expReward: 65,
        quizIndices: [1, 3, 5, 12],
        isFinal: false,
        lore: 'Di bawah naungan langit Kairo, buktikan kepiawaianmu menembus dimensi waktu (Ma Kana & Ma Yakun) serta hubungan tempat (Mahalliyyah).'
      },
      {
        id: 4,
        levelNumber: 4,
        title: 'UJIAN AKHIR: Kubah Perpustakaan Kuno',
        titleArabic: 'الْمَرْحَلَةُ الرَّابِعَةُ: الزَّعِيمُ الأَكْبَرُ',
        location: 'Maktabah Markaziyyah Al-Azhar • Kubah Ulama Kibar',
        guardianName: 'Syaikhul Balaghah: Al-\'Allamah Al-Bayani',
        guardianRank: 'Rank S (Kibar Ulama)',
        guardianRankCode: 'Rank S',
        guardianAvatar: '👳‍♂️',
        bossHp: 100,
        expReward: 100,
        quizIndices: [6, 7, 8, 14],
        isFinal: true,
        lore: 'Al-\'Allamah Al-Bayani, Guru Besar Balaghah Al-Azhar, menguji langsung pemahamanmu! Tundukkan ujian agung beliau untuk menyandang predikat Mumtaz dan meraih Syahadah Arena Imtihan!'
      }
    ],
    prologue: {
      chapter: 'HIKAYAT BAB I',
      title: 'Misteri Lembaran Bayan di Perpustakaan Kuno',
      titleArabic: 'سِرُّ الْمَجَازِ فِي مَكْتَبَةِ الْأَزْهَرِ الْعَتِيقَةِ',
      location: 'Maktabah Markaziyyah Al-Azhar • Tengah Malam di Kairo',
      epigraph: '«مَن لَم يَذُق طَعمَ المَجَازِ، حُرِمَ مِن بَلَاغَةِ التَّنْزِيلِ»',
      epigraphMeaning: 'Barangsiapa tak mencicipi rahasia majaz, niscaya terhalang dari keindahan mukjizat Al-Qur\'an.',
      dialogues: [
        {
          speaker: 'Narator',
          avatar: '🏛️',
          role: 'Keheningan Kairo',
          text: 'Lonceng menara Al-Azhar berdentang di keheningan malam Kairo. Angin gurun berhembus lembut melewati jendela kayu mashrabiyyah di perpustakaan kuno Markaziyyah yang sunyi.'
        },
        {
          speaker: 'Thalib Azhar',
          avatar: '🎓',
          role: 'Mahasiswa Tingkat 1',
          text: 'Besok adalah hari imtihan Balaghah bersama para masyayikh kibar. Kitab-kitab berserakan di hadapanku... Jika aku tak mampu membedakan mana Hakikat dan mana Majaz Mursal, nilaiku di kurrasah bisa binasa!'
        },
        {
          speaker: 'Al-\'Allamah Syaikhul Balaghah',
          avatar: '👳‍♂️',
          role: 'Guru Besar Balaghah Al-Azhar',
          text: 'Wahai penuntut ilmu yang gigih bermuthola\'ah! Ribuan ibarat adab dan bayan tersimpan dalam khazanah Al-Azhar. Apakah dzauq dan pemahamanmu cukup tajam mengurai alaqah Sababiyyah dan Juz\'iyyah di hadapan majelis kami?'
        },
        {
          speaker: 'Thalib Azhar',
          avatar: '🎓',
          role: 'Mengangkat Pena & Catatan',
          text: 'Bismillah! Dengan bekal muthola\'ah di Ruwaq dan barakah para guru, aku tidak akan gentar! Hadirkan seluruh syubhat dan kemusykilanmu!'
        }
      ]
    },
    summary: [
      {
        heading: 'Ta\'rif Hakikat & Majaz',
        arabic: 'الْحَقِيقَةُ وَالْمَجَازُ',
        body: 'Hakikat adalah lafadz yang digunakan pada makna aslinya menurut konvensi bahasa (الْمُسْتَعْمَلُ فِيمَا وُضِعَ لَهُ). Sedangkan Majaz adalah lafadz yang digunakan pada selain makna aslinya karena adanya alaqah (hubungan) serta qarinah yang menghalangi dari makna asli.'
      },
      {
        heading: 'Definisi Majaz Mursal',
        arabic: 'الْمَجَازُ الْمُرْسَلُ',
        body: 'Majaz Mursal adalah majaz yang alaqah (keterkaitan) antara makna asli dan makna majazinya BUKAN berupa penyerupaan (tasybih/musyabahah). Bila alaqahnya musyabahah, maka dinamakan Isti\'arah.'
      },
      {
        heading: '6 Alaqah Terpenting Majaz Mursal',
        arabic: 'أَهَمُّ عَلَاقَاتِ الْمَجَازِ الْمُرْسَلِ',
        body: '1. Sababiyyah (sebut sebab, maksudnya akibat: رَعَيْنَا الْغَيْثَ).\n2. Musabbabiyyah (sebut akibat, maksudnya sebab: وَيُنَزِّلُ لَكُم مِّنَ السَّمَاءِ رِزْقًا).\n3. Juz\'iyyah (sebut sebagian, maksudnya seluruh: قُمْ فَتَكَلَّمْ بِكَلِمَةٍ / عَيْنٌ).\n4. Kulliyyah (sebut seluruh, maksudnya sebagian: يَجْعَلُونَ أَصَابِعَهُمْ).\n5. I\'tibar Ma Kana (melihat masa lalu: وَآتُوا الْيَتَامَى أَمْوَالَهُمْ).\n6. I\'tibar Ma Yakun (melihat masa depan: إِنِّي أَرَانِي أَعْصِرُ خَمْرًا).'
      },
      {
        heading: 'Peran Qarinah',
        arabic: 'الْقَرِينَةُ الْمَانِعَةُ',
        body: 'Qarinah adalah indikator pencegah makna asli, bisa berupa lafdziyyah (tertulis dalam kalimat) atau haliyyah (dipahami dari situasi/konteks).'
      }
    ],
    terms: [
      { term: 'الْحَقِيقَةُ (Al-Haqiqah)', def: 'Lafadz yang digunakan sesuai makna asal peletakan bahasa.' },
      { term: 'الْمَجَازُ الْمُرْسَلُ (Al-Majaz Al-Mursal)', def: 'Lafadz yang dipakai di luar makna asal dengan alaqah non-penyerupaan.' },
      { term: 'الْعَلَاقَةُ (Al-\'Alaqah)', def: 'Tali penghubung rasional antara makna asli dan makna yang dimaksud.' },
      { term: 'الْقَرِينَةُ (Al-Qarinah)', def: 'Indikator yang mencegah dari pemahaman makna hakiki.' }
    ],
    flashcards: [
      { q: 'Apa perbedaan utama Majaz Mursal dan Isti\'arah?', a: 'Majaz Mursal alaqahnya BUKAN musyabahah (penyerupaan), sedangkan Isti\'arah alaqahnya adalah musyabahah.' },
      { q: 'Apa contoh Majaz Mursal \'alaqah Juz\'iyyah?', a: 'Menyebut "mata-mata" (عَيْنٌ) padahal yang dimaksud adalah satu orang utuh pengintai.' },
      { q: 'Mengapa ayat (أَصَابِعَهُمْ فِي آذَانِهِم) disebut Majaz Mursal Kulliyyah?', a: 'Karena yang dimasukkan ke telinga hanyalah ujung jari (anamil), tapi yang disebut adalah seluruh jari (ashaabi\').' },
      { q: 'Apa makna alaqah I\'tibar Ma Yakun?', a: 'Menyebutkan sesuatu dengan kondisi atau nama yang baru akan terjadi di masa mendatang (misal: memeras anggur disebut memeras khamr).' }
    ],
    quiz: [
      {
        question: "ما علاقةُ المجازِ المرسلِ في قوله تعالى: {يَجْعَلُونَ أَصَابِعَهُمْ فِي آذَانِهِم}؟",
        questionTranslation: "Apa 'alaqah majaz mursal dalam firman Allah: «Mereka menyumbat telinga dengan jari-jarinya»?",
        options: [
          "الجزئية (menyebut sebagian)",
          "الكلية (menyebut keseluruhan)",
          "السببية (menyebut sebab)",
          "المشابهة (keserupaan)"
        ],
        answer: 1,
        explanation: 'Disebut ashaabi\' (seluruh jari) padahal yang masuk ke telinga hanya ujung jari (anamil), jadi \'alaqahnya Kulliyyah.',
        hint: 'Perhatikan apakah jari tangan bisa masuk seluruhnya ke lubang telinga atau hanya ujungnya.',
        examTip: 'Formula lembar ujian (Kurrasah Ijabah): «المجاز مرسل علاقته الكلية؛ حيث عبّر بالكل وهو (الأصابع) وأراد الجزء وهو (الأنامل/رؤوس الأصابع)، والقرينة حالية مانعة من إرادة المعنى الحقيقي لاستحالة إدخال الأصبع كاملاً في الأذن».'
      },
      {
        question: "ما الفرقُ الجوهريُّ بين المجازِ المرسلِ والاستعارةِ؟",
        questionTranslation: "Apa perbedaan pokok antara majaz mursal dan isti'arah?",
        options: [
          "المجازُ المرسلُ لا يحتاجُ إلى قرينة (majaz mursal tidak butuh qarinah)",
          "الاستعارةُ ليست من المجاز (isti'arah bukan termasuk majaz)",
          "علاقةُ المجازِ المرسلِ غيرُ المشابهة ('alaqah majaz mursal bukan keserupaan)",
          "المجازُ المرسلُ خاصٌّ بالجموع (majaz mursal hanya pada bentuk jamak)"
        ],
        answer: 2,
        explanation: 'Kaidah dasar Balaghah Azhar: jika alaqahnya musyabahah = Isti\'arah; jika alaqahnya ghairu musyabahah = Majaz Mursal.',
        hint: 'Ingat kata kunci: Musyabahah vs Ghairu Musyabahah.',
        examTip: 'Kaidah hafalan imtihan: «الفرق الجوهري: علاقة المجاز المرسل غير المشابهة (كالسببية والكلية والجزئية)، بينما علاقة الاستعارة هي المشابهة دائماً مع وجود قرينة مانعة من إرادة المعنى الأصلي في كليهما».'
      },
      {
        question: "ما علاقةُ المجازِ المرسلِ في قولهم: «رَعَيْنَا الْغَيْثَ»؟",
        questionTranslation: "Apa 'alaqah majaz mursal pada ucapan «Kami menggembalakan hujan»?",
        options: [
          "السببية (menyebut sebab)",
          "المسببية (menyebut akibat)",
          "اعتبار ما كان (memandang keadaan dahulu)",
          "المحلية (menyebut tempat)"
        ],
        answer: 0,
        explanation: 'Yang digembalakan hewan adalah rumput (tanaman), sedangkan yang disebut al-ghaits (hujan). Hujan adalah SEBAB tumbuhnya rumput, maka alaqahnya Sababiyyah.',
        hint: 'Hujan adalah faktor penyebab munculnya rumput hijau.',
        examTip: 'Jawaban model imtihan: «أطلق السبب وهو (الغيث / المطر) وأراد المسبَّب وهو (النبات / العشب)؛ لأن المطر هو سبب نبات العشب، فعلاقته السببية، والقرينة لفظية وهي (رعينا)؛ إذ المطر لا يُرعى حقيقة».'
      },
      {
        question: "ما علاقةُ المجازِ في قوله تعالى: {وَآتُوا الْيَتَامَى أَمْوَالَهُمْ}، مع أنهم لا يُعطَون أموالَهم إلا بعد البلوغ؟",
        questionTranslation: "Apa 'alaqah majaz dalam «Berikanlah kepada anak-anak yatim harta mereka», padahal harta baru diserahkan setelah baligh?",
        options: [
          "المسببية (menyebut akibat)",
          "اعتبار ما كان (memandang keadaan dahulu)",
          "اعتبار ما يكون (memandang keadaan yang akan datang)",
          "الحالية (menyebut keadaan yang menempati)"
        ],
        answer: 1,
        explanation: 'Secara syar\'i orang baligh bukan lagi yatim ("la yutma ba\'dal ihtilam"). Disebut yatim dengan memandang status masa lalunya (I\'tibar Ma Kana).',
        hint: 'Setelah baligh, status yatim gugur secara hukum fikih.',
        examTip: 'Ibarat imtihan: «علاقته اعتبار ما كان؛ لأنهم بعد البلوغ ودفع الأموال زال عنهم اسم اليتم شرعاً (لقوله صلى الله عليه وسلم: لا يُتْمَ بعد احتلام)، فسُمُّوا يتامى بالنظر إلى حالتهم السابقة استعطافاً لقلوب الأولياء لحفظ حقوقهم».'
      },
      {
        question: "ما علاقةُ المجازِ المرسلِ في كلمة «عُيُونًا» من قولهم: «أَرْسَلَ الْحَاكِمُ عُيُونًا إِلَى الْعَدُوِّ»؟",
        questionTranslation: "Apa 'alaqah majaz mursal pada kata «mata-mata» dalam «Pemimpin mengirim mata-mata ke musuh»?",
        options: [
          "الكلية (menyebut keseluruhan)",
          "الجزئية (menyebut sebagian)",
          "اعتبار ما يكون (memandang keadaan yang akan datang)",
          "السببية (menyebut sebab)"
        ],
        answer: 1,
        explanation: 'Menyebut \'ain (mata - sebagian anggota badan terpenting dalam memata-matai) untuk memaksudkan seluruh sosok pengintai (juz\'iyyah).',
        hint: 'Mata adalah organ tubuh sebagian yang mewakili satu orang pengintai.',
        examTip: 'Cara jawab di kurrasah: «المجاز مرسل علاقته الجزئية؛ أطلق الجزء وهو (العين) لكونها أهم عضو وأشرفه في استطلاع أخبار العدو، وأراد الكل وهو الجاسوس/المستطلع، والقرينة حالية مفهومة من سياق الإرسال».'
      },
      {
        question: "ما علاقةُ المجازِ المرسلِ في كلمة «رِزْقًا» من قوله تعالى: {وَيُنَزِّلُ لَكُم مِّنَ السَّمَاءِ رِزْقًا}؟",
        questionTranslation: "Apa 'alaqah majaz mursal pada kata «rezeki» dalam «Dia menurunkan rezeki untukmu dari langit»?",
        options: [
          "المسببية (menyebut akibat)",
          "السببية (menyebut sebab)",
          "الكلية (menyebut keseluruhan)",
          "اعتبار ما كان (memandang keadaan dahulu)"
        ],
        answer: 0,
        explanation: 'Yang turun dari langit hakikatnya adalah air hujan (al-mathar), sedangkan rizki adalah akibat/dampak (musabbab) yang timbul dari air hujan. Disebut akibat padahal maksudnya sebab = Musabbabiyyah.',
        hint: 'Apakah rezeki turun langsung berupa makanan atau air hujan yang menumbuhkan tanaman?',
        examTip: 'Formula imtihan tahriri: «المجاز مرسل علاقته المسبَّبية؛ حيث أطلق المسبَّب وهو (الرزق) وأراد السبب وهو (المطر / الغيث)؛ لأن المطر سبب في إنبات الزرع الذي يحصل به الرزق، والقرينة لفظية وهي (يُنزّل من السماء)؛ لأن الرزق لا ينزل بذاته بل المطر».'
      },
      {
        question: "ما علاقةُ المجازِ في كلمة «خَمْرًا» من قوله تعالى: {إِنِّي أَرَانِي أَعْصِرُ خَمْرًا}؟",
        questionTranslation: "Apa 'alaqah majaz pada kata «khamr» dalam «Aku bermimpi memeras khamr»?",
        options: [
          "اعتبار ما يكون (memandang keadaan yang akan datang)",
          "اعتبار ما كان (memandang keadaan dahulu)",
          "المحلية (menyebut tempat)",
          "السببية (menyebut sebab)"
        ],
        answer: 0,
        explanation: 'Benda cair khamr tidak bisa diperas lagi, yang diperas hakikatnya adalah buah anggur (\'inab) yang baru akan menjadi khamr di masa mendatang.',
        hint: 'Khamr sudah berupa cairan sehingga mustahil diperas; yang diperas adalah buah anggur calon khamr.',
        examTip: 'Ibarat ujian Azhar: «علاقته اعتبار ما سيكون؛ لأن الخمر مائع لا يُعصر، وإنما يُعصر العنب الذي يؤول ويتحول إلى خمر في المستقبل، فأطلق اسم ما يؤول إليه على أصله تسميةً للشيء بما سيكون عليه، والقرينة عقلية لاستحالة عصر المائع».'
      },
      {
        question: "ما علاقةُ المجازِ المرسلِ في كلمة «نَادِيَهُ» من قوله تعالى: {فَلْيَدْعُ نَادِيَهُ}؟",
        questionTranslation: "Apa 'alaqah majaz mursal pada kata «majelisnya» dalam «Maka biarlah ia memanggil majelisnya»?",
        options: [
          "المحلية (menyebut tempat)",
          "الحالية (menyebut yang menempati)",
          "الجزئية (menyebut sebagian)",
          "المشابهة (keserupaan)"
        ],
        answer: 0,
        explanation: 'An-Nadi adalah tempat duduk atau aula perkumpulan kaum (mahall). Yang dipanggil bukan gedungnya, melainkan para tokoh yang berkumpul di dalamnya.',
        hint: 'An-Nadi artinya balai/tempat berkumpul. Siapakah yang sebenarnya diajak berhadapan?',
        examTip: 'Jawaban kurrasah ijabah: «المجاز مرسل علاقته المحلية؛ حيث أطلق المحل وهو (النادي) وأراد الحالَّ فيه وهم (أهل المجلس وعشيرته وأنصاره)؛ والقرينة حالية واضحة لاستحالة دعوة المكان والجماد لإغاثة الإنسان».'
      },
      {
        question: "ما علاقةُ المجازِ في قوله تعالى: {فَفِي رَحْمَتِ اللَّهِ هُمْ فِيهَا خَالِدُونَ}، والمرادُ بالرحمةِ الجنةُ؟",
        questionTranslation: "Apa 'alaqah majaz dalam «Mereka berada dalam rahmat Allah, kekal di dalamnya», yang dimaksud rahmat adalah surga?",
        options: [
          "الحالية (menyebut yang menempati)",
          "المحلية (menyebut tempat)",
          "السببية (menyebut sebab)",
          "الكلية (menyebut keseluruhan)"
        ],
        answer: 0,
        explanation: 'Rahmat adalah sifat atau hal yang bersemayam pada tempat. Yang dimaksud adalah Surga (mahall ar-rahmah) tempat kekal orang-orang beriman.',
        hint: 'Rahmat adalah sesuatu yang meliputi penghuni surga; di sini disebut hal-nya, dimaksudkan tempatnya.',
        examTip: 'Kaidah imtihan balaghah: «المجاز مرسل علاقته الحالية؛ عبّر بالحالّ وهو (رحمة الله) وأراد المحل وهو (الجنة) التي تحل فيها الرحمة؛ لأن الرحمة معنىً لا يُحل فيه ولا يُخلد فيه المكان، والقرينة قوله: {هُمْ فِيهَا خَالِدُونَ} إذ الخلود يستدعي مكاناً».'
      },
      {
        question: "ما اسمُ «اللفظِ المستعملِ فيما وُضِعَ له في اصطلاحِ التخاطب»؟",
        questionTranslation: "Apa nama «lafadz yang dipakai pada makna asal yang ditetapkan untuknya dalam istilah percakapan»?",
        options: [
          "الحقيقة (hakikat)",
          "المجاز (majaz)",
          "الكناية (kinayah)",
          "التشبيه (tasybih)"
        ],
        answer: 0,
        explanation: `Inilah ta'rif hakikat: lafadz dipakai sesuai makna wadh'-nya. Majaz justru dipakai pada selain makna wadh'-nya karena ada 'alaqah dan qarinah.`,
        hint: `Perhatikan frasa «فيما وُضع له» — dipakai pada makna aslinya.`,
        examTip: `«الحقيقة: هي اللفظ المستعمل فيما وُضع له في اصطلاح التخاطب، كالأسد للحيوان المفترس».`
      },
      {
        question: "ما الأمرانِ اللذانِ لا يتحقَّقُ المجازُ إلا بهما؟",
        questionTranslation: "Apa dua hal yang menjadi syarat terwujudnya majaz?",
        options: [
          "العلاقة، والقرينة المانعة من إرادة المعنى الحقيقي ('alaqah dan qarinah yang mencegah makna asli)",
          "المشبَّه والمشبَّه به (musyabbah dan musyabbah bih)",
          "وجه الشبه وأداة التشبيه (wajh syabah dan alat tasybih)",
          "اللفظ والمعنى المعجمي (lafadz dan makna kamus)"
        ],
        answer: 0,
        explanation: `Majaz adalah lafadz yang dipakai pada selain makna aslinya karena ada 'alaqah, disertai qarinah yang mencegah dimaksudkannya makna asli.`,
        hint: `Tanpa dua hal ini, pemakaian lafadz di luar maknanya dianggap keliru (ghalath), bukan majaz.`,
        examTip: `«المجاز: هو اللفظ المستعمل في غير ما وُضع له لعلاقةٍ مع قرينةٍ مانعةٍ من إرادة المعنى الحقيقي».`
      },
      {
        question: "لِمَ سُمِّيَ المجازُ المرسلُ مرسلًا؟",
        questionTranslation: "Mengapa majaz mursal dinamakan «mursal»?",
        options: [
          "لإطلاقِه عن التقييدِ بعلاقةِ المشابهة (karena tidak terikat 'alaqah keserupaan)",
          "لأنه يُستعمَلُ بلا قرينة (karena dipakai tanpa qarinah)",
          "لأنه خاصٌّ بالشعر (karena khusus dalam syair)",
          "لأنه يُنقَلُ من كلمةٍ إلى جملة (karena dipindah dari kata ke kalimat)"
        ],
        answer: 0,
        explanation: `Disebut mursal karena terlepas dari pembatasan 'alaqah musyabahah yang menjadi ciri isti'arah; 'alaqahnya banyak (sababiyyah, mahalliyyah, juz'iyyah, dsb).`,
        hint: `Bandingkan dengan isti'arah yang 'alaqahnya selalu satu jenis.`,
        examTip: `«سُمّي مرسلًا لإطلاقه عن التقييد بعلاقة المشابهة، فعلاقاته كثيرة».`
      },
      {
        question: "ما علاقةُ المجازِ المرسلِ في كلمة «لِسَانَ» من قوله تعالى: {وَاجْعَل لِّي لِسَانَ صِدْقٍ فِي الْآخِرِينَ}؟",
        questionTranslation: "Apa 'alaqah majaz mursal pada kata «lisan» dalam «Jadikanlah aku buah tutur yang baik bagi generasi kemudian»?",
        options: [
          "الآلية (menyebut alat)",
          "الجزئية (menyebut bagian tubuh)",
          "المحلية (menyebut tempat)",
          "المشابهة (keserupaan)"
        ],
        answer: 0,
        explanation: `Lisan adalah alat untuk berbicara dan memuji. Yang dimaksud adalah sebutan baik (adz-dzikr al-hasan), jadi alatnya disebut, maksudnya hasil kerjanya.`,
        hint: `Lidah itu alat untuk apa?`,
        examTip: `«مجاز مرسل علاقته الآلية؛ حيث أطلق اللسان وهو آلة الذكر وأراد الذكر الحسن، والقرينة استحالة طلب لسانٍ حقيقي».`
      },
      {
        question: "أيٌّ مما يأتي ليس من علاقاتِ المجازِ المرسلِ؟",
        questionTranslation: "Manakah yang BUKAN termasuk 'alaqah majaz mursal?",
        options: [
          "المشابهة (keserupaan)",
          "السببية (menyebut sebab)",
          "المحلية (menyebut tempat)",
          "اعتبار ما كان (memandang keadaan dahulu)"
        ],
        answer: 0,
        explanation: `Musyabahah adalah 'alaqah isti'arah. Sababiyyah, mahalliyyah, dan i'tibar ma kana semuanya 'alaqah majaz mursal.`,
        hint: `Mana yang menjadi pembeda isti'arah dari majaz mursal?`,
        examTip: `«علاقة المشابهة خاصة بالاستعارة، أما المجاز المرسل فعلاقاته غير المشابهة: كالسببية والمسببية والجزئية والكلية والمحلية والحالية واعتبار ما كان وما يكون».`
      },
      {
        question: "بيِّنْ نوعَ المجازِ وعلاقتَه في قولك: «شَرِبْتُ مَاءَ النِّيلِ»، وإنما شربتَ جرعةً منه.",
        questionTranslation: "Tentukan jenis majaz dan 'alaqahnya pada «Aku minum air Sungai Nil», padahal yang diminum hanya seteguk.",
        options: [
          "مجازٌ مرسلٌ علاقتُه الكلية (majaz mursal, 'alaqah kulliyyah)",
          "مجازٌ مرسلٌ علاقتُه الجزئية (majaz mursal, 'alaqah juz'iyyah)",
          "استعارةٌ تصريحية (isti'arah tashrihiyyah)",
          "حقيقةٌ لا مجازَ فيها (hakikat, bukan majaz)"
        ],
        answer: 0,
        explanation: `Yang disebut seluruh air Nil, padahal yang diminum hanya sebagiannya. Menyebut keseluruhan untuk maksud sebagian = 'alaqah kulliyyah. Mustahil meminum seluruh air Nil — itulah qarinahnya.`,
        hint: `Mungkinkah seseorang meminum seluruh air sungai?`,
        examTip: `«مجاز مرسل علاقته الكلية؛ إذ أطلق الكل وهو (ماء النيل) وأراد الجزء وهو (جرعة منه)، والقرينة استحالة شرب ماء النيل كله».`
      }
    ]
  },
  {
    id: 'nahwu-fail',
    title: 'Nahwu: Bab Fa\'il & Na\'ibul Fa\'il',
    titleArabic: 'النَّحْو: بَابُ الْفَاعِلِ وَنَائِبِ الْفَاعِلِ',
    maddah: 'Nahwu (Alfiyah Ibnu Malik)',
    bossName: 'Syaikhul Nahwu: Al-\'Allamah Al-Alfiy',
    bossLv: 42,
    bossRank: 'Rank S (Kibar Ulama)',
    bossRankCode: 'Rank S',
    bossHp: 100,
    bossAvatar: '👳‍♂️',
    stages: [
      {
        id: 1,
        levelNumber: 1,
        title: 'Level 1: Gerbang I\'rab Alfiyah',
        titleArabic: 'الْمَرْحَلَةُ الأُولَى: بَابُ الْإِعْرَابِ',
        location: 'Bab Al-Ghawri • Gerbang Alfiyah',
        guardianName: 'Khadim Nahwu: Thalib Alfiyah',
        guardianRank: 'Rank C (Mubtadi\')',
        guardianRankCode: 'Rank C',
        guardianAvatar: '⚡',
        bossHp: 60,
        expReward: 35,
        quizIndices: [9, 10, 11],
        isFinal: false,
        lore: 'Ujian awal menegakkan hukum dasar Fa\'il: pantang mendahului fi\'il menurut Bashriyyin dan tetap mufradnya fi\'il di hadapan jamak.'
      },
      {
        id: 2,
        levelNumber: 2,
        title: 'Level 2: Ruwaq Na\'ibul Fa\'il',
        titleArabic: 'الْمَرْحَلَةُ الثَّانِيَةُ: رِوَاقُ نَائِبِ الْفَاعِلِ',
        location: 'Ruwaq As-Sa\'ayidah • Bilik Matan',
        guardianName: 'Musa\'id Nahwu: Murid Ibnu Malik',
        guardianRank: 'Rank B (Mutawassith)',
        guardianRankCode: 'Rank B',
        guardianAvatar: '📘',
        bossHp: 80,
        expReward: 50,
        quizIndices: [1, 2, 12, 8],
        isFinal: false,
        lore: 'Uji kemampuan mengubah bentuk kalimat madhi & mudhari\' ke mabni majhul serta hierarki pengganti fa\'il.'
      },
      {
        id: 3,
        levelNumber: 3,
        title: 'Level 3: Shahn Ta\'nits wal-Fashil',
        titleArabic: 'الْمَرْحَلَةُ الثَّالِثَةُ: صَحْنُ التَّأْنِيثِ وَالْفَاصِلِ',
        location: 'Pelataran Shahn Al-Azhar Asy-Syarif',
        guardianName: 'Muhaqqiq Nahwiy: Syaikh Bashri',
        guardianRank: 'Rank A (Mutaqaddim)',
        guardianRankCode: 'Rank A',
        guardianAvatar: '⚡',
        bossHp: 90,
        expReward: 65,
        quizIndices: [0, 3, 5, 13],
        isFinal: false,
        lore: 'Uraikan hukum ja\'iz ta\' ta\'nits pada muannats majazi, pemisah fashil, dan i\'rab fi\'il muta\'addi dua maf\'ul.'
      },
      {
        id: 4,
        levelNumber: 4,
        title: 'UJIAN AKHIR: Puncak Imtihan Majelis Kibar Ulama',
        titleArabic: 'الْمَرْحَلَةُ الرَّابِعَةُ: الزَّعِيمُ الأَكْبَرُ',
        location: 'Puncak Minaret Al-Azhar • Majelis Kibar Ulama',
        guardianName: 'Syaikhul Nahwu: Al-\'Allamah Al-Alfiy',
        guardianRank: 'Rank S (Kibar Ulama)',
        guardianRankCode: 'Rank S',
        guardianAvatar: '👳‍♂️',
        bossHp: 100,
        expReward: 100,
        quizIndices: [4, 6, 7, 14],
        isFinal: true,
        lore: 'Al-\'Allamah Syaikhul Nahwu menantangmu dalam ujian puncak I\'rab Alfiyah! Buktikan ketajaman kaidahmu di hadapan beliau untuk meraih Syahadah Arena Imtihan!'
      }
    ],
    prologue: {
      chapter: 'HIKAYAT BAB II',
      title: 'Badai Petir di Atas Bab Al-Muzayyinin',
      titleArabic: 'عَاصِفَةُ الْأَلْفِيَّةِ فَوْقَ بَابِ الْمُزَيِّنِينَ',
      location: 'Gerbang Bab Al-Muzayyinin Al-Azhar • Malam Badai Listrik',
      epigraph: '«كَلَامُنَا لَفْظٌ مُفِيدٌ كَاسْتَقِمْ • وَاسْمٌ وَفِعْلٌ ثُمَّ حَرْفٌ الْكَلِمْ»',
      epigraphMeaning: 'Kalam menurut ulama Nahwu adalah lafadz berfaedah seperti istaqim; tersusun dari isim, fi\'il, dan huruf.',
      dialogues: [
        {
          speaker: 'Narator',
          avatar: '⚡',
          role: 'Langit Bergemuruh',
          text: 'Awan hitam menyelimuti Kairo dan kilat menyambar di pucuk minarets Al-Azhar. Dari gerbang kuno Bab Al-Muzayyinin, batu prasasti berukir bait Alfiyah mulai bergetar memancarkan pendar listrik biru.'
        },
        {
          speaker: 'Al-\'Allamah Syaikhul Nahwu',
          avatar: '👳‍♂️',
          role: 'Guru Besar Nahwu Al-Azhar',
          text: 'Ahlan wa sahlan, wahai Thalib! Tak seorang pun berhak menyandang ijazah Alfiyah sebelum membuktikan kepiawaiannya menundukkan Fa\'il dan mendudukkan Na\'ibul Fa\'il pada posisi semestinya di hadapan majelis kami!'
        },
        {
          speaker: 'Thalib Azhar',
          avatar: '🎓',
          role: 'Menghunus Hujjah Nahwu',
          text: 'Aku telah meresapi matan Alfiyah Ibnu Malik! Fa\'il adalah isim marfu\' yang terletak setelah fi\'il ma\'lum, pantang baginya mendahului fi\'il menurut jumhur Bashriyyin!'
        },
        {
          speaker: 'Al-\'Allamah Syaikhul Nahwu',
          avatar: '👳‍♂️',
          role: 'Ketua Dewan Penguji Nahwu',
          text: 'Hafalan dan pemahamanmu diuji malam ini, Thalib! Mari kita buktikan di atas kurrasah imtihan: apakah engkau sanggup mempertahankan harakat marfu\'-mu dengan dalil qath\'i, ataukah hujjahmu akan goyah?!'
        }
      ]
    },
    summary: [
      {
        heading: 'Definisi Fa\'il menurut Ibnu Malik',
        arabic: 'تَعْرِيفُ الْفَاعِلِ',
        body: 'Fa\'il adalah: "الاسْمُ الْمُسْنَدُ إِلَيْهِ فِعْلٌ عَلَى طَرِيقَةِ فَعَلَ أَوْ شِبْهُهُ، حَقِيقَةً أَوْ مَجَازًا". Isim yang disandarkan kepadanya fi\'il ma\'lum (atau yang serupa fi\'il) yang mendahuluinya.'
      },
      {
        heading: 'Hukum Fa\'il',
        arabic: 'أَحْكَامُ الْفَاعِلِ',
        body: '1. I\'rabnya selalu MARFU\' (atau fi mahalli raf\'in).\n2. Wajib terletak SETELAH fi\'il (menurut Bashriyyin). Jika mendahului fi\'il, ia menjadi Mubtada\'.\n3. Fi\'ilnya tetap MUFRAD meskipun fa\'ilnya mutsanna atau jamak (menurut lughah fushha jumhur).'
      },
      {
        heading: 'Na\'ibul Fa\'il (Maf\'ul yang menggantikan Fa\'il)',
        arabic: 'نَائِبُ الْفَاعِلِ',
        body: 'Ketika fa\'il dibuang, maf\'ul bih menduduki posisi fa\'il dan ber-i\'rab marfu\'. Bentuk fi\'il wajib diubah ke mabni majhul: dhommah awal dan kasrah sebelum akhir pada fi\'il madhi (فُعِلَ), dhommah awal dan fathah sebelum akhir pada fi\'il mudhari\' (يُفْعَلُ).'
      }
    ],
    terms: [
      { term: 'الْفَاعِلُ (Al-Fa\'il)', def: 'Isim marfu\' yang terletak setelah fi\'il ma\'lum sebagai pelaku atau penyandang sifat.' },
      { term: 'نَائِبُ الْفَاعِلِ (Na\'ibul Fa\'il)', def: 'Isim marfu\' pengganti fa\'il yang dibuang pada fi\'il mabni lil majhul.' },
      { term: 'الْمَبْنِيُّ لِلْمَجْهُولِ (Mabni Majhul)', def: 'Bentuk fi\'il yang fa\'ilnya disembunyikan/dihilangkan karena tujuan tertentu.' }
    ],
    flashcards: [
      { q: 'Apakah boleh Fa\'il mendahului Fi\'ilnya menurut Jumhur Ulama Bashrah?', a: 'Tidak boleh. Jika berada di depan (misal: "زَيْدٌ قَامَ"), maka Zaid adalah Mubtada\', dan fa\'il dari qaama adalah dhamir mustatir.' },
      { q: 'Bagaimana rumus fi\'il madhi mabni majhul?', a: 'Dhidhomma awwaluhu wa kusira ma qabla aakhirihi (contoh: كُتِبَ).' },
      { q: 'Bagaimana rumus fi\'il mudhari\' mabni majhul?', a: 'Dhidhomma awwaluhu wa futiha ma qabla aakhirihi (contoh: يُكْتَبُ).' }
    ],
    quiz: [
      {
        question: "ما إعرابُ «زَيْدٌ» في قولك: «زَيْدٌ نَجَحَ» عند البصريين؟",
        questionTranslation: "Apa i'rab «Zaid» dalam «Zaid berhasil» menurut ulama Bashrah?",
        options: [
          "فاعلٌ مقدَّم (fa'il yang didahulukan)",
          "مبتدأ، والفاعلُ ضميرٌ مستترٌ تقديرُه هو (mubtada', fa'ilnya dhamir tersembunyi «huwa»)",
          "مفعولٌ به مقدَّم (maf'ul bih yang didahulukan)",
          "خبرٌ مقدَّم (khabar yang didahulukan)"
        ],
        answer: 1,
        explanation: 'Jumhur Bashriyyin menegaskan fa\'il tidak boleh mendahului amilnya. Jika mendahului, statusnya berubah jadi Mubtada\'.',
        hint: 'Ingat aturan letak fa\'il terhadap fi\'il menurut mazhab Bashrah.',
        examTip: 'I\'rab tahriri imtihan: «زيدٌ: مبتدأ مرفوع بالضمة الظاهرة. نجح: فعل ماضٍ مبني على الفتح، والفاعل ضمير مستتر جوازاً تقديره هو يعود على زيد، والجملة الفعلية في محل رفع خبر المبتدأ. ولا يجوز إعراب زيد فاعلاً مقدماً عند البصريين لأن رتبة الفاعل التأخر عن عامله».'
      },
      {
        question: "إذا كان الفاعلُ جمعًا ظاهرًا نحو «الطُّلَّابُ»، فكيف يكونُ الفعلُ قبله في اللغةِ الفصحى المشهورة؟",
        questionTranslation: "Jika fa'il berupa isim zhahir jamak seperti «para pelajar», bagaimana bentuk fi'il sebelumnya menurut bahasa fushha yang masyhur?",
        options: [
          "مفردًا بلا علامةِ جمع: «حَضَرَ الطُّلَّابُ» (tetap mufrad tanpa tanda jamak)",
          "تلحقُه واوُ الجماعةِ وجوبًا: «حَضَرُوا الطُّلَّابُ» (wajib diberi wawu jamak)",
          "يجوزُ فيه كلُّ شيءٍ بلا ضابط (bebas tanpa kaidah)",
          "تلحقُه تاءُ التأنيثِ دائمًا (selalu diberi ta' ta'nits)"
        ],
        answer: 0,
        explanation: 'Kaidah jumhur: fi\'il tetap mufrad bila fa\'ilnya zhahir ("حَضَرَ الطُّلَّابُ"). Pendapat yang memberi tanda jamak adalah lughah "akaluuni al-baraghit" yang langka.',
        hint: 'Apakah fi\'il di awal kalimat menyesuaikan jamak pada bahasa baku Al-Qur\'an?',
        examTip: 'Kaidah tahriri imtihan: «يجب تجريد الفعل من علامة التثنية والجمع إذا أسند إلى اسم ظاهر مثنى أو مجموع على لغة جمهور العرب الفصحى (كما في التنزيل: {وَقَالَ نِسْوَةٌ} ولم يقل قُلْنَ)، وما ورد بخلافه كلغة (أكلوني البراغيث) فهو شاذ أو قليل».'
      },
      {
        question: "حوِّلِ الجملةَ «كَتَبَ التِّلْمِيذُ الدَّرْسَ» إلى المبنيِّ للمجهول.",
        questionTranslation: "Ubahlah kalimat «Murid itu menulis pelajaran» menjadi bentuk majhul.",
        options: [
          "كُتِبَ التِّلْمِيذُ (murid itu yang ditulis)",
          "كُتِبَ الدَّرْسُ (pelajaran itu ditulis, dibaca rafa')",
          "كُتِبَ الدَّرْسَ (pelajaran itu ditulis, dibaca nashab)",
          "يُكْتَبُ التِّلْمِيذَ (sedang ditulis sang murid, dibaca nashab)"
        ],
        answer: 1,
        explanation: 'Fa\'il (at-tilmidz) dibuang, fi\'il madhi dijadikan "كُتِبَ", dan maf\'ul bih (ad-darsa) naik pangkat jadi na\'ibul fa\'il marfu\' ("الدَّرْسُ").',
        hint: 'Perhatikan perubahan harakat fi\'il dan harakat akhir na\'ibul fa\'il.',
        examTip: 'Langkah teknis imtihan: 1) حذف الفاعل (التلميذ), 2) تغيير صيغة الفعل: ضم أوله وكسر ما قبل آخره في الماضي فتصير (كُتِبَ), 3) إقامة المفعول به مقامه وإعطاؤه الرفع: «كُتِبَ الدَّرْسُ»، وإعراب (الدَّرْسُ): نائب فاعل مرفوع بالضمة الظاهرة.'
      },
      {
        question: "أيٌّ مما يأتي لا يرفعُ الفاعلَ؟",
        questionTranslation: "Manakah yang TIDAK dapat merafa'kan fa'il?",
        options: [
          "الفعلُ التامّ (fi'il tam)",
          "اسمُ الفاعل (isim fa'il)",
          "الصفةُ المشبَّهة (sifat musyabbahah)",
          "حرفُ النصب (huruf nashab)"
        ],
        answer: 3,
        explanation: 'Huruf nashab hanya menashabkan fi\'il mudhari\' atau isim inna, bukan amil penentu rafa\' fa\'il.',
        hint: 'Cari kata tugas yang fungsinya menashabkan, bukan merafakkan.',
        examTip: 'Diktum ujian Alfiyah: «العامل في الفاعل إما فعل تام كـ(قامَ زيدٌ)، أو ما أشبه الفعل وهو: اسم الفاعل، الصفة المشبهة، المصدر، واسم التفضيل. أما حروف النصب والجر فهي عوامل في غير الفاعل ولا ترفعه قط».'
      },
      {
        question: "إذا حُذِفَ الفاعلُ وفي الكلامِ مفعولٌ به وظرفٌ وجارٌّ ومجرور، فما الذي يتعيَّنُ نيابتُه عن الفاعلِ عند جمهورِ البصريين؟",
        questionTranslation: "Jika fa'il dibuang dan dalam kalimat ada maf'ul bih, zharf, dan jar majrur, apa yang wajib menjadi na'ibul fa'il menurut jumhur Bashrah?",
        options: [
          "المفعولُ به الصريح (maf'ul bih sharih)",
          "الظرفُ أو الجارُّ والمجرورُ اختيارًا (zharf atau jar majrur sesuka hati)",
          "لا يصلحُ شيءٌ منها للنيابة (tidak ada yang boleh menggantikan)",
          "يفسدُ التركيبُ فلا يصحُّ الكلام (susunannya rusak)"
        ],
        answer: 0,
        explanation: 'Ibnu Malik menegaskan dalam Alfiyah: "وَلَا يَنُوبُ بَعْضُ هَذِي إِنْ وُجِدْ • فِي اللَّفْظِ مَفْعُولٌ بِهِ وَقَدْ يَرِدْ". Jika maf\'ul bih sharih hadir, ia yang wajib menggantikan fa\'il.',
        hint: 'Maf\'ul bih adalah hak utama pengganti fa\'il karena kedekatan maknanya sebagai sasaran fi\'il.',
        examTip: 'Bait Alfiyah di lembar imtihan: «القاعدة عند البصريين: إذا وجد المفعول به الصريح تعين أن ينوب عن الفاعل، ولا يجوز إنابة الظرف أو الجار والمجرور أو المصدر مع وجوده، لقول ابن مالك: (ولا ينوب بعض هذي إن وجد * في اللفظ مفعول به وقد يرد). وخالف الكوفيون فأجازوا إنابة غيره مع وجوده».'
      },
      {
        question: "ما حكمُ إلحاقِ تاءِ التأنيثِ بالفعلِ في نحو: «طَلَعَتِ الشَّمْسُ»؟",
        questionTranslation: "Apa hukum menambahkan ta' ta'nits pada fi'il seperti «Matahari telah terbit»?",
        options: [
          "الجوازُ؛ لأن الفاعلَ مؤنثٌ مجازيٌّ ظاهر (boleh, karena fa'il muannats majazi zhahir)",
          "الوجوبُ؛ لأن الشمسَ مؤنثة (wajib, karena matahari muannats)",
          "الامتناعُ؛ لأنها ليست مؤنثًا حقيقيًّا (terlarang, karena bukan muannats haqiqi)",
          "يتوقَّفُ على حركةِ آخرِ الفاعل (tergantung harakat akhir fa'il)"
        ],
        answer: 0,
        explanation: 'Matahari (الشمس) adalah isim muannats majazi (tidak melahirkan/bertelur). Kaidah Nahwu: jika fa\'il muannats majazi zhahir, fi\'ilnya ja\'iz diberi ta\' atau tidak.',
        hint: 'Matahari bukan makhluk hidup yang beranak; maka ia tergolong muannats majazi.',
        examTip: 'Hukum tahriri imtihan: «حكم تأنيث الفعل هنا جائز؛ لأن الفاعل اسم ظاهر مجازي التأنيث (ليس له فرج يلد أو يبيض)، فيجوز أن يقال: (طلعت الشمس) وهو الأفصح، ويجوز: (طلع الشمس) بحذف التاء، بخلاف مؤنث الحقيقة المتصل بفعله فيجب تأنيثه».'
      },
      {
        question: "أعرِبْ «الْفَقِيرُ» و«دِرْهَمًا» في قولك: «أُعْطِيَ الْفَقِيرُ دِرْهَمًا».",
        questionTranslation: "I'rablah «orang fakir» dan «dirham» dalam «Orang fakir itu diberi satu dirham».",
        options: [
          "الفقيرُ نائبُ فاعلٍ مرفوع، ودرهمًا مفعولٌ به ثانٍ منصوب (al-faqir na'ibul fa'il marfu', dirhaman maf'ul bih kedua manshub)",
          "كلاهما نائبُ فاعلٍ مرفوع (keduanya na'ibul fa'il marfu')",
          "الفقيرُ فاعلٌ مقدَّم، ودرهمًا خبر (al-faqir fa'il, dirhaman khabar)",
          "كلاهما منصوب (keduanya manshub)"
        ],
        answer: 0,
        explanation: 'Maf\'ul pertama naik pangkat menjadi na\'ibul fa\'il yang marfu\' ("الْفَقِيرُ"), sedangkan maf\'ul kedua tetap pada status asalnya yaitu manshub ("دِرْهَمًا").',
        hint: 'Na\'ibul fa\'il hanya mengambil satu jatah marfu\', maf\'ul sisanya tetap manshub.',
        examTip: 'I\'rab lengkap ujian: «أُعطي: فعل ماضٍ مبني للمجهول مبني على الفتح. الفقيرُ: نائب فاعل مرفوع بالضمة الظاهرة (وهو المفعول الأول في الأصل). درهماً: مفعول به ثانٍ منصوب بالفتحة الظاهرة؛ فالأصل: (أعطى المحسنُ الفقيرَ درهماً)».'
      },
      {
        question: "ما حكمُ تاءِ التأنيثِ في نحو: «حَضَرَ الْيَوْمَ فَاطِمَةُ»، إذا فُصِلَ بين الفعلِ والفاعلِ المؤنثِ الحقيقي؟",
        questionTranslation: "Apa hukum ta' ta'nits pada «Hari ini Fatimah hadir» jika fi'il dan fa'il muannats haqiqi terpisah?",
        options: [
          "الجوازُ: حَضَرَ أو حَضَرَتْ (boleh dengan atau tanpa ta')",
          "الوجوبُ مطلقًا (wajib secara mutlak)",
          "الامتناعُ مطلقًا (terlarang secara mutlak)",
          "يجبُ حذفُ الفاعل (fa'il wajib dibuang)"
        ],
        answer: 0,
        explanation: 'Fashil (pemisah) seperti kata "اليوم" melemahkan kelekatan fi\'il dan fa\'il, sehingga hukum ta\' ta\'nits turun dari wajib menjadi JA\'IZ (boleh: حضر اليوم فاطمة / حضرت اليوم فاطمة).',
        hint: 'Adanya jeda kata memisahkan fi\'il dari fa\'il aslinya.',
        examTip: 'Kaidah ujian Alfiyah: «إذا فُصل بين الفعل وفاعله الحقيقي التأنيث بفاصل غير (إلا) جاز إثبات التاء وحذفها، مثل: (حضر اليوم فاطمة) و(حضرت اليوم فاطمة)، والإثبات أحسن وأفصح، والعلة أن الفاصل خفف شدة الاتصال بين العامل ومعموله».'
      },
      {
        question: "أين الفاعلُ في قولك: «اِقْرَأْ كِتَابَكَ»؟ وما حكمُ استتارِه؟",
        questionTranslation: "Di mana fa'il dalam «Bacalah bukumu»? Apa hukum tersembunyinya?",
        options: [
          "ضميرٌ مستترٌ وجوبًا تقديرُه أنت (dhamir tersembunyi wajib, taqdirnya «anta»)",
          "ضميرٌ مستترٌ جوازًا تقديرُه هو (dhamir tersembunyi jaiz, taqdirnya «huwa»)",
          "الفاعلُ كلمةُ «كتاب» (fa'ilnya kata «kitab»)",
          "فعلُ الأمرِ لا فاعلَ له (fi'il amr tidak punya fa'il)"
        ],
        answer: 0,
        explanation: 'Kaidah Alfiyah: fa\'il pada fi\'il amr lil wahid al-mudzakkar wajib disembunyikan (wujuban). Jika muncul kata "أَنْتَ" setelahnya (misal: اسكن أنت), itu adalah taukid, bukan fa\'il.',
        hint: 'Mustatir ada dua: wujuban (tidak bisa diganti isim zhahir) dan jawazan.',
        examTip: 'Dhabith penting imtihan: «الفاعل ضمير مستتر وجوباً تقديره (أنت). ومواضع الاستتار الواجب أربعة: 1) فعل الأمر للواحد المذكر (قم)، 2) الفعل المضارع المبدوء بهمزة المتكلم (أقوم)، 3) المضارع المبدوء بنون العظمة (نقوم)، 4) المضارع المبدوء بتاء خطاب الواحد المذكر (تقوم)».'
      },
      {
        question: "ما حكمُ الفاعلِ من حيثُ الإعراب؟",
        questionTranslation: "Apa hukum i'rab fa'il?",
        options: [
          "الرفعُ دائمًا (selalu marfu')",
          "النصب (manshub)",
          "الجرّ (majrur)",
          "يجوزُ رفعُه ونصبُه (boleh marfu' atau manshub)"
        ],
        answer: 0,
        explanation: `Fa'il selalu marfu'. Ibnu Malik: «الفاعل الذي كمرفوعَي أتى * زيدٌ منيرًا وجهُه نعم الفتى».`,
        hint: `Fa'il termasuk marfu'atul asma'.`,
        examTip: `«الفاعل: اسمٌ مرفوعٌ تقدّمه فعلٌ تامٌّ أو شبهُه، وأُسند إليه على جهة قيامه به أو وقوعه منه».`
      },
      {
        question: "ما الفاعلُ في قولك: «قُمْتُ»؟",
        questionTranslation: "Apa fa'il dalam «Aku berdiri»?",
        options: [
          "تاءُ الفاعل (ta' dhamir muttashil)",
          "ضميرٌ مستترٌ تقديرُه أنا (dhamir tersembunyi taqdirnya «ana»)",
          "لا فاعلَ في الجملة (kalimat ini tanpa fa'il)",
          "القافُ لأنها أولُ حرف (huruf qaf karena huruf pertama)"
        ],
        answer: 0,
        explanation: `Ta' mutakallim adalah dhamir bariz muttashil yang menjadi fa'il, mabni atas dhammah dan menempati posisi rafa'.`,
        hint: `Fa'il bisa berupa isim zhahir atau dhamir. Dhamir apa yang menempel di akhir fi'il?`,
        examTip: `«قُمْتُ: قام فعل ماضٍ مبني على السكون لاتصاله بتاء الفاعل، والتاء ضمير متصل مبني على الضم في محل رفع فاعل».`
      },
      {
        question: "كيف يُبنى الفعلُ الماضي «ضَرَبَ» للمجهول؟",
        questionTranslation: "Bagaimana fi'il madhi «dharaba» dibentuk menjadi majhul?",
        options: [
          "بضمِّ أولِه وكسرِ ما قبلَ آخرِه: ضُرِبَ (dhammah di awal, kasrah sebelum akhir)",
          "بفتحِ أولِه وضمِّ ما قبلَ آخرِه: ضَرُبَ (fathah di awal, dhammah sebelum akhir)",
          "بزيادةِ همزةٍ في أولِه: أَضْرَبَ (ditambah hamzah di awal)",
          "بتسكينِ آخرِه: ضَرَبْ (huruf akhir disukun)"
        ],
        answer: 0,
        explanation: `Alfiyah: «فأوّلَ الفعلِ اضمُمَنْ والمتصلْ * بالآخرِ اكسِرْ في مُضِيٍّ كوُصِلْ». Madhi majhul: dhammah di awal, kasrah sebelum akhir.`,
        hint: `Ingat contoh dalam bait Alfiyah: «وُصِلْ».`,
        examTip: `«يُبنى الماضي للمجهول بضمّ أوله وكسر ما قبل آخره، نحو: ضُرِبَ زيدٌ».`
      },
      {
        question: "ما صيغةُ المضارعِ المبنيِّ للمجهولِ من «يَكْتُبُ»؟",
        questionTranslation: "Apa bentuk mudhari' majhul dari «yaktubu»?",
        options: [
          "يُكْتَبُ: بضمِّ أولِه وفتحِ ما قبلَ آخرِه (dhammah di awal, fathah sebelum akhir)",
          "يُكْتِبُ: بضمِّ أولِه وكسرِ ما قبلَ آخرِه (dhammah lalu kasrah)",
          "يَكْتَبُ: بفتحِ أولِه وما قبلَ آخرِه (fathah lalu fathah)",
          "كُتِبَ: بتحويلِه إلى الماضي (diubah menjadi madhi)"
        ],
        answer: 0,
        explanation: `Mudhari' majhul: huruf mudhara'ah didhammah dan huruf sebelum akhir difathah. Alfiyah: «واجعله من مضارعٍ منفتحا * كيَنتحي المقولِ فيه يُنتحى».`,
        hint: `Pola mudhari' majhul berbeda dengan madhi majhul pada huruf sebelum akhir.`,
        examTip: `«يُبنى المضارع للمجهول بضمّ أوله وفتح ما قبل آخره، نحو: يُكْتَبُ الدرسُ».`
      },
      {
        question: "ما حكمُ تاءِ التأنيثِ في «قَامَتْ» من قولك: «هِنْدٌ قَامَتْ»؟",
        questionTranslation: "Apa hukum ta' ta'nits pada «qamat» dalam «Hindun telah berdiri»?",
        options: [
          "الوجوبُ؛ لأن الفاعلَ ضميرٌ يعودُ على مؤنث (wajib, karena fa'ilnya dhamir yang kembali ke muannats)",
          "الجوازُ؛ لأن التأنيثَ مجازي (boleh, karena muannats majazi)",
          "الامتناعُ؛ لتقدُّمِ الفاعل (terlarang karena fa'il di depan)",
          "يجبُ حذفُها للفصل (wajib dibuang karena ada pemisah)"
        ],
        answer: 0,
        explanation: `Jika fa'ilnya dhamir muttashil yang kembali kepada muannats (haqiqi maupun majazi), ta' ta'nits wajib: «هندٌ قامتْ» dan «الشمسُ طلعتْ».`,
        hint: `Di mana fa'il kalimat ini? Apakah «هندٌ» atau dhamir di dalam «قامت»?`,
        examTip: `«تجب تاء التأنيث إذا كان الفاعل ضميرًا متصلًا يعود على مؤنث، نحو: هندٌ قامتْ؛ والفاعل ضمير مستتر جوازًا تقديره هي».`
      },
      {
        question: "ما نائبُ الفاعلِ في قولك: «جُلِسَ فِي الدَّارِ»؟",
        questionTranslation: "Apa na'ibul fa'il dalam «Telah diduduki di rumah itu»?",
        options: [
          "الجارُّ والمجرورُ «في الدار» في محلِّ رفع (jar majrur «fid-dar» fi mahalli raf')",
          "ضميرٌ مستترٌ تقديرُه هو (dhamir tersembunyi «huwa»)",
          "«الدار» وحدَها مرفوعةٌ لفظًا (kata «ad-dar» saja, marfu' secara lafazh)",
          "لا نائبَ فاعلٍ لأن الفعلَ لازم (tidak ada karena fi'ilnya lazim)"
        ],
        answer: 0,
        explanation: `Fi'il lazim yang dimajhulkan tidak punya maf'ul bih, maka yang menggantikan fa'il adalah zharf, mashdar, atau jar majrur. Alfiyah: «وقابلٌ من ظرفٍ أو من مصدرِ * أو حرفِ جرٍّ بنيابةٍ حَرِي».`,
        hint: `Fi'il «جلس» lazim — tidak punya maf'ul bih. Apa yang tersisa untuk menggantikan fa'il?`,
        examTip: `«جُلِسَ: فعل ماضٍ مبني للمجهول، في الدار: جار ومجرور في محل رفع نائب فاعل».`
      }
    ]
  },
  {
    id: 'ushul-amr',
    title: 'Ushul Fiqh: Kaidah Al-Amr wal-Nahy',
    titleArabic: 'أُصُولُ الْفِقْهِ: الْأَمْرُ وَالنَّهْيُ',
    maddah: 'Ushul Fiqh (Fak. Syariah)',
    bossName: 'Syaikhul Ushul: Al-\'Allamah Al-Qadhi',
    bossLv: 45,
    bossRank: 'Rank S (Kibar Ulama)',
    bossRankCode: 'Rank S',
    bossHp: 100,
    bossAvatar: '👳‍♂️',
    stages: [
      {
        id: 1,
        levelNumber: 1,
        title: 'Level 1: Gerbang Shighat Al-Amr',
        titleArabic: 'الْمَرْحَلَةُ الأُولَى: بَابُ الصِّيَغِ',
        location: 'Bab Qaytbay • Gerbang Ushul',
        guardianName: 'Khadim Syariah: Pengawal Dalil',
        guardianRank: 'Rank C (Mubtadi\')',
        guardianRankCode: 'Rank C',
        guardianAvatar: '⚖️',
        bossHp: 60,
        expReward: 35,
        quizIndices: [9, 10, 0],
        isFinal: false,
        lore: 'Buktikan bahwa engkau menguasai 4 shighat amr serta prinsip pokok bahwa asal perintah mutlak menuntut kewajiban.'
      },
      {
        id: 2,
        levelNumber: 2,
        title: 'Level 2: Ruwaq Al-Qarinah Ash-Shorifah',
        titleArabic: 'الْمَرْحَلَةُ الثَّانِيَةُ: رِوَاقُ الْقَرِينَةِ',
        location: 'Ruwaq Asy-Syawam • Bilik Istinbath',
        guardianName: 'Musa\'id Usuli: Pengkaji Madzhab',
        guardianRank: 'Rank B (Mutawassith)',
        guardianRankCode: 'Rank B',
        guardianAvatar: '📜',
        bossHp: 80,
        expReward: 50,
        quizIndices: [2, 4, 11, 12],
        isFinal: false,
        lore: 'Timbang dalil-dalil pemaling amr dari wujub menuju ibahah, nadb, dan irsyad kemaslahatan duniawi.'
      },
      {
        id: 3,
        levelNumber: 3,
        title: 'Level 3: Shahn Al-Mubahatsah: Faur & Tikrar',
        titleArabic: 'الْمَرْحَلَةُ الثَّالِثَةُ: صَحْنُ الْمُبَاحَثَةِ',
        location: 'Pelataran Shahn Al-Azhar Asy-Syarif',
        guardianName: 'Muhaqqiq Usuli: Penimbang Hujjah',
        guardianRank: 'Rank A (Mutaqaddim)',
        guardianRankCode: 'Rank A',
        guardianAvatar: '⚖️',
        bossHp: 90,
        expReward: 65,
        quizIndices: [1, 3, 5, 13],
        isFinal: false,
        lore: 'Uji ketajaman pemahaman mengenai waktu pelaksanaan perintah (faur/tarakhi) dan pengulangan saat terikat sebab.'
      },
      {
        id: 4,
        levelNumber: 4,
        title: 'UJIAN AKHIR: Mihrab Majelis Kibar Ulama',
        titleArabic: 'الْمَرْحَلَةُ الرَّابِعَةُ: الزَّعِيمُ الأَكْبَرُ',
        location: 'Mihrab Kabir Al-Azhar • Majelis Kibar Ulama',
        guardianName: 'Syaikhul Ushul: Al-\'Allamah Al-Qadhi',
        guardianRank: 'Rank S (Kibar Ulama)',
        guardianRankCode: 'Rank S',
        guardianAvatar: '👳‍♂️',
        bossHp: 100,
        expReward: 100,
        quizIndices: [6, 7, 8, 14],
        isFinal: true,
        lore: 'Al-\'Allamah Syaikhul Ushul menimbang pemahamanmu terhadap kaidah istinbath syar\'i. Luluslah dalam ujian akhir beliau untuk menyandang gelar Faqih Azhari!'
      }
    ],
    prologue: {
      chapter: 'HIKAYAT BAB III',
      title: 'Ujian Timbangan di Pelataran Cahaya',
      titleArabic: 'مِيزَانُ الْأُصُولِ فِي صَحْنِ الْأَزْهَرِ الشَّرِيفِ',
      location: 'Pelataran Marmer Al-Azhar • Fajar Menyingsing di Kairo',
      epigraph: '«الْأَصْلُ فِي الْأَمْرِ لِلْوُجُوبِ • مَا لَمْ تَصْرِفْهُ قَرِينَةُ الْإِبَاحَةِ»',
      epigraphMeaning: 'Kaidah asal kalimat perintah adalah menuntut kewajiban, selama tidak dipalingkan oleh qarinah.',
      dialogues: [
        {
          speaker: 'Narator',
          avatar: '⚖️',
          role: 'Cahaya Fajar Kairo',
          text: 'Semburat fajar perlahan membilas keheningan pelataran marmer putih Al-Azhar. Di tengah plaza suci itu, sebuah neraca keadilan kosmik melayang anggun di antara kubah dan bintang-bintang fajar.'
        },
        {
          speaker: 'Al-\'Allamah Syaikhul Ushul',
          avatar: '👳‍♂️',
          role: 'Ketua Dewan Fatwa & Ushul Al-Azhar',
          text: 'Hukum syariat bukanlah permainan sangkaan (zhann) belaka! Apakah engkau menyangka maqam seorang faqih dapat dicapai hanya dengan menghafal baris tanpa mengerti \'illat dan qarinah di balik Al-Amr dan An-Nahy?'
        },
        {
          speaker: 'Thalib Azhar',
          avatar: '🎓',
          role: 'Menunduk Takzim lalu Menatap Tegak',
          text: 'Kami menuntut ilmu untuk menegakkan keadilan dan kemaslahatan umat! Aku siap membuktikan pemahaman Ushul Fiqh yang telah diwariskan dari Imam Asy-Syafi\'i hingga masyayikh Al-Azhar!'
        },
        {
          speaker: 'Al-\'Allamah Syaikhul Ushul',
          avatar: '👳‍♂️',
          role: 'Dewan Kibar Ulama Tersenyum Arif',
          text: 'Jika demikian tekadmu, melangkahlah maju! Timbang setiap dalil dan tetapkan hukum dengan ketajaman burhanmu di hadapan majelis kami!'
        }
      ]
    },
    summary: [
      {
        heading: 'Hakikat Al-Amr (Perintah)',
        arabic: 'حَقِيقَةُ الْأَمْرِ',
        body: 'Al-Amr adalah tuntutan melakukan suatu perbuatan dari pihak yang lebih tinggi kedudukannya (طَلَبُ الْفِعْلِ عَلَى وَجْهِ الِاسْتِعْلَاءِ). Bentuk utamanya adalah Fi\'il Amr, Isim Fi\'il Amr, Mudhari\' dengan Lam Amr, dan Mashdar pengganti Fi\'il.'
      },
      {
        heading: 'Kaidah Pokok Al-Amr',
        arabic: 'الْأَصْلُ فِي الْأَمْرِ الْوُجُوبُ',
        body: 'Pada dasarnya bentuk amr yang mutlak (tanpa qarinah) berfaedah WAJIB (الْأَصْلُ فِي الْأَمْرِ لِلْوُجُوبِ). Amr hanya berpaling ke Nadb (sunnah) atau Ibahah (mubah) jika ada qarinah / dalil pemaling.'
      },
      {
        heading: 'Al-Amr Ba\'dan Nahy (Perintah setelah Larangan)',
        arabic: 'الْأَمْرُ بَعْدَ النَّهْيِ',
        body: 'Jumhur Ushuliyyin berpendapat bahwa perintah yang datang setelah adanya larangan mengembalikan hukum ke asalnya sebelum dilarang, yaitu IBAHAH (mubah), seperti perintah berburu setelah tahallul {وَإِذَا حَلَلْتُمْ فَاصْطَادُوا}.'
      }
    ],
    terms: [
      { term: 'الْأَمْرُ (Al-Amr)', def: 'Tuntutan berbuat dari yang lebih tinggi kepada yang lebih rendah secara istil\'a.' },
      { term: 'النَّهْيُ (An-Nahy)', def: 'Tuntutan meninggalkan perbuatan secara istil\'a yang pada dasarnya berfaedah tahrim.' },
      { term: 'الْقَرِينَةُ الصَّارِفَةُ (Al-Qarinah Ash-Sharifah)', def: 'Indikator yang memalingkan makna amr dari wajib ke sunnah atau mubah.' }
    ],
    flashcards: [
      { q: 'Apa hukum asal kalimat perintah (Al-Amr) yang terbebas dari qarinah?', a: 'Hukum asalnya menunjukkan WAJIB (الْوُجُوب).' },
      { q: 'Apakah perintah menuntut pengulangan (tikrar) menurut jumhur ushuliyyin?', a: 'Tidak menuntut tikrar, cukup dilakukan sekali saja kecuali jika dikaitkan dengan syarat atau sebab yang berulang.' },
      { q: 'Apa hukum perintah yang datang setelah larangan menurut jumhur?', a: 'Berfaedah Ibahah (kembali mubah), seperti perintah bertebaran di bumi setelah shalat Jum\'at.' }
    ],
    quiz: [
      {
        question: "ما القاعدةُ الأصوليةُ عند الجمهورِ في دلالةِ الأمرِ المطلقِ المجرَّدِ عن القرائن؟",
        questionTranslation: "Apa kaidah ushul menurut jumhur tentang makna amr mutlak tanpa qarinah?",
        options: [
          "الأصلُ في الأمرِ للندب (asal perintah adalah sunnah)",
          "الأصلُ في الأمرِ للوجوب (asal perintah adalah wajib)",
          "الأصلُ في الأمرِ للإباحة (asal perintah adalah mubah)",
          "الأصلُ في الأمرِ للكراهة (asal perintah adalah makruh)"
        ],
        answer: 1,
        explanation: 'Jumhur Ushuliyyin menetapkan "Al-Ashlu fil amri lil wujub" kecuali jika ditemukan qarinah shariqah.',
        hint: 'Perintah dari Allah kepada hamba pada teks nash asal konsekuensinya mengikat.',
        examTip: 'Teks jawaban tahriri imtihan: «الأصل في صيغة الأمر المجردة عن القرائن إفادة الوجوب عند جماهير الأصوليين؛ لقوله تعالى: {فَلْيَحْذَرِ الَّذِينَ يُخَالِفُونَ عَنْ أَمْرِهِ أَن تُصِيبَهُمْ فِتْنَةٌ}، ولإجماع الصحابة على وجوب امتثال أوامر الشارع فور ورودها ما لم تصرفها قرينة».'
      },
      {
        question: "ما دلالةُ الأمرِ في قوله تعالى: {فَإِذَا قُضِيَتِ الصَّلَاةُ فَانتَشِرُوا فِي الْأَرْضِ} بعد النهيِ عن البيعِ وقتَ النداء؟",
        questionTranslation: "Apa makna perintah «bertebaranlah di muka bumi» yang datang setelah larangan jual beli saat adzan Jum'at?",
        options: [
          "الوجوب (wajib)",
          "الإباحة (mubah)",
          "كراهةُ البقاءِ في المسجد (makruh tinggal di masjid)",
          "تحريمُ البيع (haram berdagang)"
        ],
        answer: 1,
        explanation: 'Ini adalah contoh kaidah "Al-Amru ba\'dan nahyi yufidul ibahah". Setelah dilarang transaksi saat shalat, kini dibolehkan kembali.',
        hint: 'Apakah keluar masjid setelah shalat Jum\'at itu fardhu \'ain atau mubah?',
        examTip: 'Kaidah ushuliyyah imtihan: «الأمر الوارد بعد الحظر يفيد الإباحة عند المحققين من الأصوليين ورجوع الحكم إلى ما كان عليه قبل النهي؛ فالبيع والانتشار كانا مباحين ثم حُرِّما للنداء، فلما انقضت الصلاة زال المانع وعاد الحكم للإباحة».'
      },
      {
        question: "أيٌّ مما يأتي ليس من صيغِ الأمر؟",
        questionTranslation: "Manakah yang BUKAN shighat amr?",
        options: [
          "فعلُ الأمرِ نحو: {أَقِيمُوا الصَّلَاةَ} (fi'il amr, «dirikanlah shalat»)",
          "المضارعُ المقرونُ بلامِ الأمرِ نحو: {فَلْيَصُمْهُ} (mudhari' dengan lam amr, «hendaklah ia berpuasa»)",
          "اسمُ فعلِ الأمرِ نحو: حَيَّ عَلَى الصَّلَاةِ (isim fi'il amr, «marilah shalat»)",
          "الفعلُ الماضي الخبريُّ نحو: قَامَ زَيْدٌ (fi'il madhi berita, «Zaid telah berdiri»)"
        ],
        answer: 3,
        explanation: 'Fi\'il madhi murni "qaama" adalah kalimat berita (khabariyyah), bukan shighat tuntutan amr.',
        hint: 'Cari yang bermakna kalimat berita masa lalu, bukan perintah.',
        examTip: '4 Shighat wajib hafal di ujian: «صيغ الأمر أربع: 1) فعل الأمر الصريح كـ(أقيموا)، 2) الفعل المضارع المقرون بلام الأمر كـ(لينفق)، 3) اسم فعل الأمر كـ(صه، حيَّ)، 4) المصدر النائب عن فعله كـ(إحساناً). أما الفعل الماضي المجرد فهو خبر لا طلب».'
      },
      {
        question: "ما دلالةُ الأمرِ في قوله تعالى: {فَكَاتِبُوهُمْ إِنْ عَلِمْتُمْ فِيهِمْ خَيْرًا} عند الجمهور؟",
        questionTranslation: "Apa makna perintah «Buatlah perjanjian kitabah dengan mereka jika kamu mengetahui ada kebaikan pada mereka» menurut jumhur?",
        options: [
          "الندب (sunnah)",
          "الوجوب (wajib)",
          "الإباحة (mubah)",
          "التحريم (haram)"
        ],
        answer: 0,
        explanation: 'Jumhur berpendapat akad mukatabah adalah sunnah (nadb) bukan wajib, karena harta budak adalah hak tuannya, dan seseorang tidak dipaksa melepaskan hak miliknya tanpa keridhaan.',
        hint: 'Mukatabah adalah pembebasan budak dengan tebusan berkala; apakah majikan dipaksa wajib?',
        examTip: 'Formula tahriri imtihan: «الأمر هنا صُرف عن الوجوب إلى الندب بقرينة الإجماع والقواعد الكلية؛ إذ المكاتبة معاوضة على مال السيد، ولا يُجبر أحد على إخراج ماله من ملكه بغير رضاه لقوله صلى الله عليه وسلم: (لا يحل مال امرئ مسلم إلا بطيب نفس منه)».'
      },
      {
        question: "هل يقتضي الأمرُ المطلقُ الفورَ أو التراخيَ عند جمهورِ الأصوليين؟",
        questionTranslation: "Apakah amr mutlak menuntut segera atau boleh ditunda menurut jumhur ushuliyyin?",
        options: [
          "لا يقتضي فورًا ولا تراخيًا (tidak menuntut segera maupun ditunda)",
          "يقتضي الفورَ مطلقًا (wajib segera secara mutlak)",
          "يقتضي التأخيرَ إلى آخرِ العمر (harus ditunda sampai akhir hayat)",
          "لا قوةَ له في الإلزام (tidak punya kekuatan hukum)"
        ],
        answer: 0,
        explanation: 'Pendapat mu\'tamad jumhur ushuliyyin Asy-Syafi\'iyyah: shighat amr hanya menunjukkan tuntutan mewujudkan hakikat perbuatan (ithlaq mahiyyah al-fi\'l), adapun kesegeraan (faur) atau kelonggaran (tarakhi) memerlukan dalil/qarinah luar.',
        hint: 'Pahami hakikat lafadz amr tanpa tambahan indikator waktu eksternal.',
        examTip: 'Tahrir madzhab imtihan: «المعتمد عند جماهير الشافعية والمحققين: أن مطلق الأمر لا يقتضي فَوْراً ولا تَرَاخِياً لذاته، وإنما يقتضي إيجاد المأمور به في الجملة من غير قيد بالزمن الأول أو الثاني، إلا إذا اقترن بقرينة تدل على أحدهما، مع اتفاقهم على أن المبادرة بالامتثال مستحبة شرعاً».'
      },
      {
        question: "ما أقوى دليلٍ قرآنيٍّ استدلَّ به الجمهورُ على أن الأمرَ للوجوب؟",
        questionTranslation: "Apa dalil Al-Qur'an terkuat yang dipakai jumhur bahwa amr menunjukkan wajib?",
        options: [
          "{فَلْيَحْذَرِ الَّذِينَ يُخَالِفُونَ عَنْ أَمْرِهِ أَن تُصِيبَهُمْ فِتْنَةٌ} (hendaklah takut orang yang menyalahi perintahnya ditimpa fitnah)",
          "{وَإِذَا حَلَلْتُمْ فَاصْطَادُوا} (apabila telah bertahallul, berburulah)",
          "{كُلُوا وَاشْرَبُوا} (makan dan minumlah)",
          "{وَأَشْهِدُوا إِذَا تَبَايَعْتُمْ} (adakanlah saksi apabila berjual beli)"
        ],
        answer: 0,
        explanation: 'Ayat An-Nur: 63 ini mengancam orang yang menyalahi amr Nabi dengan fitnah dan siksa pedih. Ancaman siksa hanya terjadi pada pelanggaran kewajiban mutlak.',
        hint: 'Cari ayat yang mengandung ancaman azab bagi siapa pun yang berani melanggar amr.',
        examTip: 'Wajhul istidlal kurrasah: «وجه الاستدلال من الآية: أن الله تعالى حذّر وتوعّد بالعذاب الأليم لمن خالف أمر رسوله صلى الله عليه وسلم، والوعيد لا يترتب شرعاً إلا على ترك الواجب؛ فدل ذلك قطعاً على أن الأمر المجرد يفيد الوجوب حقيقةً».'
      },
      {
        question: "ما دلالةُ الأمرِ في قوله تعالى: {وَأَشْهِدُوا إِذَا تَبَايَعْتُمْ}؟",
        questionTranslation: "Apa makna perintah «Adakanlah saksi apabila kamu berjual beli»?",
        options: [
          "الإرشاد (bimbingan kemaslahatan)",
          "الوجوب (wajib)",
          "التهديد (ancaman)",
          "التعجيز (menunjukkan ketidakmampuan)"
        ],
        answer: 0,
        explanation: 'Perintah persaksian jual beli bertujuan irsyad (edukasi maslahat menjaga bukti harta). Rasulullah SAW sendiri pernah membeli kuda dari orang Arab dusun tanpa menghadirkan saksi.',
        hint: 'Rasulullah SAW dan para sahabat biasa jual beli di pasar tanpa selalu memanggil dua saksi.',
        examTip: 'Jawaban kurrasah imtihan: «الأمر هنا للإرشاد وليس للوجوب؛ والقرينة الصارفة: فعل النبي صلى الله عليه وسلم والصحابة بالتبايع دون إشهاد، كقصة شراء النبي الفرس من الأعرابي، ولأن المقصود حفظ مصالح العباد الدنيوية ودفع النزاع، فهو إرشاد لما هو أصلح للمتعاقدين».'
      },
      {
        question: "هل يقتضي الأمرُ التكرارَ إذا عُلِّقَ على شرطٍ أو سببٍ يتكرَّر؟",
        questionTranslation: "Apakah amr menuntut pengulangan jika dikaitkan dengan syarat atau sebab yang berulang?",
        options: [
          "نعم، يتكرَّرُ بتكرُّرِ سببِه (ya, berulang mengikuti sebabnya)",
          "لا يتكرَّرُ أبدًا ولو تكرَّرَ السبب (tidak pernah berulang walau sebabnya berulang)",
          "يسقطُ بعد مرةٍ واحدةٍ أبدًا (gugur selamanya setelah sekali)",
          "يُكرَهُ تكرارُه بعد المرةِ الأولى (makruh diulang setelah sekali)"
        ],
        answer: 0,
        explanation: 'Meskipun amr mutlak tidak menuntut tikrar, bila amr dikaitkan pada sebab (mu\'allaq \'ala sabab atau syarth), amr berulang seiring terulangnya sebab tersebut ("kullama takarrara as-sabab takarrara al-musabbab").',
        hint: 'Kapan shalat lima waktu wajib dikerjakan? Setiap kali waktu tergelincirnya matahari masuk.',
        examTip: 'Kaidah ushuliyyah imtihan: «الأمر المعلق على شرط أو سبب يتكرر بتكرره إجماعاً؛ كقوله تعالى: {أَقِمِ الصَّلَاةَ لِدُلُوكِ الشَّمْسِ} وقوله: {وَإِن كُنتُمْ جُنُبًا فَاطَّهَّرُوا}، فالقاعدة: (الحكم يدور مع علته وسببه وجوداً وعدماً، وكلما تكرر السبب تكرر المسبَّب)».'
      },
      {
        question: "ما القاعدةُ التي تُوجِبُ الوسيلةَ التي لا يتمُّ الواجبُ إلا بها؟",
        questionTranslation: "Kaidah apa yang mewajibkan sarana yang tanpanya kewajiban tidak sempurna?",
        options: [
          "ما لا يتمُّ الواجبُ إلا به فهو واجب (sarana kewajiban ikut wajib)",
          "الأصلُ في الأشياءِ الإباحة (hukum asal segala sesuatu adalah mubah)",
          "الضررُ يُزال (kemudharatan wajib dihilangkan)",
          "العادةُ محكَّمة (adat dapat dijadikan pijakan hukum)"
        ],
        answer: 0,
        explanation: 'Jika kewajiban mutlak tidak bisa tercapai kecuali melalui perantara (wasa\'il) yang berada dalam kesanggupan mukallaf (seperti berjalan ke masjid untuk Jum\'atan atau membeli air untuk wudhu), wasilah itu hukumnya ikut menjadi wajib.',
        hint: 'Ingat kaidah مقدمة الواجب (Mukaddimah Wajib).',
        examTip: 'Kaidah tahriri di kurrasah: «قاعدة (ما لا يتم الواجب المطلق إلا به وكان بمقدور المكلف فهو واجب): كالطهارة للصلاة، والسعي إلى الجمعة؛ لأن الأمر بالشيء أمر به وبما لا يتم إلا به من لوازمه ووسائله، وللوسائل أحكام المقاصد».'
      },
      {
        question: "عرِّفِ الأمرَ عند جمهورِ الأصوليين.",
        questionTranslation: "Definisikan amr menurut jumhur ushuliyyin.",
        options: [
          "طلبُ الفعلِ على جهةِ الاستعلاء (tuntutan melakukan perbuatan dari pihak yang lebih tinggi)",
          "طلبُ الكفِّ عن الفعل (tuntutan meninggalkan perbuatan)",
          "الإخبارُ عن أمرٍ واقع (berita tentang suatu kejadian)",
          "الطلبُ من الأدنى إلى الأعلى (permohonan dari bawah ke atas)"
        ],
        answer: 0,
        explanation: `Amr adalah «طلب الفعل على جهة الاستعلاء». Tuntutan meninggalkan adalah nahy; permohonan dari bawah ke atas disebut du'a'.`,
        hint: `Perhatikan arah tuntutannya: dari atas ke bawah, dan yang dituntut adalah mengerjakan.`,
        examTip: `«الأمر: هو طلب الفعل على جهة الاستعلاء بالقول الدال عليه».`
      },
      {
        question: "عرِّفِ النهيَ.",
        questionTranslation: "Definisikan nahy.",
        options: [
          "طلبُ الكفِّ عن الفعلِ على جهةِ الاستعلاء (tuntutan menahan diri dari perbuatan dari pihak yang lebih tinggi)",
          "طلبُ الفعلِ على وجهِ الإلزام (tuntutan melakukan secara wajib)",
          "التخييرُ بين الفعلِ والترك (pilihan antara melakukan dan meninggalkan)",
          "الإخبارُ بوقوعِ الفعل (pemberitahuan bahwa perbuatan terjadi)"
        ],
        answer: 0,
        explanation: `Nahy adalah «طلب الكفّ عن الفعل على جهة الاستعلاء». Pilihan antara melakukan dan meninggalkan adalah ibahah.`,
        hint: `Kebalikan dari amr.`,
        examTip: `«النهي: هو طلب الكفّ عن الفعل على جهة الاستعلاء بصيغة لا تفعل».`
      },
      {
        question: "علامَ يدلُّ النهيُ المطلقُ المجرَّدُ عن القرائنِ عند الجمهور؟",
        questionTranslation: "Apa yang ditunjukkan larangan mutlak tanpa qarinah menurut jumhur?",
        options: [
          "التحريم (haram)",
          "الكراهة (makruh)",
          "الإباحة (mubah)",
          "الإرشاد (sekadar bimbingan)"
        ],
        answer: 0,
        explanation: `Kaidahnya: «الأصل في النهي التحريم». Ia baru dipalingkan ke karahah atau irsyad jika ada qarinah.`,
        hint: `Sejajar dengan kaidah asal amr menunjukkan wajib.`,
        examTip: `«الأصل في النهي أنه للتحريم ما لم تصرفه قرينة، لقوله تعالى: {وَمَا نَهَاكُمْ عَنْهُ فَانتَهُوا}».`
      },
      {
        question: "ما صيغةُ النهيِ في قوله تعالى: {وَلَا تَقْرَبُوا الزِّنَا}؟",
        questionTranslation: "Apa shighat nahy dalam «Janganlah kamu mendekati zina»?",
        options: [
          "المضارعُ المقرونُ بلا الناهية (fi'il mudhari' dengan «la» nahiyah)",
          "فعلُ الأمر (fi'il amr)",
          "اسمُ فعلِ الأمر (isim fi'il amr)",
          "الجملةُ الخبرية (kalimat berita)"
        ],
        answer: 0,
        explanation: `Shighat nahy yang asli adalah «لا تفعل»: «لا» nahiyah yang menjazmkan fi'il mudhari'. «تقربوا» majzum dengan dibuangnya nun.`,
        hint: `Lihat huruf apa yang ada sebelum «تقربوا».`,
        examTip: `«صيغة النهي الصريحة: المضارع المقرون بلا الناهية، نحو: {وَلَا تَقْرَبُوا الزِّنَا}، وهو للتحريم».`
      },
      {
        question: "ما أثرُ النهيِ إذا رجعَ إلى ذاتِ العبادةِ أو ركنِها عند الجمهور؟",
        questionTranslation: "Apa akibat larangan yang kembali ke dzat atau rukun ibadah menurut jumhur?",
        options: [
          "يقتضي فسادَ العبادة (ibadahnya rusak atau batal)",
          "تصحُّ مع الإثم (sah tetapi berdosa)",
          "يقتضي الكراهةَ فقط (hanya makruh)",
          "لا أثرَ له (tidak berpengaruh)"
        ],
        answer: 0,
        explanation: `Kaidah: «النهي يقتضي الفساد» bila larangannya kembali kepada dzat atau rukun perbuatan, seperti shalat wanita haid. Jika larangannya karena perkara di luar ibadah, ibadahnya tetap sah disertai dosa.`,
        hint: `Bedakan larangan yang kembali ke dzat perbuatan dengan larangan karena perkara luar.`,
        examTip: `«النهي إذا رجع إلى ذات المنهي عنه أو ركنه اقتضى الفساد، كصلاة الحائض؛ وإن رجع إلى أمرٍ خارجٍ لم يقتضه».`
      },
      {
        question: "ما حكمُ الصلاةِ في الأرضِ المغصوبةِ عند الجمهور؟",
        questionTranslation: "Apa hukum shalat di tanah hasil ghashab menurut jumhur?",
        options: [
          "صحيحةٌ مع الإثم (sah tetapi berdosa)",
          "باطلة (batal)",
          "صحيحةٌ بلا إثم (sah tanpa dosa)",
          "تجبُ إعادتُها بلا إثم (wajib diulang tanpa dosa)"
        ],
        answer: 0,
        explanation: `Larangan ghashab tidak khusus untuk shalat (amr kharij). Karena itu jumhur menilai shalatnya sah dan menggugurkan kewajiban, tetapi pelakunya berdosa karena ghashab. Madzhab Hanbali dalam riwayat masyhur menilainya tidak sah.`,
        hint: `Apakah larangan ghashab khusus karena shalat, atau berlaku di luar shalat juga?`,
        examTip: `«الصلاة في الأرض المغصوبة صحيحة مع الإثم عند الجمهور؛ لأن النهي لأمرٍ خارجٍ عن الصلاة وهو الغصب، خلافًا للحنابلة».`
      }
    ]
  },
];
