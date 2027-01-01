import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { terminOn } from '../termin.js';
import { talkhisHtml, bacaKiri } from '../talkhis-doc.js';
import { baganHtml } from '../bagan-doc.js';
import { dokTalkhis } from '../talkhis-unduh.js';
import { halamanPdf, babTalkhis, babDipelajari } from '../talkhis-cetak.js';
import { titipBab } from '../titip-bab.js';
import { titipTalkhis, worldTerbuka } from '../seribu-menara.js';
import { FAKULTAS_LABEL, labelJurusan, labelTingkat } from '../talkhis-jenjang.js';
import { t, uiLang } from '../i18n.js';
import { Ringgit } from '../components/ringgit.jsx';
/* Talqeeh — Bank Talkhis (#/bank-talkhis, #/bank-talkhis/<kode>).
   Talkhis muqarrar yang diterbitkan admin. Semua orang membaca daftar isi + pembahasan pertama. Isi lengkap & PDF:
   akun yang membeli talkhis itu lewat Mayar (Rp20rb; member Paket Imtihan/berbayar Rp5rb), atau semua akun yang masuk
   kalau talkhisnya gratis. Server: api/login.js action talkhis-bank & checkout (plan 'talkhis_bank'). */

const FASHL_LABEL = { awwal: 'Fashl Awwal', tsani: 'Fashl Tsani' };
const rupiah = (n) => `Rp${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
const rbLabel = (n) => (uiLang() === 'id' && n % 1000 === 0 ? `Rp${n / 1000}rb` : rupiah(n));
const BUY_ERRORS = {
  already_owned: t('Talkhis ini sudah terbuka untuk akunmu. Muat ulang halaman.'),
  talkhis_not_found: t('Talkhis ini sudah ditarik atau tidak dijual lagi.'),
  talkhis_not_ready: t('Pembelian talkhis belum dibuka. Hubungi admin lewat WhatsApp.'),
  payments_disabled: t('Pembayaran online belum dibuka. Hubungi admin lewat WhatsApp.'),
  rate_limited: t('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.'),
  coupon_invalid: t('Kode kupon tidak dikenal. Periksa lagi ejaannya.'),
  coupon_full: t('Kuota kupon ini sudah habis. Kamu tetap bisa membuka talkhis ini dengan membelinya.'),
  network: t('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.'),
  payment_provider_down: t('Sistem pembayaran Mayar sedang gangguan. Coba lagi 5–10 menit lagi, atau chat admin lewat WhatsApp.'),
  payment_busy: t('Tagihanmu baru saja dibuat. Tunggu 1 menit, lalu tekan bayar lagi.'),
};
// Jurusan & tingkat sebagai label yang menonjol; fashl & tahun lebih redup.
const MetaChips = ({ x }) => (
  <div className="flex flex-wrap gap-1.5" data-bank-talkhis-meta>
    <span className="text-[11px] font-semibold rounded-full px-2.5 py-1 bg-emerald-400/10 text-emerald-300 border border-emerald-400/25">{labelJurusan(x)}</span>
    {x.tingkat ? <span className="text-[11px] font-semibold rounded-full px-2.5 py-1 bg-gold-500/10 text-gold-300 border border-gold-500/30">{labelTingkat(x)}</span> : null}
    {[FASHL_LABEL[x.fashl], x.tahun].filter(Boolean).map(v => <span key={v} className="text-[11px] rounded-full px-2.5 py-1 bg-white/5 text-ink-soft border border-white/10">{v}</span>)}
  </div>
);

// Tebal PDF-nya (perkiraan): versi lengkap & versi bagan.
const TebalPdf = ({ slug, className = '' }) => {
  const h = halamanPdf(slug);
  return h && <div className={`text-xs text-ink-muted ${className}`} data-bank-talkhis-halaman>{t('PDF ±{a} halaman · versi bagan ±{b} halaman', { a: h[0], b: h[1] })}</div>;
};

// Buka form masuk, lalu kembali ke `path` setelah login (postLoginPath di src/app.jsx).
const masukLalu = (path) => {
  try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path, at: Date.now() })); } catch {}
  window.dispatchEvent(new CustomEvent('talqeeh:open-login'));
};
// /ai-partner mengalihkan yang belum masuk ke beranda, jadi untuk mereka yang dibuka form masuk.
const bukaAiPartner = () => {
  if (window.getSession?.()) navigate('/ai-partner');
  else masukLalu('/ai-partner');
};

// Ajakan ke langkah Pahami di AI Partner (ringkasan & peta konsep dari muqarrar yang diunggah).
const AjakanPahami = ({ className = '' }) => (
  <div className={`rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-5 flex flex-col sm:flex-row sm:items-center gap-3 ${className}`} data-bank-talkhis-pahami>
    <div className="flex-1 text-sm text-ink-muted"><b className="text-ink">{t('Mau yang lebih ringkas dan lebih mudah dipahami?')}</b> {t('Coba fitur Pahami di Talqeeh: unggah muqarrarmu, nanti disusun jadi ringkasan. Dengan Paket Imtihan, ada peta konsepnya juga.')}</div>
    <button onClick={() => { window.logFunnel?.('visit', 'bank_talkhis_pahami'); bukaAiPartner(); }} className="btn btn-primary text-sm px-4 py-2.5 justify-center shrink-0">{t('Coba fitur Pahami')}</button>
  </div>
);

/* Pilih satu bab dari talkhis yang terbuka → form "Cek & simpan" AI Partner terbuka dengan teks bab itu.
   Teksnya langsung dari sumber (bukan unggah PDF): tidak ada halaman yang dibaca AI, dan bisa untuk semua akun. */
const PelajariBab = ({ md, maddah, className = '', asal = 'bank_talkhis_pelajari', salinan = true }) => {
  const bab = useMemo(() => babTalkhis(md), [md]);
  const [i, setI] = useState(0);
  const [hasil, setHasil] = useState('');
  useEffect(() => { setI(0); setHasil(''); }, [md]);
  if (!bab.length) return null;
  const b = bab[i] || bab[0];
  const pelajari = () => {
    titipBab({ maddah, judul: b.judul, teks: b.teks });
    window.logFunnel?.('visit', asal);
    navigate('/ai-partner');
  };
  const salin = async () => {
    try { await navigator.clipboard.writeText(b.teks); setHasil('ok'); window.logFunnel?.('visit', 'bank_talkhis_salin_bab'); }
    catch { setHasil('gagal'); }
  };
  return (
    <div className={className} data-bank-talkhis-pelajari>
      <div className="flex flex-col sm:flex-row gap-2">
        <select value={i} onChange={e => { setI(Number(e.target.value)); setHasil(''); }} aria-label={t('Pilih bab yang mau dipelajari')} dir="rtl"
          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-ink" style={{ fontSize: 16 }}>
          {bab.map((x, k) => <option key={k} value={k}>{x.judul || k + 1}</option>)}
        </select>
        <button onClick={pelajari} className="btn btn-primary text-sm px-4 py-2.5 justify-center shrink-0">{t('Pelajari di AI Partner')}</button>
      </div>
      {salinan && <button onClick={salin} className="mt-1 py-2 text-xs text-ink-muted hover:text-ink underline underline-offset-2">{t('Salin bab ini')}</button>}
      <p role="status" className={`text-xs ${hasil === 'gagal' ? 'text-amber-300' : 'text-emerald-300'}`}>{hasil === 'ok' ? t('Teks bab tersalin.') : hasil === 'gagal' ? t('Browser menolak menyalin. Blok teks babnya di bawah, lalu salin manual.') : ''}</p>
    </div>
  );
};
/* Muncul tepat setelah PDF diunduh: talkhis yang sama bisa langsung dipelajari pakai AI. Sekali per talkhis tiap kunjungan,
   supaya yang mengunduh ulang (atau mengunduh versi bagannya) tidak ditanya terus. */
const sudahDitawari = (slug) => {
  const kunci = `talqeeh_tawar_unduh:${slug}`;
  try { if (sessionStorage.getItem(kunci)) return true; sessionStorage.setItem(kunci, '1'); } catch {}
  return false;
};
const AjakanUnduh = ({ open, onClose, md, maddah, paket, jumlah, url }) => {
  const tutup = useRef(null);
  useEffect(() => {
    if (!open) return;
    const sebelumnya = document.activeElement;
    tutup.current?.focus();
    return () => sebelumnya?.focus?.();
  }, [open]);
  const fitur = [
    [t('Pahami'), t('Satu bab diringkas AI, kamu dapat intinya dulu.')],
    [t('Baca Muqarrar'), t('Pilih satu pembahasan, baca Arabnya lalu artinya.'), 1],
  ];
  return (
    <Modal open={open} onClose={onClose} size="md">
      <div role="dialog" aria-modal="true" aria-labelledby="ajakan-unduh-judul" className="p-5 sm:p-6" data-bank-talkhis-ajakan-unduh>
        <div className="flex items-start gap-3">
          <h2 id="ajakan-unduh-judul" className="flex-1 font-display text-xl font-semibold text-ink leading-tight">{t('PDF sedang diunduh. Yuk, cicil bacanya!')}</h2>
          <button ref={tutup} onClick={onClose} aria-label={t('Tutup')} className="-mt-2 -mr-2 w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-ink-muted hover:text-ink"><Icon name="x" className="w-5 h-5"/></button>
        </div>
        <p className="text-sm text-ink-muted mt-1" data-bank-talkhis-cek-unduhan>{t('Cek di folder Download atau aplikasi File.')} {url && <a href={url} className="text-emerald-300 underline underline-offset-2">{t('Belum muncul? Unduh lagi')}</a>}</p>
        <p className="text-sm text-ink-muted mt-3">{jumlah > 1 ? t('{n} pembahasan jadi ringan kalau dibuka satu per satu.', { n: jumlah }) : t('Talkhis tebal jadi ringan kalau dibuka satu per satu.')}</p>
        <ul className="mt-4 space-y-2">
          {fitur.map(([nama, guna, berbayar]) => (
            <li key={nama} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-ink">{nama}</span>
                {!paket && <span className={`text-[11px] font-semibold shrink-0 ${berbayar ? 'text-gold-300' : 'text-emerald-300'}`}>{berbayar ? t('Paket Imtihan') : t('Bisa dicoba gratis')}</span>}
              </div>
              <div className="text-sm text-ink-muted mt-0.5 leading-snug">{guna}</div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted mt-2">{t('Ada juga flashcard, kuis, peta konsep, tutor AI, dan latihan tahriri.')}</p>
        <div className="text-sm font-semibold text-ink mt-5 mb-2">{t('Mulai dari bab mana?')}</div>
        <PelajariBab md={md} maddah={maddah} asal="bank_talkhis_unduh_lanjut" salinan={false}/>
        {!paket && <p className="text-xs text-ink-muted mt-2">{t('Ringkasan, flashcard, dan kuis bisa dicoba gratis untuk 1 materi.')} <button onClick={() => { window.logFunnel?.('visit', 'bank_talkhis_unduh_paket'); navigate('/gabung'); }} className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200">{t('Lihat Paket Imtihan')}</button></p>}
        <button onClick={onClose} className="mt-3 w-full py-2.5 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
      </div>
    </Modal>
  );
};

// Di akhir tiap bab yang dibaca: langsung lanjut ke AI Partner dengan bab itu, tanpa memilih lagi dari daftar.
const LanjutBab = ({ b, maddah }) => (
  <div className="mt-6 mb-8 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3" dir="ltr" data-bank-talkhis-lanjut>
    <div className="flex-1 min-w-0 text-sm text-ink-muted"><b className="text-ink">{t('Selesai baca bagian ini?')}</b> {t('Lanjut pahami, hafalkan, dan uji dirimu dari bagian yang sama.')}</div>
    <button onClick={() => { titipBab({ maddah, judul: b.judul, teks: b.teks }); window.logFunnel?.('visit', 'bank_talkhis_lanjut_bab'); navigate('/ai-partner'); }}
      aria-label={`${t('Lanjut di AI Partner')}: ${b.judul}`} className="btn btn-primary text-sm px-4 py-2.5 justify-center shrink-0">{t('Lanjut di AI Partner')}</button>
  </div>
);
const PanduanAiPartner = ({ md, maddah, className = '' }) => {
  const langkah = [
    [t('Pilih satu bab'), md ? t('Pilih babnya di atas, lalu tekan Pelajari di AI Partner. Satu bab dulu supaya fokus.') : t('Di halaman talkhis yang sudah terbuka, pilih satu bab, lalu tekan Pelajari di AI Partner.')],
    [t('Simpan jadi materi'), t('Teks babnya sudah terisi di AI Partner. Cek sebentar, lalu simpan.')],
    [t('Baca ringkasannya di Pahami'), t('AI menyusun inti bab itu jadi ringkasan. Dengan Paket Imtihan, ada peta konsepnya juga.')],
    [t('Hafalkan, lalu uji dirimu'), t('Pakai Flashcard untuk hafalan dan Kuis untuk cek paham atau belum. Yang masih bingung, tanyakan di tab Tanya (Paket Imtihan).')],
  ];
  const isi = (
    <>
      <ol className="mt-4 space-y-4">
        {langkah.map(([judul, teks], n) => (
          <li key={n} className="flex gap-3">
            <span aria-hidden="true" className="shrink-0 w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-200 text-sm font-semibold flex items-center justify-center">{n + 1}</span>
            <div className="flex-1 min-w-0 text-sm text-ink-muted"><b className="text-ink block">{judul}</b>{teks}</div>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        {!md && <button onClick={() => { window.logFunnel?.('visit', 'bank_talkhis_panduan'); bukaAiPartner(); }} className="btn btn-primary text-sm px-4 py-2.5 justify-center shrink-0">{t('Buka AI Partner')}</button>}
        <p className="text-xs text-ink-soft">{t('Hasil AI memakai token akunmu. Tetap cocokkan dengan muqarrar sebelum dihafal.')}</p>
      </div>
    </>
  );
  const kotak = `rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-5 ${className}`;
  // Di talkhis yang terbuka: pilihan bab langsung terlihat, langkah lengkapnya dilipat supaya teksnya tidak terdorong ke bawah.
  return md ? (
    <section className={kotak} data-bank-talkhis-panduan>
      <h2 className="text-sm font-semibold text-ink">{t('Pelajari satu bab di AI Partner')}</h2>
      <p className="text-sm text-ink-muted mt-1 mb-3">{t('Pilih babnya, nanti disusun jadi ringkasan, flashcard, dan kuis.')}</p>
      <PelajariBab md={md} maddah={maddah}/>
      <details className="mt-1">
        <summary className="cursor-pointer text-sm text-emerald-300 py-1">{t('Cara mudah memahami talkhis pakai AI Partner')}</summary>
        {isi}
      </details>
    </section>
  ) : (
    <section className={kotak} data-bank-talkhis-panduan>
      <h2 className="font-display text-lg font-semibold text-ink">{t('Cara mudah memahami talkhis pakai AI Partner')}</h2>
      {isi}
    </section>
  );
};

const callBank = async (body) => {
  const send = window.authFetch || ((url, opts) => fetch(url, { ...opts, headers: { 'Content-Type': 'application/json' } }));
  const r = await send('/api/login?action=talkhis-bank', { method: 'POST', body: JSON.stringify(body) });
  return r.json();
};

const BankTalkhisList = () => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [fak, setFak] = useState('');
  useEffect(() => {
    window.logFunnel?.('visit', 'bank_talkhis');
    callBank({ op: 'list' }).then(d => d.ok ? setItems(d.items || []) : setError(d.error || t('Gagal memuat.'))).catch(() => setError(t('Gagal memuat. Periksa koneksi.')));
  }, []);
  const facs = useMemo(() => [...new Set((items || []).map(x => x.fakultas))], [items]);
  const shown = (items || []).filter(x => (!fak || x.fakultas === fak) && (!q || `${x.title} ${x.maddah} ${x.kitab || ''}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="container-x py-8 md:py-12 max-w-5xl">
      <div className="text-xs uppercase tracking-[0.2em] text-gold-300 mb-2">{terminOn() ? t('Semua talkhis terbuka dengan Paket Termin') : t('Member Paket Imtihan cuma Rp5rb per talkhis')}</div>
      <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">Bank Talkhis</h1>
      <p className="text-ink-muted mt-2 max-w-2xl">{t('Talkhis muqarrar Al-Azhar per maddah, disusun dari kitabnya dan lengkap dengan prediksi soal imtihan. Baca di sini atau unduh PDF-nya. Tetap cocokkan dengan muqarrar-mu sebelum dihafal.')}</p>
      <div className="flex flex-wrap gap-2 mt-6">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Cari maddah atau kitab…')} aria-label={t('Cari talkhis')}
          className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-emerald-400/50"/>
        {facs.length > 1 && (
          <select value={fak} onChange={e => setFak(e.target.value)} aria-label={t('Fakultas')} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-ink">
            <option value="">{t('Semua fakultas')}</option>
            {facs.map(f => <option key={f} value={f}>{FAKULTAS_LABEL[f] || f}</option>)}
          </select>
        )}
      </div>
      <AjakanPahami className="mt-6"/>
      {error && <div className="mt-6 text-sm text-amber-300">{error}</div>}
      {!items && !error && <div className="grid sm:grid-cols-2 gap-3 mt-6">{[0, 1, 2, 3].map(i => <div key={i} className="h-32 rounded-2xl bg-white/[0.03] border border-white/5 animate-pulse"/>)}</div>}
      {items && !shown.length && <div className="mt-10 text-center text-sm text-ink-muted">{items.length ? t('Tidak ada talkhis yang cocok.') : t('Talkhis pertama sedang disiapkan. Cek lagi sebentar lagi ya.')}</div>}
      <div className="grid sm:grid-cols-2 gap-3 mt-6" data-bank-talkhis-list>
        {shown.map(x => (
          <button key={x.slug} onClick={() => navigate(`/bank-talkhis/${x.slug}`)}
            className="text-left rounded-2xl border border-white/10 bg-white/[0.02] hover:border-emerald-400/40 hover:bg-white/[0.04] p-5 transition">
            <MetaChips x={x}/>
            <div className="text-[11px] uppercase tracking-wider text-ink-soft mt-3">{t('Maddah')}</div>
            <div className="font-display text-lg font-semibold text-ink leading-snug">{x.maddah}</div>
            {x.kitab && <div className="text-sm text-ink-muted mt-0.5" dir="auto" style={{ textAlign: 'start' }}>{x.kitab}</div>}
            <div className="text-sm text-ink-muted mt-0.5">{x.title}</div>
            <TebalPdf slug={x.slug} className="mt-2"/>
            <div className="flex items-center justify-between mt-4 text-xs">
              <span className="text-emerald-300 font-semibold">{t('{n} pembahasan', { n: x.topics })}{x.halaman ? <> · <bdi>{x.halaman}</bdi></> : ''}</span>
              <span className="text-ink-soft">{x.price > 0 ? <b className="text-gold-300 font-semibold">{rbLabel(x.price)}</b> : t('Gratis')} · {t('Baca')} →</span>
            </div>
          </button>
        ))}
      </div>
      <PanduanAiPartner className="mt-10"/>
      <div className="mt-3 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 text-sm text-ink-muted"><b className="text-ink">{t('Maddah-mu belum ada?')}</b> {t('Unggah muqarrar atau diktatmu ke AI Partner, talkhisnya jadi dalam beberapa menit.')}</div>
        <button onClick={bukaAiPartner} className="btn btn-gold text-sm px-4 py-2.5 justify-center">{t('Bikin talkhis sendiri')}</button>
      </div>
    </div>
  );
};

