import React, { useState, useEffect, useMemo } from 'react';
import { ProgresBelajarPage, StudyTrends } from './progres-belajar.jsx';
import { t } from '../i18n.js';
/* Talqeeh — Statistik Belajarku: ritme, Library, dan AI Partner milik member sendiri */

const DAY_MS = 86400000;
const isoDay = (ts) => new Date(ts).toISOString().slice(0, 10);

// Hari berturut-turut sampai hari ini (atau kemarin, kalau hari ini belum belajar).
const computeStreak = (days) => {
  const set = new Set(days);
  let ts = Date.now();
  if (!set.has(isoDay(ts))) ts -= DAY_MS;
  let streak = 0;
  while (set.has(isoDay(ts))) { streak++; ts -= DAY_MS; }
  return streak;
};

const Heatmap = ({ days, weeks = 12 }) => {
  const set = new Set(days);
  // Kolom = pekan (Senin–Ahad), baris = hari; berakhir di pekan ini.
  const today = new Date();
  const dow = (today.getDay() + 6) % 7;
  const start = new Date(today.getTime() - (dow + (weeks - 1) * 7) * DAY_MS);
  const cols = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const ts = start.getTime() + (w * 7 + d) * DAY_MS;
      const key = isoDay(ts);
      return { key, on: set.has(key), future: ts > today.getTime() };
    })
  );
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        <div className="flex flex-col gap-1 mr-1 text-[9px] text-ink-soft justify-between py-0.5">
          {[t('Sen'), '', t('Rab'), '', t('Jum'), '', t('Ahd')].map((l, i) => <span key={i} className="h-3 leading-3">{l}</span>)}
        </div>
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-1">
            {col.map(c => (
              <span key={c.key} title={c.key}
                className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-sm"
                style={{ background: c.future ? 'transparent' : c.on ? '#3ecf8e' : 'rgba(var(--fg, 255,255,255),0.07)' }}/>
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 mt-2 text-[10px] text-ink-soft">
        <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'rgba(var(--fg, 255,255,255),0.07)' }}/> {t('tidak belajar')}
        <span className="w-2.5 h-2.5 rounded-sm ml-2" style={{ background: '#3ecf8e' }}/> {t('belajar')}
      </div>
    </div>
  );
};

const Tile = ({ value, label, sub, accent }) => (
  <div className="card-glass p-4 md:p-5">
    <div className={`font-display text-2xl md:text-3xl font-semibold leading-none ${accent || 'text-ink'}`}>{value}</div>
    <div className="text-xs text-ink-muted mt-2">{label}</div>
    {sub && <div className="text-[11px] text-ink-soft mt-0.5">{sub}</div>}
  </div>
);

const Box = ({ title, children, className = '' }) => (
  <div className={`card-glass p-5 md:p-6 ${className}`}>
    <div className="text-sm text-ink font-medium mb-4">{title}</div>
    {children}
  </div>
);

const QUOTA_LABELS = {
  prompt: 'Tanya AI', generate: t('Pembuatan AI'), chat: t('Tutor & syafawi'), analyze: t("I'rab & harakat"),
  grade: t('Nilai tahriri'), ocr: t('Baca foto'), transcribe: t('Transkrip (menit)'), live: t('Live Caption (menit)'), create: t('Materi baru'),
};

