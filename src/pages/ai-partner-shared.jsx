import { plainAi } from '../components/aiMarkdown.js';
import React, { useState, useEffect, useSyncExternalStore, useRef } from 'react';
import { AI_PROGRESS, etaSeconds, estimatePct } from '../ai-progress.js';
import { usePopupTurn } from '../popup-gate.js';
import { nudgeKind, nudgeDue, readNudge, writeNudge, topupCheaper, bestTopup, barTampil } from '../token-nudge.js';
import { LebihMurah, usePromoHarga } from '../components/paket-harga.jsx';
import { t, addDict } from '../i18n.js';
addDict('ms', {
  'Pilih isi ulangnya, token masuk otomatis begitu lunas.': 'Pilih tambah nilainya, token masuk secara automatik sebaik sahaja dibayar.',
  'Pilihan lain': 'Pilihan lain',
  'Isi ulang mulai {price}, langsung bisa dipakai lagi.': 'Tambah nilai bermula {price}, terus boleh digunakan semula.',
  'Lanjut pakai AI, paket mulai {price}.': 'Terus guna AI, pakej bermula {price}.',
  'Ada cara dapat diskon: {pack} jadi {price}.': 'Ada cara dapat diskaun: {pack} jadi {price}.',
  'Lihat caranya': 'Lihat caranya',
});
addDict('en', {
  'Pilih isi ulangnya, token masuk otomatis begitu lunas.': 'Pick a top-up; tokens arrive automatically once paid.',
  'Pilihan lain': 'Other options',
  'Isi ulang mulai {price}, langsung bisa dipakai lagi.': 'Top up from {price} and keep going right away.',
  'Lanjut pakai AI, paket mulai {price}.': 'Keep using AI, plans from {price}.',
  'Ada cara dapat diskon: {pack} jadi {price}.': 'You can get a discount: {pack} for {price}.',
  'Lihat caranya': 'See how',
});
/* Talqeeh — AI Partner: helper & komponen kecil yang dipakai halaman daftar, wizard, dan tab belajar */

// Profil belajar (onboarding) → ringkas untuk server, supaya AI menyesuaikan gaya penyajian.
const learnerPayload = (profile = window.getProfile?.()) => {
  if (!profile) return null;
  const level = window.LEVELS?.find(l => l.id === profile.level);
  const faculty = window.FACULTIES?.find(f => f.id === profile.faculty);
  const major = faculty?.majors?.find(m => m.id === profile.major);
  return {
    level: profile.level === 'mustawa'
      ? `Darul Lughah${profile.dlMustawa ? ` (${profile.dlMustawa.replace('_', ' ')})` : ''}`
      : (level?.label || profile.level || ''),
    faculty: faculty?.label || '',
    major: major?.label || '',
    styles: profile.learningStyle || [],
    arabicLevel: profile.arabicLevel || null,
    goal: profile.studyGoal || null,
    examWindow: window.currentExamWindow?.(profile) || null,
    struggles: profile.struggle || [],
    madzhab: profile.madzhab || null,
    school: profile.school || 'azhar',
    country: profile.country || null,
    studyCountry: window.STUDY_COUNTRIES?.find(c => c.id === profile.studyCountry)?.label || null,
    pesantrenLevel: profile.pesantrenLevel || null,
    activity: profile.activity || null,
    cognitive: profile.cognitive?.scores || null,
  };
};

// Ringkasan profil untuk ditampilkan ("Disesuaikan untukmu: …").
const learnerSummary = (profile = window.getProfile?.()) => {
  if (!profile) return '';
  const styles = (profile.learningStyle || []).map(id => window.LEARNING_STYLES?.find(s => s.id === id)?.label).filter(Boolean).map(l => t(l));
  const arabic = window.ARABIC_LEVELS?.find(a => a.id === profile.arabicLevel)?.label;
  const goal = window.STUDY_GOALS?.find(g => g.id === profile.studyGoal)?.label;
  return [
    styles.length ? styles.join(' & ') : null,
    arabic ? t('bahasa Arab: {level}', { level: t(arabic).toLowerCase() }) : null,
    goal ? t('target: {goal}', { goal: t(goal).toLowerCase() }) : null,
    profile.cognitive?.scores ? t('profil belajar ✓') : null,
  ].filter(Boolean).join(' · ');
};

const PERSONALIZED_ACTIONS = ['generate', 'chat', 'grade', 'prompt-chat', 'tahriri-report', 'grade-soal'];

/* Setelah panggilan AI berhasil, saldo token ikut berubah: muat ulang statusnya (ditunda & digabung) supaya angka di
   header (TokenMeter) dan pil saldo selalu terbaru tanpa pengguna harus memuat ulang halaman. */
const NO_SPEND_ACTIONS = new Set(['status', 'list', 'get', 'ocr-quota', 'ocr-cache', 'save-progress', 'feedback', 'stats', 'clear-chat', 'add-cards', 'delete', 'live-quota', 'reference-page', 'ilmi-view']);
let refreshTimer = null;
const scheduleTokenRefresh = (action, data) => {
  if (!data?.ok || NO_SPEND_ACTIONS.has(action) || !aiStatusStore.value?.tokens) return;
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => loadAiStatus({ force: true }), 1500);
};

// Bahasa jawaban AI pilihan pengguna (Profil → Bahasa jawaban AI): 'id' (bawaan), 'ms', atau 'en'. Ikut di setiap panggilan.
// Belum memilih di profil: ikut bahasa tampilan.
const answerLang = () => { const l = window.getProfile?.()?.aiLang || window.uiLang?.(); return l === 'ms' || l === 'en' ? l : undefined; };
const withAnswerLang = (body) => { const l = answerLang(); return l ? { ...body, answerLang: l } : body; };

