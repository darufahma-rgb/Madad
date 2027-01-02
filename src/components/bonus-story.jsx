/* Bonus story: dokumentasi belajar pakai Talqeeh di story Instagram publik yang menandai @talqeeh, kirim screenshot-nya, Paket Imtihan jadi Rp134.000 selama 24 jam.
   Harga dan pemeriksaannya di server (BONUS dan claimStoryBonus di api/_lib/offer.js). Akun private tidak bisa dikenali dari gambar,
   jadi nama penggunanya diminta dan admin yang mencocokkan (Admin → Percobaan kupon IG). */
import React, { useRef, useState } from 'react';
import { t, addDict } from '../i18n.js';
import { HARGA_STORY, TOKEN_STORY, rapat } from '../bonus-harga.js';

addDict('ms', {
  'Bikin story': 'Buat story', 'Kirim bukti': 'Hantar bukti', 'Dicek otomatis': 'Disemak automatik', 'Bayar murah': 'Bayar murah', 'Main 1 ronde': 'Main 1 pusingan',
  'Sudah terbit? Kirim buktinya di sini.': 'Sudah diterbitkan? Hantar buktinya di sini.',
  'Langsung dicek otomatis. Kalau sesuai, diskonnya terpasang saat itu juga.': 'Terus disemak secara automatik. Jika sesuai, diskaunnya dipasang serta-merta.',
  'Buktimu sedang dicek. Tunggu sebentar di halaman ini.': 'Bukti anda sedang disemak. Tunggu sebentar di halaman ini.',
  'Hasil pengecekan': 'Hasil semakan',
  'Story sudah terbit': 'Story sudah diterbitkan', 'Story milikmu sendiri': 'Story milik anda sendiri', 'Ada tag @talqeeh': 'Ada tag @talqeeh', 'Layar Talqeeh terlihat jelas': 'Skrin Talqeeh kelihatan jelas',
  'sudah sesuai': 'sudah sesuai', 'belum sesuai': 'belum sesuai',
  'Perbaiki, lalu kirim lagi': 'Betulkan, kemudian hantar lagi',
  'Storymu diterima, diskonnya sudah aktif': 'Story anda diterima, diskaunnya sudah aktif',
  'Ronde selesai, diskonnya sudah aktif': 'Pusingan selesai, diskaunnya sudah aktif',
  'Tinggal bayar {price}. Diskonnya sudah terpasang, tidak perlu mengetik kode.': 'Hanya perlu bayar {price}. Diskaunnya sudah dipasang, tidak perlu menaip kod.',
  'Hangus dalam': 'Luput dalam',
  'Bayar sekarang · {price}': 'Bayar sekarang · {price}',
  'Rekam atau foto layar Talqeeh saat kamu lagi belajar atau lagi main Talqeeh Boardgame. Layarnya harus terlihat jelas.': 'Rakam atau ambil gambar skrin Talqeeh semasa anda belajar atau bermain Talqeeh Boardgame. Skrinnya mesti kelihatan jelas.',
  'Unggah ke story Instagram dan wajib tag @talqeeh pakai stiker sebutan. Tanpa tag, potongannya ditolak.': 'Muat naik ke story Instagram dan wajib tag @talqeeh dengan pelekat sebutan. Tanpa tag, potongannya ditolak.',
  'Contoh': 'Contoh',
  'Storymu boleh kami bagikan ulang di Instagram @talqeeh.': 'Story anda boleh kami kongsi semula di Instagram @talqeeh.',
  'Di storymu belum terlihat jelas kamu sedang belajar pakai Talqeeh atau main Talqeeh Boardgame. Tampilkan layarnya, lalu unggah lagi.': 'Di story anda belum kelihatan jelas anda sedang belajar dengan Talqeeh atau bermain Talqeeh Boardgame. Tunjukkan skrinnya, kemudian muat naik lagi.',
  'Rekam belajarmu pakai Talqeeh di story Instagram dan wajib tag @talqeeh. Potongannya {amount}.': 'Rakam anda belajar dengan Talqeeh di story Instagram dan wajib tag @talqeeh. Potongannya {amount}.',
  'Story + tag @talqeeh, bayar {price}': 'Story + tag @talqeeh, bayar {price}',
  'Isinya Library selamanya + {n} token AI. Harganya berlaku 24 jam sejak storymu diterima, sekali per akun.': 'Isinya Library selama-lamanya + {n} token AI. Harganya sah 24 jam sejak story anda diterima, sekali bagi setiap akaun.',
  'Buka story yang sudah terbit, screenshot, lalu unggah di sini.': 'Buka story yang sudah diterbitkan, ambil tangkapan layar, kemudian muat naik di sini.',
  'Akunmu harus publik. Dari akun private, sebutannya tidak sampai ke kami dan kuponnya dibatalkan.': 'Akaun anda mesti umum. Daripada akaun peribadi, sebutannya tidak sampai kepada kami dan kuponnya dibatalkan.',
  'Nama pengguna Instagram-mu': 'Nama pengguna Instagram anda',
  'Unggah screenshot': 'Muat naik tangkapan layar',
  'Memeriksa…': 'Memeriksa…',
  'Masuk untuk ambil bonusnya': 'Log masuk untuk ambil bonusnya',
  'Tulis nama pengguna Instagram-mu dulu, tanpa spasi.': 'Tulis nama pengguna Instagram anda dahulu, tanpa ruang.',
  'Itu belum terlihat seperti story yang sudah terbit. Buka storymu di Instagram, lalu screenshot satu layar penuh.': 'Itu belum kelihatan seperti story yang sudah diterbitkan. Buka story anda di Instagram, kemudian tangkap satu layar penuh.',
  'Itu story orang lain. Unggah screenshot storymu sendiri, yang ada tulisan "Cerita Anda" atau jumlah penontonnya.': 'Itu story orang lain. Muat naik story anda sendiri, yang ada tulisan "Cerita Anda" atau jumlah penontonnya.',
  'Sebutan @talqeeh belum terlihat di storymu. Pasang stiker sebutannya, lalu screenshot lagi.': 'Sebutan @talqeeh belum kelihatan di story anda. Letakkan pelekat sebutannya, kemudian tangkap semula.',
  'Screenshot ini sudah dipakai akun lain. Ambil screenshot baru dari HP-mu sendiri.': 'Tangkapan layar ini sudah digunakan akaun lain. Ambil yang baharu dari telefon anda sendiri.',
  'Bonus story akun ini sudah pernah dipakai.': 'Bonus story akaun ini sudah pernah digunakan.',
  'Terlalu banyak percobaan hari ini. Coba lagi besok, ya.': 'Terlalu banyak percubaan hari ini. Cuba lagi esok, ya.',
  'Gambarnya tidak bisa dibaca. Unggah screenshot berformat JPG atau PNG.': 'Gambarnya tidak dapat dibaca. Muat naik tangkapan layar berformat JPG atau PNG.',
  'Bonus ini untuk akun yang belum pernah membeli Paket Imtihan.': 'Bonus ini untuk akaun yang belum pernah membeli Paket Imtihan.',
  'Screenshot-nya belum bisa diperiksa, bukan salahmu. Coba lagi beberapa menit lagi.': 'Tangkapan layarnya belum dapat diperiksa, bukan salah anda. Cuba lagi beberapa minit lagi.',
  'Story diterima! Paket Imtihan jadi {price}.': 'Story diterima! Paket Imtihan jadi {price}.',
});
addDict('en', {
  'Bikin story': 'Post a story', 'Kirim bukti': 'Send proof', 'Dicek otomatis': 'Auto-checked', 'Bayar murah': 'Pay less', 'Main 1 ronde': 'Play 1 round',
  'Sudah terbit? Kirim buktinya di sini.': 'Already posted? Send the proof here.',
  'Langsung dicek otomatis. Kalau sesuai, diskonnya terpasang saat itu juga.': 'It is checked automatically. If it fits, the discount is applied right away.',
  'Buktimu sedang dicek. Tunggu sebentar di halaman ini.': 'We are checking your proof. Please wait a moment on this page.',
  'Hasil pengecekan': 'Check results',
  'Story sudah terbit': 'Story is published', 'Story milikmu sendiri': 'It is your own story', 'Ada tag @talqeeh': 'Tags @talqeeh', 'Layar Talqeeh terlihat jelas': 'Talqeeh screen is clearly visible',
  'sudah sesuai': 'done', 'belum sesuai': 'not yet',
  'Perbaiki, lalu kirim lagi': 'Fix it and send again',
  'Storymu diterima, diskonnya sudah aktif': 'Story accepted, your discount is active',
  'Ronde selesai, diskonnya sudah aktif': 'Round finished, your discount is active',
  'Tinggal bayar {price}. Diskonnya sudah terpasang, tidak perlu mengetik kode.': 'Just pay {price}. The discount is already applied, no code needed.',
  'Hangus dalam': 'Expires in',
  'Bayar sekarang · {price}': 'Pay now · {price}',
  'Rekam atau foto layar Talqeeh saat kamu lagi belajar atau lagi main Talqeeh Boardgame. Layarnya harus terlihat jelas.': 'Film or photograph the Talqeeh screen while you study or play Talqeeh Boardgame. The screen must be clearly visible.',
  'Unggah ke story Instagram dan wajib tag @talqeeh pakai stiker sebutan. Tanpa tag, potongannya ditolak.': 'Post it to your Instagram story. You must tag @talqeeh with a mention sticker. Without the tag, the discount is refused.',
  'Contoh': 'Example',
  'Storymu boleh kami bagikan ulang di Instagram @talqeeh.': 'We may reshare your story on Instagram @talqeeh.',
  'Di storymu belum terlihat jelas kamu sedang belajar pakai Talqeeh atau main Talqeeh Boardgame. Tampilkan layarnya, lalu unggah lagi.': 'Your story does not clearly show you studying with Talqeeh or playing Talqeeh Boardgame. Show the screen, then upload again.',
  'Rekam belajarmu pakai Talqeeh di story Instagram dan wajib tag @talqeeh. Potongannya {amount}.': 'Film yourself studying with Talqeeh in your Instagram story. You must tag @talqeeh to get {amount} off.',
  'Story + tag @talqeeh, bayar {price}': 'Story + tag @talqeeh, pay {price}',
  'Isinya Library selamanya + {n} token AI. Harganya berlaku 24 jam sejak storymu diterima, sekali per akun.': 'You get the Library for life + {n} AI tokens. The price lasts 24 hours after your story is accepted, once per account.',
  'Buka story yang sudah terbit, screenshot, lalu unggah di sini.': 'Open the published story, take a screenshot, and upload it here.',
  'Akunmu harus publik. Dari akun private, sebutannya tidak sampai ke kami dan kuponnya dibatalkan.': 'Your account must be public. Mentions from private accounts do not reach us, and the coupon is cancelled.',
  'Nama pengguna Instagram-mu': 'Your Instagram username',
  'Unggah screenshot': 'Upload screenshot',
  'Memeriksa…': 'Checking…',
  'Masuk untuk ambil bonusnya': 'Sign in to get this bonus',
  'Tulis nama pengguna Instagram-mu dulu, tanpa spasi.': 'Enter your Instagram username first, without spaces.',
  'Itu belum terlihat seperti story yang sudah terbit. Buka storymu di Instagram, lalu screenshot satu layar penuh.': 'That does not look like a published story yet. Open your story in Instagram and take a full-screen screenshot.',
  'Itu story orang lain. Unggah screenshot storymu sendiri, yang ada tulisan "Cerita Anda" atau jumlah penontonnya.': 'That is someone else\'s story. Upload your own, showing "Your story" or the viewer count.',
  'Sebutan @talqeeh belum terlihat di storymu. Pasang stiker sebutannya, lalu screenshot lagi.': 'We cannot see the @talqeeh mention in your story. Add the mention sticker, then take a new screenshot.',
  'Screenshot ini sudah dipakai akun lain. Ambil screenshot baru dari HP-mu sendiri.': 'This screenshot was already used by another account. Take a new one from your own phone.',
  'Bonus story akun ini sudah pernah dipakai.': 'This account has already used the story bonus.',
  'Terlalu banyak percobaan hari ini. Coba lagi besok, ya.': 'Too many tries today. Please try again tomorrow.',
  'Gambarnya tidak bisa dibaca. Unggah screenshot berformat JPG atau PNG.': 'We cannot read that image. Upload a JPG or PNG screenshot.',
  'Bonus ini untuk akun yang belum pernah membeli Paket Imtihan.': 'This bonus is for accounts that have never bought Paket Imtihan.',
  'Screenshot-nya belum bisa diperiksa, bukan salahmu. Coba lagi beberapa menit lagi.': 'We could not check the screenshot just now. It is not your fault. Please try again in a few minutes.',
  'Story diterima! Paket Imtihan jadi {price}.': 'Story accepted! Paket Imtihan is now {price}.',
});

