import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { claimPopup } from '../popup-gate.js';
import { WhyAiPartner } from '../components/feature-guide.jsx';
import { valueStack, GUARANTEE } from '../offer-value.js';
import { t } from '../i18n.js';
import { Ringgit } from '../components/ringgit.jsx';
import { dataMaddah } from '../halaman.jsx';
/* Talqeeh — halaman Gabung: pilih Gratis / Library / Library + AI, bayar di Mayar, atau tukar PIN member lama */

const JOIN_PLAN_KEY = 'talqeeh_join_plan';
const saveJoinPlanLocal = (plan) => { try { plan ? localStorage.setItem(JOIN_PLAN_KEY, plan) : localStorage.removeItem(JOIN_PLAN_KEY); } catch {} };

const GOLD = '#c9a86a';
const EMERALD = '#3ecf8e';
const SKY = '#60a5fa';

/* Bar tenggat di halaman bayar. Hanya tampil untuk tenggat sungguhan (penawaran per akun atau event dari
   Admin → Settings), yang harganya juga ditegakkan server saat tagihan dibuat; hilang sendiri saat waktunya habis. */
const DeadlineBar = ({ promo, total, hideCta, onTake }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const left = Date.parse(promo.endsAt) - now;
  if (!(left > 0)) return null;
  const days = Math.floor(left / 86400e3);
  return (
    <div className="sticky top-[var(--app-header-h)] z-30 border-b border-gold-500/30 backdrop-blur-xl" style={{ background: 'rgba(var(--surf, 28,24,16),0.92)' }}>
      <div className="container-x py-2 flex items-center gap-3">
        <div className="flex-1 min-w-0 leading-tight">
          <div className="text-[11px] text-ink-muted truncate">
            {promo.personal ? t('Harga khusus akunmu') : promo.name} · <span className="line-through">{formatRupiah(promo.normal)}</span> <b className="text-gold-200">{formatRupiah(total)}</b>
          </div>
          <div className="text-sm text-ink">
            {t('Berakhir dalam')}{' '}
            {days >= 3
              ? <b className="text-gold-200">{t('{n} hari', { n: days })}</b>
              : <OfferClock endsAt={promo.endsAt} className="font-semibold text-gold-200"/>}
          </div>
        </div>
        {!hideCta && <button onClick={onTake} className="btn btn-gold text-xs px-3.5 py-2 flex-shrink-0 whitespace-nowrap">{t('Ambil harga ini')}</button>}
      </div>
    </div>
  );
};

/* Ringkasan dari jawaban onboarding pengguna sendiri, supaya paket terasa sebagai bekal untuknya. */
const PersonalRecap = ({ profile }) => (profile?.onboarded ? <RecapIsi profile={profile}/> : null);
const RecapIsi = ({ profile }) => {
  const level = window.TINGKATAN_LABEL?.[profile.level];
  const faculty = profile.faculty && profile.faculty !== 'umum' ? window.FAKULTAS_LABEL?.[profile.faculty] : null;
  const [maddahs, setMaddahs] = useState(0);
  useEffect(() => { dataMaddah.jalan().then(() => setMaddahs(window.getMaddahsForProfile(profile).length)).catch(() => {}); }, [profile]);
  if (!level && !faculty) return null;
  return (
    <div className="card-glass max-w-xl mx-auto mt-5 p-4 text-left" style={{ border: '1px solid rgba(201,168,106,0.25)' }}>
      <div className="text-[11px] uppercase tracking-[0.16em] mb-1.5" style={{ color: GOLD }}>{t('Disiapkan untukmu')}</div>
      <p className="text-sm text-ink leading-relaxed">
        {[level, faculty].filter(Boolean).join(' · ')}
        {maddahs > 0 && <>: <b>{t('{n} maddah', { n: maddahs })}</b> {t('sesuai tingkat dan jurusanmu, lengkap dengan prompt siap pakai.')}</>}
      </p>
    </div>
  );
};

// Isi tiap paket: [teks, termasuk?]. Yang tidak termasuk ditampilkan redup + ikon silang.
// Model token: akun gratis mendapat token gratis sekali, bukan jatah cicip per fitur.
// Fungsi (bukan konstanta) supaya t() dijalankan saat render, setelah kamus terdaftar.
const freeItems = (tk) => (tk && tk.free > 0 ? [
  [t('Maddah Nahwu + 1 maddah pilihanmu'), true],
  [t('2 soal bank soal imtihan'), true],
  [t('{n} token AI gratis untuk mencoba ringkasan dan tanya tutor dari materimu', { n: formatTokens(tk.free) }), true],
  [t('Kurasah, Statistik & Profil Belajar'), true],
  [t('{n} maddah lainnya', { n: CATALOG.maddah - 2 }), false],
  [t('Siap Imtihan & Muqaranah 4 madzhab'), false],
] : FREE_ITEMS());
const FREE_ITEMS = () => [
  [t('Maddah Nahwu + 1 maddah pilihanmu'), true],
  [t('2 soal bank soal imtihan'), true],
  [t("Coba AI Partner: 1 materi pendek + 2× i'rab + 3× tanya tutor"), true],
  [t('Kurasah, Statistik & Profil Belajar'), true],
  [t('{n} maddah lainnya', { n: CATALOG.maddah - 2 }), false],
  [t('Siap Imtihan & Muqaranah 4 madzhab'), false],
];
const LIBRARY_ITEMS = () => [
  [t("Semua {n} maddah S1 + Ma'had", { n: CATALOG.maddah }), true],
  [t('{n} template prompt siap pakai', { n: CATALOG.prompts }), true],
  [t('Bank soal imtihan tahriri + prompt jawaban'), true],
  [t('Siap Imtihan: persiapan tahriri & syafawi'), true],
  [t('Muqaranah qoul ulama 4 madzhab'), true],
  [t("Coba AI Partner lebih banyak: 10× i'rab + 15× tanya tutor"), true],
  [t('Semua update fitur ke depan ikut terbuka'), true],
];
// Teks AI_BUNDLE_FEATURES (layout.jsx) diterjemahkan lewat kamus gabung juga.
const AI_ITEMS = () => [
  [t('Semua isi paket Library — selamanya'), true],
  ...AI_BUNDLE_FEATURES.map(f => [t(f), true]),
];

/* Isi kartu paket token. Contoh pemakaian dihitung dari perkiraan token per fitur (TOKEN_GUIDE di server) — angka kira-kira,
   bukan janji: potongan sebenarnya mengikuti panjang materi dan jawaban AI. */
// p = paket ({ tokens, months, refill }); paket bulanan menampilkan isi ulangnya.
// "Cukup untuk apa?" dari jumlah token isi ulang: pesan tutor dan talkhis muqarrar (perkiraan, ikut tarif fitur).
const refillMeaning = (tokens, guide = {}) => {
  const chats = Math.floor(tokens / (guide.chat || 100));
  const talkhis = guide.talkhis ? Math.floor(tokens / guide.talkhis) : 0;
  return talkhis >= 1
    ? t('≈ {chats} pesan tutor atau {talkhis} talkhis', { chats: formatTokens(chats), talkhis })
    : t('≈ {chats} pesan tutor', { chats: formatTokens(chats) });
};
/* Total token paket termasuk isi ulang bulan berikutnya (paling banyak), dan gambaran pemakaiannya dalam kegiatan nyata.
   Angka kira-kira dari panduan token (ikut tarif fitur): potongan sebenarnya mengikuti panjang materi dan jawaban AI. */
const packTotalTokens = (p) => (Number(p.tokens) || 0) + Math.max(0, (Number(p.months) || 1) - 1) * (Number(p.refill) || 0);
const usageExamples = (p, guide = {}) => {
  const total = packTotalTokens(p);
  const chat = guide.chat || 200, gen = guide.generate || 1200, ocr = guide.ocr || 120, talkhis = guide.talkhis || 30000;
  // "Pemakai sedang" menjelang imtihan: 4 muqarrar (baca 30 halaman scan + ringkasan + kuis + flashcard), 100 tanya tutor, 1 talkhis.
  const medium = 4 * (30 * ocr + 3 * gen) + 100 * chat + talkhis;
  return { total, chats: Math.floor(total / chat), makes: Math.floor(total / gen), talkhis: Math.floor(total / talkhis), medium, fitsMedium: total >= medium };
};
const tokenItems = (p, guide, withLibrary) => {
  const ex = tokenExamples(p.tokens, guide);
  const use = usageExamples(p, guide);
  const more = Number(p.months) - 1;
  const v = { tokens: formatTokens(p.tokens), refill: formatTokens(p.refill), months: more, chats: formatTokens(use.chats), makes: formatTokens(use.makes), talkhis: use.talkhis };
  return [
    ...(withLibrary ? [[t('Semua isi paket Library — selamanya'), true]] : []),
    [packMonthly(p)
      ? (more === 1
        ? t('{tokens} token sekarang, lalu bulan depan diisi ulang jadi {refill}', v)
        : t('{tokens} token sekarang, lalu {months} bulan berikutnya diisi ulang jadi {refill}', v))
      : t('{tokens} token sekali, tanpa isi ulang bulanan', v), true],
    [t('Semua fitur AI Partner terbuka, tanpa batas harian'), true],
    [packMonthly(p)
      ? t('Cukup untuk ±{chats} pesan tutor, atau ±{makes} ringkasan/kuis/flashcard, atau ±{talkhis} talkhis muqarrar (paling banyak, termasuk isi ulang bulan depan)', v)
      : t('Cukup untuk ±{chats} pesan tutor, atau ±{makes} ringkasan/kuis/flashcard, atau ±{talkhis} talkhis muqarrar', v), true],
    ...(use.fitsMedium ? [[t('Contoh pemakai sedang menjelang imtihan: 4 muqarrar (baca scan + ringkasan + kuis + flashcard) + 100 tanya tutor + 1 talkhis ≈ {n} token', { n: formatTokens(use.medium) }), true]] : []),
    [t('Token tidak hangus — habis baru beli lagi'), true],
    [t('Sisa token selalu terlihat di AI Partner'), true],
  ];
};

// Keunggulan yang memang ada di aplikasi — jangan tambah klaim yang belum dibangun.
const ADVANTAGES = () => [
  { icon: 'mosque', color: GOLD, tag: 'Library', title: t('Khusus muqarrar Al-Azhar'),
    text: t("{n} maddah S1 & Ma'had disusun per tingkat — bukan materi umum yang harus kamu sesuaikan sendiri.", { n: CATALOG.maddah }) },
  { icon: 'sparkles', color: GOLD, tag: 'Library', title: t('{n} prompt siap pakai', { n: CATALOG.prompts }),
    text: t('Tinggal salin ke ChatGPT, Claude, atau Gemini. Lengkap dengan rekomendasi AI yang paling cocok per maddah.') },
  { icon: 'target', color: GOLD, tag: 'Library', title: t('Fokus lulus imtihan'),
    text: t('Bank soal tahriri dari tahun-tahun sebelumnya, persiapan syafawi, dan muqaranah 4 madzhab.') },
  { icon: 'type', color: EMERALD, tag: 'AI Partner', title: t('Kuat di bahasa Arab'),
    text: t("Terjemah & i'rab per kalimat, harakat otomatis, mufradat lengkap dengan wazan — dari diktatmu sendiri.") },
  { icon: 'headphones', color: EMERALD, tag: 'AI Partner', title: t('Dari diktat & rekaman kuliah'),
    text: t('Unggah PDF scan, foto diktat, slide, atau rekaman duktur — atau pakai Live Caption untuk membaca terjemah kuliah secara langsung.') },
  { icon: 'brain', color: SKY, tag: t('Semua akun'), title: t('Menyesuaikan cara belajarmu'),
    text: t('Profil Belajar 8 dimensi membuat saran dan penjelasan AI mengikuti level Arab, target, dan gaya belajarmu.') },
];

// [fitur, gratis, library, library+ai] — true = termasuk, false = tidak, string = keterangan.
// Angka jatah mengikuti api/ai-partner.js (TRIAL_TASTE, TRIAL_MAX_CONTENT, FREE_OCR_LIFETIME, LIMITS, IMTIHAN_TALKHIS_CAP).
const IMTIHAN_TALKHIS_CAP = 3;
// c = useTokens(): null selama model token belum berlaku (teks paket lama).
const compareRows = (c) => {
  if (c) return tokenCompareRows(c);
  const all = t('Semua {n}', { n: CATALOG.maddah }), unlimited = t('Sepuasnya*');
  return [
    [t("Maddah S1 + Ma'had"), 'Nahwu + 1', all, all],
    [t('Template prompt per maddah'), t('Maddah terbuka'), CATALOG.prompts, CATALOG.prompts],
    [t('Bank soal imtihan tahriri'), t('2 soal'), t('Semua'), t('Semua')],
    [t('Siap Imtihan (tahriri & syafawi)'), false, true, true],
    [t('Muqaranah 4 madzhab'), false, true, true],
    [t('Kurasah, Statistik & Profil Belajar'), true, true, true],
    [t('AI Partner: ringkasan, flashcard, kuis, mufradat'), t('1 materi pendek'), t('1 materi'), t('10 materi/hari*')],
    [t("AI Partner: terjemah & i'rab"), t('2× coba'), t('10× coba'), unlimited],
    [t('AI Partner: tanya tutor dari materimu'), t('3× coba'), t('15× coba'), unlimited],
    [t('Tanya AI langsung di Talqeeh'), t('1 pesan'), t('2 pesan'), unlimited],
    [t('Baca foto halaman kitab'), t('3 foto'), t('3 per hari'), unlimited],
    [t('Upload PDF muqarrar utuh'), false, false, true],
    [t('Talkhis otomatis bahasa Arab + PDF siap cetak & latihan soal'), false, false, t('{n} muqarrar*', { n: IMTIHAN_TALKHIS_CAP })],
    [t('Peta konsep, harakat, tahriri dinilai AI, simulasi syafawi'), false, false, true],
    [t('Live Caption kuliah duktur (Arab → Indonesia)'), false, false, t('8 jam/30 hari*')],
    [t('Unggah rekaman kuliah (audio/video)'), false, false, true],
  ];
};