const aiCall = async (action, payload = {}) => {
  let data;
  try {
    const body = withAnswerLang(PERSONALIZED_ACTIONS.includes(action) ? { ...payload, learner: learnerPayload() } : payload);
    const res = await window.authFetch(`/api/ai-partner?action=${action}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    /* Server menjawab tapi bukan JSON (mis. halaman error Vercel saat fungsi kelamaan/macet, atau halaman login WiFi):
       dulu ikut tercatat "jaringan" sehingga tidak bisa dibedakan dari internet putus. Sekarang kodenya status HTTP-nya. */
    const text = await res.text();
    try { data = JSON.parse(text); }
    // Pesan galat aiCall sengaja tetap bahasa Indonesia: isTransientOcrError (src/ocr-pool.js) mencocokkan katanya untuk coba ulang.
    catch { data = { ok: false, error: res.status === 504 ? 'AI terlalu lama merespons. Coba lagi, atau pilih bagian materi yang lebih pendek.' : 'Server sedang bermasalah. Coba lagi sebentar.', httpStatus: res.status || 'bukan-json', detail: text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) }; }
    if (data && !data.ok && !data.httpStatus) data.httpStatus = res.status;
  } catch (err) {
    // Benar-benar tidak tersambung (internet putus, diblokir jaringan/VPN/pemblokir iklan). detail: pesan browser, mis. "Load failed".
    data = { ok: false, error: 'Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.', httpStatus: 'jaringan', detail: String(err?.message || err || '').slice(0, 120) };
  }
  scheduleTokenRefresh(action, data);
  return normalizeAiError(data);
};

const normalizeAiError = (data) => {
  // Model token: saldo habis → buka layar beli token (sekali), pesannya tetap dikembalikan ke pemanggil.
  if (!data.ok && data.error === 'quota' && data.scope === 'tokens') { openAiUpgrade('tokens'); refreshAiStatus(); }
  if (!data.ok && data.error === 'quota') data.error = data.message;
  if (!data.ok && data.error === 'upgrade') { data.upgrade = true; data.error = data.message; }
  if (!data.ok && data.error === 'not_member') data.error = t('Fitur ini untuk member Talqeeh.');
  return data;
};

/* Seperti aiCall, tapi teks AI datang bertahap: onDelta(potongan, teksSejauhIni). onMaju(hitungan): kabar kemajuan tanpa teks.
   Server membalas NDJSON; kalau ada penolakan (kuota, upgrade) balasannya JSON biasa. `putus: true` = sambungannya hilang
   sebelum ada jawaban akhir; server bisa saja masih bekerja. */
const aiStream = async (action, payload = {}, onDelta, onMaju) => {
  try {
    const body = withAnswerLang({ ...(PERSONALIZED_ACTIONS.includes(action) ? { ...payload, learner: learnerPayload() } : payload), stream: true });
    const res = await window.authFetch(`/api/ai-partner?action=${action}`, { method: 'POST', body: JSON.stringify(body) });
    if (!(res.headers.get('content-type') || '').includes('ndjson') || !res.body) return normalizeAiError(await res.json());

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '', text = '', result = null;
    const handle = (line) => {
      if (!line.trim()) return;
      let msg;
      try { msg = JSON.parse(line); } catch { return; }
      if (msg.t === 'delta') { text += msg.d; onDelta?.(msg.d, text); }
      else if (msg.t === 'maju') { const { t, ...x } = msg; onMaju?.(x); }
      else if (msg.t === 'done') { const { t, ...rest } = msg; result = rest; }
      else if (msg.t === 'error') result = { ok: false, error: msg.error };
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) >= 0) { handle(buffer.slice(0, nl)); buffer = buffer.slice(nl + 1); }
    }
    handle(buffer);
    // partial: teks yang sempat diterima, supaya pemanggil bisa menyimpannya alih-alih membuang.
    scheduleTokenRefresh(action, result);
    return result || { ok: false, error: t('Koneksi terputus sebelum AI selesai. Coba lagi.'), partial: text, putus: true };
  } catch {
    return { ok: false, error: t('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.'), putus: true };
  }
};

/* Status akses AI, dibagi oleh semua komponen di halaman (satu permintaan untuk banyak pemakai).
   { loading, tier: 'pro' | 'trial' | 'none' | 'error', reason, trial, tokens }
   - 'none' + reason 'login'      → sesi login habis/tidak terbaca: minta masuk lagi, bukan "buat akun".
   - 'none' + reason 'not_member' → belum punya akun aktif.
   - 'error'                      → server/koneksi gagal setelah dicoba ulang: tampilkan "coba lagi", bukan "khusus member".
   welcome: halaman AI Partner (bukan Beranda) → akun tanpa token mendapat token gratis sekali di model token. */
const AI_STATUS_TTL = 20 * 1000;
const aiStatusStore = { value: null, at: 0, inflight: null, welcomed: false, subs: new Set() };
const fetchAiStatus = async (welcome) => {
  let last = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, attempt * 2000));
    const d = await aiCall('status', welcome ? { welcome: true } : {});
    if (d.ok) return { loading: false, tier: d.tier || (d.active ? 'pro' : 'none'), reason: d.reason || null, trial: d.trial || null, tokens: d.tokens || null };
    last = d;
  }
  // code: kode singkat untuk admin (status HTTP atau 'jaringan'), supaya penyebab terlihat dari screenshot keluhan.
  return { loading: false, tier: 'error', reason: null, trial: null, tokens: null, code: last?.httpStatus || last?.status || 'tak-dikenal', detail: last?.detail || '' };
};
const loadAiStatus = ({ force = false, welcome = false } = {}) => {
  const st = aiStatusStore;
  const needWelcome = welcome && !st.welcomed;
  if (!force && !needWelcome && st.value && st.value.tier !== 'error' && Date.now() - st.at < AI_STATUS_TTL) return Promise.resolve(st.value);
  if (st.inflight && !needWelcome) return st.inflight;
  if (needWelcome) st.welcomed = true;
  st.inflight = fetchAiStatus(needWelcome).then(v => {
    st.value = v; st.at = Date.now(); st.inflight = null;
    st.subs.forEach(fn => fn(v));
    return v;
  });
  return st.inflight;
};
const useAiStatus = ({ welcome = false } = {}) => {
  const [state, setState] = useState(() => aiStatusStore.value && Date.now() - aiStatusStore.at < AI_STATUS_TTL
    ? aiStatusStore.value : { loading: true, tier: 'none', reason: null, trial: null, tokens: null });
  useEffect(() => {
    let alive = true;
    const set = (v) => { if (alive) setState(v); };
    aiStatusStore.subs.add(set);
    loadAiStatus({ welcome }).then(set);
    // Dipicu setelah pembayaran AI Partner lunas, supaya halaman langsung terbuka tanpa refresh.
    const onChange = () => loadAiStatus({ force: true });
    window.addEventListener('talqeeh:ai-status-changed', onChange);
    return () => { alive = false; aiStatusStore.subs.delete(set); window.removeEventListener('talqeeh:ai-status-changed', onChange); };
  }, []);
  return state;
};

/* Kartu untuk status yang bukan soal langganan: sesi login habis, atau status gagal dimuat. null kalau tidak berlaku. */
const AccessProblem = ({ status }) => {
  if (status.tier === 'error') {
    return (
      <div className="card-glass p-8 text-center max-w-xl mx-auto">
        <h3 className="font-display text-lg font-semibold text-ink mb-2">{t('Status langgananmu belum termuat')}</h3>
        <p className="text-sm text-ink-muted mb-5 leading-relaxed">
          {status.code === 'jaringan'
            ? t('Perangkat ini tidak tersambung ke server Talqeeh. Langgananmu aman.')
            : t('Server Talqeeh sedang tersendat. Langgananmu aman, coba muat lagi sebentar.')}
        </p>
        <button onClick={() => window.location.reload()} className="btn btn-primary text-sm px-6 py-3">{t('Muat ulang')}</button>
        {status.code === 'jaringan' && (
          <ul className="text-left text-[13px] text-ink-muted leading-relaxed mt-5 space-y-1 list-disc pl-5 max-w-sm mx-auto" data-network-tips>
            <li>{t('Ganti jaringan: WiFi ↔ data seluler.')}</li>
            <li>{t('Matikan VPN atau aplikasi pemblokir iklan sementara.')}</li>
            <li>{t('Buka talqeeh.id di browser lain (Chrome/Safari) atau tab baru.')}</li>
            <li>{t('Masih sama? Kirim screenshot ini ke admin Talqeeh.')}</li>
          </ul>
        )}
        {status.code && <div className="text-[11px] text-ink-soft mt-4 break-words" data-status-code>{t('kode {code}', { code: String(status.code) })}{status.detail ? ` · ${status.detail}` : ''}</div>}
      </div>
    );
  }
  if (status.tier === 'none' && status.reason === 'login') {
    return (
      <div className="card-glass p-8 text-center max-w-xl mx-auto">
        <h3 className="font-display text-lg font-semibold text-ink mb-2">{t('Masuk lagi dulu, ya')}</h3>
        <p className="text-sm text-ink-muted mb-5 leading-relaxed">{t('Sesi login di perangkat ini sudah habis. Masuk lagi dengan akun Google yang dipakai saat berlangganan, nanti langgananmu langsung terbuka.')}</p>
        <button onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-login'))} className="btn btn-primary text-sm px-6 py-3">{t('Masuk dengan Google')}</button>
      </div>
    );
  }
  return null;
};
const accessProblem = (status) => status.tier === 'error' || (status.tier === 'none' && status.reason === 'login');

/* ── Token AI ──
   Satu saldo untuk semua fitur AI: tiap pemakaian memotong token sesuai biaya aslinya, token tidak hangus.
   tokens = status.tokens dari server ({ balance, packs, guide }); null = model token belum berlaku. */
// "Cukup untuk apa?": saldo token diterjemahkan ke pemakaian yang gampang dibayangkan.
const TokenMeaning = ({ balance, guide }) => {
  const b = Math.max(0, balance || 0);
  const chats = Math.floor(b / (guide.chat || 100));
  const sets = Math.floor(b / (guide.generate || 600));
  if (b <= 0) return <p className="text-sm text-rose-300 mb-3" data-token-meaning>{t('Token kamu habis. Isi token supaya fitur AI bisa dipakai lagi. Materi dan hasil yang sudah dibuat tetap bisa dibuka.')}</p>;
  if (chats < 1) return <p className="text-sm text-rose-300 mb-3" data-token-meaning>{t('Tokenmu hampir habis, belum cukup untuk satu pesan ke tutor. Materi dan hasil yang sudah dibuat tetap bisa dibuka.')}</p>;
  return (
    <p className="text-sm text-ink-muted mb-3" data-token-meaning>
      {t('Cukup untuk sekitar {chats} pesan ke tutor, atau {sets} kali membuat ringkasan/kuis/flashcard.', { chats: formatTokens(chats), sets: formatTokens(sets) })}
    </p>
  );
};

/* Saldo token di header semua halaman anggota (model token). Warna menjelaskan kondisinya: biasa, hampir habis, habis.
   Diketuk → rincian saldo + beli token. Tidak tampil bila akun belum punya saldo token / model token tidak berlaku. */
// Akun tanpa batas (bebas kuota): simbol ∞ menggantikan saldo token.
const UnlimitedPill = ({ className = '', label = true }) => (
  <span data-token-unlimited title={t('Akun tanpa batas: pemakaian AI tidak memotong token')}
    className={`inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 px-2.5 md:px-3 py-1.5 text-xs flex-shrink-0 ${className}`}
    style={{ background: 'linear-gradient(135deg, rgba(201,168,106,0.20), rgba(62,207,142,0.14))' }}>
    <span aria-hidden="true" className="font-semibold leading-none text-gold-300" style={{ fontSize: '1.7em', marginTop: '-0.12em' }}>∞</span>
    {label && <span className="hidden sm:inline font-semibold text-gold-100">{t('Tanpa batas')}</span>}
    <span className="sr-only">{t('Token tanpa batas')}</span>
  </span>
);

const TokenMeter = () => {
  const status = useAiStatus();
  const [open, setOpen] = useState(false);
  if (status.unlimited) return <UnlimitedPill/>;
  const tk = status.tokens;
  if (!tk || typeof tk.balance !== 'number') return null;
  const balance = Math.max(0, tk.balance);
  const level = balance <= 0 ? 'empty' : balance < 5000 ? 'low' : 'ok';
  const tone = { ok: 'border-white/10 bg-white/[0.04] text-ink hover:border-emerald-500/40', low: 'border-amber-400/50 bg-amber-400/[0.10] text-amber-100', empty: 'border-rose-400/60 bg-rose-500/[0.12] text-rose-100' }[level];
  const hint = { ok: '', low: t('Hampir habis'), empty: t('Habis') }[level];
  return (
    <>
      <button onClick={() => setOpen(true)} data-token-meter={level} aria-label={t('Sisa token {n}', { n: formatTokens(balance) })}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 md:px-3 py-1.5 text-xs transition-colors flex-shrink-0 ${tone}`}>
        <Icon name="sparkles" className="w-3.5 h-3.5 flex-shrink-0"/>
        <span className="hidden sm:inline text-ink-muted">{t('Sisa token')}</span>
        <span className="font-semibold tabular-nums">{formatTokens(balance)}</span>
        <span className="sm:hidden text-ink-muted">token</span>
        {hint && <span className="hidden md:inline font-medium">· {hint}</span>}
      </button>
      <TokenShopModal open={open} onClose={() => setOpen(false)} tokens={tk}/>
    </>
  );
};

