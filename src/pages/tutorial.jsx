import React, { useState, useEffect } from 'react';
import { t, uiLang } from '../i18n.js';

/* ════════════════════════════════════════════════════════════════
   TUTORIAL — video singkat per fitur (bersuara). Publik, tanpa login. Route: #/tutorial.
   Dua versi rekaman: HP (9:16) di public/videos/tutorial/NN.mp4 + NN.jpg, dan laptop (16:9)
   di public/videos/tutorial/desktop/NN.mp4 + NN.jpg. Versi dipilih dari lebar layar;
   pengguna bisa menggantinya (disimpan per perangkat).
   ════════════════════════════════════════════════════════════════ */

const VIDEOS = [
  { n: '14', group: 'Mulai di sini', title: 'Coba Talqeeh 1 menit, gratis', desc: 'Masuk dengan Google, baca matan contoh, lihat ringkasannya, lalu uji dirimu.', dur: '0:32' },
  { n: '23', group: 'Mulai di sini', title: 'Persiapan imtihan dari nol', desc: 'Enam langkah: masukkan muqarrar, pahami, hafalkan tiap hari, latihan seperti ujian, syafawi, dan Bank Talkhis.', dur: '0:42' },
  { n: '15', group: 'Mulai di sini', title: 'Cara berlangganan & token', desc: 'Pilih Paket Imtihan atau Muraja\'ah, bayar lewat Mayar, dan isi ulang token kalau habis.', dur: '0:35' },
  { n: '16', group: 'Mulai di sini', title: 'Maksimalkan: sesi harian di Beranda', desc: 'Tiga langkah belajar tiap hari dari materimu sendiri, dengan metode yang sudah diteliti.', dur: '0:30' },
  { n: '01', group: 'AI Partner', title: 'Upload materi ke AI Partner', desc: "Masukkan diktat, PDF, atau foto kitab, lalu pelajari lewat Pahami, Hafalkan, Uji Diri, dan Tanya.", dur: '0:34' },
  { n: '02', group: 'AI Partner', title: 'Talkhis otomatis + terjemah', desc: 'Petakan mabahits, tulis talkhis per judul, terjemahkan, lalu unduh PDF.', dur: '0:33' },
  { n: '03', group: 'AI Partner', title: "Terjemah & i'rab kalimat", desc: "Blok kalimat Arab, dapat terjemah harfiyah, terjemah bebas, dan i'rab per kata.", dur: '0:23' },
  { n: '04', group: 'AI Partner', title: 'Ringkasan, flashcard & kuis', desc: 'Ringkasan, peta konsep, flashcard, mufradat, kuis, dan tahriri yang dinilai AI.', dur: '0:25' },
  { n: '18', group: 'AI Partner', title: 'Soal Benar/Salah ala imtihan Azhar', desc: 'Tentukan benar atau salah, betulkan yang salah, lalu cocokkan dengan tashwib.', dur: '0:30' },
  { n: '22', group: 'AI Partner', title: 'Kanvas: baca hasil AI seperti dokumen', desc: 'Daftar isi, tandai dipahami, warna stabilo, catatan per bagian, i\'rab dari teks yang diblok, lalu unduh PDF.', dur: '0:39' },
  { n: '05', group: 'Kuliah & tanya', title: 'Live Caption kuliah duktur', desc: 'Ucapan duktur jadi teks Arab plus terjemah, tandai bagian penting, buat talkhisan.', dur: '0:29' },
  { n: '06', group: 'Kuliah & tanya', title: 'Tanya AI', desc: 'Tanya langsung di Talqeeh, jawaban sesuai muqarrar, simpan ke Kurasah.', dur: '0:23' },
  { n: '07', group: 'Kuliah & tanya', title: 'Tutor & simulasi syafawi', desc: 'Tutor dari materimu sendiri, dan latihan syafawi dengan suara.', dur: '0:25' },
  { n: '17', group: 'Latihan & imtihan', title: 'Arena Imtihan', desc: 'Latihan soal muqarrar yang dikemas seperti game, lengkap dengan arti tiap pilihan.', dur: '0:27' },
  { n: '09', group: 'Latihan & imtihan', title: 'Bank Soal & Siap Imtihan', desc: 'Soal tahun-tahun sebelumnya dan mode persiapan tahriri & syafawi.', dur: '0:25' },
  { n: '19', group: 'Latihan & imtihan', title: 'Bank Talkhis', desc: 'Talkhis muqarrar per maddah: intip gratis dulu, beli Rp20rb (member Rp5rb), unduh PDF.', dur: '0:25' },
  { n: '20', group: 'Lab & alat', title: "Lab Arudh: taqthi' & Tebak Bahr", desc: "Tempel bait berharakat, lihat taqthi' dan bahr-nya, lalu latihan sendiri.", dur: '0:32' },
  { n: '21', group: 'Lab & alat', title: 'Lab Mantiq: qiyas, murabba\' & kasusmu', desc: 'Natijah qiyas, murabba\' Aristoteles, Nisab Arba\', dan kasus sendiri dibantu AI.', dur: '0:37' },
  { n: '13', group: 'Lab & alat', title: 'Majelis Waris: belajar mawaris', desc: "Susun ahli waris, isi harta, lihat keping saham, siapa yang terhalang, 'aul, dan mode Tebak dulu.", dur: '1:13' },
  { n: '08', group: 'Library', title: 'Maddah & template prompt', desc: 'Kitab utama, AI terbaik, dan template prompt per maddah.', dur: '0:23' },
  { n: '10', group: 'Library', title: 'Kurasah', desc: 'Simpan catatan, beri tag, cari, dan export cadangannya.', dur: '0:21' },
  { n: '11', group: 'Akun', title: 'Kupon Paket Imtihan dari Instagram', desc: 'Follow @talqeeh, unggah screenshot, dapat kode kupon Rp149.000.', dur: '0:30' },
  { n: '12', group: 'Akun', title: 'Ganti ke tema terang', desc: 'Pindah tema gelap atau terang dari Menu.', dur: '0:21' },
];
const GROUPS = ['Semua', ...new Set(VIDEOS.map(v => v.group))];
/* "Butuh apa?": kebutuhan yang paling sering ditanyakan, langsung ke video yang menjawabnya. */
/* Kata kunci tambahan untuk pencarian (istilah yang biasa diketik Masisir). */
const KEYS = {
  '01': 'pdf foto diktat kitab unggah upload file', '02': 'talkhis ringkas mabahits bab', '03': 'terjemah irab arab kalimat nahwu',
  '04': 'ringkasan flashcard kuis hafal hafalan mufradat tahriri', '05': 'kuliah duktur rekam suara caption', '06': 'tanya ai chat pertanyaan',
  '07': 'tutor syafawi lisan ujian', '08': 'maddah prompt library kitab', '09': 'bank soal imtihan tahun lalu siap', '10': 'kurasah catatan simpan tag',
  '11': 'kupon instagram diskon promo', '12': 'tema terang gelap mode', '13': 'mawaris waris faraidh warisan', '14': 'coba gratis mulai pertama',
  '15': 'bayar langganan token paket harga mayar beli', '16': 'beranda sesi harian rutin', '17': 'arena latihan soal game', '18': 'benar salah soal tashwib',
  '19': 'talkhis beli bank pdf', '20': 'arudh taqthi bahr syair bait wazan', '21': 'mantiq qiyas murabba nisab natijah', '22': 'kanvas baca catatan stabilo pdf dokumen', '23': 'persiapan imtihan ujian dari nol mulai belajar urutan langkah cara pakai benar',
};
/* Kata kunci bahasa Melayu & Inggris (ditambahkan ke pencarian, tanpa mengubah KEYS). */
const KEYS_X = {
  '01': 'upload muat naik notes nota photo gambar book buku', '02': 'summary ringkasan chapter', '03': 'translate terjemahan grammar tatabahasa arabic',
  '04': 'summary quiz memorize hafal vocabulary', '05': 'lecture kuliah lecturer pensyarah record rakam voice', '06': 'ask question soalan',
  '07': 'oral exam lisan peperiksaan voice', '08': 'subject book template', '09': 'past papers soalan lepas exam peperiksaan', '10': 'notes nota save simpan',
  '11': 'coupon kupon discount diskaun', '12': 'theme tema light dark cerah gelap', '13': 'inheritance pusaka faraid', '14': 'try cuba free percuma start mula',
  '15': 'pay bayar subscribe langgan price harga buy beli', '16': 'home utama daily harian session sesi', '17': 'practice latihan quiz game permainan', '18': 'true false betul salah',
  '19': 'buy beli summary ringkasan', '20': 'poetry puisi syair meter', '21': 'logic logik syllogism silogisme', '22': 'canvas read baca highlight notes nota document dokumen', '23': 'exam peperiksaan prepare persediaan start mula steps langkah',
};
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ'’`]/g, '').replace(/\s+/g, ' ').trim();
/* Panduan "Persiapan imtihan dari nol": urutan langkah, tiap langkah menautkan ke videonya. */
const PLAN = [
  { t: 'Masukkan muqarrar per maddah', d: 'Unggah PDF atau foto diktat ke AI Partner. Satu materi untuk satu maddah atau satu bab.', v: ['01'] },
  { t: 'Pahami isinya', d: 'Buat talkhis atau baca ringkasannya, buka di Kanvas, dan blok kalimat Arab yang susah untuk terjemah & i\'rab.', v: ['02', '22', '03'] },
  { t: 'Hafalkan sedikit tiap hari', d: 'Ikuti Sesi hari ini di Beranda, sekitar 15 menit: flashcard, mufradat, dan kuis dari materimu sendiri.', v: ['16', '04'] },
  { t: 'Latihan seperti ujian', d: 'Soal Benar/Salah ala Azhar, tahriri yang dinilai AI, soal tahun lalu di Bank Soal, dan Arena Imtihan.', v: ['18', '09', '17'] },
  { t: 'Siapkan syafawi', d: 'Kalau maddahnya ada ujian lisan, latihan menjawab dengan suara bersama tutor.', v: ['07'] },
  { t: 'Waktu mepet?', d: 'Cek Bank Talkhis. Kalau talkhis maddahmu sudah ada, bisa dibaca sebagian dulu gratis sebelum beli.', v: ['19'] },
];
const NEEDS = [
  { q: 'Baru pertama kali, mau coba dulu', n: '14' },
  { q: 'Cara bayar & beli token', n: '15' },
  { q: 'Punya diktat PDF atau foto kitab', n: '01' },
  { q: 'Nggak paham teks Arabnya', n: '03' },
  { q: 'Butuh ringkasan & talkhis bab', n: '02' },
  { q: 'Mau hafalan dengan flashcard & kuis', n: '04' },
  { q: 'Duktur ngomongnya kecepetan', n: '05' },
  { q: 'Latihan soal sebelum imtihan', n: '17' },
  { q: 'Takut ujian syafawi', n: '07' },
  { q: 'Mau beli talkhis jadi', n: '19' },
  { q: 'Bingung qiyas & mantiq', n: '21' },
  { q: "Susah taqthi' bait arudh", n: '20' },
  { q: 'Hitung mawaris', n: '13' },
  { q: 'Baca hasil AI lebih nyaman', n: '22' },
];
const src = (n, ext, desk) => `/videos/tutorial/${desk ? 'desktop/' : ''}${n}.${ext}`;

