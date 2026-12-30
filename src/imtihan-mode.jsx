/* Mode Imtihan: simpanan rencananya dan kartu ringkas di Beranda (ImtihanModeCard). Halaman lengkapnya
   src/pages/mode-imtihan.jsx; dipisah supaya Beranda tidak ikut mengunduh seluruh halaman itu. */
import React, { useState, useEffect } from 'react';
import { daysBetween } from './imtihan-plan.js';
import { t, uiLang } from './i18n.js';

const LS_KEY = 'talqeeh_imtihan_mode';
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const fmt = (iso, opt = { weekday: 'short', day: 'numeric', month: 'short' }) => { try { return new Date(`${iso}T00:00:00`).toLocaleDateString(({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID'), opt); } catch { return iso; } };
// Warna & ikon tiap jenis tugas (dipakai di kartu tugas, legenda, dan titik kalender).
export const STEP_STYLE = {
  peta:     { icon: 'chart',    color: '#a78bfa', label: t('Peta prioritas') },
  pahami:   { icon: 'bookOpen', color: '#60a5fa', label: t('Pahami') },
  hafal:    { icon: 'layers',   color: '#e8c46a', label: t('Hafalkan') },
  uji:      { icon: 'target',   color: '#f472b6', label: t('Uji diri') },
  simulasi: { icon: 'pen',      color: '#34d399', label: t('Simulasi') },
  murajaah: { icon: 'refresh',  color: '#fb7185', label: t("Muraja'ah H-1") },
  ringan:   { icon: 'refresh',  color: '#94a3b8', label: t("Muraja'ah ringan") },
};
export const stepStyle = (k) => STEP_STYLE[k] || STEP_STYLE.pahami;
export const GOLD = 'linear-gradient(135deg, rgba(201,168,106,0.16), rgba(16,185,129,0.07) 60%, rgba(11,14,12,0))';

export const readImtihanMode = () => {
  let local = null, prof = null;
  try { local = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch {}
  try { prof = window.getProfile?.()?.imtihanMode || null; } catch {}
  if (!local) return prof; if (!prof) return local;
  return String(prof.updatedAt || '') > String(local.updatedAt || '') ? prof : local;
};
export const writeImtihanMode = (m) => {
  const v = m ? { ...m, updatedAt: new Date().toISOString() } : null;
  try { v ? localStorage.setItem(LS_KEY, JSON.stringify(v)) : localStorage.removeItem(LS_KEY); } catch {}
  try { const p = window.getProfile?.(); if (p) window.saveProfile?.({ ...p, imtihanMode: v }); } catch {}
  window.dispatchEvent(new Event('talqeeh:imtihan-mode'));
  return v;
};
export const useImtihanMode = () => {
  const [m, setM] = useState(readImtihanMode);
  useEffect(() => {
    const on = () => setM(readImtihanMode());
    window.addEventListener('talqeeh:imtihan-mode', on); window.addEventListener('storage', on);
    return () => { window.removeEventListener('talqeeh:imtihan-mode', on); window.removeEventListener('storage', on); };
  }, []);
  return [m, (v) => setM(writeImtihanMode(v))];
};

// Membuka fitur yang pas untuk satu tugas.
export const openImtihanTask = (task, exam) => {
  const set = exam?.setId, open = (step, sub) => window.openSetTab?.(set, step, sub);
  if (exam?.bankMaddah) { try { localStorage.setItem('talqeeh_pola_maddah', exam.bankMaddah); } catch {} }
  const noSet = (path) => { window.navigate?.(path); };
  switch (task.step) {
    case 'peta': return set ? open('uji', 'pola') : noSet('/pola-soal');
    case 'pahami': return set ? open('pahami', 'talkhis') : noSet('/ai-partner');
    case 'hafal': return set ? open('hafalkan', 'cards') : noSet('/ai-partner');
    case 'uji': return set ? open('uji', 'quiz') : noSet('/ai-partner');
    case 'simulasi': return task.kind === 'syafawi' ? noSet('/syafawi') : noSet('/tahriri');
    // Semua soal maddah itu, yang lemah didahulukan (pages/murajaah.jsx).
    case 'murajaah': case 'ringan': return noSet(set ? `/murajaah?set=${encodeURIComponent(set)}` : '/murajaah');
    default: return noSet('/ai-partner');
  }
};

export const Ring = ({ pct, size = 64, stroke = 6, color = '#3ecf8e', children }) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke}/>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, pct)) / 100)} style={{ transition: 'stroke-dashoffset .6s ease' }}/>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
};