// Model token: kolom ketiga = paket token (dua ukuran, fiturnya sama).
const tokenCompareRows = (c) => {
  const all = t('Semua {n}', { n: CATALOG.maddah }), useTok = t('Pakai token');
  return [
    [t("Maddah S1 + Ma'had"), 'Nahwu + 1', all, all],
    [t('Template prompt per maddah'), t('Maddah terbuka'), CATALOG.prompts, CATALOG.prompts],
    [t('Bank soal imtihan tahriri'), t('2 soal'), t('Semua'), t('Semua')],
    [t('Siap Imtihan & Muqaranah 4 madzhab'), false, true, true],
    [t('Token AI gratis untuk mencoba (sekali)'), c.free ? formatTokens(c.free) : false, c.free ? formatTokens(c.free) : false, true],
    [t("AI Partner: ringkasan, flashcard, kuis, tutor, terjemah & i'rab"), useTok, useTok, useTok],
    [t('Upload PDF muqarrar utuh, talkhis, peta konsep, tahriri, syafawi'), useTok, useTok, useTok],
    [t('Live Caption & rekaman kuliah duktur'), useTok, useTok, useTok],
    [t('Token AI yang dibeli (tidak hangus)'), false, false, t('{small}, atau {big} + isi ulang', { small: formatTokens(c.small.tokens), big: formatTokens(c.big.tokens) })],
  ];
};

const TESTIMONIALS = () => [
  { text: t('Dari yang awalnya ngerasa gak yakin buat ujian jadi akhirnya yakin dan semangat belajar bisa naik berkat adanya Talqeeh.'), color: EMERALD },
  { text: t('Sangat terbantu dengan urutan maddah, contoh prompt dan rekomendasi AI yang digunakan. Untuk latihan melalui Claude sangat bermanfaat dan nyaman.'), color: 'var(--a-violet, #a78bfa)' },
  { text: t('Setiap prompt yang disediakan Talqeeh langsung menjelaskan materi yang kita perlukan, dengan penjelasan yang mudah.'), color: 'var(--a-amber, #f97316)' },
];

const faqs = (c) => [
  [t('Apa bedanya dengan pakai ChatGPT langsung?'),
    t("Kamu tidak mulai dari nol. Talqeeh sudah menyiapkan prompt untuk tiap maddah muqarrar Azhar, rekomendasi AI yang paling cocok, dan bank soal imtihan. AI Partner juga dibuat khusus untuk teks Arab: i'rab, harakat, dan ringkasan gaya kitab.")],
  c ? [t('Apa itu Paket Imtihan?'),
    t('{name}: Library selamanya + {pack}, dalam sekali bayar. Token tidak hangus. Harga normal {price}, lebih murah lewat kupon atau event promo.', { name: c.imtihanPack.name, pack: packText(c.imtihanPack), price: formatRupiah(IMTIHAN_PRICE_IDR) })]
  : [t('Apa itu Paket Imtihan?'),
    t('Library selamanya + {ai} untuk persiapan imtihan, dalam sekali bayar — harga normal {price}, lebih murah selama event promo. Setelah masanya habis, Library tetap milikmu dan AI bisa diperpanjang {renew} per 30 hari, kapan saja.', { ai: imtihanAi(), price: formatRupiah(IMTIHAN_PRICE_IDR), renew: formatRupiah(AI_RENEW_PRICE_IDR) })],
  c ? [t('Library bayar sekali atau bulanan?'),
    t('Sekali bayar, berlaku selamanya — termasuk semua update fitur Library ke depan. Library ikut di setiap paket token, atau bisa dibeli sendiri {price} tanpa token AI.', { price: LIBRARY_PRICE })]
  : [t('Library bayar sekali atau bulanan?'),
    t('Sekali bayar {price}, aksesnya berlaku selamanya — termasuk semua update fitur Library ke depan. AI Partner opsional: ambil Paket Imtihan untuk persiapan imtihan, atau per 30 hari.', { price: LIBRARY_PRICE })],
  c && c.free > 0 ? [t('Boleh coba gratis dulu?'),
    t('Boleh. Akun gratis membuka Nahwu + 1 maddah pilihanmu, 2 soal bank soal, dan {n} token AI gratis begitu kamu membuka AI Partner — cukup untuk mencoba ringkasan dan tanya tutor dari materimu sendiri. Kalau cocok, beli token kapan saja; progresmu tetap tersimpan.', { n: formatTokens(c.free) })]
  : [t('Boleh coba gratis dulu?'),
    t("Boleh. Akun gratis membuka Nahwu + 1 maddah pilihanmu, 2 soal bank soal, dan AI Partner untuk 1 materi pendek (±10–15 halaman) — termasuk 2× terjemah & i'rab dan 3× tanya tutor (member Library: 10× dan 15×). Kalau cocok, upgrade kapan saja — progresmu tetap tersimpan.")],
  [t('Bayarnya pakai apa? Berapa lama aktifnya?'),
    t('Lewat Mayar: QRIS, virtual account, atau e-wallet. Tagihannya dibuat langsung untuk akun Google-mu, jadi akses aktif otomatis begitu pembayaran masuk — biasanya kurang dari 1 menit.')],
  c ? [t('Token itu apa? Dipakainya gimana?'),
    t("Token adalah saldo untuk memakai AI di Talqeeh. Tiap kali AI bekerja untukmu (menjawab tutor, meng-i'rab, meringkas, Live Caption, talkhis), tokenmu berkurang sesuai besar pekerjaannya: kira-kira {chat} token per pesan tutor, {live} per menit Live Caption, dan {talkhis} per talkhis muqarrar. Ada dua paket: {small} token ({smallPrice}) dan {big} token ({bigPrice}). Fiturnya sama, yang beda cuma jumlah tokennya. Token tidak hangus, sisanya selalu terlihat di AI Partner, dan kalau habis tinggal beli lagi. Membuka materi dan hasil yang sudah dibuat tidak memakai token.", {
      chat: formatTokens(c.guide.chat || 100), live: formatTokens(c.guide.livePerMinute || 70), talkhis: formatTokens(c.guide.talkhis || 15000),
      small: formatTokens(c.small.tokens), smallPrice: formatRupiah(c.small.price), big: formatTokens(c.big.tokens), bigPrice: formatRupiah(c.big.price) })]
  : [t('Paket Imtihan benar-benar sepuasnya?'),
    t("Ya. Selama {days} hari, terjemah & i'rab, pesan tutor, Tanya AI, ringkasan/kuis/flashcard, materi baru, dan baca foto bisa kamu pakai sepuasnya. Pengecualiannya fitur yang biayanya dihitung per menit atau per muqarrar: talkhis {cap} muqarrar per paket (bisa ditambah mulai Rp39.000 per muqarrar), dan Live Caption kuliah duktur: 8 jam per 30 hari, maksimal 3 jam per hari (mode Akurat untuk kelas ramai dihitung 4× menit).", { days: IMTIHAN_AI_DAYS, cap: IMTIHAN_TALKHIS_CAP })],
  c ? [t('Ada potongan otomatis atau langganan?'),
    t('Tidak ada. Token dibeli sekali bayar dan tidak hangus. Kalau habis, AI berhenti dan kamu bisa beli token lagi kapan saja — materi dan progresmu tetap tersimpan.')]
  : [t('AI Partner diperpanjang otomatis?'),
    t('Tidak. Tidak ada potongan otomatis, baik Paket Imtihan maupun per 30 hari. Kalau mau lanjut, perpanjang {renew} per 30 hari kapan saja — sisa harimu tidak hangus.', { renew: formatRupiah(AI_RENEW_PRICE_IDR) })],
  [t('Saya member lama, harus bayar lagi?'),
    t('Tidak. Minta PIN aktivasi ke admin, lalu masukkan lewat tautan "Member lama? Masukkan PIN" di halaman ini.')],
];

// Paket token yang dipilih sebelum login: dari tautan (#/gabung?plan=token&pack=t100) atau dari pilihan yang tersimpan.
const cleanPack = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || null;
const packFromHash = () => {
  const q = new URLSearchParams(window.location.hash.split('?')[1] || '');
  if (q.get('plan') === 'token') return cleanPack(q.get('pack'));
  // Alamatnya sudah menyebut paket lain (mis. ?plan=imtihan dari kupon): pilihan token lama tidak boleh mengambil alih.
  if (q.get('plan')) return null;
  try { const saved = localStorage.getItem(JOIN_PLAN_KEY) || ''; return saved.startsWith('token:') ? cleanPack(saved.slice(6)) : null; } catch { return null; }
};

/* Cara berlangganan dalam 3 langkah, dengan langkah yang sedang dijalani ditandai. Bantuan WhatsApp selalu terlihat. */
const HowToJoin = ({ step, adminWa }) => {
  const steps = [
    [t('Pilih paket'), t('Paket token kecil atau besar. Keduanya sudah termasuk Library selamanya.')],
    [t('Masuk Google'), t('Satu klik, tanpa daftar atau isi formulir.')],
    [t('Bayar'), t('QRIS, virtual account, atau e-wallet. Token langsung masuk otomatis.')],
  ];
  const help = encodeURIComponent(t("Assalamu'alaikum admin Talqeeh, saya mau berlangganan tapi masih bingung caranya. Bisa dibantu? 🙏"));
  return (
    <div className="max-w-4xl mx-auto mb-6 md:mb-8 card-glass p-3.5 md:p-5">
      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <div className="text-xs uppercase tracking-[0.18em] text-gold-400">{t('Cara berlangganan')}</div>
        <a href={`https://wa.me/${adminWa}?text=${help}`} target="_blank" rel="noopener noreferrer"
          className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5">
          <Icon name="messageSquare" className="w-3.5 h-3.5"/> {t('Bingung? Chat admin')}
        </a>
      </div>
      <ol className="grid grid-cols-3 gap-2 sm:gap-3">
        {steps.map(([title, text], i) => {
          const n = i + 1, done = n < step, now = n === step;
          return (
            <li key={title} className={`flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-3 rounded-xl px-2 sm:px-3 py-2.5 border ${now ? 'border-emerald-500/40 bg-emerald-500/[0.07]' : 'border-white/[0.06]'}`}>
              <span className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-semibold ${done ? 'bg-emerald-500 text-black' : now ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/50' : 'bg-white/5 text-ink-soft'}`}>
                {done ? '✓' : n}
              </span>
              <span className="text-[13px] sm:text-sm leading-snug"><span className={`block font-medium ${now ? 'text-ink' : 'text-ink-muted'}`}>{title}</span><span className="hidden sm:inline text-[12px] text-ink-soft">{text}</span></span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

const planFromHash = () => {
  const q = (window.location.hash.split('?')[1] || '');
  const plan = new URLSearchParams(q).get('plan');
  return ['free', 'library', 'library_ai', 'imtihan', 'rombongan'].includes(plan) ? plan : null;
};

/* Tautan kerja sama (#/gabung?plan=imtihan&kelas=<slug>). Kodenya disimpan di browser karena pembeli biasanya login
   dulu dan kembali lewat halaman lain. Harga tetap ditentukan server saat tagihan dibuat. */
const PARTNER_LINK_KEY = 'talqeeh_partner_link';
const clearPartnerLink = () => { try { localStorage.removeItem(PARTNER_LINK_KEY); } catch {} };
const usePartnerLink = (memberCode) => {
  const [partner, setPartner] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      let slug = new URLSearchParams(window.location.hash.split('?')[1] || '').get('kelas') || '';
      try {
        if (slug) localStorage.setItem(PARTNER_LINK_KEY, slug);
        else slug = localStorage.getItem(PARTNER_LINK_KEY) || '';
      } catch {}
      // Akun yang sudah ditandai memakai kekeluargaannya, walau kali ini tidak membawa tautan atau membawa tautan lain.
      if (memberCode) slug = (await window.tagPartnerReferral(slug)) || slug;
      if (!slug) return;
      const r = await fetch('/api/login?action=partner-info', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug }) });
      const d = await r.json();
      if (!alive) return;
      if (d.partner) setPartner(d.partner);
      else if (d.ok) clearPartnerLink();
    })().catch(() => {});
    return () => { alive = false; };
  }, [memberCode]);
  return partner;
};

/* Popup undangan mitra: pengunjung tautan ?ref=<kode> langsung diberi tahu harga khususnya.
   Belum login → tombol masuk Google (diskon terkunci ke akun setelah login). Sudah login → "diskon aktif" + lanjut bayar.
   Muncul sekali per sesi sebelum login, dan sekali per mitra setelah diskonnya aktif. */
const INVITE_SEEN_KEY = 'talqeeh_ref_invite';
const inviteSeen = (slug, stage) => {
  try { return (stage === 'out' ? sessionStorage : localStorage).getItem(`${INVITE_SEEN_KEY}:${stage}`) === slug; } catch { return false; }
};
const markInviteSeen = (slug, stage) => {
  try { (stage === 'out' ? sessionStorage : localStorage).setItem(`${INVITE_SEEN_KEY}:${stage}`, slug); } catch {}
};

