import React, { useMemo, useState } from 'react';
import ReferenceEvidence from '../components/ReferenceEvidence.jsx';
import { t } from '../i18n.js';
/* Talqeeh — Muqaranah "Tanya kasus ke Majelis": pengguna menulis kasus, server (aksi muqaranah-ai, op 'kasus')
   mencari teks kitab di Pustaka Rujukan dan hanya mengembalikan pendapat madzhab yang kutipannya cocok persis dan
   menyebut madzhab itu. Madzhab lain tampil "belum ditemukan". Hasil bisa disimpan ke "Buatan Saya". */

const MADZHAB = {
  hanafi: { scholar: 'Imam Abu Hanifah', school: 'Hanafiyah' },
  maliki: { scholar: 'Imam Malik', school: 'Malikiyah' },
  syafii: { scholar: "Imam Asy-Syafi'i", school: "Syafi'iyah" },
  hanbali: { scholar: 'Imam Ahmad bin Hanbal', school: 'Hanabilah' },
  zhahiri: { scholar: 'Imam Dawud azh-Zhahiri', school: 'Zhahiriyah' },
};
const URUT = ['hanafi', 'maliki', 'syafii', 'hanbali', 'zhahiri'];

const CONTOH = [
  'Hukum shalat Jumat bagi musafir',
  'Batalkah wudhu karena makan daging unta?',
  'Zakat perhiasan emas yang dipakai',
];

const sumberLabel = (r) => r.source_type === 'web'
  ? `${r.title} · ${r.host}`
  : `${r.edition?.title || r.title}${r.edition?.author ? ` — ${r.edition.author}` : ''} · ${t('halaman PDF')} ${r.page}${r.printed ? ` (${t('cetak')} ${r.printed.p})` : ''}`;

// Kartu sumber dari internet: judul, situs, kutipan Arabnya, dan tautan ke halaman aslinya.
const BuktiWeb = ({ refs }) => !refs.length ? null : (
  <div className="space-y-2" data-kasus-muq-web>
    <p className="text-xs text-emerald-300">{t('Sumber internet · kutipan dicocokkan dengan teks halaman aslinya')}</p>
    {refs.map((r, i) => (
      <details key={`${r.url}-${i}`} className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
        <summary className="cursor-pointer text-sm text-ink break-words"><span dir="auto">{r.title}</span> · {r.host}</summary>
        <blockquote dir="auto" className="arabic text-lg leading-loose mt-2 whitespace-pre-wrap break-words">{r.quote}</blockquote>
        <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center min-h-[40px] text-xs text-emerald-200 underline underline-offset-4 break-all">{t('Buka halaman sumber')}</a>
      </details>
    ))}
  </div>
);

export const susunEntry = (kasus, data) => {
  const ada = new Map((data.aqwal || []).map(a => [a.madzhab, a]));
  const views = URUT.filter(m => m !== 'zhahiri' || ada.has(m)).map(m => {
    const a = ada.get(m);
    if (!a) return { ...MADZHAB[m], position: t('Belum ditemukan sumber yang bisa dibuktikan.'), kosong: true };
    return { ...MADZHAB[m], position: a.qaul, evidence: { arabic: a.ref.quote, translation: a.terjemah || '' }, evidenceLabel: t('Kutipan dari sumber'), source: sumberLabel(a.ref), ref: a.ref };
  });
  return {
    id: 'kasus_' + Date.now(), category: 'fiqh',
    title: data.masalah_id || kasus, titleArabic: data.masalah_ar || '', question: kasus, views,
    notes: '', fromLibrary: true,
  };
};

const Gerbang = () => (
  <div className="rounded-2xl bg-gold-500/12 ring-1 ring-gold-500/40 p-5" data-kasus-muq-gerbang>
    <p className="text-sm text-ink leading-relaxed">{t('Tanya kasus ke Majelis khusus pemilik Paket Imtihan. Pendapat tiap madzhab diambil dari kitab dan situs ilmiah Islam, dan hanya ditampilkan kalau kutipannya terbukti ada di sumbernya.')}</p>
    <button onClick={() => navigate('/gabung?plan=imtihan')} className="btn btn-gold w-full mt-3 active:scale-[0.99]" data-kasus-muq-paket>{t('Lihat Paket Imtihan')}</button>
  </div>
);

