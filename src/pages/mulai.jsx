import React, { useState, useEffect, useRef } from 'react';
import { pickStarter, starterPlainText, readStarter, writeStarter } from '../starter-content.js';
import { t } from '../i18n.js';
import { pesertaPiala, phaseAt } from '../kompetisi-config.js';
import { claimPopup } from '../popup-gate.js';
/* Talqeeh — "Coba dalam 1 menit" (/mulai). Pengalaman pertama untuk akun baru yang belum punya materi sendiri.
   Gratis dan tanpa token: matan contoh, ringkasan siap pakai, dan empat soal latihan semuanya sudah disiapkan.
   Token baru terpakai saat pengguna memilih "Uji aku dengan AI", yang membuat materi contoh di AI Partner dan membuka
   kuisnya. Token gratis akun baru diberikan di langkah itu, dan materi contoh TIDAK dibuat kalau akun belum mendapat
   token, supaya jatah coba materi pertamanya tidak terpakai oleh materi contoh.
   Teman yang datang dari tautan peserta Piala membukanya tanpa akun (penjaga rute di app.jsx). Begitu keempat soal
   dijawab, siapa pun yang datang dari tautan ajakan langsung ditawari Paket Imtihan dengan harga khususnya. */

// Jawaban disimpan per tab supaya tidak hilang saat pengunjung login Google lalu kembali ke sini.
const ANSWERS_KEY = 'talqeeh_starter_answers';
const readAnswers = (title) => { try { const r = JSON.parse(sessionStorage.getItem(ANSWERS_KEY) || 'null'); return r?.title === title ? r.answers || {} : {}; } catch { return {}; } };

// Penawaran setelah latihan. Harga dihitung sama dengan halaman Gabung; tagihannya tetap dihitung server.
const StarterOffer = ({ affiliate, hasLibrary, onTake }) => {
  const ref = useRef(null);
  const promo = window.imtihanPromoActive?.();
  const normal = promo ? window.IMTIHAN_PROMO.price : window.IMTIHAN_PRICE_IDR;
  const price = Math.max(0, normal - (affiliate.discount || 0));
  useEffect(() => {
    window.logFunnel?.('starter', 'offer_view');
    const id = setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 900);
    return () => clearTimeout(id);
  }, []);
  return (
    <div ref={ref} className="mt-4 rounded-2xl p-5 md:p-7 border border-gold-500/45 bg-gold-500/[0.08]" data-starter-offer>
      <h2 className="text-xl md:text-2xl font-display font-semibold text-ink leading-snug">{t('Sekarang pakai untuk muqarrarmu sendiri')}</h2>
      <p className="text-sm text-ink-muted mt-2 leading-relaxed">{t('Yang barusan baru satu contoh. Dengan Paket Imtihan, diktatmu sendiri jadi ringkasan, kuis, dan latihan tahriri sampai imtihan selesai.')}</p>
      <div className="mt-4 flex items-baseline flex-wrap gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold text-ink">{window.formatRupiah(price)}</span>
        {price < normal && <span className="text-ink-soft line-through">{window.formatRupiah(normal)}</span>}
        {price < normal && <span className="text-sm font-semibold text-emerald-300">{t('Hemat')} {window.formatRupiah(normal - price)}</span>}
      </div>
      <div className="text-xs text-ink-muted mt-1">
        {affiliate.pack ? (hasLibrary ? window.imtihanAi(affiliate.pack) : t('Library selamanya + {ai}', { ai: window.imtihanAi(affiliate.pack) }))
          : hasLibrary ? t('Token AI, isi ulang bulanan') : t('Library selamanya + token AI dengan isi ulang bulanan')}
        {price < normal && <> · {t('Harga khusus undangan dari {name}', { name: affiliate.name })}</>}
      </div>
      <button onClick={onTake} className="btn btn-primary w-full sm:w-auto mt-4 px-6 py-3.5 text-base" data-starter-offer-cta>
        {t('Ambil Paket Imtihan · {price}', { price: window.formatRupiah(price) })}
      </button>
    </div>
  );
};