const TANDA = 'talqeeh_story_buka';   // yang datang dari talqeeh.id/story melihat langkahnya lagi sesudah masuk

export const ingatStory = () => { try { sessionStorage.setItem(TANDA, '1'); } catch {} };
export const bukaStory = () => {
  try {
    if (new URLSearchParams(window.location.hash.split('?')[1] || '').get('story') === '1') ingatStory();
    return sessionStorage.getItem(TANDA) === '1';
  } catch { return false; }
};

const PESAN = () => ({
  bad_username: t('Tulis nama pengguna Instagram-mu dulu, tanpa spasi.'),
  not_story: t('Itu belum terlihat seperti story yang sudah terbit. Buka storymu di Instagram, lalu screenshot satu layar penuh.'),
  not_own_story: t('Itu story orang lain. Unggah screenshot storymu sendiri, yang ada tulisan "Cerita Anda" atau jumlah penontonnya.'),
  no_mention: t('Sebutan @talqeeh belum terlihat di storymu. Pasang stiker sebutannya, lalu screenshot lagi.'),
  not_using: t('Di storymu belum terlihat jelas kamu sedang belajar pakai Talqeeh atau main Talqeeh Boardgame. Tampilkan layarnya, lalu unggah lagi.'),
  screenshot_used: t('Screenshot ini sudah dipakai akun lain. Ambil screenshot baru dari HP-mu sendiri.'),
  coupon_used: t('Bonus story akun ini sudah pernah dipakai.'),
  rate_limited: t('Terlalu banyak percobaan hari ini. Coba lagi besok, ya.'),
  bad_image: t('Gambarnya tidak bisa dibaca. Unggah screenshot berformat JPG atau PNG.'),
  not_eligible: t('Bonus ini untuk akun yang belum pernah membeli Paket Imtihan.'),
});

