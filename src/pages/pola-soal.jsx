/* Talqeeh — Pola Soal Imtihan (/pola-soal). Peta topik soal imtihan tahun-tahun lalu per mata kuliah:
   bab mana yang paling sering keluar, tahun berapa saja, dan jenis soalnya. Sumbernya Bank Soal; AI hanya mengelompokkan
   soal ke bab (api 'soal-pattern'), angka-angkanya dihitung dari soal asli (src/soal-pattern.js).
   Dari tiap topik bisa langsung: latihan simulasi tahriri berisi soal topik itu, atau minta jawaban soal di AI Partner.
   Akun tanpa AI Partner melihat 3 topik teratas; sisanya terkunci. */
import React, { useState, useEffect, useMemo } from 'react';
import TahririSim from './tahriri-sim.jsx';
import { bankQuestions, bankMaddahs } from '../tahriri-utils.js';
import { patternStats, typeLabel, withMatch, missingHot } from '../soal-pattern.js';
import { t } from '../i18n.js';
import { AiInline } from '../components/AiRichText.jsx';

const FREE_TOPICS = 3;
const AR = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };
const selectCls = 'w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-ink';

let bankCache = null;
const loadBank = () => (bankCache ||= (async () => {
  const cfg = await fetch('/api/config').then(r => r.json());
  const r = await fetch(`${cfg.supabaseUrl}/rest/v1/bank_soal?status=eq.approved&select=id,maddah_id,maddah_nama,tahun,soal&order=approved_at.desc&limit=600`,
    { headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}` } });
  const rows = await r.json();
  if (!Array.isArray(rows)) throw new Error('bad');
  const list = bankMaddahs(bankQuestions(rows)).filter(m => m.count >= 3);
  // maddah_id katalog Talqeeh → nama mata kuliah di Bank Soal (untuk memilih otomatis di halaman materi).
  const byId = {};
  for (const row of rows) if (row.maddah_id && row.maddah_nama && !byId[row.maddah_id] && list.some(m => m.maddah === row.maddah_nama)) byId[row.maddah_id] = row.maddah_nama;
  return { list, byId };
})().catch(e => { bankCache = null; throw e; }));
const loadMaddahs = () => loadBank().then(b => b.list);

const askSoal = (q) => {
  const text = window.buildJawabanPrompt
    ? window.buildJawabanPrompt({ maddah: q.maddah, tahun: q.tahun, fashl: q.fashl, nomor: q.i + 1, arab: q.soal_ar, arti: q.soal_id })
    : `${q.soal_ar}\n\n${q.soal_id || ''}`;
  window.askAiForSoal?.(text, { title: `${q.maddah} · ${q.tahun || ''}`.trim(), source: 'Pola Soal' });
};

const TypeBars = ({ types, total }) => (
  <div className="space-y-2" data-pola-types>
    {types.map(tp => {
      const pct = Math.round((tp.count / Math.max(1, total)) * 100);
      return (
        <div key={tp.id} className="flex items-center gap-3 text-sm">
          <span className="w-36 shrink-0 text-ink-muted truncate">{t(tp.label)}</span>
          <span className="flex-1 h-2.5 rounded-full bg-white/[0.06] overflow-hidden"><span className="block h-full rounded-full bg-gold-400/80" style={{ width: `${Math.max(4, pct)}%` }}/></span>
          <span className="w-16 shrink-0 text-right tabular-nums text-ink-soft text-xs">{tp.count} · {pct}%</span>
        </div>
      );
    })}
  </div>
);

const MATCH_PILL = {
  ada:      [t('✓ Ada di materimu'), 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'],
  sebagian: [t('◐ Baru sebagian'), 'border-amber-400/40 bg-amber-500/12 text-amber-200'],
  tidak:    [t('⚠ Belum ada di materimu'), 'border-rose-400/40 bg-rose-500/12 text-rose-200'],
};
const TopicCard = ({ t: tp, rank, years, onPractice, locked, match }) => {
  const [open, setOpen] = useState(false);
  const pill = match && !tp.other ? MATCH_PILL[match.status] || MATCH_PILL.tidak : null;
  return (
    <div className={`rounded-2xl border p-4 md:p-5 ${tp.hot ? 'border-gold-500/40 bg-gold-500/[0.05]' : 'border-white/10 bg-white/[0.03]'}`} data-pola-topic={rank}>
      <div className="flex items-start gap-3">
        <span className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-sm font-bold tabular-nums ${tp.hot ? 'bg-gold-500/20 text-gold-200' : 'bg-white/5 text-ink-muted'}`}>{tp.other ? '·' : rank}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold text-ink">{tp.name}</span>
            {tp.hot && <span className="text-[10.5px] font-semibold uppercase tracking-wider rounded-full px-2 py-0.5 bg-rose-500/15 text-rose-300 border border-rose-400/30">{t('🔥 Sering keluar')}</span>}
          </div>
          {tp.name_ar && <div className="text-[15px] text-gold-200/90 mt-0.5" dir="rtl" style={AR}>{tp.name_ar}</div>}
          {tp.note && <p className="text-[13px] text-ink-muted leading-relaxed mt-1"><AiInline text={tp.note}/></p>}
          <div className="text-[12px] text-ink-soft mt-2">
            <b className="text-ink">{t('{n} soal', { n: tp.count })}</b> · {t('keluar di')} <b className="text-ink">{t('{a} dari {b} tahun', { a: tp.yearCount, b: years.length })}</b> · {t('paling sering: {jenis}', { jenis: t(typeLabel(tp.mainType)).toLowerCase() })}
          </div>
          {pill && (
            <div className="mt-2 flex flex-wrap items-center gap-2" data-pola-match={match.status}>
              <span className={`text-[11.5px] font-medium rounded-full border px-2.5 py-0.5 ${pill[1]}`}>{pill[0]}</span>
              {match.where && <span className="text-[12.5px] text-ink-muted"><bdi dir="auto" style={AR}>{match.where}</bdi></span>}
            </div>
          )}
          <div className="flex flex-wrap gap-1 mt-2">
            {years.map(y => (
              <span key={y} className={`text-[11px] tabular-nums rounded-md px-1.5 py-0.5 border ${tp.years.includes(y) ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' : 'border-white/8 text-ink-soft/50'}`}>{y}</span>
            ))}
          </div>
          {!locked && (
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => onPractice(tp)} className="btn btn-primary text-[13px] px-3.5 py-2" data-pola-practice>{t('✍️ Latihan tahriri topik ini')}</button>
              <button onClick={() => setOpen(o => !o)} className="btn btn-ghost text-[13px] px-3.5 py-2" aria-expanded={open} data-pola-toggle>{open ? t('Tutup soal') : t('Lihat {n} soal asli', { n: tp.count })}</button>
            </div>
          )}
        </div>
      </div>
      {open && !locked && (
        <div className="mt-3 space-y-2.5 md:pl-11">
          {tp.questions.map(q => (
            <div key={q.key} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-[11px] text-ink-soft">{[q.tahun, q.fashl].filter(Boolean).join(' · ')}</div>
              <p className="text-[16px] leading-loose text-ink mt-1 whitespace-pre-line" dir="rtl" style={AR}>{q.soal_ar}</p>
              {q.soal_id && <p className="text-[12.5px] text-ink-muted mt-1 whitespace-pre-line">{q.soal_id}</p>}
              <button onClick={() => askSoal(q)} className="mt-2 text-[12.5px] font-medium text-emerald-300 hover:text-emerald-200" data-pola-ask>{t('✨ Jawab di AI Partner')}</button>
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
  // Cocokkan dengan materi sendiri (materi AI Partner): topik ditandai ada / sebagian / belum ada di materi itu.
  const [sets, setSets] = useState(null);
  const [setId, setSetId] = useState('');
  const [match, setMatch] = useState(null);         // { [nama topik]: { status, where } }
  const [matchBusy, setMatchBusy] = useState(false);
  const [matchSince, setMatchSince] = useState(0);
  const [matchErr, setMatchErr] = useState('');
  useEffect(() => { window.aiCall?.('list', {}).then(d => setSets(d?.ok && Array.isArray(d.data) ? d.data : [])).catch(() => setSets([])); }, []);
  // Materi yang terakhir dicocokkan untuk mata kuliah ini dipilih lagi (tanpa langsung memanggil AI).
  useEffect(() => {
    setMatch(null); setMatchErr('');
    let saved = '';
    try { saved = JSON.parse(localStorage.getItem('talqeeh_pola_set') || '{}')[maddah] || ''; } catch {}
    setSetId(saved);
  }, [maddah]);
  const runMatch = async (id = setId, refresh = false) => {
    if (!id || !maddah) return;
    if (data?.locked) { window.openAiUpgrade?.('pola_materi'); return; }
    try { const m = JSON.parse(localStorage.getItem('talqeeh_pola_set') || '{}'); m[maddah] = id; localStorage.setItem('talqeeh_pola_set', JSON.stringify(m)); } catch {}
    setMatchBusy(true); setMatchErr(''); setMatch(null); setMatchSince(Date.now());
    const d = await window.aiCall('soal-pattern', { op: 'match', maddah, set_id: id, ...(refresh ? { refresh: true } : {}) });
    setMatchBusy(false);
    if (!d?.ok) { if (d?.error === 'upgrade') window.openAiUpgrade?.('pola_materi'); setMatchErr(d?.message || d?.error || t('Belum bisa mencocokkan dengan materi ini.')); return; }
    setMatch(d.data.match || {});
  };

  useEffect(() => { loadMaddahs().then(setMaddahs).catch(() => { setMaddahs([]); setListErr(t('Daftar mata kuliah belum bisa dimuat. Cek koneksi lalu muat ulang.')); }); }, []);

  const analyze = async (m) => {
    if (!m) return;
    setBusy(true); setErr(null); setData(null); setSince(Date.now());
    const d = await window.aiCall('soal-pattern', { maddah: m });
    setBusy(false);
    if (!d?.ok) { setErr(d || { error: t('Gagal memuat pola soal') }); return; }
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
  const realTopics = stats ? stats.topics.filter(tp => !tp.other) : [];
  const onPractice = (tp) => {
    if (locked) { window.openAiUpgrade?.('tahriri'); return; }
    setPractice({ title: `${data.maddah} · ${tp.name}`, questions: tp.questions });
  };

  return (
    <div className="container-x py-8 md:py-12" data-pola-page>
      <div className="max-w-4xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t('Pola Soal Imtihan')}</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">{t('Bab mana yang paling sering keluar?')}</h1>
        <p className="text-ink-muted mt-2 max-w-2xl">{t('Soal imtihan tahun-tahun lalu di Bank Soal dikelompokkan per bab muqarrar. Kelihatan topik yang keluar hampir tiap tahun, jenis soalnya, lalu langsung latihan dari situ.')}</p>

        <div className="mt-6 max-w-md">
          <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Mata kuliah')}</div>
          {maddahs === null ? <p className="text-sm text-ink-muted">{t('Memuat daftar mata kuliah…')}</p>
            : listErr ? <p className="text-sm text-rose-300" role="alert">{listErr}</p>
            : (
              <select value={maddah} onChange={e => setMaddah(e.target.value)} className={selectCls} data-pola-maddah>
                <option value="">{t('— Pilih mata kuliah —')}</option>
                {maddahs.map(m => <option key={m.maddah} value={m.maddah}>{m.maddah} ({t('{n} soal · {y} tahun', { n: m.count, y: m.years.length })})</option>)}
              </select>
            )}
        </div>

        {busy && (
          <div className="mt-6 max-w-xl">
            {window.AiProgress ? <window.AiProgress kind="pola" since={since} label={t('Menganalisis pola soal…')} detail={t('Analisis pertama tiap mata kuliah butuh ±30 detik. Setelah itu hasilnya langsung muncul.')}/> : <p className="text-sm text-ink-muted">{t('Menganalisis pola soal…')}</p>}
          </div>
        )}

        {err && !busy && (
          <div className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/[0.07] p-4" role="alert">
            <p className="text-sm text-rose-200">{err.error || t('Gagal memuat pola soal.')}</p>
            <button onClick={() => analyze(maddah)} className="btn btn-ghost text-sm px-4 py-2 mt-3">{t('Coba lagi')}</button>
          </div>
        )}

        {data?.few && !busy && (
          <p className="mt-6 text-sm text-amber-200">{t('Soal mata kuliah ini di Bank Soal masih terlalu sedikit untuk dibaca polanya. Bantu lengkapi lewat menu Submit Soal.')}</p>
        )}

        {stats && !busy && (
          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-3 gap-2.5" data-pola-summary>
              {[[stats.total, t('soal dianalisis')], [stats.years.length, t('tahun imtihan')], [realTopics.length, t('topik')]].map(([n, l]) => (
                <div key={l} className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3 text-center">
                  <div className="text-2xl font-bold text-ink tabular-nums">{n}</div>
                  <div className="text-[11.5px] text-ink-soft">{l}</div>
                </div>
              ))}
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold text-ink mb-3">{t('Jenis soal yang biasa keluar')}</h2>
              <TypeBars types={stats.types} total={stats.total}/>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 p-4 md:p-5" style={{ background: 'linear-gradient(160deg, rgba(16,185,129,0.09), rgba(16,185,129,0.02))' }} data-pola-mine>
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0"><Icon name="bookOpen" className="w-5 h-5" style={{ stroke: '#86efc0' }}/></span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-semibold text-ink">{t('Cocokkan dengan materimu sendiri')}</h2>
                  <p className="text-[12.5px] text-ink-muted leading-relaxed mt-0.5">{t('Pilih diktat/muqarrar yang sudah kamu unggah, atau unggah yang baru. Tiap topik di bawah ditandai: sudah ada di materimu, baru sebagian, atau belum ada, plus letaknya.')}</p>
                </div>
              </div>
              {locked ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] text-ink-muted">{t('Khusus member AI Partner.')}</span>
                  <button onClick={() => window.openAiUpgrade?.('pola_materi')} className="btn btn-primary text-sm px-4 py-2">{t('Lihat paket')}</button>
                </div>
              ) : (
                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                  <select value={setId} onChange={e => { setSetId(e.target.value); setMatch(null); if (e.target.value) runMatch(e.target.value); }} className={selectCls} data-pola-set>
                    <option value="">{sets === null ? t('Memuat materimu…') : sets.length ? t('— Pilih materimu —') : t('Belum ada materi yang diunggah')}</option>
                    {(sets || []).map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
                  </select>
                  <button onClick={() => window.navigate?.('/ai-partner')} className="btn btn-ghost text-sm px-4 py-2.5 shrink-0" data-pola-upload>{t('+ Unggah materi baru')}</button>
                </div>
              )}
              {matchBusy && <div className="mt-3">{window.AiProgress ? <window.AiProgress kind="pola" since={matchSince} eta={45} label={t('Mencocokkan pola soal dengan materimu…')}/> : <p className="text-sm text-ink-muted">{t('Mencocokkan…')}</p>}</div>}
              {matchErr && !matchBusy && <p className="mt-3 text-sm text-rose-300" role="alert">{matchErr}</p>}
              {match && !matchBusy && (() => {
                const rows = realTopics.map(tp => match[tp.name] || { status: 'tidak' });
                const n = (k) => rows.filter(r => r.status === k).length;
                const missing = realTopics.filter(tp => tp.hot && (match[tp.name]?.status || 'tidak') === 'tidak');
                return (
                  <div className="mt-3 space-y-2.5" data-pola-tally>
                    <div className="grid grid-cols-3 gap-2">
                      {[['ada', t('ada di materimu'), 'text-emerald-300'], ['sebagian', t('baru sebagian'), 'text-amber-300'], ['tidak', t('belum ada'), 'text-rose-300']].map(([k, l, c]) => (
                        <div key={k} className="rounded-xl border border-white/10 bg-black/20 px-2 py-2 text-center"><div className={`text-xl font-bold tabular-nums ${c}`}>{n(k)}</div><div className="text-[11px] text-ink-soft">{l}</div></div>
                      ))}
                    </div>
                    {missing.length > 0 && <p className="text-[12.5px] text-rose-200 leading-relaxed">{t('⚠ Sering keluar tapi belum ada di materi ini:')} <b>{missing.map(tp => tp.name).join(', ')}</b>. {t('Cari di muqarrar/diktat bagian lain dan unggah juga.')}</p>}
                    <button onClick={() => runMatch(setId, true)} className="text-[12px] text-ink-muted underline">{t('Cocokkan ulang')}</button>
                  </div>
                );
              })()}
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold text-ink mb-1">{t('Topik, dari yang paling sering keluar')}</h2>
              <p className="text-[12.5px] text-ink-soft mb-3">{t('Kotak hijau = tahun topik itu keluar. Urutan: paling banyak tahun → paling banyak soal.')}</p>
              <div className="space-y-3">
                {stats.topics.map((tp, n) => {
                  const lockedTopic = locked && n >= FREE_TOPICS;
                  return (
                    <div key={tp.name + n} className="relative">
                      <div className={lockedTopic ? 'blur-[5px] select-none pointer-events-none' : ''} aria-hidden={lockedTopic}>
                        <TopicCard t={tp} rank={n + 1} years={stats.years} onPractice={onPractice} locked={lockedTopic} match={match ? (match[tp.name] || { status: 'tidak', where: '' }) : null}/>
                      </div>
                    </div>
                  );
                })}
              </div>
              {locked && stats.topics.length > FREE_TOPICS && (
                <div className="sticky bottom-20 md:bottom-4 mt-4 rounded-2xl border border-gold-500/40 bg-[#14120c]/95 backdrop-blur p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl" data-pola-locked>
                  <span className="text-sm text-ink">{t('{n} topik lain, latihan per topik, dan soal aslinya khusus member Paket Imtihan.', { n: stats.topics.length - FREE_TOPICS })}</span>
                  <button onClick={() => { window.logFunnel?.('paywall', { source: 'pola_soal' }); window.navigate?.('/gabung?plan=imtihan'); }} className="btn btn-primary text-sm px-4 py-2">{t('Buka semua')}</button>
                </div>
              )}
            </div>

            <p className="text-[11.5px] text-ink-soft leading-relaxed border-t border-white/10 pt-4">
              {t('Pola ini dibaca dari soal imtihan tahun-tahun lalu yang ada di Bank Soal Talqeeh,')} <b>{t('bukan bocoran')}</b> {t('soal tahun ini. Duktur bisa mengubah soal kapan saja, jadi tetap pelajari seluruh muqarrar sesuai arahan duktur. Topik dikelompokkan AI dan bisa sesekali kurang tepat; jumlah soal dan tahunnya dihitung dari soal asli.')}
            </p>
          </div>
        )}
      </div>
      {practice && <TahririSim preset={practice} onClose={() => setPractice(null)}/>}
    </div>
  );
};

/* ── Tab "Pola Soal" di halaman materi AI Partner (tahap Uji): pola Bank Soal × materi yang diunggah ──
   Tiap topik yang sering keluar diberi status: ada di materimu / sebagian / belum ada, beserta letaknya.
   Urutan = prioritas belajar (paling sering keluar dulu). Pencocokan disimpan di progress.pola materi. */
const STATUS = {
  ada:      { label: t('✓ Ada di materimu'), cls: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200' },
  sebagian: { label: t('◐ Baru sebagian'), cls: 'border-amber-400/40 bg-amber-500/12 text-amber-200' },
  tidak:    { label: t('⚠ Belum ada di materimu'), cls: 'border-rose-400/40 bg-rose-500/12 text-rose-200' },
};

const PriorityRow = ({ t: tp, rank, years, onPractice, onTutor }) => {
  const [open, setOpen] = useState(false);
  const st = STATUS[tp.match.status] || STATUS.tidak;
  return (
    <div className={`rounded-2xl border p-4 ${tp.hot ? 'border-gold-500/35 bg-gold-500/[0.04]' : 'border-white/10 bg-white/[0.03]'}`} data-prio={rank}>
      <div className="flex items-start gap-3">
        <span className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center text-[13px] font-bold tabular-nums ${tp.hot ? 'bg-gold-500/20 text-gold-200' : 'bg-white/5 text-ink-muted'}`}>{rank}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[15px] font-semibold text-ink">{tp.name}</span>
            {tp.hot && <span className="text-[10px] font-semibold uppercase tracking-wider rounded-full px-2 py-0.5 bg-rose-500/15 text-rose-300 border border-rose-400/30">{t('🔥 Sering keluar')}</span>}
          </div>
          {tp.name_ar && <div className="text-[14px] text-gold-200/90 mt-0.5" dir="rtl" style={AR}>{tp.name_ar}</div>}
          <div className="text-[12px] text-ink-soft mt-1">{t('keluar di')} <b className="text-ink">{t('{a} dari {b} tahun', { a: tp.yearCount, b: years.length })}</b> · {t('{n} soal', { n: tp.count })} · {t('paling sering: {jenis}', { jenis: t(typeLabel(tp.mainType)).toLowerCase() })}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`text-[11.5px] font-medium rounded-full border px-2.5 py-0.5 ${st.cls}`} data-prio-status={tp.match.status}>{st.label}</span>
            {tp.match.where && <span className="text-[12.5px] text-ink-muted min-w-0"><bdi dir="auto" style={AR}>{tp.match.where}</bdi></span>}
          </div>
          {tp.match.status === 'tidak' && <p className="text-[12px] text-rose-200/80 mt-1.5 leading-relaxed">{t('Topik ini belum ketemu di materi ini. Cek apakah ada di muqarrar/diktat bagian lain, atau tanya duktur.')}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={() => onPractice(tp)} className="btn btn-primary text-[12.5px] px-3 py-1.5" data-prio-practice>{t('✍️ Latihan tahriri')}</button>
            {onTutor && <button onClick={() => onTutor(tp)} className="btn btn-ghost text-[12.5px] px-3 py-1.5" data-prio-tutor>{t('💬 Tanya tutor bab ini')}</button>}
            <button onClick={() => setOpen(o => !o)} className="btn btn-ghost text-[12.5px] px-3 py-1.5" aria-expanded={open}>{open ? t('Tutup soal') : t('Lihat {n} soal', { n: tp.count })}</button>
          </div>
        </div>
      </div>
      {open && (
        <div className="mt-3 space-y-2 md:pl-10">
          {tp.questions.map(q => (
            <div key={q.key} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-[11px] text-ink-soft">{[q.tahun, q.fashl].filter(Boolean).join(' · ')}</div>
              <p className="text-[15px] leading-loose text-ink mt-1 whitespace-pre-line" dir="rtl" style={AR}>{q.soal_ar}</p>
              {q.soal_id && <p className="text-[12.5px] text-ink-muted mt-1 whitespace-pre-line">{q.soal_id}</p>}
              <button onClick={() => askSoal(q)} className="mt-2 text-[12.5px] font-medium text-emerald-300 hover:text-emerald-200">{t('✨ Jawab di AI Partner')}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PolaMateriTab = ({ set, setSet, access, askTutor }) => {
  const isPro = access?.tier === 'pro';
  const [bank, setBank] = useState(null);
  const [listErr, setListErr] = useState('');
  const [maddah, setMaddah] = useState(set.progress?.pola?.maddah || '');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [since, setSince] = useState(0);
  const [err, setErr] = useState(null);
  const [practice, setPractice] = useState(null);

  useEffect(() => {
    loadBank().then(b => {
      setBank(b);
      setMaddah(m => (m && b.list.some(x => x.maddah === m)) ? m : (b.byId[set.maddah_id] || ''));
    }).catch(() => { setBank({ list: [], byId: {} }); setListErr(t('Daftar mata kuliah Bank Soal belum bisa dimuat. Cek koneksi lalu buka lagi tab ini.')); });
  }, []);

  const run = async (m, refresh = false) => {
    if (!m || !isPro) return;
    setBusy(true); setErr(null); setData(null); setSince(Date.now());
    // Dua langkah supaya masing-masing muat dalam batas waktu server: (1) pola maddah (langsung dari cache bila sudah ada),
    // (2) pencocokan dengan materi ini.
    const p = await window.aiCall('soal-pattern', { maddah: m });
    const d = !p?.ok || p.data?.few ? p : await window.aiCall('soal-pattern', { op: 'match', maddah: m, set_id: set.id, ...(refresh ? { refresh: true } : {}) });
    setBusy(false);
    if (!d?.ok) { if (d?.error === 'upgrade') window.openAiUpgrade?.('pola_materi'); setErr(d || {}); return; }
    setData(d.data);
    if (d.data.match && d.data.pattern) setSet?.(x => ({ ...x, progress: { ...(x.progress || {}), pola: { maddah: m, sig: d.data.pattern.sig, match: d.data.match } } }));
  };
  useEffect(() => { if (bank && maddah) run(maddah); }, [maddah, bank]);

  const stats = useMemo(() => (data?.pattern ? patternStats(data.pattern, data.questions || []) : null), [data]);
  const rows = useMemo(() => (stats ? withMatch(stats.topics, data.match) : []), [stats]);
  const missing = missingHot(rows);
  const tally = (k) => rows.filter(r => r.match.status === k).length;
  const onPractice = (tp) => setPractice({ title: `${data.maddah} · ${tp.name}`, questions: tp.questions });
  const onTutor = askTutor ? (tp) => askTutor(`Jelaskan topik "${tp.name}"${tp.name_ar ? ` (${tp.name_ar})` : ''} dari materi ini dengan fokus pada yang biasa ditanyakan di imtihan${tp.note ? ` (${tp.note})` : ''}. Sertakan ta'rif, pembagian, dan dalil pentingnya, lalu beri 2 contoh soal tahriri.`) : null;

  if (!isPro) return (
    <div className="rounded-2xl border border-gold-500/35 bg-gold-500/[0.06] p-5" data-pola-materi-locked>
      <div className="text-xs uppercase tracking-[0.2em] text-gold-400">{t('Pola Soal × materimu')}</div>
      <h3 className="font-display text-xl font-semibold text-ink mt-1">{t('Bab mana di materimu yang paling sering keluar?')}</h3>
      <p className="text-sm text-ink-muted mt-2 leading-relaxed">{t('Topik yang sering keluar di imtihan tahun-tahun lalu dicocokkan dengan materi ini: mana yang sudah ada, mana yang belum, lalu diurutkan jadi prioritas belajar. Khusus member AI Partner.')}</p>
      <div className="flex flex-wrap gap-2 mt-4">
        <button onClick={() => window.openAiUpgrade?.('pola_materi')} className="btn btn-primary text-sm px-4 py-2">{t('Lihat paket')}</button>
        <button onClick={() => window.navigate?.('/pola-soal')} className="btn btn-ghost text-sm px-4 py-2">{t('Lihat Pola Soal Imtihan')}</button>
      </div>
    </div>
  );

  return (
    <div data-pola-materi>
      <div className="text-xs uppercase tracking-[0.2em] text-gold-400">{t('Pola Soal × materimu')}</div>
      <h3 className="font-display text-xl md:text-2xl font-semibold text-ink mt-1">{t('Prioritas belajar dari soal imtihan tahun lalu')}</h3>
      <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{t('Topik yang sering keluar dicocokkan dengan materi ini. Kerjakan dari nomor 1.')}</p>

      <div className="mt-4 max-w-md">
        <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Mata kuliah di Bank Soal')}</div>
        {bank === null ? <p className="text-sm text-ink-muted">{t('Memuat daftar mata kuliah…')}</p>
          : listErr ? <p className="text-sm text-rose-300" role="alert">{listErr}</p>
          : bank.list.length === 0 ? <p className="text-sm text-amber-200">{t('Bank Soal belum punya cukup soal untuk dibaca polanya.')}</p>
          : (
            <select value={maddah} onChange={e => setMaddah(e.target.value)} className={selectCls} data-pola-materi-maddah>
              <option value="">{t('— Pilih mata kuliah materi ini —')}</option>
              {bank.list.map(m => <option key={m.maddah} value={m.maddah}>{m.maddah} ({t('{n} soal · {y} tahun', { n: m.count, y: m.years.length })})</option>)}
            </select>
          )}
        {bank && !maddah && bank.list.length > 0 && <p className="text-[12px] text-ink-soft mt-2">{t('Pilih mata kuliah yang sama dengan materi ini. Pilihanmu diingat untuk materi ini.')}</p>}
      </div>

      {busy && <div className="mt-5 max-w-xl">{window.AiProgress ? <window.AiProgress kind="pola" since={since} label={t('Mencocokkan pola soal dengan materimu…')} eta={45}/> : <p className="text-sm text-ink-muted">{t('Mencocokkan…')}</p>}</div>}

      {err && !busy && err.error !== 'upgrade' && (
        <div className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-500/[0.07] p-4" role="alert">
          <p className="text-sm text-rose-200">{err.message || err.error || t('Gagal mencocokkan pola soal.')}</p>
          <button onClick={() => run(maddah)} className="btn btn-ghost text-sm px-4 py-2 mt-3">{t('Coba lagi')}</button>
        </div>
      )}

      {data?.few && !busy && <p className="mt-5 text-sm text-amber-200">{t('Soal mata kuliah ini di Bank Soal masih terlalu sedikit untuk dibaca polanya.')}</p>}

      {stats && !busy && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-3 gap-2" data-pola-tally>
            {[['ada', t('ada di materimu'), 'text-emerald-300'], ['sebagian', t('baru sebagian'), 'text-amber-300'], ['tidak', t('belum ada'), 'text-rose-300']].map(([k, l, c]) => (
              <div key={k} className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2.5 text-center">
                <div className={`text-xl font-bold tabular-nums ${c}`}>{tally(k)}</div>
                <div className="text-[11px] text-ink-soft">{l}</div>
              </div>
            ))}
          </div>
          {missing.length > 0 && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-500/[0.07] p-4" data-pola-missing>
              <div className="text-sm font-semibold text-rose-200">{t('⚠ {n} topik yang sering keluar belum ada di materi ini', { n: missing.length })}</div>
              <p className="text-[12.5px] text-ink-muted mt-1 leading-relaxed">{missing.map(tp => tp.name).join(', ')}. {t('Cari di bagian muqarrar lain dan unggah juga, atau pastikan ke duktur apakah masuk bahan imtihan.')}</p>
            </div>
          )}
          <div className="space-y-2.5">
            {rows.map((tp, n) => <PriorityRow key={tp.name} t={tp} rank={n + 1} years={stats.years} onPractice={onPractice} onTutor={onTutor}/>)}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button onClick={() => run(maddah, true)} className="text-[12.5px] text-ink-muted underline hover:text-ink" data-pola-rematch>{t('Cocokkan ulang')}</button>
            <button onClick={() => window.navigate?.('/pola-soal')} className="text-[12.5px] text-gold-300 underline">{t('Buka Pola Soal Imtihan lengkap')}</button>
          </div>
          <p className="text-[11px] text-ink-soft leading-relaxed border-t border-white/10 pt-3">{t('Pola dari soal imtihan tahun-tahun lalu di Bank Soal,')} <b>{t('bukan bocoran')}</b>. {t('Status "ada/belum ada" dibaca AI dari materi ini dan bisa sesekali keliru; jumlah soal dan tahunnya dihitung dari soal asli.')}</p>
        </div>
      )}
      {practice && <TahririSim preset={practice} onClose={() => setPractice(null)}/>}
    </div>
  );
};

Object.assign(window, { PolaSoalPage, PolaMateriTab, loadPolaBank: loadBank });
export default PolaSoalPage;