/* Versi video: laptop untuk layar lebar, HP untuk layar sempit. Pilihan manual disimpan per perangkat. */
const VARIANT_KEY = 'talqeeh_tutorial_variant';
const WIDE_QUERY = '(min-width: 900px)';
const readVariant = () => {
  try { const s = localStorage.getItem(VARIANT_KEY); if (s === 'desktop' || s === 'mobile') return s; } catch {}
  return window.matchMedia?.(WIDE_QUERY).matches ? 'desktop' : 'mobile';
};
const useVariant = () => {
  const [variant, setVariant] = useState(readVariant);
  useEffect(() => {
    const mq = window.matchMedia?.(WIDE_QUERY);
    if (!mq) return;
    // Ikuti perubahan lebar layar selama pengguna belum memilih sendiri.
    const f = () => { let saved = null; try { saved = localStorage.getItem(VARIANT_KEY); } catch {} if (!saved) setVariant(mq.matches ? 'desktop' : 'mobile'); };
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  const choose = (v) => { try { localStorage.setItem(VARIANT_KEY, v); } catch {} setVariant(v); };
  return [variant, choose];
};

const Player = ({ list, index, desk, onClose, onGo }) => {
  const v = list[index];
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < list.length - 1) onGo(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) onGo(index - 1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [index]);
  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label={t(v.title)}
      style={{ background: 'rgba(0,0,0,0.9)' }} onClick={onClose}>
      <div className="relative w-full flex flex-col items-center" style={{ maxWidth: desk ? 'min(1120px, calc((100dvh - 150px) * 16 / 9))' : 420 }} onClick={e => e.stopPropagation()}>
        <div className="w-full flex items-center justify-between gap-3 mb-2 px-1">
          <div className="min-w-0">
            <div className="text-[11px] tracking-wider font-semibold" style={{ color: '#86efac' }}>{t('VIDEO {i} DARI {n}', { i: index + 1, n: list.length })}</div>
            <div className="font-semibold text-[15px] truncate" style={{ color: '#fff' }}>{t(v.title)}</div>
          </div>
          <button onClick={onClose} aria-label={t('Tutup video')} className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.12)' }}>
            <Icon name="x" className="w-5 h-5" style={{ stroke: '#fff' }}/>
          </button>
        </div>
        <video key={`${desk}-${v.n}`} src={src(v.n, 'mp4', desk)} poster={src(v.n, 'jpg', desk)} controls autoPlay playsInline preload="auto"
          onEnded={() => index < list.length - 1 && onGo(index + 1)}
          className="w-full rounded-2xl" style={{ background: '#000', aspectRatio: desk ? '16 / 9' : '9 / 16', maxHeight: 'calc(100dvh - 150px)', objectFit: 'contain' }}/>
        <div className="w-full flex justify-between gap-2 mt-3">
          <button disabled={index === 0} onClick={() => onGo(index - 1)} className="px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-30"
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}>← {t('Sebelumnya')}</button>
          <button disabled={index === list.length - 1} onClick={() => onGo(index + 1)} className="px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-30"
            style={{ background: '#3ecf8e', color: '#04140c' }}>{t('Berikutnya')} →</button>
        </div>
      </div>
    </div>
  );
};