const AffiliateInviteModal = ({ affiliate, signedOut, normal, isi, onLogin, onPay }) => {
  const stage = signedOut ? 'out' : 'in';
  const [open, setOpen] = useState(false);
  // Pop-up otomatis dibatasi satu per kunjungan (popup-gate.js); undangan dari tautan mitra mengambil giliran itu.
  useEffect(() => { const want = !!affiliate?.slug && affiliate.discount > 0 && !inviteSeen(affiliate.slug, stage); setOpen(want && claimPopup('mitra')); }, [affiliate?.slug, stage]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!open) return null;
  const close = () => { markInviteSeen(affiliate.slug, stage); setOpen(false); };
  const price = Math.max(0, normal - affiliate.discount);
  const act = () => { close(); (signedOut ? onLogin : onPay)(); };
  // Dirender ke body: pembungkus halaman (.page-enter) beranimasi transform, yang menggeser elemen fixed di dalamnya.
  return createPortal(
    <div className="fixed inset-0 z-[190] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ref-invite-title" data-ref-invite={stage}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close}/>
      <div className="relative w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] overflow-hidden border bg-[#0f1311] shadow-2xl" style={{ borderColor: 'rgba(201,168,106,0.35)' }}>
        <div className="absolute inset-x-0 top-0 h-40 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,106,0.22), transparent 70%)' }}/>
        <button onClick={close} aria-label={t('Tutup')} className="absolute top-4 right-4 p-1.5 rounded-full text-ink-muted hover:text-ink hover:bg-white/10">
          <Icon name="x" className="w-5 h-5"/>
        </button>
        <div className="relative px-6 pt-8 pb-6 text-center">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] px-3 py-1.5 rounded-full"
            style={{ color: GOLD, background: 'rgba(201,168,106,0.12)', border: '1px solid rgba(201,168,106,0.3)' }}>
            {signedOut ? `🎁 ${t('Undangan harga khusus')}` : `✓ ${t('Diskon aktif')}`}
          </div>
          <div className="text-sm text-ink-muted mt-4">{signedOut ? <>{t('Kamu diajak oleh')} <span className="text-ink font-medium">{affiliate.name}</span></> : <>{t('Undangan dari')} <span className="text-ink font-medium">{affiliate.name}</span> {t('sudah tersimpan di akunmu')}</>}</div>
          <h2 id="ref-invite-title" className="font-display text-4xl font-bold text-ink mt-1">
            {t('Hemat')} <span style={{ color: EMERALD }}>{formatRupiah(affiliate.discount)}</span>
          </h2>
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="text-xs text-ink-muted">Paket Imtihan</div>
            <div className="flex items-baseline justify-center gap-3 mt-0.5">
              <span className="text-ink-soft line-through">{formatRupiah(normal)}</span>
              <span className="font-display text-2xl font-bold text-ink">{formatRupiah(price)}</span>
            </div>
            <div className="text-[11px] text-ink-soft mt-1">{isi || t('Library selamanya + token AI dengan isi ulang bulanan')}</div>
          </div>
          <p className="text-xs text-ink-muted mt-4 leading-relaxed">
            {signedOut
              ? t('Masuk dulu dengan Google supaya diskonnya terkunci ke akunmu. Setelah itu kamu langsung diarahkan ke pembayaran dengan harga khusus.')
              : t('Harga khusus ini otomatis dipakai saat kamu membayar Paket Imtihan.')}
          </p>
          <button onClick={act} data-ref-invite-cta className="btn btn-primary w-full mt-5 py-3.5 text-base">
            {signedOut ? t('Masuk dengan Google & klaim diskon') : t('Ambil Paket Imtihan · {price}', { price: formatRupiah(price) })}
          </button>
          <button onClick={close} className="w-full mt-2 py-2 text-sm text-ink-muted hover:text-ink">{t('Lihat-lihat dulu')}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

/* Tautan ajakan mitra (?ref=<kode>, disimpan src/supabase.jsx). Setelah login, server yang menentukan mitra akun ini
   (tautan pertama yang menang); sebelum login hanya info tautan tersimpan. Harga tetap dihitung server saat tagihan dibuat. */
const useAffiliateRef = (memberCode) => {
  const [affiliate, setAffiliate] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      // Efek halaman jalan sebelum efek App yang menyimpan ?ref=, jadi kunjungan pertama dari tautan disimpan di sini dulu.
      window.captureAffiliateRef?.();
      const a = memberCode ? await window.tagAffiliateRef() : await window.getAffiliateInfo(window.readAffiliateRef());
      if (alive) setAffiliate(a);
    })().catch(() => {});
    return () => { alive = false; };
  }, [memberCode]);
  return affiliate;
};

const CLASS_TRIAL_ERRORS = () => ({
  trial_closed:   t('Trial hanya bisa diaktifkan saat kelas berlangsung.'),
  trial_used:     t('Akun ini sudah pernah memakai trial kelas.'),
  trial_full:     t('Kuota trial kelas ini sudah penuh.'),
  already_active: t('AI Partner di akunmu masih aktif, jadi tidak perlu trial.'),
  rate_limited:   t('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.'),
});

const GROUP_ERRORS = () => ({
  invalid_code:     t('Kode tidak dikenal. Cek lagi penulisannya (format RMB-XXXX-XXXX).'),
  code_used:        t('Kode ini sudah dipakai. Minta kode lain ke teman yang membeli rombongan.'),
  own_code:         t('Ini kode dari rombonganmu sendiri — bagikan ke teman, bukan dipakai sendiri.'),
  already_redeemed: t('Akun ini sudah pernah menukar kode rombongan.'),
  rate_limited:     t('Terlalu banyak percobaan. Coba lagi 15 menit lagi.'),
  network:          t('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.'),
  error:            t('Gagal menukar kode. Coba lagi sebentar, atau hubungi admin.'),
});
const formatGroupCodeInput = (v) => {
  const raw = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^RMB/, '').slice(0, 8);
  return raw ? `RMB-${raw.slice(0, 4)}${raw.length > 4 ? `-${raw.slice(4)}` : ''}` : '';
};

/* Form tukar kode rombongan (dipakai halaman Gabung & halaman Rombongan). onDone dipanggil setelah berhasil. */
const GroupRedeemForm = ({ onDone, onClose }) => {
  const { refreshMemberSession } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const complete = code.replace(/[^A-Z0-9]/g, '').length === 11;
  const submit = async (e) => {
    e?.preventDefault();
    if (!complete || busy) return;
    setBusy(true);
    setError(null);
    const r = await window.redeemGroupCode(code);
    setBusy(false);
    if (!r.ok) { const ge = GROUP_ERRORS(); setError(ge[r.status] || ge.error); return; }
    window.dispatchEvent(new Event('talqeeh:ai-status-changed'));
    await refreshMemberSession();
    toast.push(t('Kode diterima — Paket Imtihan (Library + {ai}) aktif!', { ai: imtihanAi() }));
    onDone?.();
  };
  return (
    <form onSubmit={submit} className="card-glass-strong p-6 md:p-8 max-w-lg mx-auto">
      <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t('Tukar kode rombongan')}</h2>
      <p className="text-sm text-ink-muted mb-5 leading-relaxed">
        {t('Dapat kode dari teman yang membeli Paket Rombongan? Masukkan di sini — akunmu langsung dapat Paket Imtihan: Library selamanya + {ai}. Satu akun satu kode.', { ai: imtihanAi() })}
      </p>
      <input value={code} onChange={e => { setCode(formatGroupCodeInput(e.target.value)); setError(null); }}
        placeholder="RMB-XXXX-XXXX" maxLength={13} autoComplete="one-time-code" aria-label={t('Kode rombongan')}
        className="code-input w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-xl text-ink text-center tracking-[0.2em] placeholder:text-ink-soft focus:outline-none"/>
      <ErrorBox message={error}/>
      <button type="submit" disabled={!complete || busy}
        className={`btn btn-primary w-full mt-5 ${!complete || busy ? 'opacity-50 cursor-not-allowed' : ''}`}>
        {busy ? t('Memeriksa kode...') : t('Tukar kode')}
      </button>
      {onClose && <button type="button" onClick={onClose} className="w-full text-center text-xs text-ink-soft hover:text-ink-muted mt-4">{t('Tutup')}</button>}
    </form>
  );
};

/* Kartu Paket Rombongan — hanya selama event berlangsung (Admin → Settings → Event penjualan). */
const RombonganCard = ({ event, seats, onSeats, onChoose }) => {
  const chosen = event.sizes.find(s => s.seats === seats) || event.sizes[event.sizes.length - 1];
  return (
    <div className="card-glass-strong p-6 md:p-7 max-w-6xl mx-auto mt-6 relative overflow-hidden" style={{ border: '1px solid rgba(96,165,250,0.35)' }}>
      <div className="absolute -top-24 -right-16 w-64 h-64 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(96,165,250,0.14)' }}/>
      <div className="relative grid md:grid-cols-[1.2fr_1fr] gap-6 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider mb-3"
            style={{ background: 'rgba(96,165,250,0.12)', color: SKY, border: '1px solid rgba(96,165,250,0.3)' }}>
            <Icon name="users" className="w-3.5 h-3.5" style={{ stroke: SKY }}/> {event.name} · {t('sampai {date}', { date: event.endLabel })}
          </div>
          <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink leading-tight mb-2">{t('Paket Rombongan: belajar bareng teman serumah')}</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            {t('Satu orang bayar, semua dapat')} <span className="text-ink">Paket Imtihan</span> {t('(Library selamanya + {ai}).', { ai: imtihanAi() })}{' '}
            {t('Kamu langsung aktif, dan untuk teman-temanmu dibuatkan kode — mereka tinggal login Google lalu tukar kodenya.')}
          </p>
        </div>
        <div>
          <div className="grid gap-2" role="radiogroup" aria-label={t('Jumlah orang')}>
            {event.sizes.map(s => (
              <button key={s.seats} type="button" role="radio" aria-checked={chosen.seats === s.seats} onClick={() => onSeats(s.seats)}
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition ${chosen.seats === s.seats ? 'border-sky-400/60 bg-sky-500/10' : 'border-white/10 hover:border-white/20'}`}>
                <span>
                  <span className="block text-ink font-medium">{t('{n} orang', { n: s.seats })}</span>
                  <span className="block text-[11px] text-ink-muted">{t('{price}/orang · hemat {saving}', { price: formatRupiah(s.perSeat), saving: formatRupiah(s.saving) })}</span>
                </span>
                <span className="text-ink font-semibold tabular-nums">{formatRupiah(s.price)}</span>
              </button>
            ))}
          </div>
          <button onClick={() => onChoose(chosen.seats)} className="btn btn-primary w-full mt-3 py-3">
            {t('Bayar untuk {n} orang · {price}', { n: chosen.seats, price: formatRupiah(chosen.price) })}
          </button>
        </div>
      </div>
    </div>
  );
};

const Mark = ({ ok, color, className = 'w-4 h-4' }) => ok
  ? <Icon name="check" strokeWidth={2.2} className={`${className} flex-shrink-0`} style={{ stroke: color }}/>
  : <Icon name="x" strokeWidth={2} className={`${className} flex-shrink-0`} style={{ stroke: 'rgba(var(--fg, 255,255,255),0.28)' }}/>;

const PlanCard = ({ color, icon, badge, title, tagline, price, idr, priceNote, strike, saving, sub, extra, items, cta, ctaClass, onClick, current, selected, recommended, secondary, className = '' }) => {
  const accent = recommended || selected;
  return (
    <div className={`card-glass-strong p-6 md:p-7 relative overflow-hidden flex flex-col transition-transform ${recommended ? 'md:-translate-y-3' : ''} ${className}`}
      style={{
        border: `1px solid ${accent ? `${color}99` : 'rgba(var(--fg, 255,255,255),0.08)'}`,
        boxShadow: accent ? `0 0 0 1px ${color}55, 0 24px 60px -30px ${color}88` : undefined,
      }}>
      <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl pointer-events-none" style={{ background: `${color}22` }}/>
      {badge && (
        <span className="absolute top-0 left-1/2 -translate-x-1/2 px-3 py-1 rounded-b-lg text-[10px] font-bold uppercase tracking-wider whitespace-nowrap text-black"
          style={{ background: color }}>{badge}</span>
      )}
      <div className="relative flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-4 mt-2">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}1f`, border: `1px solid ${color}44` }}>
            <Icon name={icon} className="w-5 h-5" style={{ stroke: color }}/>
          </div>
          <div>
            <div className="font-display text-lg font-semibold text-ink leading-tight">{title}</div>
            <div className="text-xs text-ink-muted">{tagline}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 min-h-[20px]">
          {strike && <span className="text-sm text-ink-soft line-through">{strike}</span>}
          {saving && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: `${color}26`, color }}>{saving}</span>}
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="font-display text-4xl font-semibold text-ink leading-tight">{price}</span>
          {priceNote && <span className="text-sm text-ink-muted">{priceNote}</span>}
        </div>
        {idr > 0 && <Ringgit n={idr} className="text-sm text-gold-200 mt-0.5"/>}
        <div className="text-[11px] uppercase tracking-wider text-ink-soft mt-1 mb-5">{sub}</div>
        {extra}
        <div className="h-px bg-white/10 mb-5"/>
        <ul className="space-y-2.5 flex-1 mb-6">
          {items.map(([text, ok]) => (
            <li key={text} className={`flex items-start gap-2.5 text-sm ${ok ? 'text-ink' : 'text-ink-soft line-through decoration-white/20'}`}>
              <span className="mt-0.5"><Mark ok={ok} color={color}/></span>{text}
            </li>
          ))}
        </ul>
        {current ? (
          <div className="text-center text-sm rounded-xl py-3" style={{ color, border: `1px solid ${color}55` }}>{t('Paketmu sekarang')}</div>
        ) : (
          <button onClick={onClick} className={`${ctaClass} w-full py-3.5 text-sm font-semibold justify-center`}>{cta}</button>
        )}
        {secondary}
      </div>
    </div>
  );
};

