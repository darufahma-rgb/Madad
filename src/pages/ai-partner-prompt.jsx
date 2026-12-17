import React, { useState, useEffect, useRef } from 'react';
import AiRichText, { aiTextForCopy } from '../components/AiRichText.jsx';
import ReferenceEvidence, { referenceText } from '../components/ReferenceEvidence.jsx';
import { t, uiLang } from '../i18n.js';

const dateLocale = () => ({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID');
/* Talqeeh — AI Partner: jalankan prompt Talqeeh langsung di sini, tanpa salin-tempel ke AI lain.
   Tombol "Jalankan di Talqeeh" di halaman prompt memanggil runPromptInTalqeeh(); percakapan disimpan di perangkat. */

const PENDING_KEY = 'talqeeh_pending_prompt';
const THREADS_KEY = 'talqeeh_prompt_chats';
const MAX_THREADS  = 30;
const MAX_MESSAGES = 40;
const SEND_TURNS   = 16;
const MAX_INPUT    = 12000;

const readThreads = () => {
  try { const v = JSON.parse(localStorage.getItem(THREADS_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
const writeThreads = (threads) => {
  try { localStorage.setItem(THREADS_KEY, JSON.stringify(threads.slice(0, MAX_THREADS))); } catch {}
};

// Dipanggil dari halaman prompt: simpan prompt, lalu buka halaman ini.
// autoSend: langsung dikirim (dari kotak tanya di beranda AI Partner); threadId: buka percakapan lama.
const runPromptInTalqeeh = (text, { title = '', source = '', autoSend = false, threadId = '' } = {}) => {
  try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ text, title, source, autoSend, threadId })); } catch {}
  navigate('/ai-partner/prompt');
};
const openPromptThread = (threadId) => runPromptInTalqeeh('', { threadId });
/* Bank Soal → "Jawab di AI Partner": soal dikirim langsung ke Tanya AI dan jawabannya mulai ditulis. Yang belum masuk
   diminta masuk dulu (halaman bank soal bisa dibuka tanpa akun). Mengembalikan false bila belum masuk. */
const askAiForSoal = (text, opts = {}) => {
  if (!window.getSession?.()) { window.dispatchEvent(new CustomEvent('talqeeh:open-login')); return false; }
  runPromptInTalqeeh(text, { source: 'Bank Soal', ...opts, autoSend: true });
  return true;
};
// Hapus percakapan dari perangkat ini (dipakai halaman Tanya AI dan kartu "Percakapan terakhir").
const deletePromptThread = (threadId) => {
  const next = readThreads().filter(th => th.id !== threadId);
  writeThreads(next);
  return next;
};

const takePending = () => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

// Tombol yang dipasang di samping "Salin Prompt". getText boleh fungsi supaya prompt dibaca saat diklik.
// autoSend: langsung dikirim ke AI (dipakai Bank Soal: "minta jawaban"); tanpa itu, prompt dimuat di kotak ketik untuk diedit dulu.
const RunInTalqeehButton = ({ getText, title, source, className = 'btn-ghost text-xs px-4 py-2.5', label = t('Jalankan di Talqeeh'), autoSend = false }) => (
  <button
    onClick={() => (autoSend ? askAiForSoal : runPromptInTalqeeh)(typeof getText === 'function' ? getText() : getText, { title, source, autoSend })}
    className={`${className} inline-flex items-center gap-1.5`}
    style={{ minHeight: 40, borderColor: 'rgba(62,207,142,0.35)', color: 'var(--a-green, #a7f3d0)' }}>
    <Icon name="sparkles" className="w-3.5 h-3.5"/>
    {label}
  </button>
);

const PLACEHOLDER_RE = /\[(tulis|nama|pengarang|penerbit|jilid|TOPIK|kitab|JUDUL|SEBUTKAN|TEMPEL|METODE|isi)[^\]]*\]/i;

const newThread = (pending) => ({
  id: 'pc_' + Date.now(),
  title: pending?.title || 'Prompt Talqeeh',
  source: pending?.source || '',
  messages: [],
  updatedAt: new Date().toISOString(),
});

const threadTitle = (th) => th.title || th.messages.find(m => m.role === 'user')?.content.slice(0, 60) || t('Percakapan');

// Pengguna coba gratis: satu percakapan (dicatat di perangkat); jumlah pesannya dibatasi server.
const TRIAL_THREAD_KEY = 'talqeeh_trial_prompt_thread';
const readTrialThread = () => { try { return localStorage.getItem(TRIAL_THREAD_KEY) || ''; } catch { return ''; } };
const saveTrialThread = (id) => { try { localStorage.setItem(TRIAL_THREAD_KEY, id); } catch {} };

const PromptChat = ({ trial = null }) => {
  const toast = useToast();
  const [threads, setThreads] = useState(readThreads);
  const [thread, setThread]   = useState(null);
  const [input, setInput]     = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState('');
  const [live, setLive]       = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [trialLeft, setTrialLeft] = useState(trial ? trial.left : null);
  const isTrial = trial != null;
  const inputRef  = useRef(null);

  // Kotak ketik tumbuh mengikuti isi, maksimal ±12 baris. Diukur ulang setelah tata letak selesai dan saat
  // lebar layar berubah — ukuran pertama bisa keliru selagi lebar kotak belum final.
  useEffect(() => {
    const fit = () => {
      const el = inputRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 300) + 'px';
    };
    fit();
    const raf = requestAnimationFrame(fit);
    window.addEventListener('resize', fit);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); };
  }, [input]);

  // Prompt kiriman dari halaman lain → percakapan baru, isi kotak input supaya bisa diedit dulu.
  useEffect(() => {
    const pending = takePending();
    if (pending?.threadId) {
      const found = readThreads().find(th => th.id === pending.threadId);
      if (found) setThread(found);
    } else if (pending?.text && pending.autoSend) {
      send(pending.text.slice(0, MAX_INPUT), newThread({ ...pending, title: pending.title || pending.text.slice(0, 60) }));
    } else if (pending?.text) {
      setThread(newThread(pending));
      setInput(pending.text.slice(0, MAX_INPUT));
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, []);

  // Ikuti jawaban yang sedang mengalir hanya selama pengguna ada di bawah. Begitu ia menggulir ke atas,
  // berhenti mengikuti dan tampilkan tombol "Jawaban terbaru" (seperti asisten AI pada umumnya).
  const followRef = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 120;
  // Selalu lompat langsung: gulir halus kalah cepat dengan jawaban yang terus bertambah.
  const toBottom = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' });

  useEffect(() => {
    const onScroll = () => {
      const near = atBottom();
      followRef.current = near;
      setShowJump(!near);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Pesan baru dari pengguna: selalu turun ke bawah dan mulai mengikuti lagi.
  const userCount = (thread?.messages || []).filter(m => m.role === 'user').length;
  useEffect(() => {
    if (!userCount) return;
    followRef.current = true;
    toBottom();
  }, [userCount, thread?.id]);

  // Teks jawaban bertambah / selesai: ikuti hanya kalau pengguna masih di bawah.
  useEffect(() => {
    if (followRef.current) toBottom();
    else setShowJump(true);
  }, [thread?.messages.length, sending, Math.floor(live.length / 120)]);

  const persist = (th) => {
    const next = [th, ...readThreads().filter(x => x.id !== th.id)];
    writeThreads(next);
    setThreads(next.slice(0, MAX_THREADS));
  };

  const send = async (text, startThread) => {
    const message = (typeof text === 'string' ? text : input).trim();
    if (!message || sending) return;
    const base = startThread || thread || newThread({ title: message.slice(0, 60) });
    if (isTrial) {
      if (trialLeft <= 0) { openAiUpgrade('prompt'); return; }
      const trialId = readTrialThread();
      if (trialId && trialId !== base.id && readThreads().some(th => th.id === trialId)) {
        toast.push(t('Percakapan gratismu cuma satu — lanjutkan di percakapan itu, atau berlangganan.'));
        if (startThread) setInput(message);
        return;
      }
      if (!trialId) saveTrialThread(base.id);
    }
    const withUser = {
      ...base,
      messages: [...base.messages, { role: 'user', content: message }].slice(-MAX_MESSAGES),
      updatedAt: new Date().toISOString(),
    };
    setThread(withUser);
    setInput('');
    setError('');
    setSending(true);
    setLive('');
    const data = await aiStream('prompt-chat', {
      messages: withUser.messages.slice(-SEND_TURNS).map(m => ({ role: m.role, content: m.content })),
    }, (_, full) => setLive(full));
    setSending(false);
    setLive('');
    // Koneksi putus di tengah jawaban: simpan yang sudah diterima, pengguna bisa minta lanjutkan.
    if (!data.ok && data.partial?.trim()) {
      data.ok = true;
      data.reply = `${data.partial.trimEnd()}\n\n_(${t('Koneksi terputus sebelum jawaban selesai — ketik **lanjutkan** untuk meneruskan.')})_`;
    }
    if (!data.ok && data.upgrade && isTrial) setTrialLeft(0);
    if (!data.ok) {
      setError(data.error || t('Gagal mengirim pesan'));
      setThread(base);
      setInput(message);
      return;
    }
    const done = {
      ...withUser,
      messages: [...withUser.messages, { role: 'assistant', content: data.reply, model: data.model, refs: data.refs, grounded: data.grounded, needs_clarification: data.needs_clarification, general: data.general }].slice(-MAX_MESSAGES),
      updatedAt: new Date().toISOString(),
    };
    setThread(done);
    persist(done);
    if (isTrial) setTrialLeft(typeof data.trial_left === 'number' ? data.trial_left : Math.max(0, trialLeft - 1));
  };

  const startNew = () => {
    const trialId = isTrial && readTrialThread();
    if (trialId && readThreads().some(th => th.id === trialId)) {
      toast.push(t('Percakapan gratis cuma satu. Berlangganan AI Partner untuk percakapan tanpa batas.'));
      return;
    }
    setThread(null); setInput(''); setError('');
  };

  // Hapus butuh dua ketukan (ikon tong sampah → "Hapus") karena riwayat hanya ada di perangkat ini.
  const [confirmDelete, setConfirmDelete] = useState(null);
  const removeThread = (id) => {
    setThreads(deletePromptThread(id));
    setConfirmDelete(null);
    if (thread?.id === id) startNew();
    toast.push(t('Percakapan dihapus.'));
  };

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    toast.push(t('Jawaban tersalin.'));
  };

  const saveNote = (text) => {
    saveToKurasah(thread?.title || t('Jawaban AI'), text, ['prompt']);
    toast.push(t('Tersimpan di Kurasah.'));
  };

  const messages = thread?.messages || [];
  const hasPlaceholder = PLACEHOLDER_RE.test(input);
  const pickThread = (th) => { setThread(th); setInput(''); setError(''); setHistoryOpen(false); };

  return (
    <div className="flex flex-col" style={{ minHeight: 'calc(100vh - var(--app-header-h, 64px) - var(--tabbar-height, 0px))' }}>
      {/* Bar atas: kembali · judul · riwayat · percakapan baru */}
      <div className="container-x w-full pt-3 md:pt-5">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <button onClick={() => navigate('/ai-partner')} aria-label={t('Kembali ke AI Partner')}
            className="w-9 h-9 -ml-2 rounded-lg flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/5 flex-shrink-0">
            <Icon name="chevronLeft" className="w-5 h-5"/>
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-sm text-ink font-medium truncate">{thread ? threadTitle(thread) : t('Percakapan baru')}</div>
            {thread?.source && <div className="text-[11px] text-ink-soft truncate">{thread.source}</div>}
          </div>
          <div className="relative flex-shrink-0">
            <button onClick={() => setHistoryOpen(o => !o)} aria-expanded={historyOpen}
              className="h-9 px-3 rounded-lg text-xs text-ink-muted hover:text-ink hover:bg-white/5 inline-flex items-center gap-1.5">
              <Icon name="messageSquare" className="w-4 h-4"/> <span className="hidden sm:inline">{t('Riwayat')}</span>
            </button>
            {historyOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setHistoryOpen(false)}/>
                <div className="absolute right-0 top-11 z-50 w-[300px] max-w-[85vw] rounded-2xl border border-white/10 p-2 shadow-2xl shadow-black/50"
                  style={{ background: 'var(--bg-2, #161616)' }}>
                  <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wider text-ink-soft">{t('Riwayat · disimpan di perangkat ini')}</div>
                  {threads.length === 0
                    ? <p className="px-2.5 py-3 text-xs text-ink-soft">{t('Belum ada percakapan.')}</p>
                    : <div className="max-h-[360px] overflow-y-auto">
                        {threads.map(th => (
                          <div key={th.id} onClick={() => pickThread(th)}
                            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 cursor-pointer ${thread?.id === th.id ? 'bg-emerald-500/12' : 'hover:bg-white/5'}`}>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs text-ink truncate">{threadTitle(th)}</div>
                              <div className="text-[10px] text-ink-soft">{new Date(th.updatedAt).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })} · {t('{n} pesan', { n: th.messages.length })}</div>
                            </div>
                            {confirmDelete === th.id ? (
                              <span className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                                <button onClick={() => removeThread(th.id)} className="text-[11px] px-2 py-1 rounded-md bg-rose-500/15 text-rose-300 hover:bg-rose-500/25">{t('Hapus')}</button>
                                <button onClick={() => setConfirmDelete(null)} className="text-[11px] px-2 py-1 rounded-md text-ink-soft hover:text-ink">{t('Batal')}</button>
                              </span>
                            ) : (
                              <button onClick={e => { e.stopPropagation(); setConfirmDelete(th.id); }} className="text-ink-soft hover:text-rose-300 p-1" aria-label={t('Hapus percakapan')}>
                                <Icon name="trash" className="w-3.5 h-3.5"/>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>}
                </div>
              </>
            )}
          </div>
          <button onClick={startNew} title={t('Percakapan baru')}
            className="h-9 px-3 rounded-lg text-xs text-ink-muted hover:text-ink hover:bg-white/5 inline-flex items-center gap-1.5 flex-shrink-0">
            <Icon name="pen" className="w-4 h-4"/> <span className="hidden sm:inline">{t('Baru')}</span>
          </button>
        </div>
      </div>

      {/* Percakapan: satu kolom di tengah */}
      <div className="container-x w-full flex-1">
        <div className="max-w-3xl mx-auto pt-6 pb-6 space-y-7">
          {messages.length === 0 && !sending && (
            <div className="text-center pt-10 md:pt-16 max-w-md mx-auto">
              <LogoMark size={44} className="mb-4"/>
              <p className="text-ink-muted text-sm leading-relaxed">
                {input
                  ? t('Prompt sudah siap di kotak bawah. Lengkapi bagian dalam [kurung siku] kalau ada, lalu kirim.')
                  : t('Tanya seputar ilmu keislaman, bahasa Arab, dan maddahmu — atau tempel prompt Talqeeh.')}
              </p>
              {!input && (
                <button onClick={() => navigate('/maddah')} className="mt-4 h-9 px-3.5 rounded-xl border border-white/10 text-xs text-ink-muted hover:text-ink hover:bg-white/5 inline-flex items-center gap-1.5">
                  <Icon name="layers" className="w-3.5 h-3.5"/> {t('Pilih prompt dari Maddah')}
                </button>
              )}
            </div>
          )}

          {messages.map((m, i) => m.role === 'user' ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[88%] sm:max-w-[85%] rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 text-[14.5px] sm:text-[15px] text-ink bg-white/[0.07] border border-white/[0.06] min-w-0">
                <UserMessage text={m.content}/>
              </div>
            </div>
          ) : (
            <div key={i} className="flex gap-3">
              <LogoMark size={28} className="hidden sm:block flex-shrink-0 mt-0.5"/>
              <div className="min-w-0 flex-1">
                <AiRichText content={m.content} size="md"/>
                <ReferenceEvidence refs={m.refs} needsClarification={m.needs_clarification} general={m.general}/>
                <div className="mt-2 flex gap-1 text-xs text-ink-soft">
                  <button onClick={() => copy(aiTextForCopy(referenceText(m)))} className="h-7 px-2 rounded-md inline-flex items-center gap-1 hover:text-ink hover:bg-white/5">
                    <Icon name="copy" className="w-3.5 h-3.5"/> {t('Salin')}
                  </button>
                  <button onClick={() => saveNote(aiTextForCopy(referenceText(m)))} className="h-7 px-2 rounded-md inline-flex items-center gap-1 hover:text-ink hover:bg-white/5">
                    <Icon name="bookmark" className="w-3.5 h-3.5"/> {t('Simpan ke Kurasah')}
                  </button>
                  <KanvasButton compact open={() => window.openKanvas({
                    key: `tanya:${thread?.id || 'baru'}:${i}`, title: thread?.title || t('Jawaban AI'), md: aiTextForCopy(referenceText(m)), kind: 'ai', tags: ['prompt'],
                  })}/>
                </div>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3">
              <LogoMark size={28} className={`flex-shrink-0 mt-0.5 ${live.trim() ? 'hidden sm:block' : 'animate-pulse'}`}/>
              <div className="min-w-0 flex-1">
                {live.trim()
                  ? <><AiRichText content={live} size="md"/><span className="inline-block w-2 h-4 bg-emerald-400/80 align-middle animate-pulse mt-1"/>
                      <AiProgress compact flowing kind="chat" label={t('Sedang menulis jawaban…')} detail={t('{n} kata', { n: live.trim().split(/\s+/).length })} className="mt-2.5 max-w-sm"/></>
                  : <AiProgress compact kind="chat" label={t('Sedang berpikir…')} className="pt-1 max-w-sm"/>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Kotak ketik menempel di bawah */}
      <div className="sticky z-20 pt-2 pb-2 sm:pt-3 sm:pb-3 md:pb-5" style={{ bottom: 'var(--tabbar-height, 0px)', background: 'linear-gradient(to top, rgb(var(--surf, 12,12,12)) 70%, rgba(var(--surf, 12,12,12),0))' }}>
        <div className="container-x w-full">
          <div className="max-w-3xl mx-auto relative">
            {showJump && (messages.length > 0 || sending) && (
              <button onClick={() => { followRef.current = true; setShowJump(false); toBottom(); }}
                className="absolute left-1/2 -translate-x-1/2 -top-11 h-9 px-3.5 rounded-full text-xs text-ink inline-flex items-center gap-1.5 border border-white/15 shadow-lg shadow-black/40 hover:bg-white/10"
                style={{ background: '#1f1f1f' }}>
                <span aria-hidden>↓</span> {sending ? t('Jawaban sedang ditulis') : t('Jawaban terbaru')}
              </button>
            )}
            {isTrial && trialLeft > 0 && (
              <div className="flex items-center justify-between gap-3 mb-2 px-3 py-2 rounded-xl text-xs"
                style={{ background: 'rgba(201,168,106,0.08)', border: '1px solid rgba(201,168,106,0.25)' }}>
                <span className="text-ink-muted">{t('Coba gratis · 1 percakapan ·')} <span className="text-gold-300 font-medium">{t('sisa {left} dari {limit} pesan', { left: trialLeft, limit: trial.limit })}</span></span>
                <button onClick={openAiUpgrade} className="text-gold-300 hover:text-gold-200 underline underline-offset-2 flex-shrink-0">{t('Berlangganan')}</button>
              </div>
            )}
            {isTrial && trialLeft <= 0 ? (
              <UpgradeCard compact title={t('Percakapan gratismu sudah terpakai')}
                message={t('Berlangganan AI Partner untuk bertanya tanpa batas, lanjutkan percakapan, dan jalankan semua prompt Talqeeh di sini.')}/>
            ) : <>
            {error && <div className="text-sm text-rose-400 mb-2 px-1">{error}</div>}
            {hasPlaceholder && !sending && (
              <div className="text-xs text-amber-400/90 mb-2 px-1">💡 {t('Masih ada bagian [dalam kurung siku] — isi dulu supaya jawabannya pas.')}</div>
            )}
            <div className="flex items-end sm:block rounded-2xl border border-white/12 bg-[#1a1a1a] shadow-2xl shadow-black/40 focus-within:border-emerald-500/40 transition-colors">
              <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} maxLength={MAX_INPUT} rows={1} dir="auto"
                onKeyDown={e => {
                  if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
                  // Prompt panjang yang sedang diedit: Enter = baris baru, Ctrl/Cmd+Enter = kirim.
                  if (input.length < 200 || e.metaKey || e.ctrlKey) { e.preventDefault(); send(); }
                }}
                placeholder={messages.length ? t('Balas…') : t('Tulis pertanyaan atau tempel prompt…')}
                className="flex-1 min-w-0 w-full bg-transparent resize-none outline-none focus-visible:outline-none pl-4 pr-2 py-2.5 sm:px-4 sm:pt-3.5 sm:pb-0 text-ink placeholder-ink-soft leading-normal sm:leading-relaxed min-h-[44px] sm:min-h-[52px]"
                style={{ fontSize: 16 }}/>
              <div className="flex items-center justify-between gap-2 pr-1.5 pb-1.5 sm:px-2.5 sm:pb-2.5 flex-shrink-0">
                <span className="text-[11px] text-ink-soft px-1.5 hidden sm:inline">
                  {input.length >= 200 ? t('Ctrl + Enter untuk kirim') : t('Enter kirim · Shift + Enter baris baru')}
                </span>
                <button onClick={send} disabled={sending || !input.trim()} aria-label={t('Kirim')}
                  className="ml-auto w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-40"
                  style={{ background: input.trim() && !sending ? '#3ecf8e' : 'rgba(var(--fg, 255,255,255),0.08)' }}>
                  <Icon name="arrowRight" className="w-4 h-4" style={{ stroke: input.trim() && !sending ? '#0b0b0b' : 'currentColor' }}/>
                </button>
              </div>
            </div>
            </>}
            <p className="text-[10.5px] sm:text-[11px] text-ink-soft text-center mt-1.5 sm:mt-2">{t('AI bisa keliru. Cek kembali ke kitab muqarrar atau duktur.')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Prompt panjang dilipat supaya percakapan tetap enak dibaca.
const UserMessage = ({ text }) => {
  const [open, setOpen] = useState(false);
  const long = text.length > 400;
  return (
    <>
      <span className="whitespace-pre-wrap break-words" dir="auto">{long && !open ? text.slice(0, 400) + '…' : text}</span>
      {long && (
        <button onClick={() => setOpen(o => !o)} className="block mt-1.5 text-xs text-emerald-300 hover:text-emerald-200">
          {open ? t('Ringkas') : t('Lihat prompt lengkap')}
        </button>
      )}
    </>
  );
};

const AiPromptPage = () => {
  const status = useAiStatus({ welcome: true });
  return (
    <div className="page-enter">
      {status.loading
        ? <div className="container-x pt-10 pb-24"><div className="card-glass p-6 max-w-xl mx-auto"><Skeleton lines={3}/></div></div>
        : accessProblem(status)
          ? <div className="container-x pt-10 pb-24"><AccessProblem status={status}/></div>
        : status.tier === 'pro'
          ? <PromptChat/>
          : status.tier === 'trial'
            ? <PromptChat trial={{ left: status.trial?.prompt_left ?? 0, limit: status.trial?.prompt_limit ?? 2 }}/>
          : <div className="container-x pt-10 pb-24 max-w-2xl mx-auto">
              <UpgradeCard
                title={status.tier === 'none' ? t('Khusus member Talqeeh') : t('Tanya AI khusus pelanggan AI Partner')}
                message={t('Jalankan semua prompt Talqeeh langsung di sini dan lanjutkan percakapannya, tanpa salin-tempel ke AI lain.')}/>
            </div>}
    </div>
  );
};

Object.assign(window, { AiPromptPage, runPromptInTalqeeh, askAiForSoal, openPromptThread, deletePromptThread, RunInTalqeehButton, readPromptThreads: readThreads, promptThreadTitle: threadTitle });
