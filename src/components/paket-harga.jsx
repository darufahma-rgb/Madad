/* Talqeeh — pilihan paket untuk calon pembeli, dipakai halaman depan dan Gabung supaya angkanya selalu sama.
   Urutannya: hasil yang didapat, isi paket dengan harga aslinya kalau dibeli terpisah, harga paket, garansi, baru pilihan lain.
   Semua angka dihitung dari harga yang sedang berlaku (offer-value.js). Jangan menulis angka, stok, atau tenggat karangan di sini. */
import React, { useState } from 'react';
import { t, addDict } from '../i18n.js';
import { Ringgit } from './ringgit.jsx';
import { HARGA_MAIN, HARGA_STORY, TAUTAN_COBA, rapat } from '../bonus-harga.js';
import { valueStack, priceAngles, GUARANTEE } from '../offer-value.js';

addDict('ms', {
  'Mau bayar lebih murah?': 'Mahu bayar lebih murah?',
  'Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.': 'Pilih salah satu. Potongannya tidak digabungkan dengan promo lain dan sah 24 jam, sekali bagi setiap akaun.',
  'Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.': 'Sah 24 jam, sekali bagi setiap akaun, dan tidak digabungkan dengan promo lain.',
  'Main 1 ronde, bayar {price}': 'Main 1 pusingan, bayar {price}',
  'Selesaikan 3 putaran Talqeeh Boardgame lawan komputer. Potongan {amount} terbuka begitu permainannya selesai.': 'Habiskan 3 pusingan Talqeeh Boardgame melawan komputer. Potongan {amount} terbuka sebaik permainan tamat.',
  'Main sekarang, gratis': 'Main sekarang, percuma',
  'Bikin story, bayar {price}': 'Buat story, bayar {price}',
  'Rekam saat kamu belajar pakai Talqeeh atau main Talqeeh Boardgame, unggah ke story Instagram, dan tandai @talqeeh. Potongannya {amount}.': 'Rakam semasa anda belajar dengan Talqeeh atau bermain Talqeeh Boardgame, muat naik ke story Instagram, dan tandakan @talqeeh. Potongannya {amount}.',
  'Lihat caranya': 'Lihat caranya',
  'Pilihan utama untuk imtihan': 'Pilihan utama untuk imtihan',
  'Paket Imtihan: rencana harian, latihan yang dinilai, dan AI yang belajar dari muqarrar-mu sendiri.': 'Paket Imtihan: rancangan harian, latihan yang dinilai, dan AI yang belajar daripada muqarrar anda sendiri.',
  'Semua {n} maddah + bank soal imtihan, milikmu selamanya': 'Semua {n} maddah + bank soalan imtihan, milik anda selama-lamanya',
  'AI cukup untuk ±{n} materi 30 halaman jadi ringkasan, kuis, dan flashcard, plus 100 tanya tutor dan 1 talkhis': 'AI cukup untuk ±{n} bahan 30 halaman menjadi ringkasan, kuiz dan kad imbas, serta 100 soalan tutor dan 1 talkhis',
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
  'Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.': 'Pick one. It cannot be combined with other promos and lasts 24 hours, once per account.',
  'Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.': 'Lasts 24 hours, once per account, and cannot be combined with other promos.',
  'Main 1 ronde, bayar {price}': 'Play 1 round, pay {price}',
  'Selesaikan 3 putaran Talqeeh Boardgame lawan komputer. Potongan {amount} terbuka begitu permainannya selesai.': 'Finish 3 laps of Talqeeh Boardgame against the computer. {amount} off unlocks as soon as the game ends.',
  'Main sekarang, gratis': 'Play now, free',
  'Bikin story, bayar {price}': 'Post a story, pay {price}',
  'Rekam saat kamu belajar pakai Talqeeh atau main Talqeeh Boardgame, unggah ke story Instagram, dan tandai @talqeeh. Potongannya {amount}.': 'Film yourself studying with Talqeeh or playing Talqeeh Boardgame, post it to your Instagram story, and mention @talqeeh for {amount} off.',
  'Lihat caranya': 'See how',
  'Pilihan utama untuk imtihan': 'Top pick for exams',
  'Paket Imtihan: rencana harian, latihan yang dinilai, dan AI yang belajar dari muqarrar-mu sendiri.': 'Paket Imtihan: a daily plan, graded practice, and AI that learns from your own muqarrar.',
  'Semua {n} maddah + bank soal imtihan, milikmu selamanya': 'All {n} subjects + the exam question bank, yours forever',
  'AI cukup untuk ±{n} materi 30 halaman jadi ringkasan, kuis, dan flashcard, plus 100 tanya tutor dan 1 talkhis': 'Enough AI to turn ±{n} sets of 30 pages into summaries, quizzes, and flashcards, plus 100 tutor questions and 1 talkhis',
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
const LebihMurah = ({ price, onStory }) => {
  const buka = useBonusOpen(), flash = useFlashPromo(), kini = Math.min(price, flash?.price || price);
  if (window.readAffiliateRef?.()) return null;
  const main = buka.game && HARGA_MAIN < kini, story = buka.story && HARGA_STORY < kini;
  if (!main && !story) return null;
  return (
    <section className="mt-8" data-lebih-murah>
      <h3 className="text-xl md:text-2xl font-semibold text-ink">{t('Mau bayar lebih murah?')}</h3>
      <p className="text-sm text-ink-muted leading-relaxed mt-1">{main && story ? t('Pilih salah satu. Potongannya tidak digabung dengan promo lain dan berlaku 24 jam, sekali per akun.') : t('Berlaku 24 jam, sekali per akun, dan tidak digabung dengan promo lain.')}</p>
      <div className={`grid gap-3 md:gap-4 mt-4 ${main && story ? 'md:grid-cols-2' : ''}`}>
        {main && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.07] p-5 flex flex-col" data-murah="main">
            <h4 className="text-lg font-semibold text-ink">{t('Main 1 ronde, bayar {price}', { price: rapat(formatRupiah(HARGA_MAIN)) })}</h4>
            <p className="text-sm text-ink-muted leading-relaxed mt-1.5 mb-4 flex-1">{t('Selesaikan 3 putaran Talqeeh Boardgame lawan komputer. Potongan {amount} terbuka begitu permainannya selesai.', { amount: rapat(formatRupiah(IMTIHAN_PRICE_IDR - HARGA_MAIN)) })}</p>
            <a href={`#${TAUTAN_COBA}`} className="btn btn-primary self-start justify-center text-sm px-5 py-2.5 max-sm:w-full">{t('Main sekarang, gratis')}</a>
          </div>
        )}
        {story && (
          <div className="rounded-2xl border border-gold-500/40 bg-gold-500/[0.07] p-5 flex flex-col" data-murah="story">
            <h4 className="text-lg font-semibold text-ink">{t('Bikin story, bayar {price}', { price: rapat(formatRupiah(HARGA_STORY)) })}</h4>
            <p className="text-sm text-ink-muted leading-relaxed mt-1.5 mb-4 flex-1">{t('Rekam saat kamu belajar pakai Talqeeh atau main Talqeeh Boardgame, unggah ke story Instagram, dan tandai @talqeeh. Potongannya {amount}.', { amount: rapat(formatRupiah(IMTIHAN_PRICE_IDR - HARGA_STORY)) })}</p>
            <button type="button" onClick={onStory} className="btn btn-gold self-start justify-center text-sm px-5 py-2.5 max-sm:w-full">{t('Lihat caranya')}</button>
          </div>
        )}
      </div>
    </section>
  );
};