const CompareCell = ({ value, color }) => {
  if (value === true)  return <span className="inline-flex justify-center"><Mark ok color={color}/></span>;
  if (value === false) return <span className="inline-flex justify-center"><Mark ok={false}/></span>;
  return <span className="text-[11px] md:text-xs text-ink">{value}</span>;
};

// .container-x memakai shorthand `padding`, jadi jarak vertikal harus di elemen luar.
const Section = ({ className = '', sectionRef, children }) => (
  <section ref={sectionRef} className={className}><div className="container-x">{children}</div></section>
);

const FaqItem = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="card-glass overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between gap-4 text-left px-5 py-4">
        <span className="text-sm font-medium text-ink">{q}</span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 flex-shrink-0 opacity-60"/>
      </button>
      {open && <div className="px-5 pb-4 -mt-1 text-sm text-ink-muted leading-relaxed">{a}</div>}
    </div>
  );
};

/* Selama Harga Spesial H-3: pilih isi Paket Imtihan, harga hemat atau token lebih banyak. pilihan: [{ id, tokens, price }]. */
const PilihToken = ({ pilihan, nilai, onPilih, className = '' }) => (
  <fieldset className={`min-w-0 ${className}`} data-pilih-token>
    <legend className="text-sm font-semibold text-ink mb-2">{t('Pilih jumlah token')}</legend>
    <div className="grid grid-cols-2 gap-2.5">
      {pilihan.map(p => {
        const aktif = p.id === nilai;
        return (
          <label key={p.id} data-pilih={p.id} className={`relative cursor-pointer rounded-2xl border px-4 py-3.5 focus-within:ring-2 focus-within:ring-gold-300 ${aktif ? 'border-gold-400 bg-gold-500/15' : 'border-white/15 bg-white/[0.03] hover:border-white/30'}`}>
            <input type="radio" name="isi-paket" className="sr-only" checked={aktif} onChange={() => onPilih(p.id)}/>
            <span className="block text-base font-semibold text-ink pr-6">{t('{n} token', { n: formatTokens(p.tokens) })}</span>
            <span className="block text-sm text-gold-200 tabular-nums mt-0.5">{formatRupiah(p.price)}</span>
            {aktif && <Icon name="check" className="w-4 h-4 absolute top-3.5 right-3.5" style={{ stroke: GOLD }}/>}
          </label>
        );
      })}
    </div>
  </fieldset>
);

const GabungPage = () => {
  const { authStatus, authInfo, session, profile, isFree, isTrial, canUpgrade, redeemPin, refreshMemberSession, startFreeAccount } = useAuth();
  const google   = useGoogleSignIn();
  const settings = useAppSettings();
  const tokens = useTokens();
  const toast    = useToast();
  const panelRef = useRef(null);
  const flashPromo = useFlashPromo();
  const flashInfo = useFlashEligible();
  // Selama Promo Akhir Tahun, tautan kupon Instagram lama ikut memakai promo itu.
  const instagramPromo = !flashPromo && new URLSearchParams(window.location.hash.split('?')[1]).get('promo') === 'instagram';
  useEffect(() => { window.logFunnel?.('view_gabung'); }, []);
  // Jumlah member live dari server (sudah dibulatkan ke bawah, sama dengan badge di landing). Kosong → tanpa angka.
  const memberCount = Number.isFinite(settings.userCount) && settings.userCount > 0 ? `${settings.userCount.toLocaleString('id-ID')}+` : null;

  const [plan, setPlan]         = useState(planFromHash());
  const [step, setStep]         = useState(null); // null | pay | redeem  (menunggu bayar diatur useCheckout)
  const [pin, setPin]           = useState('');
  const [pinError, setPinError] = useState(null);
  const [redeeming, setRedeeming] = useState(false);
  const [startingFree, setStartingFree] = useState(false);
  const [freeError, setFreeError] = useState('');
  const rombongan    = rombonganEvent(settings);
  const [seats, setSeats] = useState(null);

  const signedOut    = authStatus === 'signed_out' || (authStatus === 'member' && !session);
  const noAccount    = authStatus === 'needs_activation';
  // Member trial belum membeli apa pun → halaman ini memperlakukannya sebagai calon pembeli, bukan member Library.
  const paidMember   = authStatus === 'member' && !!session && !canUpgrade;
  const email        = authInfo?.email || session?.email || '';
  const payOnline    = !!settings.payOnline;
  const aiPrice      = settings.aiPriceMonthly || null;
  const bundle       = aiBundle(settings);
  const offerAkun    = useWelcomeOffer();
  // Harga Spesial H-3 punya dua isi: hemat (80rb token) atau 100rb token (?isi=100). Pilihan 100rb menggantikan harga & token penawarannya.
  const [isi, setIsi] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] || '').get('isi') === '100' ? 'plus' : 'hemat');
  const isiPlus      = isi === 'plus' && !!offerAkun?.plus;
  const offer        = isiPlus ? { ...offerAkun, ...offerAkun.plus } : offerAkun;
  const partner      = usePartnerLink(session?.code);
  const [trialBusy, setTrialBusy]   = useState(false);
  const [trialError, setTrialError] = useState('');
  const affiliate    = useAffiliateRef(session?.code);
  // Potongan mitra dihitung dari harga yang sedang berlaku (event atau normal), sama seperti di server.
  const affiliateOffer = affiliate?.discount > 0
    ? { price: (imtihanPromoActive() ? IMTIHAN_PROMO.price : IMTIHAN_PRICE_IDR) - affiliate.discount, name: t('Ajakan {name}', { name: affiliate.name }), partner: true, affiliate: true, endsAt: null }
    : null;
  const bestOffer    = [offer, affiliateOffer].filter(Boolean).sort((a, b) => a.price - b.price)[0] || null;
  // Harga akun ini lebih murah dari harga mitranya: undangan mitra tidak ditampilkan supaya angkanya tidak berbeda dari yang ditagih.
  const mitraKalah   = !!offerAkun && !!affiliateOffer && offerAkun.price < affiliateOffer.price;
  const usePartner   = !paidMember && !isiPlus && !!partner?.priceLive && (!bestOffer || partner.price <= bestOffer.price);
  /* Pembeli lama bisa membeli Paket Imtihan lagi selama ada harga mitra atau kupon untuk akunnya (tokennya ditambahkan ke saldo).
     Tanpa itu ia membeli paket token biasa. Aturan yang sama dipakai server (handleCheckout, samePack). */
  const repeatPromo  = paidMember && !!tokens && !!bestOffer && bestOffer.price < (imtihanPromoActive() ? IMTIHAN_PROMO.price : IMTIHAN_PRICE_IDR);
  const buysImtihan  = !paidMember || repeatPromo;
  const imtihan      = imtihanBundle(settings, usePartner ? { price: partner.price, endsAt: partner.endsAt, name: t('Kelas {name}', { name: partner.name }), partner: true } : bestOffer);
  /* Tawaran Paket Imtihan ala "$100M Offers": hasil yang dijual, tumpukan nilai dengan harga asli kalau dibeli terpisah,
   bonus yang memang termasuk, dan Garansi Siap Imtihan (token kembali). */
const OfferStack = ({ pack, addons, price, onTake }) => {
  const [terms, setTerms] = useState(false);
  const v = valueStack({ pack, addons, libraryPrice: LIBRARY_PRICE_IDR, price });
  const BONUS = [t('Mode Imtihan: rencana harian tiap maddah sampai hari H'), t('Pola Soal Imtihan semua maddah + cocokkan dengan materimu'), t('Simulasi tahriri & syafawi yang dinilai seperti duktur'), t('Jadwal imtihan angkatan & kartu nilai untuk dibagikan')];
  // Label baris dari offer-value.js diterjemahkan di sini menurut id-nya.
  const rowLabel = (r) => r.id === 'library' ? t('Library semua maddah + bank soal, selamanya')
    : r.id === 'tokens' && pack?.tokens ? t('{n} token AI bulan ini', { n: formatTokens(pack.tokens) })
    : r.id === 'refill' && pack?.refill ? t('Bulan depan diisi ulang jadi {n} token', { n: formatTokens(pack.refill) })
    : r.label;
  return (
    <div className="max-w-3xl mx-auto mb-6 rounded-3xl border border-gold-500/35 overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(201,168,106,0.12), rgba(16,185,129,0.05) 60%, rgba(11,14,12,0))' }} data-offer-stack>
      <div className="p-5 md:p-6">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-300">Paket Imtihan</div>
        <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink leading-tight mt-1">{t('Siap semua maddah sebelum hari H')}</h2>
        <p className="text-sm text-ink-muted mt-1.5">{t('Bukan sekadar akses AI: rencana harian, latihan yang dinilai, dan bab yang paling sering keluar, dalam sekali bayar.')}</p>
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 divide-y divide-white/[0.06]">
          {v.rows.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="text-ink"><span className="text-emerald-300 mr-1.5">✓</span>{rowLabel(r)}</span>
              {r.price ? <span className="text-ink-soft tabular-nums whitespace-nowrap">{formatRupiah(r.price)}</span> : null}
            </div>
          ))}
          {BONUS.map(b => (
            <div key={b} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="text-ink"><span className="text-gold-300 mr-1.5">🎁</span>{b}</span>
              <span className="text-[11px] font-semibold text-gold-200 whitespace-nowrap">{t('termasuk')}</span>
            </div>
          ))}
          {v.separate && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white/[0.03]">
              <span className="text-[13px] text-ink-muted">{t('Kalau dibeli terpisah di Talqeeh')}</span>
              <span className="text-[14px] text-ink-soft line-through tabular-nums">{formatRupiah(v.separate)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-[14px] font-semibold text-ink">{t('Harga Paket Imtihan')}</span>
            <span className="text-right"><b className="text-xl text-gold-100 tabular-nums">{formatRupiah(price)}</b>{v.separate && v.separate > price && <span className="block text-[11.5px] text-emerald-300">{t('hemat {amount}', { amount: formatRupiah(v.separate - price) })}</span>}</span>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.07] p-4 flex gap-3" data-guarantee>
          <span className="text-2xl" aria-hidden>🛡️</span>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-ink">{t('Garansi Siap Imtihan')}</div>
            <p className="text-[12.5px] text-ink-muted leading-relaxed mt-0.5">{t('Ikuti rencana Mode Imtihan sampai minimal {pct}% tugasnya selesai. Kalau tetap merasa tidak terbantu,', { pct: GUARANTEE.minPct })} <b className="text-ink">{t('token sebanyak yang kamu dapat saat membeli kami berikan lagi')}</b>.</p>
            <button onClick={() => setTerms(open => !open)} className="text-[12px] text-emerald-300 underline mt-1.5">{terms ? t('Tutup syarat') : t('Lihat syaratnya')}</button>
            {terms && (
              <ul className="mt-2 text-[12px] text-ink-muted space-y-1 list-disc pl-4" data-guarantee-terms>
                <li>{t('Berlaku untuk pembelian Paket Imtihan (harga normal, promo, atau mitra).')}</li>
                <li>{t('Buat rencana di Mode Imtihan setelah membeli, lalu centang minimal {pct}% tugas sampai imtihan terakhir.', { pct: GUARANTEE.minPct })}</li>
                <li>{t('Klaim lewat tombol di Mode Imtihan, paling lambat {days} hari setelah imtihan terakhir. Admin mengecek centangan tugasmu.', { days: GUARANTEE.claimDays })}</li>
                <li>{t('Yang diberikan berupa token Talqeeh (bukan uang), sebanyak token Paket Imtihan yang kamu dapat saat membeli. Satu kali per akun.')}</li>
              </ul>
            )}
          </div>
        </div>
        {onTake && <button onClick={onTake} className="btn btn-primary w-full py-3 mt-4" data-offer-take>{t('Ambil Paket Imtihan · {price}', { price: formatRupiah(price) })}</button>}
      </div>
    </div>
  );
};