const Form = () => {
  const [kasus, setKasus] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const [hasil, setHasil] = useState(null);
  const [tersimpan, setTersimpan] = useState(false);
  const [bukanPaket, setBukanPaket] = useState(false);
  const toast = window.useToast?.();

  const kirim = async (e) => {
    e?.preventDefault();
    const k = kasus.trim();
    if (k.length < 10 || sibuk) return;
    setSibuk(true); setGalat(''); setHasil(null); setTersimpan(false);
    const r = await window.aiCall('muqaranah-ai', { op: 'kasus', kasus: k });
    setSibuk(false);
    if (!r.ok) {
      if (r.imtihanOnly) { setBukanPaket(true); return; }
      if (r.upgrade) window.openAiUpgrade?.('muqaranah');
      setGalat(r.error || t('Gagal memuat jawaban AI. Coba lagi.')); return;
    }
    setHasil({ kasus: k, data: r.kasus || { aqwal: [] } });
  };

  const d = hasil?.data;
  // Dibuat sekali per hasil: id-nya dipakai sebagai key Majelis, jadi tidak boleh berubah tiap render.
  const entry = useMemo(() => (d?.found ? susunEntry(hasil.kasus, d) : null), [hasil]);
  const simpan = () => {
    if (!entry || !window.saveCustomMuqaranah) return;
    const { fromLibrary, ...e } = entry;
    const bersih = { ...e, views: e.views.filter(v => !v.kosong).map(({ ref, kosong, ...v }) => v) };
    window.saveCustomMuqaranah([bersih, ...(window.loadCustomMuqaranah?.() || [])]);
    setTersimpan(true);
    toast?.push?.(t('Tersimpan di Buatan Saya.'));
  };

  if (bukanPaket) return <Gerbang/>;
  return (
    <div data-kasus-muq>
      <form onSubmit={kirim}>
        <label htmlFor="kasus-muq" className="sr-only">{t('Tulis kasusmu')}</label>
        <textarea id="kasus-muq" value={kasus} onChange={e => setKasus(e.target.value.slice(0, 1500))} rows={2} dir="auto" data-kasus-muq-teks
          className="w-full rounded-xl bg-black/30 px-4 py-3 text-[15px] text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-gold-500/60"
          placeholder={t('Tulis kasus fiqh, misalnya: hukum shalat Jumat bagi musafir')}/>
        <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {CONTOH.map(c => <button type="button" key={c} onClick={() => setKasus(t(c))} className="flex-shrink-0 px-3 py-1 rounded-full text-[13px] bg-white/[0.07] text-ink hover:bg-white/[0.12]">{t(c)}</button>)}
        </div>
        <button type="submit" disabled={sibuk || kasus.trim().length < 10} className="btn btn-gold w-full mt-3 active:scale-[0.99] disabled:opacity-60" data-kasus-muq-kirim>
          {sibuk ? t('Mencari pendapat para ulama di kitab dan situs rujukan… (bisa sampai 1 menit)') : t('Tanyakan ke Majelis')}
        </button>
        <p className="mt-1.5 text-[12px] text-ink-muted">{t('Khusus Paket Imtihan, memakai token AI Partner. Hanya pendapat yang kutipannya terbukti ada di sumbernya yang ditampilkan.')}</p>
      </form>
      {galat && <p className="mt-2 text-sm text-rose-300" role="alert">{galat}</p>}

      {d && !d.found && (
        <div className="mt-4 rounded-xl bg-white/[0.04] p-4 text-sm text-ink leading-relaxed" role="status" data-kasus-muq-kosong>
          {t('Belum ditemukan pendapat madzhab yang kutipannya bisa dibuktikan untuk kasus ini. Coba tulis dengan istilah fiqh yang lazim, atau tanyakan kepada duktur. Ini tidak berarti pembahasannya tidak ada di kitab.')}
        </div>
      )}

      {entry && (
        <div className="mt-5 space-y-4" data-kasus-muq-hasil>
          <div>
            <h3 className="text-lg font-semibold text-ink">{entry.title}</h3>
            {entry.titleArabic && <p dir="rtl" lang="ar" className="text-lg text-gold-300 mt-0.5" style={{ fontFamily: "'Amiri', serif" }}>{entry.titleArabic}</p>}
          </div>
          {window.MajelisMuqaranah && <window.MajelisMuqaranah key={entry.id} entry={entry}/>}
          <ReferenceEvidence refs={entry.views.filter(v => v.ref && v.ref.source_type !== 'web').map(v => v.ref)}/>
          <BuktiWeb refs={entry.views.filter(v => v.ref?.source_type === 'web').map(v => v.ref)}/>
          <p className="text-[12px] text-ink-muted">{t('Setiap kutipan sudah dicocokkan dengan teks sumbernya, tetapi ringkasan pendapatnya disusun AI dan kesahihan hadits tidak otomatis diperiksa. Cocokkan dengan muqarrar dan gurumu.')}</p>
          <button onClick={simpan} disabled={tersimpan} className="btn btn-ghost text-sm disabled:opacity-60" data-kasus-muq-simpan>
            {tersimpan ? t('Tersimpan di Buatan Saya') : t('Simpan sebagai muqaranah saya')}
          </button>
        </div>
      )}
    </div>
  );
};

export const TanyaKasusMuqaranah = () => {
  const st = window.useAiStatus();
  if (st.loading) return <div className="rounded-2xl bg-white/[0.04] p-5 text-center text-sm text-ink-muted">{t('Memeriksa akses AI Partner…')}</div>;
  if (st.tier === 'error' && window.AccessProblem) return <window.AccessProblem status={st}/>;
  if (st.tier !== 'pro') return <Gerbang/>;
  return <Form/>;
};

window.TanyaKasusMuqaranah = TanyaKasusMuqaranah;