const StarterPage = () => {
  const { profile, session, authStatus, canUpgrade } = useAuth();
  const affiliate = window.useAffiliateRef?.(session?.code);
  const tokenCfg = window.useTokens?.();
  const GUESS_TOKENS = tokenCfg?.guide?.generate || 1200; // perkiraan satu kali membuat kuis
  const sample = pickStarter(profile);
  const [answers, setAnswers] = useState(() => readAnswers(sample.title));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // 'no_token' | 'error'
  const quizRef = useRef(null);
  const total = sample.quiz.length;
  const answered = Object.keys(answers).length;
  const score = sample.quiz.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const done = answered === total;
  const hasLibrary = !!session && !canUpgrade;
  const offer = done && affiliate && (!hasLibrary || affiliate.discount > 0);

  // Teman peserta Piala: latihan contoh tidak memakai AI, jadi belum dihitung "nyobain" di papan skor.
  const piala = done && phaseAt(Date.now()).phase === 'live' && pesertaPiala(affiliate?.slug || window.readAffiliateRef?.());

  useEffect(() => { writeStarter({ seen: true }); window.logFunnel?.('starter', 'view'); }, []);
  // Diajak "gratis buat nyobain": pop-up promo otomatis tidak menutupi latihannya.
  useEffect(() => { if (pesertaPiala(window.readAffiliateRef?.())) claimPopup('mitra'); }, []);
  useEffect(() => { try { sessionStorage.setItem(ANSWERS_KEY, JSON.stringify({ title: sample.title, answers })); } catch {} }, [answers]);
  // Sudah masuk Google tapi akunnya baru dibuatkan: tetap di halaman ini setelah akunnya jadi.
  useEffect(() => { if (!session && authStatus === 'needs_activation') returnHere('/mulai'); }, [authStatus]);
  // Kembali dari login lewat tombol "Uji aku dengan AI" → langsung diteruskan, tidak perlu menekan lagi.
  useEffect(() => {
    if (!session?.code || !window.location.hash.includes('ai=1')) return;
    window.history.replaceState(null, '', '#/mulai');
    startAi();
  }, [session?.code]);
  useEffect(() => { if (done) { writeStarter({ quiz: true, score }); window.logFunnel?.('starter', 'quiz_done'); } }, [done]);

  const pick = (qi, oi) => { if (answers[qi] == null) setAnswers(a => ({ ...a, [qi]: oi })); };

  const returnHere = (path) => { try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path, at: Date.now() })); } catch {} };
  const loginFor = (path) => { returnHere(path); window.dispatchEvent(new CustomEvent('talqeeh:open-login')); };
  const takeOffer = () => {
    window.logFunnel?.('starter', 'offer_click');
    window.logFunnel?.('click_pay', 'starter_offer');
    window.markAffiliateInviteSeen?.(affiliate.slug); // harganya baru saja dilihat di sini, tidak perlu pop-up undangan lagi
    try { sessionStorage.removeItem('talqeeh_return_to'); } catch {}
    if (hasLibrary) { navigate('/gabung?plan=imtihan'); return; }
    window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'imtihan' } }));
  };

  const startAi = async () => {
    window.logFunnel?.('starter', 'ai_click');
    if (!session) { loginFor('/mulai?ai=1'); return; }
    setBusy(true); setProblem(null);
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

          {offer && <StarterOffer affiliate={affiliate} hasLibrary={hasLibrary} onTake={takeOffer}/>}

          {/* 4. Lanjut */}
          <div className={`mt-4 rounded-2xl p-5 md:p-7 border ${done && !offer ? 'border-emerald-500/40 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.03]'}`} data-next>
            <div className="text-lg md:text-xl font-display font-semibold text-ink">{offer ? t("Atau coba dulu AI-nya, gratis") : t("Soal di atas sudah kamu kerjakan. Selanjutnya?")}</div>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              {t("AI Partner bisa membuat soal baru dari matan ini, dan dari")} <b className="text-ink">{t("muqarrarmu sendiri")}</b> {t("nanti: kuis, flashcard, i'rab, sampai tutor yang memberi petunjuk, bukan jawaban jadi.")}
            </p>
            {piala && <p className="mt-3 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-3 text-sm text-ink leading-relaxed" data-piala-nyobain>{t("Kamu diajak peserta Piala Talqeeh. Latihan contoh ini belum dihitung jadi poin. Supaya temanmu dapat poin, pakai AI-nya sekali sampai hasilnya keluar. Gratis.")}</p>}
            <div className="mt-4 flex flex-wrap gap-2.5 items-center">
              <button onClick={startAi} disabled={busy} className={`btn ${offer ? 'btn-ghost' : 'btn-primary'} px-6 py-3 text-sm disabled:opacity-60`} data-ai>
                {busy ? t('Menyiapkan…') : t('Uji aku dengan AI')} <Icon name="arrowRight" className="w-4 h-4"/>
              </button>
              <button onClick={() => { window.logFunnel?.('starter', 'upload_click'); session ? navigate('/ai-partner') : loginFor('/ai-partner'); }} className="btn btn-ghost px-5 py-3 text-sm" data-upload>{t("Unggah materiku sendiri")}</button>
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