const VideoCard = ({ v, desk, onPlay }) => (
  <button onClick={onPlay} className="group text-left rounded-2xl overflow-hidden border border-white/10 bg-white/[0.03] hover:border-emerald-500/40 transition-colors"
    aria-label={t('Putar video: {judul}', { judul: t(v.title) })}>
    <div className="relative" style={{ aspectRatio: desk ? '16 / 9' : '9 / 16', background: '#0b0f0d' }}>
      <img src={src(v.n, 'jpg', desk)} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover"/>
      <span className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: desk ? 0 : '38%', paddingLeft: desk ? '42%' : 0 }}>
        <span className="w-14 h-14 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
          style={{ background: 'rgba(62,207,142,0.95)', boxShadow: '0 8px 24px rgba(0,0,0,0.45)' }}>
          <Icon name="play" className="w-6 h-6" style={{ stroke: '#04140c', fill: '#04140c' }}/>
        </span>
      </span>
      <span className="absolute bottom-2 right-2 text-[11px] font-semibold px-2 py-0.5 rounded-md" style={{ background: 'rgba(0,0,0,0.72)', color: '#fff' }}>{v.dur}</span>
    </div>
    <div className="p-3">
      <div className="text-sm font-semibold text-ink leading-snug">{t(v.title)}</div>
      <div className="text-xs text-ink-muted leading-relaxed mt-1 line-clamp-2">{t(v.desc)}</div>
    </div>
  </button>
);

