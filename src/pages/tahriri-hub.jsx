/* Talqeeh — Simulasi Tahriri (/tahriri): pintu masuk simulasi ujian tulis dari sidebar.
   Dua pilihan sumber soal: dari materi AI Partner milikmu, atau dari Bank Soal imtihan. Setelah memilih, simulasinya
   (pages/tahriri-sim.jsx) dibuka langsung di halaman ini. Menampilkan nilai simulasi terakhir tiap materi
   (progress.tahriri_reports) dan ujian yang belum selesai. */
import React, { useState, useEffect } from 'react';
import TahririSim from './tahriri-sim.jsx';
import { t, uiLang } from '../i18n.js';

const DRAFT_KEY = 'talqeeh_tahriri_sim';
const dateLocale = () => ({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID');
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }); } catch { return ''; } };
const hasDraft = () => { try { return !!JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')?.questions?.length; } catch { return false; } };

const TahririHubPage = () => {
  const status = window.useAiStatus ? window.useAiStatus() : { tier: 'none' };
  const isPro = status?.tier === 'pro';
  const [open, setOpen] = useState(null);      // null | 'materi' | 'bank' | 'resume'
  const [sets, setSets] = useState(null);
  const [draft, setDraft] = useState(hasDraft());

  useEffect(() => {
    let live = true;
    window.aiCall?.('list', {}).then(d => { if (live) setSets(d?.ok && Array.isArray(d.data) ? d.data : []); });
    return () => { live = false; };
  }, []);

  const start = (source) => {
    if (!isPro) { window.openAiUpgrade?.('tahriri'); return; }
    setOpen(source);
  };
  const recent = (sets || []).map(s => ({ s, last: Array.isArray(s.progress?.tahriri_reports) ? s.progress.tahriri_reports[0] : null })).filter(x => x.last).slice(0, 6);

  return (
    <div className="container-x py-8 md:py-12" data-tahriri-hub>
      <div className="max-w-4xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t('Simulasi Tahriri')}</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">{t('Latihan ujian tulis seperti di kertas ujian')}</h1>
        <p className="text-ink-muted mt-2 max-w-2xl">
          {t('Kerjakan 3–5 soal dengan timer, lalu kumpulkan. Duktur AI menilai tiap jawabanmu dan kamu dapat laporan: nilai ala Azhar, lima aspek, jawaban model, dan koreksi bahasa Arab.')}
        </p>

        {!isPro && !status?.loading && (
          <div className="mt-6 rounded-2xl border border-gold-500/40 bg-gold-500/10 p-4 flex flex-wrap items-center justify-between gap-3" data-tahriri-locked>
            <span className="text-sm text-ink">{t('Simulasi tahriri khusus member AI Partner.')}</span>
            <button onClick={() => window.openAiUpgrade?.('tahriri')} className="btn btn-primary text-sm px-4 py-2">{t('Lihat paket')}</button>
          </div>
        )}

        {draft && (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-ink">{t('Ada ujian yang belum selesai di perangkat ini.')}</span>
            <button onClick={() => start('resume')} className="btn btn-primary text-sm px-4 py-2" data-tahriri-hub-resume>{t('Lanjutkan ujian')}</button>
          </div>
        )}

        <h2 className="font-display text-xl font-semibold text-ink mt-8 mb-3">{t('Pilih sumber soal')}</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            ['materi', 'bookOpen', t('Dari materimu'), t('Soal tahriri yang AI susun dari muqarrar yang kamu unggah di AI Partner. Yang belum pernah kamu kerjakan atau nilainya rendah diutamakan.'), t('Pilih materi')],
            ['bank', 'clipboard', t('Dari Bank Soal'), t('Soal imtihan tahun-tahun lalu per mata kuliah. Dinilai dengan jawaban resmi bank soal bila ada; yang kamu tandai "masih bingung" diutamakan.'), t('Pilih mata kuliah')],
          ].map(([id, icon, title, desc, cta]) => (
            <div key={id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex flex-col" data-source-card={id}>
              <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-gold-500/10 border border-gold-500/25"><Icon name={icon} className="w-5 h-5" style={{ stroke: '#e8c46a' }}/></span>
              <div className="text-base font-semibold text-ink mt-3">{title}</div>
              <p className="text-[13.5px] text-ink-muted leading-relaxed mt-1 flex-1">{desc}</p>
              <button onClick={() => start(id)} className="btn btn-primary text-sm px-5 py-2.5 mt-4 self-start" data-start-source={id}>{cta}</button>
            </div>
          ))}
        </div>

        {recent.length > 0 && (
          <>
            <h2 className="font-display text-xl font-semibold text-ink mt-8 mb-3">{t('Nilai terakhir')}</h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {recent.map(({ s, last }) => (
                <div key={s.id} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 flex items-center gap-3">
                  <span className="text-lg font-bold tabular-nums" style={{ color: last.skor >= 75 ? '#3ecf8e' : last.skor >= 50 ? '#e8c46a' : '#f87171' }}>{last.skor}</span>
                  <div className="min-w-0 flex-1"><div className="text-sm text-ink truncate"><bdi>{s.title}</bdi></div><div className="text-[11px] text-ink-soft"><span style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{last.taqdir}</span> · {fmtDate(last.at)}</div></div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {open && <TahririSim initialSource={open === 'resume' ? undefined : open} autoResume={open === 'resume'} onClose={() => { setOpen(null); setDraft(hasDraft()); }}/>}
    </div>
  );
};

Object.assign(window, { TahririHubPage });
export default TahririHubPage;
