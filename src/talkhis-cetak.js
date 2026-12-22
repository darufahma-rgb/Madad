/* Talqeeh — tampilan cetak talkhis model kitab: sampul gaya kitab Arab, kop & nomor halaman di tiap halaman isi, dan halaman
   ajakan dengan QR ke talqeeh.id. Talkhis Bank Talkhis berwarna; talkhis buatan pengguna hitam putih. Murni teks (tanpa window/React) supaya bisa dites.
   Dipakai Bank Talkhis (modelKitab) dan talkhis buatan pengguna (modelPengguna: AI Partner, Kurasah, Kanvas) lewat talkhisDocHtml (src/talkhis-doc.js) & baganDocHtml (src/bagan-doc.js). */
import { bacaKiri, esc, norm } from './talkhis-doc.js';
import { qrSvg } from './qr-tautan.js';
import { t } from './i18n.js';

/* Talkhis dipecah per bab (judul "## ") untuk disalin ke AI Partner. Bab yang melebihi `maks` huruf dipecah lagi di batas
   pembahasan ("### "), supaya muat di batas materi akun gratis (25.000 huruf). Hasil: [{ judul, teks }]. */
export const babTalkhis = (md, maks = 24000) => String(md || '').split(/^(?=## )/m).filter(b => b.trim()).flatMap(b => {
  const judul = (b.match(/^## (.+)$/m)?.[1] || '').replace(/[﴿﴾*]/g, '').trim();
  const bagian = [];
  for (const p of b.split(/^(?=### )/m)) {
    const i = bagian.length - 1;
    if (i >= 0 && bagian[i].length + p.length <= maks) bagian[i] += p;
    else bagian.push(p);
  }
  return bagian.map((teks, i) => ({ judul: bagian.length > 1 ? `${judul} (${i + 1}/${bagian.length})` : judul, teks: teks.trim() }));
});

// Bab yang layak dipelajari sendiri: bukan kunci jawaban dan bukan potongan pendek.
export const babDipelajari = ({ judul, teks }) => teks.length >= 600 && !norm(judul).includes('مفتاح');

/* ── Ornamen: digambar dari geometri bintang delapan (khatam). Satuan 0,1 mm, kertas 2100 × 2970. ── */
const G = '#111', K = '#fff';
const r1 = (n) => Math.round(n * 10) / 10;
const poli = (p, a) => `<path d="M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z" ${a}/>`;
const bintang = (cx, cy, R, n, dalam, putar = 0) => Array.from({ length: n * 2 }, (_, i) => {
  const a = putar + (i * Math.PI) / n, r = i % 2 ? R * dalam : R;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
const khatam = (x, y, R) => poli(bintang(x, y, R, 8, 0.7654), `fill="${K}" stroke="${G}" stroke-width="5"`)
  + poli(bintang(x, y, R * 0.58, 8, 0.5, Math.PI / 8), `fill="${G}"`) + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(R * 0.13)}" fill="${K}"/>`;
const wajik = (x, y, a) => poli([[x, y - a], [x + a, y], [x, y + a], [x - a, y]], `fill="${G}"`);
const medali = (x, y, R) => {
  let s = '';
  for (let i = 0; i < 16; i++) {
    s += `<g transform="translate(${x} ${y}) rotate(${i * 22.5})"><path d="M0 ${-R * .52}C${R * .2} ${-R * .68} ${R * .15} ${-R * .86} 0 ${-R}C${-R * .15} ${-R * .86} ${-R * .2} ${-R * .68} 0 ${-R * .52}Z" fill="${i % 2 ? K : G}" stroke="${G}" stroke-width="5"/></g>`;
  }
  return `${s}<circle cx="${x}" cy="${y}" r="242" fill="${K}" stroke="${G}" stroke-width="12"/>`;
};
const bingkai = () => {
  const x0 = 75, y0 = 75, W = 1950, H = 2820, nx = 17, ny = 25, t = 112;
  const px = (i) => x0 + t / 2 + (i * (W - t)) / nx, py = (j) => y0 + t / 2 + (j * (H - t)) / ny;
  const pos = [];
  for (let i = 0; i <= nx; i++) pos.push([px(i), py(0), 'h', i < nx], [px(i), py(ny), 'h', i < nx]);
  for (let j = 1; j < ny; j++) pos.push([px(0), py(j), 'v'], [px(nx), py(j), 'v']);
  const kotak = (d) => `<rect x="${x0 + d}" y="${y0 + d}" width="${W - 2 * d}" height="${H - 2 * d}" fill="${K}" stroke="${G}" stroke-width="9"/>`;
  let s = `<rect width="2100" height="2970" fill="${K}"/>${kotak(-14)}${kotak(t + 14)}`;
  const dx = (W - t) / nx / 2, dy = (H - t) / ny / 2;
  for (const [x, y, arah, lanjut] of pos) {
    if (arah === 'v') s += wajik(x - 38, y + dy, 13) + wajik(x + 38, y + dy, 13);
    else if (lanjut) s += wajik(x + dx, y - 38, 13) + wajik(x + dx, y + 38, 13);
  }
  for (const x of [px(0), px(nx)]) s += wajik(x - 38, py(0) + dy, 13) + wajik(x + 38, py(0) + dy, 13);
  for (const [x, y] of pos) s += khatam(x, y, 47);
  const a = 226, c = 300, R = 2100 - a, B = 2970 - a;
  for (const [x, y, sx, sy] of [[a, a, 1, 1], [R, a, -1, 1], [a, B, 1, -1], [R, B, -1, -1]]) {
    const q = (u, v) => [x + sx * u, y + sy * v];
    s += poli([q(0, 0), q(c, 0), q(0, c)], `fill="${K}" stroke="${G}" stroke-width="7"`);
    for (const [u, v, r] of [[84, 84, 66], [205, 44, 30], [44, 205, 30]]) s += khatam(...q(u, v), r);
    for (const [u, v] of [[258, 22], [22, 258], [150, 112], [112, 150]]) s += wajik(...q(u, v), 11);
  }
  const garis = (g, w) => {
    const l = a + g, k = c + 26 - g * .4;
    return poli([[l + k, l], [2100 - l - k, l], [2100 - l, l + k], [2100 - l, 2970 - l - k], [2100 - l - k, 2970 - l], [l + k, 2970 - l], [l, 2970 - l - k], [l, l + k]], `fill="none" stroke="${G}" stroke-width="${w}"`);
  };
  return s + garis(0, 5) + garis(24, 10);
};
const plakat = (cy, w, h, isi, garis, tebal) => {
  const l = 1050 - w / 2, r = 1050 + w / 2, t = cy - h / 2, b = cy + h / 2, n = Math.min(62, h * .2);
  return `<path d="M${l + n} ${t}H${r - n}A${n} ${n} 0 0 0 ${r} ${t + n}V${b - n}A${n} ${n} 0 0 0 ${r - n} ${b}H${l + n}A${n} ${n} 0 0 0 ${l} ${b - n}V${t + n}A${n} ${n} 0 0 0 ${l + n} ${t}Z" fill="${isi}" stroke="${garis}" stroke-width="${tebal}"/>`;
};
const svg = (isi) => `<svg class="ck-o" viewBox="0 0 2100 2970" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${isi}</svg>`;

// QR ke https://talqeeh.id (tingkat koreksi Q).
export const QR_TALQEEH = '<svg viewBox="0 0 29 29" xmlns="http://www.w3.org/2000/svg"><path stroke="#111" d="M2 2.5h7m1 0h1m1 0h5m3 0h7m-25 1h1m5 0h1m1 0h2m4 0h1m1 0h1m1 0h1m5 0h1m-25 1h1m1 0h3m1 0h1m2 0h1m5 0h1m2 0h1m1 0h3m1 0h1m-25 1h1m1 0h3m1 0h1m3 0h2m2 0h3m1 0h1m1 0h3m1 0h1m-25 1h1m1 0h3m1 0h1m3 0h1m1 0h1m3 0h1m1 0h1m1 0h3m1 0h1m-25 1h1m5 0h1m4 0h1m6 0h1m5 0h1m-25 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-15 1h2m3 0h2m-16 1h1m4 0h5m6 0h1m5 0h2m-25 1h2m2 0h2m2 0h9m2 0h5m-24 1h1m1 0h1m1 0h1m1 0h1m2 0h1m1 0h5m2 0h1m2 0h1m1 0h2m-22 1h2m2 0h1m1 0h2m1 0h2m3 0h3m1 0h1m2 0h1m-25 1h2m1 0h2m1 0h3m1 0h2m1 0h1m2 0h1m1 0h1m5 0h1m-25 1h1m1 0h4m3 0h3m3 0h2m2 0h1m3 0h1m-24 1h1m3 0h3m1 0h1m3 0h1m1 0h4m1 0h3m1 0h2m-25 1h1m1 0h1m1 0h1m4 0h1m1 0h1m2 0h1m3 0h2m1 0h2m1 0h1m-25 1h1m2 0h1m2 0h6m1 0h8m1 0h1m-15 1h4m4 0h1m3 0h1m-21 1h7m1 0h2m2 0h2m2 0h1m1 0h1m1 0h1m3 0h1m-25 1h1m5 0h1m2 0h1m1 0h1m1 0h4m3 0h1m-21 1h1m1 0h3m1 0h1m5 0h2m1 0h6m1 0h1m1 0h1m-25 1h1m1 0h3m1 0h1m3 0h1m4 0h4m4 0h2m-25 1h1m1 0h3m1 0h1m5 0h2m3 0h1m3 0h2m1 0h1m-25 1h1m5 0h1m1 0h2m1 0h2m1 0h1m1 0h1m1 0h3m3 0h1m-25 1h7m3 0h1m1 0h2m2 0h1m1 0h1m2 0h1m2 0h1"/></svg>';

/* ── Data sampul ──
   Nama Arab berharakat & penyusun, dibaca dari halaman judul kitab aslinya. Talkhis baru tanpa entri di sini memakai kolom
   kitab, tingkat, dan fakultas dari Bank Talkhis. */
const SAMPUL = {
  'adab-jahili': { maddah: 'تَارِيخُ الْأَدَبِ الْعَرَبِيِّ', anak: 'فِي الْعَصْرِ الْجَاهِلِيِّ', ukuran: 54, kuliah: 'قطاع اللغة العربية · قسم الأدب والنقد', kop: 'تاريخ الأدب العربي في العصر الجاهلي',
    kitab: 'فِي الْأَدَبِ الْجَاهِلِيِّ', ket: ['إعداد أ.د/ زكريا عبد المجيد النوتي', 'و أ.د/ محمد عبد الرحمن عبد الظاهر'] },
  'lughah-arabiyah-nahwu-sharaf': { maddah: 'اللُّغَةُ الْعَرَبِيَّةُ', anak: 'النَّحْوُ وَالصَّرْفُ', ukuran: 58, kuliah: 'كلية أصول الدين وما يعادلها', kop: 'اللغة العربية (النحو والصرف)',
    ket: ['إعداد أ.د/ الحسيني محمد القهوجي، و أ.د/ محمد أحمد المليجي', 'و أ.د/ علي محمد فاخر، و أ.د/ السعيد عبد العظيم نصر', 'قطاع كليات اللغة العربية'] },
  'mawaris-washaya': { maddah: 'الْمَوَارِيثُ وَالْوَصَايَا', anak: 'الْأَحْوَالُ الشَّخْصِيَّةُ', ukuran: 56, kuliah: 'كلية الشريعة', kop: 'المواريث والوصايا',
    kitab: 'بُحُوثٌ فِي الْمَوَارِيثِ وَالْوَصَايَا', ket: ['أ.د/ رمضان عبد الله الصاوي'] },
  'nuzhum-islamiyah': { maddah: 'النُّظُمُ الْإِسْلَامِيَّةُ', ukuran: 64, kuliah: 'كليات أصول الدين والكليات المناظرة', kop: 'النظم الإسلامية',
    kitab: 'الْمَدْخَلِ إِلَى دِرَاسَةِ النُّظُمِ الْإِسْلَامِيَّةِ', ket: ['قسم الدعوة والثقافة الإسلامية', 'كلية أصول الدين بالقاهرة'] },
  'tarikh-sunnah': { maddah: 'تَارِيخُ السُّنَّةِ', ukuran: 72, kuliah: 'كلية أصول الدين', kop: 'تاريخ السنة',
    kitab: 'نَظَرَاتٍ فِي تَارِيخِ السُّنَّةِ', ket: ['أ.د/ توفيق أحمد سالمان', 'كلية أصول الدين والدعوة بالمنوفية'] },
  'fiqh-ibadat': { maddah: 'فِقْهُ الْعِبَادَاتِ', ukuran: 68, kuliah: 'كلية أصول الدين وما يناظرها', kop: 'فقه العبادات',
    ket: ['د/ ممدوح عبد الرحمن عبد الرحيم علي فرحات', 'قطاع الشريعة · طبعة ١٤٤١هـ–٢٠١٩م'] },
  'fiqh-ibadat-banat': { maddah: 'فِقْهُ الْعِبَادَاتِ', ukuran: 68, kuliah: 'أصول الدين · بنات', kop: 'فقه العبادات (بنات)',
    ket: ['إعداد أ.د/ ممدوح عبد الرحمن عبد الرحيم', 'و أ.د/ حسن عبد الفتاح السيد'] },
  'ulum-quran': { maddah: 'عُلُومُ الْقُرْآنِ', ukuran: 68, kuliah: 'كلية أصول الدين وما يناظرها', kop: 'علوم القرآن',
    kitab: 'الْبَيَانِ فِي عُلُومِ الْقُرْآنِ', ket: ['لجنة من قسم التفسير وعلوم القرآن', 'إشراف أ.د/ عبد الوهاب محمد سليم'] },
  'tarikh-tasyri': { maddah: 'تَارِيخُ التَّشْرِيعِ الْإِسْلَامِيِّ', ukuran: 54, kuliah: 'كلية الشريعة والقانون والشعب المناظرة', kop: 'تاريخ التشريع الإسلامي',
    kitab: 'التَّشْرِيعِ الْإِسْلَامِيِّ بَيْنَ النَّظَرِيَّةِ وَالتَّطْبِيقِ', ket: ['أ.د/ أحمد محمد لطفي'] },
  'fiqh-syafii': { maddah: 'الْفِقْهُ الشَّافِعِيُّ', ukuran: 64, kuliah: 'كلية الدراسات الإسلامية والعربية للبنين بالقاهرة', kop: 'الفقه الشافعي',
    kitab: 'عُمْدَةِ السَّالِكِ وَعُدَّةِ النَّاسِكِ', ket: ['لابن النقيب المصري (ت ٧٦٩هـ)', 'بتعليق أ.د/ علي محمد علي مهدي عثمان'] },
  'tafsir-ayat-ahkam': { maddah: 'تَفْسِيرُ آيَاتِ الْأَحْكَامِ', ukuran: 58, kuliah: 'كليات الشريعة والشعب المناظرة', kop: 'تفسير آيات الأحكام',
    kitab: 'أَحْكَامِ الْقُرْآنِ لِلْجَصَّاصِ', ket: ['تعليق: قسم التفسير وأ.د/ رفعت فوزي القيعي'] },
  'tafsir-ayat-ahkam-1': { maddah: 'تَفْسِيرُ آيَاتِ الْأَحْكَامِ', ukuran: 58, kuliah: 'كلية الشريعة · شعبة الشريعة الإسلامية', kop: 'تفسير آيات الأحكام',
    kitab: 'أَحْكَامِ الْقُرْآنِ لِابْنِ الْفَرَسِ', ket: ['حققه أ.د/ زكي صبري محمد عبد الله', 'و أ.م.د/ أمل محمد عبد الفراج علي راشد'] },
  'ulum-hadis': { maddah: 'عُلُومُ الْحَدِيثِ', ukuran: 68, kuliah: 'كلية الشريعة', kop: 'علوم الحديث',
    kitab: 'تَدْرِيبِ الرَّاوِي لِلسُّيُوطِيِّ', ket: ['الجزء الأول · تحقيق وتعليق', 'أ.د/ الخشوعي الخشوعي محمد الخشوعي'] },
  'qadhaya-muamalat': { maddah: 'قَضَايَا الْمُعَامَلَاتِ الْمَالِيَّةِ الْمُعَاصِرَةِ', ukuran: 42, kuliah: 'شعبة الشريعة الإسلامية', kop: 'قضايا المعاملات المالية المعاصرة',
    ket: ['إعداد أ.د/ شفيقة الشهاوي رضوان وآخرين', 'قسم الفقه المقارن'] },
  'syubuhat-hadis': { maddah: 'شُبُهَاتٌ حَوْلَ الْحَدِيثِ', ukuran: 58, kuliah: 'كلية أصول الدين', kop: 'شبهات حول الحديث',
    kitab: 'دِفَاعٍ عَنِ السُّنَّةِ', ket: ['للدكتور/ محمد محمد أبو شهبة (ت ١٤٠٣هـ) · الجزء الأول', 'إعداد أ.د/ محمد نصر الدسوقي اللبان وآخرين'] },
  'falsafah-ammah': { maddah: 'الْفَلْسَفَةُ الْعَامَّةُ', ukuran: 64, kuliah: 'كلية أصول الدين', kop: 'الفلسفة العامة',
    kitab: 'مَعَ الْفَلْسَفَةِ الْعَامَّةِ', ket: ['أ.د/ محمود حمدي زقزوق', 'و أ.د/ جمال الدين حسين عفيفي'] },
  'bahasa-inggris-syariah': { maddah: 'اللُّغَةُ الْإِنْجِلِيزِيَّةُ', ukuran: 60, kuliah: 'كلية الشريعة', kop: 'اللغة الإنجليزية',
    kitab: 'English Course I', ket: ['For Al-Azhar University Students', 'Dr. Amr Abdelaty Saleh'] },
  'qaah-bahts': { maddah: 'قَاعَةُ الْبَحْثِ', ukuran: 72, kuliah: 'كلية اللغة العربية · بنات', kop: 'قاعة البحث (بنات)',
    kitab: 'الْبَحْثِ الْأَدَبِيِّ: تَطَوُّرِهِ وَمُقَوِّمَاتِهِ', ket: ['أ.د. أحمد محمد علي حنطور', 'قسم الأدب والنقد'] },
  'fan-maqal': { maddah: 'فَنُّ الْمَقَالِ', ukuran: 72, kuliah: 'كلية اللغة العربية · بنات', kop: 'فن المقال (بنات)',
    kitab: 'فَنِّ الْمَقَالِ فِي الْأَدَبِ الْمِصْرِيِّ الْحَدِيثِ', ket: ['أ.د. أحمد محمد علي حنطور', 'قسم الأدب والنقد'] },
  'adab-syariah-4': { maddah: 'الْأَدَبُ', ukuran: 84, kuliah: 'الشريعة · بنات', kop: 'الأدب (بنات)',
    ket: ['تأليف قسم الأدب والنقد', 'جامعة الأزهر · قطاع اللغة العربية'] },
  'balaghah-syariah-4': { maddah: 'الْبَلَاغَةُ', ukuran: 84, kuliah: 'الشريعة · بنات', kop: 'البلاغة (بنات)',
    kitab: 'عِلْمَيِ الْبَيَانِ وَالْبَدِيعِ', ket: ['إعداد كليات اللغة العربية: إيتاي البارود وجرجا وبنات القاهرة', 'مراجعة أ.د/ محمد عبد المنعم متولي وأ.د/ أحمد سعد ناجي'] },
  'qawaid-fiqhiyah-syariah-4': { maddah: 'الْقَوَاعِدُ الْفِقْهِيَّةُ', ukuran: 64, kuliah: 'الشريعة · بنات', kop: 'القواعد الفقهية (بنات)',
    kitab: 'مُحَاضَرَاتٍ فِي قَوَاعِدِ الْفِقْهِ الْكُلِّيَّةِ', ket: ['أ.د. نجاة السيد داود', 'قسم الفقه العام'] },
  'qawaid-kulliyah-dirasat': { maddah: 'قَوَاعِدُ الْفِقْهِ الْكُلِّيَّةُ', ukuran: 58, kuliah: 'كلية الدراسات الإسلامية والعربية بنات · القاهرة', kop: 'قواعد الفقه الكلية (بنات)',
    plakat: 'الْفَصْلُ الدِّرَاسِيُّ الْأَوَّلُ',
    bawah: '<span style="font-size:22px">مُلَخَّصٌ مِنْ مَلْزَمَةِ الْمُحَاضَرَاتِ</span><br><b style="font-size:25px">د/ شيماء الشقيري · د/ هالة</b><br>إعداد الملزمة: الطالبة بسملة محمد<br>العام الجامعي ٢٠٢٦–٢٠٢٧م' },
  'dakhil-tafsir-3': { maddah: 'الدَّخِيلُ فِي التَّفْسِيرِ', ukuran: 64, kuliah: 'كلية أصول الدين · قسم التفسير وما يناظره', kop: 'الدخيل في التفسير',
    ket: ['الفصل الدراسي الأول', 'مع امتحان يناير ٢٠٢٦م وإجابته'] },
  'milal-nihal-3': { maddah: 'الْمِلَلُ وَالنِّحَلُ', anak: 'الْيَهُودِيَّةُ وَالنَّصْرَانِيَّةُ', ukuran: 58, kuliah: 'كلية أصول الدين · شعبة العقيدة والفلسفة', kop: 'الملل والنحل',
    kitab: 'دُرُوسٍ فِي الدِّيَانَاتِ السَّمَاوِيَّةِ', ket: ['فضيلة الشيخ/ محمد أبو زهرة', 'و أ.د/ عوض الله جاد حجازي'] },
  'manhaj-dakwah-3': { maddah: 'مَنَاهِجُ الدَّعْوَةِ', anak: 'الْإِسْلَامِيَّةِ', ukuran: 60, kuliah: 'شعبة الشريعة الإسلامية', kop: 'مناهج الدعوة الإسلامية',
    ket: ['أ.د/ عبد الباسط السيد مرسي', 'كلية أصول الدين والدعوة بالزقازيق'] },
  'tafsir-ahkam-arabi-3': { maddah: 'تَفْسِيرُ آيَاتِ الْأَحْكَامِ', anak: 'الْحَجُّ · النُّورُ · الْأَحْزَابُ', ukuran: 58, kuliah: 'شعبة الشريعة الإسلامية', kop: 'تفسير آيات الأحكام',
    kitab: 'أَحْكَامِ الْقُرْآنِ لِلْقَاضِي ابْنِ الْعَرَبِيِّ', ket: ['تعليق أ.د/ عرفات محمد عثمان', 'أستاذ التفسير وعلوم القرآن'] },
  'adab-syariah-3': { maddah: 'الْأَدَبُ', anak: 'أَجْنَاسُهُ وَمَصَادِرُهُ', ukuran: 72, kuliah: 'شعبة الشريعة الإسلامية', kop: 'الأدب: أجناسه ومصادره',
    kitab: 'مَبَاحِثَ فِي أَجْنَاسِ الْأَدَبِ الْعَرَبِيِّ وَمَصَادِرِهِ', ket: ['تأليف قسم الأدب والنقد بكلية اللغة العربية بالزقازيق', 'وكلية الدراسات الإسلامية والعربية للبنات ببني سويف'] },
  'ahwal-mawaris-3': { maddah: 'الْأَحْوَالُ الشَّخْصِيَّةُ', anak: 'الْمَوَارِيثُ وَالْوَصَايَا', ukuran: 56, kuliah: 'شعبة الشريعة الإسلامية', kop: 'الأحوال الشخصية: المواريث والوصايا',
    kitab: 'الْهِدَايَةِ فِي أَحْكَامِ الْمَوَارِيثِ وَالْوَصَايَا', ket: ['د/ محمود محمد الشاعر', 'قسم الفقه · كلية الشريعة والقانون بطنطا'] },
  'tarikh-sunnah-1': { maddah: 'تَارِيخُ السُّنَّةِ', anak: 'الْحَدِيثُ وَالْمُحَدِّثُونَ', ukuran: 70, kuliah: 'كلية أصول الدين', kop: 'تاريخ السنة',
    kitab: 'إِيضَاحِ الْمَكْنُونِ فِي تَيْسِيرِ كِتَابِ الْحَدِيثِ وَالْمُحَدِّثُونَ', ket: ['أ.د/ مصطفى حسن حسين أبو الخير', 'و أ.د/ أسامة إبراهيم محمد مهدي'] },
  'tarikh-hadharah-1': { maddah: 'التَّارِيخُ وَالْحَضَارَةُ', anak: 'تَارِيخُ الْعَرَبِ قَبْلَ الْإِسْلَامِ', ukuran: 62, kuliah: 'كلية اللغة العربية', kop: 'التاريخ والحضارة',
    kitab: 'دِرَاسَاتٍ فِي تَارِيخِ الْعَرَبِ قَبْلَ الْإِسْلَامِ', ket: ['د/ ياسر حنفي محمود عبد العال', 'قسم التاريخ والحضارة · كلية اللغة العربية بالقاهرة'] },
  'ilmu-lughah-1': { maddah: 'عِلْمُ اللُّغَةِ', ukuran: 76, kuliah: 'كلية اللغة العربية', kop: 'علم اللغة',
    kitab: 'عِلْمِ اللُّغَةِ: أُصُولِهِ وَقَضَايَاهُ', ket: ['أ.د/ عبد المنعم عبد الله حسن', 'قسم أصول اللغة · كلية اللغة العربية بالمنصورة'] },
  'arudh-qafiyah-1': { maddah: 'الْعَرُوضُ وَالْقَافِيَةُ', ukuran: 66, kuliah: 'كلية اللغة العربية', kop: 'العروض والقافية',
    kitab: 'تَقْرِيبِ الْعَرُوضِ وَالْقَافِيَةِ', ket: ['أ.د/ أحمد عيد عبد الفتاح حسن', 'مراجعة أ.د/ فتحي أحمد عبد العال'] },
  'tarikh-adab-abbasi-3': { maddah: 'تَارِيخُ الْأَدَبِ', anak: 'فِي الْعَصْرِ الْعَبَّاسِيِّ', ukuran: 62, kuliah: 'كليات اللغة العربية والشعب المناظرة لها', kop: 'تاريخ الأدب في العصر العباسي',
    ket: ['إعداد أ.د/ الريدي عبد الحفيظ عبد الرحمن', 'و أ.د/ ياسر السيد عبد العال البنا', 'قسم الأدب والنقد'] },
  'adab-andalusi-3': { maddah: 'الْأَدَبُ الْأَنْدَلُسِيُّ', anak: 'وَنُصُوصُهُ', ukuran: 62, kuliah: 'قطاع اللغة العربية · قسم الأدب والنقد', kop: 'الأدب الأندلسي ونصوصه',
    ket: ['إعداد أ.د/ السيد إبراهيم الدد وآخرين', 'مراجعة أ.د/ حسني محمد حسن عازل'] },
  'nusus-abbasi-3': { maddah: 'فِي النَّصِّ الْأَدَبِيِّ', anak: 'الْعَبَّاسِيُّ وَالْمَمْلُوكِيُّ', ukuran: 62, kuliah: 'قطاع اللغة العربية · قسم الأدب والنقد', kop: 'في النص الأدبي: العباسي والمملوكي',
    ket: ['إعداد أ.د/ زكريا عبد المجيد النوتي', 'و أ.د/ مصطفى محمد رزق السواحلي'] },
  'nahwu-sharaf-syariah': { maddah: 'النَّحْوُ وَالتَّصْرِيفُ', ukuran: 64, kuliah: 'قسم الشريعة الإسلامية', kop: 'النحو والتصريف',
    kitab: 'الْجَامِعِ فِي النَّحْوِ وَالتَّصْرِيفِ', ket: ['أ.د. سعد منصور عرفة', 'و أ.د. محمد عبد الله سعادة'] },
  // Ma'had (I'dadi/Tsanawi): kelasnya ditulis di sini, menggantikan "الفرقة" milik kuliah.
  'mantiq-tsanawi-1': { maddah: 'عِلْمُ الْمَنْطِقِ', ukuran: 72, tingkat: 'الْأَوَّلُ الثَّانَوِيُّ', kuliah: 'المعاهد الأزهرية · المرحلة الثانوية', kop: 'علم المنطق',
    kitab: 'تَيْسِيرِ شَرْحِ الْمَلَّوِي عَلَى السُّلَّمِ', ket: ['لجنة إعداد وتطوير المناهج بالأزهر الشريف'] },
  'tauhid-tsanawi-1': { maddah: 'عِلْمُ التَّوْحِيدِ', ukuran: 72, tingkat: 'الْأَوَّلُ الثَّانَوِيُّ', kuliah: 'المعاهد الأزهرية · المرحلة الثانوية', kop: 'علم التوحيد',
    kitab: 'تَيْسِيرِ شَرْحِ جَوْهَرَةِ التَّوْحِيدِ', ket: ['للشيخ إبراهيم البيجوري', 'لجنة إعداد وتطوير المناهج بالأزهر الشريف'] },
  'nahwu-tsanawi-1': { maddah: 'عِلْمُ النَّحْوِ', ukuran: 72, tingkat: 'الْأَوَّلُ الثَّانَوِيُّ', kuliah: 'المعاهد الأزهرية · المرحلة الثانوية', kop: 'علم النحو',
    kitab: 'شَرْحِ ابْنِ عَقِيلٍ عَلَى أَلْفِيَّةِ ابْنِ مَالِكٍ', ket: ['لجنة إعداد وتطوير المناهج بالأزهر الشريف'] },
};
/* Jumlah halaman PDF [lengkap, bagan], termasuk sampul & halaman ajakan; dihitung dari hasil cetak A4. Bisa beda sedikit
   antarperamban, jadi ditampilkan dengan ±. Talkhis tanpa angka di sini tidak menampilkan jumlah halaman. */
const HALAMAN_PDF = {
  'lughah-arabiyah-nahwu-sharaf': [148, 56], 'mawaris-washaya': [126, 57], 'nuzhum-islamiyah': [122, 53], 'adab-jahili': [95, 47],
  'tarikh-tasyri': [88, 43], 'tafsir-ayat-ahkam': [84, 57], 'fiqh-syafii': [69, 41], 'fiqh-ibadat': [60, 31],
  'ulum-quran': [54, 28], 'fiqh-ibadat-banat': [55, 33], 'tarikh-sunnah': [42, 24],
  'ulum-hadis': [147, 46], 'qadhaya-muamalat': [65, 30], 'tafsir-ayat-ahkam-1': [135, 59],
  'syubuhat-hadis': [90, 39], 'falsafah-ammah': [101, 47], 'bahasa-inggris-syariah': [130, 54],
  'mantiq-tsanawi-1': [37, 14], 'tauhid-tsanawi-1': [52, 21], 'nahwu-tsanawi-1': [103, 28],
  'qaah-bahts': [40, 19], 'fan-maqal': [31, 12], 'adab-syariah-4': [46, 19],
  'nahwu-sharaf-syariah': [66, 26], 'balaghah-syariah-4': [40, 18], 'qawaid-fiqhiyah-syariah-4': [59, 22],
  'ilmu-lughah-1': [44, 14], 'arudh-qafiyah-1': [60, 14], 'qawaid-kulliyah-dirasat': [85, 42], 'dakhil-tafsir-3': [97, 49], 'milal-nihal-3': [134, 62],
  'tafsir-ahkam-arabi-3': [179, 106], 'ahwal-mawaris-3': [137, 62], 'adab-syariah-3': [76, 42], 'manhaj-dakwah-3': [73, 38],
  'tarikh-sunnah-1': [107, 58], 'tarikh-hadharah-1': [142, 72],
  'tarikh-adab-abbasi-3': [113, 47], 'adab-andalusi-3': [129, 54], 'nusus-abbasi-3': [122, 47],
};
export const halamanPdf = (slug) => (Object.hasOwn(HALAMAN_PDF, slug) ? HALAMAN_PDF[slug] : null);
const TINGKAT = ['', 'الْفِرْقَةُ الْأُولَى', 'الْفِرْقَةُ الثَّانِيَةُ', 'الْفِرْقَةُ الثَّالِثَةُ', 'الْفِرْقَةُ الرَّابِعَةُ', 'الْفِرْقَةُ الْخَامِسَةُ', 'الْفِرْقَةُ السَّادِسَةُ'];
const KULIAH = { ushuluddin: 'كلية أصول الدين', syariah: 'كلية الشريعة', lughah: 'كلية اللغة العربية', dirasat: 'كلية الدراسات الإسلامية', dakwah: 'كلية الدعوة الإسلامية', mahad: 'المعاهد الأزهرية' };
const KELAS_MAHAD = ['', 'الْأَوَّلُ الْإِعْدَادِيُّ', 'الثَّانِي الْإِعْدَادِيُّ', 'الثَّالِثُ الْإِعْدَادِيُّ', 'الْأَوَّلُ الثَّانَوِيُّ', 'الثَّانِي الثَّانَوِيُّ', 'الثَّالِثُ الثَّانَوِيُّ'];
const tanpaHarakat = (s) => s.replace(/[ً-ْ]/g, '');
const arab = (s) => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

const ukuranNama = (s) => { const n = tanpaHarakat(s).length; return n <= 18 ? 58 : n <= 32 ? 42 : n <= 60 ? 32 : 24; };

/* Talkhis buatan pengguna: hanya judul materinya yang diketahui (sering nama berkas), jadi dirapikan dulu. */
export const judulMateri = (title) => {
  const s = String(title || '').replace(/^\s*(?:talkhis|talkhisan|تلخيص)\s*[—:-]\s*/i, '').replace(/\.(pdf|docx?|pptx?|txt|jpe?g|png)\s*$/i, '')
    .replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > 90 ? `${s.slice(0, 89).trim()}…` : s || 'تلخيص';
};

export const dataSampul = (item = {}) => {
  const s = SAMPUL[item.slug];
  // Talkhis tanpa entri: judul dari kolom kitab; huruf mengecil untuk nama panjang supaya muat di plakat.
  const nama = item.kitab || item.maddah || '';
  return {
    ...(s || { maddah: nama, kop: nama, kuliah: KULIAH[item.fakultas] || '', ukuran: ukuranNama(nama) }),
    tingkat: s?.tingkat || (item.fakultas === 'mahad' ? KELAS_MAHAD : TINGKAT)[item.tingkat] || '', tahun: item.tahun ? `${arab(item.tahun).replace('/', '–')}م` : '',
  };
};

// Letak tulisan (mm dari atas) mengikuti plakat di gambar sampul.
const baris = (top, gaya, isi) => `<div class="ck-x" style="top:${top}mm;${gaya}">${isi}</div>`;
const sampulHtml = (d, { logo, bagan }) => `<section class="ck-hal ck-sampul">${svg(bingkai() + medali(1050, 600, 335)
  + plakat(1310, 1450, 440, G, G, 4) + plakat(1310, 1400, 390, 'none', K, 7) + khatam(325, 1310, 74) + khatam(1775, 1310, 74)
  + (d.tingkat || d.plakat ? plakat(1690, 860, 210, K, G, 9) + khatam(560, 1690, 44) + khatam(1540, 1690, 44) : '')
  + `<path d="M640 1985H950M1150 1985H1460" stroke="${G}" stroke-width="6"/>` + khatam(1050, 1985, 42) + wajik(985, 1985, 12) + wajik(1115, 1985, 12)
  + plakat(2590, 700, 180, K, G, 10))}
<img class="ck-logo" src="${esc(logo)}" alt="Talqeeh">
${baris(101.5, 'font-size:27px;font-weight:700', bagan ? 'تَلْخِيصٌ مُشَجَّرٌ لِمَادَّةِ' : 'تَلْخِيصُ مَادَّةِ')}
${baris(133, `left:40mm;right:40mm;unicode-bidi:plaintext;font-size:${d.ukuran}px;font-weight:700;line-height:1.4;color:#fff`, esc(d.maddah) + (d.anak ? `<div style="font-size:33px;line-height:1.3">${esc(d.anak)}</div>` : ''))}
${d.tingkat ? baris(170.6, 'font-size:37px;font-weight:700', d.tingkat) : d.plakat ? baris(170.6, 'font-size:24px;font-weight:700', d.plakat) : ''}
${baris(187, 'font-size:23px', esc(d.kuliah))}
${baris(224.5, 'font-size:18.5px;line-height:1.75', d.bawah ?? [d.kitab ? `<span style="font-size:22px">مُلَخَّصٌ مِنْ كِتَابِ</span><br><b style="font-size:27px">${esc(d.kitab)}</b>` : '<span style="font-size:22px">مُلَخَّصٌ مِنَ الْكِتَابِ الْمُقَرَّرِ</span>', ...(d.ket?.length ? [...d.ket.slice(0, -1), [d.ket[d.ket.length - 1], d.tahun].filter(Boolean).join(' · ')] : [d.tahun && `العام الجامعي ${d.tahun}`]).map(x => esc(x || ''))].filter(Boolean).join('<br>'))}
<a class="ck-x" href="https://talqeeh.id" style="top:258.8mm;direction:ltr;font-family:D,system-ui,sans-serif;font-weight:700;font-size:24px;line-height:1.2">Talqeeh<span style="display:block;font-size:16px;margin-top:2px">${esc(d.kredit)}</span></a></section>`;

// `tautan` (Bank Talkhis) = halaman talkhis yang sama di situs, supaya pembaca PDF bisa lanjut belajar dari bab yang dibacanya.
const ajakanHtml = ({ logo, teks, tautan }) => `<section class="ck-hal ck-ajakan">${svg(bingkai())}<div class="ck-p">
<img src="${esc(logo)}" alt="Talqeeh" style="height:32mm;margin-top:6mm">
<div><div style="font:700 25px 'Noto Naskh Arabic',serif;direction:rtl">بَارَكَ اللهُ فِي دِرَاسَتِكُمْ</div>
<h2 style="font-size:28px;line-height:1.3;margin:10px auto 12px;max-width:120mm;text-wrap:balance">${esc(teks.judul)}</h2>
<p style="font-size:15.5px;line-height:1.65;margin:0 auto;max-width:118mm;text-align:center">${esc(teks.isi)}</p>
<div style="width:52mm;margin:22px auto 6px">${(tautan && qrSvg(`https://${tautan}`)) || QR_TALQEEH}</div>
<a href="https://${esc(tautan || 'talqeeh.id')}" style="font-size:${tautan ? 17 : 22}px;font-weight:700">${esc(tautan || 'talqeeh.id')}</a></div>
<div style="font-size:13px;line-height:1.6;margin-bottom:6mm;max-width:96mm;text-wrap:balance">${esc(teks.lain)}</div></div></section>`;

const cssStr = (s) => `"${String(s).replace(/["\\\n<]/g, ' ')}"`;
const cetakCss = ({ asal, logo, kop, kredit, bagan, a5, pengguna, banyakBab, barisToc }) => `
@font-face { font-family: D; font-weight: 400; src: url("${asal}/assets/fonts/DMSans-Regular.ttf"); }
@font-face { font-family: D; font-weight: 700; src: url("${asal}/assets/fonts/DMSans-Bold.ttf"); }
@font-face { font-family: "Noto Naskh Arabic"; font-weight: 400; src: url("${asal}/assets/fonts/NotoNaskhArabic-Regular.ttf"); }
@font-face { font-family: "Noto Naskh Arabic"; font-weight: 700; src: url("${asal}/assets/fonts/NotoNaskhArabic-Bold.ttf"); }
@page { size: ${a5 ? 'A5' : 'A4'}; margin: ${a5 ? '21mm 10mm 14mm' : '23mm 17mm 18mm'};
  @top-left { content: "Talqeeh"; text-align: left; vertical-align: bottom; width: ${a5 ? 32 : 40}mm; height: 11mm; margin: 8mm 0 4mm; padding: 0 0 2.6mm 10.5mm; font: 700 15px D, system-ui, sans-serif; color: #111;
    background: url("${logo}") no-repeat left top / auto 9mm; border-bottom: 1.2px solid #111; }
  @top-center { content: none; }
  @top-right { content: ${cssStr(kop)}; text-align: right; vertical-align: bottom; width: ${a5 ? 96 : 136}mm; height: 11mm; margin: 8mm 0 4mm; padding: 0 0 2mm; font: 700 13.5px "Noto Naskh Arabic", serif; color: #111; direction: rtl; border-bottom: 1.2px solid #111; }
  @bottom-center { content: ${cssStr(kredit)}; font: 11px D, system-ui, sans-serif; color: #111; }
  @bottom-left { content: counter(page, arabic-indic); font: 700 13px "Noto Naskh Arabic", serif; color: #111; } @bottom-right { content: none; } }
@page polos { margin: 0; counter-increment: page 0;
  @top-left { content: none; } @top-center { content: none; } @top-right { content: none; } @bottom-center { content: none; } @bottom-left { content: none; } }
.ck-hal { page: polos; position: relative; width: 210mm; height: 296.8mm; overflow: hidden; background: #fff; color: #111; line-height: 1.35; ${a5 ? 'zoom: .7045;' : ''} }
.ck-sampul { break-after: page; } .ck-ajakan { break-before: page; }
.ck-o { position: absolute; inset: 0; width: 100%; height: 100%; }
.ck-x { position: absolute; left: 30mm; right: 30mm; transform: translateY(-50%); text-align: center; direction: rtl; font-family: "Amiri", "Noto Naskh Arabic", serif; line-height: 1.35; }
.ck-logo { position: absolute; left: 50%; top: 60mm; height: 33mm; transform: translate(-50%, -50%); }
.ck-p { position: absolute; inset: 34mm; display: flex; flex-direction: column; justify-content: space-between; align-items: center; text-align: center; direction: ltr; font-family: D, system-ui, sans-serif; }
.ck-hal a { color: inherit; text-decoration: none; }
.ck-air { position: fixed; z-index: -1; left: 50%; top: 50%; width: 105mm; transform: translate(-50%, -50%); opacity: .035; }
.ck-ket { font: 13px/1.6 D, system-ui, sans-serif; direction: ltr; text-align: center; background: #efefef; border-radius: 8px; padding: 9px 16px; margin: 0 0 14px; color: #111; }
/* Safari iPhone/iPad selalu memberi margin sendiri: halaman penuh dikecilkan supaya tidak terpotong. */
@supports (-webkit-touch-callout: none) { .ck-hal { zoom: ${a5 ? .56 : .8}; margin: 0 auto; } }
${bagan || pengguna ? '' : `.toc { break-after: page; border: 0; } .toc h2 { font-size: 22px; text-align: center; margin-bottom: 10px; } .toc .tb { margin-top: 8px; }
${barisToc > 55 ? `.toc .cols { font-size: ${barisToc > 105 ? 10.4 : 11.8}px; line-height: ${barisToc > 105 ? 1.25 : 1.4}; }` : ''}
.tk-bab { background: #111; color: #fff; border-radius: 8px; padding: 7px 10px; margin: ${banyakBab ? '26px' : '0'} 0 14px; ${banyakBab ? '' : 'break-before: page;'} }
.toc + .tk-bab { break-before: auto; margin-top: 0; }
.tk-bab + * { break-after: avoid; } li > ul, li > ol { break-before: avoid; } p:has(+ .tk-tw) { break-after: avoid; }`}
`;

/* Model kitab berwarna (bawaan Bank Talkhis; `warna: false` = hitam putih): hijau tua untuk judul, emas untuk aksen, krem tipis untuk inti & soal. Dipasang
   setelah cetakCss, jadi model hitam putih tidak berubah. */
const HIJAU = '#0f4c3a', EMAS = '#b8893a';
const WARNA_CSS = `
.ck-hal { color: ${HIJAU}; }
.ck-ket { background: #f3f7f5; color: #33514a; }
.toc h2, .toc .tb { color: ${HIJAU}; } .toc .tb { border-bottom: 1px solid #e3d3ae; } .toc li::marker { color: ${EMAS}; font-weight: 700; }
.tk-bab { background: ${HIJAU}; box-shadow: inset 0 -4px 0 ${EMAS}; padding-bottom: 11px; }
.tk-title { color: ${HIJAU}; text-align: center; border-bottom: 2px solid ${EMAS}; padding-bottom: 3px; margin: 16px 0 8px; }
.tk-sec + .tk-sec { border-top: 0; margin-top: 7px; padding-top: 0; }
.tk-h4 { color: ${HIJAU}; background: #eaf3ee; border-inline-start: 5px solid ${EMAS}; border-radius: 4px; padding: 1px 11px; margin-bottom: 4px; }
li::marker { color: ${EMAS}; font-weight: 700; }
b { color: #8c5a12; } li > b:first-child { color: #12694f; } .tk-nass b { color: inherit; }
.tk-nass { color: #0d3b2e; background: #f7faf8; border-inline-start: 2px solid #9cc3b1; border-radius: 4px; padding: 2px 14px; }
.tk-penting { background: #fdf6e4; border: 1.2px solid #dcc07f; border-radius: 7px; padding: 5px 13px; margin: 7px 0; break-inside: avoid; }
.tk-sec-exam, .tk-sec + .tk-sec-exam { margin-top: 12px; }
.tk-sec-exam > .tk-h4 { color: #fff; background: #8c5a12; border-inline-start-color: ${HIJAU}; }
.tk-sec-exam > .tk-list > li { margin: 2px 0; break-inside: avoid; } .tk-sec-exam > .tk-list > li > b:first-child { color: #8c5a12; }
.tk-th, .tk-td { border: 1px solid #9cb9ac; } .tk-table thead .tk-th { background: ${HIJAU}; color: #fff; } .tk-table thead .tk-th b { color: #fff; }
.tk-table tbody .tk-th { background: #f3f7f5; color: ${HIJAU}; }
.bg-fasl { background: ${HIJAU}; color: #fff; border: 0; border-radius: 8px; box-shadow: inset 0 -4px 0 ${EMAS}; padding: 2mm 0 3mm; margin-bottom: 4mm; }
.bg-h { color: ${HIJAU}; border-bottom: 2px solid #dcc07f; padding-bottom: .5mm; margin: 4mm 0 2mm; } .bg-boxes, .bg-tree { margin: 3mm 0; } .bg-side { margin: 3mm 0; } .end { margin-top: 8mm; } .bg-sh { color: ${HIJAU}; }
.bg-brace, .bg-arrow { color: ${EMAS}; } body .bg-bx-list, body .bg-side-b { border-color: ${EMAS}; }
.bg-bx-in { border-color: #9cb9ac; background: #f7faf8; border-radius: 4px; } .bg-lab, .bg-bx-lab, .bg-bx-title, .bg-side-t { color: ${HIJAU}; }
.bg-table th, .bg-table td { border-color: #9cb9ac; } .bg-table th { background: #eaf3ee; color: ${HIJAU}; }
.bg-pts li::marker { color: ${EMAS}; }
.end { color: ${HIJAU}; }
`;

const rakit = (d, md, { asal = '', bagan = false, a5 = false, pengguna = false, kop, kredit, catatan, teks, tautan, warna = false }) => {
  const cat = (s) => (warna ? s.replaceAll(G, HIJAU) : s);   // ornamen sampul, QR, kop, dan kaki halaman
  const logo = `${asal}/assets/talqeeh-hitam.png`;
  const bab = (md.match(/^##\s/gm) || []).length, pembahasan = (md.match(/^###\s/gm) || []).length;
  return {
    sampul: cat(sampulHtml({ ...d, kredit: pengguna ? t('Disusun dengan talqeeh.id') : t('Disusun oleh talqeeh.id') }, { logo, bagan })) + `<img class="ck-air" src="${esc(logo)}" alt="">`,
    catatan: `<p class="ck-ket">${esc(bacaKiri(md) ? catatan.replace('(ص)', '(p.)') : catatan)}</p>`,
    after: cat(ajakanHtml({ logo, tautan, teks: { isi: t('Unggah diktat atau muqarrarmu di Talqeeh, pilih babnya, lalu susun talkhis, flashcard, dan latihan soal dari teks aslinya. Daftarnya gratis.'), ...teks } })),
    css: cat(cetakCss({ asal, logo, kop, kredit, bagan, a5, pengguna, banyakBab: bab > 15, barisToc: bab + pembahasan })) + (warna ? WARNA_CSS : ''),
  };
};

/* Pilihan tambahan untuk talkhisDocHtml / baganDocHtml: { sampul, catatan, css, after }.
   asal = alamat situs (window.location.origin), untuk logo & huruf. */
export const modelKitab = (item, md, { asal, bagan = false, warna = true } = {}) => {
  const d = dataSampul(item);
  return rakit(d, md, {
    asal, bagan, warna, kop: `${bagan ? 'تلخيص مشجر:' : 'تلخيص'} ${d.kop}${d.tingkat ? ` · ${tanpaHarakat(d.tingkat)}` : ''}`,
    kredit: t('Talkhis ini disusun oleh Talqeeh · talqeeh.id'),
    catatan: t('Talkhis ini disusun oleh Talqeeh (talqeeh.id). Nomor halaman (ص) merujuk ke kitab asli. Ini alat bantu belajar, bukan pengganti muqarrar dan bukan terbitan resmi kuliah.'),
    tautan: item.slug ? `talqeeh.id/bank-talkhis/${item.slug}` : '',
    teks: { judul: t('Sudah dibaca? Lanjut belajar di Talqeeh'), isi: t('Buka talkhis ini di Talqeeh, pilih bab yang baru kamu baca, lalu tekan Pelajari di AI Partner. Babnya jadi ringkasan, flashcard, dan kuis, jadi kamu cepat tahu mana yang belum paham.'), lain: t('Talkhis ini disusun oleh Talqeeh. Kalau ada yang keliru, kabari kami supaya diperbaiki.') },
  });
};
export const modelPengguna = (title, md, { asal, paper, bagan = false, warna = false, jumlah = true } = {}) => {
  const judul = judulMateri(title);
  const n = bagan ? (String(md).match(/^##\s/gm) || []).length : String(md).split('\n').reduce((a, l) => (/^##\s/.test(l) ? { ...a, kunci: norm(l).includes('مفتاح') } : /^###\s/.test(l) && !a.kunci ? { ...a, n: a.n + 1 } : a), { n: 0, kunci: false }).n;
  return rakit({ maddah: judul, ukuran: ukuranNama(judul), kuliah: '', plakat: 'مُلَخَّصٌ لِلْمُذَاكَرَةِ وَالْمُرَاجَعَةِ', bawah: jumlah && n > 1 ? `<span style="font-size:24px">عَدَدُ الْمَبَاحِثِ: ${arab(n)}</span>` : '' }, md, {
    asal, a5: paper === 'A5', pengguna: true, bagan, warna, kop: `${bagan ? 'تلخيص مشجر:' : 'تلخيص'} \u2068${judul.length > 60 ? `${judul.slice(0, 59)}…` : judul}\u2069`,
    kredit: t('Disusun dengan Talqeeh · talqeeh.id'),
    catatan: t('Talkhis ini disusun dengan Talqeeh (talqeeh.id). Cocokkan dengan muqarrar sebelum dihafal.'),
    teks: { judul: t('Mau bikin talkhis seperti ini?'), lain: t('Talkhis ini disusun dengan bantuan AI dari materi pembuatnya. Cocokkan dengan muqarrar sebelum dihafal.') },
  });
};