function TutorialPage() {
  const [group, setGroup] = useState('Semua');
  const [playing, setPlaying] = useState(null);
  const [allNeeds, setAllNeeds] = useState(false);
  const [q, setQ] = useState('');
  const [planOpen, setPlanOpen] = useState(false);
  const [variant, chooseVariant] = useVariant();
  const desk = variant === 'desktop';
  // Video kupon Instagram disembunyikan selama Promo Akhir Tahun (klaim kuponnya dijeda).
  const couponPaused = !!useAppSettings().flashPromo;
  // Daftar yang benar-benar tampil: dipakai untuk jumlah video, penghitung di pemutar, dan tombol berikutnya.
  const all = VIDEOS.filter(v => !(couponPaused && v.n === '11'));
  const words = norm(q).split(' ').filter(Boolean);
  const both = (s) => (s ? `${s} ${t(s)}` : '');
  const hay = (v) => norm(`${both(v.title)} ${both(v.desc)} ${both(v.group)} ${KEYS[v.n] || ''} ${KEYS_X[v.n] || ''} ${NEEDS.filter(x => x.n === v.n).map(x => both(x.q)).join(' ')} ${PLAN.some(s => s.v.includes(v.n)) ? both('Persiapan imtihan dari nol') : ''}`);
  const shown = words.length
    ? all.filter(v => { const h = hay(v); return words.every(w => h.includes(w)); })
        .sort((a, b) => Number(!words.every(w => norm(both(a.title)).includes(w))) - Number(!words.every(w => norm(both(b.title)).includes(w))))
    : all.filter(v => group === 'Semua' || v.group === group);
  const play = (v) => { setPlaying(all.indexOf(v)); window.logFunnel?.('tutorial_video', `${desk ? 'd' : 'm'}${v.n}`); };
  const settings = useAppSettings() || {};
  const wa = (settings.whatsapp || '').replace(/\D/g, '') || DEFAULT_ADMIN_WA;

  return (
    <div className="container-x pb-24">
      <div className="max-w-5xl mx-auto">
        <header className="pt-7 md:pt-12 pb-5">
          <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gold-400">{t('Video tutorial')}</div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink mt-1.5 leading-tight">{t('Cara pakai Talqeeh')}</h1>
          <p className="text-[15px] text-ink-muted mt-2 max-w-xl leading-relaxed">
            {t('{n} video singkat dengan tampilan asli dan suara. Baru pertama kali? Mulai dari kelompok', { n: all.length })} <b className="text-ink">{t('Mulai di sini')}</b>.
          </p>
          {uiLang() !== 'id' && <p className="text-xs text-ink-soft mt-1.5 max-w-xl" data-tut-voice-note>{t('Suara di video memakai bahasa Indonesia.')}</p>}
          <div className="mt-4 inline-flex rounded-xl border border-white/10 p-1 bg-white/[0.03]" role="radiogroup" aria-label={t('Versi tampilan video')}>
            {[['mobile', 'smartphone', 'Tampilan HP'], ['desktop', 'monitor', 'Tampilan laptop']].map(([id, , label]) => (
              <button key={id} role="radio" aria-checked={variant === id} onClick={() => chooseVariant(id)}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] transition-colors ${variant === id ? 'bg-emerald-500/15 text-emerald-200 font-semibold' : 'text-ink-muted hover:text-ink'}`}>
                {t(label)}
              </button>
            ))}
          </div>
        </header>

        <section className="mb-7" aria-labelledby="tut-needs">
          <h2 id="tut-needs" className="text-base font-semibold text-ink">{t('Butuh bantuan apa?')}</h2>
          <p className="text-xs text-ink-muted mt-0.5 mb-3">{t('Pilih yang paling mirip dengan kebutuhanmu, videonya langsung diputar.')}</p>
          <div className="mb-2 rounded-2xl border border-gold-400/30 bg-gold-400/[0.06]" data-tut-plan>
            <button onClick={() => setPlanOpen(o => !o)} aria-expanded={planOpen} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
              <span className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center" style={{ background: 'rgba(227,200,141,0.16)' }}>
                <Icon name="target" className="w-4 h-4" style={{ stroke: '#e3c88d' }}/>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink leading-snug">{t('Persiapan imtihan dari nol')}</span>
                <span className="block text-xs text-ink-muted mt-0.5">{t('6 langkah berurutan. Tonton videonya, atau ketuk untuk melihat langkah dan video tiap langkah.')}</span>
              </span>
              <Icon name={planOpen ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 text-ink-muted flex-shrink-0"/>
            </button>
            {all.some(v => v.n === '23') && (
              <div className="px-4 -mt-1 pb-3.5">
                <button onClick={() => play(all.find(v => v.n === '23'))} data-tut-plan-play
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold" style={{ background: '#e3c88d', color: '#1a1408' }}>
                  <Icon name="play" className="w-3.5 h-3.5" style={{ stroke: '#1a1408', fill: '#1a1408' }}/>{t('Tonton videonya')} · 0:42
                </button>
              </div>
            )}
            {planOpen && (
              <ol className="px-4 pb-4 space-y-3">
                {PLAN.map((s, i) => (
                  <li key={s.t} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold mt-0.5" style={{ background: '#e3c88d', color: '#1a1408' }}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-ink">{t(s.t)}</div>
                      <div className="text-xs text-ink-muted leading-relaxed mt-0.5">{t(s.d)}</div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {s.v.map(n => all.find(v => v.n === n)).filter(Boolean).map(v => (
                          <button key={v.n} onClick={() => play(v)} data-tut-plan-video={v.n}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:border-emerald-500/40 px-2.5 py-1.5 text-[12px] text-ink">
                            <Icon name="play" className="w-3 h-3" style={{ stroke: '#3ecf8e', fill: '#3ecf8e' }}/>{t(v.title)}<span className="text-ink-soft">· {v.dur}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {NEEDS.map(x => all.find(v => v.n === x.n)).map((v, i) => v && (
              <button key={NEEDS[i].q} onClick={() => play(v)} data-tut-need={v.n}
                className={`${i >= 6 && !allNeeds ? 'hidden sm:flex' : 'flex'} group items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] hover:border-emerald-500/40 hover:bg-emerald-500/[0.06] px-3.5 py-3 text-left transition-colors`}>
                <span className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center" style={{ background: 'rgba(62,207,142,0.15)' }}>
                  <Icon name="play" className="w-3.5 h-3.5" style={{ stroke: '#3ecf8e', fill: '#3ecf8e' }}/>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink leading-snug">{t(NEEDS[i].q)}</span>
                  <span className="block text-[11px] text-ink-muted truncate mt-0.5">{t(v.title)} · {v.dur}</span>
                </span>
              </button>
            ))}
          </div>
          {!allNeeds && <button onClick={() => setAllNeeds(true)} className="sm:hidden mt-2 w-full rounded-xl border border-white/10 py-2.5 text-sm text-emerald-300" data-tut-needs-more>{t('Lihat kebutuhan lain ({n})', { n: NEEDS.length - 6 })}</button>}
        </section>

        <h2 className="text-base font-semibold text-ink mb-3">{t('Semua video')}</h2>
        <div className="relative mb-3">
          <Icon name="search" className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"/>
          <label htmlFor="tut-cari" className="sr-only">{t('Cari video')}</label>
          <input id="tut-cari" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder={t("Cari video, misalnya: bayar, i'rab, mantiq")}
            className="w-full rounded-xl bg-white/[0.04] border border-white/10 pl-10 pr-10 py-3 text-[15px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-emerald-500/50" data-tut-cari/>
          {q && <button onClick={() => setQ('')} aria-label={t('Hapus pencarian')} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4 text-ink-muted"/></button>}
        </div>
        {words.length ? <p className="text-sm text-ink-muted mb-4" role="status">{shown.length ? t('{n} video cocok dengan «{q}»', { n: shown.length, q: q.trim() }) : t('Belum ada video untuk «{q}». Coba kata lain, atau tanya admin di bawah.', { q: q.trim() })}</p> : <div className="flex gap-2 overflow-x-auto pb-1 mb-5 -mx-1 px-1" style={{ scrollbarWidth: 'none' }} role="tablist" aria-label={t('Kelompok video')}>
          {GROUPS.map(g => (
            <button key={g} role="tab" aria-selected={group === g} onClick={() => setGroup(g)}
              className={`flex-shrink-0 px-3.5 py-2 rounded-full text-sm border transition-colors ${group === g ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-semibold' : 'border-white/10 text-ink-muted hover:text-ink hover:bg-white/5'}`}>
              {t(g)}
            </button>
          ))}
        </div>}

        <div className={`grid gap-3 md:gap-4 ${desk ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
          {shown.map(v => <VideoCard key={v.n} v={v} desk={desk} onPlay={() => play(v)}/>)}
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div>
            <div className="text-sm font-semibold text-ink">{t('Masih bingung?')}</div>
            <div className="text-xs text-ink-muted mt-0.5">{t('Tanya admin Talqeeh lewat WhatsApp, kami bantu langsung.')}</div>
          </div>
          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(t('Assalamualaikum, saya mau tanya cara pakai Talqeeh.'))}`} target="_blank" rel="noopener noreferrer"
              className="btn btn-ghost text-sm px-4 py-2.5 justify-center">{t('Chat admin')}</a>
          )}
        </div>
      </div>

      {playing != null && <Player list={all} index={playing} desk={desk} onClose={() => setPlaying(null)} onGo={setPlaying}/>}
    </div>
  );
}

window.TutorialPage = TutorialPage;
