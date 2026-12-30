/* Talqeeh: Muraja'ah (/murajaah). Satu tempat mengulang semua yang sudah dipelajari di AI Partner: flashcard, kuis,
   benar/salah, mufradat, dan soal tahriri dari semua materi dicampur jadi satu sesi. Yang pernah salah, yang hampir lupa,
   dan yang ujiannya paling dekat didahulukan. Tidak memakai AI dan tidak memotong token.
   Penjadwalan: src/ulang-mesin.js. Server: api/_lib/ai-partner/ulang.js (aksi 'ulang').
   /murajaah?set=<id materi> langsung membuka sesi untuk maddah materi itu (dipakai tugas Mode Imtihan). */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../i18n.js';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
import { plainAi } from '../components/aiMarkdown.js';
import { readStudyProgress, updateStudyProgress } from '../study-progress.js';
import { fmt, readImtihanMode, todayIso } from '../imtihan-mode.jsx';

const ANTRE = 'talqeeh_ulang_antre';
const PANJANG = [10, 20, 40];
const menitSesi = (n) => Math.max(1, Math.round(n * 20 / 60));
const naskh = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };

/* ── Hasil jawaban: ditulis dulu di perangkat, dikirim berkala. Sinyal putus tidak menghilangkan apa pun. ── */
const bacaAntre = () => { try { const v = JSON.parse(localStorage.getItem(ANTRE) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const tulisAntre = (v) => { try { v.length ? localStorage.setItem(ANTRE, JSON.stringify(v.slice(-600))) : localStorage.removeItem(ANTRE); } catch {} };
let mengirim = null;
const kirimAntre = (ujian) => {
  mengirim ||= (async () => {
    while (true) {
      const isi = bacaAntre().slice(0, 100);
      if (!isi.length) return true;
      const d = await window.aiCall('ulang', { op: 'catat', hasil: isi, hari: todayIso(), ujian });
      if (!d?.ok) return false;
      const terkirim = new Set(isi.map(h => `${h.set}|${h.k}|${h.at}`));
      tulisAntre(bacaAntre().filter(h => !terkirim.has(`${h.set}|${h.k}|${h.at}`)));
    }
  })().finally(() => { mengirim = null; });
  return mengirim;
};

/* Tanggal ujian: dari Mode Imtihan (lewat materi yang ditautkan atau nama maddah yang sama) dan dari yang diisi di sini
   atau di Progres Belajar. Yang diisi sendiri menang. */
const rapi = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const kumpulUjian = (owner) => {
  const out = {};
  const maddah = [...(window.MADDAHS || []), ...(window.MAHAD_MADDAH || [])];
  for (const e of readImtihanMode()?.exams || []) {
    if (!e.date) continue;
    if (e.setId) out[e.setId] = e.date;
    const m = maddah.find(x => rapi(x.name) === rapi(e.maddah));
    if (m) out[m.id] = e.date;
  }
  return { ...out, ...readStudyProgress(owner).plans };
};
const kunciUjian = (grup) => (grup.id.startsWith('s:') ? grup.id.slice(2) : grup.id);
const namaGrup = (g) => (g.maddah && g.maddah !== 'mandiri' && window.maddahName?.(g.maddah)) || g.judul || t('Materi mandiri');

const Tombol = ({ jenis = 'primary', className = '', ...rest }) => <button className={`btn btn-${jenis} text-sm px-5 py-3 disabled:opacity-50 ${className}`} {...rest}/>;

/* ── Teks soal: Arab besar dan rata kanan, selain itu biasa ── */
const Teks = ({ children, besar }) => {
  const s = String(children || '');
  return window.isMostlyArabic?.(s)
    ? <div dir="rtl" className="text-ink break-words" style={{ ...naskh, fontSize: besar ? 27 : 21, lineHeight: 1.9 }}>{plainAi(s)}</div>
    : <div dir="auto" className={`text-ink break-words leading-relaxed ${besar ? 'text-xl md:text-2xl' : 'text-base'}`}><AiInline text={s}/></div>;
};

const useTombolKetik = (aksi) => {
  const ref = useRef(aksi);
  ref.current = aksi;
  useEffect(() => {
    const on = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return;
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button,a,summary')) return;
      const f = ref.current[e.key === ' ' ? 'Enter' : e.key];
      if (f) { e.preventDefault(); f(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
};

const Bahas = ({ children }) => <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-ink-muted leading-relaxed" dir="auto">{children}</div>;
const LupaIngat = ({ jawab }) => (
  <div className="grid grid-cols-2 gap-3 mt-5">
    <Tombol jenis="ghost" onClick={() => jawab(false)} data-ulang-lupa>{t('Lupa')}</Tombol>
    <Tombol onClick={() => jawab(true)} data-ulang-ingat>{t('Ingat')}</Tombol>
  </div>
);
const LanjutBaris = ({ benar, onClick, teks }) => (
  <div className="mt-5 flex items-center justify-between gap-3">
    <span className={`text-sm font-semibold ${benar ? 'text-emerald-300' : 'text-rose-300'}`} role="status">{teks}</span>
    <Tombol onClick={onClick} data-ulang-lanjut>{t('Lanjut')} <Icon name="arrowRight" className="w-4 h-4"/></Tombol>
  </div>
);

/* Flashcard dan mufradat: jawab dalam hati, buka, lalu nilai sendiri. */
const SoalKartu = ({ soal, jawab }) => {
  const [buka, setBuka] = useState(false);
  const mufradat = soal.jenis === 'mufradat';
  useTombolKetik(buka ? { 1: () => jawab(false), 2: () => jawab(true) } : { Enter: () => setBuka(true) });
  return (
    <>
      <div className="text-center py-6 md:py-9">
        <Teks besar>{mufradat ? soal.ar : soal.q}</Teks>
        {mufradat && <p className="text-sm text-ink-muted mt-3">{t('Apa artinya?')}</p>}
        {buka && (
          <div className="mt-6 pt-6 border-t border-white/10" data-ulang-jawaban>
            <Teks>{mufradat ? soal.makna : soal.a}</Teks>
            {mufradat && soal.contoh && <div dir="rtl" className="text-ink-muted mt-3" style={{ ...naskh, fontSize: 18, lineHeight: 1.9 }}>{plainAi(soal.contoh)}</div>}
          </div>
        )}
      </div>
      {buka ? <LupaIngat jawab={jawab}/> : <Tombol className="w-full" onClick={() => setBuka(true)} data-ulang-buka>{t('Lihat jawaban')}</Tombol>}
    </>
  );
};

const SoalKuis = ({ soal, jawab }) => {
  const [pilih, setPilih] = useState(null);
  const benar = pilih === soal.answer;
  useTombolKetik(pilih === null ? Object.fromEntries(soal.options.map((_, i) => [i + 1, () => setPilih(i)])) : { Enter: () => jawab(benar) });
  return (
    <>
      <div className="py-4"><Teks>{soal.question}</Teks></div>
      <div className="space-y-2.5">
        {soal.options.map((o, i) => {
          const gaya = pilih === null ? 'border-white/12 bg-white/[0.03] hover:border-emerald-500/50' : i === soal.answer ? 'border-emerald-500/60 bg-emerald-500/15' : i === pilih ? 'border-rose-500/60 bg-rose-500/10' : 'border-white/5 opacity-60';
          const ar = window.hasArabic?.(o);
          return (
            <button key={i} disabled={pilih !== null} onClick={() => setPilih(i)} dir="auto" data-ulang-opsi={i}
              className={`w-full text-start px-4 py-3 rounded-xl border text-ink transition flex gap-3 items-start ${gaya}`} style={ar ? { ...naskh, fontSize: 19, lineHeight: 1.7 } : { fontSize: 15 }}>
              <span className="font-semibold text-sm shrink-0 mt-0.5 font-sans">{'ABCDEF'[i]}</span><span className="min-w-0 break-words"><AiInline text={String(o)}/></span>
            </button>
          );
        })}
      </div>
      {pilih !== null && <>
        {soal.explanation && <Bahas><AiInline text={soal.explanation}/></Bahas>}
        <LanjutBaris benar={benar} teks={benar ? t('Benar') : t('Belum tepat')} onClick={() => jawab(benar)}/>
      </>}
    </>
  );
};

const SoalBs = ({ soal, jawab }) => {
  const [pilih, setPilih] = useState(null);
  const benar = pilih === soal.answer;
  useTombolKetik(pilih === null ? { 1: () => setPilih(true), 2: () => setPilih(false) } : { Enter: () => jawab(benar) });
  return (
    <>
      <div className="py-6"><Teks besar>{soal.statement}</Teks></div>
      {pilih === null ? (
        <div className="grid grid-cols-2 gap-3">
          <Tombol jenis="ghost" onClick={() => setPilih(true)} data-ulang-bs="1">✓ {t('Benar')}</Tombol>
          <Tombol jenis="ghost" onClick={() => setPilih(false)} data-ulang-bs="0">✗ {t('Salah')}</Tombol>
        </div>
      ) : <>
        <Bahas>
          <p className="text-ink font-medium">{soal.answer ? t('Pernyataannya benar.') : t('Pernyataannya salah.')}</p>
          {soal.tashwib && <div className="mt-2"><Teks>{soal.tashwib}</Teks></div>}
          {soal.arti && <p className="mt-2"><AiInline text={soal.arti}/></p>}
          {soal.explanation && <p className="mt-2"><AiInline text={soal.explanation}/></p>}
        </Bahas>
        <LanjutBaris benar={benar} teks={benar ? t('Tepat') : t('Belum tepat')} onClick={() => jawab(benar)}/>
      </>}
    </>
  );
};

/* Tahriri: sebutkan poinnya dari ingatan, lalu centang yang tadi tersebut. Ingat = minimal 70% poin. */
const SoalTahriri = ({ soal, jawab }) => {
  const [buka, setBuka] = useState(false);
  const [sebut, setSebut] = useState(() => new Set());
  const n = soal.poin.length, benar = sebut.size >= Math.ceil(n * 0.7);
  const ubah = (i) => setSebut(s => { const x = new Set(s); x.has(i) ? x.delete(i) : x.add(i); return x; });
  useTombolKetik({ Enter: () => (buka ? jawab(benar) : setBuka(true)) });
  return (
    <>
      <div className="py-4 space-y-3"><Teks besar>{soal.soal_ar}</Teks>{soal.soal_id && <p className="text-sm text-ink-muted"><AiInline text={soal.soal_id}/></p>}</div>
      {!buka ? <>
        <p className="text-sm text-ink-muted mb-4">{t('Sebutkan jawabannya dari ingatan, di kertas atau dalam hati. Lalu cocokkan.')}</p>
        <Tombol className="w-full" onClick={() => setBuka(true)} data-ulang-buka>{t('Lihat poin jawabannya')}</Tombol>
      </> : <>
        <p className="text-sm font-medium text-ink mb-2">{t('Centang poin yang tadi kamu sebut:')}</p>
        <div className="space-y-2">
          {soal.poin.map((p, i) => (
            <label key={i} className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer ${sebut.has(i) ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-white/12'}`}>
              <input type="checkbox" checked={sebut.has(i)} onChange={() => ubah(i)} className="mt-1 w-4 h-4 shrink-0 accent-emerald-500" data-ulang-poin/>
              <span className="min-w-0 flex-1 text-sm text-ink break-words" dir="auto"><AiInline text={p}/></span>
            </label>
          ))}
        </div>
        {soal.jawaban_model && <details className="mt-4 text-sm text-ink-muted"><summary className="cursor-pointer">{t('Lihat contoh jawaban lengkap')}</summary><AiRichText content={soal.jawaban_model} size="sm" className="mt-3"/></details>}
        <LanjutBaris benar={benar} teks={t('{n} dari {total} poin', { n: sebut.size, total: n })} onClick={() => jawab(benar)}/>
      </>}
    </>
  );
};

const JENIS = {
  kartu: { nama: 'Flashcard', View: SoalKartu }, mufradat: { nama: 'Mufradat', View: SoalKartu }, kuis: { nama: 'Pilihan ganda', View: SoalKuis },
  bs: { nama: 'Benar/salah', View: SoalBs }, tahriri: { nama: 'Tahriri', View: SoalTahriri },
};
const teksSoal = (s) => s.q || s.question || s.statement || s.ar || s.soal_ar;
const namaSoal = (s) => (s.maddah && s.maddah !== 'mandiri' && window.maddahName?.(s.maddah)) || s.judul;

/* ── Satu sesi. Yang salah muncul lagi di akhir sesi (paling banyak dua kali) sampai ingat. ── */
const Sesi = ({ soal, ujian, onSelesai }) => {
  const [antre, setAntre] = useState(() => soal.map(s => ({ s, ke: 0 })));
  const [i, setI] = useState(0);
  const pertama = useRef(new Map());
  const beres = useRef(new Set());
  const atas = useRef(null);
  const kini = antre[i];
  const tutup = () => onSelesai(soal.filter(s => pertama.current.has(s.k)).map(s => ({ ...s, benar: pertama.current.get(s.k) })));
  useEffect(() => { atas.current?.scrollIntoView({ block: 'start' }); atas.current?.focus({ preventScroll: true }); }, [i]);

  const jawab = (benar) => {
    const { s, ke } = kini;
    tulisAntre([...bacaAntre(), { set: s.set, k: s.k, benar, at: Date.now() }]);
    if (!pertama.current.has(s.k)) pertama.current.set(s.k, benar);
    const ulangi = !benar && ke < 2;
    if (!ulangi) beres.current.add(s.k);
    if (ulangi) setAntre(a => [...a, { s, ke: ke + 1 }]);
    if (bacaAntre().length >= 5) kirimAntre(ujian);
    if (i + 1 >= antre.length && !ulangi) tutup(); else setI(i + 1);
  };

  const { nama, View } = JENIS[kini.s.jenis];
  return (
    <section className="max-w-2xl mx-auto" data-ulang-sesi>
      <div ref={atas} tabIndex={-1} className="flex items-center gap-3 mb-4" style={{ scrollMarginTop: 90, outline: 'none' }}>
        <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-label={t('Kemajuan sesi')} aria-valuemin={0} aria-valuemax={soal.length} aria-valuenow={beres.current.size}>
          <div className="h-full bg-emerald-400 transition-[width] duration-300" style={{ width: `${beres.current.size / soal.length * 100}%` }}/>
        </div>
        <span className="text-xs text-ink-muted tabular-nums" data-ulang-hitung>{beres.current.size}/{soal.length}</span>
        <button onClick={tutup} className="text-xs text-ink-muted hover:text-ink underline underline-offset-2 py-2">{t('Sudahi')}</button>
      </div>
      <div className="card-glass-strong p-5 md:p-7" key={`${kini.s.k}-${i}`} data-ulang-jenis={kini.s.jenis}>
        <div className="flex items-start justify-between gap-3 text-xs">
          <span className="text-gold-400 font-semibold min-w-0 truncate"><bdi>{namaSoal(kini.s)}</bdi></span>
          <span className="text-ink-soft shrink-0">{kini.ke > 0 ? t('Diulang') : t(nama)}</span>
        </div>
        <View soal={kini.s} jawab={jawab}/>
      </div>
    </section>
  );
};

/* ── Akhir sesi ── */
const Hasil = ({ hasil, terkirim, masih, onLagi, onPulang, sibuk }) => {
  const ingat = hasil.filter(h => h.benar).length, salah = hasil.filter(h => !h.benar);
  const per = useMemo(() => {
    const m = new Map();
    for (const h of hasil) { const k = namaSoal(h), x = m.get(k) || { n: 0, ya: 0 }; x.n++; if (h.benar) x.ya++; m.set(k, x); }
    return [...m.entries()];
  }, [hasil]);
  return (
    <section className="max-w-2xl mx-auto space-y-5" data-ulang-hasil>
      <div className="card-glass-strong p-6 md:p-8">
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t('{n} dari {total} masih kamu ingat', { n: ingat, total: hasil.length })}</h1>
        <p className="text-sm text-ink-muted mt-2">{salah.length ? t('Yang tadi salah ditanyakan lagi paling lambat besok. Yang ingat makin jarang ditanyakan.') : t('Semuanya ingat. Makin sering kamu ingat, makin jarang soalnya muncul lagi.')}</p>
        {per.length > 1 && <ul className="mt-5 space-y-2">{per.map(([k, x]) => <li key={k} className="flex justify-between gap-4 text-sm"><bdi className="text-ink truncate">{k}</bdi><span className="text-ink-muted tabular-nums shrink-0">{x.ya}/{x.n}</span></li>)}</ul>}
        {terkirim === false && <p role="alert" className="text-sm text-amber-300 mt-4">{t('Hasilnya tersimpan di perangkat ini dan dikirim begitu internet tersambung lagi.')}</p>}
        <div className="flex flex-wrap gap-3 mt-6">
          {masih > 0 && <Tombol onClick={onLagi} disabled={sibuk} data-ulang-lagi>{t('Lanjut {n} soal lagi', { n: Math.min(10, masih) })}</Tombol>}
          <Tombol jenis={masih > 0 ? 'ghost' : 'primary'} onClick={onPulang} data-ulang-pulang>{t('Selesai')}</Tombol>
        </div>
      </div>
      {salah.length > 0 && (
        <div className="card-glass p-5 md:p-6">
          <h2 className="font-semibold text-ink mb-3">{t('Yang perlu dibaca lagi')}</h2>
          <ul className="divide-y divide-white/10">
            {salah.map(s => (
              <li key={s.k} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0"><div className="line-clamp-2"><Teks>{teksSoal(s)}</Teks></div><div className="text-xs text-ink-soft mt-1 truncate"><bdi>{s.judul}</bdi></div></div>
                <button onClick={() => window.openSetTab(s.set, 'pahami', 'talkhis')} className="text-xs text-emerald-300 hover:underline shrink-0 py-2">{t('Buka materi')}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

/* ── Keadaan hafalan satu maddah: empat bagian, jumlahnya tertulis ── */
const BAGIAN = [['kuat', 'Kuat', '#3ecf8e'], ['sedang', 'Sedang dihafal', '#d9b45b'], ['lemah', 'Lemah', '#f0718a'], ['baru', 'Belum dicoba', 'rgba(148,163,184,0.45)']];
const Batang = ({ h }) => (
  <div>
    <div className="flex h-2.5 rounded-full overflow-hidden bg-white/10" aria-hidden="true">
      {BAGIAN.map(([k, , warna]) => h[k] > 0 && <span key={k} style={{ width: `${h[k] / h.total * 100}%`, background: warna }}/>)}
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-ink-muted">
      {BAGIAN.map(([k, nama, warna]) => h[k] > 0 && <span key={k} className="inline-flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ background: warna }}/>{t(nama)} {h[k]}</span>)}
    </div>
  </div>
);

const labelSisa = (n) => (n === 0 ? t('Ujian hari ini') : n === 1 ? t('Ujian besok') : t('{n} hari lagi', { n }));

const GrupBaris = ({ g, onUlang, onTanggal, sibuk }) => {
  const [atur, setAtur] = useState(false);
  const kosong = g.materi.filter(m => !m.total);
  const lewat = g.sisa !== null && g.sisa < 0;
  return (
    <li className="card-glass p-4 md:p-5" data-ulang-grup={g.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink break-words"><bdi>{namaGrup(g)}</bdi></h3>
          <button onClick={() => setAtur(a => !a)} aria-expanded={atur} className={`text-xs mt-1 py-1 underline underline-offset-2 ${g.sisa !== null && !lewat && g.sisa <= 7 ? 'text-gold-300' : 'text-ink-muted hover:text-ink'}`} data-ulang-tanggal>
            {g.sisa === null ? t('Isi tanggal ujian') : lewat ? t('Ujian sudah lewat') : `${labelSisa(g.sisa)} · ${fmt(g.ujian)}`}
          </button>
        </div>
        {g.total > 0 && <Tombol jenis="ghost" className="!px-4 !py-2.5 shrink-0" onClick={() => onUlang(g)} disabled={sibuk} data-ulang-satu>{g.perlu > 0 ? t('Ulang {n}', { n: g.perlu }) : t('Latih')}</Tombol>}
      </div>
      {atur && (
        <label className="block text-xs text-ink-muted mt-3">{t('Tanggal ujian')}
          <input type="date" min={todayIso()} defaultValue={g.ujian || ''} onChange={e => { if (/^20\d\d-/.test(e.target.value)) { onTanggal(g, e.target.value); setAtur(false); } }}
            className="mt-1 block w-full max-w-[220px] rounded-xl border border-white/15 bg-bg-1 text-ink p-2.5 text-sm"/>
        </label>
      )}
      {g.total > 0 && <div className="mt-4"><Batang h={g}/></div>}
      {kosong.length > 0 && (
        <div className="mt-4 space-y-2">
          {kosong.map(m => (
            <div key={m.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 text-ink-muted truncate"><bdi>{m.judul}</bdi></span>
              <button onClick={() => window.openSetTab(m.id, 'hafalkan', 'cards')} className="text-xs text-emerald-300 hover:underline shrink-0 py-1">{t('Buat latihannya')}</button>
            </div>
          ))}
        </div>
      )}
    </li>
  );
};

const urutGrup = (a, b) => {
  const s = (g) => (g.sisa === null ? 1e4 : g.sisa < 0 ? 2e4 : g.sisa);
  return s(a) - s(b) || b.perlu - a.perlu || b.total - a.total;
};

const Halaman = ({ lebar = '', children, ...rest }) => <main className="container-x" {...rest}><div className={`pt-6 md:pt-10 pb-28 mx-auto ${lebar}`}>{children}</div></main>;

export function MurajaahPage() {
  const { session } = useAuth();
  const toast = useToast();
  const owner = session?.code;
  const [grup, setGrup] = useState(null);
  const [galat, setGalat] = useState('');
  const [panjang, setPanjang] = useState(20);
  const [sesi, setSesi] = useState(null);           // { soal, ujian, no }
  const [hasil, setHasil] = useState(null);         // { daftar, terkirim }
  const [sibuk, setSibuk] = useState(false);
  const hidup = useRef(true);
  useEffect(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);

  // Tanggal yang sudah dipadukan server ikut dikirim balik, supaya semua materi satu maddah memakai tanggal yang sama.
  const ujianKini = useCallback((g) => ({ ...kumpulUjian(owner), ...Object.fromEntries((g || []).filter(x => x.ujian).map(x => [kunciUjian(x), x.ujian])) }), [owner]);

  const muat = useCallback(async () => {
    const terkirim = await kirimAntre(ujianKini(null));
    const d = await window.aiCall('ulang', { op: 'buka', hari: todayIso(), ujian: kumpulUjian(owner) });
    if (!hidup.current) return { terkirim };
    if (d?.ok && Array.isArray(d.data)) { setGrup(d.data.sort(urutGrup)); setGalat(''); } else setGalat(d?.error || t('Materi belum bisa dimuat.'));
    return { terkirim };
  }, [owner, ujianKini]);

  const mulai = useCallback(async (isi) => {
    setSibuk(true);
    const ujian = ujianKini(grup);
    const d = await window.aiCall('ulang', { op: 'sesi', hari: todayIso(), ujian, ...isi });
    if (!hidup.current) return;
    setSibuk(false);
    if (!d?.ok) { toast.push(d?.error || t('Soalnya belum bisa dimuat. Coba lagi.')); return; }
    if (!d.data.length) { toast.push(t('Belum ada soal untuk diulang di materi ini.')); return; }
    setHasil(null);
    setSesi(s => ({ soal: d.data, ujian, no: (s?.no || 0) + 1, jalan: true }));
  }, [grup, ujianKini, toast]);

  useEffect(() => {
    if (!owner) return;
    muat();
    const id = new URLSearchParams(window.location.hash.split('?')[1] || '').get('set');
    if (id) mulai({ set: id, jumlah: 20, semua: true });
  }, [owner]);

  if (!owner) return null;

  if (sesi?.jalan) {
    return <Halaman><Sesi key={sesi.no} soal={sesi.soal} ujian={sesi.ujian} onSelesai={async (daftar) => {
      setSesi(s => ({ ...s, jalan: false }));
      if (!daftar.length) { muat(); return; }
      window.markMethod?.('spaced-repetition');
      setHasil({ daftar, terkirim: null });
      const { terkirim } = await muat();
      if (hidup.current) setHasil(h => (h ? { ...h, terkirim } : h));
    }}/></Halaman>;
  }

  const aktif = (grup || []).filter(g => !(g.sisa !== null && g.sisa < 0));
  const jumlah = (k) => aktif.reduce((n, g) => n + g[k], 0);
  const perlu = jumlah('perlu'), baru = jumlah('baru'), besok = jumlah('besok'), total = (grup || []).reduce((n, g) => n + g.total, 0);

  if (hasil) {
    return <Halaman><Hasil hasil={hasil.daftar} terkirim={hasil.terkirim} masih={hasil.terkirim ? perlu + baru : 0} sibuk={sibuk}
      onLagi={() => mulai({ jumlah: 10 })} onPulang={() => { setHasil(null); window.scrollTo(0, 0); }}/></Halaman>;
  }

  const dekat = aktif.find(g => g.sisa !== null && g.total > 0);
  return (
    <Halaman lebar="max-w-3xl space-y-6" data-ulang-beranda>
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">{t("Muraja'ah")}</h1>
        <p className="text-sm md:text-base text-ink-muted mt-2">{t('Ulang semua yang sudah kamu pelajari di Talqeeh, sebelum lupa dan sebelum ujian.')}</p>
      </header>

      {galat && <p role="alert" className="text-sm text-rose-300">{galat} <button className="underline" onClick={muat}>{t('Coba lagi')}</button></p>}
      {!grup && !galat && <p role="status" className="text-sm text-ink-muted">{t('Memuat materi…')}</p>}

      {grup && total === 0 && (
        <section className="card-glass-strong p-6 md:p-8">
          <h2 className="font-display text-2xl font-semibold text-ink">{grup.length ? t('Materimu belum punya latihan') : t('Belum ada materi untuk diulang')}</h2>
          <p className="text-sm text-ink-muted mt-2">{grup.length ? t('Buat flashcard atau kuis dari salah satu materimu di bawah. Setelah itu semuanya terkumpul di sini.') : t('Unggah satu bab muqarrarmu dan buat flashcard atau kuisnya. Setelah itu Talqeeh yang mengingatkan kapan harus diulang.')}</p>
          {!grup.length && <div className="flex flex-wrap gap-3 mt-5"><Tombol onClick={() => window.navigate('/ai-partner')}>{t('Unggah materi')}</Tombol><Tombol jenis="ghost" onClick={() => window.navigate('/mulai')}>{t('Coba contoh 1 menit')}</Tombol></div>}
        </section>
      )}

      {grup && total > 0 && (
        <section className="card-glass-strong p-6 md:p-8" data-ulang-hari-ini>
          {perlu + baru > 0 ? <>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{perlu > 0 ? t('{n} soal perlu diulang hari ini', { n: perlu }) : t('{n} soal belum pernah kamu coba', { n: baru })}</h2>
            <p className="text-sm text-ink-muted mt-2">
              {dekat && dekat.sisa <= 1 ? t('{maddah}: {kapan}. Semua soalnya diputar lagi.', { maddah: namaGrup(dekat), kapan: labelSisa(dekat.sisa).toLowerCase() })
                : dekat ? t('Yang pernah salah dan {maddah} ({kapan}) didahulukan.', { maddah: namaGrup(dekat), kapan: labelSisa(dekat.sisa) })
                  : t('Yang pernah salah dan yang hampir lupa didahulukan.')}
              {perlu > 0 && baru > 0 && ' ' + t('Ada juga {n} yang belum pernah dicoba.', { n: baru })}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl border border-white/12 p-1" role="group" aria-label={t('Panjang sesi')}>
                {PANJANG.map(n => <button key={n} aria-pressed={panjang === n} onClick={() => setPanjang(n)} className={`px-4 py-2 rounded-lg text-sm tabular-nums ${panjang === n ? 'bg-white/12 text-ink font-semibold' : 'text-ink-muted hover:text-ink'}`} data-ulang-panjang={n}>{n}</button>)}
              </div>
              <span className="text-sm text-ink-muted">{t('soal, ±{n} menit', { n: menitSesi(Math.min(panjang, perlu + baru)) })}</span>
            </div>
            <Tombol className="mt-5 w-full sm:w-auto sm:!px-8" onClick={() => mulai({ jumlah: panjang })} disabled={sibuk} data-ulang-mulai>{sibuk ? t('Menyiapkan…') : t("Mulai muraja'ah")}</Tombol>
          </> : <>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t("Muraja'ah hari ini selesai")}</h2>
            <p className="text-sm text-ink-muted mt-2">{besok > 0 ? t('Besok ada {n} soal lagi.', { n: besok }) : t('Belum ada yang perlu diulang besok. Tambah materi baru, atau latihan bebas dulu.')}</p>
            <Tombol jenis="ghost" className="mt-5" onClick={() => mulai({ jumlah: panjang, semua: true })} disabled={sibuk} data-ulang-tambahan>{t('Latihan tambahan')}</Tombol>
          </>}
        </section>
      )}

      {grup && grup.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold text-ink mb-3">{t('Per maddah')}</h2>
          <ul className="space-y-3">
            {grup.map(g => <GrupBaris key={g.id} g={g} sibuk={sibuk} onUlang={(x) => mulai({ grup: x.id, jumlah: Math.max(10, panjang), semua: true })}
              onTanggal={(x, tgl) => { if (updateStudyProgress(owner, s => ({ ...s, plans: { ...s.plans, [kunciUjian(x)]: tgl } }))) muat(); else toast.push(t('Tanggalnya gagal disimpan. Cek pengaturan penyimpanan browser.')); }}/>)}
          </ul>
        </section>
      )}
    </Halaman>
  );
}

Object.assign(window, { MurajaahPage });
