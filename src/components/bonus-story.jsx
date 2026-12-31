/* Bonus story: dokumentasi belajar pakai Talqeeh di story Instagram publik yang menandai @talqeeh, kirim screenshot-nya, Paket Imtihan jadi Rp134.000 selama 24 jam.
   Harga dan pemeriksaannya di server (BONUS dan claimStoryBonus di api/_lib/offer.js). Akun private tidak bisa dikenali dari gambar,
   jadi nama penggunanya diminta dan admin yang mencocokkan (Admin → Percobaan kupon IG). */
import React, { useRef, useState } from 'react';
import { t, addDict } from '../i18n.js';
import { HARGA_STORY, TOKEN_STORY, rapat } from '../bonus-harga.js';

addDict('ms', {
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

/* `onLogin`: pengunjung yang belum masuk melihat langkahnya dengan tombol masuk. `buka`: langkahnya langsung terlihat. */
export const StoryBonus = ({ buka = false, onLogin, className = '' }) => {
  const [terbuka, setTerbuka] = useState(buka), [nama, setNama] = useState(''), [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState('');
  const berkas = useRef(null), isianNama = useRef(null), toast = useToast();
  const mintaBerkas = () => {
    if (!/^@?[A-Za-z0-9._]{2,30}$/.test(nama.trim())) { setGalat(PESAN().bad_username); isianNama.current?.focus(); return; }
    setGalat(''); berkas.current?.click();
  };
  const unggah = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setSibuk(true); setGalat('');
    const gagal = t('Screenshot-nya belum bisa diperiksa, bukan salahmu. Coba lagi beberapa menit lagi.');
    try {
      const r = await window.claimStoryBonus(f, nama.trim());
      if (r.ok) { try { sessionStorage.removeItem(TANDA); } catch {} toast.push(t('Story diterima! Paket Imtihan jadi {price}.', { price: formatRupiah(r.offer.price) })); }
      else setGalat(PESAN()[r.status] || gagal);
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
          <div className="grid grid-cols-[minmax(0,1fr)_92px] sm:grid-cols-[minmax(0,1fr)_120px] gap-4">
            <ol className="space-y-2.5 text-sm text-ink leading-relaxed">
              {langkah.map((x, i) => <li key={i} className="flex gap-2.5"><span className="w-5 h-5 mt-0.5 rounded-full bg-gold-400 text-black text-[11px] font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span><span>{x}</span></li>)}
            </ol>
            <figure className="self-start"><img src="/assets/contoh-story.webp" alt="" width="540" height="960" loading="lazy" className="w-full h-auto rounded-lg"/><figcaption className="mt-1 text-center text-xs text-ink-muted">{t('Contoh')}</figcaption></figure>
          </div>
          <p className="text-sm text-ink mt-3 leading-relaxed font-medium">{t('Akunmu harus publik. Dari akun private, sebutannya tidak sampai ke kami dan kuponnya dibatalkan.')}</p>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{t('Storymu boleh kami bagikan ulang di Instagram @talqeeh.')}</p>
          <p className="text-xs text-ink-muted mt-2 leading-relaxed">{t('Isinya Library selamanya + {n} token AI. Harganya berlaku 24 jam sejak storymu diterima, sekali per akun.', { n: formatTokens(Math.max(TOKEN_STORY, Number(window.getAppSettings?.()?.tokens?.imtihan) || 0)) })}</p>
          {onLogin ? (
            <button type="button" onClick={onLogin} className="btn btn-gold w-full justify-center text-sm py-3 mt-4" data-story-masuk>{t('Masuk untuk ambil bonusnya')}</button>
          ) : <>
            <label className="block mt-4">
              <span className="block text-sm text-ink mb-1.5">{t('Nama pengguna Instagram-mu')}</span>
              <input ref={isianNama} value={nama} onChange={e => setNama(e.target.value)} placeholder="@" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={31} data-story-nama
                className="w-full rounded-xl border border-white/15 bg-black/20 px-3.5 py-2.5 text-base text-ink focus:border-gold-400 focus:outline-none"/>
            </label>
            <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={unggah} data-story-berkas/>
              <button type="button" onClick={mintaBerkas} disabled={sibuk} className={`btn btn-gold text-sm py-2.5 justify-center w-full mt-3 ${sibuk ? 'opacity-60 cursor-wait' : ''}`} data-story-unggah>
                <Icon name={sibuk ? 'refresh' : 'upload'} className={`w-4 h-4 ${sibuk ? 'animate-spin' : ''}`}/>{sibuk ? t('Memeriksa…') : t('Unggah screenshot')}
              </button>
            {galat && <p className="text-sm text-rose-300 mt-2.5" role="alert">{galat}</p>}
          </>}
        </div>
      )}
    </section>
  );
};