/* Salinan isi lengkap di browser pembaca (per akun), supaya talkhis yang dibuka lagi tidak diunduh ulang dari server.
   Dicocokkan dengan updated_at: kalau admin mengubah talkhis, isi baru dikirim dan salinan diganti. Paling banyak 4 judul. */
const SAVE_PREFIX = 'tk_bank:';
const saveKey = (slug, code) => `${SAVE_PREFIX}${code || '-'}:${slug}`;
const readSaved = (slug, code) => {
  if (!code) return null;
  try { const v = JSON.parse(localStorage.getItem(saveKey(slug, code)) || 'null'); return v?.u && v?.md ? v : null; } catch { return null; }
};
const saveCopy = (slug, code, d) => {
  if (!code || !d.item?.updated_at) return;
  const value = JSON.stringify({ u: d.item.updated_at, md: d.md, bagan: d.bagan || null, at: Date.now() });
  const ours = () => Object.keys(localStorage).filter(k => k.startsWith(SAVE_PREFIX) && k !== saveKey(slug, code))
    .map(k => { try { return [k, JSON.parse(localStorage.getItem(k))?.at || 0]; } catch { return [k, 0]; } })
    .sort((a, b) => a[1] - b[1]).map(([k]) => k);
  try {
    let old = ours();
    while (old.length > 3) localStorage.removeItem(old.shift());
    for (;;) {
      try { localStorage.setItem(saveKey(slug, code), value); return; }
      catch { if (!old.length) return; localStorage.removeItem(old.shift()); }
    }
  } catch {}
};