const QuotaBox = ({ title, used, limits, note }) => (
  <Box title={title}>
    <div className="grid grid-cols-2 gap-x-4 md:gap-x-6 gap-y-3">
      {Object.entries(QUOTA_LABELS).filter(([k]) => limits[k]).map(([k, label]) => {
        const u = used[k] || 0;
        const limit = limits[k];
        return (
          <div key={k}>
            <div className="flex justify-between text-xs mb-1"><span className="text-ink-muted">{label}</span><span className="text-ink">{u}/{limit}</span></div>
            <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (u / limit) * 100)}%`, background: u >= limit ? '#f43f5e' : '#3ecf8e' }}/>
            </div>
          </div>
        );
      })}
    </div>
    <p className="text-[11px] text-ink-soft mt-3">{note}</p>
  </Box>
);

const readJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
};

const StatistikPage = () => {
  const { session, profile } = useAuth();
  const [soal, setSoal] = useState(null);
  const [ai, setAi] = useState(undefined); // undefined = memuat, null = tidak tersedia

  useEffect(() => {
    if (!session) { navigate('/'); return; }
    window.sbLoadSoalProgress?.().then(map => setSoal(map || {})).catch(() => setSoal({}));
    window.aiCall?.('stats').then(d => setAi(d.ok ? d.data : null));
  }, [session]);

  const presence = useMemo(() => (window.loadPresence?.() || { daysPresent: [] }).daysPresent || [], []);
  const activity = useMemo(() => window.loadMaddahActivity?.() || {}, []);
  const notes = useMemo(() => (window.loadNotes?.() || []).length, []);
  const muqaranah = useMemo(() => (readJson('madad_muqaranah_custom', []) || []).length, []);

  if (!session) return null;

  const streak = computeStreak(presence);
  const last30 = presence.filter(d => d >= isoDay(Date.now() - 29 * DAY_MS)).length;
  const maddahEntries = Object.entries(activity).map(([id, a]) => {
    const m = window.getMaddahById?.(id) || window.getMahadMaddahById?.(id);
    return { id, name: m?.name || id, opens: a.opens || 0, prompts: a.promptsCopied || 0 };
  });
  const totalOpens = maddahEntries.reduce((s, x) => s + x.opens, 0);
  const totalPrompts = maddahEntries.reduce((s, x) => s + x.prompts, 0);
  const topMaddah = maddahEntries.sort((a, b) => b.opens - a.opens).slice(0, 6);
  const soalCounts = soal ? Object.values(soal).reduce((c, s) => ({ ...c, [s]: (c[s] || 0) + 1 }), {}) : null;
  const firstName = (session.name || '').split(' ')[0];

  return (
    <div className="page-enter">
      <div className="container-x pt-4 md:pt-8">
        <button onClick={() => navigate('/dashboard')} className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-1.5" style={{ minHeight: 40 }}>
          <Icon name="chevronLeft" className="w-4 h-4"/> {t("Beranda")}
        </button>
      </div>
      <section className="container-x pt-2 pb-8">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3">{t("Statistik Belajarku")}</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">
          {streak > 0 ? <>🔥 {t("{n} hari berturut-turut, {name}.", { n: streak, name: firstName })}</> : <>{t("Ayo mulai lagi hari ini, {name}.", { name: firstName })}</>}
        </h1>
        <p className="text-ink-muted mt-3 max-w-2xl">
          {t("Ringkasan perjalanan belajarmu di Talqeeh. Sedikit tapi rutin lebih baik daripada banyak tapi jarang.")}
        </p>
      </section>

      <div className="container-x pb-24 space-y-8">
        <StudyTrends key={session.code} owner={session.code}/>
        {/* Ritme */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Tile value={streak} label={t("Hari beruntun")} accent="text-emerald-300"/>
          <Tile value={last30} label={t("Hari belajar (30 hari)")} sub={t("{n} hari sepanjang waktu", { n: presence.length })}/>
          <Tile value={totalOpens} label={t("Maddah dibuka")}/>
          <Tile value={totalPrompts} label={t("Prompt disalin")}/>
        </div>
        <Box title={t("Ritme 12 pekan terakhir")}><Heatmap days={presence}/></Box>

        {/* Profil Belajar */}
        <Box title={t("Profil belajarku")}>
          {cognitiveScores(profile) ? (
            <div className="grid md:grid-cols-2 gap-4 items-center">
              <div className="flex justify-center"><RadarChart dims={COGNITIVE_DIMS} values={cognitiveScores(profile)} size={280}/></div>
              <div>
                <ul className="space-y-2 text-sm text-ink mb-4">
                  {cognitiveInsights(cognitiveScores(profile)).adaptations.slice(0, 3).map(a => <li key={a}>→ {t(a)}</li>)}
                </ul>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => navigate('/profil-belajar')} className="btn btn-ghost text-xs px-4 py-2">{t("Lihat detail")}</button>
                  <button onClick={() => navigate('/profil-belajar?retake=1')} className="btn btn-ghost text-xs px-4 py-2">{t("Ulangi tes")}</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 flex-wrap">
              <p className="text-sm text-ink-muted flex-1 min-w-[220px]">{t("Isi Profil Belajar (±3 menit) supaya AI Partner, prompt, dan saran harian menyesuaikan cara belajarmu.")}</p>
              <button onClick={() => navigate('/profil-belajar')} className="btn btn-primary text-xs px-4 py-2">{t("Mulai")}</button>
            </div>
          )}
        </Box>

        {/* Library */}
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-3">Library</div>
          <div className="grid lg:grid-cols-3 gap-4">
            <Box title={t("Maddah yang paling sering kamu buka")} className="lg:col-span-2">
              <HBarList color="#c9a86a" items={topMaddah.map(m => ({ label: m.name, sub: t('{n} prompt', { n: m.prompts }), value: m.opens }))}
                format={v => `${v}×`} empty={t("Belum ada maddah yang dibuka. Mulai dari menu Maddah di Library.")}/>
            </Box>
            <div className="space-y-4">
              <Box title={t("Bank soal (cek diri)")}>
                {soalCounts === null ? <div className="text-sm text-ink-muted">{t("Memuat…")}</div>
                  : (soalCounts.paham || soalCounts.belum)
                    ? <ProportionBar parts={[
                        { label: t('nilai|Paham'), value: soalCounts.paham || 0, color: 'var(--a-green, #3ecf8e)' },
                        { label: t('Belum'), value: soalCounts.belum || 0, color: 'var(--a-amber, #f59e0b)' },
                      ]}/>
                    : <div className="text-sm text-ink-muted">{t("Belum ada soal yang kamu tandai.")}</div>}
              </Box>
              <div className="grid grid-cols-2 gap-3">
                <Tile value={notes} label={t("Catatan Kurasah")}/>
                <Tile value={muqaranah} label={t("Muqaranah buatanmu")}/>
              </div>
            </div>
          </div>
        </div>

        {/* AI Partner */}
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-3">AI Partner</div>
          {ai === undefined ? (
            <div className="card-glass p-6"><Skeleton lines={3}/></div>
          ) : !ai || ai.sets === 0 ? (
            <div className="card-glass p-6 flex items-center gap-4 flex-wrap">
              <Icon name="sparkles" className="w-5 h-5 text-emerald-300"/>
              <div className="flex-1 min-w-[220px] text-sm text-ink-muted">
                {t("Belum ada materi di AI Partner. Unggah diktat atau rekaman kuliah untuk mulai belajar dengan ringkasan, flashcard, dan soal dari materimu sendiri.")}
              </div>
              <button onClick={() => navigate('/ai-partner')} className="btn btn-primary text-sm px-4 py-2">{t("Buka AI Partner")}</button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <Tile value={ai.sets} label={t("Materi")}/>
                <Tile value={`${ai.mastered}/${ai.cards}`} label={t("Kartu sudah hafal")} accent="text-emerald-300"/>
                <Tile value={ai.due} label={t("Kartu perlu diulang")} accent={ai.due ? 'text-gold-300' : 'text-ink'}/>
                <Tile value={ai.quizAvg == null ? '—' : `${ai.quizAvg}%`} label={t("Rata-rata kuis terbaik")}/>
                <Tile value={ai.essayAvg == null ? '—' : `${ai.essayAvg}/10`} label={t("Rata-rata tahriri")}/>
              </div>
              <div className="grid lg:grid-cols-2 gap-4">
                <Box title={t("Perkembangan nilai tahriri")}>
                  {ai.essays.length > 1
                    ? <LineChart color="#c9a86a" data={ai.essays.map((e, i) => ({ day: e.at?.slice(0, 10), label: `${t('Jawaban {n}', { n: i + 1 })} · ${e.title}`, value: e.skor }))} format={v => `${v}/10`}/>
                    : <div className="text-sm text-ink-muted">{t("Kerjakan minimal 2 latihan tahriri untuk melihat perkembanganmu.")}</div>}
                </Box>
                <Box title={t("Skor kuis terbaik per materi")}>
                  <HBarList items={ai.quizzes.map(q => ({ label: q.title, value: q.pct }))} format={v => `${v}%`}
                    empty={t("Belum ada kuis yang diselesaikan.")}/>
                </Box>
              </div>
              {ai.tokens && (
                <div className="card-glass p-4 flex flex-wrap items-center gap-3">
                  <TokenBadge tokens={ai.tokens}/>
                  <span className="text-xs text-ink-soft">{t("Semua fitur AI memakai token sesuai pemakaiannya. Token tidak hangus.")}</span>
                </div>
              )}
              {ai.limits && Object.keys(ai.limits).length > 0 && (
                <div className="grid lg:grid-cols-2 gap-4">
                  <QuotaBox title={t("Jatah AI hari ini")} used={ai.usageToday} limits={ai.limits}
                    note={ai.unlimitedMonthly
                      ? t("Paket Imtihan: Tanya AI, tutor, pembuatan AI, i'rab, penilaian, dan baca foto bisa kamu pakai sepuasnya. Jatah di atas direset setiap hari pukul 07.00 WIB.")
                      : t("Jatah harian direset setiap hari pukul 07.00 WIB (tengah malam UTC).")}/>
                  {ai.monthlyLimits && (
                    <QuotaBox title={ai.quotaPerSubscription ? t("Jatah AI periode langgananmu") : t("Jatah AI bulan ini")} used={ai.usageMonth || {}} limits={ai.monthlyLimits}
                      note={ai.quotaResetAt
                        ? `${ai.quotaPerSubscription ? t("Berlaku per 30 hari langganan") : t("Berlaku per bulan")} · ${t("jatah baru mulai {date}.", { date: new Date(ai.quotaResetAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) })}`
                        : t("Jatah dihitung per periode langganan.")}/>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

window.StatistikPage = StatistikPage;
window.ProgresBelajarPage = ProgresBelajarPage;
