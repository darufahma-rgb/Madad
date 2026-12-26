import React, { useState, useEffect, useRef } from 'react';
import { ImtihanTools } from '../components/feature-guide.jsx';
import { lihatBab, lupakanBab } from '../titip-bab.js';
import { forgetPdfContinuation, getPdfContinuation, nextPdfRange } from '../pdf-continuation.js';
import { t, uiLang } from '../i18n.js';

// Tanggal pendek ("17 Des") mengikuti bahasa tampilan.
const dateLocale = () => ({ ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID');
/* Talqeeh — AI Partner Belajar Muqarrar: daftar materi & halaman belajar per materi.
   Helper di ai-partner-shared.jsx, wizard di ai-partner-create.jsx, tab di ai-partner-study.jsx. */

const TrialBanner = ({ trial }) => (
  <div className="card-glass p-4 md:p-5 mb-6 flex items-center gap-4 flex-wrap" style={{ border: '1px solid rgba(201,168,106,0.28)' }}>
    <span className="w-10 h-10 rounded-xl bg-gold-500/12 border border-gold-500/25 flex items-center justify-center flex-shrink-0">
      <Icon name="crown" className="w-5 h-5 text-gold-300"/>
    </span>
    <div className="flex-1 min-w-[220px]">
      <div className="text-sm text-ink font-medium">
        {trial?.used ? t('Jatah coba gratismu sudah dipakai') : t('Kamu sedang mencoba AI Partner gratis')}
      </div>
      <div className="text-xs text-ink-muted leading-relaxed">
        {trial?.used
          ? t('Materi coba gratismu tetap bisa dibuka. Berlangganan untuk menambah materi dan membuka semua fitur.')
          : t("1 materi (teks, dokumen, atau foto) dengan ringkasan, flashcard, kuis, dan mufradat. Audio/video, peta konsep, i'rab, tahriri, dan tutor khusus pelanggan.")}
      </div>
    </div>
    <button onClick={openAiUpgrade} className="btn btn-gold text-xs px-4 py-2">{t('Berlangganan')}</button>
  </div>
);

/* Sumbang materi ke Talqeeh (api/_lib/ai-partner/material-donation.js). Pola dan persetujuannya sama dengan sumbangan
   kitab di Ilmi Index: privat secara bawaan, dibaca admin hanya setelah pemiliknya setuju. */
const useMaterialDonation = (setId) => {
  const [info, setInfo] = useState(null);
  const load = () => aiCall('material-donate', { op: 'status', set_id: setId }).then(d => setInfo(d.ok ? d : null));
  useEffect(() => { setInfo(null); load(); }, [setId]);
  return [info, setInfo];
};

const DonateMaterialButton = ({ info, onOpen }) => {
  if (!info?.available || (info.blocked && !info.submission)) return null;
  const s = info.submission?.status;
  const label = s === 'pending' ? t('Sumbangan diperiksa') : s === 'approved' ? t('Sudah disumbangkan') : s === 'rejected' ? t('Sumbangan ditolak') : t('Sumbangkan materi');
  return (
    <button onClick={onOpen}
      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition ${s === 'approved' ? 'text-emerald-300 hover:bg-emerald-500/10' : 'text-ink-soft hover:text-ink hover:bg-white/5'}`}>
      <Icon name={s === 'approved' ? 'check' : 'heart'} className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> {label}
    </button>
  );
};

const DonateMaterialDialog = ({ set, info, onChange, onClose }) => {
  const toast = useToast();
  const [kind, setKind] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sub = info.submission;
  const submit = async () => {
    setBusy(true); setError('');
    const d = await aiCall('material-donate', { op: 'submit', set_id: set.id, source_kind: kind, consent: info.consent_version });
    setBusy(false);
    if (!d.ok) { setError(d.error || t('Sumbangan gagal dikirim.')); return; }
    onChange({ ...info, submission: d.submission });
    toast.push(t('Terima kasih, sumbanganmu masuk antrean pemeriksaan.'));
    onClose();
  };
  const withdraw = async () => {
    setBusy(true); setError('');
    const d = await aiCall('material-donate', { op: 'withdraw', set_id: set.id });
    setBusy(false);
    if (!d.ok) { setError(d.error || t('Gagal membatalkan.')); return; }
    onChange({ ...info, submission: null });
    toast.push(t('Sumbangan dibatalkan.'));
    onClose();
  };
  const status = sub?.status === 'pending' ? ['text-gold-300', t('Sumbanganmu sedang diperiksa admin'), t('Materinya belum dipakai untuk pengguna lain. Kamu masih bisa membatalkannya.')]
    : sub?.status === 'approved' ? ['text-emerald-300', t('Sumbanganmu diterima'), t('Terima kasih. Materi di akunmu tetap milikmu dan tetap privat. Untuk mencabut salinan yang diterima, hubungi admin Talqeeh.')]
    : sub?.status === 'rejected' ? ['text-ink', t('Sumbanganmu belum bisa diterima'), sub.review_note ? t('Catatan admin: {note}', { note: sub.review_note }) : '']
    : info.taken ? ['text-ink-muted', t('Materi yang sama sudah disumbangkan atau sedang diperiksa'), t('Terima kasih sudah mau berbagi.')]
    : null;
  return (
    <Modal open onClose={busy ? () => {} : onClose} size="md" closable={!busy}>
      <div className="p-6 space-y-4">
        <div>
          <span className="w-11 h-11 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center mb-4">
            <Icon name="heart" className="w-5 h-5 text-emerald-300"/>
          </span>
          <h3 className="font-display text-xl font-semibold text-ink mb-1">{t('Sumbangkan materi ke Talqeeh')}</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            {t('Kalau ini kitab atau muqarrar cetak, isinya bisa membantu pelajar lain yang belajar muqarrar yang sama. Materimu tetap privat kalau tidak kamu sumbangkan.')}
          </p>
        </div>
        {status ? (
          <div className="rounded-xl border border-white/10 p-4">
            <div className={`text-sm font-medium ${status[0]}`}>{status[1]}</div>
            {status[2] && <div className="text-xs text-ink-muted mt-1 leading-relaxed">{status[2]}</div>}
          </div>
        ) : (
          <>
            <div>
              <div className="text-xs text-ink-muted mb-2">{t('Materi ini apa?')}</div>
              <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label={t('Jenis materi')}>
                {[['kitab', t('Kitab cetak'), t('Kitab terbitan, per jilid atau utuh.')], ['muqarrar', t('Muqarrar kuliah'), t('Muqarrar resmi, bukan ringkasan buatan sendiri.')]].map(([v, name, s]) => (
                  <button key={v} role="radio" aria-checked={kind === v} onClick={() => setKind(v)}
                    className={`text-start rounded-xl border p-3 transition-colors ${kind === v ? 'border-emerald-400/60 bg-emerald-400/[0.07]' : 'border-white/10 hover:border-white/20'}`}>
                    <div className="text-sm text-ink font-medium">{name}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{s}</div>
                  </button>
                ))}
              </div>
            </div>
            <ul className="text-xs text-ink-muted leading-relaxed space-y-1.5 list-disc ps-4">
              <li>{t('Admin Talqeeh akan membaca teks materi ini untuk memeriksanya.')}</li>
              <li>{t('Kalau diterima, teks materi dan talkhisnya disalin ke Talqeeh dan bisa dipakai untuk membantu pengguna lain, misalnya talkhis bersama atau rujukan jawaban.')}</li>
              <li>{t('Salinan itu tetap ada walau materi ini kamu hapus dari akunmu. Untuk mencabutnya, hubungi admin Talqeeh.')}</li>
              <li>{t('Namamu tidak ditampilkan ke pengguna lain. File aslimu tidak dikirim, hanya teks hasil bacaannya.')}</li>
            </ul>
            <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
              <input type="checkbox" className="mt-1" checked={agreed} onChange={e => setAgreed(e.target.checked)}/>
              <span>{t('Saya setuju dengan hal di atas. Materi ini kitab atau muqarrar cetak, bukan catatan pribadi, tidak memuat data pribadi, dan setahu saya boleh dibagikan.')}</span>
            </label>
          </>
        )}
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <div className="flex gap-2 justify-end">
          <button className="btn btn-ghost text-sm" disabled={busy} onClick={onClose}>{status ? t('Tutup') : t('Batal')}</button>
          {sub?.status === 'pending' && <button className="btn btn-ghost text-sm" disabled={busy} onClick={withdraw}>{busy ? t('Membatalkan…') : t('Batalkan sumbangan')}</button>}
          {!status && <button className="btn btn-primary text-sm disabled:opacity-50" disabled={busy || !kind || !agreed} onClick={submit}>{busy ? t('Mengirim…') : t('Kirim untuk diperiksa')}</button>}
        </div>
      </div>
    </Modal>
  );
};

const StatTile = ({ value, label, icon }) => (
  <div className="card-glass p-4 flex items-center gap-3">
    <span className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
      <Icon name={icon} className="w-4 h-4 text-emerald-300"/>
    </span>
    <div>
      <div className="font-display text-xl font-semibold text-ink leading-none">{value}</div>
      <div className="text-[11px] text-ink-soft mt-1">{label}</div>
    </div>
  </div>
);

// Konfirmasi hapus materi (dipakai di daftar dan halaman materi).
const DeleteSetDialog = ({ set, isTrialSet, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    const d = await aiCall('delete', { set_id: set.id });
    setDeleting(false);
    if (d.ok) onDeleted(set);
    else setError(d.error || t('Gagal menghapus materi. Coba lagi sebentar.'));
  };
  return (
    <Modal open onClose={deleting ? () => {} : onClose} size="md" closable={!deleting}>
      <div className="p-6">
        <span className="w-11 h-11 rounded-xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center mb-4">
          <Icon name="trash" className="w-5 h-5" style={{ stroke: '#fb7185' }}/>
        </span>
        <h3 className="font-display text-xl font-semibold text-ink mb-1">{t('Hapus materi ini?')}</h3>
        <p className="text-sm text-ink-muted leading-relaxed mb-1">
          <span className="text-ink">"{set.title}"</span> {t('akan dihapus permanen beserta ringkasan, peta konsep, flashcard, kuis, latihan tahriri, dan percakapan tutornya.')}
        </p>
        {isTrialSet && (
          <p className="text-xs text-amber-300/90 leading-relaxed mt-2">
            {t('Ini materi coba gratismu. Jatah coba gratis tidak kembali setelah materi dihapus.')}
          </p>
        )}
        {error && <div className="text-sm text-rose-400 mt-3">{error}</div>}
        <div className="flex gap-2 mt-6">
          <button onClick={onClose} disabled={deleting} className="btn btn-ghost flex-1 text-sm justify-center">{t('Batal')}</button>
          <button onClick={handleDelete} disabled={deleting}
            className="btn flex-1 text-sm justify-center font-semibold text-white"
            style={{ background: deleting ? 'rgba(244,63,94,0.5)' : '#e11d48' }}>
            {deleting ? t('Menghapus…') : t('Ya, hapus')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const SetCard = ({ s, isTrialSet, onDelete }) => {
  const meta = SOURCE_META[s.source_type] || SOURCE_META.teks;
  const open = () => navigate(`/ai-partner/${s.id}`);
  return (
    <div role="button" tabIndex={0} onClick={open} onKeyDown={e => { if (e.key === 'Enter') open(); }}
      className="group card-glass-strong p-3.5 md:p-5 hov-lift text-left flex flex-col cursor-pointer relative min-w-0">
      <div className="flex items-start justify-between gap-2 md:gap-3 mb-2.5 md:mb-3">
        <span className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
          <Icon name={meta.icon} className="w-4 h-4 text-emerald-300"/>
        </span>
        <div className="flex items-center gap-1 md:gap-2">
          <button onClick={e => { e.stopPropagation(); onDelete(s); }} title={t('Hapus materi')} aria-label={t('Hapus materi {title}', { title: s.title })}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-soft hover:text-rose-400 hover:bg-rose-500/10 transition md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100">
            <Icon name="trash" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
          </button>
          <ProgressRing percent={studyPercent(s)} size={40}/>
        </div>
      </div>
      <div className="text-[10px] md:text-[11px] uppercase tracking-wider text-gold-400 mb-1 truncate">{maddahName(s.maddah_id) || t('Materi umum')}</div>
      <div className="font-display text-sm md:text-lg font-semibold text-ink leading-snug mb-3 line-clamp-2 break-words">{s.title}</div>
      <div className="mt-auto flex items-center gap-1.5 flex-wrap">
        <Pill>{t(meta.label)}</Pill>
        {s.cards_due > 0 && <Pill tone="emerald">{t('{n} kartu', { n: s.cards_due })}<span className="hidden md:inline">&nbsp;{t('perlu diulang')}</span></Pill>}
        {isTrialSet && <Pill tone="gold">{t('Coba gratis')}</Pill>}
        <span className="hidden md:inline text-[11px] text-ink-soft ml-auto">{new Date(s.created_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}</span>
      </div>
    </div>
  );
};

const HowItWorksStrip = () => (
  <div className="grid grid-cols-3 gap-2.5 md:gap-3 mb-8">
    {[
      ['1', t('Unggah materi'), t('PDF, Word, slide, foto diktat, atau rekaman kuliah.')],
      ['2', t('AI menyiapkan'), t('Ringkasan, peta konsep, mufradat, flashcard, dan soal.')],
      ['3', t('Belajar & uji diri'), t('Pahami → hafalkan → uji → tanya duktur AI.')],
    ].map(([n, name, d]) => (
      <div key={n} className="flex flex-col md:flex-row gap-2 md:gap-3 items-start">
        <span className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-emerald-500 text-black text-sm font-semibold flex items-center justify-center flex-shrink-0">{n}</span>
        <div>
          <div className="text-[13px] md:text-sm text-ink font-medium leading-tight">{name}</div>
          <div className="text-[11px] md:text-xs text-ink-muted leading-relaxed mt-0.5">{d}</div>
        </div>
      </div>
    ))}
  </div>
);

/* Kartu "materi siap": muncul sekali tepat setelah unggah, mengajak langsung uji kemampuan di Arena Imtihan
   (soal imtihan berbahasa Arab disusun AI dari materi ini). */
const NewSetArenaCard = ({ title, count = 1, onArena, onDismiss }) => (
  <div className="card-glass-strong p-5 md:p-6 mb-5 relative overflow-hidden" style={{ border: '1px solid rgba(201,168,106,0.35)' }}>
    <div className="flex items-start gap-4 flex-wrap">
      <div className="w-12 h-12 rounded-xl bg-black/40 border border-gold-500/30 p-1.5 flex-shrink-0">
        <img src="/assets/boss-syaikh-kabir-voxel.png" alt="" className="w-full h-full object-contain"/>
      </div>
      <div className="flex-1 min-w-[220px]">
        <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-1">{count > 1 ? t('{n} materi siap', { n: count }) : t('Materi siap')}</div>
        <div className="font-display text-xl text-ink leading-snug">{t('Langsung uji kemampuanmu di Talqeeh Boardgame?')}</div>
        <p className="text-sm text-ink-muted mt-1 leading-relaxed">
          {count > 1
            ? t('AI menyusun soal imtihan berbahasa Arab dari bab pertama — 4 tingkat ujian, makin sulit sampai ujian akhir, lengkap dengan pembahasan tiap jawaban yang salah.')
            : t('AI menyusun soal imtihan berbahasa Arab dari {title} — 4 tingkat ujian, makin sulit sampai ujian akhir, lengkap dengan pembahasan tiap jawaban yang salah.', { title })}
        </p>
        <div className="flex gap-2 flex-wrap mt-3">
          <button onClick={onArena} className="btn btn-gold text-sm px-5 py-2.5 flex items-center gap-2">
            <Icon name="gamepad" className="w-4 h-4"/> {t('Uji di Talqeeh Boardgame')}
          </button>
          <button onClick={onDismiss} className="btn btn-ghost text-sm px-4 py-2.5">{count > 1 ? t('Nanti saja') : t('Baca ringkasan dulu')}</button>
        </div>
      </div>
    </div>
  </div>
);

const AiPartnerList = ({ status, creating, setCreating }) => {
  const [sets, setSets]   = useState(null);
  const [justCreated, setJustCreated] = useState(null); // id materi hasil "pecah per bab" barusan
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const toast = useToast();
  const isTrial = status.tier !== 'pro';
  const trialUsed = isTrial && status.trial?.used;
  const isTrialSet = (s) => isTrial && status.trial?.set_id === s.id;

  const handleDeleted = (set) => {
    setToDelete(null);
    setSets(prev => (prev || []).filter(s => s.id !== set.id));
    toast.push(t('Materi dihapus.'));
  };

  useEffect(() => {
    aiCall('list').then(d => d.ok ? setSets(d.data) : setError(d.error || t('Gagal memuat materi')));
  }, []);

  const empty = sets?.length === 0;
  const totalDue = (sets || []).reduce((n, s) => n + (s.cards_due || 0), 0);
  const quizzed = (sets || []).filter(s => s.quiz_best_score != null).length;

  return (
    <div className="container-x pb-24">
      {isTrial && <TrialBanner trial={status.trial}/>}

      {empty && !creating && (
        <div className="card-glass p-5 md:p-6 mb-8 flex flex-col md:flex-row md:items-center gap-4">
          <span className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(201,168,106,0.12)', border: '1px solid rgba(201,168,106,0.3)' }}>
            <Icon name="upload" className="w-5 h-5 text-gold-300"/>
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-ink">{t('Belajar dari materimu sendiri')}</div>
            <div className="text-xs text-ink-muted leading-relaxed mt-0.5">{t('Unggah diktat, slide, foto kitab, atau rekaman kuliah — dapat ringkasan, peta konsep, flashcard, kuis, dan tutor yang menjawab dari materimu.')}</div>
          </div>
          <button onClick={() => trialUsed ? openAiUpgrade('materi') : setCreating(true)} className="btn btn-primary text-sm px-5 py-2.5 flex-shrink-0">
            <Icon name="upload" className="w-4 h-4"/> {t('Unggah materi')}
          </button>
        </div>
      )}

      {creating && (
        trialUsed
          ? <div className="mb-8"><UpgradeCard title={t('Tambah materi baru')} message={t('Jatah coba gratis (1 materi) sudah terpakai. Berlangganan AI Partner untuk menambah materi tanpa batas, termasuk rekaman audio & video.')}/></div>
          : <>
              {empty && <HowItWorksStrip/>}
              <CreateWizard tier={status.tier} draft={creating.content ? creating : null} onCancel={() => setCreating(false)}
                onCreated={(ids) => { setCreating(false); if (Array.isArray(ids) && ids.length) setJustCreated(ids); aiCall('list').then(d => d.ok ? setSets(d.data) : setError(d.error || t('Gagal memuat materi'))); }}/>
            </>
      )}

      {sets?.length > 0 && !creating && (
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">{t('Materimu')}</h2>
          <div className="flex gap-2 flex-wrap justify-end">
            {sets.length >= 2 && (
              // Interleaving: soal dari 3 materi terakhir diacak dalam satu Arena Imtihan.
              <button onClick={() => window.launchMixedArena?.([...sets].sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at)).slice(0, 3))}
                className="btn btn-ghost text-sm px-4 py-2.5" title={t('Soal dari 3 materi terakhir diacak dalam satu ujian')}>
                <Icon name="gamepad" className="w-4 h-4"/> {t('Arena campuran')}
              </button>
            )}
            <button onClick={() => trialUsed ? openAiUpgrade('materi') : setCreating(true)} className="btn btn-primary text-sm px-5 py-2.5">
              <Icon name="upload" className="w-4 h-4"/> {t('Tambah materi')}
            </button>
          </div>
        </div>
      )}

      {sets?.length > 0 && !creating && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          <StatTile icon="book" value={sets.length} label={t('Materi')}/>
          <StatTile icon="layers" value={totalDue} label={t('Kartu perlu diulang')}/>
          <StatTile icon="target" value={quizzed} label={t('Kuis dikerjakan')}/>
        </div>
      )}

      {justCreated && !creating && (
        <NewSetArenaCard count={justCreated.length}
          onArena={() => { window.logFunnel?.('arena', 'ai_partner'); window.launchBattleFromSet?.({ id: justCreated[0] }); }}
          onDismiss={() => setJustCreated(null)}/>
      )}
      {error && <div className="text-sm text-rose-400">{error}</div>}
      {sets === null && !error && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {[0, 1, 2].map(i => <div key={i} className="card-glass p-4 md:p-5"><Skeleton lines={4}/></div>)}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {sets?.map(s => <SetCard key={s.id} s={s} isTrialSet={isTrialSet(s)} onDelete={setToDelete}/>)}
      </div>
      {toDelete && (
        <DeleteSetDialog set={toDelete} isTrialSet={isTrialSet(toDelete)} onClose={() => setToDelete(null)} onDeleted={handleDeleted}/>
      )}

    </div>
  );
};

// Menunjukkan bahwa hasil AI mengikuti profil belajar, plus jalan pintas untuk mengubahnya.
const PersonalizationChip = () => {
  const { profile } = useAuth();
  const summary = learnerSummary(profile);
  const incomplete = !profile?.arabicLevel || !profile?.studyGoal;
  return (
    <div className="mt-4 inline-flex items-center gap-2 flex-wrap px-3 py-2 rounded-xl bg-emerald-500/8 border border-emerald-500/20 text-xs">
      <Icon name="sparkles" className="w-3.5 h-3.5 text-emerald-300"/>
      {summary
        ? <span className="text-ink-muted">{t('Disesuaikan untukmu:')} <span className="text-ink">{summary}</span></span>
        : <span className="text-ink-muted">{t('Hasil AI bisa disesuaikan dengan gaya belajarmu.')}</span>}
      <button onClick={() => navigate('/onboarding?edit=1')} className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
        {incomplete ? t('Lengkapi profil') : t('Ubah')}
      </button>
    </div>
  );
};

const GateLoading = () => (
  <div className="container-x pb-24"><div className="card-glass p-6 max-w-xl"><Skeleton lines={3}/></div></div>
);

const BackToHome = ({ to = '/dashboard', label = t('Beranda') }) => (
  <div className="container-x pt-4 md:pt-8">
    <button onClick={() => navigate(to)} className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-1.5" style={{ minHeight: 40 }}>
      <Icon name="chevronLeft" className="w-4 h-4"/> {label}
    </button>
  </div>
);

/* ── Beranda AI Partner: sapaan + satu kotak tanya, seperti sesi baru di asisten AI ── */

const greetingNow = () => {
  const h = new Date().getHours();
  if (h < 4)  return t('Selamat malam');
  if (h < 11) return t('Selamat pagi');
  if (h < 15) return t('Selamat siang');
  if (h < 18) return t('Selamat sore');
  return t('Selamat malam');
};

// Chip mengisi kotak tanya (tidak langsung terkirim) supaya pengguna bisa melengkapi [bagian] dulu.
// Teksnya draf pesan pengguna yang tampil di kotak tanya (bisa diedit), jadi ikut bahasa tampilan.
const STARTERS = [
  { icon: 'lightbulb', key: 'konsep', label: t('Jelaskan konsep'), text: t('Jelaskan konsep [tulis topik] dengan bahasa sederhana, lengkap dengan contoh dan istilah Arabnya.') },
  { icon: 'target',    key: 'latihan', label: t('Latihan soal'),    text: t('Buat 5 soal latihan gaya imtihan Azhar tentang [tulis topik]. Jangan beri jawaban dulu — tunggu aku jawab, lalu koreksi.') },
  { icon: 'type',      key: 'irab', label: t("I'rab kalimat"),   text: t("I'rab-kan kalimat berikut kata per kata, lalu terjemahkan:\n[tempel kalimat Arab]") },
  { icon: 'network',   key: 'mindmap', label: t('Buat mindmap'),    text: t("Buatkan mindmap bab [tulis topik]: ta'rif, pembagian, syarat/rukun, hukum, dan khilafnya, lengkap dengan istilah Arabnya.") },
  { icon: 'scale',     key: 'madzhab', label: t('Bandingkan madzhab'), text: t('Bandingkan pendapat 4 madzhab tentang [tulis masalah], sertakan dalil singkat tiap pendapat.') },
  { icon: 'list',      key: 'murajaah', label: t("Rencana muraja'ah"), text: t("Buatkan rencana muraja'ah 7 hari untuk maddah [nama maddah] menjelang imtihan.") },
];

const Composer = ({ tier, trial, onUpload }) => {
  const { profile, session } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const ref = React.useRef(null);
  const firstName = (session?.name || profile?.name || '').trim().split(/\s+/)[0];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 260) + 'px';
  }, [text]);

  const submit = () => {
    const msg = text.trim();
    if (!msg) return;
    // Coba gratis: satu percakapan; kalau jatahnya habis, tawarkan berlangganan.
    if (tier !== 'pro' && !(trial?.prompt_left > 0)) { toast.push(t('Percakapan gratismu sudah terpakai.')); openAiUpgrade('prompt'); return; }
    runPromptInTalqeeh(msg, { autoSend: true, source: 'AI Partner' });
  };

  const pick = (starter) => {
    setText(starter.text);
    setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      const at = starter.text.indexOf('[');
      if (at >= 0) el.setSelectionRange(at, starter.text.indexOf(']', at) + 1);
    }, 0);
  };

  return (
    <section className="pt-10 md:pt-20 pb-10 md:pb-14">
      <div className="container-x"><div className="max-w-2xl mx-auto">
        <div className="flex flex-col items-center justify-center gap-3 md:gap-4 mb-7 md:mb-9">
          <LogoMark size={48} className="flex-shrink-0 md:scale-110"/>
          <h1 className="font-display text-[28px] md:text-[40px] font-semibold text-ink leading-tight tracking-tight text-center">
            {greetingNow()}{firstName ? `, ${firstName}` : ''}
          </h1>
        </div>

        <div className="rounded-2xl border border-white/12 bg-white/[0.045] shadow-2xl shadow-black/30 focus-within:border-emerald-500/40 transition-colors">
          <textarea ref={ref} value={text} onChange={e => setText(e.target.value)} rows={2} maxLength={12000} dir="auto"
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
            placeholder={t('Mau belajar apa hari ini? Tanya seputar ilmu keislaman & maddahmu, atau tempel prompt Talqeeh…')}
            className="w-full bg-transparent resize-none outline-none focus-visible:outline-none px-4 md:px-5 pt-4 text-ink placeholder-ink-soft leading-relaxed"
            style={{ fontSize: 16, minHeight: 64 }}/>
          <div className="flex items-center gap-2 px-2.5 md:px-3 pb-2.5 md:pb-3">
            <button onClick={onUpload} title={t('Unggah materi (PDF, foto, slide, audio)')}
              className="h-9 px-3 rounded-xl border border-white/10 text-ink-muted hover:text-ink hover:bg-white/5 inline-flex items-center gap-1.5 text-xs">
              <Icon name="upload" className="w-4 h-4"/> <span className="hidden sm:inline">{t('Unggah materi')}</span>
            </button>
            <button onClick={() => navigate('/ai-partner/live')} title={t('Live Caption: terjemah kuliah duktur secara langsung')}
              className="h-9 px-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] text-emerald-200 hover:bg-emerald-500/10 inline-flex items-center gap-1.5 text-xs">
              <Icon name="mic" className="w-4 h-4"/> <span className="hidden sm:inline">Live Caption</span>
            </button>
            <button onClick={() => navigate('/ilmi-index')} title={t('Ilmi Index: peta pembahasan & penelusur kutipan muqarrar per halaman PDF')}
              className="h-9 px-3 rounded-xl border border-gold-500/25 bg-gold-500/[0.06] text-gold-200 hover:bg-gold-500/10 inline-flex items-center gap-1.5 text-xs">
              <Icon name="list" className="w-4 h-4"/> <span className="hidden sm:inline">Ilmi Index</span>
            </button>
            <button onClick={() => navigate('/maddah')} title={t('Pilih prompt dari Maddah')}
              className="h-9 px-3 rounded-xl border border-white/10 text-ink-muted hover:text-ink hover:bg-white/5 inline-flex items-center gap-1.5 text-xs">
              <Icon name="layers" className="w-4 h-4"/> <span className="hidden sm:inline">{t('Prompt Maddah')}</span>
            </button>
            <button onClick={submit} disabled={!text.trim()} aria-label={t('Kirim')}
              className="ml-auto w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-40"
              style={{ background: text.trim() ? '#3ecf8e' : 'rgba(var(--fg, 255,255,255),0.08)' }}>
              <Icon name="arrowRight" className="w-4 h-4" style={{ stroke: text.trim() ? '#0b0b0b' : 'currentColor' }}/>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {STARTERS.map(s => (
            <button key={s.key} onClick={() => pick(s)}
              className="h-9 px-3.5 rounded-xl border border-white/10 bg-white/[0.02] text-xs text-ink-muted hover:text-ink hover:bg-white/[0.06] inline-flex items-center gap-1.5">
              <Icon name={s.icon} className="w-3.5 h-3.5"/> {s.label}
            </button>
          ))}
        </div>

        {tier !== 'pro' && trial?.prompt_limit && (
          <p className="text-center text-xs text-ink-soft mt-3">
            {trial.prompt_left > 0
              ? <>{t('Coba gratis:')} <span className="text-gold-300">{t('1 percakapan · sisa {left} dari {limit} pesan', { left: trial.prompt_left, limit: trial.prompt_limit })}</span></>
              : <>{t('Percakapan gratismu sudah terpakai')} · </>}
            <button onClick={openAiUpgrade} className="text-gold-300 hover:text-gold-200 underline underline-offset-2 ml-1">{t('Berlangganan')}</button>
          </p>
        )}
        <div className="flex justify-center"><PersonalizationChip/></div>
        <RecentChats/>
      </div></div>
    </section>
  );
};

// Percakapan terakhir dari "Tanya AI" (disimpan di perangkat). Hapus butuh dua ketukan: ikon tong sampah → "Hapus".
const RecentChats = () => {
  const toast = useToast();
  const [all, setAll] = useState(() => window.readPromptThreads?.() || []);
  const [confirmId, setConfirmId] = useState(null);
  const threads = all.slice(0, 4);
  if (!threads.length) return null;

  const remove = (id) => {
    setAll(window.deletePromptThread?.(id) || []);
    setConfirmId(null);
    toast.push(t('Percakapan dihapus.'));
  };

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-2.5 px-1">
        <div className="text-xs text-ink-soft inline-flex items-center gap-1.5"><Icon name="messageSquare" className="w-3.5 h-3.5"/> {t('Percakapan terakhir')}</div>
        <button onClick={() => navigate('/ai-partner/prompt')} className="text-xs text-emerald-300 hover:text-emerald-200">{t('Lihat semua')}</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        {threads.map(th => (
          <div key={th.id} className="relative rounded-xl border border-white/8 bg-white/[0.02] hover:bg-white/[0.05] min-w-0">
            <button onClick={() => openPromptThread(th.id)} className="w-full text-left pl-3.5 pr-11 py-3 min-w-0">
              <div className="text-sm text-ink truncate">{promptThreadTitle(th)}</div>
              <div className="text-[11px] text-ink-soft mt-0.5">
                {new Date(th.updatedAt).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })} · {t('{n} pesan', { n: th.messages.length })}
              </div>
            </button>
            {confirmId === th.id ? (
              <div className="absolute inset-0 rounded-xl flex items-center justify-between gap-2 px-3.5" style={{ background: 'rgba(var(--surf, 20,20,20),0.96)' }}>
                <span className="text-xs text-ink-muted">{t('Hapus percakapan ini?')}</span>
                <span className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => setConfirmId(null)} className="text-xs px-3 py-1.5 rounded-lg text-ink-soft hover:text-ink">{t('Batal')}</button>
                  <button onClick={() => remove(th.id)} className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25">{t('Hapus')}</button>
                </span>
              </div>
            ) : (
              <button onClick={() => setConfirmId(th.id)} aria-label={t('Hapus percakapan')}
                className="absolute top-1/2 -translate-y-1/2 right-1.5 w-9 h-9 rounded-lg flex items-center justify-center text-ink-soft hover:text-rose-300 hover:bg-white/5">
                <Icon name="trash" className="w-4 h-4"/>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const AiPartnerPage = () => {
  const status = useAiStatus({ welcome: true });
  // false | true | { title, content }: bab yang dibawa dari Bank Talkhis langsung membuka formnya.
  const [creating, setCreating] = useState(() => lihatBab() || false);
  useEffect(() => { window.logFunnel?.('view_ai_partner'); lupakanBab(); }, []);
  const listRef = React.useRef(null);
  useEffect(() => {
    if (status.loading || !creating?.content) return;
    // Jatah 1 materi gratis sudah dipakai: bab ini tidak bisa disimpan, jadi langsung tampilkan pilihan paketnya.
    if (status.tier === 'trial' && status.trial?.used) { setCreating(false); openAiUpgrade('materi'); return; }
    const id = setTimeout(() => listRef.current?.scrollIntoView({ block: 'start' }), 150);
    return () => clearTimeout(id);
  }, [status.loading]);

  const startUpload = () => {
    if (status.tier === 'trial' && status.trial?.used) { openAiUpgrade('materi'); return; }
    setCreating(true);
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <div className="page-enter">
      {status.loading ? <div className="pt-16"><GateLoading/></div>
        : accessProblem(status) ? <><BackToHome/><div className="container-x pt-6 pb-24"><AccessProblem status={status}/></div></>
        : status.tier === 'none'
          ? <>
              <BackToHome/>
              <div className="container-x pt-6 pb-24"><UpgradeCard title={t('Khusus member Talqeeh')} message={t('Masuk dengan Google dan buat akun gratis untuk mencoba AI Partner 1 materi.')}/></div>
            </>
          : <>
              {status.tokens && <div className="container-x pt-4 flex justify-end"><TokenBadge tokens={status.tokens}/></div>}
              <Composer tier={status.tier} trial={status.trial} onUpload={startUpload}/>
              <ImtihanTools onUpload={startUpload}/>
              <div ref={listRef} className="scroll-mt-20 pt-6 md:pt-10 border-t border-white/[0.06]">
                <AiPartnerList status={status} creating={creating} setCreating={setCreating}/>
              </div>
            </>}
    </div>
  );
};

/* ── Halaman materi ── */

const SUB_TABS = {
  pahami:   [{ id: 'summary', label: 'Ringkasan', icon: 'bookOpen', C: 'SummaryTab' },
             { id: 'read-muqarrar', label: 'Baca Muqarrar', icon: 'bookOpen', C: 'TalkhisTab', pro: true },
             { id: 'talkhis', label: 'Talkhis', icon: 'list', C: 'TalkhisTab', pro: true },
             { id: 'mindmap', label: 'Peta Konsep', icon: 'network', C: 'MindmapTab', pro: true },
             { id: 'material', label: "Materi & I'rab", icon: 'type', C: 'MaterialTab' }],
  hafalkan: [{ id: 'cards', label: 'Flashcard', icon: 'layers', C: 'FlashcardTab' },
             { id: 'glossary', label: 'Mufradat', icon: 'type', C: 'GlossaryTab' }],
  uji:      [{ id: 'quiz', label: 'Kuis', icon: 'target', C: 'QuizTab' },
             // Benar/salah gaya imtihan tahriri Al-Azhar (ضع علامة ✓ أو ✗ مع تصويب الخطأ).
             { id: 'tf', label: 'Benar/Salah', icon: 'check', C: 'TrueFalseTab' },
             { id: 'essay', label: 'Latihan Tahriri', icon: 'pen', C: 'EssayTab', pro: true },
             // Pola Soal × materi: topik yang sering keluar di imtihan dicocokkan dengan materi ini (pages/pola-soal.jsx).
             { id: 'pola', label: 'Pola Soal', icon: 'chart', C: 'PolaMateriTab', pro: true },
             { id: 'battle', label: 'Talqeeh Boardgame', icon: 'gamepad', C: 'BattleTab' }],
  tanya:    [{ id: 'tutor', label: 'Tutor & Syafawi', icon: 'messageSquare', C: 'TutorTab', pro: true }],
};

const AiPartnerDetail = ({ setId, status }) => {
  const toast = useToast();
  const [set, setSet]     = useState(null);
  const [error, setError] = useState('');
  const [step, setStep]   = useState('pahami');
  const [sub, setSub]     = useState({ pahami: 'summary', hafalkan: 'cards', uji: 'quiz', tanya: 'tutor' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [donation, setDonation] = useMaterialDonation(setId);
  const [donateOpen, setDonateOpen] = useState(false);
  const [pendingAsk, setPendingAsk] = useState(null);
  const [pdfContinuation, setPdfContinuation] = useState(null);
  const [checkingPdf, setCheckingPdf] = useState(false);
  const openNextPages = async () => {
    setCheckingPdf(true);
    const saved = await getPdfContinuation(window.getSession?.()?.code, set.id);
    setCheckingPdf(false);
    if (saved?.from > saved?.numPages) {
      toast.push(t('Materi ini sudah mencapai halaman terakhir PDF.'));
      return;
    }
    setPdfContinuation({ ...(saved || nextPdfRange(set.title)), maddahId: set.maddah_id });
  };
  // Baru saja diunggah (ditandai CreateWizard) → tawarkan langsung uji di Arena Imtihan, sekali saja.
  const [isNew, setIsNew] = useState(() => { try { return sessionStorage.getItem('talqeeh_new_set') === String(setId); } catch { return false; } });
  const dismissNew = () => { setIsNew(false); try { sessionStorage.removeItem('talqeeh_new_set'); } catch {} };
  const contentTop = useRef(null);
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches;

  useEffect(() => {
    aiCall('get', { set_id: setId }).then(d => {
      if (!d.ok) { setError(d.error || t('Materi tidak ditemukan')); return; }
      setSet(d.data);
      // Dibuka dari "Sesi hari ini" / halaman Framework: langsung ke tab yang dituju (learning-methods.jsx).
      const open = window.takeOpenTab?.(setId);
      if (open?.step) {
        setStep(open.step);
        if (open.sub) setSub(p => ({ ...p, [open.step]: open.sub }));
        if (open.ask) setPendingAsk(open.ask);
      }
    });
  }, [setId]);

  const handleDeleted = () => {
    forgetPdfContinuation(window.getSession?.()?.code, setId);
    toast.push(t('Materi dihapus.'));
    navigate('/ai-partner');
  };

  if (error) return <div className="container-x pb-24 text-sm text-rose-400">{error}</div>;
  if (!set) return <GateLoading/>;

  if (pdfContinuation) return (
    <div className="container-x pb-24 max-w-5xl">
      <CreateWizard tier={status.tier} continuation={pdfContinuation} onCancel={() => setPdfContinuation(null)}/>
    </div>
  );

  const isPro = status.tier === 'pro';
  const access = { tier: status.tier, isTrialSet: !isPro && status.trial?.set_id === set.id, trial: status.trial,
    // Simulasi syafawi: khusus member AI Partner berbayar (server: canSyafawi). Server lama tanpa penanda → ikut tier pro.
    syafawi: status.syafawi ?? isPro };
  const extra = { quiz_done: set.quiz_best_score != null, chatted: (set.chat || []).length > 0 };
  const meta = SOURCE_META[set.source_type] || SOURCE_META.teks;
  const current = SUB_TABS[step].find(tab => tab.id === sub[step]) || SUB_TABS[step][0];
  const TabBody = window[current.C];
  // Di HP tahapan menempel di atas layar; saat pindah tahap/tab, langsung tampilkan awal kontennya
  // (bukan tetap di tengah halaman tab sebelumnya).
  const showContent = () => setTimeout(() => {
    const el = contentTop.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - (narrow ? 56 : 0);
    if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, 0);
  const goStep = (id) => { setStep(id); showContent(); };
  const goSub = (id) => { setSub(p => ({ ...p, [step]: id })); showContent(); };
  // Pindah langsung ke tab tertentu (mis. dari ringkasan ke kuis) untuk ajakan uji diri.
  const goTo = (stepId, subId) => { setSub(p => ({ ...p, [stepId]: subId })); setStep(stepId); showContent(); };
  // "Tanya tutor" dari kuis, flashcard, peta konsep, atau tahriri: buka tab Tanya dan kirim pertanyaannya.
  // Pengguna coba gratis juga boleh, di materi coba gratisnya selama jatah cicip tutor masih ada.
  const askTutor = (isPro || trialTaste(access, 'tutor').can) ? (text) => {
    setPendingAsk(text);
    setSub(p => ({ ...p, tanya: 'tutor' }));
    setStep('tanya');
    showContent();
  } : null;

  return (
    <div className="container-x pb-24 max-w-5xl">
      {/* Header materi */}
      <div className="flex items-start justify-between gap-4 mb-4 md:mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            <Pill tone="gold">{maddahName(set.maddah_id) || t('Materi umum')}</Pill>
            <Pill><Icon name={meta.icon} className="w-3 h-3"/>{t(meta.label)}</Pill>
            {access.isTrialSet && <Pill tone="gold"><Icon name="crown" className="w-3 h-3"/>{t('Coba gratis')}</Pill>}
          </div>
          <h1 className="font-display text-lg md:text-4xl font-semibold text-ink leading-tight" style={narrow ? { fontSize: 21 } : undefined}>{set.title}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {isPro && set.source_type === 'pdf' && <button type="button" onClick={openNextPages} disabled={checkingPdf}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50">
              <Icon name="arrowRight" className="w-3.5 h-3.5"/> {checkingPdf ? t('Mencari PDF…') : t('Lanjut halaman berikutnya')}
            </button>}
            <button
              onClick={() => window.launchBattleFromSet?.(set)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-ink hover:bg-white/10 transition"
            >
              <Icon name="gamepad" className="w-3.5 h-3.5"/>
              <span>{t('Uji di Talqeeh Boardgame')}</span>
            </button>
            <button onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs text-ink-soft hover:text-rose-400 px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 transition">
              <Icon name="trash" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> {t('Hapus materi')}
            </button>
            <DonateMaterialButton info={donation} onOpen={() => setDonateOpen(true)}/>
          </div>
        </div>
        <ProgressRing percent={studyPercent(set)} size={narrow ? 46 : 56}/>
      </div>
      {isNew && (
        <NewSetArenaCard title={set.title}
          onArena={() => { dismissNew(); window.logFunnel?.('arena', 'ai_partner'); window.launchBattleFromSet?.(set); }}
          onDismiss={dismissNew}/>
      )}
      {confirmDelete && (
        <DeleteSetDialog set={set} isTrialSet={access.isTrialSet} onClose={() => setConfirmDelete(false)} onDeleted={handleDeleted}/>
      )}
      {donateOpen && donation?.available && (
        <DonateMaterialDialog set={set} info={donation} onChange={setDonation} onClose={() => setDonateOpen(false)}/>
      )}

      {/* Stepper alur belajar — di HP menempel di bawah top bar supaya pindah tahap tanpa menggulir ke atas */}
      <div className="sticky md:static z-20 -mx-4 px-4 md:mx-0 md:px-0 py-2 md:py-0 mb-3 md:mb-5 border-b border-white/[0.06] md:border-0"
        style={narrow ? { top: 'calc(56px + var(--safe-top, 0px))', background: 'var(--bg-0, #0c0c0c)' } : undefined}>
      <div className="grid grid-cols-4 gap-1.5 md:gap-2">
        {STUDY_STEPS.map((s, i) => {
          const active = step === s.id;
          const done = stepDone(s, set.progress || {}, extra);
          return (
            <button key={s.id} onClick={() => goStep(s.id)}
              className={`rounded-xl md:rounded-2xl border px-1 py-1.5 md:px-4 md:py-4 text-center md:text-left transition ${active ? 'border-emerald-500/50 bg-emerald-500/12' : 'border-white/8 bg-white/3 hover:border-white/15'}`}>
              <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-0.5 md:gap-2 md:mb-1">
                <span className={`w-5 h-5 md:w-6 md:h-6 rounded-full text-[10px] md:text-[11px] font-semibold flex items-center justify-center flex-shrink-0 ${done ? 'bg-emerald-500 text-black' : active ? 'bg-white/15 text-ink' : 'bg-white/8 text-ink-soft'}`}>
                  {done ? <Icon name="check" className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={2.4}/> : i + 1}
                </span>
                <span className={`text-[11.5px] md:text-sm font-medium leading-tight ${active ? 'text-ink' : 'text-ink-muted'}`}>{t(s.label)}</span>
              </div>
              <div dir="rtl" className="hidden md:block text-gold-300/70 text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 15 }}>{s.ar}</div>
            </button>
          );
        })}
      </div>
      </div>
      <div ref={contentTop}/>

      {window.MasteryCard && <window.MasteryCard set={set} askTutor={askTutor}/>}

      {/* Sub-tab */}
      {SUB_TABS[step].length > 1 && (
        <div className="flex gap-2 mb-4 md:mb-5 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
          {SUB_TABS[step].map(tab => (
            <button key={tab.id} onClick={() => goSub(tab.id)}
              className={`flex-shrink-0 text-[13px] md:text-sm px-3 md:px-4 py-2 rounded-xl border font-medium flex items-center gap-2 transition ${sub[step] === tab.id
                ? 'text-emerald-200 border-emerald-600/35 bg-emerald-500/15'
                : 'bg-white/4 text-ink-muted border-white/8 hover:bg-white/7'}`}>
              <Icon name={tab.icon} className="w-4 h-4"/>{t(tab.label)}
              {tab.pro && !isPro && <Icon name="crown" className="w-3.5 h-3.5 text-gold-300"/>}
            </button>
          ))}
        </div>
      )}

      <SpeechPlayer/>
      <TabBody key={`${set.id}-${current.id === 'read-muqarrar' ? 'talkhis' : current.id}`} set={set} setSet={setSet} access={access}
        reading={current.id === 'read-muqarrar'}
        askTutor={askTutor} goTo={goTo} initialAsk={current.id === 'tutor' ? pendingAsk : null} onAsked={() => setPendingAsk(null)}/>
    </div>
  );
};

const AiPartnerDetailPage = ({ setId }) => {
  const status = useAiStatus({ welcome: true });
  return (
    <div className="page-enter">
      <BackToHome to="/ai-partner" label={t('Semua materi')}/>
      <div className="pt-4">
        {status.loading ? <GateLoading/>
          : accessProblem(status) ? <div className="container-x pb-24"><AccessProblem status={status}/></div>
          : status.tier === 'none'
            ? <div className="container-x pb-24"><UpgradeCard title={t('Khusus member Talqeeh')}/></div>
            : <AiPartnerDetail key={setId} setId={setId} status={status}/>}
      </div>
    </div>
  );
};

Object.assign(window, { AiPartnerPage, AiPartnerDetailPage });
