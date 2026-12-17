import React, { useState } from 'react';
import { t } from '../i18n.js';
/* Talqeeh — penjelasan "untuk apa fitur ini" dan "kenapa AI Partner":
   - WhyAiPartner: perbandingan Library saja vs Library + AI Partner (halaman Gabung).
   - ImtihanTools: tiga alat persiapan imtihan di beranda AI Partner (Talkhis menonjol, Live Caption, Ilmi Index),
     masing-masing dengan "untuk apa", "cocok saat", dan perkiraan biaya token. */

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');

const Row = ({ children }) => (
  <li className="flex gap-2 text-[13px] leading-relaxed text-ink-muted">
    <span className="text-emerald-300 flex-shrink-0">✓</span><span>{children}</span>
  </li>
);

export const WhyAiPartner = ({ tokens }) => {
  const libraryPrice = typeof LIBRARY_PRICE !== 'undefined' ? LIBRARY_PRICE : '';
  const small = tokens?.small;
  return (
    <section className="max-w-6xl mx-auto mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-7" data-why-ai>
      <div className="text-[11px] uppercase tracking-[0.18em] text-gold-400 mb-1.5">{t("Library atau AI Partner?")}</div>
      <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink leading-tight">{t("Bedanya satu: siapa yang mengerjakan")}</h2>
      <p className="text-sm text-ink-muted mt-2 max-w-2xl leading-relaxed">
        {t("Library memberimu bahan siap pakai yang kamu jalankan sendiri. AI Partner membaca muqarrar-mu lalu mengerjakannya untukmu.")}
      </p>
      <div className="grid md:grid-cols-2 gap-4 mt-5">
        <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-4 md:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-display text-lg font-semibold text-ink">{t("Library saja")}</div>
            <div className="text-sm text-gold-200">{libraryPrice} · {t("sekali bayar")}</div>
          </div>
          <p className="text-xs text-ink-soft mt-0.5 mb-3">{t("Berlaku selamanya, tanpa token.")}</p>
          <ul className="space-y-1.5">
            <Row>{t("Prompt siap pakai untuk tiap maddah, tinggal salin ke ChatGPT atau Gemini milikmu")}</Row>
            <Row>{t("Bank Soal imtihan, Siap Imtihan, dan Learning Path")}</Row>
            <Row>{t("Kurasah untuk menyimpan catatan")}</Row>
          </ul>
          <p className="text-[12px] text-ink-soft mt-3 leading-relaxed">{t("Cocok kalau kamu sudah biasa memakai ChatGPT/Gemini dan butuh bahan serta soal yang tepat untuk maddah Azhar.")}</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 md:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-display text-lg font-semibold text-ink">Library + AI Partner</div>
            <div className="text-sm text-emerald-200">{small ? t('mulai {harga}', { harga: formatRupiah(small.price) }) : t('pakai token')}</div>
          </div>
          <p className="text-xs text-ink-soft mt-0.5 mb-3">{t("Library selamanya ikut di setiap paket token.")}</p>
          <ul className="space-y-1.5">
            <Row>{t("Muqarrar-mu sendiri (PDF, foto, rekaman) dibaca AI, lalu jadi ringkasan, kuis, flashcard, dan tutor, tanpa menulis prompt")}</Row>
            <Row>{t("Khusus teks Arab: i'rab, harakat, terjemah, dan baca halaman scan")}</Row>
            <Row>{t("Talkhis muqarrar untuk imtihan, Live Caption kuliah, dan Ilmi Index kitab tebal")}</Row>
          </ul>
          <p className="text-[12px] text-ink-soft mt-3 leading-relaxed">{t("Cocok kalau kamu ingin muqarrar-mu sendiri langsung jadi bahan latihan, dan tidak mau repot meramu prompt. Token tidak hangus.")}</p>
        </div>
      </div>
      <p className="text-xs text-ink-soft mt-4 leading-relaxed">
        {t("Masih ragu? Mulai dari akun gratis: ada token gratis untuk mencoba AI Partner dengan materimu sendiri sebelum membeli apa pun.")}
      </p>
    </section>
  );
};

const Card = ({ tone, title, badge, what, when, cost, cta, onClick, wide }) => (
  <div className={`rounded-2xl border p-4 md:p-5 flex flex-col ${wide ? 'md:col-span-3' : ''}`}
    style={{ borderColor: tone.border, background: tone.bg }}>
    <div className="flex items-start justify-between gap-2">
      <h3 className="font-display text-lg font-semibold text-ink leading-snug">{title}</h3>
      {badge && <span className="text-[10px] uppercase tracking-wider rounded-full px-2 py-0.5 border" style={{ borderColor: tone.border, color: tone.text }}>{badge}</span>}
    </div>
    <p className="text-[13px] text-ink-muted leading-relaxed mt-1.5">{what}</p>
    <p className="text-[12px] text-ink-soft leading-relaxed mt-2"><b className="text-ink-muted">{t("Cocok saat:")}</b> {when}</p>
    <div className="mt-auto pt-3 flex items-center justify-between gap-3 flex-wrap">
      <span className="text-[11px] text-ink-soft">{cost}</span>
      <button onClick={onClick} className="btn btn-ghost text-xs px-3.5 py-2" style={{ borderColor: tone.border, color: tone.text }}>{cta}</button>
    </div>
  </div>
);

