/* Talqeeh — pilihan paket untuk calon pembeli, dipakai halaman depan dan Gabung supaya angkanya selalu sama.
   Urutannya: kesulitan belajar yang dibantu (tiap baris punya fiturnya), isi paket dengan harga aslinya kalau dibeli terpisah, harga paket, garansi, baru pilihan lain.
   Semua angka dihitung dari harga yang sedang berlaku (offer-value.js). Jangan menulis angka, stok, atau tenggat karangan di sini. */
import React, { useState } from 'react';
import { t, addDict, uiLang } from '../i18n.js';
import { Ringgit } from './ringgit.jsx';
import { HARGA_MAIN, HARGA_STORY, TAUTAN_COBA, rapat } from '../bonus-harga.js';
import { DiskonAktif, bonusAktif } from './bonus-story.jsx';
import { valueStack, priceAngles, GUARANTEE } from '../offer-value.js';
import { totalTermin, hargaTetap } from '../termin.js';

addDict('ms', {
  'Mau bayar lebih murah?': 'Mahu bayar lebih murah?',
  'Bisa jadi {price} lewat promo di bawah.': 'Boleh jadi {price} melalui promosi di bawah.',
  'Story + tag @talqeeh': 'Story + tag @talqeeh',
  'Rekam belajarmu, kirim screenshot-nya, langsung dicek otomatis.': 'Rakam pembelajaran anda, hantar tangkapan layarnya, terus disemak automatik.',
  'Lihat caranya': 'Lihat caranya',
  'Main Boardgame 1 ronde': 'Main Boardgame 1 pusingan',
  '3 putaran lawan komputer, gratis. Selesai main, diskonnya langsung terpasang.': '3 pusingan melawan komputer, percuma. Selesai main, diskaunnya terus dipasang.',
  'Main sekarang': 'Main sekarang',
  'Isinya sama, tetap {n} token.': 'Isinya sama, tetap {n} token.',
  'Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.': 'Pilih salah satu. Potongannya tidak digabungkan dengan promo lain dan sah 24 jam, sekali bagi setiap akaun.',
  'Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.': 'Sah 24 jam, sekali bagi setiap akaun, dan tidak digabungkan dengan promo lain.',
  'Story + tag @talqeeh, bayar {price}': 'Story + tag @talqeeh, bayar {price}',
  'Untuk semua pelajar, di mana pun': 'Untuk semua pelajar, di mana-mana',
  'Harga ini tetap sampai 30 Juni 2027.': 'Harga ini kekal sehingga 30 Jun 2027.',
  'Library maddah Al-Azhar + bank soal, selamanya': 'Library maddah Al-Azhar + bank soalan, selama-lamanya',
  'Bagian yang susah, dibantu Talqeeh': 'Bahagian yang susah, dibantu Talqeeh',
  'Kuliah di mana pun, tinggal unggah muqarrarmu. Kamu fokus memahami dan menghafal.': 'Belajar di mana-mana pun, muat naik sahaja muqarrar anda. Anda fokus memahami dan menghafal.',
  'Muqarrar tebal': 'Muqarrar tebal',
  'Unggah PDF atau foto halamannya, keluar ringkasan yang enak dibaca.': 'Muat naik PDF atau foto halamannya, terus jadi ringkasan yang mudah dibaca.',
  'Arab gundul': 'Arab tanpa baris',
  "Harakat, terjemah, dan i'rab tinggal tekan di tiap paragraf.": "Baris, terjemahan dan i'rab, tekan sahaja pada setiap perenggan.",
  'Bingung sendirian': 'Keliru seorang diri',
  'Tanya tutor AI kapan saja, jawabannya dari materimu sendiri.': 'Tanya tutor AI bila-bila masa, jawapannya daripada bahan anda sendiri.',
  'Cepat lupa': 'Cepat lupa',
  "Muraja'ah memunculkan lagi soal dan jawaban yang belum kamu hafal.": "Muraja'ah memaparkan semula soalan dan jawapan yang belum anda hafal.",
  'Takut salah jawab': 'Takut salah jawab',
  'Latihan ujian tulis dan lisan, langsung dinilai.': 'Latihan ujian bertulis dan lisan, terus dinilai.',
  'Tidak sempat meringkas': 'Tidak sempat meringkas',
  'Semua talkhis di Bank Talkhis tinggal kamu baca selama {n} bulan.': 'Semua talkhis di Bank Talkhis sedia dibaca selama {n} bulan.',
  'Talkhis muqarrar dibuatkan AI, siap dicetak jadi PDF.': 'Talkhis muqarrar dibuatkan AI, sedia dicetak sebagai PDF.',
  'Cukup untuk ±{n} materi 30 halaman dan 100 tanya tutor': 'Cukup untuk ±{n} bahan 30 halaman dan 100 soalan tutor',
  'Yang kamu dapat': 'Yang anda dapat',
  'Kalau dibeli terpisah': 'Jika dibeli berasingan',
  'Harga normal': 'Harga biasa',
  'hemat sampai {amount}': 'jimat sehingga {amount}',
  'Kalau dibagi {days} hari persiapan, ±{price} sehari.': 'Jika dibahagi {days} hari persediaan, ±{price} sehari.',
  'Sekali bayar. Tanpa langganan, tanpa potongan otomatis.': 'Bayar sekali. Tanpa langganan, tanpa potongan automatik.',
  'Belum pas? Ini pilihan lainnya': 'Belum sesuai? Ini pilihan lain',
  'Library selamanya + {pack}.': 'Library selama-lamanya + {pack}.',
  'Tambah {gap} ke Paket Imtihan, tokennya sampai {n}× lipat.': 'Tambah {gap} ke Paket Imtihan, tokennya sehingga {n} kali ganda.',
  'Library saja': 'Library sahaja',
  'Semua maddah, prompt, dan bank soal selamanya. Belum termasuk token AI.': 'Semua maddah, prompt dan bank soalan selama-lamanya. Belum termasuk token AI.',
  'Cocok kalau kamu sudah biasa memakai ChatGPT atau Gemini.': 'Sesuai jika anda sudah biasa menggunakan ChatGPT atau Gemini.',
  'Coba dengan materimu sendiri: {n} token AI dan 2 maddah. Tanpa kartu.': 'Cuba dengan bahan anda sendiri: {n} token AI dan 2 maddah. Tanpa kad.',
  'Progresmu tetap tersimpan kalau nanti membeli paket.': 'Kemajuan anda tetap tersimpan jika nanti membeli pakej.',
  'Ambil · {price}': 'Ambil · {price}',
});
addDict('en', {
  'Mau bayar lebih murah?': 'Want to pay less?',
  'Bisa jadi {price} lewat promo di bawah.': 'Can be {price} with a promo below.',
  'Story + tag @talqeeh': 'Story + tag @talqeeh',
  'Rekam belajarmu, kirim screenshot-nya, langsung dicek otomatis.': 'Film your study session, send the screenshot, and it is checked automatically.',
  'Lihat caranya': 'See how',
  'Main Boardgame 1 ronde': 'Play 1 Boardgame round',
  '3 putaran lawan komputer, gratis. Selesai main, diskonnya langsung terpasang.': '3 laps against the computer, free. Finish and the discount is applied right away.',
  'Main sekarang': 'Play now',
  'Isinya sama, tetap {n} token.': 'Same contents, still {n} tokens.',
  'Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.': 'Pick one. It cannot be combined with other promos and lasts 24 hours, once per account.',
  'Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.': 'Lasts 24 hours, once per account, and cannot be combined with other promos.',
  'Story + tag @talqeeh, bayar {price}': 'Story + tag @talqeeh, pay {price}',
  'Untuk semua pelajar, di mana pun': 'For every student, anywhere',
  'Harga ini tetap sampai 30 Juni 2027.': 'This price stays until 30 June 2027.',
  'Library maddah Al-Azhar + bank soal, selamanya': 'Library of Al-Azhar maddah + question bank, forever',
  'Bagian yang susah, dibantu Talqeeh': 'Talqeeh helps with the hard parts',
  'Kuliah di mana pun, tinggal unggah muqarrarmu. Kamu fokus memahami dan menghafal.': 'Wherever you study, just upload your own textbook. You focus on understanding and memorising.',
  'Muqarrar tebal': 'Thick muqarrar',
  'Unggah PDF atau foto halamannya, keluar ringkasan yang enak dibaca.': 'Upload the PDF or photos of the pages and get a readable summary.',
  'Arab gundul': 'Unvowelled Arabic',
  "Harakat, terjemah, dan i'rab tinggal tekan di tiap paragraf.": "Harakat, translation, and i'rab are one tap away on every paragraph.",
  'Bingung sendirian': 'Stuck on your own',
  'Tanya tutor AI kapan saja, jawabannya dari materimu sendiri.': 'Ask the AI tutor anytime and get answers from your own material.',
  'Cepat lupa': 'Quick to forget',
  "Muraja'ah memunculkan lagi soal dan jawaban yang belum kamu hafal.": "Muraja'ah brings back the questions and answers you haven't memorised yet.",
  'Takut salah jawab': 'Afraid of answering wrong',
  'Latihan ujian tulis dan lisan, langsung dinilai.': 'Practise written and oral exams, graded right away.',
  'Tidak sempat meringkas': 'No time to summarise',
  'Semua talkhis di Bank Talkhis tinggal kamu baca selama {n} bulan.': 'Every talkhis in Bank Talkhis is ready to read for {n} months.',
  'Talkhis muqarrar dibuatkan AI, siap dicetak jadi PDF.': 'AI writes the muqarrar talkhis, ready to print as a PDF.',
  'Cukup untuk ±{n} materi 30 halaman dan 100 tanya tutor': 'Enough for ±{n} sets of 30 pages and 100 tutor questions',
  'Yang kamu dapat': 'What you get',
  'Kalau dibeli terpisah': 'If bought separately',
  'Harga normal': 'Regular price',
  'hemat sampai {amount}': 'save up to {amount}',
  'Kalau dibagi {days} hari persiapan, ±{price} sehari.': 'Spread over {days} days of preparation, that is ±{price} a day.',
  'Sekali bayar. Tanpa langganan, tanpa potongan otomatis.': 'One payment. No subscription, no automatic charges.',
  'Belum pas? Ini pilihan lainnya': 'Not quite right? Here are the other options',
  'Library selamanya + {pack}.': 'Library forever + {pack}.',
  'Tambah {gap} ke Paket Imtihan, tokennya sampai {n}× lipat.': 'Add {gap} for Paket Imtihan and get up to {n}× the tokens.',
  'Library saja': 'Library only',
  'Semua maddah, prompt, dan bank soal selamanya. Belum termasuk token AI.': 'Every subject, prompt, and question bank forever. AI tokens not included.',
  'Cocok kalau kamu sudah biasa memakai ChatGPT atau Gemini.': 'A good fit if you already use ChatGPT or Gemini.',
  'Coba dengan materimu sendiri: {n} token AI dan 2 maddah. Tanpa kartu.': 'Try it with your own material: {n} AI tokens and 2 subjects. No card needed.',
  'Progresmu tetap tersimpan kalau nanti membeli paket.': 'Your progress is kept if you buy a package later.',
  'Ambil · {price}': 'Get it · {price}',
});