// `ringkas`: dibuka dari pengingat token habis → langsung pilihan isi ulang; paket, challenge, dan rincian pemakaian menyusul kalau diminta.
const TokenShopModal = ({ open, onClose, tokens, ringkas = false }) => {
  const [lengkap, setLengkap] = useState(false);
  const { session, canUpgrade, refreshMemberSession } = useAuth();
  const shop = useTokens();
  const settings = useAppSettings();
  const payOnline = !!settings.payOnline;
  // Pembeli baru sekaligus mendapat Library, jadi sesinya ikut dimuat ulang setelah lunas.
  const checkout = useCheckout({ plans: ['token'], enabled: open, onPaid: async () => { refreshAiStatus(); await refreshMemberSession(); onClose(); } });
  const offer = useBestOffer();
  // Tambahan token hanya untuk member yang sudah punya Library (akun gratis membeli paket utama).
  const hasLibrary = !!session && !canUpgrade;
  // Sejak Paket Termin: yang belum punya Library memilih 1 atau 2 termin, member Library memperpanjang.
  const termin = tokens?.termin || (shop?.dua ? { dua: shop.dua, perpanjang: shop.perpanjang } : null);
  const paketUtama = tokens?.packs || shop?.packs || [];
  const packs = !termin ? paketUtama : hasLibrary ? [termin.perpanjang] : [...paketUtama, termin.dua];
  /* Belum punya Library: paket terbesar adalah Paket Imtihan. Dibeli lewat halaman Gabung, tempat harga kupon, promo,
     mitra, dan kekeluargaan berlaku; di sini hanya ditampilkan harganya. */
  // Pembeli lama yang punya kupon atau datang lewat link mitra juga ke sana, supaya harga khususnya terpakai.
  const bigId = termin ? (hasLibrary ? null : paketUtama[0]?.id) : hasLibrary && !offer && !window.readAffiliateRef?.() ? null : [...packs].sort((a, b) => b.price - a.price)[0]?.id;
  const imtihan = imtihanBundle(settings, offer);
  // Harga khusus membawa token khususnya (sama dengan yang ditagih), bukan isi paket normal.
  const packOf = (p) => (p.id === bigId && offer?.tokens && imtihan.total < p.price ? { ...p, tokens: offer.tokens, refill: offer.refill, months: offer.months } : p);
  const buy = (p) => {
    if (p.id === bigId) {
      onClose();
      // Sudah di halaman Gabung: alamatnya dibuat berbeda supaya panel bayarnya terbuka lagi.
      const onGabung = window.location.hash.startsWith('#/gabung');
      navigate(`/gabung?plan=imtihan${onGabung ? `&buka=${Date.now()}` : ''}`);
      return;
    }
    if (ringkas) window.logFunnel?.('click_pay', `isi_${p.id}`);
    checkout.start('token', { pack: p.id, amount: p.price, ...(termin ? { isi: p } : {}) });
  };
  const addons = hasLibrary ? (tokens?.addons || shop?.addons || []) : [];
  // Harga yang benar-benar tampil: paket dengan harga khusus bisa lebih murah daripada isi ulang.
  const addonsCheaper = topupCheaper(addons, packs.map(packOf).map(p => (p.id === bigId ? { ...p, price: Math.min(imtihan.total, p.price) } : p)));
  const hemat = bestTopup(addons), pendek = ringkas && !lengkap && payOnline && addons.length > 0;
  const g = tokens?.guide || shop?.guide || {};
  const balance = tokens?.balance ?? null;
  const rows = [
    [t('Tanya tutor / Tanya AI'), t('±{n} per pesan', { n: formatTokens(g.chat || 100) })],
    [t("Terjemah & i'rab"), t('±{n} per kalimat', { n: formatTokens(g.analyze || 200) })],
    [t('Ringkasan, kuis, flashcard'), t('±{n} per pembuatan', { n: formatTokens(g.generate || 600) })],
    ['Live Caption', t('±{n} per menit', { n: formatTokens(g.livePerMinute || 70) })],
    [t('Talkhis muqarrar'), t('±{n} per muqarrar', { n: formatTokens(g.talkhis || 15000) })],
  ];
  return (
    <Modal open={open} onClose={onClose} size="md">
      <div className="p-6 md:p-8">
        {pendek && <div className="mb-5" data-isi-ringkas>
          <h2 className="font-display text-2xl font-semibold text-ink leading-snug pr-8">{balance > 0 ? t('Tokenmu tinggal {n}', { n: formatTokens(balance) }) : t('Tokenmu habis')}</h2>
          <p className="text-sm text-ink-muted leading-relaxed mt-2">{balance > 0 ? t('Isi sekarang supaya tidak terputus di tengah belajar.') : t('Fitur AI berhenti sampai tokenmu diisi lagi.')} {t('Pilih isi ulangnya, token masuk otomatis begitu lunas.')}</p>
        </div>}
        {!pendek && <div className="text-[11px] uppercase tracking-[0.18em] text-gold-400 mb-1.5">Token AI</div>}
        {!pendek && balance != null && (
          <div className="font-display text-3xl font-semibold text-ink mb-1">{formatTokens(Math.max(0, balance))} <span className="text-base text-ink-muted font-normal">token</span></div>
        )}
        {!pendek && balance != null && <TokenMeaning balance={balance} guide={g}/>}
        {!pendek && <p className="text-sm text-ink-muted mb-5">{TOKEN_RULES}</p>}

        {payOnline ? (
          <>
            {addons.length > 0 && (
              <>
                <div className="text-xs text-ink-soft mb-2">{t('Isi ulang token')} <span className="text-ink-soft">{addonsCheaper ? t('(lebih hemat untukmu, tanpa membayar Library lagi)') : t('(tanpa membayar Library lagi)')}</span></div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[...addons].sort((a, b) => (b.id === hemat?.id) - (a.id === hemat?.id) || a.price - b.price).map(p => (
                    <button key={p.id} onClick={() => buy(p)} disabled={checkout.status === 'creating'} data-addon={p.id}
                      className={`rounded-2xl border px-4 py-3 text-left transition-colors disabled:opacity-60 ${p.id === hemat?.id || addons.length === 1 ? 'col-span-2 border-gold-400 bg-gold-500/15 hover:bg-gold-500/20' : 'border-gold-500/30 bg-gold-500/[0.06] hover:bg-gold-500/[0.12]'}`}>
                      <div className="text-[11px] text-gold-300 mb-0.5">{p.name}{p.id === hemat?.id && <b> · {t('Paling hemat per token')}</b>}</div>
                      <div className="font-display text-xl font-semibold text-ink">+{formatTokens(p.tokens)} <span className="text-xs text-ink-muted font-normal">token</span></div>
                      <div className="text-sm text-gold-200">{formatRupiah(p.price)}</div>
                      <div className="text-[11px] text-ink-muted mt-0.5">{g.talkhis && p.tokens >= g.talkhis
                        ? t('≈ {chats} pesan tutor atau {talkhis} talkhis', { chats: formatTokens(Math.floor(p.tokens / (g.chat || 100))), talkhis: Math.floor(p.tokens / g.talkhis) })
                        : t('≈ {chats} pesan tutor', { chats: formatTokens(Math.floor(p.tokens / (g.chat || 100))) })}</div>
                      {p.id === hemat?.id && <div className="text-[12px] font-medium text-gold-200 mt-1">{t('Hemat {amount} dibanding harga {name}', { amount: formatRupiah(hemat.saving), name: hemat.ref })}</div>}
                    </button>
                  ))}
                </div>
              </>
            )}
            {!pendek && <><div className="text-xs text-ink-soft mb-2">{termin && hasLibrary ? t('Perpanjang, semua Bank Talkhis terbuka lagi') : addons.length ? t('Paket token (sudah termasuk Library)') : t('Beli token')}</div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {packs.map(packOf).map(p => (
                <button key={p.id} onClick={() => buy(p)} disabled={checkout.status === 'creating'} data-pack={p.id}
                  className={`rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12] px-4 py-3 text-left transition-colors disabled:opacity-60 ${packs.length === 1 ? 'col-span-2' : ''}`}>
                  <div className="text-[11px] text-emerald-300 mb-0.5">{p.name}</div>
                  <div className="font-display text-xl font-semibold text-ink">{formatTokens(p.tokens)} <span className="text-xs text-ink-muted font-normal">token</span></div>
                  {packMonthly(p) && <div className="text-[11px] text-ink-muted">+ {packTail(p)}</div>}
                  {termin && <div className="text-[11px] text-ink-muted">+ {t('semua Bank Talkhis {n} bulan', { n: p.months })}</div>}
                  <div className="text-sm text-emerald-200">
                    {p.id === bigId && imtihan.total < p.price && <span className="text-ink-soft line-through mr-1.5">{formatRupiah(p.price)}</span>}
                    {formatRupiah(p.id === bigId ? Math.min(imtihan.total, p.price) : p.price)}
                    {p.id === bigId && imtihan.total < p.price && imtihan.promo && <span className="block text-[11px] text-emerald-300" data-potongan>{imtihan.promo.name}</span>}
                  </div>
                </button>
              ))}
            </div>
            </>}
            <PurchaseNote className={pendek ? 'mb-4' : '-mt-2 mb-5'}/>
          </>
        ) : <div className="text-sm text-ink-muted mb-5">{t('Pembayaran online belum dibuka. Hubungi admin untuk membeli token.')}</div>}
        {/* Alternatif gratis (challenge) di bawah pilihan beli, supaya tidak menyaingi tombol isi token. */}
        {checkout.status === 'creating' && <div className="text-xs text-ink-muted mb-3">{t('Menyiapkan tagihan…')}</div>}
        {checkout.status === 'error' && <div className="text-xs text-rose-300 mb-3">{checkout.error}</div>}
        {(checkout.status === 'waiting' || checkout.status === 'timeout') && (
          <div className="text-xs text-ink-muted mb-3">
            {t('Menunggu pembayaran… token masuk otomatis setelah lunas.')}{' '}
            <button onClick={checkout.reopen} className="text-emerald-300 underline underline-offset-2">{t('Lanjutkan pembayaran')}</button>
            {' · '}<button onClick={checkout.cancel} className="hover:text-ink underline underline-offset-2">{t('Batalkan')}</button>
          </div>
        )}

        {pendek ? (
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn btn-ghost flex-1 justify-center text-sm py-3">{t('Nanti')}</button>
            <button type="button" onClick={() => setLengkap(true)} className="btn btn-ghost flex-1 justify-center text-sm py-3" data-isi-lengkap>{t('Pilihan lain')}</button>
          </div>
        ) : <>
        <a href="/challenge" onClick={(e) => { e.preventDefault(); onClose(); window.navigate ? window.navigate('/challenge') : (window.location.href = '/challenge'); }}
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm hover:bg-emerald-500/15" data-challenge-promo>
          <span><b className="text-emerald-200">{t('Dapat 25.000 token gratis:')}</b> <span className="text-ink-muted">{t('upload story atau reels tentang Talqeeh.')}</span></span>
          <span className="text-emerald-200 font-semibold whitespace-nowrap">{t('Ikut →')}</span>
        </a>
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="text-xs text-ink-soft mb-2.5">{t('Kira-kira pemakaian token')}</div>
          <div className="space-y-2">
            {rows.map(([name, price]) => (
              <div key={name} className="flex items-start justify-between gap-3 text-sm">
                <span className="text-ink">{name}</span>
                <span className="text-emerald-200 flex-shrink-0 text-right">{price}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-ink-soft leading-relaxed mt-3">{t('Angka perkiraan. Potongan sebenarnya mengikuti panjang materi dan jawaban AI. Membuka materi, flashcard, dan hasil yang sudah dibuat tidak memakai token.')}</p>
        </div>
        </>}
        <CheckoutPayModal checkout={checkout} email={session?.email}/>
      </div>
    </Modal>
  );
};

// Pil saldo + pintu ke "Beli token". Tidak tampil kalau model token belum berlaku untuk akun ini.
const TokenBadge = ({ tokens, className = '' }) => {
  const [open, setOpen] = useState(false);
  const status = useAiStatus();
  if (status.unlimited) return <UnlimitedPill className={className}/>;
  if (!tokens) return null;
  const balance = Math.max(0, tokens.balance || 0);
  const low = balance < 2000;
  return (
    <>
      <button onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 text-xs rounded-full border px-3 py-1.5 transition-colors ${low ? 'border-amber-400/40 bg-amber-400/[0.08] text-amber-200' : 'border-white/10 bg-white/[0.03] text-ink-muted hover:text-ink'} ${className}`}>
        <Icon name="sparkles" className="w-3.5 h-3.5"/>
        Token: <span className="font-medium text-ink">{formatTokens(balance)}</span>
        <span className="text-emerald-300">{low ? t('Beli token') : t('Lihat')}</span>
      </button>
      <TokenShopModal open={open} onClose={() => setOpen(false)} tokens={tokens}/>
    </>
  );
};

/* ── Pengumuman model token ──
   Muncul sekali per browser saat membuka website, selama model token berlaku (settings.tokens ada). Tidak tampil di admin. */
const TOKEN_ANNOUNCE_KEY = 'talqeeh_token_announce_v2';  // v2: desain baru, tampil lagi sekali ke semua orang
const tokenAnnounceSeen = () => { try { return !!localStorage.getItem(TOKEN_ANNOUNCE_KEY); } catch { return true; } };

const TokenAnnouncement = () => {
  const shop = useTokens();
  const path = useRoute();
  const auth = window.useAuth ? window.useAuth() : {};
  const [dismissed, setDismissed] = useState(false);
  // Halaman yang punya tujuan sendiri (admin, event, seminar) tidak ditimpa pengumuman ini.
  // Pengumuman tetap muncul begitu pengunjung pindah ke halaman lain.
  // Halaman Gabung dari tautan mitra (?ref=) punya popup undangan harga khusus sendiri.
  const p = String(path || '');
  const quiet = ['/admin', '/panitia', '/event', '/seminar', '/materi-imtihan'].some(q => p.startsWith(q))
    || (p.startsWith('/gabung') && (/[?&]ref=/.test(p) || !!window.readAffiliateRef?.()));
  /* Pengumuman perubahan ke model token ditujukan untuk MEMBER LAMA (Library/berbayar) yang perlu tahu paket lamanya
     aman. Pengunjung dan akun gratis baru tidak perlu: harga sudah ada di landing & halaman paket, dan akun baru disambut
     kabar token gratis. Lewat pengatur pop-up (popup-gate.js): maksimal satu pop-up otomatis per kunjungan. */
  const oldMember = !!auth?.session && auth.session.tier && auth.session.tier !== 'free';
  const open = usePopupTurn('tokenAnnounce', !!shop && !shop.dua && !quiet && oldMember && !dismissed && !tokenAnnounceSeen());
  const close = () => {
    try { localStorage.setItem(TOKEN_ANNOUNCE_KEY, new Date().toISOString()); } catch {}
    setDismissed(true);
    window.dispatchEvent(new Event('talqeeh:token-announce-closed'));
  };
  // Esc menutup; halaman di belakang tidak ikut bergulir selama pop-up terbuka.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);
  if (!open || !shop) return null;
  const big = shop.big, small = shop.small;
  const perks = [
    ['sparkles', t('Semua fitur AI terbuka'), t('tanpa batas harian')],
    ['check', t('Token tidak hangus'), t('habis, tinggal isi lagi')],
    ['bookOpen', t('Library selamanya'), t('ikut di setiap paket')],
  ];
  return (
    <div className="fixed inset-0 z-[180] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="token-announce-title">
      <style>{`@keyframes ta-up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}@keyframes ta-glow{0%,100%{opacity:.55}50%{opacity:1}}`}</style>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close}/>
      <div className="relative w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] overflow-hidden border border-white/10 bg-[#0f1311] shadow-2xl"
        style={{ animation: 'ta-up .35s ease-out' }}>
        <div className="overflow-y-auto">
          {/* Kepala */}
          <div className="relative px-6 pt-7 pb-6 text-center overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 50% 0%, rgba(62,207,142,0.28), rgba(201,168,106,0.10) 55%, transparent 80%)' }}>
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full blur-3xl" style={{ background: 'rgba(62,207,142,0.25)', animation: 'ta-glow 3s ease-in-out infinite' }}/>
            <button onClick={close} aria-label={t('Tutup')} className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center">
              <Icon name="x" className="w-4 h-4"/>
            </button>
            <div className="relative inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-300 mb-4">
              ✨ {t('Baru di Talqeeh')}
            </div>
            <h2 id="token-announce-title" className="relative font-display text-[28px] sm:text-3xl font-bold leading-[1.15] text-ink">
              {t('AI Talqeeh sekarang')}<br/>{t('pakai')} <span style={{ background: 'linear-gradient(135deg,#3ecf8e,#c9a86a)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>token</span>
            </h2>
            <p className="relative text-sm text-ink-muted mt-2">{t('Bayar sesuai pemakaian. Tanpa masa aktif, tanpa langganan.')}</p>
          </div>

          {/* Paket */}
          <div className="px-5 grid grid-cols-2 gap-3">
            <div className="relative rounded-2xl p-4 border-2 border-emerald-400/60 bg-emerald-500/[0.09]">
              <div className="absolute -top-2.5 left-3 rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">{t('Paling hemat')}</div>
              <div className="text-[13px] font-semibold text-emerald-200 mt-1">{big.name}</div>
              <div className="font-display text-xl font-bold text-ink mt-1">{formatRupiah(big.price)}</div>
              <div className="text-[12px] text-ink mt-2 leading-snug"><b>{formatTokens(big.tokens)}</b> token</div>
              {packMonthly(big) && <div className="text-[11px] text-emerald-300 leading-snug">{t('+ bulan depan diisi sampai {n}', { n: formatTokens(big.refill) })}</div>}
            </div>
            <div className="rounded-2xl p-4 border border-white/10 bg-white/[0.03]">
              <div className="text-[13px] font-semibold text-gold-300 mt-1">{small.name}</div>
              <div className="font-display text-xl font-bold text-ink mt-1">{formatRupiah(small.price)}</div>
              <div className="text-[12px] text-ink mt-2 leading-snug"><b>{formatTokens(small.tokens)}</b> token</div>
              <div className="text-[11px] text-ink-soft leading-snug">{t('sekali, tanpa isi ulang')}</div>
            </div>
          </div>

          {/* Keuntungan */}
          <div className="px-5 mt-4 grid grid-cols-3 gap-2">
            {perks.map(([icon, title, sub]) => (
              <div key={title} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-2 py-3 text-center">
                <Icon name={icon} className="w-4 h-4 text-emerald-300 mx-auto mb-1.5"/>
                <div className="text-[11.5px] font-medium text-ink leading-tight">{title}</div>
                <div className="text-[10.5px] text-ink-soft leading-tight mt-0.5">{sub}</div>
              </div>
            ))}
          </div>

          {/* Member lama & akun baru */}
          <div className="px-5 mt-4 mb-5 space-y-2">
            <div className="flex gap-3 rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-3.5 py-3">
              <Icon name="crown" className="w-4 h-4 text-gold-300 flex-shrink-0 mt-0.5"/>
              <div className="text-[12.5px] leading-snug text-ink-muted">
                <span className="text-ink font-medium">{t('Member lama tetap aman.')}</span> {t('Paket lamamu jadi {n} token yang diisi ulang tiap bulan selama masa paketmu. Member Library: Library selamanya + hadiah token.', { n: formatTokens(shop.legacy?.imtihan || 30000) })}
              </div>
            </div>
            {shop.free > 0 && (
              <div className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3">
                <Icon name="heart" className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/>
                <div className="text-[12.5px] leading-snug text-ink-muted"><span className="text-ink font-medium">{t('Akun baru?')}</span> {t('Dapat {n} token gratis untuk mencoba AI Partner.', { n: formatTokens(shop.free) })}</div>
              </div>
            )}
          </div>
        </div>

        {/* Tombol selalu terlihat */}
        <div className="border-t border-white/[0.07] bg-[#0f1311] px-5 pt-3.5 flex gap-3" style={{ paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={close} className="btn btn-ghost flex-1 justify-center text-sm py-3">{t('Nanti saja')}</button>
          <button onClick={() => { close(); navigate('/gabung'); }} className="btn btn-primary flex-[1.4] justify-center text-sm py-3 font-semibold">
            {t('Lihat paket')} <Icon name="arrowRight" className="w-4 h-4"/>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Pemberitahuan token di akun ──
   Hadiah member Library, jatah bulanan member lama, konversi paket lama, token gratis, dan token dari admin (ledger, lihat
   tokenNews di api/_lib/tokens.js). Tiap pemberitahuan tampil sekali per browser, sesudah pengumuman model token ditutup. */
const TOKEN_NEWS_KEY = 'talqeeh_token_news_seen';
const readSeenNews = () => { try { return JSON.parse(localStorage.getItem(TOKEN_NEWS_KEY) || '[]'); } catch { return []; } };
const markNewsSeen = (ids) => {
  try { localStorage.setItem(TOKEN_NEWS_KEY, JSON.stringify([...new Set([...readSeenNews(), ...ids])].slice(-100))); } catch {}
};
const newsCopy = (n) => {
  const amount = formatTokens(n.amount);
  if (n.reason === 'gift') return { icon: 'crown', title: t('Hadiah untukmu: {amount} token', { amount }), text: t('Terima kasih sudah jadi member Library Talqeeh. Library-mu sekarang berlaku selamanya, dan token ini bisa langsung kamu pakai untuk mencoba semua fitur AI Partner.') };
  if (String(n.reason).startsWith('reset:')) {
    const [k, total] = String(n.reason).slice(6).split('/');
    return { icon: 'refresh', title: total && total !== '1' ? t('Jatah token bulan ke-{k} dari {total} sudah masuk', { k, total }) : t('Jatah token bulan ke-{k} sudah masuk', { k }), text: t('Paket lamamu sekarang memakai token. Saldomu diisi ulang (+{amount} token) dan akan diisi lagi tiap bulan selama masa paketmu berjalan. Token yang kamu beli sendiri tidak terhapus.', { amount }) };
  }
  if (n.reason === 'convert') return { icon: 'refresh', title: t('Paket lamamu jadi {amount} token', { amount }), text: t('Pembelianmu sebelumnya sudah dikonversi jadi token. Pakai untuk fitur AI apa saja, token tidak hangus.') };
  if (String(n.id).startsWith('bonus-setia:')) return { icon: 'heart', title: t('+{amount} token bonus pelanggan setia', { amount }), text: t('Terima kasih sudah berkali-kali belajar bareng Talqeeh. Token sudah masuk ke akunmu dan bisa langsung dipakai.') };
  if (String(n.id).startsWith('piala:')) return { icon: 'heart', title: t('+{amount} token hadiah Piala Talqeeh', { amount }), text: t('Token sudah masuk ke akunmu dan bisa langsung dipakai.') };
  if (String(n.id).startsWith('murajaah:')) return { icon: 'heart', title: t("+{amount} token karena mencoba Muraja'ah", { amount }), text: t('Token sudah masuk ke akunmu dan bisa langsung dipakai.') };
  if (n.reason === 'free') return { icon: 'heart', title: t('Selamat datang! {amount} token gratis', { amount }), text: t('Untuk mencoba AI Partner dari materimu sendiri, misalnya ringkasan dan tanya tutor.') };
  return { icon: 'sparkles', title: t('+{amount} token dari admin Talqeeh', { amount }), text: t('Token sudah masuk ke akunmu dan bisa langsung dipakai.') };
};

/* ── Pengingat token: bawa ke pembelian ──
   - Akun gratis (belum punya Library) yang token gratisnya hampir/sudah habis → ajak ambil Paket Imtihan (halaman Gabung,
     tempat harga kupon/mitra/event dihitung).
   - Pembeli (punya Library) yang tokennya menipis/habis → langsung pilihan isi ulang (TokenShopModal ringkas), sekali ketuk ke tagihan.
   Muncul lebih awal daripada menunggu fitur ditolak, lewat pengatur pop-up (satu per kunjungan) dan dijeda per akun:
   habis = sekali sehari, menipis = tiap 3 hari. Aturannya murni di src/token-nudge.js (dites). */
const TokenNudge = () => {
  const status = useAiStatus();
  const { session } = useAuth();
  const path = useRoute();
  const shop = useTokens();
  const [dismissed, setDismissed] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  // Jenis yang sedang ditampilkan. Disimpan terpisah: begitu tampil langsung dicatat "sudah diingatkan", jadi `open` bisa berubah
  // false waktu saldo dimuat ulang atau pindah halaman, padahal pop-upnya belum ditutup.
  const [tampil, setTampil] = useState(null);
  const pack = shop?.imtihanPack || shop?.big, offer = useBestOffer();
  const harga = Math.min(offer?.price || Infinity, pack?.price || Infinity), promo = usePromoHarga(harga);
  useEffect(() => {
    const buka = () => setShopOpen(true);
    window.addEventListener('talqeeh:isi-token', buka);
    return () => window.removeEventListener('talqeeh:isi-token', buka);
  }, []);
  const tk = status.tokens;
  const sekarang = !status.unlimited && tk && typeof tk.balance === 'number' && session?.code
    ? nudgeKind({ balance: tk.balance, hasLibrary: session.tier !== 'free' }) : null;
  const quiet = /^\/(admin|onboarding|gabung|panitia|seminar|event)/.test(String(path || ''));
  const due = sekarang && nudgeDue(readNudge(session.code), sekarang);
  const open = usePopupTurn('tokenNudge', !!due && !quiet && !dismissed && !shopOpen);
  useEffect(() => { if (open) { writeNudge(session.code, sekarang); window.logFunnel?.('paywall', `nudge_${sekarang}`); setTampil(sekarang); } }, [open]);
  if (shopOpen) return <TokenShopModal open ringkas onClose={() => setShopOpen(false)} tokens={tk}/>;
  if (!tampil || dismissed || quiet || !tk) return null;
  const kind = tampil;
  if (kind.startsWith('paid')) return <TokenShopModal open ringkas onClose={() => setDismissed(true)} tokens={tk}/>;
  const balance = Math.max(0, tk.balance);
  const close = () => setDismissed(true);
  const title = kind === 'free_empty' ? t('Token gratismu sudah habis') : t('Token gratismu tinggal {n}', { n: formatTokens(balance) });
  const go = () => {
    window.logFunnel?.('click_pay', `nudge_${kind}`);
    setDismissed(true);
    navigate('/gabung?plan=imtihan');
  };
  const keDiskon = (jalur) => { window.logFunnel?.('paywall', `nudge_${jalur}`); setDismissed(true); };
  return (
    <Modal open onClose={close} size="md">
      <div className="p-6 md:p-8" data-token-nudge={kind}>
        <div className={`w-11 h-11 rounded-2xl mb-3 flex items-center justify-center border ${balance <= 0 ? 'bg-rose-500/12 border-rose-400/30' : 'bg-amber-400/12 border-amber-400/30'}`}>
          <Icon name="sparkles" className="w-5 h-5" style={{ stroke: balance <= 0 ? '#fda4af' : '#fcd34d' }}/>
        </div>
        <h2 className="font-display text-xl font-semibold text-ink leading-snug mb-2">{title}</h2>
            <p className="text-sm text-ink-muted leading-relaxed">{t('Kamu sudah merasakan AI Partner. Lanjutkan belajar tanpa terputus sampai imtihan dengan {pack}:', { pack: pack?.name || 'Paket Imtihan' })}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-ink">
              <li className="flex gap-2"><Icon name="check" className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ stroke: '#6ee7b7' }}/>{t('Library selamanya: semua maddah & bank soal')}</li>
              {pack && <li className="flex gap-2"><Icon name="check" className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ stroke: '#6ee7b7' }}/>{imtihanAi(pack)}</li>}
              <li className="flex gap-2"><Icon name="check" className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ stroke: '#6ee7b7' }}/>{t("Talkhis, simulasi syafawi & tahriri, i'rab, tutor")}</li>
            </ul>
        {/* Cara mendapat harga lebih murah, sama dengan di halaman harga. Hilang sendiri kalau promonya tidak berlaku untuk akun ini. */}
        {pack && <LebihMurah price={harga} tokens={offer?.tokens || pack.tokens} promo={promo} onMain={() => keDiskon('main')}
          onStory={() => { keDiskon('story'); navigate('/gabung?plan=imtihan&story=1'); }}/>}
        <div className="flex gap-3 mt-5">
          <button onClick={go} className="btn btn-primary flex-1 justify-center text-sm py-3" data-token-nudge-go>
            {`${t('Lihat {name}', { name: pack?.name || t('paket') })}${pack ? ` · ${formatRupiah(harga)}` : ''}`}
          </button>
          <button onClick={close} className="btn btn-ghost justify-center text-sm py-3 px-5">{t('Nanti')}</button>
        </div>
      </div>
    </Modal>
  );
};

/* Pengingat yang menetap di bawah header: pop-upnya paling banyak sekali sehari dan kalah oleh pop-up lain, bar ini selalu ada selama
   tokennya habis/menipis. useTokenBar dipakai EventBanner (layout.jsx) supaya tidak ada dua bar sekaligus. */
const TUTUP_BAR = 'talqeeh_bar_token';
const useTokenBar = () => {
  const status = useAiStatus(), { session, canUpgrade } = useAuth(), path = useRoute(), shop = useTokens();
  const [tutup, setTutup] = useState(() => { try { return sessionStorage.getItem(TUTUP_BAR); } catch { return null; } });
  const balance = status.tokens?.balance, pembeli = !canUpgrade;
  const kind = !status.unlimited && typeof balance === 'number' && session?.code ? nudgeKind({ balance, hasLibrary: pembeli }) : null;
  const mulai = pembeli ? shop?.addons?.[0]?.price : shop?.small?.price;
  if (!mulai || !barTampil({ kind, path, tutup })) return null;
  return { kind, balance: Math.max(0, balance), pembeli, mulai, onClose: () => { setTutup(kind); try { sessionStorage.setItem(TUTUP_BAR, kind); } catch {} } };
};
const TokenBar = ({ kind, balance, pembeli, mulai, onClose }) => {
  const shop = useTokens(), pack = shop?.imtihanPack || shop?.big, { termurah } = usePromoHarga(pack?.price || 0), rapi = (n) => formatRupiah(n).replace(/\s/g, '\u00a0');
  const ambil = () => {
    window.logFunnel?.('paywall', `bar_${kind}`);
    if (pembeli) window.dispatchEvent(new Event('talqeeh:isi-token')); else navigate('/gabung');
  };
  const harga = rapi(mulai), diskon = !pembeli && termurah > 0;
  return (
    <window.BarPromo data-token-bar={kind} judul={balance > 0 ? t('Tokenmu tinggal {n}', { n: formatTokens(balance) }) : t('Tokenmu habis')} cta={pembeli ? t('Isi token') : diskon ? t('Lihat caranya') : t('Lihat paket')} onTake={ambil} onClose={onClose}>
      <span>{diskon ? t('Ada cara dapat diskon: {pack} jadi {price}.', { pack: pack.name, price: rapi(termurah) }) : pembeli ? t('Isi ulang mulai {price}, langsung bisa dipakai lagi.', { price: harga }) : t('Lanjut pakai AI, paket mulai {price}.', { price: harga })}</span>
    </window.BarPromo>
  );
};

// Kabar token baru (token gratis akun baru, isi ulang, bonus). Lewat pengatur pop-up: satu pop-up otomatis per kunjungan.
const TokenNews = () => {
  const status = useAiStatus();
  const path = useRoute();
  const [dismissed, setDismissed] = useState(false);
  const seen = readSeenNews();
  const fresh = (status.tokens?.news || []).filter(n => n.amount > 0 && !seen.includes(n.id));
  const quiet = /^\/(admin|onboarding|gabung|panitia|seminar)/.test(String(path || ''));
  const turn = usePopupTurn('tokenNews', !dismissed && !quiet && fresh.length > 0);
  if (!turn) return null;
  const main = newsCopy(fresh[0]);
  const close = () => { markNewsSeen(fresh.map(n => n.id)); setDismissed(true); };
  return (
    <Modal open onClose={close} size="md">
      <div className="p-6 md:p-8">
        <div className="w-11 h-11 rounded-2xl mb-3 flex items-center justify-center bg-gold-500/12 border border-gold-500/25">
          <Icon name={main.icon} className="w-5 h-5 text-gold-300"/>
        </div>
        <h2 className="font-display text-xl font-semibold text-ink leading-snug mb-2">{main.title}</h2>
        <p className="text-sm text-ink-muted leading-relaxed">{main.text}</p>
        {fresh.length > 1 && (
          <ul className="mt-4 space-y-1.5 text-sm">
            {fresh.slice(1).map(n => <li key={n.id} className="flex gap-2 text-ink-muted"><Icon name="check" className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/>{newsCopy(n).title}</li>)}
          </ul>
        )}
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-sm text-ink-muted">{t('Saldo tokenmu')}</span>
          <span className="font-display text-xl font-semibold text-emerald-300">{formatTokens(Math.max(0, status.tokens?.balance || 0))}</span>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={() => { close(); navigate('/ai-partner'); }} className="btn btn-primary flex-1 justify-center text-sm py-3">{t('Pakai di AI Partner')}</button>
          <button onClick={close} className="btn btn-ghost flex-1 justify-center text-sm py-3">{t('Nanti saja')}</button>
        </div>
      </div>
    </Modal>
  );
};

// Layar upgrade (upgrade-wall.jsx). reason menentukan judulnya: irab, tutor, syafawi, prompt, materi, ocr, pdf, talkhis, preview.
const openAiUpgrade = (reason) =>
  window.dispatchEvent(new CustomEvent('talqeeh:upgrade-wall', { detail: { reason: typeof reason === 'string' ? reason : 'default' } }));

// Muat ulang status akses (mis. sisa jatah cicip) di semua komponen yang memakai useAiStatus.
const refreshAiStatus = () => window.dispatchEvent(new Event('talqeeh:ai-status-changed'));

/* Jatah cicip fitur pelanggan di materi coba gratis (server: TRIAL_TASTE). which = 'irab' | 'tutor'.
   can = boleh dipakai sekarang; left/limit untuk ditampilkan. Pelanggan: selalu boleh. */
const trialTaste = (access, which) => {
  if (access?.tier === 'pro') return { can: true, pro: true, left: null, limit: null };
  const tr = access?.trial || {};
  const left = Number.isFinite(tr[`${which}_left`]) ? tr[`${which}_left`] : 0;
  const limit = Number.isFinite(tr[`${which}_limit`]) ? tr[`${which}_limit`] : 0;
  return { can: !!access?.isTrialSet && left > 0, pro: false, left, limit, onTrialSet: !!access?.isTrialSet };
};

const maddahName = (id) => {
  if (!id) return null;
  const m = window.getMaddahById?.(id) || window.getMahadMaddahById?.(id);
  return m?.name || null;
};

const ARABIC_RE = /[؀-ۿ]/;
const ARABIC_CHARS_RE = /[؀-ۿ]/g;
const hasArabic = (text) => ARABIC_RE.test(text || '');
// Paragraf dianggap Arab kalau mayoritas hurufnya Arab.
const isMostlyArabic = (text) => {
  const letters = (text || '').replace(/[\s\d\p{P}]/gu, '');
  if (!letters) return false;
  return ((text.match(ARABIC_CHARS_RE) || []).length / letters.length) > 0.5;
};

/* ── Suara (text-to-speech) ──
   Memakai suara bawaan perangkat (gratis). Teks dipecah per bahasa: bagian Arab dibaca suara Arab,
   bagian Latin dibaca suara Indonesia — masing-masing suara native terbaik yang tersedia
   (Natural/Neural/Google/Enhanced lebih dulu). Dibacakan per kalimat supaya bisa dijeda & dilanjutkan
   di semua browser (pause() bawaan tidak andal di Android), dan tidak terhenti di kalimat panjang (bug Chrome). */
const TTS_RATE_KEY = 'talqeeh_tts_rate';
const TTS_RATES = [{ id: 0.8, label: '0.8×' }, { id: 1, label: '1×' }, { id: 1.2, label: '1.2×' }];
const TTS_BASE_RATE = { ar: 0.85, id: 1 };

const isVoiceLang = (v, lang) => (lang === 'ar' ? /^ar([-_]|$)/i : /^(id|in)([-_]|$)/i).test(v.lang || '');
const rankVoice = (v, lang) => {
  const name = v.name || '';
  let score = 0;
  if (/natural|neural|online|premium|enhanced|wavenet|siri/i.test(name)) score += 100;
  if (/google/i.test(name)) score += 60;
  if (v.localService === false) score += 5; // suara cloud umumnya lebih natural
  if (/compact|espeak|eloquence|novelty/i.test(name)) score -= 50;
  if (lang === 'ar') {
    if (/[-_](SA|001)$/i.test(v.lang)) score += 20; else if (/[-_]EG$/i.test(v.lang)) score += 18; else score += 5;
    if (/maged|majed|tarik|laila|hamed|zariyah|salma|shakir|naayf|hoda/i.test(name)) score += 15;
  } else if (/gadis|ardi|damayanti|andika/i.test(name)) score += 15;
  return score;
};
const pickVoice = (voices, lang) =>
  voices.filter(v => isVoiceLang(v, lang)).sort((a, b) => rankVoice(b, lang) - rankVoice(a, lang))[0] || null;

// Bersihkan markdown/simbol supaya tidak ikut dibaca.
const cleanForSpeech = (text) => String(text || '')
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/https?:\/\/\S+/g, ' ')
  .replace(/^\s*(#{1,6}|>|↳|[-*•]|\d+\.)\s*/gm, '')
  .replace(/\|/g, ', ').replace(/^[\s,:-]+$/gm, '')
  .replace(/[*_`~#]/g, '')
  .replace(/[→⇒←↔]/g, ', ')
  .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
  .replace(/[ \t]+/g, ' ')
  .trim();

// Pecah teks jadi potongan berbahasa sama (ar / id), lalu per kalimat (maks ±180 huruf).
const segmentForSpeech = (text) => {
  const runs = [];
  for (const line of cleanForSpeech(text).split(/\n+/)) {
    for (const word of line.split(/\s+/).filter(Boolean)) {
      const lang = /[\u0600-\u06FF]/.test(word) ? 'ar' : /[A-Za-z]/.test(word) ? 'id' : null;
      const last = runs[runs.length - 1];
      if (last && (lang === null || last.lang === lang) && !last.lineEnd) last.text += ' ' + word;
      else runs.push({ lang: lang || last?.lang || 'id', text: word });
    }
    if (runs.length) runs[runs.length - 1].lineEnd = true;
  }
  const out = [];
  for (const r of runs) {
    const parts = r.text.match(/[^.!?؟،؛:;]+[.!?؟،؛:;]*\s*/g) || [r.text];
    let buf = '';
    for (const part of parts) {
      if (buf && (buf + part).length > 180) { out.push({ lang: r.lang, text: buf.trim() }); buf = ''; }
      buf += part;
    }
    if (buf.trim() && /[\p{L}\p{N}]/u.test(buf)) out.push({ lang: r.lang, text: buf.trim() });
  }
  return out;
};

const TTS = (() => {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const listeners = new Set();
  let voices = { ar: null, id: null };
  let state = { status: 'idle', key: null, label: '', index: 0, total: 0, rate: 1, voices };
  let segments = [];
  let current = 0; // id ucapan yang sedang aktif; 0 = tidak ada
  let seq = 0;
  try { const r = Number(localStorage.getItem(TTS_RATE_KEY)); if (TTS_RATES.some(x => x.id === r)) state.rate = r; } catch {}

  const emit = (patch) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const loadVoices = () => {
    if (!synth) return;
    const all = synth.getVoices();
    voices = { ar: pickVoice(all, 'ar'), id: pickVoice(all, 'id') };
    emit({ voices });
  };
  if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }

  const playFrom = (i) => {
    if (i >= segments.length) { current = 0; emit({ status: 'idle', key: null, index: 0, total: 0 }); return; }
    const seg = segments[i];
    const u = new SpeechSynthesisUtterance(seg.text);
    const voice = voices[seg.lang];
    if (voice) u.voice = voice;
    u.lang = voice?.lang || (seg.lang === 'ar' ? 'ar-SA' : 'id-ID');
    u.rate = TTS_BASE_RATE[seg.lang] * state.rate;
    const id = ++seq;
    current = id;
    const next = () => { if (current === id && state.status === 'playing') playFrom(i + 1); };
    u.onend = next;
    u.onerror = next;
    TTS._utterance = u; // simpan referensi: Chrome kadang tidak memanggil onend kalau ucapan terkena GC
    emit({ index: i });
    synth.speak(u);
  };

  return {
    supported: !!synth,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    get: () => state,
    hasVoice: (lang) => !!voices[lang],
    // Mengembalikan false bila teks tidak bisa dibacakan (mis. teks Arab tapi perangkat tanpa suara Arab).
    speak: (text, { key = text, label = '' } = {}) => {
      if (!synth) return false;
      let segs = segmentForSpeech(text);
      const missingArabic = segs.some(x => x.lang === 'ar') && !voices.ar && synth.getVoices().length > 0;
      if (missingArabic) segs = segs.filter(x => x.lang !== 'ar');
      if (!segs.length) return false;
      current = 0;
      synth.cancel();
      segments = segs;
      emit({ status: 'playing', key, label: label || cleanForSpeech(text).slice(0, 80), total: segs.length, index: 0 });
      playFrom(0);
      return !missingArabic;
    },
    pause: () => {
      if (state.status !== 'playing') return;
      current = 0;
      emit({ status: 'paused' });
      synth.cancel();
    },
    resume: () => {
      if (state.status !== 'paused') return;
      emit({ status: 'playing' });
      playFrom(state.index); // ulang dari awal kalimat yang terjeda
    },
    stop: () => { current = 0; synth?.cancel(); emit({ status: 'idle', key: null, index: 0, total: 0 }); },
    setRate: (rate) => {
      try { localStorage.setItem(TTS_RATE_KEY, String(rate)); } catch {}
      emit({ rate });
      if (state.status === 'playing') { current = 0; synth.cancel(); playFrom(state.index); }
    },
    // iOS hanya mengizinkan suara yang dimulai dari ketukan: "buka kunci" saat tombol ditekan.
    unlock: () => { if (synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } },
  };
})();

const useTts = () => useSyncExternalStore(TTS.subscribe, TTS.get, TTS.get);

// Kompatibilitas: pemanggil lama (bar seleksi Materi) — sekarang Arab & Indonesia dibaca suara masing-masing.
const speakArabic = (text, onUnavailable) => { if (!TTS.speak(text)) onUnavailable?.(); };

// setId: materi asal (supaya catatan di Kurasah bisa kembali ke materinya).
const saveToKurasah = (title, body, tags = [], setId = null) => {
  const now = new Date().toISOString();
  const note = {
    id: 'note_' + Date.now(),
    title, body,
    tags: ['ai-partner', ...tags],
    source: { type: 'ai-partner', label: 'AI Partner', ...(setId ? { setId: String(setId) } : {}) },
    createdAt: now, updatedAt: now,
  };
  window.saveNotes([note, ...window.loadNotes()], note.id);
  return note.id;
};

const SOURCE_META = {
  pdf:      { label: 'PDF',        icon: 'book' },
  foto:     { label: 'Foto',       icon: 'upload' },
  teks:     { label: 'Teks',       icon: 'pen' },
  docx:     { label: 'Word',       icon: 'book' },
  pptx:     { label: 'PowerPoint', icon: 'grid' },
  xlsx:     { label: 'Excel',      icon: 'list' },
  txt:      { label: 'Teks',       icon: 'pen' },
  audio:    { label: 'Audio',      icon: 'headphones' },
  video:    { label: 'Video',      icon: 'play' },
  campuran: { label: 'Campuran',   icon: 'layers' },
};

// Alur belajar per materi — dipakai kartu daftar (cincin progres) dan stepper halaman materi.
const STUDY_STEPS = [
  { id: 'pahami',    label: 'Pahami',    ar: 'اِفْهَمْ',  icon: 'bookOpen',      doneKeys: ['summary_read', 'mindmap_viewed'] },
  { id: 'hafalkan',  label: 'Hafalkan',  ar: 'اِحْفَظْ',  icon: 'layers',        doneKeys: ['flashcards', 'glossary_viewed'] },
  { id: 'uji',       label: 'Uji Diri',  ar: 'اِخْتَبِرْ', icon: 'target',        doneKeys: ['quiz_done', 'essays_done'] },
  { id: 'tanya',     label: 'Tanya',     ar: 'اِسْأَلْ',  icon: 'messageSquare', doneKeys: ['chatted', 'syafawi_done'] },
];

const stepDone = (step, progress = {}, extra = {}) =>
  step.doneKeys.some(k => progress[k] || extra[k]);

const studyPercent = (set) => {
  const extra = { quiz_done: set.quiz_best_score != null, chatted: Array.isArray(set.chat) && set.chat.length > 0 };
  const done = STUDY_STEPS.filter(s => stepDone(s, set.progress || {}, extra)).length;
  return Math.round((done / STUDY_STEPS.length) * 100);
};

const ProgressRing = ({ percent, size = 44 }) => {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(var(--fg, 255,255,255),0.08)" strokeWidth="4"/>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#3ecf8e" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} style={{ transition: 'stroke-dashoffset .5s ease' }}/>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-ink">{percent}%</span>
    </div>
  );
};

