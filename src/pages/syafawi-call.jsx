/* Talqeeh — Simulasi syafawi mode panggilan (seperti latihan bicara Stimuler, untuk ujian lisan Al-Azhar).
   Layar penuh seperti telepon: duktur AI membacakan pertanyaan Arab, mahasiswa menjawab lisan, jawaban diubah jadi teks lalu
   terkirim otomatis (bisa direkam ulang), 5 pertanyaan per sesi, lalu laporan skor (api action 'syafawi-report'):
   nilai gaya Azhar, lima aspek, kecepatan bicara, catatan & jawaban ideal tiap soal, dan perbaikan ungkapan Arab.
   Memakai percakapan syafawi yang sama dengan tab Tutor (set.chat mode 'syafawi'). */
import { ShareScoreButton } from '../score-card.jsx';
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { parseDuktur } from '../syafawi-parse.js';
import DukturMascot from '../duktur-mascot.jsx';
import { t } from '../i18n.js';
import { AiInline } from '../components/AiRichText.jsx';
import { plainAi } from '../components/aiMarkdown.js';

/* Suara duktur dari server (api action 'speak', model TTS lewat OpenRouter) supaya terdengar juga di perangkat tanpa suara
   Arab bawaan. Satu elemen <audio> dipakai ulang dan "dibuka" saat pengguna menekan Mulai (aturan autoplay browser HP).
   Gagal → suara bawaan browser (bila ada). Audio per teks disimpan supaya "Dengar lagi" tidak memanggil server lagi. */
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const useDukturVoice = (aiCall, speech) => {
  const audio = useRef(null);
  const cache = useRef(new Map());
  const seq = useRef(0);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const el = () => {
    if (!audio.current && typeof Audio !== 'undefined') {
      const a = new Audio();
      a.onplaying = () => setSpeaking(true);
      a.onended = a.onpause = a.onerror = () => setSpeaking(false);
      audio.current = a;
    }
    return audio.current;
  };
  const unlock = () => {
    const a = el();
    if (a) { a.src = SILENT_WAV; a.play().catch(() => {}); }
    if (speech.available) speech.unlock();
  };
  const stop = () => { seq.current += 1; setLoading(false); try { audio.current?.pause(); } catch {} speech.stop(); setSpeaking(false); };
  const speak = async (text) => {
    if (!text) return;
    stop();
    const my = ++seq.current;
    let src = cache.current.get(text);
    if (!src) {
      setLoading(true);
      // Suara tidak boleh menahan layar: lewat 12 detik, lanjut tanpa suara server (suara browser bila ada).
      const d = await Promise.race([aiCall('speak', { text, purpose: 'syafawi' }).catch(() => null), new Promise(r => setTimeout(() => r(null), 12000))]);
      if (my !== seq.current) return;
      setLoading(false);
      if (d?.ok && d.audio_base64) { src = `data:${d.mime || 'audio/mpeg'};base64,${d.audio_base64}`; cache.current.set(text, src); }
      else if (d?.detail) console.warn('[syafawi-voice]', d.detail);
    }
    if (my !== seq.current) return;
    const a = el();
    if (src && a) {
      a.src = src;
      try { await a.play(); return; } catch (e) { console.warn('[syafawi-voice] play', e?.message); }
    }
    if (speech.available) speech.speak(text);
  };
  return { speak, stop, unlock, loading, speaking: speaking || !!speech.speaking };
};

const MAX_SEC = 60;   // batas satu rekaman jawaban: sama dengan batas transkrip (60 detik audio)
const AUTO_SEND_SEC = 4;
const ARABIC_RE = /[؀-ۿ]/;
const START_MSG = 'Mulai simulasi syafawi. Silakan ajukan pertanyaan pertama.';