/* Kartu ringkas di Beranda: tugas hari ini (atau ajakan mengaktifkan Mode Imtihan). */
export const ImtihanModeCard = () => {
  const [m, save] = useImtihanMode();
  const today = todayIso();
  if (!m) return (
    <div className="container-x mb-6">
      <button onClick={() => window.navigate?.('/mode-imtihan')} className="w-full text-left relative overflow-hidden rounded-2xl border border-gold-500/35 p-4 md:p-5 flex items-center gap-4 hover:-translate-y-0.5 transition" style={{ background: GOLD }} data-im-card-cta>
        <span className="w-12 h-12 rounded-2xl bg-gold-500/20 border border-gold-400/40 flex items-center justify-center shrink-0"><Icon name="calendar" className="w-6 h-6" style={{ stroke: '#f3d98b' }}/></span>
        <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold text-ink">{t('Aktifkan Mode Imtihan')}</div><div className="text-[12.5px] text-ink-muted leading-snug mt-0.5">{t('Foto jadwal imtihanmu, Talqeeh susun tugas harian sampai hari H.')}</div></div>
        <Icon name="arrowRight" className="w-5 h-5 shrink-0" style={{ stroke: '#e8c46a' }}/>
      </button>
    </div>
  );
  const upcoming = m.exams.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) return null;
  const next = upcoming[0], done = m.done || {};
  const todays = m.tasks.filter(t => t.date === today);
  const left = todays.filter(t => !done[t.id]);
  const examById = Object.fromEntries(m.exams.map(e => [e.id, e]));
  const pct = todays.length ? Math.round(((todays.length - left.length) / todays.length) * 100) : 0;
  return (
    <div className="container-x mb-6">
      <div className="rounded-2xl border border-gold-500/30 p-4 md:p-5" style={{ background: GOLD }} data-im-card>
        <div className="flex items-center gap-3.5">
          <Ring pct={pct} size={56} stroke={5} color="#3ecf8e"><span className="text-[12px] font-bold text-ink tabular-nums">{todays.length - left.length}/{todays.length || 0}</span></Ring>
          <div className="min-w-0 flex-1">
            <div className="text-[10.5px] uppercase tracking-[0.2em] text-gold-300">{t('Mode Imtihan · hari ini')}</div>
            <div className="text-[14px] text-ink mt-0.5"><b className="font-display text-xl tabular-nums">H-{daysBetween(today, next.date)}</b> {t('menuju')} <b dir="auto">{next.maddah}</b></div>
          </div>
          <button onClick={() => window.navigate?.('/mode-imtihan')} aria-label={t('Lihat rencana')} className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center shrink-0 hover:bg-white/5"><Icon name="arrowRight" className="w-4 h-4" style={{ stroke: '#e8c46a' }}/></button>
        </div>
        {m.start > today ? <p className="text-[12.5px] text-ink-muted mt-3">{t('Rencana mulai {date}. Unggah materinya dulu, yuk.', { date: fmt(m.start, { day: 'numeric', month: 'long' }) })}</p>
          : todays.length === 0 ? <p className="text-[12.5px] text-ink-muted mt-3">{t('Tidak ada tugas hari ini.')}</p>
          : left.length === 0 ? <p className="text-[13px] text-emerald-300 mt-3 font-medium">✓ {t('Semua tugas hari ini selesai. Barakallahu fiik!')}</p>
          : (
            <div className="mt-3.5 space-y-2">
              {left.slice(0, 3).map(task => {
                const st = stepStyle(task.step);
                return (
                  <div key={task.id} className="flex items-center gap-2.5 rounded-xl bg-black/25 border border-white/[0.07] px-3 py-2">
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${st.color}22` }}><Icon name={st.icon} className="w-3.5 h-3.5" style={{ stroke: st.color }}/></span>
                    <button onClick={() => openImtihanTask(task, examById[task.examId])} className="text-left min-w-0 flex-1">
                      <div className="text-[13.5px] text-ink truncate"><bdi>{task.maddah}</bdi></div>
                      <div className="text-[11px]" style={{ color: st.color }}>{t(task.title)} · ±{t('{n} mnt', { n: task.minutes })}</div>
                    </button>
                    <button onClick={() => save({ ...m, done: { ...done, [task.id]: true } })} aria-label={t('Tandai selesai')} className="w-6 h-6 shrink-0 rounded-full border-2 border-white/25 hover:border-emerald-300"/>
                  </div>
                );
              })}
            </div>
          )}
      </div>
    </div>
  );
};

Object.assign(window, { ImtihanModeCard, readImtihanMode, openImtihanTask });