const Skeleton = ({ lines = 5 }) => (
  <div className="space-y-3 animate-pulse" aria-hidden="true">
    {Array.from({ length: lines }).map((_, i) => (
      <div key={i} className="h-3.5 rounded bg-white/8" style={{ width: `${90 - (i % 3) * 18}%` }}/>
    ))}
  </div>
);

/* ── Progress tracker AI ──
   Dipakai di setiap tempat yang menunggu jawaban AI supaya pemakai tahu: sedang apa, sudah berapa detik, kira-kira
   berapa lama lagi, dan kapan prosesnya lebih lama dari biasanya. AI tidak melaporkan persen asli, jadi bilangannya
   perkiraan dari waktu (kurva yang melambat dan berhenti di 95% sampai hasilnya benar-benar datang). Untuk jawaban yang
   mengalir (stream), `flowing` + `detail` ("320 kata ditulis") menunjukkan kemajuan nyata. */
const AiProgress = ({ kind = 'generic', label, stage, eta, since, streamed, flowing = false, detail, compact = false, className = '' }) => {
  const cfg = AI_PROGRESS[kind] || AI_PROGRESS.generic;
  const etaSec = etaSeconds(eta, cfg.eta);
  const start = useRef(since || Date.now());
  const [secs, setSecs] = useState(() => Math.max(0, Math.floor((Date.now() - start.current) / 1000)));
  useEffect(() => {
    const timer = setInterval(() => setSecs(Math.max(0, Math.floor((Date.now() - start.current) / 1000))), 500);
    return () => clearInterval(timer);
  }, []);
  const timePct = estimatePct(secs, etaSec);
  const pct = Math.round(typeof streamed === 'number' ? Math.max(timePct * 0.5, Math.min(95, streamed * 95)) : timePct);
  const stages = cfg.stages;
  const idx = Math.min(stages.length - 1, Math.floor(pct / (100 / stages.length)));
  const current = stage || t(stages[idx]);
  const slow = !flowing && secs > etaSec * 1.6;
  const verySlow = !flowing && secs > etaSec * 4;
  const remain = Math.max(0, etaSec - secs);
  const timeText = flowing ? t('{s} dtk', { s: secs }) : secs <= etaSec ? t('{s} dtk · ±{r} dtk lagi', { s: secs, r: remain }) : t('{s} dtk', { s: secs });
  const bar = (
    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label || current}>
      <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-700 ease-out" style={{ width: `${Math.max(4, pct)}%` }}/>
    </div>
  );
  const note = slow && (
    <div className="text-[11px] leading-relaxed mt-2 rounded-lg px-2.5 py-1.5 text-amber-200 bg-amber-500/10 border border-amber-500/25" data-ai-slow>
      {verySlow
        ? t('Sudah jauh lebih lama dari biasanya. Kalau belum selesai juga, muat ulang halaman lalu coba lagi.')
        : t('Lebih lama dari biasanya (AI sedang sibuk atau isinya panjang). Prosesnya tetap berjalan, jangan tutup halaman.')}
    </div>
  );
  if (compact) {
    return (
      <div className={`text-xs ${className}`} data-ai-progress={kind} role="status" aria-live="polite">
        <div className="flex items-center gap-2 text-emerald-100">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0"/>
          <span className="min-w-0 truncate">{label || current}{detail ? ` · ${detail}` : ''}</span>
          <span className="ml-auto tabular-nums text-emerald-300/80 flex-shrink-0">{timeText}</span>
        </div>
        <div className="mt-1.5">{bar}</div>
        {note}
      </div>
    );
  }
  return (
    <div className={`rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 text-left ${className}`} data-ai-progress={kind} role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
          <Icon name="sparkles" className="w-4 h-4 animate-pulse" style={{ stroke: '#6ee7b7' }}/>
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-ink font-medium">{label || t('AI sedang bekerja…')}</div>
          <div className="text-xs text-ink-soft tabular-nums">{timeText}{detail ? ` · ${detail}` : ''}</div>
        </div>
        <span className="text-sm font-semibold text-emerald-300 tabular-nums flex-shrink-0">±{pct}%</span>
      </div>
      <div className="mt-3">{bar}</div>
      <ul className="mt-3 space-y-1.5">
        {stages.map((st, i) => {
          const done = i < idx, now = i === idx;
          return (
            <li key={st} className={`flex items-center gap-2 text-xs ${done ? 'text-emerald-300' : now ? 'text-ink' : 'text-ink-soft/60'}`}>
              <span className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                {done ? <Icon name="check" className="w-3.5 h-3.5" style={{ stroke: '#6ee7b7' }}/> : now ? <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"/> : <span className="w-1.5 h-1.5 rounded-full bg-white/20"/>}
              </span>
              <span>{now && stage ? stage : t(st)}</span>
            </li>
          );
        })}
      </ul>
      <div className="text-[11px] text-ink-soft mt-3">{t('Persen dan sisa waktu adalah perkiraan. Jangan tutup halaman ini.')}</div>
      {note}
    </div>
  );
};