export const ImtihanTools = ({ onUpload }) => {
  const shop = window.useTokens?.();
  const g = shop?.guide || {};
  const [busy, setBusy] = useState(false);
  const costTalkhis = g.talkhis ? t('±{n} token per muqarrar', { n: fmt(g.talkhis) }) : t('memakai token');
  const costLive = g.livePerMinute ? t('±{n} token per menit', { n: fmt(g.livePerMinute) }) : t('memakai token');
  const costIlmi = g.ilmi ? t('±{n} token per kitab', { n: fmt(g.ilmi) }) : t('memakai token');
  // Talkhis bekerja di dalam sebuah materi: buka materi terbaru ke tab Talkhis, atau minta unggah dulu.
  const openTalkhis = async () => {
    setBusy(true);
    try {
      const d = await window.aiCall('list');
      const latest = d?.ok && Array.isArray(d.data) ? d.data[0] : null;
      if (latest?.id) { window.openSetTab?.(latest.id, 'pahami', 'talkhis'); }
      else onUpload?.();
    } finally { setBusy(false); }
  };
  return (
    <section className="container-x pt-6" data-imtihan-tools>
      <div className="max-w-4xl mx-auto">
        <div className="text-[11px] uppercase tracking-[0.18em] text-gold-400 mb-1.5">{t("Persiapan imtihan")}</div>
        <div className="grid md:grid-cols-3 gap-3">
          <Card wide title={t("Talkhis muqarrar: ringkasan Arab siap hafal")}
            badge={t("Paling dipakai menjelang imtihan")}
            tone={{ border: 'rgba(201,168,106,0.45)', bg: 'linear-gradient(135deg, rgba(201,168,106,0.12), rgba(62,207,142,0.05))', text: '#e6cf9c' }}
            what={t("Ubah satu muqarrar jadi talkhis berbahasa Arab per judul, lengkap dengan cek kelengkapan terhadap muqarrar aslinya, soal latihan, dan PDF siap cetak. Hasilnya bacaan inti yang bisa kamu hafal dan ulang, bukan ringkasan sekilas.")}
            when={t("seminggu atau dua minggu sebelum imtihan, saat muqarrar tebal dan waktu mulai sempit.")}
            cost={costTalkhis}
            cta={busy ? t('Membuka…') : t('Buat talkhis')} onClick={openTalkhis}/>
          <Card title="Live Caption"
            tone={{ border: 'rgba(62,207,142,0.3)', bg: 'rgba(62,207,142,0.05)', text: '#7ee2b8' }}
            what={t("Dengarkan kuliah duktur lewat HP: ucapannya jadi transkrip Arab dengan terjemah Indonesia saat itu juga. Bagian yang ditekankan duktur ditandai, lalu bisa dijadikan talkhisan.")}
            when={t("kuliah berbahasa Arab yang cepat atau pakai 'ammiyah, dan kamu ingin tidak ketinggalan inti pelajaran.")}
            cost={costLive} cta={t("Coba Live Caption")} onClick={() => navigate('/ai-partner/live')}/>
          <Card title="Ilmi Index"
            tone={{ border: 'rgba(201,168,106,0.3)', bg: 'rgba(201,168,106,0.05)', text: '#e6cf9c' }}
            what={t("Unggah PDF muqarrar yang tebal: Ilmi Index membaca semua halamannya, lalu menyusun daftar pembahasan (apa saja yang dibahas dan di halaman PDF berapa), lengkap dengan kutipan dan kitab sumber yang disebut, dan dicek ke teks aslinya.")}
            when={t("muqarrar ratusan halaman: mau tahu peta isinya, mencari di halaman berapa suatu masalah dibahas, atau memeriksa sebuah kutipan.")}
            cost={costIlmi} cta={t("Buka Ilmi Index")} onClick={() => navigate('/ilmi-index')}/>
          <Card title="Kurasah"
            tone={{ border: 'rgba(255,255,255,0.14)', bg: 'rgba(255,255,255,0.03)', text: '#d4d4d8' }}
            what={t("Buku catatanmu: simpan hasil AI (ringkasan, talkhis, jawaban tutor) dan tulisanmu sendiri di satu tempat, lalu jadikan catatan itu materi AI Partner kapan saja.")}
            when={t("menjelang imtihan, saat kamu perlu satu tempat untuk semua yang sudah dipelajari.")}
            cost={t("gratis, tanpa token")} cta={t("Buka Kurasah")} onClick={() => navigate('/kurasah')}/>
        </div>
      </div>
    </section>
  );
};