const Garansi = () => {
  const [terms, setTerms] = useState(false);
  return (
    <div className="flex gap-3 border-t border-emerald-500/25 bg-emerald-500/[0.07] px-5 md:px-8 py-4 md:py-5" data-guarantee>
      <Icon name="shield" className="w-6 h-6 text-emerald-300 flex-shrink-0 mt-0.5"/>
      <div className="min-w-0">
        <div className="text-[15px] font-semibold text-ink">{t('Garansi Siap Imtihan')}</div>
        <p className="text-[13px] text-ink-muted leading-relaxed mt-0.5">{t('Ikuti rencana Mode Imtihan sampai minimal {pct}% tugasnya selesai. Kalau tetap merasa tidak terbantu,', { pct: GUARANTEE.minPct })} <b className="text-ink">{t('token sebanyak yang kamu dapat saat membeli kami berikan lagi')}</b>.</p>
        <button type="button" onClick={() => setTerms(open => !open)} aria-expanded={terms} className="text-[13px] text-emerald-300 underline underline-offset-2 py-1.5">{terms ? t('Tutup syarat') : t('Lihat syaratnya')}</button>
        {terms && (
          <ul className="mt-1 text-[12.5px] text-ink-muted space-y-1 list-disc pl-4" data-guarantee-terms>
            <li>{t('Berlaku untuk pembelian Paket Imtihan (harga normal, promo, atau mitra).')}</li>
            <li>{t('Buat rencana di Mode Imtihan setelah membeli, lalu centang minimal {pct}% tugas sampai imtihan terakhir.', { pct: GUARANTEE.minPct })}</li>
            <li>{t('Klaim lewat tombol di Mode Imtihan, paling lambat {days} hari setelah imtihan terakhir. Admin mengecek centangan tugasmu.', { days: GUARANTEE.claimDays })}</li>
            <li>{t('Yang diberikan berupa token Talqeeh (bukan uang), sebanyak token Paket Imtihan yang kamu dapat saat membeli. Satu kali per akun.')}</li>
          </ul>
        )}
      </div>
    </div>
  );
};