// "10–30 detik" → satuan waktunya ikut bahasa tampilan (angkanya tetap).
const etaText = (eta) => String(eta).replace(/detik/g, t('detik')).replace(/menit/g, t('menit'));

// Kartu "belum ada hasil" dengan satu tombol buat — dipakai semua tab yang dihasilkan AI.
const GeneratePanel = ({ icon, title, desc, eta = '10–30 detik', kind, cta, onGenerate, busy, children }) => (
  <div className="card-glass p-6 md:p-10 text-center">
    {busy ? (
      <div className="max-w-md mx-auto">
        <AiProgress kind={kind || 'generic'} eta={eta} label={t('AI sedang menyusun {what}…', { what: title.toLowerCase() })}/>
      </div>
    ) : (
      <>
        <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-emerald-500/12 border border-emerald-500/25">
          <Icon name={icon} className="w-6 h-6 text-emerald-300"/>
        </div>
        <h3 className="font-display text-xl font-semibold text-ink mb-2">{title}</h3>
        <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed mb-6">{desc}</p>
        {children}
        <button onClick={onGenerate} className="btn btn-primary text-sm px-6 py-3">
          <Icon name="sparkles" className="w-4 h-4"/> {cta}
        </button>
        <div className="text-[11px] text-ink-soft mt-3">{t('Perkiraan {eta}', { eta: etaText(eta) })}</div>
      </>
    )}
  </div>
);

