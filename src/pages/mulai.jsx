import React, { useState, useEffect, useRef } from 'react';
import { pickStarter, starterPlainText, readStarter, writeStarter } from '../starter-content.js';
import { t } from '../i18n.js';
/* Talqeeh — "Coba dalam 1 menit" (/mulai). Pengalaman pertama untuk akun baru yang belum punya materi sendiri.
   Gratis dan tanpa token: matan contoh, ringkasan siap pakai, dan empat soal latihan semuanya sudah disiapkan.
   Token baru terpakai saat pengguna memilih "Uji aku dengan AI", yang membuat materi contoh di AI Partner dan membuka
   kuisnya. Token gratis akun baru diberikan di langkah itu, dan materi contoh TIDAK dibuat kalau akun belum mendapat
   token, supaya jatah coba materi pertamanya tidak terpakai oleh materi contoh. */


const StarterPage = () => {
  const { profile } = useAuth();
  const tokenCfg = window.useTokens?.();
  const GUESS_TOKENS = tokenCfg?.guide?.generate || 1200; // perkiraan satu kali membuat kuis
  const sample = pickStarter(profile);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // 'no_token' | 'error'
  const quizRef = useRef(null);
  const total = sample.quiz.length;
  const answered = Object.keys(answers).length;
  const score = sample.quiz.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const done = answered === total;

  useEffect(() => { writeStarter({ seen: true }); window.logFunnel?.('starter', 'view'); }, []);
  useEffect(() => { if (done) { writeStarter({ quiz: true, score }); window.logFunnel?.('starter', 'quiz_done'); } }, [done]);

  const pick = (qi, oi) => { if (answers[qi] == null) setAnswers(a => ({ ...a, [qi]: oi })); };

  const startAi = async () => {
    setBusy(true); setProblem(null);
    window.logFunnel?.('starter', 'ai_click');
    try {
      // Memastikan akun mendapat token gratis (sekali). Kalau belum bertoken, jangan membuat materi contoh.
      const st = await window.loadAiStatus({ force: true, welcome: true });
      if (st.tier !== 'pro') { setProblem('no_token'); window.logFunnel?.('starter', 'no_token'); return; }
      let id = readStarter().setId;
      if (id) { // materi contoh yang pernah dibuat: pakai lagi kalau masih ada
        const list = await window.aiCall('list');
        if (!(list.ok && (list.data || []).some(s => String(s.id) === String(id)))) id = null;
      }
      if (!id) {
        const d = await window.aiCall('create', { title: sample.title, maddah_id: null, source_type: 'teks', content: starterPlainText(sample) });
        if (!d.ok) { setProblem('error'); return; }
        id = d.id; writeStarter({ setId: id }); window.logFunnel?.('starter', 'ai_created');
      }
      window.openSetTab(id, 'uji', 'quiz');
    } catch { setProblem('error'); } finally { setBusy(false); }
  };

  return (
    <div className="page-enter">
      <section className="relative pt-6 md:pt-14 pb-20 overflow-hidden">
        <div className="container-x relative max-w-4xl">
          <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-2">{t("Coba dalam 1 menit · Gratis")}</div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">{t("Rasakan Talqeeh")} <span className="gradient-text-anim">{t("sekarang")}</span></h1>
          <p className="text-base md:text-lg text-ink-muted mt-3 max-w-2xl leading-relaxed">
            {t("Belum perlu mengunggah apa pun. Ini materi contoh yang sudah disiapkan: baca matannya, lihat ringkasannya, lalu uji dirimu.")}
          </p>

          {/* 1. Matan */}
          <div className="mt-8 card-glass-strong p-5 md:p-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-7 h-7 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center">1</span>
              <div className="text-sm font-semibold text-ink">{t("Matan")}</div>
              <div className="text-xs text-ink-soft">{sample.source}</div>
            </div>
            <div dir="rtl" lang="ar" className="space-y-3 text-ink" style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", serif', fontSize: 'clamp(20px, 2.6vw, 28px)', lineHeight: 2 }} data-matan>
              {sample.arabic.map((l, i) => <p key={i}>{l}</p>)}
            </div>
          </div>

          {/* 2. Ringkasan */}
          <div className="mt-4 card-glass-strong p-5 md:p-7" data-summary>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center">2</span>
              <div className="text-sm font-semibold text-ink">{t("Ringkasan")}</div>
              <div className="text-xs text-ink-soft">{t("Siap pakai, ditulis dari isi matan di atas")}</div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {sample.summary.map(([h, body]) => (
                <div key={h} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div className="text-sm font-semibold text-gold-300">{h}</div>
                  <div className="text-sm text-ink-muted leading-relaxed mt-1">{body}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Latihan */}
          <div ref={quizRef} className="mt-4 card-glass-strong p-5 md:p-7" data-quiz>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center">3</span>
              <div className="text-sm font-semibold text-ink">{t("Coba jawab")}</div>
              <div className="text-xs text-ink-soft">{t("{n}/{total} dijawab", { n: answered, total })}</div>
            </div>
            <div className="space-y-5">
              {sample.quiz.map((q, qi) => (
                <div key={qi}>
                  <div className="text-sm text-ink leading-relaxed [unicode-bidi:plaintext]">{qi + 1}. {q.q}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {q.options.map((o, oi) => {
                      const chosen = answers[qi] === oi, reveal = answers[qi] != null, right = q.answer === oi;
                      return (
                        <button key={oi} onClick={() => pick(qi, oi)} disabled={reveal} data-opt
                          className={`px-3.5 py-2 rounded-lg border text-sm [unicode-bidi:plaintext] ${reveal && right ? 'border-emerald-400/60 bg-emerald-500/15 text-ink' : reveal && chosen ? 'border-rose-400/60 bg-rose-500/15 text-ink' : 'border-white/15 text-ink-muted hover:text-ink hover:border-white/30'}`}>
                          {o}
                        </button>
                      );
                    })}
                  </div>
                  {answers[qi] != null && (
                    <div className={`mt-2 text-xs leading-relaxed ${answers[qi] === q.answer ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {answers[qi] === q.answer ? t('Benar.') : t('Belum tepat.')}{' '}<span className="text-ink-muted">{q.why}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {done && (
              <div className="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-ink" data-score>
                {t("Skormu")} <b>{t("{score} dari {total}", { score, total })}</b>. {score === total ? t('Semua benar. Siap yang lebih menantang?') : t('Bagian yang salah itulah yang paling berharga untuk diulang.')}
              </div>
            )}
          </div>

          {/* 4. Lanjut */}
          <div className={`mt-4 rounded-2xl p-5 md:p-7 border ${done ? 'border-emerald-500/40 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.03]'}`} data-next>
            <div className="text-lg md:text-xl font-display font-semibold text-ink">{t("Soal di atas sudah kamu kerjakan. Selanjutnya?")}</div>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              {t("AI Partner bisa membuat soal baru dari matan ini, dan dari")} <b className="text-ink">{t("muqarrarmu sendiri")}</b> {t("nanti: kuis, flashcard, i'rab, sampai tutor yang memberi petunjuk, bukan jawaban jadi.")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 items-center">
              <button onClick={startAi} disabled={busy} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-60" data-ai>
                {busy ? t('Menyiapkan…') : t('Uji aku dengan AI')} <Icon name="arrowRight" className="w-4 h-4"/>
              </button>
              <button onClick={() => { window.logFunnel?.('starter', 'upload_click'); navigate('/ai-partner'); }} className="btn btn-ghost px-5 py-3 text-sm" data-upload>{t("Unggah materiku sendiri")}</button>
              <span className="text-xs text-ink-soft">{t("AI memakai token (sekitar {n} token). Akun baru mendapat token gratis.", { n: GUESS_TOKENS })}</span>
            </div>
            {problem === 'no_token' && (
              <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2.5 text-xs text-ink leading-relaxed" data-problem="no_token">
                {t("Token gratis hari ini sudah habis dibagikan, jadi soal dari AI belum bisa dibuat. Materi contoh di atas tetap gratis. Kamu masih bisa mengunggah materimu sendiri untuk coba gratis 1 materi, atau lihat paket token.")}
                <div className="mt-2 flex gap-2"><button onClick={() => navigate('/ai-partner')} className="btn btn-primary px-3.5 py-1.5 text-xs">{t("Unggah materiku")}</button><button onClick={() => navigate('/gabung')} className="btn btn-ghost px-3.5 py-1.5 text-xs">{t("Lihat paket token")}</button></div>
              </div>
            )}
            {problem === 'error' && <div className="mt-3 text-xs text-rose-300" data-problem="error">{t("Belum berhasil. Cek koneksimu lalu coba lagi.")}</div>}
          </div>
        </div>
      </section>
    </div>
  );
};

Object.assign(window, { StarterPage });

Object.assign(window, { readStarter });
