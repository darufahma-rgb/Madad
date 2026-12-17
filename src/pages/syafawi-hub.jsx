/* Talqeeh — Latihan Syafawi (/syafawi): pintu masuk simulasi syafawi suara dari sidebar.
   Pilih materi AI Partner → halaman materi terbuka di tab Tutor dengan mode panggilan langsung menyala
   (penanda SYAFAWI_CALL_KEY dibaca TutorTab). Menampilkan nilai terakhir tiap materi dari progress.syafawi_reports. */
import React, { useState, useEffect } from 'react';
import { t, uiLang } from '../i18n.js';

export const SYAFAWI_CALL_KEY = 'talqeeh_syafawi_call';

const dateLocale = () => ({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID');
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }); } catch { return ''; } };

const SyafawiHubPage = () => {
  const status = window.useAiStatus ? window.useAiStatus() : { tier: 'none' };
  const [sets, setSets] = useState(null);
  const [err, setErr] = useState('');
  // Khusus member AI Partner berbayar (penanda dari server); server lama tanpa penanda → ikut tier pro.
  const isPro = status?.syafawi ?? status?.tier === 'pro';

  useEffect(() => {
    let live = true;
    window.aiCall?.('list', {}).then(d => {
      if (!live) return;
      if (d?.ok) setSets(Array.isArray(d.data) ? d.data : []);
      else setErr(d?.error || t('Gagal memuat materi.'));
    });
    return () => { live = false; };
  }, []);

  const start = (s) => {
    if (!isPro) { window.openAiUpgrade?.('syafawi'); return; }
    try { sessionStorage.setItem(SYAFAWI_CALL_KEY, String(s.id)); } catch {}
    window.openSetTab?.(s.id, 'tanya', 'tutor');
  };

  return (
    <div className="container-x py-8 md:py-12" data-syafawi-hub>
      <div className="max-w-4xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t('Latihan Syafawi')}</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">{t('Latihan ujian lisan lewat suara')}</h1>
        <p className="text-ink-muted mt-2 max-w-2xl">
          {t('Pilih materi, lalu duktur AI membacakan 5 pertanyaan bahasa Arab dari materi itu. Kamu menjawab dengan suara, dan di akhir dapat laporan nilai: predikat, kelancaran, jawaban ideal, dan ungkapan Arab yang perlu diperbaiki.')}
        </p>

        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          {[['mic', t('Jawab lisan'), t('Tekan mikrofon, jawab seperti di depan duktur.')], ['messageSquare', t('Dinilai langsung'), t('Tiap jawaban dinilai, lalu lanjut ke soal berikutnya.')], ['chart', t('Laporan nilai'), t('Skor ala Azhar, lima aspek, dan kata per menit.')]].map(([icon, title, d]) => (
            <div key={icon} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex gap-3">
              <span className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center bg-gold-500/10 border border-gold-500/25"><Icon name={icon} className="w-4 h-4 text-gold-300"/></span>
              <div><div className="text-sm font-semibold text-ink">{title}</div><div className="text-[13px] text-ink-muted leading-relaxed">{d}</div></div>
            </div>
          ))}
        </div>

        {!isPro && !status?.loading && (
          <div className="mt-6 rounded-2xl border border-gold-500/40 bg-gold-500/10 p-4 flex flex-wrap items-center justify-between gap-3" data-syafawi-locked>
            <span className="text-sm text-ink">{t('Simulasi syafawi suara khusus member AI Partner. Token gratis belum bisa dipakai untuk fitur ini.')}</span>
            <button onClick={() => window.openAiUpgrade?.('syafawi')} className="btn btn-primary text-sm px-4 py-2">{t('Lihat paket')}</button>
          </div>
        )}

        <h2 className="font-display text-xl font-semibold text-ink mt-8 mb-3">{t('Pilih materi')}</h2>
        {err && <p className="text-sm text-rose-300">{err}</p>}
        {!sets && !err && <p className="text-sm text-ink-muted">{t('Memuat materimu…')}</p>}
        {sets && sets.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
            <p className="text-ink-muted mb-4">{t('Belum ada materi. Unggah diktat atau muqarrarmu dulu di AI Partner, lalu kembali ke sini.')}</p>
            <button onClick={() => window.navigate?.('/ai-partner')} className="btn btn-primary text-sm px-5 py-2.5">{t('Unggah materi')}</button>
          </div>
        )}
        {sets && sets.length > 0 && (
          <div className="grid md:grid-cols-2 gap-3">
            {sets.map(s => {
              const last = Array.isArray(s.progress?.syafawi_reports) ? s.progress.syafawi_reports[0] : null;
              return (
                <div key={s.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex items-center gap-3" data-syafawi-set>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink truncate">{s.title}</div>
                    <div className="text-[12px] text-ink-soft mt-0.5">
                      {last ? <>{t('Terakhir:')} <b className="text-gold-300">{last.skor}</b> (<bdi dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{last.taqdir}</bdi>) · <bdi>{fmtDate(last.at)}</bdi></> : t('Belum pernah latihan syafawi')}
                    </div>
                  </div>
                  <button onClick={() => start(s)} className="btn btn-primary text-xs px-3.5 py-2 flex-shrink-0 inline-flex items-center gap-1.5" data-syafawi-start-set>
                    <Icon name="mic" className="w-3.5 h-3.5"/> {t('Mulai')}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

Object.assign(window, { SyafawiHubPage });
