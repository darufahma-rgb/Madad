import React, { useState, useEffect } from 'react';
import { t } from '../i18n.js';
/* Talqeeh, Program 30 Hari: rencana belajar harian setelah workshop "Menuju Imtihan" (publik: /program-30-hari).
   Mengikuti alur lima langkah dari workshop: baca sendiri, pahami, rangkum sendiri, uji diri, ulang berjarak.
   Kemajuan dan tanggal mulai disimpan di browser masing-masing (localStorage), tidak dikirim ke server. */

const P30_KEY = 'talqeeh_program30_v1';

// Prompt siap salin; kata dalam [kurung siku] diganti sendiri. Sama dengan lima prompt di slide workshop, ditambah dua.
const PR = {
  pahami: 'Aku mahasiswa [tingkat] [fakultas], sedang belajar [bab] dari [kitab]. Jelaskan bagian [yang tidak kupahami] satu poin demi satu poin, tiap poin dengan satu contoh.',
  uji: 'Jangan jelaskan dulu. Uji aku tentang [bab] dengan lima soal, satu per satu. Tunggu jawabanku, lalu koreksi dan beri tahu bagian mana yang masih lemah.',
  tahriri: 'Ini jawabanku untuk soal: [soal]. Jawabanku: [jawaban]. Nilai seperti duktur menilai tahriri: apa yang kurang, apa yang salah, dan bagaimana jawaban yang lengkap.',
  rangkum: 'Ini talkhis yang kutulis sendiri tentang [bab]: [talkhis]. Bandingkan dengan materinya: poin apa yang terlewat atau keliru? Jangan tulis ulang talkhisnya.',
  syafawi: 'Berperanlah sebagai penguji syafawi untuk [bab]. Satu pertanyaan sekali jalan, tunggu jawabanku, beri umpan balik singkat, lalu naikkan kesulitan. Setelah 8 pertanyaan, nilai kesiapanku dan sebut bagian yang lemah.',
  lemah: 'Ini daftar soal yang kujawab salah beberapa hari terakhir: [daftar]. Kelompokkan menjadi beberapa tema kelemahan, lalu uji aku tentang tema yang paling sering salah. Satu soal sekali jalan.',
};

