import React, { useState } from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Muqaranah: diskusi AI langsung di halaman mas'alah (aksi 'muqaranah-ai', memotong token AI Partner).
   Pengganti utama "salin prompt ke ChatGPT": pengguna tetap di Talqeeh. Empat jalan: sebab khilaf,
   latihan 3 soal yang dinilai AI, contoh jawaban tahriri, dan pertanyaan bebas. Yang belum berlangganan
   melihat isi fiturnya lalu ditawari berlangganan. */

const ringkasEntry = (e) => ({
  title: e.title, titleArabic: e.titleArabic, question: e.question, notes: e.notes,
  views: (e.views || []).map(v => ({
    scholar: v.scholar, scholarArabic: v.scholarArabic, school: v.school, position: v.position,
    evidence: v.evidence ? { arabic: v.evidence.arabic, translation: v.evidence.translation } : null,
    reasoning: v.reasoning, source: v.source,
  })),
});

const Md = ({ text }) => (
  <div className="text-[15px] leading-relaxed [&_h2]:text-ink [&_h2]:font-semibold [&_h2]:text-lg [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-ink [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_p]:text-ink [&_li]:text-ink"
    dangerouslySetInnerHTML={{ __html: window.renderMarkdown ? window.renderMarkdown(text) : text.replace(/[<>&]/g, '') }}/>
);

const JALAN = [
  { op: 'sebab', label: () => t('Jelaskan sebab khilafnya'), ket: () => t("Mawdhi' al-khilaf, sabab, dan thamarat-nya") },
  { op: 'soal', label: () => t('Latihan 3 soal'), ket: () => t('Jawab sendiri, lalu dinilai AI') },
  { op: 'tahriri', label: () => t('Contoh jawaban tahriri'), ket: () => t('Soal ala imtihan Azhar beserta jawabannya') },
];

const Fitur = () => (
  <ul className="mt-3 space-y-1.5 text-sm text-ink">
    <li>✓ {t("Jelaskan sebab khilaf, titik perbedaan, dan akibat praktisnya.")}</li>
    <li>✓ {t('Latihan 3 soal dari mas\'alah ini, jawabanmu dinilai AI.')}</li>
    <li>✓ {t('Contoh jawaban tahriri gaya imtihan Al-Azhar, plus tips nilai penuh.')}</li>
    <li>✓ {t("Tanya apa saja tentang mas'alah ini tanpa keluar dari Talqeeh.")}</li>
  </ul>
);

const Gerbang = () => (
  <div className="rounded-2xl bg-gold-500/12 ring-1 ring-gold-500/40 p-5" data-muq-ai-gerbang>
    <h3 className="text-lg font-semibold text-ink">{t('Diskusikan mas\'alah ini dengan AI')}</h3>
    <p className="mt-1 text-sm text-ink-muted leading-relaxed">{t('Fitur ini khusus pelanggan AI Partner. Akunmu belum berlangganan.')}</p>
    <Fitur/>
    <button onClick={() => window.openAiUpgrade?.('muqaranah')} className="btn btn-gold w-full mt-4 active:scale-[0.99]" data-muq-ai-join>{t('Lihat cara berlangganan')}</button>
  </div>
);

const Latihan = ({ soal, entry, onSimpan }) => {
  const [jawab, setJawab] = useState(() => soal.map(() => ''));
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState('');
  const [galat, setGalat] = useState('');
  const periksa = async () => {
    if (sibuk || !jawab.some(a => a.trim().length > 1)) return;
    setSibuk(true); setGalat('');
    const r = await window.aiCall('muqaranah-ai', { op: 'nilai', entry: ringkasEntry(entry), soal, answers: jawab });
    setSibuk(false);
    if (!r.ok) { if (r.upgrade) window.openAiUpgrade?.('muqaranah'); setGalat(r.error || t('Gagal menilai. Coba lagi.')); return; }
    setHasil(r.text);
  };
  return (
    <div className="space-y-3" data-muq-ai-latihan>
      {soal.map((s, i) => (
        <div key={i} className="rounded-xl bg-black/25 p-4">
          <label htmlFor={`muq-jawab-${i}`} className="block text-[15px] font-semibold text-ink leading-snug">{i + 1}. {s.q}</label>
          <textarea id={`muq-jawab-${i}`} value={jawab[i]} rows={2} dir="auto" disabled={!!hasil}
            onChange={e => { const v = e.target.value.slice(0, 800); setJawab(j => j.map((x, k) => (k === i ? v : x))); }}
            className="mt-2 w-full rounded-lg bg-white/[0.05] px-3 py-2 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-gold-500/60 disabled:opacity-80"
            placeholder={t('Tulis jawabanmu…')}/>
          {hasil && <p className="mt-2 text-sm text-emerald-200"><span className="font-semibold">{t('Kunci:')}</span> {s.kunci}</p>}
        </div>
      ))}
      {!hasil && (
        <button onClick={periksa} disabled={sibuk || !jawab.some(a => a.trim().length > 1)} className="btn btn-gold w-full active:scale-[0.99] disabled:opacity-60" data-muq-ai-periksa>
          {sibuk ? t('AI sedang menilai jawabanmu…') : t('Periksa jawabanku')}
        </button>
      )}
      {galat && <p className="text-sm text-rose-300" role="alert">{galat}</p>}
      {hasil && (
        <div className="rounded-xl bg-white/[0.04] p-4">
          <Md text={hasil}/>
          <button onClick={() => onSimpan(t('Latihan'), soal.map((s, i) => `**${i + 1}. ${s.q}**\n\n${t('Jawabanku:')} ${jawab[i] || '-'}\n\n${t('Kunci:')} ${s.kunci}`).join('\n\n') + '\n\n---\n\n' + hasil)}
            className="btn btn-ghost text-sm mt-3">{t('Simpan ke Kurasah')}</button>
        </div>
      )}
    </div>
  );
};