const BankTalkhisRead = ({ slug }) => {
  const { session } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [buying, setBuying] = useState(false);
  const [buyErr, setBuyErr] = useState('');
  const [kupon, setKupon] = useState('');
  const [kuponOpen, setKuponOpen] = useState(false);
  const [kuponBusy, setKuponBusy] = useState(false);
  useEffect(() => {
    if (!reload) setData(null);
    setError('');
    const saved = readSaved(slug, session?.code);
    callBank({ op: 'get', slug, have: saved?.u || undefined }).then(d => {
      if (!d.ok) { setError(d.status === 'not_found' ? t('Talkhis ini tidak ditemukan atau sudah ditarik.') : (d.error || t('Gagal memuat.'))); return; }
      // Isi belum berubah sejak terakhir dibuka → pakai salinan di browser (server tidak mengirim ulang).
      if (d.cached) {
        if (!saved) { setReload(n => n + 1); return; }
        d = { ...d, md: saved.md, bagan: saved.bagan || null };
      } else if (!d.locked && d.md) saveCopy(slug, session?.code, d);
      setData(d);
      window.logFunnel?.('visit', d.locked ? 'bank_talkhis_preview' : 'bank_talkhis_full');
    }).catch(() => setError(t('Gagal memuat. Periksa koneksi.')));
  }, [slug, session?.code, reload]);
  // Lunas (dicek pemantau tagihan global setelah kembali dari Mayar) → muat ulang supaya isi lengkap tampil.
  useEffect(() => {
    const onPaid = (e) => { if (e.detail?.plan === 'talkhis_bank') setReload(n => n + 1); };
    window.addEventListener('talqeeh:checkout-paid', onPaid);
    return () => window.removeEventListener('talqeeh:checkout-paid', onPaid);
  }, []);
  // Tagihan Mayar; setelah bayar, Mayar mengembalikan pembeli ke halaman ini (returnTo, src/app.jsx).
  const buy = async () => {
    setBuying(true);
    setBuyErr('');
    window.logFunnel?.('click_pay', 'bank_talkhis_buy');
    const r = await window.createCheckout('talkhis_bank', { talkhis: slug });
    if (r.status === 'cancelled') { setBuying(false); return; }  // jendela nomor WhatsApp ditutup
    if (!r.ok || !r.checkout?.link) {
      setBuying(false);
      setBuyErr(BUY_ERRORS[r.status] || t('Gagal membuat tagihan. Coba lagi sebentar, atau hubungi admin.'));
      if (r.status === 'already_owned') setReload(n => n + 1);
      return;
    }
    window.savePendingCheckout?.({ ...r.checkout, at: Date.now(), returnTo: `/bank-talkhis/${slug}` });
    window.location.href = r.checkout.link;
  };
  // Kupon grup WhatsApp (GRUPWA): untuk 50 akun pertama yang memakainya, talkhis langsung terbuka tanpa tagihan.
  const redeem = async (e) => {
    e?.preventDefault?.();
    if (!kupon.trim() || kuponBusy) return;
    setKuponBusy(true);
    setBuyErr('');
    const r = await window.createCheckout('talkhis_bank', { talkhis: slug, coupon: kupon.trim() });
    setKuponBusy(false);
    if (r.ok && r.free) { window.logFunnel?.('coupon', 'bank_talkhis_grupwa'); setReload(n => n + 1); return; }
    setBuyErr(BUY_ERRORS[r.status] || t('Kupon belum bisa dipakai. Coba lagi sebentar, atau hubungi admin.'));
    if (r.status === 'already_owned') setReload(n => n + 1);
  };
  // Tampilan: 'full' = talkhis lengkap, 'bagan' = versi bagan (kalau talkhis ini punya).
  const [view, setView] = useState('full');
  const [ajakan, setAjakan] = useState(false);
  const tutupAjakan = useCallback(() => setAjakan(false), []);
  // PDF siap unduh: '' | 'proses' | 'cetak' (PDF belum dibuat, pakai halaman cetak) | 'gagal' | tautan unduhnya.
  const [pdf, setPdf] = useState('');
  const pdfUrl = pdf.startsWith('https:') ? pdf : '';
  useEffect(() => { setView('full'); setAjakan(false); }, [slug]);
  useEffect(() => { setPdf(''); }, [slug, view]);
  const bagan = view === 'bagan' && data?.hasBagan;
  // Talkhis yang terbuka ditampilkan per bab, supaya tiap bab berakhir dengan tombol lanjut belajar. Pratinjau tetap satu bagian.
  const babs = useMemo(() => {
    if (!data?.md) return [];
    const ltr = bacaKiri(data.md);
    if (!data.access) return [{ html: talkhisHtml(data.md, undefined, { ltr }) }];
    return babTalkhis(data.md).map(b => ({ ...b, html: talkhisHtml(b.teks, undefined, { ltr }), lanjut: babDipelajari(b) }));
  }, [data?.md, data?.access]);
  const baganBody = useMemo(() => (data?.bagan ? baganHtml(data.bagan) : ''), [data?.bagan]);
  // Pratinjau untuk yang belum membuka: contoh pembahasan dari tengah + awal versi bagan.
  const sampleHtml = useMemo(() => (data?.sample?.md ? talkhisHtml(data.sample.md, undefined, { ltr: bacaKiri(data.sample.md) }) : ''), [data?.sample?.md]);
  const baganPreviewHtml = useMemo(() => (data?.baganPreview ? baganHtml(data.baganPreview) : ''), [data?.baganPreview]);
  const topics = (data?.toc || []).filter(h => h.level === 3);
  // Tautannya dikirim server sebagai lampiran, jadi berkasnya langsung terunduh dan halaman ini tetap terbuka.
  const download = async () => {
    if (pdf === 'proses') return;
    setPdf('proses');
    window.logFunnel?.('click_pay', bagan ? 'bank_talkhis_pdf_bagan' : 'bank_talkhis_pdf');
    const r = await callBank({ op: 'pdf', slug, bagan: !!bagan }).catch(() => null);
    if (!r?.ok || !r.url) { setPdf(r?.status === 'not_ready' ? 'cetak' : 'gagal'); return; }
    setPdf(r.url);
    window.location.assign(r.url);
    if (data.md && !sudahDitawari(slug)) setAjakan(true);
  };
  const cetak = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(dokTalkhis(data.item, bagan && data.bagan ? data.bagan : data.md, { bagan: !!(bagan && data.bagan), asal: window.location.origin }));
    w.document.close();
  };
  // Isi talkhis yang terbuka jadi kasus dan soal di game Talqeeh World (src/seribu-menara.js).
  const mainGame = () => { titipTalkhis({ maddah: data.item.maddah, judul: data.item.title, md: data.md }); window.logFunnel?.('visit', 'bank_talkhis_main_game'); navigate('/seribu-menara'); };
  const join = () => { window.logFunnel?.('view_join', 'bank_talkhis'); masukLalu(`/bank-talkhis/${slug}`); };
  return (
    <div className="container-x py-6 md:py-10 max-w-4xl">
      <button onClick={() => navigate('/bank-talkhis')} className="text-sm text-ink-muted hover:text-ink">← Bank Talkhis</button>
      {error && <div className="mt-8 text-center text-sm text-amber-300">{error}</div>}
      {!data && !error && <div className="mt-6 h-64 rounded-2xl bg-white/[0.03] animate-pulse"/>}
      {data && (
        <>
          <div className="mt-4">
            <MetaChips x={data.item}/>
            <div className="text-[11px] uppercase tracking-wider text-ink-soft mt-3">{t('Maddah')}</div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink leading-tight">{data.item.maddah}</h1>
            {data.item.kitab && <div className="text-ink-muted mt-1" dir="auto" style={{ textAlign: 'start' }}>{data.item.kitab}{data.item.halaman ? ` (${data.item.halaman})` : ''}</div>}
            <div className="text-ink-muted mt-1">{data.item.title}{!data.item.kitab && data.item.halaman ? <> · <bdi>{data.item.halaman}</bdi></> : ''}</div>
            <TebalPdf slug={slug} className="mt-2"/>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {data.access && <button onClick={download} disabled={pdf === 'proses'} className="btn btn-gold text-sm px-4 py-2.5" data-bank-talkhis-pdf>{pdf === 'proses' ? t('Menyiapkan PDF…') : bagan ? t('Unduh PDF bagan') : t('Unduh PDF')}</button>}
              {data.access && data.md && worldTerbuka() && <button onClick={mainGame} className="btn btn-ghost text-sm px-4 py-2.5" data-bank-talkhis-main>{t('Main dari talkhis ini')}</button>}
              {data.access === 'termin' && (
                <span className="text-[11px] rounded-full px-2.5 py-1 text-emerald-200" style={{ background: 'rgba(62,207,142,0.12)', border: '1px solid rgba(62,207,142,0.25)' }} data-bank-talkhis-access="termin">
                  {t('Terbuka lewat paket terminmu')}
                </span>
              )}
              {data.access === 'bought' && (
                <span className="text-[11px] rounded-full px-2.5 py-1 text-emerald-200" style={{ background: 'rgba(62,207,142,0.12)', border: '1px solid rgba(62,207,142,0.25)' }} data-bank-talkhis-access>
                  {t('Sudah kamu beli')}
                </span>
              )}
              {!data.access && data.price > 0 && (
                <span className="text-sm font-semibold text-gold-300">
                  {data.paket && data.basePrice > data.price && <s className="text-ink-soft font-normal mr-1.5">{rupiah(data.basePrice)}</s>}
                  {rupiah(data.price)}{data.paket && data.basePrice > data.price ? ` · ${t('harga member')}` : ''} <Ringgit n={data.price} className="font-normal text-ink-muted"/>
                </span>
              )}
              <span className="text-xs text-ink-soft">{t('{n} pembahasan · disusun dengan Talqeeh, cocokkan dengan muqarrar sebelum dihafal', { n: topics.length })}</span>
            </div>
            <div role="status" className="text-sm text-ink-muted" data-bank-talkhis-pdf-kabar>
              {pdfUrl && !ajakan && <p className="mt-2">{t('PDF sedang diunduh.')} {t('Cek di folder Download atau aplikasi File.')} <a href={pdfUrl} className="text-emerald-300 underline underline-offset-2">{t('Belum muncul? Unduh lagi')}</a></p>}
              {(pdf === 'cetak' || pdf === 'gagal') && <p className="mt-2 text-amber-300">{pdf === 'cetak' ? t('PDF talkhis ini masih disiapkan. Sementara itu, buka halaman cetak lalu pilih "Simpan sebagai PDF".') : t('PDF belum bisa diunduh. Coba lagi, atau buka halaman cetak lalu pilih "Simpan sebagai PDF".')} <button onClick={cetak} className="py-2 underline underline-offset-2 text-emerald-300">{t('Buka halaman cetak')}</button></p>}
            </div>
          </div>
          {data.hasBagan && (
            <div className="mt-5 inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1" role="tablist" data-bank-talkhis-views>
              {[['full', t('Talkhis lengkap')], ['bagan', t('Versi bagan')]].map(([k, l]) => (
                <button key={k} role="tab" aria-selected={view === k} onClick={() => { setView(k); window.logFunnel?.('visit', `bank_talkhis_view_${k}`); }}
                  className={`text-sm px-4 py-2 rounded-lg transition ${view === k ? 'bg-emerald-500/15 text-emerald-200' : 'text-ink-muted hover:text-ink'}`} data-bank-talkhis-view={k}>{l}</button>
              ))}
            </div>
          )}
          {data.access && data.md && <AjakanUnduh open={ajakan} onClose={tutupAjakan} md={data.md} maddah={data.item.maddah} paket={data.paket} jumlah={topics.length} url={pdfUrl}/>}
          {data.access && data.md && <PanduanAiPartner md={data.md} maddah={data.item.maddah} className="mt-5"/>}
          {!bagan && data.locked && topics.length > 1 && (
            <details className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <summary className="cursor-pointer text-sm text-ink">{t('Daftar isi ({n} pembahasan)', { n: topics.length })}</summary>
              <ol className="tk-mini mt-3">{topics.map((h, i) => <li key={i}>{h.text}</li>)}</ol>
            </details>
          )}
          {data.locked && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-4 py-3 text-sm text-ink-muted" data-bank-talkhis-preview-note>
              <span className="text-gold-300 font-semibold shrink-0">{t('Pratinjau gratis')}</span>
              <span>{bagan
                ? t("Awal versi bagan: pohon pembagian dan kotak, jauh lebih tipis dari talkhis lengkap, enak buat muraja'ah malam imtihan.")
                : data.sample ? t('Bagian awal dan satu pembahasan dari tengah talkhis, persis seperti yang kamu dapat setelah membuka.') : t('Bagian awal, persis seperti yang kamu dapat setelah membuka.')}</span>
            </div>
          )}
          {bagan && !data.bagan && (
            <div className="relative mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 md:p-6 overflow-hidden" data-bank-talkhis-bagan-locked>
              {baganPreviewHtml
                ? <div className="bg-body" dir={bacaKiri(data.baganPreview) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: baganPreviewHtml }} data-bank-talkhis-bagan-preview/>
                : <div className="text-sm text-ink-muted">{t('Versi bagan terbuka bersama talkhis lengkapnya, sudah termasuk PDF.')}</div>}
              {baganPreviewHtml && <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none" style={{ background: 'linear-gradient(transparent, var(--bg-0, #0c0c0c))' }}/>}
            </div>
          )}
          {bagan && data.bagan && (
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4 md:p-6">
              <div className="bg-body" dir={bacaKiri(data.bagan) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: baganBody }} data-bank-talkhis-bagan/>
            </div>
          )}
          {!bagan && (
            <div className="relative mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4 md:p-6">
              {babs.map((b, i) => (
                <React.Fragment key={i}>
                  <div className="tk-body" dir={bacaKiri(data.md) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: b.html }}/>
                  {b.lanjut && <LanjutBab b={b} maddah={data.item.maddah}/>}
                </React.Fragment>
              ))}
              {data.locked && !sampleHtml && <div className="absolute inset-x-0 bottom-0 h-32 rounded-b-2xl pointer-events-none" style={{ background: 'linear-gradient(transparent, var(--bg-0, #0c0c0c))' }}/>}
            </div>
          )}
          {!bagan && data.locked && sampleHtml && (
            <>
              <div className="mt-5 flex items-center gap-3 text-xs text-ink-soft" data-bank-talkhis-sample-label>
                <span className="h-px flex-1 bg-white/10"/>
                <span>{t('Lompat ke tengah talkhis · pembahasan {a} dari {b}', { a: data.sample.no, b: topics.length })}{data.sample.chapter ? <> · <bdi>{data.sample.chapter}</bdi></> : ''}</span>
                <span className="h-px flex-1 bg-white/10"/>
              </div>
              <div className="relative mt-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 md:p-6 overflow-hidden" data-bank-talkhis-sample>
                <div className="tk-body" dir={bacaKiri(data.sample?.md) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: sampleHtml }}/>
                <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none" style={{ background: 'linear-gradient(transparent, var(--bg-0, #0c0c0c))' }}/>
              </div>
            </>
          )}
          {data.locked && data.gate === 'login' && (
            <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-5 text-center" data-bank-talkhis-gate="login">
              <div className="font-display text-xl font-semibold text-ink">{t('Buka semua {n} pembahasan', { n: topics.length })}</div>
              <p className="text-sm text-ink-muted mt-1.5 max-w-md mx-auto">
                {data.price > 0
                  ? terminOn() ? t('Masuk dengan Google dulu, lalu bayar {harga} sekali untuk talkhis ini, sudah termasuk PDF-nya. Dengan Paket Termin semua talkhis langsung terbuka.', { harga: rupiah(data.price) })
                  : t('Masuk dengan Google dulu, lalu bayar {harga} sekali untuk talkhis ini, sudah termasuk PDF-nya. Member Paket Imtihan cukup bayar {member}.', { harga: rupiah(data.price), member: rupiah(data.memberPrice ?? 5000) })
                  : t('Masuk dengan Google, langsung bisa baca semuanya dan unduh PDF-nya. Gratis.')}
              </p>
              <button onClick={join} className="btn btn-gold text-sm px-5 py-3 mt-4 justify-center">{t('Masuk untuk membuka')}</button>
            </div>
          )}
          {data.locked && data.gate === 'buy' && (
            <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-5 text-center" data-bank-talkhis-gate="buy">
              <div className="font-display text-xl font-semibold text-ink">{t('Buka talkhis lengkap')} · {rupiah(data.price)} <Ringgit n={data.price} className="text-sm font-normal text-ink-muted"/></div>
              <p className="text-sm text-ink-muted mt-1.5 max-w-md mx-auto">
                {data.hasBagan
                  ? t('{n} pembahasan beserta prediksi soal imtihan, versi bagan yang ringkas, plus PDF untuk dicetak. Sekali bayar lewat QRIS, VA, atau e-wallet, terbuka selamanya di akunmu.', { n: topics.length })
                  : t('{n} pembahasan beserta prediksi soal imtihan plus PDF untuk dicetak. Sekali bayar lewat QRIS, VA, atau e-wallet, terbuka selamanya di akunmu.', { n: topics.length })}
              </p>
              <button onClick={buy} disabled={buying} className={`btn btn-gold text-sm px-5 py-3 mt-4 justify-center ${buying ? 'opacity-60 cursor-wait' : ''}`} data-bank-talkhis-buy>
                {buying ? t('Menyiapkan tagihan…') : `${t('Beli talkhis ini')} · ${rupiah(data.price)}`}
              </button>
              <PurchaseNote className="mt-2"/>
              {buyErr && <p className="text-xs text-rose-300 mt-2" role="alert">{buyErr}</p>}
              {kuponOpen ? (
                <form onSubmit={redeem} className="mt-3 flex gap-2 max-w-xs mx-auto" data-bank-talkhis-kupon>
                  <label htmlFor="bt-kupon" className="sr-only">{t('Kode kupon')}</label>
                  <input id="bt-kupon" value={kupon} onChange={e => setKupon(e.target.value.toUpperCase())} placeholder={t('Kode kupon')} autoComplete="off" autoCapitalize="characters"
                    className="flex-1 min-w-0 rounded-xl bg-black/30 border border-white/15 px-3 py-2.5 text-sm text-ink tracking-wider focus:outline-none focus:border-emerald-400/60"/>
                  <button type="submit" disabled={kuponBusy || !kupon.trim()} className="btn btn-ghost text-sm px-4 py-2.5 disabled:opacity-50">{kuponBusy ? t('Memeriksa…') : t('Pakai')}</button>
                </form>
              ) : (
                <button onClick={() => setKuponOpen(true)} className="mt-3 text-xs text-ink-muted underline underline-offset-2 hover:text-ink" data-bank-talkhis-kupon-buka>{t('Punya kode kupon?')}</button>
              )}
              {data.paket ? (
                <div className="mt-3 text-xs text-emerald-300">{data.basePrice > data.price ? t('Harga member Paket, biasanya {harga}.', { harga: rupiah(data.basePrice) }) : t('Harga member Paket.')}</div>
              ) : !terminOn() && (data.memberPrice ?? 5000) < data.price && (
                <div className="mt-4 pt-4 border-t border-white/10 text-sm text-ink-muted">
                  {t('Sering butuh talkhis?')} <button onClick={() => navigate('/gabung')} className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200">{t('Ambil Paket Imtihan')}</button>: {t('semua talkhis di Bank Talkhis cuma {harga}, plus AI Partner untuk kuis & latihan syafawi.', { harga: rupiah(data.memberPrice ?? 5000) })}
                </div>
              )}
              {terminOn() && (
                <div className="mt-4 pt-4 border-t border-white/10 text-sm text-ink-muted" data-bank-talkhis-termin>
                  {t('Sering butuh talkhis?')} <button onClick={() => navigate('/gabung')} className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200">{data.paket ? t('Perpanjang Termin') : t('Ambil Paket Termin')}</button>{t(', semua talkhis di Bank Talkhis terbuka selama 5 bulan.')}
                </div>
              )}
              {uiLang() !== 'id' && window.OverseasPayLink && (
                <window.OverseasPayLink adminWa={window.DEFAULT_ADMIN_WA} email={session?.email} amount={data.price} item={`Talkhis ${data.item?.maddah || slug}`} className="mt-5 pt-5 border-t border-white/10"/>
              )}
            </div>
          )}
          {!data.access && <PanduanAiPartner className="mt-6"/>}
          {data.access && (
            <div className="mt-6 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-5">
              <div className="text-sm text-ink-muted mb-3"><b className="text-ink">{t('Ujikan dirimu:')}</b> {t('pilih babnya untuk kuis, flashcard, dan latihan syafawi dari teks talkhis ini.')}</div>
              <PelajariBab md={data.md} maddah={data.item.maddah}/>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const BankTalkhisPage = () => {
  const path = useRoute();
  const slug = path.replace(/^\/bank-talkhis\/?/, '').split('?')[0];
  return slug ? <BankTalkhisRead slug={decodeURIComponent(slug)}/> : <BankTalkhisList/>;
};

Object.assign(window, { BankTalkhisPage });