const Lain = ({ id, name, price, idr, text, note, cta, onClick, current, disabled }) => (
  <div className="card-glass p-5 flex flex-col min-w-0" data-pilihan={id}>
    <div className="flex items-baseline justify-between gap-3 flex-wrap">
      <span className="font-display text-lg font-semibold text-ink">{name}</span>
      <span className="text-lg font-semibold text-ink tabular-nums whitespace-nowrap">{price}</span>
    </div>
    {idr > 0 && <Ringgit n={idr} className="text-xs text-ink-muted text-right"/>}
    <p className="text-sm text-ink-muted leading-relaxed mt-1.5">{text}</p>
    <p className="text-[13px] text-ink leading-relaxed mt-2 mb-4 flex-1">{note}</p>
    {current
      ? <div className="text-center text-sm rounded-xl py-2.5 text-ink-muted border border-white/10">{t('Paketmu sekarang')}</div>
      : <button type="button" onClick={onClick} disabled={disabled} className="btn btn-ghost w-full justify-center text-sm py-2.5 disabled:opacity-60">{cta}</button>}
  </div>
);

/* Dua cara mendapat harga lebih murah. Yang tampil hanya yang benar-benar di bawah harga pembeli ini sekarang: selama Promo Akhir Tahun
   (Rp149.000) ajakan main (Rp169.000) disembunyikan. Lewat tautan mitra dua-duanya tidak tampil, karena potongannya tidak digabung. */