const Diskusi = ({ entry }) => {
  const [op, setOp] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [teks, setTeks] = useState('');
  const [soal, setSoal] = useState(null);
  const [galat, setGalat] = useState('');
  const [tanya, setTanya] = useState('');
  const [tanyaan, setTanyaan] = useState('');
  const toast = window.useToast?.();

  const jalankan = async (pilih, question) => {
    if (sibuk) return;
    setOp(pilih); setSibuk(true); setGalat(''); setTeks(''); setSoal(null);
    const r = await window.aiCall('muqaranah-ai', { op: pilih, entry: ringkasEntry(entry), question });
    setSibuk(false);
    if (!r.ok) { if (r.upgrade) window.openAiUpgrade?.('muqaranah'); setGalat(r.error || t('Gagal memuat jawaban AI. Coba lagi.')); return; }
    if (pilih === 'soal') setSoal(r.soal || []); else setTeks(r.text || '');
  };

  const simpan = (judulBagian, isi) => {
    if (!window.loadNotes || !window.saveNotes) return;
    const now = new Date().toISOString();
    const note = {
      id: 'note_' + Date.now(), title: `${entry.title} · ${judulBagian}`, body: isi,
      tags: [entry.category, 'muqaranah'].filter(Boolean),
      source: { type: 'muqaranah', id: entry.id, label: entry.title }, createdAt: now, updatedAt: now,
    };
    window.saveNotes([note, ...window.loadNotes()]);
    toast?.push?.(t('Tersimpan ke Kurasah!'));
  };
  const judulOp = { sebab: t('Sebab khilaf'), tahriri: t('Contoh jawaban tahriri'), tanya: tanyaan };

  return (
    <div data-muq-ai>
      <div className="grid sm:grid-cols-3 gap-2">
        {JALAN.map(j => (
          <button key={j.op} onClick={() => jalankan(j.op)} disabled={sibuk} data-muq-ai-op={j.op}
            className={`text-left rounded-xl px-4 py-3 transition-colors active:scale-[0.99] disabled:opacity-60 ${op === j.op ? 'bg-gold-500/20 ring-1 ring-gold-500/60' : 'bg-white/[0.05] hover:bg-white/[0.09]'}`}>
            <div className="text-[15px] font-semibold text-ink">{j.label()}</div>
            <div className="text-[13px] text-ink-muted mt-0.5">{j.ket()}</div>
          </button>
        ))}
      </div>

      <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); const q = tanya.trim(); if (q.length < 4) return; setTanyaan(q); jalankan('tanya', q); }}>
        <label htmlFor="muq-tanya" className="sr-only">{t("Tanya tentang mas'alah ini")}</label>
        <input id="muq-tanya" value={tanya} onChange={e => setTanya(e.target.value.slice(0, 600))} dir="auto" data-muq-ai-tanya
          className="flex-1 min-w-0 rounded-xl bg-black/30 px-4 py-3 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-gold-500/60"
          placeholder={t("Tanya tentang mas'alah ini…")}/>
        <button type="submit" disabled={sibuk || tanya.trim().length < 4} className="btn btn-gold px-5 disabled:opacity-60">{t('Tanya')}</button>
      </form>
      <p className="mt-1.5 text-[12px] text-ink-muted">{t('Memakai token AI Partner. Jawaban AI bisa keliru; cocokkan dengan muqarrar dan gurumu.')}</p>

      {sibuk && <div className="mt-4 rounded-xl bg-white/[0.04] p-4 text-sm text-ink-muted" role="status">{op === 'soal' ? t('AI sedang menyusun soal…') : t('AI sedang menulis jawaban…')}</div>}
      {galat && <p className="mt-3 text-sm text-rose-300" role="alert">{galat}</p>}

      {soal && soal.length > 0 && <div className="mt-4"><Latihan key={JSON.stringify(soal)} soal={soal} entry={entry} onSimpan={simpan}/></div>}
      {teks && (
        <div className="mt-4 rounded-xl bg-white/[0.04] p-4 md:p-5" data-muq-ai-hasil>
          {op === 'tanya' && tanyaan && <p className="text-sm text-gold-200 mb-2">{t('Pertanyaanmu:')} {tanyaan}</p>}
          <Md text={teks}/>
          <button onClick={() => simpan(judulOp[op] || t('Diskusi AI'), (op === 'tanya' ? `**${t('Pertanyaanku:')}** ${tanyaan}\n\n` : '') + teks)} className="btn btn-ghost text-sm mt-3">{t('Simpan ke Kurasah')}</button>
        </div>
      )}
    </div>
  );
};

export const MuqaranahDiskusi = ({ entry }) => {
  const st = window.useAiStatus();
  if (st.loading) return <div className="rounded-2xl bg-white/[0.04] p-6 text-center text-sm text-ink-muted">{t('Memeriksa akses AI Partner…')}</div>;
  if (st.tier === 'error' && window.AccessProblem) return <window.AccessProblem status={st}/>;
  if (st.tier !== 'pro') return <Gerbang/>;
  return <Diskusi entry={entry}/>;
};

window.MuqaranahDiskusi = MuqaranahDiskusi;