// pack & price: Paket Imtihan yang berlaku untuk pembeli ini (promo, kupon, mitra). normal: harga normalnya kalau sedang lebih murah.
export const PaketHarga = ({ tokens, pack, price, normal, isFree, freeBusy, onImtihan, onSmall, onLibrary, onFree, onStory }) => {
  const v = valueStack({ pack, addons: tokens.addons, libraryPrice: LIBRARY_PRICE_IDR, price });
  const a = priceAngles({ pack, small: tokens.small, price, guide: tokens.guide });
  const rowLabel = (r) => r.id === 'library' ? t('Library semua maddah + bank soal, selamanya')
    : r.id === 'tokens' ? t('{n} token AI bulan ini', { n: formatTokens(pack.tokens) })
    : t('Bulan depan diisi ulang jadi {n} token', { n: formatTokens(pack.refill) });
  const hasil = [
    t('Semua {n} maddah + bank soal imtihan, milikmu selamanya', { n: CATALOG.maddah }),
    t('Mode Imtihan: rencana harian tiap maddah sampai hari H'),
    t('Pola Soal Imtihan semua maddah + cocokkan dengan materimu'),
    t('Simulasi tahriri & syafawi yang dinilai seperti duktur'),
    a.sets >= 1 && t('AI cukup untuk ±{n} materi 30 halaman jadi ringkasan, kuis, dan flashcard, plus 100 tanya tutor dan 1 talkhis', { n: a.sets }),
  ].filter(Boolean);
  return (
    <div className="max-w-5xl mx-auto" data-paket-harga>
      <div className="card-glass-strong overflow-hidden" style={{ border: '1px solid rgba(62,207,142,0.5)' }} data-offer-stack>
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className="p-5 md:p-8">
            <span className="inline-flex rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-black">{t('Pilihan utama untuk imtihan')}</span>
            <h3 className="font-display text-[26px] md:text-4xl font-semibold text-ink leading-[1.15] mt-4">{t('Siap semua maddah sebelum hari H')}</h3>
            <p className="text-sm md:text-base text-ink-muted leading-relaxed mt-2.5">{t('Paket Imtihan: rencana harian, latihan yang dinilai, dan AI yang belajar dari muqarrar-mu sendiri.')}</p>
            <ul className="space-y-2.5 mt-5">
              {hasil.map(h => (
                <li key={h} className="flex items-start gap-2.5 text-sm md:text-[15px] text-ink leading-snug"><Icon name="check" strokeWidth={2.2} className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/>{h}</li>
              ))}
            </ul>
          </div>
          <div className="p-5 md:p-8 bg-white/[0.04] flex flex-col justify-center">
            <div className="text-sm font-semibold text-ink mb-2.5">{t('Yang kamu dapat')}</div>
            <dl className="space-y-2 text-sm">
              {v.rows.map(r => (
                <div key={r.id} className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted leading-snug">{rowLabel(r)}</dt>
                  {r.price ? <dd className="text-ink tabular-nums whitespace-nowrap">{formatRupiah(r.price)}</dd> : null}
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
            </dl>
            <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap mt-5">
              <span className="font-display text-[42px] md:text-5xl font-semibold text-ink leading-none tabular-nums whitespace-nowrap">{formatRupiah(price)}</span>
              {v.saving && <span className="rounded-full bg-gold-500/15 text-gold-200 text-[13px] font-semibold px-3 py-1 whitespace-nowrap">{t('hemat sampai {amount}', { amount: formatRupiah(v.saving) })}</span>}
            </div>
            <Ringgit n={price} className="text-sm text-gold-200 mt-1.5"/>
            {a.perDay && <p className="text-[13px] text-ink-muted mt-2.5">{t('Kalau dibagi {days} hari persiapan, ±{price} sehari.', { days: a.days, price: formatRupiah(a.perDay) })}</p>}
            <button type="button" onClick={onImtihan} className="btn btn-primary w-full justify-center py-4 text-base font-semibold mt-4" data-offer-take>{t('Ambil Paket Imtihan · {price}', { price: formatRupiah(price) })}</button>
            <p className="text-center text-[13px] text-ink-muted mt-2.5">{t('Sekali bayar. Tanpa langganan, tanpa potongan otomatis.')}</p>
          </div>
        </div>
        <Garansi/>
      </div>

      <LebihMurah price={price} onStory={onStory}/>

      <h3 className="text-base font-semibold text-ink mt-8 mb-3">{t('Belum pas? Ini pilihan lainnya')}</h3>
      <div className="grid md:grid-cols-3 gap-3 md:gap-4">
        <Lain id="kecil" name={tokens.small.name} price={formatRupiah(tokens.small.price)} idr={tokens.small.price}
          text={t('Library selamanya + {pack}.', { pack: packText(tokens.small) })}
          note={a.times ? t('Tambah {gap} ke Paket Imtihan, tokennya sampai {n}× lipat.', { gap: formatRupiah(a.gap), n: a.times }) : t('Token tidak hangus — habis baru beli lagi')}
          cta={t('Ambil · {price}', { price: formatRupiah(tokens.small.price) })} onClick={onSmall}/>
        <Lain id="library" name={t('Library saja')} price={formatRupiah(LIBRARY_PRICE_IDR)} idr={LIBRARY_PRICE_IDR}
          text={t('Semua maddah, prompt, dan bank soal selamanya. Belum termasuk token AI.')}
          note={t('Cocok kalau kamu sudah biasa memakai ChatGPT atau Gemini.')}
          cta={t('Ambil · {price}', { price: formatRupiah(LIBRARY_PRICE_IDR) })} onClick={onLibrary}/>
        <Lain id="gratis" name={tokens.freeName} price="Rp 0"
          text={t('Coba dengan materimu sendiri: {n} token AI dan 2 maddah. Tanpa kartu.', { n: formatTokens(tokens.free) })}
          note={t('Progresmu tetap tersimpan kalau nanti membeli paket.')}
          cta={freeBusy ? t('Menyiapkan akun…') : t('Mulai gratis')} onClick={onFree} current={isFree} disabled={freeBusy}/>
      </div>
    </div>
  );
};

export default PaketHarga;