/* Penanda sudah sampai langkah mana. `ke`: nomor langkah yang sedang dikerjakan (mulai 0); yang sebelumnya sudah selesai. */
const Tahap = ({ langkah, ke }) => (
  <ol className="flex" data-tahap={ke}>
    {langkah.map((x, i) => (
      <li key={x} aria-current={i === ke ? 'step' : undefined} className="relative flex-1 min-w-0 px-0.5 text-center">
        {i > 0 && <span aria-hidden="true" className={`absolute top-3.5 right-[calc(50%+17px)] w-[calc(100%-34px)] h-0.5 ${i <= ke ? 'bg-emerald-400' : 'bg-white/15'}`}/>}
        <span className={`relative mx-auto w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold ${i < ke ? 'bg-emerald-500 text-black' : i === ke ? 'bg-gold-400 text-black' : 'bg-[#1d2a24] text-ink-muted border border-white/20'}`}>{i < ke ? <Icon name="check" strokeWidth={3} className="w-4 h-4"/> : i + 1}</span>
        <span className={`block mt-1.5 text-[13px] leading-tight ${i === ke ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{x}</span>
      </li>
    ))}
  </ol>
);

const SYARAT = [['terbit', 'Story sudah terbit'], ['milik', 'Story milikmu sendiri'], ['tag', 'Ada tag @talqeeh'], ['talqeeh', 'Layar Talqeeh terlihat jelas']];
const HasilCek = ({ cek }) => (
  <div data-hasil-cek>
    <p className="text-sm font-semibold text-ink">{t('Hasil pengecekan')}</p>
    <ul className="mt-2 space-y-1.5">
      {SYARAT.map(([k, x]) => (
        <li key={k} data-syarat={k} data-sesuai={cek[k]} className={`flex items-center gap-2 text-sm ${cek[k] ? 'text-ink-muted' : 'font-semibold text-rose-300'}`}>
          <Icon name={cek[k] ? 'check' : 'x'} strokeWidth={2.6} className={`w-4 h-4 flex-shrink-0 ${cek[k] ? 'text-emerald-300' : ''}`}/>{t(x)}<span className="sr-only">: {cek[k] ? t('sudah sesuai') : t('belum sesuai')}</span>
        </li>
      ))}
    </ul>
  </div>
);

/* Diskon story atau main yang sedang berjalan: semua langkah selesai, tinggal bayar. `onBayar` kosong: tombol bayarnya sudah ada tepat di bawahnya. */
export const bonusAktif = (offer, price) => (['story', 'game'].includes(offer?.kind) && offer.price === price && Date.parse(offer.endsAt) > Date.now() ? offer : null);
export const DiskonAktif = ({ offer, onBayar, sibuk, className = '' }) => {
  const story = offer.kind === 'story', harga = rapat(formatRupiah(offer.price));
  return (
    <section className={`rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-4 text-left scroll-mt-24 ${className}`} role="status" data-diskon-aktif={offer.kind}>
      <h3 className="flex items-start gap-2 text-base font-semibold text-ink leading-snug"><Icon name="check" strokeWidth={2.6} className="w-5 h-5 text-emerald-300 flex-shrink-0"/>{story ? t('Storymu diterima, diskonnya sudah aktif') : t('Ronde selesai, diskonnya sudah aktif')}</h3>
      <div className="mt-4"><Tahap ke={story ? 3 : 2} langkah={story ? [t('Bikin story'), t('Kirim bukti'), t('Dicek otomatis'), t('Bayar murah')] : [t('Main 1 ronde'), t('Dicek otomatis'), t('Bayar murah')]}/></div>
      <p className="text-sm text-ink leading-relaxed mt-4">{t('Tinggal bayar {price}. Diskonnya sudah terpasang, tidak perlu mengetik kode.', { price: harga })}</p>
      <p className="flex items-baseline justify-between gap-3 mt-2 text-sm text-ink-muted">{t('Hangus dalam')}<OfferClock endsAt={offer.endsAt} className="text-xl font-bold !text-ink"/></p>
      {onBayar && <button type="button" onClick={onBayar} disabled={sibuk} className="btn btn-gold w-full justify-center text-base py-3 mt-3 font-semibold disabled:opacity-60" data-diskon-bayar>{t('Bayar sekarang · {price}', { price: harga })}</button>}
    </section>
  );
};

/* `onLogin`: pengunjung yang belum masuk melihat langkahnya dengan tombol masuk. `buka`: langkahnya langsung terlihat. */
export const StoryBonus = ({ buka = false, onLogin, className = '' }) => {
  const [terbuka, setTerbuka] = useState(buka), [nama, setNama] = useState(''), [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState(''), [cek, setCek] = useState(null);
  const berkas = useRef(null), isianNama = useRef(null), toast = useToast();
  const mintaBerkas = () => {
    if (!/^@?[A-Za-z0-9._]{2,30}$/.test(nama.trim())) { setGalat(PESAN().bad_username); isianNama.current?.focus(); return; }
    setGalat(''); berkas.current?.click();
  };
  const unggah = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setSibuk(true); setGalat(''); setCek(null);
    const gagal = t('Screenshot-nya belum bisa diperiksa, bukan salahmu. Coba lagi beberapa menit lagi.');
    try {
      const r = await window.claimStoryBonus(f, nama.trim());
      if (r.ok) {
        try { sessionStorage.removeItem(TANDA); } catch {}
        toast.push(t('Story diterima! Paket Imtihan jadi {price}.', { price: formatRupiah(r.offer.price) }));
        // Kartu ini digantikan DiskonAktif, yang menunjukkan langkah terakhirnya: bayar.
        setTimeout(() => [...document.querySelectorAll('[data-diskon-aktif]')].pop()?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
      } else { setCek(r.cek || null); setGalat(PESAN()[r.status] || gagal); }
    } catch { setGalat(gagal); }
    setSibuk(false);
  };
  const langkah = [t('Rekam atau foto layar Talqeeh saat kamu lagi belajar atau lagi main Talqeeh Boardgame. Layarnya harus terlihat jelas.'), t('Unggah ke story Instagram dan wajib tag @talqeeh pakai stiker sebutan. Tanpa tag, potongannya ditolak.'), t('Buka story yang sudah terbit, screenshot, lalu unggah di sini.')];
  return (
    <section className={`rounded-2xl border border-gold-500/40 bg-gold-500/[0.07] text-left ${className}`} data-bonus-story>
      <h3>
        <button type="button" aria-expanded={terbuka} onClick={() => setTerbuka(x => !x)} className="w-full flex items-center justify-between gap-4 px-4 py-3.5 text-left">
          <span className="min-w-0">
            <span className="block text-base font-semibold text-ink">{t('Story + tag @talqeeh, bayar {price}', { price: rapat(formatRupiah(HARGA_STORY)) })}</span>
            <span className="block text-sm text-ink-muted mt-0.5">{t('Rekam belajarmu pakai Talqeeh di story Instagram dan wajib tag @talqeeh. Potongannya {amount}.', { amount: rapat(formatRupiah(IMTIHAN_PRICE_IDR - HARGA_STORY)) })}</span>
          </span>
          <Icon name={terbuka ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 flex-shrink-0 opacity-70"/>
        </button>
      </h3>
      {terbuka && (
        <div className="px-4 pb-4">
          <div className="pt-1 pb-5"><Tahap ke={sibuk ? 2 : nama.trim() || galat ? 1 : 0} langkah={[t('Bikin story'), t('Kirim bukti'), t('Dicek otomatis'), t('Bayar murah')]}/></div>
          <div className="grid grid-cols-[minmax(0,1fr)_92px] sm:grid-cols-[minmax(0,1fr)_120px] gap-4">
            <ul className="space-y-2.5 text-sm text-ink leading-relaxed">
              {langkah.map((x, i) => <li key={i} className="flex gap-2.5"><span aria-hidden="true" className="w-1.5 h-1.5 mt-2 rounded-full bg-gold-400 flex-shrink-0"/><span>{x}</span></li>)}
            </ul>
            <figure className="self-start"><img src="/assets/contoh-story.webp" alt="" width="540" height="960" loading="lazy" className="w-full h-auto rounded-lg"/><figcaption className="mt-1 text-center text-xs text-ink-muted">{t('Contoh')}</figcaption></figure>
          </div>
          <p className="text-sm text-ink mt-3 leading-relaxed font-medium">{t('Akunmu harus publik. Dari akun private, sebutannya tidak sampai ke kami dan kuponnya dibatalkan.')}</p>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{t('Storymu boleh kami bagikan ulang di Instagram @talqeeh.')}</p>
          <p className="text-xs text-ink-muted mt-2 leading-relaxed">{t('Isinya Library selamanya + {n} token AI. Harganya berlaku 24 jam sejak storymu diterima, sekali per akun.', { n: formatTokens(Math.max(TOKEN_STORY, Number(window.getAppSettings?.()?.tokens?.imtihan) || 0)) })}</p>
          {onLogin ? (
            <button type="button" onClick={onLogin} className="btn btn-gold w-full justify-center text-sm py-3 mt-4" data-story-masuk>{t('Masuk untuk ambil bonusnya')}</button>
          ) : <>
            <p className="text-base font-semibold text-ink mt-5 pt-4 border-t border-white/10">{t('Sudah terbit? Kirim buktinya di sini.')}</p>
            <p className="text-sm text-ink-muted mt-1 leading-relaxed">{t('Langsung dicek otomatis. Kalau sesuai, diskonnya terpasang saat itu juga.')}</p>
            <label className="block mt-3">
              <span className="block text-sm text-ink mb-1.5">{t('Nama pengguna Instagram-mu')}</span>
              <input ref={isianNama} value={nama} onChange={e => setNama(e.target.value)} placeholder="@" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={31} data-story-nama
                className="w-full rounded-xl border border-white/15 bg-black/20 px-3.5 py-2.5 text-base text-ink focus:border-gold-400 focus:outline-none"/>
            </label>
            <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={unggah} data-story-berkas/>
              <button type="button" onClick={mintaBerkas} disabled={sibuk} className={`btn btn-gold text-sm py-2.5 justify-center w-full mt-3 ${sibuk ? 'opacity-60 cursor-wait' : ''}`} data-story-unggah>
                <Icon name={sibuk ? 'refresh' : 'upload'} className={`w-4 h-4 ${sibuk ? 'animate-spin' : ''}`}/>{sibuk ? t('Memeriksa…') : cek ? t('Perbaiki, lalu kirim lagi') : t('Unggah screenshot')}
              </button>
            {sibuk && <p className="text-sm text-ink mt-2.5" role="status">{t('Buktimu sedang dicek. Tunggu sebentar di halaman ini.')}</p>}
            {(cek || galat) && <div className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5" role="alert">
              {cek && <HasilCek cek={cek}/>}
              {galat && <p className={`text-sm text-ink leading-relaxed ${cek ? 'mt-2.5' : ''}`}>{galat}</p>}
            </div>}
          </>}
        </div>
      )}
    </section>
  );
};
