/* Talqeeh: Muraja'ah (/murajaah). Satu tempat mengulang semua yang sudah dipelajari di AI Partner: flashcard, mufradat,
   isi kuis, dan soal tahriri dari semua materi dicampur jadi satu sesi. Ini BUKAN kuis: tiap poin langsung tampil bersama
   jawabannya, lalu pengguna menandai "Sudah hafal" atau "Ulang lagi". Yang belum hafal, yang hampir lupa, dan yang ujiannya
   paling dekat didahulukan. Tidak memakai AI dan tidak memotong token.
   Penjadwalan: src/ulang-mesin.js. Server: api/_lib/ai-partner/ulang.js (aksi 'ulang').
   /murajaah?set=<id materi> langsung membuka sesi untuk maddah materi itu (dipakai tugas Mode Imtihan). */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../i18n.js';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
import { plainAi } from '../components/aiMarkdown.js';
import { readStudyProgress, updateStudyProgress } from '../study-progress.js';
import { fmt, readImtihanMode, todayIso } from '../imtihan-mode.jsx';
import { jawabanKuis } from '../ulang-mesin.js';
import { tipsSoal } from '../tips-jawab.js';
import { jawabanArab, kebanyakanArab } from '../hafalan-arab.js';
import JawabanArab from '../components/JawabanArab.jsx';

const ANTRE = 'talqeeh_ulang_antre';
const PANJANG = [10, 20, 40];
const menitSesi = (n) => Math.max(1, Math.round(n * 30 / 60));
const naskh = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };

/* ── Catatan hafal/belum: ditulis dulu di perangkat, dikirim berkala. Sinyal putus tidak menghilangkan apa pun. ── */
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
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return;
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button,a,summary')) return;
      const f = ref.current[e.key === ' ' ? 'Enter' : e.key];
      if (f) { e.preventDefault(); f(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
};

/* ── Isi satu poin: pertanyaan atau katanya, dan jawabannya langsung di bawahnya ── */
const Jawaban = ({ children }) => <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 md:p-5 space-y-3" data-ulang-jawaban>{children}</div>;
const Catatan = ({ children }) => (children ? <div dir="auto" className="text-sm text-ink-muted leading-relaxed break-words"><AiInline text={String(children)}/></div> : null);

/* Jawaban Arabnya di atas (itu yang ditulis di ujian), jawaban Indonesianya menyusul di bawah garis. */
const DuaBahasa = ({ p, children }) => {
  let { baris } = jawabanArab(p);
  if (p.jenis === 'kartu' && baris.length === 1) baris = [{ ar: baris[0].ar }];   // artinya = jawaban kartunya sendiri
  return baris.length ? <Jawaban><JawabanArab baris={baris}/><div className="pt-4 border-t border-white/10 space-y-3">{children}</div></Jawaban> : <Jawaban>{children}</Jawaban>;
};

const IsiKartu = ({ p }) => <><Teks>{p.q}</Teks><DuaBahasa p={p}><Teks>{p.a}</Teks></DuaBahasa></>;

const IsiMufradat = ({ p }) => (
  <>
    <Teks besar>{p.ar}</Teks>
    <Jawaban>
      <Teks>{p.makna}</Teks>
      {p.contoh && <div dir="rtl" className="text-ink-muted break-words" style={{ ...naskh, fontSize: 18, lineHeight: 1.9 }}>{plainAi(p.contoh)}</div>}
    </Jawaban>
  </>
);

const IsiKuis = ({ p }) => {
  const { jawaban, lain } = jawabanKuis(p);
  return (
    <>
      <Teks>{p.question}</Teks>
      <DuaBahasa p={p}>
        <Teks>{jawaban}</Teks>
        {lain.length > 0 && <ul className="space-y-1">{lain.map((x, i) => <li key={i}><Teks>{x}</Teks></li>)}</ul>}
        <Catatan>{p.explanation}</Catatan>
      </DuaBahasa>
    </>
  );
};

/* Pernyataan yang keliru ditampilkan dalam bentuk yang sudah benar (tashwib); redaksi kelirunya kecil di bawah. */
const IsiPernyataan = ({ p }) => {
  const betul = p.answer ? p.statement : p.tashwib;
  const arti = (p.answer || !betul) && p.arti, keliru = !p.answer && betul;
  return (
    <>
      <Teks besar>{betul || p.statement}</Teks>
      {(!betul || arti || p.explanation || keliru) && (
        <Jawaban>
          {!betul && <p className="text-sm font-semibold text-rose-300">{t('Pernyataan ini keliru.')}</p>}
          <Catatan>{arti}</Catatan>
          <Catatan>{p.explanation}</Catatan>
          {keliru && <div className={p.explanation ? 'pt-3 border-t border-white/10' : ''}><p className="text-xs text-ink-muted mb-1">{t('Redaksi yang keliru:')}</p><div dir="auto" className="text-ink-muted break-words" style={{ ...naskh, fontSize: 17, lineHeight: 1.8 }}>{plainAi(p.statement)}</div></div>}
        </Jawaban>
      )}
    </>
  );
};

const Poin = ({ p }) => (
  <ol className="space-y-2">
    {p.poin.map((x, i) => <li key={i} className="flex gap-3 text-base text-ink leading-relaxed"><span className="text-emerald-300 font-semibold tabular-nums shrink-0">{i + 1}</span><span dir="auto" className="min-w-0 flex-1 break-words"><AiInline text={x}/></span></li>)}
  </ol>
);

/* Yang tampil besar = kalimat Arab untuk ditulis di ujian. Poin Indonesia dan jawaban panjang dari kitab dilipat di bawahnya. */
const IsiTahriri = ({ p }) => {
  const { baris, mudah } = jawabanArab(p);
  return (
  <>
    <Teks besar>{p.soal_ar}</Teks>
    <div className="mt-2"><Catatan>{p.soal_id}</Catatan></div>
    <Jawaban>
      {baris.length ? <>
        <p className="text-xs font-semibold text-emerald-300">{t('Tulis ini di lembar jawaban')}</p>
        <JawabanArab baris={baris}/>
        <details className="pt-3 border-t border-white/10">
          <summary className="text-sm text-ink-muted cursor-pointer py-1">{t('Poin kunci dan penjelasannya')}</summary>
          <div className="mt-3 space-y-4"><Poin p={p}/>{mudah && p.jawaban_model && <AiRichText content={p.jawaban_model} size="sm"/>}</div>
        </details>
      </> : <Poin p={p}/>}
      {!baris.length && p.jawaban_model && <div className="pt-4 border-t border-white/10"><p className="text-xs text-ink-muted mb-2">{t('Contoh jawaban lengkap')}</p><AiRichText content={p.jawaban_model} size="sm"/></div>}
    </Jawaban>
  </>
  );
};

/* Kartu, kuis, dan soal lama belum punya jawaban Arab yang mudah: dibuat sekali untuk beberapa soal sesi ini, lalu tersimpan. */
const MAKS_ARAB = 10;
const perluArab = (s) => ['kartu', 'kuis', 'tahriri'].includes(s.jenis) && !jawabanArab(s).mudah && !(s.jenis === 'kartu' && kebanyakanArab(s.a));
const BuatArab = ({ p, soal, onJadi }) => {
  const toast = useToast();
  const [sibuk, setSibuk] = useState(false);
  if (!perluArab(p)) return null;
  const k = [p.k, ...soal.filter(s => s.set === p.set && s.k !== p.k && perluArab(s)).map(s => s.k)].slice(0, MAKS_ARAB);
  const buat = async () => {
    setSibuk(true);
    const d = await window.aiCall('ulang-arab', { set_id: p.set, k });
    setSibuk(false);
    if (!d?.ok) { if (d?.upgrade) window.openAiUpgrade?.(); toast.push(d?.error || t('Jawaban Arabnya belum bisa dibuat. Coba lagi.')); return; }
    if (!d.data?.[p.k]) toast.push(t('Jawaban Arab untuk soal ini belum berhasil. Coba lagi.'));
    onJadi(d.data || {});
  };
  return (
    <div className="mt-4" data-ulang-buat-arab>
      <Tombol jenis="ghost" className="w-full sm:w-auto" onClick={buat} disabled={sibuk}>{sibuk ? t('Menyusun jawaban Arab…') : p.jenis === 'tahriri' && jawabanArab(p).baris.length ? t('Buat versi yang lebih mudah dihafal') : t('Buat jawaban Arabnya')}</Tombol>
      <p className="text-xs text-ink-muted mt-2">{k.length > 1 ? t('Pakai token. Sekalian dibuat untuk {n} soal di sesi ini, lalu tersimpan.', { n: k.length }) : t('Pakai token. Cukup sekali, lalu tersimpan.')}</p>
    </div>
  );
};

/* Cara menjawabnya di ujian dan cara menghafalnya (src/tips-jawab.js). Nilai Arab diisolasi supaya panahnya tidak terbalik. */
const Tips = ({ p }) => {
  const x = tipsSoal(p);
  if (!x) return null;
  const nilai = Object.fromEntries(Object.entries(x.nilai).map(([k, v]) => [k, typeof v === 'string' ? `\u2068${v}\u2069` : v]));
  return (
    <div className="mt-4 rounded-xl border border-gold-400/25 bg-gold-400/[0.06] p-4 md:p-5 space-y-3 text-sm leading-relaxed" data-ulang-tips>
      <div>
        <p className="font-semibold text-gold-300">{t('Cara menjawabnya')}</p>
        <p className="text-ink-muted mt-0.5">{t(x.jawab)}</p>
        {x.pembuka && <p dir="rtl" className="text-ink mt-2" style={{ ...naskh, fontSize: 18, lineHeight: 1.8 }}>{x.pembuka}</p>}
      </div>
      <div>
        <p className="font-semibold text-gold-300">{t('Biar gampang hafal')}</p>
        <div dir="auto" className="text-ink-muted mt-0.5 break-words">{x.khusus ? <AiInline text={x.hafal}/> : t(x.hafal, nilai)}</div>
      </div>
    </div>
  );
};

const JENIS = {
  kartu: ['Tanya jawab', IsiKartu], kuis: ['Tanya jawab', IsiKuis], mufradat: ['Mufradat', IsiMufradat], bs: ['Pernyataan', IsiPernyataan], tahriri: ['Tahriri', IsiTahriri],
};
const teksSoal = (s) => s.q || s.question || (s.answer === false && s.tashwib) || s.statement || s.ar || s.soal_ar;
const namaSoal = (s) => (s.maddah && s.maddah !== 'mandiri' && window.maddahName?.(s.maddah)) || s.judul;

/* ── Satu sesi. Yang belum hafal muncul lagi di akhir sesi (paling banyak dua kali). ── */
const Sesi = ({ soal, ujian, onSelesai }) => {
  const [antre, setAntre] = useState(() => soal.map(s => ({ s, ke: 0 })));
  const [i, setI] = useState(0);
  const pertama = useRef(new Map());
  const beres = useRef(new Set());
  const atas = useRef(null);
  const kini = antre[i];
  const pasangArab = (data) => setAntre(a => a.map(x => (data[x.s.k] ? { ...x, s: { ...x.s, arab: data[x.s.k] } } : x)));
  const tutup = () => onSelesai(soal.filter(s => pertama.current.has(s.k)).map(s => ({ ...s, benar: pertama.current.get(s.k) })));
  useEffect(() => { atas.current?.scrollIntoView({ block: 'start' }); atas.current?.focus({ preventScroll: true }); }, [i]);

  const tandai = (benar) => {
    const { s, ke } = kini;
    tulisAntre([...bacaAntre(), { set: s.set, k: s.k, benar, at: Date.now() }]);
    if (!pertama.current.has(s.k)) pertama.current.set(s.k, benar);
    const ulangi = !benar && ke < 2;
    if (!ulangi) beres.current.add(s.k);
    if (ulangi) setAntre(a => [...a, { s, ke: ke + 1 }]);
    if (bacaAntre().length >= 5) kirimAntre(ujian);
    if (i + 1 >= antre.length && !ulangi) tutup(); else setI(i + 1);
  };

  useTombolKetik({ 1: () => tandai(false), 2: () => tandai(true), Enter: () => tandai(true) });

  const [nama, Isi] = JENIS[kini.s.jenis];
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
        <div className="mt-5"><Isi p={kini.s}/><BuatArab p={kini.s} soal={antre.slice(i).map(x => x.s)} onJadi={pasangArab}/><Tips p={kini.s}/></div>
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Tombol jenis="ghost" onClick={() => tandai(false)} data-ulang-ulangi>{t('Ulang lagi')}</Tombol>
          <Tombol onClick={() => tandai(true)} data-ulang-hafal>{t('Sudah hafal')}</Tombol>
        </div>
      </div>
    </section>
  );
};