const WEEKS = [
  { title: t('Pekan 1 · Fondasi'), goal: t('Menjalankan alur lima langkah pada satu bab sampai terasa biasa.'), days: [
    { d: 1, t: t('Pilih satu bab dan baca sendiri'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Pilih satu bab yang memang akan diujikan. Baca sekali tanpa AI, lalu tandai bagian yang belum paham (paling banyak lima).'), tip: t('Belum boleh membuka AI. Daftar bagian yang tidak paham adalah hasil hari ini.') },
    { d: 2, t: t('Unggah dan pahami bagian yang ditandai'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Unggah bab itu ke AI Partner. Tanyakan hanya bagian yang kamu tandai kemarin. Untuk kalimat Arab yang sulit, blok kalimatnya lalu minta penjelasan.'), prompt: 'pahami', tip: t('Coba tebak dulu sebelum bertanya. Lima menit berpikir sendiri lebih berharga dari satu jam dijelaskan.') },
    { d: 3, t: t('Tulis talkhis sendiri'), m: 30, task: t('Tutup kitab dan catatan. Tulis ringkasan bab itu dengan kata sendiri (lima sampai sepuluh baris), lalu bandingkan dengan Ringkasan di AI Partner. Kalau mau bacaan inti Arab yang siap dihafal, buat Talkhis muqarrar untuk satu judul dan cocokkan dengan tulisanmu.'), prompt: 'rangkum', tip: t('Tulis sendiri dulu, baru bandingkan. Talkhis Talqeeh melengkapi latihanmu, bukan menggantikannya.') },
    { d: 4, t: t('Uji diri, kitab ditutup'), m: 30, tool: ['AI Partner', '/ai-partner'], task: t('Kerjakan flashcard dan kuis dari bab itu tanpa melihat catatan. Catat semua soal yang salah di satu tempat.'), prompt: 'uji', tip: t('Jangan mengejar nilai sempurna. Yang dicari justru soal yang salah.') },
    { d: 5, t: t('Ulang yang salah (H+1)'), m: 20, task: t('Ulang soal yang salah dari hari ke-4 tanpa membuka AI. Yang masih salah, tandai lagi. Flashcard Talqeeh akan memunculkan kartu yang sama pada hari ke-1, 3, 7, dan 14.'), tip: t('Pengulangan di hari berikutnya menahan lupa sebelum terlalu jauh.') },
    { d: 6, t: t('Satu soal tahriri'), m: 35, tool: ['AI Partner', '/ai-partner'], task: t('Tulis jawaban satu soal tahriri dari bab itu dengan batas waktu 15 menit. Minta AI menilainya seperti duktur, lalu perbaiki jawabanmu.'), prompt: 'tahriri', tip: t('Latih menulis jawaban lengkap dalam waktu terbatas, seperti kertas ujian.') },
    { d: 7, t: t('Evaluasi pekan 1 (H+3)'), m: 25, task: t('Ulang daftar soal yang salah dari hari ke-4 dan ke-6. Tulis tiga kalimat: apa yang sudah menempel, apa yang belum, dan satu hal yang akan diubah pekan depan.'), tip: t('Pekan pertama paling berat. Cukup satu bab yang benar-benar kamu kuasai.') },
  ] },
  { title: t('Pekan 2 · Perluas'), goal: t('Menambah bab baru tanpa melupakan yang lama.'), days: [
    { d: 8, t: t('Bab kedua: baca sendiri'), m: 40, task: t('Ulangi langkah hari ke-1 pada bab kedua. Baca sendiri, tandai bagian yang belum paham.'), tip: t('Muqarrar tebal? Ilmi Index memetakan isi dan halamannya. Kuliah duktur cepat? Live Caption membuat transkrip Arab dengan terjemahnya.') },
    { d: 9, t: t('Bab kedua: pahami'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Unggah bab kedua dan tanyakan bagian yang ditandai. Gunakan Tutor dengan mode guru menyala: coba jawab dua kali sebelum meminta jawabannya.'), prompt: 'pahami' },
    { d: 10, t: t('Bab kedua: talkhis sendiri'), m: 30, task: t('Tutup kitab, tulis talkhis dengan kata sendiri, lalu bandingkan dengan ringkasan AI.'), prompt: 'rangkum' },
    { d: 11, t: t('Uji bab kedua dan ulang bab pertama (H+7)'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Uji bab kedua dengan kuis tanpa catatan. Lalu kerjakan ulang kuis bab pertama: yang dulu salah, sekarang bagaimana?'), prompt: 'uji' },
    { d: 12, t: t('Bab ketiga: baca dan pahami'), m: 60, task: t('Dua langkah sekaligus pada bab ketiga: baca sendiri 25 menit, tandai, lalu tanyakan hanya yang ditandai.'), prompt: 'pahami' },
    { d: 13, t: t('Bab ketiga: talkhis dan uji'), m: 50, task: t('Tulis talkhis sendiri, bandingkan, lalu uji diri dengan kuis. Catat soal yang salah.'), prompt: 'rangkum' },
    { d: 14, t: t('Evaluasi pekan 2'), m: 30, tool: ['Kurasah', '/kurasah'], task: t('Kumpulkan semua soal yang salah dari tiga bab dan simpan di Kurasah. Ulangi sepuluh soal yang paling sulit tanpa membuka catatan.'), prompt: 'lemah', tip: t('Daftar soal salah adalah bahan belajarmu, bukan aib.') },
  ] },
  { title: t('Pekan 3 · Uji'), goal: t('Berlatih seperti ujian: waktu terbatas, kitab tertutup.'), days: [
    { d: 15, t: t('Soal tahriri bab 1 sampai 3'), m: 45, tool: ['AI Partner', '/ai-partner'], task: t('Kerjakan dua soal tahriri dari bab berbeda dengan batas waktu 20 menit tiap soal. Minta AI menilai keduanya.'), prompt: 'tahriri' },
    { d: 16, t: t('Perbaiki jawaban tahriri'), m: 30, task: t('Tulis ulang bagian jawaban yang dinilai kurang. Bandingkan dengan jawaban lengkap dari AI, lalu cek ke kitab untuk bagian yang meragukan.'), tip: t('Kalau penjelasan AI berbeda dengan muqarrar, muqarrar yang dipegang.') },
    { d: 17, t: t('Talqeeh Boardgame'), m: 25, tool: ['Talqeeh Boardgame', '/battle'], task: t('Mainkan satu putaran Talqeeh Boardgame dari materi sendiri. Catat soal yang membuatmu salah.') },
    { d: 18, t: t('Bab keempat: baca dan pahami'), m: 60, task: t('Baca sendiri lalu tanyakan bagian yang ditandai. Satu bab baru per beberapa hari sudah cukup.'), prompt: 'pahami' },
    { d: 19, t: t('Bab keempat: talkhis dan uji'), m: 50, task: t('Tulis talkhis sendiri, bandingkan, lalu kuis tanpa catatan.'), prompt: 'rangkum' },
    { d: 20, t: t('Simulasi syafawi'), m: 30, tool: ['AI Partner', '/ai-partner'], task: t('Minta AI berperan sebagai penguji syafawi untuk satu bab. Jawab lisan atau tulis singkat, delapan pertanyaan.'), prompt: 'syafawi' },
    { d: 21, t: t('Evaluasi pekan 3: peta kelemahan'), m: 30, task: t('Dari semua soal yang salah, tentukan tiga bab atau tema terlemah. Itulah fokus pekan terakhir.'), prompt: 'lemah' },
  ] },
  { title: t('Pekan 4 · Matang'), goal: t('Menguatkan yang lemah dan memastikan semuanya siap diuji.'), days: [
    { d: 22, t: t('Talkhis tiga bab terlemah'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Baca ulang talkhis yang kamu tulis sendiri untuk tiga bab terlemah. Lalu buat Talkhis muqarrar Talqeeh untuk bab itu sebagai bacaan inti Arab yang siap dihafal, dan bandingkan dengan tulisanmu.'), tip: t('Talkhis muqarrar memakai token per judul. Pilih bab terlemah dulu.') },
    { d: 23, t: t('Uji tiga bab terlemah'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Kuis tiga bab terlemah tanpa catatan. Catat soal yang masih salah.'), prompt: 'uji' },
    { d: 24, t: t('Tutor mode guru pada bagian tersulit'), m: 40, tool: ['AI Partner', '/ai-partner'], task: t('Pilih tiga bagian tersulit. Tanyakan lewat Tutor dengan mode guru menyala, dan coba jawab sendiri sebelum menekan “Sudah coba, kasih jawabannya”.') },
    { d: 25, t: t('Simulasi tahriri penuh'), m: 90, task: t('Kerjakan satu kertas latihan seperti ujian: waktu sesuai ujian sebenarnya, kitab dan catatan tertutup, tanpa AI selama mengerjakan.'), tip: t('AI hanya dipakai sesudahnya untuk menilai.') },
    { d: 26, t: t('Nilai simulasi dan perbaiki'), m: 45, tool: ['AI Partner', '/ai-partner'], task: t('Minta AI menilai jawaban simulasi kemarin. Kumpulkan kesalahan, perbaiki, dan cek ke kitab bagian yang meragukan.'), prompt: 'tahriri' },
    { d: 27, t: t('Ulang berjarak: hanya yang salah'), m: 30, task: t('Ulang daftar soal yang salah, kitab ditutup. Tidak menambah materi baru.') },
    { d: 28, t: t('Simulasi syafawi kedua'), m: 30, tool: ['AI Partner', '/ai-partner'], task: t('Ulangi simulasi syafawi untuk bab yang berbeda. Hafal ulang ta’rif dan istilah yang wajib persis.'), prompt: 'syafawi' },
    { d: 29, t: t('Ringankan'), m: 25, task: t('Baca talkhis sendiri saja. Berhenti menambah materi baru. Tidur cukup; begadang merugikan dua kali.'), tip: t('Satu jam sehari selama sepuluh hari mengalahkan sepuluh jam dalam semalam.') },
    { d: 30, t: t('Evaluasi 30 hari'), m: 30, task: t('Tulis: apa yang paling membantu, apa yang paling sulit dijaga, dan jadwal belajar untuk 30 hari berikutnya atau menuju imtihan.'), tip: t('Kalau imtihan tinggal kurang dari 30 hari, mulai dari pekan 3 dan perpendek sesuai sisa waktu.') },
  ] },
];

const TOTAL = WEEKS.reduce((n, w) => n + w.days.length, 0);
const todayStr = () => new Date().toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

const read = () => { try { const v = JSON.parse(localStorage.getItem(P30_KEY) || '{}'); return { start: v.start || '', done: v.done || {} }; } catch { return { start: '', done: {} }; } };

const Program30Page = () => {
  const [state, setState] = useState(read);
  const [copied, setCopied] = useState('');
  useEffect(() => { try { localStorage.setItem(P30_KEY, JSON.stringify(state)); } catch {} }, [state]);

  const doneCount = Object.keys(state.done).length;
  const pct = Math.round(doneCount / TOTAL * 100);
  const todayDay = state.start ? Math.min(TOTAL, Math.max(1, daysBetween(state.start, todayStr()) + 1)) : null;
  const toggle = (d) => setState(s => { const done = { ...s.done }; if (done[d]) delete done[d]; else done[d] = 1; return { ...s, done }; });
  const copy = async (key, text) => {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {}
    if (!ok) { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch {} }
    if (ok) { setCopied(key); setTimeout(() => setCopied(''), 1500); }
  };
  const go = (to) => (e) => { e.preventDefault(); window.navigate ? window.navigate(to) : (window.location.href = to); };

  return (
    <div className="container-x py-8 md:py-14" data-program30>
      <div className="max-w-3xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t("Setelah workshop")}</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink mb-3" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>{t("Program")} <span className="text-emerald-300">{t("30 hari")}</span> {t("belajar dengan Talqeeh")}</h1>
        <p className="text-ink-muted leading-relaxed mb-6">{t("Satu tugas kecil tiap hari, 20 sampai 60 menit, mengikuti alur lima langkah dari workshop: baca sendiri, pahami, rangkum sendiri, uji diri, ulang berjarak. Kamu bisa mengikutinya dengan bab muqarrar apa pun.")}</p>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:p-5 mb-6" data-p30-summary>
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <div><span className="font-display text-4xl font-semibold text-emerald-300 num">{doneCount}</span><span className="text-xl text-ink-muted num"> / {t("{n} hari", { n: TOTAL })}</span></div>
            <div className="text-right">
              {state.start ? <div className="text-sm text-ink-muted">{t("Mulai {date}", { date: new Date(state.start).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' }) })}{todayDay ? <> · {t("kalimat|hari ini")} <b className="text-ink">{t("hari ke-{n}", { n: todayDay })}</b></> : null}</div> : <div className="text-sm text-ink-muted">{t("Belum dimulai")}</div>}
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/10 mt-3 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }}/></div>
          <div className="flex flex-wrap gap-2 mt-3">
            {!state.start && <button onClick={() => setState(s => ({ ...s, start: todayStr() }))} className="btn btn-primary text-sm px-5 py-2.5" data-p30-start>{t("Mulai hari ini")}</button>}
            {state.start && <button onClick={() => { if (window.confirm(t('Atur ulang program? Tanggal mulai dan semua centangan dihapus dari perangkat ini.'))) setState({ start: '', done: {} }); }} className="text-xs text-ink-soft hover:text-ink underline">{t("Atur ulang")}</button>}
          </div>
        </div>

        {WEEKS.map(w => {
          const wDone = w.days.filter(x => state.done[x.d]).length;
          return (
            <section key={w.title} className="mt-9">
              <div className="flex items-baseline justify-between gap-3 flex-wrap">
                <h2 className="font-display text-2xl font-semibold text-ink">{w.title}</h2>
                <span className="text-xs text-ink-soft num">{t("{done} dari {total} selesai", { done: wDone, total: w.days.length })}</span>
              </div>
              <p className="text-sm text-ink-muted mt-1 mb-3">{w.goal}</p>
              <div className="space-y-2.5">
                {w.days.map(x => {
                  const on = !!state.done[x.d], isToday = todayDay === x.d;
                  return (
                    <div key={x.d} className={`rounded-2xl border p-4 ${on ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : isToday ? 'border-gold-400/60 bg-gold-400/[0.06]' : 'border-white/10 bg-white/[0.03]'}`} data-p30-day={x.d}>
                      <label className="flex gap-3 cursor-pointer items-start">
                        <input type="checkbox" checked={on} onChange={() => toggle(x.d)} className="sr-only peer" aria-label={t("Hari {n} selesai", { n: x.d })}/>
                        <span className={`flex-shrink-0 mt-0.5 w-6 h-6 rounded-md border-2 flex items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 ${on ? 'bg-emerald-400 border-emerald-400' : 'border-white/30'}`}>
                          {on && <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" fill="none" stroke="#06140d" strokeWidth="3"><path d="M2 6.5l2.6 2.6L10 3.4"/></svg>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-xs font-semibold text-emerald-300">{t("Hari {n}", { n: x.d })}</span>
                            {isToday && <span className="text-[10px] font-bold uppercase tracking-wide rounded px-1.5 py-px bg-gold-400/20 text-gold-300">{t("Hari ini")}</span>}
                            <span className="text-xs text-ink-soft">· {t("{n} menit", { n: x.m })}</span>
                          </span>
                          <span className={`block text-lg font-semibold leading-snug ${on ? 'text-ink-soft' : 'text-ink'}`}>{x.t}</span>
                        </span>
                      </label>
                      <p className="text-sm text-ink-muted leading-relaxed mt-2 pl-9">{x.task}</p>
                      {x.tip && <p className="text-[13px] text-ink-soft leading-relaxed mt-1.5 pl-9"><b className="text-gold-300">{t("Ingat:")}</b> {x.tip}</p>}
                      {(x.prompt || x.tool) && (
                        <div className="flex flex-wrap gap-2 mt-3 pl-9">
                          {x.prompt && <button onClick={() => copy(`d${x.d}`, PR[x.prompt])} className="text-xs font-semibold rounded-full border border-white/15 px-3 py-1.5 text-ink-muted hover:text-ink" data-p30-copy>{copied === `d${x.d}` ? t('Prompt tersalin ✓') : t('Salin prompt')}</button>}
                          {x.tool && <a href={x.tool[1]} onClick={go(x.tool[1])} className="text-xs font-semibold rounded-full border border-emerald-400/40 text-emerald-200 px-3 py-1.5 hover:bg-emerald-500/10">{t("Buka {name}", { name: x.tool[0] })} →</a>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        <p className="mt-10 rounded-xl border border-white/10 border-l-4 border-l-gold-400 bg-white/[0.03] px-4 py-3 text-sm text-ink-muted leading-relaxed">
          <b className="text-ink">{t("Catatan.")}</b> {t("Ini rencana contoh, bukan jadwal resmi kampus. Sesuaikan urutan bab dengan muqarrar dan jadwal imtihanmu. Penjelasan dari AI selalu dicek ke kitab; kalau berbeda dengan penjelasan duktur, yang dipegang kitab dan duktur. Centangan tersimpan di perangkat ini saja.")}
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { Program30Page });