// Promo kilat (Promo Akhir Tahun): tagihannya memakai token promo, jadi yang tampil juga token promo.
  // Tawaran balik (hadiah untuk yang belum jadi bayar) juga memakai token promo.
  const flashPack    = tokens && !usePartner && (offer?.flash || offer?.comeback) && bestOffer === offer
    ? { ...tokens.imtihanPack, name: offer.comeback ? t('Paket Imtihan · Hadiah khusus') : t('Paket Imtihan · Promo Akhir Tahun'), tokens: offer.tokens, refill: offer.refill, months: offer.months } : null;
  // Lewat tautan mitra: tokennya sama banyak dengan promo (angkanya dari server, api/login.js mitraTokens).
  const mitraPack    = tokens && !usePartner && affiliateOffer && bestOffer === affiliateOffer && affiliate.pack ? { ...tokens.imtihanPack, ...affiliate.pack } : null;
  // Kupon (dari admin atau follow Instagram): token yang sama banyak juga, tanpa tampilan Promo Akhir Tahun.
  const kuponPack    = tokens && !usePartner && !flashPack && offer?.tokens && bestOffer === offer ? { ...tokens.imtihanPack, tokens: offer.tokens, refill: offer.refill, months: offer.months } : null;
  const imtihanPack  = flashPack || kuponPack || mitraPack || tokens?.imtihanPack;
  // Harga 100rb token = yang termurah antara penawaran akun ini dan harga mitranya, sama dengan yang ditagih server.
  const pilihToken   = tokens && !usePartner && offerAkun?.plus ? [
    { id: 'hemat', tokens: offerAkun.tokens, price: offerAkun.price },
    { id: 'plus', tokens: offerAkun.plus.tokens, price: Math.min(offerAkun.plus.price, affiliateOffer?.price || Infinity) },
  ] : null;
  const adminWa      = (settings.whatsapp || '').replace(/\D/g, '') || DEFAULT_ADMIN_WA;
  // Library + AI tanpa harga AI → hanya Library yang bisa dibayar sekarang.
  // Paket Imtihan berharga tetap (tidak bergantung harga AI bulanan).
  const rombonganSize = rombongan ? (rombongan.sizes.find(s => s.seats === seats) || rombongan.sizes[rombongan.sizes.length - 1]) : null;
  const payPlan      = plan === 'rombongan' && rombonganSize ? 'rombongan'
    : plan === 'imtihan' ? 'imtihan' : (plan === 'library_ai' && aiPrice ? 'library_ai' : 'library');
  const payTotal     = payPlan === 'rombongan' ? rombonganSize.price
    : payPlan === 'imtihan' ? imtihan.total : LIBRARY_PRICE_IDR + (payPlan === 'library_ai' ? aiPrice : 0);

  /* Promo Akhir Tahun aktif sendiri begitu pembeli sampai di langkah bayar Paket Imtihan (hitung mundur 15 menit dimulai di sini).
     Akun Google baru dibuatkan akun gratisnya dulu, karena promo dicatat per akun. Harga mitra/kekeluargaan tidak diganggu. */
  const [flashBusy, setFlashBusy] = useState(false);
  const flashTried = useRef({});
  const flashWanted = step === 'pay' && payPlan === 'imtihan' && !!flashPromo && !offer && !usePartner && !affiliateOffer && !window.readAffiliateRef?.();
  const flashStep = !flashWanted ? null : noAccount && !authInfo?.likelyLegacyMember ? 'account' : isFree && flashInfo ? 'start' : null;
  useEffect(() => {
    if (!flashStep || flashTried.current[flashStep]) return;
    flashTried.current[flashStep] = true;
    setFlashBusy(true);
    (flashStep === 'account' ? startFreeAccount() : startFlashOffer()).catch(() => {}).finally(() => setFlashBusy(false));
  }, [flashStep]);

  // Tagihan Library/Library+AI yang sedang ditunggu (juga dilanjutkan setelah kembali dari Mayar).
  const checkout = useCheckout({
    plans: ['library', 'library_ai', 'ai', 'imtihan', 'rombongan', 'token'],
    enabled: !signedOut,
    onPaid: async (c) => {
      saveJoinPlanLocal(null);
      clearPartnerLink();
      if (c.plan === 'ai') {
        window.dispatchEvent(new Event('talqeeh:ai-status-changed'));
        toast.push(t('Pembayaran diterima — AI Partner aktif 30 hari!'));
        navigate('/ai-partner');
        return;
      }
      if (c.plan === 'rombongan') {
        window.dispatchEvent(new Event('talqeeh:ai-status-changed'));
        await refreshMemberSession();
        toast.push(t('Pembayaran diterima — Paket Imtihan-mu aktif. Bagikan kode ke teman-temanmu!'));
        navigate('/rombongan');
        return;
      }
      await refreshMemberSession(); // sesi berubah jadi Library → efek di bawah pindah ke Beranda
    },
  });
  const waiting = checkout.status === 'waiting' || checkout.status === 'timeout';

  // Member lama (pernah login pakai kode di browser ini) langsung ditawari PIN.
  useEffect(() => { if (noAccount && authInfo?.likelyLegacyMember) setStep('redeem'); }, [noAccount]);

  // Plan dari tautan (?plan=library) langsung membuka panel bayar untuk yang sudah login.
  useEffect(() => {
    if ((noAccount || canUpgrade) && ['library', 'library_ai', 'imtihan'].includes(plan) && step === null && !waiting) setStep('pay');
    if (plan === 'rombongan' && !rombongan) setPlan(null);
  }, [noAccount, canUpgrade]);
  // Pembeli lama: harga mitra/kuponnya baru diketahui setelah dimuat dari server.
  useEffect(() => { if (repeatPromo && plan === 'imtihan' && step === null && !waiting) setStep('pay'); }, [repeatPromo]);

  useEffect(() => {
    if (step || waiting) setTimeout(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [step, waiting]);

  // Pembayaran/PIN berhasil → akun berbayar.
  const paidPlan = checkout.status === 'paid' ? checkout.checkout?.plan : null;
  useEffect(() => {
    if (!paidMember || (!step && !paidPlan)) return;
    saveJoinPlanLocal(null);
    if (paidPlan === 'ai' || paidPlan === 'rombongan') return;
    const withAi = paidPlan === 'library_ai' || paidPlan === 'imtihan' || paidPlan === 'token';
    toast.push(paidPlan === 'token' || (withAi && tokens) ? t('Selamat, Library & token AI-mu sudah aktif!') : withAi ? t('Selamat, Library & AI Partner-mu sudah aktif!') : t('Selamat, akses Library-mu sudah aktif!'));
    navigate(withAi ? '/ai-partner' : '/dashboard');
  }, [paidMember, paidPlan]);

  const requireLogin = (nextPlan) => {
    saveJoinPlanLocal(nextPlan);
    setPlan(nextPlan);
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: true } }));
  };

  // Paket token: langsung ke checkout (layar ringkasan Talqeeh tampil sebelum pindah ke Mayar).
  const chooseToken = (packId) => {
    // Paket terbesar untuk yang belum punya Library = Paket Imtihan, supaya harga kupon/promo/mitra ikut berlaku.
    if (buysImtihan && packId === tokens?.big?.id) { choosePaid('imtihan'); return; }
    // Belum login: pilihan paket disimpan dulu, lalu otomatis dilanjutkan ke pembayaran setelah login Google.
    if (signedOut) {
      // Alamat ikut mencatat pilihan ini, supaya ?plan= sebelumnya tidak mengalahkannya sesudah login.
      window.history.replaceState(null, "", `#/gabung?plan=token&pack=${packId}`);
      requireLogin(`token:${packId}`);
      return;
    }
    checkout.start('token', { pack: packId });
  };
  // Kembali dari login dengan paket token yang sudah dipilih → langsung buka pembayarannya (sekali).
  const resumedPack = useRef(false);
  useEffect(() => {
    const pack = packFromHash();
    if (!pack || signedOut || resumedPack.current || waiting || !tokens || authStatus === 'loading') return;
    if (!tokens.packs.some(p => p.id === pack)) return;
    resumedPack.current = true;
    saveJoinPlanLocal(null);
    chooseToken(pack);
  }, [signedOut, authStatus, !!tokens]);
  const choosePaid = (nextPlan) => {
    if (signedOut) { requireLogin(nextPlan); return; }
    if (paidMember && tokens && !(repeatPromo && nextPlan === 'imtihan')) { if (nextPlan === 'library') navigate('/dashboard'); else chooseToken(tokens.big.id); return; }
    if (paidMember && !repeatPromo) {
      if (nextPlan === 'library_ai' || nextPlan === 'imtihan') window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library_ai' } }));
      else navigate('/dashboard');
      return;
    }
    setPlan(nextPlan);
    setStep('pay');
  };

  const chooseFree = async () => {
    if (signedOut) { requireLogin('free'); return; }
    setStartingFree(true);
    setFreeError('');
    const r = await startFreeAccount();
    setStartingFree(false);
    if (!r.ok) { setFreeError(t('Gagal membuat akun gratis. Coba lagi sebentar, atau hubungi admin.')); return; }
    saveJoinPlanLocal(null);
    toast.push(t('Akun gratismu sudah aktif. Selamat belajar!'));
    navigate('/dashboard');
  };

  const openPayment = () => {
    setStep(null);
    const opts = payPlan === 'rombongan' ? { seats: rombonganSize.seats } : payPlan === 'imtihan' && !paidMember && partner?.priceLive ? { partner: partner.slug } : {};
    checkout.start(payPlan, { ...opts, ...(payPlan === 'imtihan' && isiPlus ? { tokenPlus: true } : {}), amount: payTotal, ...(payPlan === 'imtihan' && tokens ? { isi: imtihanPack } : {}) });
  };
  /* Tautan langsung bayar (?plan=imtihan&bayar=1): masuk dulu kalau belum, lalu tagihan harga khusus akun ini dibuat sendiri, sekali.
     Tidak ada harga khusus (masanya habis / sudah dipakai) → halaman biasa, supaya tidak ada tagihan harga normal yang dibuat diam-diam. */
  const [direct, setDirect] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] || '').get('bayar') === '1');
  const [offerReady, setOfferReady] = useState(null);
  const directTried = useRef({});
  useEffect(() => {
    if (!direct || !session?.code) return;
    window.loadWelcomeOffer(session.code).then(() => setOfferReady(session.code));
  }, [direct, session?.code]);
  useEffect(() => {
    if (!direct || authStatus === 'loading') return;
    if (signedOut) {
      if (!directTried.current.login) { directTried.current.login = true; requireLogin(isi === 'plus' ? 'imtihan_bayar100' : 'imtihan_bayar'); setPlan('imtihan'); }
      return;
    }
    if (noAccount) {
      if (authInfo?.likelyLegacyMember) { setDirect(false); return; }
      if (!flashTried.current.account) { flashTried.current.account = true; startFreeAccount().catch(() => {}); }
      return;
    }
    if (!session?.code || offerReady !== session.code || !tokens || !payOnline) return;
    setDirect(false);
    window.history.replaceState(null, '', `#/gabung?plan=imtihan${isi === 'plus' ? '&isi=100' : ''}`);   // muat ulang / kembali dari Mayar tidak membuat tagihan lagi
    if (!offer || !buysImtihan) return;
    const lama = waiting ? checkout.checkout : null;
    if (lama?.link && lama.plan === 'imtihan' && Number(lama.amount) <= imtihan.total && !(isiPlus && Number(lama.tokens) < offer.tokens)) { checkout.reopen(); return; }
    if (waiting) checkout.cancel();
    openPayment();
  }, [direct, authStatus, noAccount, signedOut, session?.code, offerReady, !!tokens, payOnline]);
  // Rombongan boleh dibeli member Library juga (bagian pembeli menambah masa AI Partner).
  const chooseRombongan = (n) => {
    setSeats(n);
    if (signedOut) { requireLogin('rombongan'); return; }
    setPlan('rombongan');
    setStep('pay');
  };

  // Peserta kelas mengaktifkan akun trial sendiri, lalu langsung praktik di AI Partner.
  const startClassTrial = async () => {
    if (signedOut) { requireLogin('imtihan'); return; }
    setTrialBusy(true);
    setTrialError('');
    try {
      if (noAccount) {
        const made = await startFreeAccount();
        if (!made.ok) { setTrialError(t('Gagal membuat akun. Coba lagi sebentar.')); return; }
      }
      const res = await window.authFetch('/api/login?action=class-trial', { method: 'POST', body: JSON.stringify({ slug: partner.slug }) });
      const d = await res.json().catch(() => ({}));
      if (!d.ok) { setTrialError(CLASS_TRIAL_ERRORS()[d.status] || t('Gagal mengaktifkan trial. Coba lagi sebentar.')); return; }
      window.dispatchEvent(new Event('talqeeh:ai-status-changed'));
      toast.push(t('Akun trial {n} jam aktif. Selamat praktik!', { n: partner.trialHours }));
      navigate('/ai-partner');
    } catch {
      setTrialError(t('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.'));
    } finally {
      setTrialBusy(false);
    }
  };

  const pinComplete = pin.replace(/-/g, '').length === 8;
  const handleRedeem = async (e) => {
    e?.preventDefault();
    if (!pinComplete || redeeming) return;
    setRedeeming(true);
    setPinError(null);
    const r = await redeemPin(pin);
    setRedeeming(false);
    if (r.ok) toast.push(t('Akun berhasil terhubung. Selamat datang kembali!'));
    // ACTIVATION_ERRORS ada di layout.jsx; teks statisnya ikut diterjemahkan lewat kamus gabung.
    else setPinError(t(ACTIVATION_ERRORS[r.status] || ACTIVATION_ERRORS.error));
  };

  const askPinMessage = encodeURIComponent(t("Assalamu'alaikum admin Talqeeh, saya member lama dan mau pindah ke login Google ({email}). Mohon dikirimkan PIN aktivasi 🙏", { email }));

  if (authStatus === 'loading') {
    return <div className="container-x py-16"><div className="card-glass p-6 max-w-xl mx-auto"><Skeleton lines={3}/></div></div>;
  }

  return (
    <div className="page-enter">
      {instagramPromo && !waiting && (
        <Section className="pt-6">
          <div className="card-glass p-5 max-w-2xl mx-auto border border-emerald-400/30">
            <h2 className="text-lg font-semibold text-ink">{t('Promo Instagram · Paket Imtihan {price}', { price: formatRupiah(OFFER_COUPON_PRICE) })}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {paidMember
                ? t('Akun ini sudah punya akses berbayar. Kupon Instagram tersedia untuk akun gratis yang memenuhi syarat.')
                : offer?.code
                  ? t('Kupon sudah aktif. Harga yang berlaku tampil di ringkasan pembayaran.')
                  : t('Harga promo aktif otomatis setelah kamu masuk dengan akun gratis yang memenuhi syarat.')}
            </p>
            {signedOut && (
              <button type="button" onClick={() => requireLogin('imtihan')} className="mt-3 font-semibold text-emerald-400 underline underline-offset-2">
                {t('Masuk untuk klaim kupon')}
              </button>
            )}
          </div>
        </Section>
      )}
      {(!paidMember || (repeatPromo && affiliateOffer)) && !waiting && !usePartner && affiliate && !mitraKalah && (
        <AffiliateInviteModal affiliate={affiliate} signedOut={signedOut} isi={mitraPack ? (paidMember ? imtihanAi(mitraPack) : t('Library selamanya + {ai}', { ai: imtihanAi(mitraPack) })) : paidMember ? t('Token AI, isi ulang bulanan') : null} normal={affiliateOffer ? affiliateOffer.price + affiliate.discount : IMTIHAN_PRICE_IDR}
          onLogin={() => { window.logFunnel?.('click_pay', 'ref_invite_login'); requireLogin('imtihan'); }}
          onPay={() => { window.logFunnel?.('click_pay', 'ref_invite'); choosePaid('imtihan'); }}/>
      )}
      {flashPromo && !waiting && !step && !offer && !usePartner && !affiliate && (signedOut || noAccount || flashInfo) && (
        <Section className="pt-6">
          <FlashPromoCard promo={flashPromo} className="max-w-3xl mx-auto" cta={signedOut ? t('Masuk & ambil promo') : t('Ambil promo')}
            onTake={() => { window.logFunnel?.('click_pay', 'flash_card'); choosePaid('imtihan'); }}
            onPlus={() => { window.logFunnel?.('click_pay', 'flash_card_plus'); setIsi('plus'); if (signedOut) requireLogin('imtihan_bayar100'); else choosePaid('imtihan'); }}/>
        </Section>
      )}
      {buysImtihan && !waiting && imtihan.promo?.endsAt && (
        <DeadlineBar promo={imtihan.promo} total={imtihan.total} hideCta={step === 'pay' && plan === 'imtihan'}
          onTake={() => { window.logFunnel?.('click_pay', 'deadline_bar'); choosePaid('imtihan'); }}/>
      )}
      {/* Hero */}
      <Section className="pt-8 md:pt-14 pb-6 text-center relative">
        <div className="absolute inset-x-0 top-0 h-72 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,106,0.16), transparent 65%)' }}/>
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] mb-4"
            style={{ background: 'rgba(201,168,106,0.12)', color: GOLD, border: '1px solid rgba(201,168,106,0.3)' }}>
            <Icon name="mosque" className="w-3.5 h-3.5" style={{ stroke: GOLD }}/> {t('Gabung Talqeeh')}
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight mb-3 max-w-3xl mx-auto">
            {canUpgrade
              ? <>{t('Buka semua yang kamu butuhkan untuk')} <span style={{ color: GOLD }}>{t('lulus imtihan')}</span></>
              : <>{t('Belajar muqarrar Azhar jadi')} <span style={{ color: GOLD }}>{t('lebih terarah')}</span> {t('dengan AI')}</>}
          </h1>
          <p className="text-ink-muted max-w-2xl mx-auto">
            {isTrial
              ? t('Aksesmu sekarang masih trial (sementara). Ambil Paket Imtihan supaya Library jadi milikmu selamanya, plus {ai} tanpa kuota bulanan.', { ai: imtihanAi(imtihanPack) })
              : isFree
              ? t('Kamu sedang memakai akun gratis. Paket Imtihan membuka semua maddah, bank soal, dan persiapan imtihan selamanya, plus {ai} — sekali bayar.', { ai: imtihanAi(imtihanPack) })
              : t('{maddah} maddah, {prompts} prompt siap pakai, bank soal imtihan, dan AI Partner yang paham teks Arab. Mulai gratis, upgrade kapan saja.', { maddah: CATALOG.maddah, prompts: CATALOG.prompts })}
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-w-3xl mx-auto mt-7">
            {[
              [CATALOG.maddah, t("maddah S1 + Ma'had"), GOLD],
              [CATALOG.prompts, t('template prompt'), GOLD],
              memberCount && [memberCount, t('member Masisir'), EMERALD],
              ['8', t('dimensi Profil Belajar'), SKY],
            ].filter(Boolean).map(([n, label, c]) => (
              <div key={label} className="card-glass px-3 py-3">
                <div className="font-display text-2xl font-semibold" style={{ color: c }}>{n}</div>
                <div className="text-[11px] text-ink-muted">{label}</div>
              </div>
            ))}
          </div>

          {canUpgrade && <PersonalRecap profile={profile}/>}

          {email && (
            <div className="inline-flex items-center gap-2 mt-6 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-ink-muted">
              {t('Masuk sebagai')} <span className="text-ink">{email}</span>
              <button onClick={google.switchAccount} className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">{t('ganti')}</button>
            </div>
          )}
        </div>
      </Section>

      {/* Paket */}
      <Section className="pt-4 pb-8">
        {affiliate && (!paidMember || (repeatPromo && affiliateOffer)) && !usePartner && (
          <div className="card-glass p-4 max-w-3xl mx-auto mb-8 text-sm text-ink-muted flex items-center gap-3" style={{ border: '1px solid rgba(201,168,106,0.3)' }}>
            <Icon name="users" className="w-5 h-5 flex-shrink-0" style={{ stroke: GOLD }}/>
            <span>
              {t('Kamu diajak oleh')} <span className="text-ink">{affiliate.name}</span>
              {affiliate.discount > 0 && !mitraKalah ? <>, {t('jadi Paket Imtihan-mu lebih hemat')} <b className="text-gold-200">{formatRupiah(affiliate.discount)}</b>.</> : '.'}
              {signedOut && affiliate.discount > 0 ? ` ${t('Potongannya berlaku setelah kamu masuk dengan Google.')}` : ''}
            </span>
          </div>
        )}
        {partner && !partner.priceLive && !paidMember && (
          <div className="card-glass p-5 max-w-3xl mx-auto mb-8 text-sm text-ink-muted" style={{ border: '1px solid rgba(62,207,142,0.25)' }}>
            {t('Kamu mendaftar lewat')} <span className="text-ink">{partner.name}</span>. {t('Buat akun gratis dulu, lalu harga khusus dan akun trial dibuka di hari kelas.')}
          </div>
        )}
        {partner?.trialOpen && (
          <div className="card-glass p-5 max-w-3xl mx-auto mb-8" style={{ border: '1px solid rgba(62,207,142,0.35)' }}>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[220px]">
                <div className="font-display text-lg font-semibold text-ink">{t('Akun trial {n} jam untuk peserta kelas', { n: partner.trialHours })}</div>
                <p className="text-sm text-ink-muted mt-1">{t('Gratis, dari kelas bersama {name}. Aktifkan sekarang, lalu praktik dengan diktatmu sendiri.', { name: partner.name })}</p>
              </div>
              <button onClick={startClassTrial} disabled={trialBusy} className={`btn btn-primary text-sm px-5 py-3 ${trialBusy ? 'opacity-60 cursor-wait' : ''}`}>
                {trialBusy ? t('Mengaktifkan…') : signedOut ? t('Masuk dan aktifkan trial') : t('Aktifkan trial')}
              </button>
            </div>
            {trialError && <p className="text-sm text-amber-300 mt-3">{trialError}</p>}
          </div>
        )}
        {paidMember && !step && (
          <div className="card-glass p-5 max-w-3xl mx-auto mb-8 flex items-center gap-4 flex-wrap" style={{ border: '1px solid rgba(62,207,142,0.3)' }}>
            <Icon name="check" className="w-5 h-5" style={{ stroke: EMERALD }}/>
            <div className="flex-1 min-w-[200px] text-sm text-ink">{tokens ? t('Kamu sudah punya Library. Beli token kalau mau memakai AI Partner; token tidak hangus.') : t('Kamu sudah member Library. Tambah AI Partner kalau mau belajar langsung dari materimu.')}</div>
            <button onClick={() => navigate('/dashboard')} className="btn btn-ghost text-sm px-4 py-2">{t('Ke Beranda')}</button>
          </div>
        )}
        {tokens && !paidMember && <HowToJoin step={signedOut ? 1 : 3} adminWa={adminWa}/>}
        {tokens && <WhyAiPartner tokens={tokens}/>}
        {!paidMember && window.SocialProof && <window.SocialProof compact className="max-w-3xl mx-auto mb-4"/>}
        {pilihToken && buysImtihan && !step && !waiting && <PilihToken pilihan={pilihToken} nilai={isi} onPilih={setIsi} className="max-w-3xl mx-auto mb-6"/>}
        {!paidMember && tokens && imtihanPack && !step && <OfferStack pack={imtihanPack} addons={tokens.addons} price={imtihan.total} onTake={() => choosePaid('imtihan')}/>}
        <div className="grid md:grid-cols-3 gap-5 md:gap-4 max-w-6xl mx-auto items-stretch md:pt-4">
          <PlanCard color={SKY} icon="leaf" title={tokens?.freeName || t('Gratis')} tagline={t('Coba dulu, rasakan bedanya')}
            price="Rp 0" sub={t('Tanpa kartu · tanpa pembayaran')} items={freeItems(tokens)}
            current={isFree} selected={plan === 'free'} ctaClass="btn btn-ghost"
            cta={startingFree ? t('Menyiapkan akun…') : paidMember ? t('Sudah termasuk di Library') : isTrial ? t('Kamu sedang trial') : t('Mulai gratis')}
            onClick={paidMember || isTrial ? () => navigate('/dashboard') : chooseFree}/>
          {tokens ? (
            <>
              {/* Model token: dua paket, yang membedakan hanya jumlah tokennya. Pembeli baru memakai plan 'imtihan' untuk
                  paket besar (harga kupon/mitra/kekeluargaan berlaku); yang sudah punya Library membeli plan 'token'. */}
              <PlanCard className="order-first md:order-none" color={EMERALD} icon="sparkles" recommended
                badge={!paidMember && flashPack ? `⚡ ${t('Promo Akhir Tahun')}` : buysImtihan && imtihan.promo ? (imtihan.promo.personal ? `🎁 ${t('Khusus untukmu')}` : imtihan.promo.affiliate ? `🤝 ${imtihan.promo.name}` : t('Promo {name}', { name: imtihan.promo.name })) : t('Paling hemat per token')}
                title={(buysImtihan ? imtihanPack : tokens.big).name} tagline={`${packText(buysImtihan ? imtihanPack : tokens.big, { short: true })}${packMonthly(buysImtihan ? imtihanPack : tokens.big) ? ` ${t('bulan depan')}` : ''}`}
                strike={buysImtihan && imtihan.promo ? formatRupiah(imtihan.promo.normal) : undefined}
                price={formatRupiah(buysImtihan ? imtihan.total : tokens.big.price)} idr={buysImtihan ? imtihan.total : tokens.big.price} priceNote={t('sekali bayar')}
                sub={paidMember ? t('Token AI, isi ulang bulanan') : t('Library selamanya + token AI dengan isi ulang bulanan')}
                items={tokenItems(buysImtihan ? imtihanPack : tokens.big, tokens.guide, !paidMember)} selected={plan === 'imtihan'} ctaClass="btn btn-primary"
                cta={t('Ambil {name} · {price}', { name: (buysImtihan ? imtihanPack : tokens.big).name, price: formatRupiah(buysImtihan ? imtihan.total : tokens.big.price) })}
                onClick={() => (buysImtihan ? choosePaid('imtihan') : chooseToken(tokens.big.id))}/>
              <PlanCard color={GOLD} icon="layers" title={tokens.small.name} tagline={packText(tokens.small, { short: true })}
                price={formatRupiah(tokens.small.price)} idr={tokens.small.price} priceNote={t('sekali bayar')}
                sub={paidMember ? t('Dipakai kapan saja sampai habis') : t('Library selamanya + token yang tidak hangus')}
                items={tokenItems(tokens.small, tokens.guide, !paidMember)} ctaClass="btn btn-gold"
                cta={t('Ambil {name} · {price}', { name: tokens.small.name, price: formatRupiah(tokens.small.price) })}
                onClick={() => chooseToken(tokens.small.id)}
                secondary={!paidMember && (
                  <button onClick={() => choosePaid('library')} className="mt-3 text-xs text-ink-muted hover:text-ink underline underline-offset-2">
                    {t('Cuma butuh Library tanpa AI? {price}, sekali bayar', { price: LIBRARY_PRICE })}
                  </button>
                )}/>
            </>
          ) : paidMember ? (
            <>
              <PlanCard color={GOLD} icon="bookOpen" title="Library" tagline={t('Semua bekal belajar & imtihan')}
                price={LIBRARY_PRICE} sub={t('Sekali bayar · akses selamanya')}
                items={LIBRARY_ITEMS()} current selected={plan === 'library'} ctaClass="btn btn-gold"
                cta={t('Pilih Library')} onClick={() => choosePaid('library')}/>
              {/* Sudah punya Library (termasuk Paket Imtihan yang masanya habis): cukup bayar AI Partner — paket 'ai',
                  harga tetap AI_RENEW_PRICE_IDR per 30 hari. */}
              <PlanCard color={EMERALD} icon="sparkles" recommended badge={t('Untuk member Library')} title="AI Study Partner" tagline={t('Tambahan untuk Library-mu')}
                price={formatRupiah(AI_RENEW_PRICE_IDR)} priceNote={t('/ 30 hari')}
                sub={t('Library-mu sudah aktif — cukup bayar AI')}
                extra={
                  <p className="text-[11.5px] mb-5 -mt-2" style={{ color: EMERALD }}>
                    {t('Cuma sekitar {price}/hari · tanpa potongan otomatis, perpanjang kapan saja.', { price: formatRupiah(Math.ceil(AI_RENEW_PRICE_IDR / 30 / 100) * 100) })}
                  </p>
                }
                items={AI_BUNDLE_FEATURES.map(f => [t(f), true])} ctaClass="btn btn-primary"
                cta={t('Tambah AI Partner · {price}', { price: formatRupiah(AI_RENEW_PRICE_IDR) })} onClick={() => choosePaid('library_ai')}/>
            </>
          ) : (
            <>
              {/* Paket utama di tengah: persiapan sampai imtihan, sekali bayar. */}
              <PlanCard className="order-first md:order-none" color={EMERALD} icon="sparkles" recommended badge={imtihan.promo ? (imtihan.promo.personal ? `🎁 ${t('Khusus untukmu')}` : imtihan.promo.affiliate ? `🤝 ${imtihan.promo.name}` : t('Promo {name}', { name: imtihan.promo.name })) : t('Untuk persiapan imtihan')} title="Paket Imtihan" tagline={t('Library + AI, persiapan imtihan')}
                strike={imtihan.promo ? formatRupiah(imtihan.promo.normal) : undefined} saving={imtihan.promo ? (imtihan.promo.personal ? <>{t('Hangus dalam')} <OfferClock endsAt={imtihan.promo.endsAt}/></> : imtihan.promo.endLabel ? t('Sampai {date}', { date: imtihan.promo.endLabel }) : t('Hemat {amount}', { amount: formatRupiah(imtihan.promo.normal - imtihan.total) })) : undefined}
                price={formatRupiah(imtihan.total)} idr={imtihan.total} priceNote={t('sekali bayar')}
                sub={t('Library selamanya + {ai}', { ai: imtihanAi(imtihanPack) })}
                extra={<div className="mb-5 -mt-2"><ImtihanBreakdown bundle={imtihan}/></div>}
                items={AI_ITEMS()} selected={plan === 'imtihan'} ctaClass="btn btn-primary"
                cta={t('Ambil Paket Imtihan · {price}', { price: formatRupiah(imtihan.total) })} onClick={() => choosePaid('imtihan')}
                secondary={bundle && (
                  <button onClick={() => choosePaid('library_ai')} className="mt-3 text-xs text-ink-muted hover:text-ink underline underline-offset-2">
                    {t('Atau coba AI 30 hari dulu · Library + AI {price}', { price: formatRupiah(bundle.total) })}
                  </button>
                )}/>
              <PlanCard color={GOLD} icon="bookOpen" title="Library" tagline={t('Semua bekal belajar & imtihan')}
                price={LIBRARY_PRICE} sub={t('Sekali bayar · akses selamanya')}
                items={LIBRARY_ITEMS()} selected={plan === 'library'} ctaClass="btn btn-gold"
                cta={isFree ? t('Upgrade ke Library') : t('Pilih Library')} onClick={() => choosePaid('library')}/>
            </>
          )}
        </div>
        {tokens && paidMember && tokens.addons.length > 0 && (
          <div className="max-w-6xl mx-auto mt-5 card-glass p-5 flex items-center gap-4 flex-wrap" style={{ border: `1px solid ${GOLD}44` }}>
            <div className="flex-1 min-w-[220px]">
              <div className="text-ink font-medium">{t('Token hampir habis? Isi ulang di sini')}</div>
              <div className="text-sm text-ink-muted">{t('Khusus member Library, tanpa membayar Library lagi. Token langsung masuk ke saldomu dan tidak hangus.')}</div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {tokens.addons.map(a => (
                <button key={a.id} onClick={() => chooseToken(a.id)} disabled={checkout.status === 'creating'} className="btn btn-gold text-sm px-4 py-2.5 flex-col items-start !gap-0.5 text-left" data-refill={a.id}>
                  <span>{formatRupiah(a.price)} · +{formatTokens(a.tokens)} token</span>
                  <span className="text-[11px] font-normal opacity-80">{refillMeaning(a.tokens, tokens.guide)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {rombongan && <RombonganCard event={rombongan} seats={seats} onSeats={setSeats} onChoose={chooseRombongan}/>}
        {freeError && <div className="text-sm text-rose-400 text-center mt-4">{freeError}</div>}

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-7 text-xs text-ink-muted">
          {[
            ['shield', t('Bayar aman lewat Mayar')],
            ['refresh', t('Akses aktif otomatis')],
            ['grid', 'QRIS · Virtual Account · E-wallet'],
            ['heart', t('Progres gratis tetap tersimpan')],
          ].map(([icon, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <Icon name={icon} className="w-3.5 h-3.5 opacity-70"/>{label}
            </span>
          ))}
        </div>
        <PurchaseNote className="text-center mt-4"/>
        {!step && !waiting && <OverseasPayLink adminWa={adminWa} email={email} className="mt-6"/>}
      </Section>

      {/* Panel bayar / tunggu / PIN */}
      <Section sectionRef={panelRef} className="pb-10 scroll-mt-24">
        {step === 'pay' && !waiting && (
          <div className="card-glass-strong p-6 md:p-8 max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-semibold text-ink mb-1">{t('Bayar {item}', { item: payPlan === 'rombongan' ? t('Paket Rombongan {n} orang', { n: rombonganSize.seats }) : (/^paket/i.test(PLAN_LABELS[payPlan] || '') ? t(PLAN_LABELS[payPlan]) : t('paket {name}', { name: t(PLAN_LABELS[payPlan]) })) })}</h2>
            <p className="text-sm text-ink-muted mb-5">{t('Tagihan dibuat langsung untuk akun')} <span className="text-ink">{email}</span> {t('— tidak perlu isi data lagi.')}</p>
            {payPlan === 'imtihan' && isFree && (instagramPromo || !usePartner) && (
              <div className="mb-5 empty:hidden">
                {instagramPromo ? <DirectImtihanPromo/> : <ImtihanCouponPanel/>}
              </div>
            )}
            {pilihToken && payPlan === 'imtihan' && <PilihToken pilihan={pilihToken} nilai={isi} onPilih={setIsi} className="mb-5"/>}
            <div className="card-glass p-4 mb-5 text-sm space-y-2">
              {payPlan === 'rombongan' ? (
                <>
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('Paket Imtihan × {n} orang', { n: rombonganSize.seats })}</span><span className="text-ink">{t('{price}/orang', { price: formatRupiah(rombonganSize.perSeat) })}</span></div>
                  <p className="text-[11px] text-ink-soft">{t('Kamu langsung aktif. {n} kode untuk teman muncul setelah pembayaran — bagikan lewat WhatsApp.', { n: rombonganSize.seats - 1 })}</p>
                </>
              ) : payPlan === 'imtihan' && paidMember ? null : (
              <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('Library · akses selamanya')}</span><span className="text-ink">{LIBRARY_PRICE}</span></div>
              )}
              {payPlan === 'library_ai' && (
                <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('AI Partner · 30 hari pertama')}</span><span className="text-ink">{formatRupiah(aiPrice)}</span></div>
              )}
              {payPlan === 'imtihan' && (
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">{tokens ? <>{t('Token AI')} · {packText(imtihanPack, { short: true })}{packMonthly(imtihanPack) ? ` ${t('bulan depan')}` : ''}</> : <>{t('AI Partner · {n} hari', { n: IMTIHAN_AI_DAYS })}</>}</span>
                  <span className="text-ink">{formatRupiah(paidMember ? imtihan.total : imtihan.aiPart)}</span>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-white/10 pt-2 font-semibold"><span className="text-ink">{t('Total')}</span><span className="text-ink text-right">{formatRupiah(payTotal)} <Ringgit n={payTotal} className="text-xs font-normal text-ink-muted"/></span></div>
              {plan === 'library_ai' && !aiPrice && (
                <p className="text-[11px] text-amber-300/90 pt-1">{t('Harga AI Partner belum dibuka. Bayar Library dulu — AI Partner bisa ditambahkan nanti dari akunmu.')}</p>
              )}
              {(payPlan === 'library_ai' || payPlan === 'imtihan' || payPlan === 'rombongan') && (
                <p className="text-[11px] text-ink-soft pt-1">{tokens ? t('Token tidak hangus dan tidak ada potongan otomatis. Kalau habis, tinggal isi ulang kapan saja.') : t('AI Partner tidak diperpanjang otomatis. Perpanjang kapan saja dari akunmu.')}</p>
              )}
              {payPlan === 'imtihan' && imtihan.saving && !tokens && (
                <p className="text-[11px] pt-1" style={{ color: EMERALD }}>{t('Hemat {amount} dibanding beli terpisah.', { amount: formatRupiah(imtihan.saving) })}</p>
              )}
            </div>
            {payPlan === 'imtihan' && flashPack && (
              <div className="mb-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 flex items-center justify-between gap-3" data-flash-pay-clock>
                <span className="text-sm text-ink leading-snug">{t('Harga promo hangus dalam')}<span className="block text-xs text-ink-muted">{t('Setelah itu kembali ke {price}', { price: formatRupiah(offer.normal || imtihan.promo?.normal) })}</span></span>
                <OfferClock endsAt={offer.endsAt} className="text-3xl font-bold text-rose-100"/>
              </div>
            )}
            {payOnline ? (
              <>
                <button onClick={openPayment} disabled={checkout.status === 'creating' || flashBusy || (instagramPromo && payPlan === 'imtihan' && isFree && !offer)}
                  className={`btn btn-gold w-full text-base py-3.5 font-semibold ${checkout.status === 'creating' ? 'opacity-60 cursor-wait' : ''}`}>
                  {flashBusy ? t('Mengaktifkan harga promo…') : checkout.status === 'creating' ? t('Menyiapkan pembayaran…') : t('Bayar {price}', { price: formatRupiah(payTotal) })}
                </button>
                <p className="text-center text-[11px] text-ink-soft mt-2">QRIS · virtual account · e-wallet. {isFree ? t('Akun gratismu naik ke Library, progresmu tetap aman.') : isTrial ? t('Akses trial-mu jadi permanen, progresmu tetap aman.') : paidMember && payPlan === 'imtihan' ? t('Token langsung ditambahkan ke saldomu setelah pembayaran masuk.') : t('Akses aktif otomatis setelah pembayaran masuk.')}</p>
                <PurchaseNote className="text-center mt-1"/>
              </>
            ) : (
              <div className="card-glass p-4 text-sm text-ink-muted text-center">
                {t('Pembayaran online sedang disiapkan.')}{' '}
                <a href={`https://wa.me/${adminWa}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline underline-offset-2">{t('Hubungi admin')}</a>{' '}{t('untuk bergabung.')}
              </div>
            )}
            <OverseasPayLink adminWa={adminWa} email={email} amount={payTotal} className="mt-6 pt-5 border-t border-white/10"
              item={payPlan === 'rombongan' ? `Paket Rombongan ${rombonganSize.seats} orang` : PLAN_LABELS[payPlan]}/>
            <button onClick={() => setStep(null)} className="w-full text-center text-xs text-ink-soft hover:text-ink-muted mt-4">{t('Batal')}</button>
          </div>
        )}

        {checkout.status === 'error' && !waiting && (
          <div className="max-w-2xl mx-auto mt-3"><ErrorBox message={checkout.error}/></div>
        )}
        {checkout.status === 'expired' && (
          <div className="max-w-2xl mx-auto mt-3 text-center text-sm text-ink-muted">{t('Tagihan sebelumnya sudah kedaluwarsa. Pilih paket lagi untuk membuat tagihan baru.')}</div>
        )}

        {waiting && (
          <div className="card-glass-strong p-6 md:p-8 max-w-2xl mx-auto">
            <CheckoutWaiting checkout={checkout} email={email} adminWa={adminWa}
              betterPrice={(!paidMember || (repeatPromo && checkout.checkout?.plan === 'imtihan')) && checkoutOutpriced(checkout.checkout, imtihan.total, imtihanPack?.tokens) ? imtihan.total : null}
              onBetterPrice={() => { checkout.cancel(); setPlan('imtihan'); setStep('pay'); }}/>
          </div>
        )}
        <CheckoutPayModal checkout={checkout} email={email}/>

        {step === 'redeem' && (
          <form onSubmit={handleRedeem} className="card-glass-strong p-6 md:p-8 max-w-lg mx-auto">
            <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t('Masukkan PIN aktivasi')}</h2>
            <p className="text-sm text-ink-muted mb-5 leading-relaxed">
              {t('Untuk member lama atau member yang didaftarkan admin. PIN dikirim admin lewat WhatsApp — masukkan sekali untuk menghubungkan keanggotaan, catatan, dan progressmu ke akun Google')} <span className="text-ink">{email}</span>.
              {isFree && <span className="block text-amber-300/90 text-xs mt-2">{t('Akun gratismu akan diganti keanggotaan lama. Catatan & progres di akun gratis tidak ikut dipindah.')}</span>}
            </p>
            <input value={pin} onChange={e => { setPin(formatPinInput(e.target.value)); setPinError(null); }}
              placeholder="XXXX-XXXX" maxLength={9} autoComplete="one-time-code"
              className="code-input w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-xl text-ink text-center tracking-[0.3em] placeholder:text-ink-soft focus:outline-none"/>
            <ErrorBox message={pinError}/>
            <button type="submit" disabled={!pinComplete || redeeming}
              className={`btn btn-primary w-full mt-5 ${!pinComplete || redeeming ? 'opacity-50 cursor-not-allowed' : ''}`}>
              {redeeming ? t('Memverifikasi...') : t('Hubungkan akun')}
            </button>
            <div className="mt-4 flex flex-col items-center gap-2 text-xs">
              <a href={`https://wa.me/${adminWa}?text=${askPinMessage}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
                {t('Belum dapat PIN? Minta ke admin')}
              </a>
              <button type="button" onClick={() => setStep(null)} className="text-ink-soft hover:text-ink-muted">{t('Tutup')}</button>
            </div>
          </form>
        )}

        {step === 'group' && !signedOut && (
          <GroupRedeemForm onDone={() => navigate('/ai-partner')} onClose={() => setStep(null)}/>
        )}

        {!waiting && step !== 'group' && (
          <div className="text-center mt-6 text-sm flex flex-col items-center gap-2">
            <button onClick={() => (signedOut ? navigate('/rombongan') : setStep('group'))} className="text-sky-300 hover:text-sky-200 underline underline-offset-2">
              {t('Punya kode rombongan dari teman? Tukar di sini')}
            </button>
            {(noAccount || canUpgrade) && step !== 'redeem' && (
              <button onClick={() => setStep('redeem')} className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
                {t('Member lama? Masukkan PIN aktivasi dari admin')}
              </button>
            )}
          </div>
        )}
        {signedOut && (
          <div className="max-w-sm mx-auto mt-6 text-center">
            <p className="text-xs text-ink-soft mb-3">{t('Semua paket memakai akun Google sebagai identitas.')}</p>
            <GoogleButton onClick={google.start} loading={google.loading}/>
            <ErrorBox message={google.error}/>
          </div>
        )}
      </Section>

      {/* Kenapa Talqeeh */}
      <Section className="py-12 md:py-16">
        <div className="text-center mb-9">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t('Kenapa Talqeeh')}</div>
          <h2 className="font-display text-2xl md:text-4xl font-semibold text-ink leading-tight">{t('Dibuat khusus untuk Masisir, bukan AI umum')}</h2>
          <p className="text-ink-muted max-w-xl mx-auto mt-3 text-sm md:text-base">
            {t('ChatGPT bisa menjawab apa saja — Talqeeh menyiapkan jalannya: maddah yang tepat, prompt yang teruji, dan latihan yang mengarah ke imtihan.')}
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4 max-w-6xl mx-auto">
          {ADVANTAGES().map(a => (
            <div key={a.title} className="card-glass p-3.5 md:p-6 relative overflow-hidden min-w-0">
              <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full blur-3xl pointer-events-none" style={{ background: `${a.color}18` }}/>
              <div className="relative">
                <div className="flex flex-col-reverse md:flex-row items-start md:items-center md:justify-between gap-2 mb-3 md:mb-4">
                  <div className="w-9 h-9 md:w-11 md:h-11 rounded-xl flex items-center justify-center" style={{ background: `${a.color}1a`, border: `1px solid ${a.color}40` }}>
                    <Icon name={a.icon} className="w-5 h-5" style={{ stroke: a.color }}/>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ color: a.color, background: `${a.color}17` }}>{a.tag}</span>
                </div>
                <div className="font-display text-sm md:text-lg font-semibold text-ink mb-1.5 leading-snug">{a.title}</div>
                <p className="text-xs md:text-sm text-ink-muted leading-relaxed">{a.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Perbandingan */}
      <Section className="pb-12 md:pb-16">
        <div className="text-center mb-7">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t('Bandingkan paketnya')}</h2>
          <p className="text-sm text-ink-muted mt-2">{t('Semua yang kamu dapat, dalam satu tabel.')}</p>
        </div>
        <div className="card-glass-strong max-w-4xl mx-auto overflow-hidden">
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left font-medium text-ink-muted text-xs px-3 md:px-5 py-4 w-[34%] md:w-[40%]">{t('Fitur')}</th>
                {[[tokens?.freeName || t('Gratis'), SKY], ['Library', GOLD], [tokens ? t('Paket token') : 'Paket Imtihan', EMERALD]].map(([label, c]) => (
                  <th key={label} className="px-1.5 md:px-3 py-4 text-center font-display font-semibold text-xs md:text-sm leading-tight" style={{ color: c }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareRows(tokens && buysImtihan ? { ...tokens, big: { ...tokens.big, tokens: imtihanPack.tokens } } : tokens).map(([label, ...vals]) => (
                <tr key={label} className="border-b border-white/5 last:border-0">
                  <td className="px-3 md:px-5 py-3 text-ink text-[11px] md:text-[13px] leading-snug">{label}</td>
                  {vals.map((v, i) => (
                    <td key={i} className="px-1.5 md:px-3 py-3 text-center leading-tight" style={i === 1 ? { background: 'rgba(201,168,106,0.05)' } : undefined}>
                      <CompareCell value={v} color={[SKY, GOLD, EMERALD][i]}/>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-white/10">
                <td className="px-3 md:px-5 py-4 text-ink-muted text-xs">{t('Harga')}</td>
                <td className="px-1.5 md:px-3 py-4 text-center text-ink font-semibold text-xs md:text-sm">Rp 0</td>
                <td className="px-1.5 md:px-3 py-4 text-center text-ink font-semibold text-xs md:text-sm" style={{ background: 'rgba(201,168,106,0.05)' }}>{LIBRARY_PRICE}<div className="text-[10px] text-ink-soft font-normal">{t('sekali bayar')}</div></td>
                <td className="px-1.5 md:px-3 py-4 text-center text-ink font-semibold text-xs md:text-sm">{formatRupiah(imtihan.total)}<div className="text-[10px] text-ink-soft font-normal">{t('Library selamanya + {ai}', { ai: imtihanAi(imtihanPack) })}</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-ink-soft text-center mt-3 max-w-2xl mx-auto">
          {tokens ? <>*{t('Paket token sekaligus membuka Library selamanya.')} {t(TOKEN_RULES)} {t('Pemakaian token mengikuti panjang materi dan jawaban AI. Materi gratis maksimal ±10–15 halaman.')}</> : <>
          *{t("Paket Imtihan: materi baru, i'rab, pesan tutor, Tanya AI, dan baca foto sepuasnya selama {days} hari. Live Caption: 8 jam kuliah per 30 hari, mode Akurat dihitung 4×. Talkhis: {cap} muqarrar per paket, maksimal 1 per hari; tambahan Rp39.000/muqarrar atau Rp99.000/3 muqarrar. Materi gratis maksimal ±10–15 halaman.", { days: IMTIHAN_AI_DAYS, cap: IMTIHAN_TALKHIS_CAP })}</>}
        </p>
      </Section>

      {/* Testimoni */}
      <Section className="pb-12 md:pb-16">
        <div className="text-center mb-7">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{memberCount ? t('{n} member sudah merasakan manfaatnya', { n: memberCount }) : t('Masisir sudah merasakan manfaatnya')}</h2>
          <p className="text-sm text-ink-muted mt-2">{t('Dari Masisir, untuk Masisir.')}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-4 max-w-6xl mx-auto">
          {TESTIMONIALS().map(tm => (
            <div key={tm.text} className="card-glass p-3.5 md:p-5 flex flex-col gap-3 md:gap-4 min-w-0">
              <div className="flex gap-0.5">
                {[0, 1, 2, 3, 4].map(i => <Icon key={i} name="star" className="w-3.5 h-3.5" style={{ stroke: '#fbbf24', fill: '#fbbf24' }}/>)}
              </div>
              <p className="text-xs md:text-sm text-ink leading-relaxed flex-1">“{tm.text}”</p>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-black" style={{ background: tm.color }}>M</div>
                <div>
                  <div className="text-xs font-medium text-ink">{t('Member Talqeeh')}</div>
                  <div className="text-[11px] text-ink-soft">Al-Azhar Cairo</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section className="pb-12 md:pb-16">
        <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink text-center mb-7">{t('Pertanyaan yang sering muncul')}</h2>
        <div className="max-w-2xl mx-auto space-y-2.5">
          {faqs(tokens).map(([q, a]) => <FaqItem key={q} q={q} a={a}/>)}
        </div>
      </Section>

      {/* Ajakan penutup */}
      {!paidMember && (
        <Section className="pb-16">
          <div className="card-glass-strong max-w-4xl mx-auto p-7 md:p-10 text-center relative overflow-hidden"
            style={{ border: '1px solid rgba(201,168,106,0.35)' }}>
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse at 50% 120%, rgba(201,168,106,0.18), transparent 60%)' }}/>
            <div className="relative">
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-2">
                {isFree ? t('Siap buka semua maddah?') : t('Imtihan berikutnya, datang lebih siap.')}
              </h2>
              <p className="text-sm text-ink-muted mb-6 max-w-lg mx-auto">
                {isFree
                  ? t('Upgrade sekali {price}, semua maddah, bank soal, dan Siap Imtihan terbuka selamanya.', { price: LIBRARY_PRICE })
                  : t('Mulai gratis hari ini, atau langsung buka semuanya dengan Library {price} sekali bayar.', { price: LIBRARY_PRICE })}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                <button onClick={() => choosePaid('library')} className="btn btn-gold flex-1 py-3.5 text-sm font-semibold justify-center">
                  {isFree ? t('Upgrade ke Library') : t('Pilih Library · {price}', { price: LIBRARY_PRICE })}
                </button>
                {!isFree && (
                  <button onClick={chooseFree} disabled={startingFree} className="btn btn-ghost flex-1 py-3.5 text-sm font-semibold justify-center">
                    {startingFree ? t('Menyiapkan akun…') : t('Coba gratis dulu')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </Section>
      )}
    </div>
  );
};

/* ── Halaman Rombongan: kode untuk teman (pembeli) + tukar kode (teman) ── */
const RombonganPage = () => {
  const { authStatus, session, authInfo } = useAuth();
  const google = useGoogleSignIn();
  const settings = useAppSettings();
  const tokens = useTokens();
  const toast = useToast();
  const [codes, setCodes] = useState(null);
  const signedOut = authStatus === 'signed_out' || (authStatus === 'member' && !session);
  const email = authInfo?.email || session?.email || '';
  useEffect(() => {
    if (signedOut || authStatus === 'loading') return;
    let alive = true;
    window.getGroupCodes().then(c => { if (alive) setCodes(c); });
    return () => { alive = false; };
  }, [signedOut, authStatus]);
  const link = `${window.location.origin}/#/gabung`;
  const shareText = (code) => encodeURIComponent(
    t("Assalamu'alaikum! Aku sudah bayarin Paket Imtihan Talqeeh buat kamu (Library + {ai}).", { ai: imtihanAi() }) + ' ' +
    t('Buka {link}, login pakai Google, lalu pilih "Punya kode rombongan dari teman?" dan masukkan kode: {code}', { link, code }));
  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); toast.push(t('Kode {code} disalin', { code })); } catch { toast.push(code); }
  };
  const rombongan = rombonganEvent(settings);
  // Setelah login Google (termasuk akun baru yang otomatis dibuatkan akun gratis), kembali ke halaman ini.
  const loginHere = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/rombongan', at: Date.now() })); } catch {}
    google.start();
  };

  if (authStatus === 'loading') {
    return <div className="container-x py-16"><div className="card-glass p-6 max-w-xl mx-auto"><Skeleton lines={3}/></div></div>;
  }
  return (
    <div className="page-enter">
      <Section className="pt-8 md:pt-14 pb-16">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] mb-4"
            style={{ background: 'rgba(96,165,250,0.12)', color: SKY, border: '1px solid rgba(96,165,250,0.3)' }}>
            <Icon name="users" className="w-3.5 h-3.5" style={{ stroke: SKY }}/> Paket Rombongan
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight mb-2">{t('Belajar bareng teman serumah')}</h1>
          <p className="text-ink-muted mb-8">{t('Kode di bawah untuk teman-temanmu. Tiap kode memberi satu akun Paket Imtihan (Library selamanya + {ai}).', { ai: imtihanAi() })}</p>

          {signedOut ? (
            <div className="card-glass p-6 text-center">
              <p className="text-sm text-ink-muted mb-4">{t('Login dengan Google untuk melihat kode rombonganmu atau menukar kode dari teman.')}</p>
              <div className="max-w-sm mx-auto"><GoogleButton onClick={loginHere} loading={google.loading}/></div>
              <ErrorBox message={google.error}/>
            </div>
          ) : (
            <>
              {codes === null ? (
                <div className="card-glass p-6"><Skeleton lines={3}/></div>
              ) : codes.length ? (
                <div className="card-glass-strong p-5 md:p-6 mb-8">
                  <div className="text-xs uppercase tracking-wider text-sky-300 mb-3">{t('Kode untuk teman · {n} belum dipakai', { n: codes.filter(c => !c.redeemedAt).length })}</div>
                  <ul className="divide-y divide-white/8">
                    {codes.map(c => (
                      <li key={c.code} className="py-3 flex items-center gap-3 flex-wrap">
                        <span className={`font-mono text-base tracking-wider ${c.redeemedAt ? 'text-ink-soft line-through' : 'text-ink'}`}>{c.code}</span>
                        <span className="text-[11px] text-ink-muted flex-1 min-w-[140px]">{c.redeemedAt ? t('Dipakai {who}', { who: c.redeemedBy || '' }).trim() : t('Belum dipakai')}</span>
                        {!c.redeemedAt && (
                          <span className="flex gap-2">
                            <button onClick={() => copy(c.code)} className="btn btn-ghost text-xs px-3 py-1.5">{t('Salin')}</button>
                            <a href={`https://wa.me/?text=${shareText(c.code)}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary text-xs px-3 py-1.5">{t('Kirim via WA')}</a>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-ink-soft mt-3">{t('Kode tidak bisa dipakai akunmu sendiri ({email}). Satu akun teman hanya bisa menukar satu kode.', { email })}</p>
                </div>
              ) : (
                <div className="card-glass p-5 mb-8 text-sm text-ink-muted">
                  {t('Belum ada kode rombongan di akun ini.')}{' '}
                  {rombongan
                    ? <button onClick={() => navigate('/gabung?plan=rombongan')} className="text-sky-300 underline underline-offset-2">{t('Beli Paket Rombongan')}</button>
                    : t('Paket Rombongan hanya dibuka saat event.')}
                </div>
              )}
              <GroupRedeemForm onDone={() => navigate('/ai-partner')}/>
            </>
          )}
        </div>
      </Section>
    </div>
  );
};

window.GabungPage = GabungPage;
window.useAffiliateRef = useAffiliateRef; // dipakai juga halaman coba (/mulai)
window.markAffiliateInviteSeen = (slug) => { markInviteSeen(slug, 'out'); markInviteSeen(slug, 'in'); };
window.RombonganPage = RombonganPage;