/* ── Akhir sesi ── */
const Hasil = ({ hasil, terkirim, masih, onLagi, onPulang, sibuk }) => {
  const hafal = hasil.filter(h => h.benar).length, belum = hasil.filter(h => !h.benar);
  const per = useMemo(() => {
    const m = new Map();
    for (const h of hasil) { const k = namaSoal(h); m.set(k, (m.get(k) || 0) + 1); }
    return [...m.entries()];
  }, [hasil]);
  return (
    <section className="max-w-2xl mx-auto space-y-5" data-ulang-hasil>
      <div className="card-glass-strong p-6 md:p-8">
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t('{n} hafalan sudah kamu ulang', { n: hasil.length })}</h1>
        <p className="text-sm text-ink-muted mt-2">{belum.length ? t('{n} sudah hafal. {m} lagi muncul kembali paling lambat besok.', { n: hafal, m: belum.length }) : t('Semuanya sudah hafal. Makin sering kamu hafal, makin jarang muncul lagi.')}</p>
        {per.length > 1 && <ul className="mt-5 space-y-2">{per.map(([k, n]) => <li key={k} className="flex justify-between gap-4 text-sm"><bdi className="text-ink truncate">{k}</bdi><span className="text-ink-muted tabular-nums shrink-0">{n}</span></li>)}</ul>}
        {terkirim === false && <p role="alert" className="text-sm text-amber-300 mt-4">{t('Catatannya tersimpan di perangkat ini dan dikirim begitu internet tersambung lagi.')}</p>}
        <div className="flex flex-wrap gap-3 mt-6">
          {masih > 0 && <Tombol onClick={onLagi} disabled={sibuk} data-ulang-lagi>{t('Lanjut {n} lagi', { n: Math.min(10, masih) })}</Tombol>}
          <Tombol jenis={masih > 0 ? 'ghost' : 'primary'} onClick={onPulang} data-ulang-pulang>{t('Selesai')}</Tombol>
        </div>
      </div>
      {belum.length > 0 && (
        <div className="card-glass p-5 md:p-6">
          <h2 className="font-semibold text-ink mb-3">{t('Yang belum hafal')}</h2>
          <ul className="divide-y divide-white/10">
            {belum.map(s => (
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
const BAGIAN = [['kuat', 'Kuat', '#3ecf8e'], ['sedang', 'Sedang dihafal', '#d9b45b'], ['lemah', 'Belum hafal', '#f0718a'], ['baru', 'Belum dibaca', 'rgba(148,163,184,0.45)']];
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
  const kosong = g.materi.filter(m => !m.total), berisi = g.materi.filter(m => m.total);
  const tahriri = berisi.reduce((n, m) => n + m.tahriri, 0), paling = [...berisi].sort((a, b) => a.tahriri - b.tahriri)[0];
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
        {g.total > 0 && <Tombol jenis="ghost" className="!px-4 !py-2.5 shrink-0" onClick={() => onUlang(g)} disabled={sibuk} data-ulang-satu>{g.perlu > 0 ? t('Ulang {n}', { n: g.perlu }) : t('Baca lagi')}</Tombol>}
      </div>
      {atur && (
        <label className="block text-xs text-ink-muted mt-3">{t('Tanggal ujian')}
          <input type="date" min={todayIso()} defaultValue={g.ujian || ''} onChange={e => { if (/^20\d\d-/.test(e.target.value)) { onTanggal(g, e.target.value); setAtur(false); } }}
            className="mt-1 block w-full max-w-[220px] rounded-xl border border-white/15 bg-bg-1 text-ink p-2.5 text-sm"/>
        </label>
      )}
      {g.total > 0 && <div className="mt-4"><Batang h={g}/></div>}
      {paling && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-xs">
          <span className="text-ink-muted">{tahriri ? t('{n} soal tahriri', { n: tahriri }) : t('Belum ada soal tahriri')}</span>
          <button onClick={() => window.openSetTab(paling.id, 'uji', 'essay')} className="text-emerald-300 hover:underline py-1" data-ulang-tambah-soal>{t('Tambah soal (pakai token)')}</button>
        </div>
      )}
      {kosong.length > 0 && (
        <div className="mt-4 space-y-2">
          {kosong.map(m => (
            <div key={m.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 text-ink-muted truncate"><bdi>{m.judul}</bdi></span>
              <button onClick={() => window.openSetTab(m.id, 'hafalkan', 'cards')} className="text-xs text-emerald-300 hover:underline shrink-0 py-1">{t('Buat bahannya')}</button>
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
    if (!d?.ok) { toast.push(d?.error || t('Bahannya belum bisa dimuat. Coba lagi.')); return; }
    if (!d.data.length) { toast.push(t('Belum ada yang bisa diulang di materi ini.')); return; }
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
        <p className="text-sm md:text-base text-ink-muted mt-2">{t('Baca ulang semua yang sudah kamu pelajari, lengkap dengan jawabannya, sebelum lupa dan sebelum ujian.')}</p>
      </header>

      {galat && <p role="alert" className="text-sm text-rose-300">{galat} <button className="underline" onClick={muat}>{t('Coba lagi')}</button></p>}
      {!grup && !galat && <p role="status" className="text-sm text-ink-muted">{t('Memuat materi…')}</p>}

      {grup && total === 0 && (
        <section className="card-glass-strong p-6 md:p-8">
          <h2 className="font-display text-2xl font-semibold text-ink">{grup.length ? t("Materimu belum punya bahan muraja'ah") : t('Belum ada materi untuk diulang')}</h2>
          <p className="text-sm text-ink-muted mt-2">{grup.length ? t('Buat flashcard atau kuis dari salah satu materimu di bawah. Setelah itu semuanya terkumpul di sini.') : t('Unggah satu bab muqarrarmu dan buat flashcard atau kuisnya. Setelah itu Talqeeh yang mengingatkan kapan harus diulang.')}</p>
          {!grup.length && <div className="flex flex-wrap gap-3 mt-5"><Tombol onClick={() => window.navigate('/ai-partner')}>{t('Unggah materi')}</Tombol><Tombol jenis="ghost" onClick={() => window.navigate('/mulai')}>{t('Coba contoh 1 menit')}</Tombol></div>}
        </section>
      )}

      {grup && total > 0 && (
        <section className="card-glass-strong p-6 md:p-8" data-ulang-hari-ini>
          {perlu + baru > 0 ? <>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{perlu > 0 ? t('{n} hafalan perlu diulang hari ini', { n: perlu }) : t('{n} hafalan belum pernah kamu baca', { n: baru })}</h2>
            <p className="text-sm text-ink-muted mt-2">
              {dekat && dekat.sisa <= 1 ? t('{maddah}: {kapan}. Semua hafalannya diputar lagi.', { maddah: namaGrup(dekat), kapan: labelSisa(dekat.sisa).toLowerCase() })
                : dekat ? t('Yang belum hafal dan {maddah} ({kapan}) didahulukan.', { maddah: namaGrup(dekat), kapan: labelSisa(dekat.sisa) })
                  : t('Yang belum hafal dan yang hampir lupa didahulukan.')}
              {perlu > 0 && baru > 0 && ' ' + t('Ada juga {n} yang belum pernah dibaca.', { n: baru })}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl border border-white/12 p-1" role="group" aria-label={t('Panjang sesi')}>
                {PANJANG.map(n => <button key={n} aria-pressed={panjang === n} onClick={() => setPanjang(n)} className={`px-4 py-2 rounded-lg text-sm tabular-nums ${panjang === n ? 'bg-white/12 text-ink font-semibold' : 'text-ink-muted hover:text-ink'}`} data-ulang-panjang={n}>{n}</button>)}
              </div>
              <span className="text-sm text-ink-muted">{t('hafalan, ±{n} menit', { n: menitSesi(Math.min(panjang, perlu + baru)) })}</span>
            </div>
            <Tombol className="mt-5 w-full sm:w-auto sm:!px-8" onClick={() => mulai({ jumlah: panjang })} disabled={sibuk} data-ulang-mulai>{sibuk ? t('Menyiapkan…') : t("Mulai muraja'ah")}</Tombol>
          </> : <>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t("Muraja'ah hari ini selesai")}</h2>
            <p className="text-sm text-ink-muted mt-2">{besok > 0 ? t('Besok ada {n} hafalan lagi.', { n: besok }) : t('Belum ada yang perlu diulang besok. Tambah materi baru, atau baca ulang dulu.')}</p>
            <Tombol jenis="ghost" className="mt-5" onClick={() => mulai({ jumlah: panjang, semua: true })} disabled={sibuk} data-ulang-tambahan>{t("Muraja'ah lagi")}</Tombol>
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