// Pesan galat dengan langkahnya dan detail teknis dari server (kode/alasan), supaya kendala bisa dilacak.
const errText = (step, d, fallback) => {
  const msg = (d && (d.message || d.error)) || fallback;
  const detail = d && d.detail && d.detail !== msg ? ` · ${String(d.detail).slice(0, 160)}` : '';
  const code = d && d.httpStatus && d.httpStatus !== 200 ? ` · ${t('kode {n}', { n: d.httpStatus })}` : '';
  return `[${step}] ${msg}${code}${detail}`;
};

const wordsOf = (txt) => String(txt || '').trim().split(/\s+/).filter(Boolean).length;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* Penilaian duktur kadang berisi tabel markdown atau garis pemisah, padahal layar ini menampilkan teks biasa (muncul
   mentah: "|-----|", "• --"). Tabel diubah jadi poin ("• Makna — Al-Mujmal: …; Az-Zahir: …"), garis pemisah dibuang. */
const feedbackLines = (raw) => {
  const rows = String(raw || '').replace(/[*_`#>]/g, '').split('\n').map(l => l.trim());
  const out = [];
  let header = null;
  for (const l of rows) {
    if (!l || /^[\s|:\-—–•]+$/.test(l)) { if (!l) header = null; continue; }
    if (l.startsWith('|')) {
      const cells = l.split('|').map(c => c.trim()).filter(Boolean);
      if (!header) { header = cells; continue; }
      const [label, ...rest] = cells;
      out.push(`• ${label}${rest.length ? ' — ' : ''}${rest.map((c, i) => (header[i + 1] ? `${header[i + 1]}: ${c}` : c)).join(' · ')}`);
      continue;
    }
    header = null;
    out.push(l.replace(/^[-•]\s*/, '• ').replace(/^•\s*$/, ''));
  }
  return out.filter(Boolean);
};

const ASPEK = [['pemahaman', t('Pemahaman')], ['kelengkapan', t('Kelengkapan')], ['istilah', t('Istilah')], ['bahasa_arab', t('Bahasa Arab')], ['kelancaran', t('Kelancaran')]];

const SyafawiReport = ({ report, onAgain, onClose, title }) => {
  const [open, setOpen] = useState(0);
  const color = report.skor >= 75 ? '#3ecf8e' : report.skor >= 50 ? '#e8c46a' : '#f87171';
  return (
    <div className="w-full max-w-2xl mx-auto" data-syafawi-report>
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.22em] text-gold-400">{t('Laporan simulasi syafawi')}</div>
        <div className="relative w-40 h-40 mx-auto mt-4">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(report.skor / 100) * 327} 327`}/>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-display text-5xl font-bold text-ink tabular-nums">{report.skor}</div>
            <div className="text-xl text-gold-300" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{report.taqdir}</div>
          </div>
        </div>
        {report.ringkasan && <p className="text-sm text-ink-muted mt-3 max-w-md mx-auto"><AiInline text={report.ringkasan}/></p>}
        <div className="mt-4 flex justify-center"><ShareScoreButton kind="syafawi" report={report} title={report.title || title} aspek={[['pemahaman', t('Paham')], ['kelengkapan', t('Lengkap')], ['istilah', t('Istilah')], ['bahasa_arab', t('B. Arab')], ['kelancaran', t('Lancar')]].map(([k, l]) => [l, report.aspek?.[k] ?? 0])}/></div>
        <div className="flex justify-center gap-2 mt-3 text-xs text-ink-soft flex-wrap">
          <span className="rounded-full border border-white/10 px-2.5 py-1">{t('{n} pertanyaan', { n: report.questions })}</span>
          <span className="rounded-full border border-white/10 px-2.5 py-1">{t('{time} bicara', { time: mmss(report.seconds || 0) })}</span>
          {report.wpm != null && <span className="rounded-full border border-white/10 px-2.5 py-1">{t('{n} kata/menit', { n: report.wpm })}</span>}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5">
        {ASPEK.map(([k, label]) => (
          <div key={k} className="flex items-center gap-3" data-aspek={k}>
            <span className="w-28 text-sm text-ink-muted flex-shrink-0">{label}</span>
            <div className="flex-1 h-2.5 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${report.aspek[k] * 10}%`, background: report.aspek[k] >= 7 ? '#3ecf8e' : report.aspek[k] >= 5 ? '#e8c46a' : '#f87171' }}/></div>
            <span className="w-10 text-right text-sm font-semibold text-ink tabular-nums">{report.aspek[k]}/10</span>
          </div>
        ))}
      </div>

      <div className="mt-5 space-y-2">
        <div className="text-sm font-semibold text-ink">{t('Tiap pertanyaan')}</div>
        {report.per_soal.map((s, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03]">
            <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
              <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0" style={{ background: s.skor >= 7 ? 'rgba(62,207,142,0.18)' : s.skor >= 5 ? 'rgba(232,196,106,0.18)' : 'rgba(248,113,113,0.18)', color: s.skor >= 7 ? '#3ecf8e' : s.skor >= 5 ? '#e8c46a' : '#f87171' }}>{s.skor}</span>
              <span dir="rtl" className="flex-1 text-ink text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>{s.soal}</span>
            </button>
            {open === i && (
              <div className="px-4 pb-4 space-y-2 text-sm">
                {s.catatan && <p className="text-ink-muted"><AiInline text={s.catatan}/></p>}
                {s.jawaban_ideal && (
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2">
                    <div className="text-[11px] text-emerald-300 mb-1">{t('Jawaban ideal')}</div>
                    <div dir="rtl" className="text-ink text-right leading-loose" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17, whiteSpace: 'pre-line' }}>{plainAi(s.jawaban_ideal)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {report.perbaikan?.length > 0 && (
        <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4">
          <div className="text-sm font-semibold text-ink mb-2">{t('Perbaiki ungkapan Arab')}</div>
          <div className="space-y-2">
            {report.perbaikan.map((p, i) => (
              <div key={i} className="text-sm">
                <div dir="rtl" className="flex flex-wrap justify-end items-center gap-2" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>
                  <span className="line-through text-rose-300/80">{p.salah}</span><span className="text-ink-soft">←</span><span className="text-emerald-300">{p.benar}</span>
                </div>
                {p.alasan && <div className="text-xs text-ink-muted mt-0.5"><AiInline text={p.alasan}/></div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3 mt-5">
        {[[t('Kekuatan'), report.kekuatan, 'text-emerald-300'], [t('Saran muraja\'ah'), report.saran, 'text-gold-300']].map(([label, list, c]) => list?.length > 0 && (
          <div key={c} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className={`text-sm font-semibold mb-1.5 ${c}`}>{label}</div>
            <ul className="space-y-1 text-sm text-ink-muted list-disc pl-4">{list.map((x, i) => <li key={i}><AiInline text={x}/></li>)}</ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-3 mt-6">
        <button onClick={onAgain} className="btn btn-primary px-6 py-2.5 text-sm" data-syafawi-again>{t('Latihan lagi')}</button>
        <button onClick={onClose} className="btn btn-ghost px-6 py-2.5 text-sm">{t('Selesai')}</button>
      </div>
    </div>
  );
};

/* deps: fungsi dari tab Tutor (supaya memakai sumber yang sama): aiCall, aiStream, speech, makeRecorder, toWav. */
const SyafawiCall = ({ set, setSet, onClose, deps }) => {
  const { aiCall, aiStream, speech, useRecorder, toWav } = deps;
  const [phase, setPhase] = useState('intro');   // intro | asking | turn | recording | processing | review | grading | report | error
  const [cur, setCur] = useState(null);
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(null);  // { text, sec }
  const [countdown, setCountdown] = useState(AUTO_SEND_SEC);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState('');
  const [secs, setSecs] = useState(0);
  const startedAt = useRef(0);
  const voice = useDukturVoice(aiCall, speech);
  const turnsRef = useRef([]);
  turnsRef.current = turns;

  const recorder = useRecorder({
    maxSeconds: MAX_SEC,
    onError: (m) => { setErr(m); setPhase('turn'); },
    onDone: async (blob) => {
      const sec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      setPhase('processing');
      try {
        const wav = await toWav(blob);
        if (wav.silent) { setErr(t('Suaramu tidak terdengar. Coba lagi lebih dekat ke mikrofon.')); setPhase('turn'); return; }
        const d = await aiCall('transcribe', { audio_base64: wav.base64, purpose: 'syafawi', question: cur?.q || '' });
        if (!d.ok) { setErr(errText(t('Transkrip suara'), d, t('Gagal mengubah suara jadi teks.'))); setPhase('turn'); return; }
        if (!d.teks) { setErr(t('Ucapanmu belum tertangkap. Coba rekam lagi lebih dekat ke mikrofon.')); setPhase('turn'); return; }
        setPending({ text: d.teks, sec }); setCountdown(AUTO_SEND_SEC); setPhase('review');
      } catch (e) { setErr(e.message || t('Gagal memproses rekaman.')); setPhase('turn'); }
    },
  });

  useEffect(() => () => voice.stop(), []);
  // Hitung detik saat merekam.
  useEffect(() => {
    if (phase !== 'recording') return undefined;
    const iv = setInterval(() => setSecs(Math.floor((Date.now() - startedAt.current) / 1000)), 250);
    return () => clearInterval(iv);
  }, [phase]);
  // Kirim otomatis beberapa detik setelah transkrip muncul (seperti percakapan telepon), kecuali dibatalkan.
  useEffect(() => {
    if (phase !== 'review') return undefined;
    if (countdown <= 0) { sendAnswer(); return undefined; }
    const tm = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(tm);
  }, [phase, countdown]);

  const ask = async (message) => {
    setErr(''); setPhase('asking');
    setSet(s => ({ ...s, chat: [...(s.chat || []), { role: 'user', content: message, mode: 'syafawi' }] }));
    const data = await aiStream('chat', { set_id: set.id, message, mode: 'syafawi' }, () => {});
    if (!data.ok) {
      setSet(s => ({ ...s, chat: (s.chat || []).slice(0, -1) }));
      setErr(errText(t('Duktur'), data, t('Duktur belum bisa menjawab. Coba lagi.'))); setPhase('error'); return null;
    }
    setSet(s => ({ ...s, chat: [...(s.chat || []), { role: 'assistant', content: data.reply, mode: 'syafawi', model: data.model }] }));
    const p = parseDuktur(data.reply);
    setCur(p);
    if (p.final) { finish(); return p; }
    // Balasan tanpa soal yang terbaca (format di luar dugaan): jangan menutup layar diam-diam, tampilkan kendala + cuplikan balasan.
    if (!p.q) {
      console.warn('[syafawi] soal tidak terbaca dari balasan duktur:', String(data.reply || '').slice(0, 400));
      setErr(`[${t('Duktur')}] ${t('Soal dari duktur belum terbaca. Ketuk "Coba lagi".')}${data.reply ? ` · ${t('balasan:')} "${String(data.reply).replace(/\s+/g, ' ').slice(0, 140)}…"` : ''}`);
      setPhase('error');
      return null;
    }
    setPhase('turn');
    voice.speak(p.q);
    return p;
  };

  const begin = async () => {
    voice.unlock(); // dalam ketukan pengguna: membuka izin putar audio untuk pertanyaan berikutnya
    // Sesi baru: percakapan syafawi lama dikosongkan supaya duktur mulai dari pertanyaan 1.
    try { await aiCall('clear-chat', { set_id: set.id, mode: 'syafawi' }); } catch {}
    setSet(s => ({ ...s, chat: (s.chat || []).filter(m => (m.mode || 'tutor') !== 'syafawi') }));
    setTurns([]); setReport(null);
    ask(START_MSG);
  };
  const startRec = () => { setErr(''); voice.stop(); startedAt.current = Date.now(); setSecs(0); setPhase('recording'); recorder.start(); };
  const stopRec = () => recorder.stop();
  const sendAnswer = async () => {
    if (!pending) return;
    const text = pending.text.trim();
    const turn = { q: cur?.q || '', a: text, sec: pending.sec, words: wordsOf(text) };
    const next = [...turnsRef.current, turn];
    setTurns(next); setPending(null);
    const p = await ask(text);
    if (p && !p.final && next.length >= 5) finish(next);
  };
  const finish = async (list = turnsRef.current) => {
    voice.stop();
    if (!list.length) { onClose(); return; }
    setPhase('grading');
    const d = await aiCall('syafawi-report', { set_id: set.id, turns: list });
    if (!d.ok) { setErr(errText(t('Laporan'), d, t('Gagal membuat laporan. Coba lagi.'))); setPhase('error'); return; }
    setReport(d.report); setPhase('report');
    window.refreshAiStatus?.();
  };

  const n = cur?.num || turns.length + 1;
  const speaking = voice.speaking;
  const close = () => { voice.stop(); recorder.stop(); onClose(); };

  const inCall = ['turn', 'recording', 'processing', 'review', 'asking'].includes(phase);
  const statusText = {
    intro: t('Duktur AI siap menguji'),
    asking: t('Duktur sedang berpikir…'),
    turn: speaking ? t('Duktur sedang bertanya…') : voice.loading ? t('Duktur bersiap bicara…') : t('Giliranmu menjawab'),
    recording: t('Mendengarkan jawabanmu…'),
    processing: t('Mengubah suaramu jadi teks…'),
    review: t('Periksa jawabanmu'),
    grading: t('Duktur menyusun laporan nilaimu…'),
    error: t('Ada kendala'),
  }[phase] || '';
  const showMic = ['turn', 'recording'].includes(phase);
  const showEnd = turns.length > 0 && !['grading', 'report'].includes(phase);

  /* Tata letak seperti layar telepon: kepala & tombol bawah tetap, isi di tengah yang bergulir. Di HP, tombol mikrofon
     selalu terlihat tanpa menggulir; maskot mengecil saat soal tampil supaya soal & jawaban muat di layar. */
  return createPortal(
    <div className="fixed inset-0 z-[130] flex flex-col" style={{ height: '100dvh', background: 'radial-gradient(900px 600px at 50% 0%, rgba(62,207,142,0.12), transparent 60%), #0b0e0c' }} data-syafawi-call>
      {/* Kepala */}
      <div className="shrink-0 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 md:pt-6">
        <div className="flex items-center justify-between gap-3 max-w-2xl w-full mx-auto">
          <div className="min-w-0">
            <div className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-gold-400">{t('Simulasi syafawi · suara')}</div>
            <div className="text-sm text-ink truncate"><bdi>{set.title}</bdi></div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {inCall && <span className="text-xs text-ink-muted tabular-nums rounded-full border border-white/10 px-2.5 py-1" data-syafawi-count>{t('Soal {n}/{total}', { n: Math.min(n, 5), total: 5 })}</span>}
            <button onClick={close} aria-label={t('Tutup')} className="w-9 h-9 md:w-10 md:h-10 rounded-full border border-white/10 text-ink-muted hover:text-ink">✕</button>
          </div>
        </div>
      </div>

      {/* Isi */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4" data-syafawi-body>
        {phase === 'report' && report ? (
          <div className="pt-4 pb-[max(24px,env(safe-area-inset-bottom))] md:py-6"><SyafawiReport title={set?.title} report={report} onAgain={begin} onClose={close}/></div>
        ) : (
          <div className={`min-h-full flex flex-col items-center text-center max-w-2xl w-full mx-auto ${inCall ? 'justify-start pt-2 pb-4 md:justify-center md:py-6' : 'justify-center py-6'}`}>
            {/* Duktur: di HP saat soal tampil, maskot kecil di samping status */}
            <div className={inCall ? 'flex items-center gap-3 self-stretch md:flex-col md:self-auto md:gap-0' : 'flex flex-col items-center'}>
              <div className={inCall ? 'md:hidden' : 'hidden'}>
                <DukturMascot speaking={speaking} thinking={phase === 'asking' || voice.loading} listening={phase === 'recording'} size={64}/>
              </div>
              <div className={inCall ? 'hidden md:block' : ''}>
                <DukturMascot speaking={speaking} thinking={phase === 'asking' || phase === 'grading' || voice.loading} listening={phase === 'recording'} size={inCall ? 150 : 140}/>
              </div>
              <div className={`text-sm text-ink-muted ${inCall ? 'text-left md:text-center md:mt-3' : 'mt-3'}`} data-syafawi-phase={phase}>
                {statusText}
                {['asking', 'processing'].includes(phase) && (
                  <AiProgress compact kind={phase === 'asking' ? 'duktur' : 'transcribe'} className="mt-2 w-full max-w-[300px] md:mx-auto"/>
                )}
                {inCall && phase === 'turn' && cur?.q && (
                  <button onClick={() => voice.speak(cur.q)} disabled={voice.loading} className="block md:inline md:ml-2 text-xs text-gold-300 hover:text-gold-200 disabled:opacity-50 mt-0.5" data-syafawi-replay>{voice.loading ? t('Menyiapkan suara…') : `🔊 ${t('Dengar lagi')}`}</button>
                )}
              </div>
            </div>

            {phase === 'intro' && (
              <div className="mt-6 max-w-md">
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t('Latihan syafawi lewat suara')}</h2>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{t('Duktur membacakan 5 pertanyaan bahasa Arab dari materimu. Jawab dengan suara, seperti ujian lisan sungguhan. Di akhir kamu dapat laporan: nilai, kelancaran, jawaban ideal, dan ungkapan Arab yang perlu diperbaiki.')}</p>
                {!recorder.supported && <p className="text-xs text-rose-300 mt-3">{t('Browser ini belum bisa merekam suara. Coba Chrome atau Safari terbaru.')}</p>}
                <button onClick={begin} disabled={!recorder.supported} className="btn btn-primary w-full sm:w-auto px-7 py-3.5 text-sm mt-5 disabled:opacity-50" data-syafawi-start>📞 {t('Mulai panggilan')}</button>
              </div>
            )}

            {cur && inCall && (
              <div className="mt-3 md:mt-6 w-full">
                {cur.feedback && phase !== 'asking' && <Feedback lines={feedbackLines(cur.feedback)}/>}
                {cur.q && (
                  <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] px-4 py-3.5 md:py-4" data-syafawi-question>
                    <div dir="rtl" className="text-ink leading-[1.9] text-[20px] md:text-[24px]" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{cur.q}</div>
                    {cur.tr && <div className="text-[13px] md:text-sm text-ink-muted mt-1.5 leading-relaxed">{cur.tr}</div>}
                  </div>
                )}
              </div>
            )}

            {phase === 'review' && pending && (
              <div className="mt-3 w-full rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] px-4 py-3.5 text-left" data-syafawi-review>
                <div className="text-[11px] uppercase tracking-wider text-emerald-300/80 mb-1">{t('Jawabanmu')}</div>
                <div dir="auto" className="text-ink leading-relaxed" style={{ fontFamily: ARABIC_RE.test(pending.text) ? '"Noto Naskh Arabic", serif' : undefined, fontSize: ARABIC_RE.test(pending.text) ? 18 : 15 }}>{pending.text}</div>
              </div>
            )}

            {phase === 'grading' && <AiProgress kind="report" label={t('Laporan syafawimu sedang dibuat')} className="mt-4 w-full max-w-sm"/>}
            {err && <p className="text-sm text-rose-300 mt-4" role="alert">{err}</p>}
            {phase === 'error' && <button onClick={() => (turns.length ? finish() : begin())} className="btn btn-primary px-5 py-2.5 text-sm mt-3">{turns.length ? t('Coba buat laporan lagi') : t('Coba lagi')}</button>}
          </div>
        )}
      </div>

      {/* Tombol bawah: selalu terlihat */}
      {(showMic || (phase === 'review' && pending) || showEnd) && (
        <div className="shrink-0 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur" style={{ borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(11,14,12,0.92)" }} data-syafawi-footer>
          <div className="max-w-2xl mx-auto flex flex-col items-center">
            {phase === 'review' && pending && (
              <div className="w-full">
                <div className="flex gap-2">
                  <button onClick={() => { setPending(null); setPhase('turn'); }} className="btn btn-ghost flex-1 text-sm py-3" data-syafawi-redo>{t('Rekam ulang')}</button>
                  <button onClick={() => { setCountdown(0); }} className="btn btn-primary flex-[1.4] text-sm py-3">{t('Kirim ({n})', { n: countdown })}</button>
                </div>
                <div className="text-[11px] text-ink-soft text-center mt-2">{t('Terkirim otomatis dalam {n} detik', { n: countdown })}</div>
              </div>
            )}
            {showMic && (
              <>
                <button onClick={phase === 'recording' ? stopRec : startRec} aria-label={phase === 'recording' ? t('Selesai menjawab') : t('Mulai menjawab')} data-syafawi-mic
                  className="relative w-[72px] h-[72px] md:w-24 md:h-24 rounded-full flex items-center justify-center text-2xl md:text-3xl shadow-2xl transition-transform active:scale-95"
                  style={{ background: phase === 'recording' ? '#ef4444' : '#3ecf8e', color: '#0b0e0c' }}>
                  {phase === 'recording' && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(239,68,68,0.35)' }}/>}
                  <span className="relative">{phase === 'recording' ? '■' : '🎙️'}</span>
                </button>
                <div className="text-[13px] md:text-sm text-ink mt-2 tabular-nums">{phase === 'recording' ? `${mmss(secs)} / ${mmss(MAX_SEC)} · ${t('ketuk untuk selesai')}` : t('Ketuk untuk menjawab')}</div>
              </>
            )}
            {showEnd && phase !== 'review' && (
              <button onClick={() => finish()} className="mt-2 text-xs text-ink-soft hover:text-ink underline underline-offset-2">{t('Akhiri dan lihat laporan ({n} jawaban)', { n: turns.length })}</button>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

// Penilaian/salam duktur: dua baris dulu, bisa dibuka (dulu kotak tinggi yang mendorong tombol keluar layar di HP).
const Feedback = ({ lines }) => {
  const [open, setOpen] = useState(false);
  if (!lines.length) return null;
  const long = lines.length > 2 || lines.join(' ').length > 120;
  return (
    <div className="text-left text-xs text-ink-muted rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 mb-3" data-syafawi-feedback>
      <div className={`space-y-1 leading-relaxed ${open ? 'max-h-64 overflow-y-auto' : 'max-h-[2.45rem] overflow-hidden'}`}>
        {lines.map((l, i) => <div key={i} dir="auto" style={{ unicodeBidi: 'plaintext' }}><AiInline text={l}/></div>)}
      </div>
      {long && <button onClick={() => setOpen(o => !o)} className="mt-1 text-[11px] text-gold-300 hover:text-gold-200">{open ? t('Tutup') : t('Selengkapnya')}</button>}
    </div>
  );
};

Object.assign(window, { SyafawiCall, parseDuktur });
export default SyafawiCall;