const UpgradeCard = ({ title = t('Fitur khusus pelanggan'), message, compact }) => (
  <div className={`card-glass ${compact ? 'p-5' : 'p-8 md:p-10'} text-center`} style={{ border: '1px solid rgba(201,168,106,0.28)' }}>
    <div className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-gold-500/12 border border-gold-500/25">
      <Icon name="crown" className="w-5 h-5 text-gold-300"/>
    </div>
    <h3 className="font-display text-lg font-semibold text-ink mb-2">{title}</h3>
    <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed mb-5">
      {message || t("Berlangganan AI Partner untuk membuka semua fitur: materi tanpa batas, audio & video, peta konsep, terjemah & i'rab, latihan tahriri, dan tutor.")}
    </p>
    <button onClick={openAiUpgrade} className="btn btn-gold text-sm px-6 py-3">
      {t('Berlangganan AI Partner')} <Icon name="arrowRight" className="w-4 h-4"/>
    </button>
  </div>
);

const Pill = ({ children, tone = 'default' }) => {
  const cls = {
    default: 'bg-white/5 border-white/10 text-ink-muted',
    emerald: 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300',
    gold:    'bg-gold-500/10 border-gold-500/25 text-gold-300',
    rose:    'bg-rose-500/10 border-rose-500/25 text-rose-300',
  }[tone];
  return <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border ${cls}`}>{children}</span>;
};

// Teks Arab besar & nyaman dibaca.
const ArabicText = ({ children, className = '', size = 22 }) => (
  <div dir="rtl" className={`text-ink ${className}`}
    style={{ fontFamily: '"Noto Naskh Arabic", "Amiri", serif', fontSize: size, lineHeight: 2 }}>
    {typeof children === 'string' ? plainAi(children) : children}
  </div>
);

// Tombol dengar: ketuk = putar; saat teks ini sedang dibacakan, ketuk = jeda/lanjut.
const SpeakButton = ({ text, label, className = '', size = 'sm', showLabel = false }) => {
  const toast = useToast();
  const tts = useTts();
  if (!TTS.supported || !cleanForSpeech(text)) return null;
  const mine = tts.key === text && tts.status !== 'idle';
  const playing = mine && tts.status === 'playing';
  const onClick = (e) => {
    e.stopPropagation();
    if (playing) return TTS.pause();
    if (mine) return TTS.resume();
    if (!TTS.speak(text, { label })) toast.push(hasArabic(text) && !isMostlyArabic(text) ? t('Perangkat ini belum punya suara bahasa Arab — hanya bagian Indonesia yang dibacakan.') : t('Perangkat ini belum punya suara bahasa Arab.'));
  };
  const dim = showLabel ? 'h-9 px-3 gap-1.5 text-xs' : size === 'md' ? 'w-10 h-10' : 'w-8 h-8';
  const text_ = playing ? t('Jeda') : mine ? t('Lanjutkan') : t('Dengarkan');
  const tip = playing ? t('Jeda suara') : mine ? t('Lanjutkan suara') : t('Dengarkan suara');
  return (
    <button type="button" onClick={onClick} title={tip} aria-label={playing ? t('Jeda suara') : mine ? t('Lanjutkan suara') : t('Dengarkan')}
      className={`${dim} rounded-lg inline-flex items-center justify-center flex-shrink-0 ${mine ? 'text-emerald-300 bg-emerald-500/12' : 'text-ink-muted hover:text-emerald-300 hover:bg-white/5'} ${className}`}>
      <Icon name={playing ? 'pause' : mine ? 'play' : 'headphones'} className="w-4 h-4"/>{showLabel && text_}
    </button>
  );
};

/* Pemutar mini: muncul di bawah layar selama ada suara yang dibacakan — jeda/lanjut, kecepatan, berhenti. */
const SpeechPlayer = () => {
  const tts = useTts();
  const active = tts.status !== 'idle';
  useEffect(() => () => TTS.stop(), []);
  // Beri ruang di bawah halaman supaya pemutar tidak menutupi baris terakhir.
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.paddingBottom;
    document.body.style.paddingBottom = '84px';
    return () => { document.body.style.paddingBottom = prev; };
  }, [active]);
  if (!active) return null;
  const playing = tts.status === 'playing';
  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[75] w-[calc(100%-24px)] max-w-md rounded-2xl border border-emerald-500/30 shadow-2xl px-2.5 py-2 flex items-center gap-2"
      style={{ bottom: 'calc(var(--tabbar-height, 0px) + var(--safe-bottom, 0px) + 12px)', background: '#151515' }}
      role="region" aria-label={t('Pemutar suara')}>
      <button onClick={() => (playing ? TTS.pause() : TTS.resume())} aria-label={playing ? t('Jeda') : t('Lanjutkan')}
        className="w-10 h-10 rounded-xl bg-emerald-500 text-black flex items-center justify-center flex-shrink-0">
        <Icon name={playing ? 'pause' : 'play'} className="w-4 h-4" style={{ fill: 'currentColor' }}/>
      </button>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] text-ink truncate" dir="auto">{tts.label}</div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-emerald-400 transition-all" style={{ width: `${tts.total ? ((tts.index + (playing ? 0.5 : 0)) / tts.total) * 100 : 0}%` }}/>
          </div>
          <span className="text-[10.5px] text-ink-soft tabular-nums">{playing ? t('Membaca') : t('Dijeda')}</span>
        </div>
      </div>
      <button onClick={() => { const i = TTS_RATES.findIndex(r => r.id === tts.rate); TTS.setRate(TTS_RATES[(i + 1) % TTS_RATES.length].id); }}
        aria-label={t('Kecepatan suara')} title={t('Kecepatan suara')}
        className="h-10 min-w-[44px] px-2 rounded-xl border border-white/10 text-xs text-ink-muted hover:text-ink flex-shrink-0">
        {TTS_RATES.find(r => r.id === tts.rate)?.label || '1×'}
      </button>
      <button onClick={() => TTS.stop()} aria-label={t('Berhenti')} title={t('Berhenti')}
        className="w-10 h-10 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center flex-shrink-0">
        <Icon name="x" className="w-4 h-4"/>
      </button>
    </div>
  );
};

const aiInputClass =
  'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none focus:border-emerald-500/50';

/* ── Masukan kualitas: 👍/👎 + laporan kesalahan untuk setiap hasil AI ──
   ref default = hash isi, jadi hasil yang dibuat ulang dinilai terpisah dari versi lamanya. */
const FEEDBACK_CATEGORY_OPTIONS = [
  ['salah_fakta', 'Isi/fakta keliru'],
  ['salah_arab', "Bahasa Arab / i'rab keliru"],
  ['salah_harakat', 'Harakat keliru'],
  ['tidak_sesuai_materi', 'Tidak sesuai materiku'],
  ['kurang_jelas', 'Kurang jelas'],
  ['terpotong', 'Terpotong / tidak lengkap'],
  ['lainnya', 'Lainnya'],
];
const hashRef = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};
const readFeedback = (key) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };

const FeedbackBar = ({ setId, kind, refId, content, model, label = t('Hasil ini membantu?'), compact = false, className = '' }) => {
  const toast = useToast();
  const text = typeof content === 'string' ? content : JSON.stringify(content || '');
  const ref = refId != null ? String(refId) : hashRef(`${kind}:${text}`);
  const storeKey = `talqeeh_fb:${setId}:${kind}:${ref}`;
  const [rating, setRating] = useState(() => readFeedback(storeKey));
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { setRating(readFeedback(storeKey)); setOpen(false); }, [storeKey]);

  const send = async (value, extra = {}) => {
    setSending(true);
    const d = await aiCall('feedback', { set_id: setId, kind, ref, rating: value, snippet: text.slice(0, 1500), ...(model ? { model } : {}), ...extra });
    setSending(false);
    if (!d.ok) { toast.push(d.error || t('Gagal mengirim masukan')); return false; }
    setRating(value);
    try { localStorage.setItem(storeKey, String(value)); } catch {}
    return true;
  };
  const thumbsUp = async () => {
    if (rating === 1 || sending) return;
    setOpen(false);
    if (await send(1)) toast.push(t('Terima kasih atas masukannya!'));
  };
  const submitReport = async () => {
    if (await send(-1, { category: category || 'lainnya', note })) {
      setOpen(false);
      toast.push(t('Laporan terkirim. Terima kasih sudah membantu Talqeeh makin akurat.'));
    }
  };

  const btn = (active, tone) => `w-8 h-8 rounded-lg flex items-center justify-center border transition ${active
    ? tone === 'up' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
    : 'border-white/10 text-ink-soft hover:text-ink hover:border-white/20'}`;

  return (
    <div className={className}>
      <div className="flex items-center gap-2 flex-wrap">
        {!compact && <span className="text-xs text-ink-soft">{rating ? t('Terima kasih atas masukanmu') : label}</span>}
        <button onClick={thumbsUp} disabled={sending} title={t('Membantu')} aria-label={t('Membantu')} className={btn(rating === 1, 'up')}>
          <Icon name="thumbUp" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
        </button>
        <button onClick={() => setOpen(o => !o)} disabled={sending} title={t('Ada yang salah')} aria-label={t('Ada yang salah')} className={btn(rating === -1, 'down')}>
          <Icon name="thumbDown" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
        </button>
        {!compact && rating !== -1 && (
          <button onClick={() => setOpen(true)} className="text-xs text-ink-soft hover:text-rose-300 inline-flex items-center gap-1 ms-1">
            <Icon name="flag" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> {t('Laporkan kesalahan')}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5 max-w-lg">
          <div className="text-xs font-medium text-ink mb-2">{t('Apa yang salah?')}</div>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {FEEDBACK_CATEGORY_OPTIONS.map(([id, text]) => (
              <button key={id} onClick={() => setCategory(id)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition ${category === id ? 'bg-rose-500/20 border-rose-400/50 text-rose-100' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
                {t(text)}
              </button>
            ))}
          </div>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={1000} dir="auto"
            placeholder={t('Opsional: tulis yang benar atau bagian mana yang salah')}
            className={`${aiInputClass} text-sm resize-none`}/>
          <div className="flex justify-end gap-2 mt-2.5">
            <button onClick={() => setOpen(false)} className="text-xs text-ink-soft hover:text-ink px-3 py-1.5">{t('Batal')}</button>
            <button onClick={submitReport} disabled={sending} className="btn text-xs px-4 py-2 text-white" style={{ background: '#e11d48' }}>
              {sending ? t('Mengirim…') : t('Kirim laporan')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

Object.assign(window, {
  aiCall, aiStream, useAiStatus, loadAiStatus, AccessProblem, accessProblem, TokenBadge, TokenMeter, UnlimitedPill, TokenShopModal, TokenAnnouncement, TokenNews, markNewsSeen, TokenNudge, TokenBar, useTokenBar, FeedbackBar, openAiUpgrade, refreshAiStatus, trialTaste, learnerPayload, learnerSummary, maddahName, hasArabic, isMostlyArabic, speakArabic, saveToKurasah,
  TTS, useTts, SpeechPlayer, segmentForSpeech,
  SOURCE_META, STUDY_STEPS, stepDone, studyPercent,
  ProgressRing, Skeleton, AiProgress, GeneratePanel, UpgradeCard, Pill, ArabicText, SpeakButton, aiInputClass,
});