export const usePromoHarga = (price) => {
  const buka = useBonusOpen(), flash = useFlashPromo(), kini = Math.min(price, flash?.price || price), mitra = !!window.readAffiliateRef?.();
  const main = !mitra && buka.game && HARGA_MAIN < kini, story = !mitra && buka.story && HARGA_STORY < kini;
  return { main, story, termurah: story ? HARGA_STORY : main ? HARGA_MAIN : 0 };
};
const BARIS_PROMO = 'w-full flex items-center justify-between gap-3 rounded-xl border border-gold-500/40 bg-black/20 px-3.5 py-3 text-left hover:border-gold-500/80 transition-colors';
const IsiPromo = ({ judul, cara, aksi, harga, price }) => (
  <>
    <span className="min-w-0">
      <span className="block text-[15px] font-semibold text-ink leading-snug">{judul}</span>
      <span className="block text-[13px] text-ink-muted leading-snug mt-0.5">{cara}</span>
      <span className="block text-[13px] font-semibold text-emerald-300 underline underline-offset-2 mt-1">{aksi}</span>
    </span>
    <span className="text-right flex-shrink-0 tabular-nums whitespace-nowrap">
      <span className="block text-[13px] text-ink-muted line-through">{formatRupiah(price)}</span>
      <span className="block text-lg font-semibold text-gold-200">{formatRupiah(harga)}</span>
    </span>
  </>
);
// Dipakai juga pop-up token habis (TokenNudge). `onMain`: dipanggil saat ajakan main ditekan, untuk menutup pop-upnya.
export const LebihMurah = ({ price, tokens, promo: { main, story }, onStory, onMain }) => (!main && !story ? null : (
  <section className="mt-5 rounded-2xl border border-gold-500/40 bg-gold-500/[0.07] p-3.5 md:p-4" data-lebih-murah>
    <h3 className="text-base font-semibold text-ink">{t('Mau bayar lebih murah?')}</h3>
    <div className="space-y-2 mt-3">
      {story && (
        <button type="button" onClick={onStory} className={BARIS_PROMO} data-murah="story">
          <IsiPromo judul={t('Story + tag @talqeeh')} cara={t('Rekam belajarmu, kirim screenshot-nya, langsung dicek otomatis.')} aksi={t('Lihat caranya')} harga={HARGA_STORY} price={price}/>
        </button>
      )}
      {main && (
        <a href={`#${TAUTAN_COBA}`} onClick={onMain} className={BARIS_PROMO} data-murah="main">
          <IsiPromo judul={t('Main Boardgame 1 ronde')} cara={t('3 putaran lawan komputer, gratis. Selesai main, diskonnya langsung terpasang.')} aksi={t('Main sekarang')} harga={HARGA_MAIN} price={price}/>
        </a>
      )}
    </div>
    <p className="text-[13px] text-ink-muted leading-relaxed mt-3">{t('Isinya sama, tetap {n} token.', { n: formatTokens(tokens) })} {main && story ? t('Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.') : t('Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.')}</p>
  </section>
));
// pack & price: Paket Imtihan yang berlaku untuk pembeli ini (promo, kupon, mitra). normal: harga normalnya kalau sedang lebih murah, asal: nama potongannya.
export const PaketHarga = ({ tokens, pack, price, normal, asal, isFree, freeBusy, onImtihan, onSmall, onDua, onLibrary, onFree, onStory }) => {
  const dua = tokens.dua, bulan = pack.months, lagi = bulan - 1, promo = usePromoHarga(price), aktif = bonusAktif(useWelcomeOffer(), price);
  const v = valueStack({ pack, addons: tokens.addons, libraryPrice: LIBRARY_PRICE_IDR, price });
  const a = priceAngles({ pack, small: tokens.small, price, guide: tokens.guide });
  const rowLabel = (r) => r.id === 'library' ? t('Library maddah Al-Azhar + bank soal, selamanya')
    : r.id === 'talkhis' ? t('Semua talkhis di Bank Talkhis selama {n} bulan', { n: bulan })
    : r.id === 'refill' && lagi > 1 ? t('{more} bulan berikutnya diisi sampai {n} token', { more: lagi, n: formatTokens(pack.refill) })
    : r.id === 'tokens' ? t(pack.refill ? '{n} token AI bulan ini' : '{n} token AI, langsung masuk semua', { n: formatTokens(pack.tokens) })
    : t('Bulan depan diisi ulang jadi {n} token', { n: formatTokens(pack.refill) });
  // [yang susah, bantuannya]
  const mudah = [
    [t('Muqarrar tebal'), t('Unggah PDF atau foto halamannya, keluar ringkasan yang enak dibaca.')],
    [t('Arab gundul'), t("Harakat, terjemah, dan i'rab tinggal tekan di tiap paragraf.")],
    [t('Bingung sendirian'), t('Tanya tutor AI kapan saja, jawabannya dari materimu sendiri.')],
    [t('Tidak sempat meringkas'), dua ? t('Semua talkhis di Bank Talkhis tinggal kamu baca selama {n} bulan.', { n: bulan }) : t('Talkhis muqarrar dibuatkan AI, siap dicetak jadi PDF.')],
    [t('Cepat lupa'), t("Muraja'ah memunculkan lagi soal dan jawaban yang belum kamu hafal.")],
    [t('Takut salah jawab'), t('Latihan ujian tulis dan lisan, langsung dinilai.')],
  ];
  // Dibanding membeli satu termin lalu memperpanjangnya: selisih harga dan tambahan tokennya.
  const selisih = dua ? dua.price - price - tokens.perpanjang.price : 0, lebih = dua ? totalTermin(dua) - totalTermin(pack) - totalTermin(tokens.perpanjang) : 0;
  return (
    <div className="max-w-5xl mx-auto" data-paket-harga>
      <div className="card-glass-strong overflow-hidden" style={{ border: '1px solid rgba(62,207,142,0.5)' }} data-offer-stack>
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className="p-5 md:p-8">
            <span className="inline-flex rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-black">{dua ? t('Satu paket untuk satu termin') : t('Untuk semua pelajar, di mana pun')}</span>
            <h3 className="font-display text-[26px] md:text-4xl font-semibold text-ink leading-[1.15] mt-4">{t('Bagian yang susah, dibantu Talqeeh')}</h3>
            <p className="text-sm md:text-base text-ink-muted leading-relaxed mt-2.5">{t('Kuliah di mana pun, tinggal unggah muqarrarmu. Kamu fokus memahami dan menghafal.')}</p>
            <dl className="mt-5 space-y-3.5" data-mudah>
              {mudah.map(([susah, bantu]) => (
                <div key={susah} className="sm:grid sm:grid-cols-[150px_1fr] sm:gap-4 md:max-lg:block">
                  <dt className="text-sm text-ink-muted leading-snug">{susah}</dt>
                  <dd className="text-[15px] text-ink leading-snug max-sm:mt-0.5 md:max-lg:mt-0.5">{bantu}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="p-5 md:p-8 bg-white/[0.04] flex flex-col justify-center">
            <div className="text-sm font-semibold text-ink mb-2.5">{t('Yang kamu dapat')}</div>
            <dl className="space-y-2 text-sm">
              {v.rows.map(r => (
                <div key={r.id} className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted leading-snug">{rowLabel(r)}{r.id === 'tokens' && a.sets >= 1 && <span className="block text-[13px]">{t('Cukup untuk ±{n} materi 30 halaman dan 100 tanya tutor', { n: a.sets })}</span>}</dt>
                  {r.price ? <dd className="text-ink tabular-nums whitespace-nowrap">{formatRupiah(r.price)}</dd> : r.id === 'talkhis' ? <dd className="text-ink whitespace-nowrap">{t('termasuk')}</dd> : null}
                </div>
              ))}
              {v.separate > price && (
                <div className="flex items-start justify-between gap-4 pt-2.5 border-t border-white/10">
                  <dt className="text-ink-muted">{t('Kalau dibeli terpisah')}</dt>
                  <dd className="text-ink-muted line-through tabular-nums whitespace-nowrap">{formatRupiah(v.separate)}</dd>
                </div>
              )}
              {normal > price && (
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">{t('Harga normal')}</dt>
                  <dd className="text-ink-muted line-through tabular-nums whitespace-nowrap">{formatRupiah(normal)}</dd>
                </div>
              )}
              {normal > price && asal && (
                <div className="flex items-start justify-between gap-4 font-medium text-emerald-300" data-potongan>
                  <dt className="min-w-0 break-words">{asal}</dt>
                  <dd className="tabular-nums whitespace-nowrap">−{formatRupiah(normal - price)}</dd>
                </div>
              )}
            </dl>
            <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap mt-5">
              <span className="font-display text-[42px] md:text-5xl font-semibold text-ink leading-none tabular-nums whitespace-nowrap">{formatRupiah(price)}</span>
              {v.saving && <span className="rounded-full bg-gold-500/15 text-gold-200 text-[13px] font-semibold px-3 py-1 whitespace-nowrap">{t('hemat sampai {amount}', { amount: formatRupiah(v.saving) })}</span>}
            </div>
            <Ringgit n={price} className="text-sm text-gold-200 mt-1.5"/>
            {promo.termurah > 0 && <p className="text-sm font-medium text-gold-200 mt-2" data-mulai-murah>{t('Bisa jadi {price} lewat promo di bawah.', { price: rapat(formatRupiah(promo.termurah)) })}</p>}
            {a.perDay && <p className="text-[13px] text-ink-muted mt-2.5">{dua ? t('Aktif {n} bulan, ±{price} sehari.', { n: bulan, price: formatRupiah(a.perDay) }) : t('Kalau dibagi {days} hari persiapan, ±{price} sehari.', { days: a.days, price: formatRupiah(a.perDay) })}</p>}
            {aktif && <DiskonAktif offer={aktif} className="mt-4"/>}
            <button type="button" onClick={onImtihan} className="btn btn-primary w-full justify-center py-4 text-base font-semibold mt-4" data-offer-take>{t('Ambil Paket Imtihan · {price}', { price: rapat(formatRupiah(price)) })}</button>
            <p className="text-center text-[13px] text-ink-muted mt-2.5">{t('Sekali bayar. Tanpa langganan, tanpa potongan otomatis.')}{!dua && price === IMTIHAN_PRICE_IDR && hargaTetap() && <span className="block" data-harga-tetap>{t('Harga ini tetap sampai 30 Juni 2027.')}</span>}</p>
            <LebihMurah price={price} tokens={pack.tokens} promo={promo} onStory={onStory}/>
          </div>
        </div>
        <Garansi/>
      </div>

      <h3 className="text-base font-semibold text-ink mt-8 mb-3">{t('Belum pas? Ini pilihan lainnya')}</h3>
      <div className={`grid gap-3 md:gap-4 ${dua ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {dua ? <Lain id="dua" name={dua.name} price={formatRupiah(dua.price)} idr={dua.price}
          text={t('Library selamanya, {pack}, dan semua Bank Talkhis selama {n} bulan.', { pack: packText(dua), n: dua.months })}
          note={selisih > 0 && lebih > 0 ? t('Cuma beda {gap} dari ambil satu termin lalu memperpanjangnya, tokennya {n} lebih banyak.', { gap: formatRupiah(selisih), n: formatTokens(lebih) }) : t('Sekali bayar untuk dua termin. Tidak perlu memperpanjang di tengah tahun.')}
          cta={t('Ambil · {price}', { price: formatRupiah(dua.price) })} onClick={onDua}/>
        : <Lain id="kecil" name={tokens.small.name} price={formatRupiah(tokens.small.price)} idr={tokens.small.price}
          text={t('Library selamanya + {pack}.', { pack: packText(tokens.small) })}
          note={a.times ? t('Tambah {gap} ke Paket Imtihan, tokennya sampai {n}× lipat.', { gap: formatRupiah(a.gap), n: a.times }) : t('Token tidak hangus — habis baru beli lagi')}
          cta={t('Ambil · {price}', { price: formatRupiah(tokens.small.price) })} onClick={onSmall}/>}
        {!dua && <Lain id="library" name={t('Library saja')} price={formatRupiah(LIBRARY_PRICE_IDR)} idr={LIBRARY_PRICE_IDR}
          text={t('Semua maddah, prompt, dan bank soal selamanya. Belum termasuk token AI.')}
          note={t('Cocok kalau kamu sudah biasa memakai ChatGPT atau Gemini.')}
          cta={t('Ambil · {price}', { price: formatRupiah(LIBRARY_PRICE_IDR) })} onClick={onLibrary}/>}
        <Lain id="gratis" name={tokens.freeName} price="Rp 0"
          text={t('Coba dengan materimu sendiri: {n} token AI dan 2 maddah. Tanpa kartu.', { n: formatTokens(tokens.free) })}
          note={t('Progresmu tetap tersimpan kalau nanti membeli paket.')}
          cta={freeBusy ? t('Menyiapkan akun…') : t('Mulai gratis')} onClick={onFree} current={isFree} disabled={freeBusy}/>
      </div>
      {dua && <p className="text-center mt-4"><button type="button" onClick={onLibrary} data-pilihan="library" className="text-sm text-ink-muted hover:text-ink underline underline-offset-2 py-1.5">{t('Cuma butuh Library tanpa AI? {price}, sekali bayar', { price: formatRupiah(LIBRARY_PRICE_IDR) })}</button></p>}
    </div>
  );
};

/* Halaman paket untuk yang sudah punya Library, sejak Paket Termin: perpanjang satu termin, atau cukup isi ulang token.
   Pembeli paket lama juga memperpanjang dari sini; token dan Library mereka tidak berubah. */
export const PerpanjangTermin = ({ tokens, arti, busy, onPilih }) => {
  const p = tokens.perpanjang, status = useAiStatus(), sampai = Date.parse(status.tokens?.terminUntil || '');
  const aktif = sampai > Date.now(), tgl = aktif && new Date(sampai).toLocaleDateString({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const a = priceAngles({ pack: p, price: p.price, guide: tokens.guide }), hemat = tokens.big.price - p.price;
  const isi = [
    t('{n} token AI langsung masuk ke saldomu', { n: formatTokens(p.tokens) }),
    p.refill > 0 && t('{more} bulan berikutnya diisi sampai {n} token', { more: p.months - 1, n: formatTokens(p.refill) }),
    t('Semua talkhis di Bank Talkhis terbuka selama {n} bulan', { n: p.months }),
    t('Token lamamu tetap ada dan tidak hangus'),
  ].filter(Boolean);
  return (
    <div className="max-w-5xl mx-auto" data-perpanjang>
      <div className="card-glass-strong overflow-hidden grid md:grid-cols-[1.1fr_1fr]" style={{ border: '1px solid rgba(62,207,142,0.5)' }}>
        <div className="p-5 md:p-8">
          <h2 className="font-display text-[26px] md:text-4xl font-semibold text-ink leading-[1.15]">{aktif ? t('Sambung ke termin berikutnya') : t('Lanjut belajar satu termin lagi')}</h2>
          <p className="text-sm md:text-base text-ink-muted leading-relaxed mt-2.5" data-termin-sampai>{aktif ? t('Paketmu aktif sampai {date}. Kalau diperpanjang sekarang, {n} bulan berikutnya disambung dari tanggal itu.', { date: tgl, n: p.months }) : t('Library-mu sudah ada, jadi kamu cukup membayar token dan akses talkhisnya.')}</p>
          <ul className="space-y-2.5 mt-5">
            {isi.map(x => <li key={x} className="flex items-start gap-2.5 text-sm md:text-[15px] text-ink leading-snug"><Icon name="check" strokeWidth={2.2} className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/>{x}</li>)}
          </ul>
        </div>
        <div className="p-5 md:p-8 bg-white/[0.04] flex flex-col justify-center">
          <div className="text-sm font-semibold text-ink">{t(p.name)}</div>
          <div className="font-display text-[42px] md:text-5xl font-semibold text-ink leading-none tabular-nums whitespace-nowrap mt-2">{formatRupiah(p.price)}</div>
          <Ringgit n={p.price} className="text-sm text-gold-200 mt-1.5"/>
          <p className="text-[13px] text-ink-muted mt-2.5 leading-relaxed">{t('Aktif {n} bulan, ±{price} sehari.', { n: p.months, price: formatRupiah(a.perDay) })}{hemat > 0 && ` ${t('{amount} lebih murah dari paket baru karena Library-mu sudah ada.', { amount: formatRupiah(hemat) })}`}</p>
          <button type="button" onClick={() => onPilih(p.id)} disabled={busy} className="btn btn-primary w-full justify-center py-4 text-base font-semibold mt-4 disabled:opacity-60" data-perpanjang-ambil>{t('Perpanjang · {price}', { price: formatRupiah(p.price) })}</button>
          <p className="text-center text-[13px] text-ink-muted mt-2.5">{t('Sekali bayar. Tanpa langganan, tanpa potongan otomatis.')}</p>
        </div>
      </div>
      {tokens.addons.map(x => (
        <div key={x.id} className="card-glass p-5 mt-4 flex flex-col sm:flex-row sm:items-center gap-4" data-refill={x.id}>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-ink">{t('Cuma butuh token tambahan?')}</h3>
            <p className="text-sm text-ink-muted leading-relaxed mt-1">+{formatTokens(x.tokens)} token, {arti(x.tokens, tokens.guide)}. {t('Tidak hangus, dan masa paketmu tidak berubah.')}</p>
          </div>
          <button type="button" onClick={() => onPilih(x.id)} disabled={busy} className="btn btn-ghost justify-center text-sm px-5 py-2.5 whitespace-nowrap disabled:opacity-60">{t('Isi ulang · {price}', { price: formatRupiah(x.price) })}</button>
        </div>
      ))}
    </div>
  );
};

export default PaketHarga;
