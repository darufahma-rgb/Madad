/* Talqeeh — Pola Soal Imtihan (/pola-soal). Peta topik soal imtihan tahun-tahun lalu per mata kuliah:
   bab mana yang paling sering keluar, tahun berapa saja, dan jenis soalnya. Sumbernya Bank Soal; AI hanya mengelompokkan
   soal ke bab (api 'soal-pattern'), angka-angkanya dihitung dari soal asli (src/soal-pattern.js).
   Dari tiap topik bisa langsung: latihan simulasi tahriri berisi soal topik itu, atau minta jawaban soal di AI Partner.
   Akun tanpa AI Partner melihat 3 topik teratas; sisanya terkunci. */
import React, { useState, useEffect, useMemo } from 'react';
import TahririSim from './tahriri-sim.jsx';
import { bankQuestions, bankMaddahs } from '../tahriri-utils.js';
import { patternStats, typeLabel } from '../soal-pattern.js';

const FREE_TOPICS = 3;
const AR = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };
const selectCls = 'w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-ink';

const loadMaddahs = async () => {
  const cfg = await fetch('/api/config').then(r => r.json());
  const r = await fetch(`${cfg.supabaseUrl}/rest/v1/bank_soal?status=eq.approved&select=id,maddah_nama,tahun,soal&order=approved_at.desc&limit=600`,
    { headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}` } });
  const rows = await r.json();
  if (!Array.isArray(rows)) throw new Error('bad');
  return bankMaddahs(bankQuestions(rows)).filter(m => m.count >= 3);
};

const askSoal = (q) => {
  const text = window.buildJawabanPrompt
    ? window.buildJawabanPrompt({ maddah: q.maddah, tahun: q.tahun, fashl: q.fashl, nomor: q.i + 1, arab: q.soal_ar, arti: q.soal_id })
    : `${q.soal_ar}\n\n${q.soal_id || ''}`;
  window.askAiForSoal?.(text, { title: `${q.maddah} · ${q.tahun || ''}`.trim(), source: 'Pola Soal' });
};

const TypeBars = ({ types, total }) => (
  <div className="space-y-2" data-pola-types>
    {types.map(t => {
      const pct = Math.round((t.count / Math.max(1, total)) * 100);
      return (
        <div key={t.id} className="flex items-center gap-3 text-sm">
          <span className="w-36 shrink-0 text-ink-muted truncate">{t.label}</span>
          <span className="flex-1 h-2.5 rounded-full bg-white/[0.06] overflow-hidden"><span className="block h-full rounded-full bg-gold-400/80" style={{ width: `${Math.max(4, pct)}%` }}/></span>
          <span className="w-16 shrink-0 text-right tabular-nums text-ink-soft text-xs">{t.count} · {pct}%</span>
        </div>
      );
    })}
  </div>
);

const TopicCard = ({ t, rank, years, onPractice, locked }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-2xl border p-4 md:p-5 ${t.hot ? 'border-gold-500/40 bg-gold-500/[0.05]' : 'border-white/10 bg-white/[0.03]'}`} data-pola-topic={rank}>
      <div className="flex items-start gap-3">
        <span className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-sm font-bold tabular-nums ${t.hot ? 'bg-gold-500/20 text-gold-200' : 'bg-white/5 text-ink-muted'}`}>{t.other ? '·' : rank}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold text-ink">{t.name}</span>
            {t.hot && <span className="text-[10.5px] font-semibold uppercase tracking-wider rounded-full px-2 py-0.5 bg-rose-500/15 text-rose-300 border border-rose-400/30">🔥 Sering keluar</span>}
          </div>
          {t.name_ar && <div className="text-[15px] text-gold-200/90 mt-0.5" dir="rtl" style={AR}>{t.name_ar}</div>}
          {t.note && <p className="text-[13px] text-ink-muted leading-relaxed mt-1">{t.note}</p>}
          <div className="text-[12px] text-ink-soft mt-2">
            <b className="text-ink">{t.count} soal</b> · keluar di <b className="text-ink">{t.yearCount} dari {years.length} tahun</b> · paling sering: {typeLabel(t.mainType).toLowerCase()}
          </div>
          <div className="flex flex-wrap gap-1 mt-2">
            {years.map(y => (
              <span key={y} className={`text-[11px] tabular-nums rounded-md px-1.5 py-0.5 border ${t.years.includes(y) ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' : 'border-white/8 text-ink-soft/50'}`}>{y}</span>
            ))}
          </div>
          {!locked && (
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => onPractice(t)} className="btn btn-primary text-[13px] px-3.5 py-2" data-pola-practice>✍️ Latihan tahriri topik ini</button>
              <button onClick={() => setOpen(o => !o)} className="btn btn-ghost text-[13px] px-3.5 py-2" aria-expanded={open} data-pola-toggle>{open ? 'Tutup soal' : `Lihat ${t.count} soal asli`}</button>
            </div>
          )}
        </div>
      </div>
      {open && !locked && (
        <div className="mt-3 space-y-2.5 md:pl-11">
          {t.questions.map(q => (
            <div key={q.key} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-[11px] text-ink-soft">{[q.tahun, q.fashl].filter(Boolean).join(' · ')}</div>
              <p className="text-[16px] leading-loose text-ink mt-1 whitespace-pre-line" dir="rtl" style={AR}>{q.soal_ar}</p>
              {q.soal_id && <p className="text-[12.5px] text-ink-muted mt-1 whitespace-pre-line">{q.soal_id}</p>}
              <button onClick={() => askSoal(q)} className="mt-2 text-[12.5px] font-medium text-emerald-300 hover:text-emerald-200" data-pola-ask>✨ Jawab di AI Partner</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PolaSoalPage = () => {
  const [maddahs, setMaddahs] = useState(null);
  const [listErr, setListErr] = useState('');
  const [maddah, setMaddah] = useState(() => { try { return localStorage.getItem('talqeeh_pola_maddah') || ''; } catch { return ''; } });
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [since, setSince] = useState(0);
  const [err, setErr] = useState(null);
  const [practice, setPractice] = useState(null);

  useEffect(() => { loadMaddahs().then(setMaddahs).catch(() => { setMaddahs([]); setListErr('Daftar mata kuliah belum bisa dimuat. Cek koneksi lalu muat ulang.'); }); }, []);

  const analyze = async (m) => {
    if (!m) return;
    setBusy(true); setErr(null); setData(null); setSince(Date.now());
    const d = await window.aiCall('soal-pattern', { maddah: m });
    setBusy(false);
    if (!d?.ok) { setErr(d || { error: 'Gagal memuat pola soal' }); return; }
    setData(d.data);
  };
  useEffect(() => {
    if (!maddahs || !maddah) return;
    if (!maddahs.some(x => x.maddah === maddah)) { setMaddah(''); return; }
    try { localStorage.setItem('talqeeh_pola_maddah', maddah); } catch {}
    analyze(maddah);
  }, [maddah, maddahs]);

  const stats = useMemo(() => (data?.pattern ? patternStats(data.pattern, data.questions || []) : null), [data]);
  const locked = !!data?.locked;
  const realTopics = stats ? stats.topics.filter(t => !t.other) : [];
  const onPractice = (t) => {
    if (locked) { window.openAiUpgrade?.('tahriri'); return; }
    setPractice({ title: `${data.maddah} · ${t.name}`, questions: t.questions });
  };

  return (
    <div className="container-x py-8 md:py-12" data-pola-page>
      <div className="max-w-4xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Pola Soal Imtihan</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">Bab mana yang paling sering keluar?</h1>
        <p className="text-ink-muted mt-2 max-w-2xl">Soal imtihan tahun-tahun lalu di Bank Soal dikelompokkan per bab muqarrar. Kelihatan topik yang keluar hampir tiap tahun, jenis soalnya, lalu langsung latihan dari situ.</p>

        <div className="mt-6 max-w-md">
          <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">Mata kuliah</div>
          {maddahs === null ? <p className="text-sm text-ink-muted">Memuat daftar mata kuliah…</p>
            : listErr ? <p className="text-sm text-rose-300" role="alert">{listErr}</p>
            : (
              <select value={maddah} onChange={e => setMaddah(e.target.value)} className={selectCls} data-pola-maddah>
                <option value="">— Pilih mata kuliah —</option>
                {maddahs.map(m => <option key={m.maddah} value={m.maddah}>{m.maddah} ({m.count} soal · {m.years.length} tahun)</option>)}
              </select>
            )}
        </div>

        {busy && (
          <div className="mt-6 max-w-xl">
            {window.AiProgress ? <window.AiProgress kind="pola" since={since} label="Menganalisis pola soal…" detail="Analisis pertama tiap mata kuliah butuh ±30 detik. Setelah itu hasilnya langsung muncul."/> : <p className="text-sm text-ink-muted">Menganalisis pola soal…</p>}
          </div>
        )}

        {err && !busy && (
          <div className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/[0.07] p-4" role="alert">
            <p className="text-sm text-rose-200">{err.error || 'Gagal memuat pola soal.'}</p>
            <button onClick={() => analyze(maddah)} className="btn btn-ghost text-sm px-4 py-2 mt-3">Coba lagi</button>
          </div>
        )}

        {data?.few && !busy && (
          <p className="mt-6 text-sm text-amber-200">Soal mata kuliah ini di Bank Soal masih terlalu sedikit untuk dibaca polanya. Bantu lengkapi lewat menu Submit Soal.</p>
        )}

        {stats && !busy && (
          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-3 gap-2.5" data-pola-summary>
              {[[stats.total, 'soal dianalisis'], [stats.years.length, 'tahun imtihan'], [realTopics.length, 'topik']].map(([n, l]) => (
                <div key={l} className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3 text-center">
                  <div className="text-2xl font-bold text-ink tabular-nums">{n}</div>
                  <div className="text-[11.5px] text-ink-soft">{l}</div>
                </div>
              ))}
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold text-ink mb-3">Jenis soal yang biasa keluar</h2>
              <TypeBars types={stats.types} total={stats.total}/>
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold text-ink mb-1">Topik, dari yang paling sering keluar</h2>
              <p className="text-[12.5px] text-ink-soft mb-3">Kotak hijau = tahun topik itu keluar. Urutan: paling banyak tahun → paling banyak soal.</p>
              <div className="space-y-3">
                {stats.topics.map((t, n) => {
                  const lockedTopic = locked && n >= FREE_TOPICS;
                  return (
                    <div key={t.name + n} className="relative">
                      <div className={lockedTopic ? 'blur-[5px] select-none pointer-events-none' : ''} aria-hidden={lockedTopic}>
                        <TopicCard t={t} rank={n + 1} years={stats.years} onPractice={onPractice} locked={lockedTopic}/>
                      </div>
                    </div>
                  );
                })}
              </div>
              {locked && stats.topics.length > FREE_TOPICS && (
                <div className="sticky bottom-20 md:bottom-4 mt-4 rounded-2xl border border-gold-500/40 bg-[#14120c]/95 backdrop-blur p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl" data-pola-locked>
                  <span className="text-sm text-ink">{stats.topics.length - FREE_TOPICS} topik lain, latihan per topik, dan soal aslinya khusus member Paket Imtihan.</span>
                  <button onClick={() => { window.logFunnel?.('paywall', { source: 'pola_soal' }); window.navigate?.('/gabung?plan=imtihan'); }} className="btn btn-primary text-sm px-4 py-2">Buka semua</button>
                </div>
              )}
            </div>

            <p className="text-[11.5px] text-ink-soft leading-relaxed border-t border-white/10 pt-4">
              Pola ini dibaca dari soal imtihan tahun-tahun lalu yang ada di Bank Soal Talqeeh, <b>bukan bocoran</b> soal tahun ini. Duktur bisa mengubah soal kapan saja, jadi tetap pelajari seluruh muqarrar sesuai arahan duktur. Topik dikelompokkan AI dan bisa sesekali kurang tepat; jumlah soal dan tahunnya dihitung dari soal asli.
            </p>
          </div>
        )}
      </div>
      {practice && <TahririSim preset={practice} onClose={() => setPractice(null)}/>}
    </div>
  );
};

Object.assign(window, { PolaSoalPage });
export default PolaSoalPage;
