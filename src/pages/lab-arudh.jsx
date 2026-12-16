import React, { useState, useMemo } from 'react';
import { taqthi, unitText, BUHUR } from '../arudh-engine.js';
/* Talqeeh — Lab Arudh: Mesin Taqthi' (#/arudh).
   Tempel satu bait berharakat → kitabah 'arudhiyyah, rumus, potongan tafa'il, nama bahr, serta zihaf dan 'illah.
   Semua dihitung src/arudh-engine.js di browser (tanpa AI, tanpa server), jadi gratis dan hasilnya selalu sama. */

const CONTOH = [
  ['Thawil', 'قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ\nبِسِقْطِ اللِّوَى بَيْنَ الدَّخُولِ فَحَوْمَلِ'],
  ['Basith', 'لِكُلِّ شَيْءٍ إِذَا مَا تَمَّ نُقْصَانُ\nفَلَا يُغَرَّ بِطِيبِ الْعَيْشِ إِنْسَانُ'],
  ['Kamil', 'هَلْ غَادَرَ الشُّعَرَاءُ مِنْ مُتَرَدَّمِ\nأَمْ هَلْ عَرَفْتَ الدَّارَ بَعْدَ تَوَهُّمِ'],
  ['Wafir', 'أَنَا ابْنُ جَلَا وَطَلَّاعُ الثَّنَايَا\nمَتَى أَضَعِ الْعِمَامَةَ تَعْرِفُونِي'],
  ['Rajaz', 'قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ\nأَحْمَدُ رَبِّي اللَّهَ خَيْرَ مَالِكِ'],
  ['Khafif', 'وَإِذَا كَانَتِ النُّفُوسُ كِبَاراً\nتَعِبَتْ فِي مُرَادِهَا الْأَجْسَامُ'],
  ['Ramal', 'قُلْ لِمَنْ يَبْكِي عَلَى رَسْمٍ دَرَسْ\nوَاقِفًا مَا ضَرَّ لَوْ كَانَ جَلَسْ'],
  ['Mutaqarib', 'إِذَا الشَّعْبُ يَوْماً أَرَادَ الْحَيَاةَ\nفَلَا بُدَّ أَنْ يَسْتَجِيبَ الْقَدَرْ'],
  ['Mutadarik', 'يَا لَيْلُ الصَّبُّ مَتَى غَدُهُ\nأَقِيَامُ السَّاعَةِ مَوْعِدُهُ'],
];
const ROLE = { arudh: 'العروض', dharb: 'الضرب', akhir: 'آخر الشطر' };
const AR = { fontFamily: '"Amiri", serif' };

// Rumus ditulis dari kanan seperti di kitab: / = mutaharrik, 0 = sakin.
const Rumus = ({ p, className = '' }) => (
  <span dir="rtl" className={`inline-flex gap-[2px] font-mono ${className}`} aria-label={`rumus ${p}`}>
    {p.split('').map((c, i) => <span key={i} className={c === '1' ? 'text-gold-300' : 'text-emerald-300'}>{c === '1' ? '/' : '0'}</span>)}
  </span>
);

const kitabahLine = (units) => {
  let out = '', w = -1;
  units.forEach(u => { if (w >= 0 && u.word !== w && u.kind !== 'isyba') out += ' '; out += unitText(u); w = u.word; });
  return out;
};

const Shatr = ({ title, data }) => (
  <div className="rounded-xl border border-white/10 bg-black/20 p-3 md:p-4">
    <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted mb-2">{title}</div>
    <div dir="rtl" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${data.segments.length}, minmax(0, 1fr))` }} data-arudh-segments>
      {data.segments.map((s, i) => (
        <div key={i} className={`rounded-lg border px-1.5 py-2 text-center ${s.role === 'hasyw' ? 'border-white/10' : 'border-gold-500/40 bg-gold-500/5'}`}>
          <div dir="rtl" lang="ar" className="text-ink text-lg md:text-xl leading-snug break-words" style={AR}>{s.kitabah}</div>
          <div className="mt-1 text-xs"><Rumus p={s.rumus}/></div>
          <div dir="rtl" lang="ar" className="mt-1 text-gold-200 text-base" style={AR}>{s.wazn}</div>
          <div dir="rtl" lang="ar" className="text-[12px] text-ink-muted" style={AR}>{s.tasri ? `${s.sifat} (تصريع)` : s.sifat}</div>
          {s.role !== 'hasyw' && <div dir="rtl" lang="ar" className="mt-1 text-[11px] font-semibold text-gold-300" style={AR}>{ROLE[s.role]}</div>}
        </div>
      ))}
    </div>
  </div>
);

const LabArudhPage = () => {
  const [text, setText] = useState(CONTOH[0][1]);
  const [input, setInput] = useState(CONTOH[0][1]);
  const r = useMemo(() => (input.trim() ? taqthi(input) : null), [input]);
  const run = () => setInput(text);
  const best = r && r.ok ? r.best : null;
  const segOf = (role) => best && best.shatr.flatMap(s => s.segments).find(s => s.role === role);

  return (
    <div className="min-h-screen pb-24">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');`}</style>
      <div className="container-x pt-8 md:pt-12 max-w-4xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">Lab Arudh · Mesin Taqthi'</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">Tempel baitnya,<br className="md:hidden"/> lihat wazannya.</h1>
        <p className="text-sm md:text-base text-ink-muted mt-3 max-w-2xl leading-relaxed">
          Kitabah 'arudhiyyah, rumus harakat-sukun, potongan tafa'il, nama bahr, sampai zihaf dan 'illah-nya, langkah demi langkah.
          Dihitung dengan aturan Khalil, bukan ditebak AI.
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-3 md:p-4">
          <label htmlFor="bait" className="text-xs font-semibold text-ink">Bait berharakat (shadr di baris pertama, 'ajuz di baris kedua)</label>
          <textarea id="bait" dir="rtl" lang="ar" rows={3} value={text} onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); }}
            className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-ink text-xl leading-relaxed focus:outline-none focus:border-gold-500/60"
            style={AR} placeholder="قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ" data-arudh-input/>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button onClick={run} className="btn btn-gold" data-arudh-run>Taqthi' bait ini</button>
            <span className="text-[11px] text-ink-soft">Contoh:</span>
            {CONTOH.map(([nama, bait]) => (
              <button key={nama} onClick={() => { setText(bait); setInput(bait); }}
                className="px-2.5 py-1 rounded-lg border border-white/10 text-[11px] text-ink-muted hover:text-ink hover:border-gold-500/40">{nama}</button>
            ))}
          </div>
          <details className="mt-3">
            <summary className="text-[11px] text-ink-muted cursor-pointer">Aturan menulis bait supaya terbaca benar</summary>
            <ul className="mt-2 text-[11px] text-ink-muted leading-relaxed list-disc pl-4 space-y-1">
              <li>Tulis harakat lengkap, terutama harakat akhir kata. Huruf tanpa tanda di tengah kata dibaca <b>sakin</b>.</li>
              <li>Hamzah qath' ditulis dengan hamzahnya (<span style={AR}>أ إ</span>). Alif tanpa hamzah di awal kata dianggap hamzah washal.</li>
              <li>Pisahkan shadr dan 'ajuz dengan baris baru (atau tanda <span className="font-mono">***</span>). Satu shatr saja juga bisa.</li>
              <li>Ha' kinayah (<span style={AR}>لَهُ، بِهِ</span>) dan mim jamak dibaca panjang otomatis bila wazannya memerlukan.</li>
            </ul>
          </details>
        </div>

        {r && r.warnings && r.warnings.includes('harakat') && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs text-amber-200">
            Harakat bait ini sepertinya belum lengkap. Hasilnya bisa meleset: lengkapi harakatnya dulu, terutama huruf sakin dan harakat akhir kata.
          </div>
        )}

        {best && (
          <div className="mt-5 space-y-3" data-arudh-result>
            <div className="rounded-2xl border border-gold-500/40 bg-gold-500/10 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-gold-300">Bahr</div>
                  <div className="flex items-baseline gap-3">
                    <span dir="rtl" lang="ar" className="text-3xl text-ink" style={AR} data-arudh-bahr>البحر {best.bahr.name}</span>
                    <span className="text-sm text-ink-muted">{best.bahr.latin} · <span dir="rtl" lang="ar" style={AR}>{best.form.label}</span></span>
                  </div>
                </div>
                {!best.single && (
                  <div dir="rtl" lang="ar" className="text-sm text-ink" style={AR}>
                    العروض {segOf('arudh').sifat}{segOf('arudh').tasri ? ' (تصريع)' : ''}، والضرب {segOf('dharb').sifat}
                  </div>
                )}
              </div>
              <div className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2">
                <div className="text-[11px] text-ink-muted">Bait kunci (miftah) bahr ini</div>
                <div dir="rtl" lang="ar" className="text-lg text-ink" style={AR}>{best.bahr.miftah}</div>
                <div dir="rtl" lang="ar" className="text-sm text-gold-200" style={AR}>{best.bahr.miftahWazn}</div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-3 md:p-4">
              <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted mb-2">Langkah 1 · Kitabah 'arudhiyyah (yang diucapkan, bukan yang ditulis)</div>
              {r.scans.map((s, i) => <div key={i} dir="rtl" lang="ar" className="text-xl text-ink leading-relaxed" style={AR}>{kitabahLine(best.shatr[i] ? best.shatr[i].segments.flatMap(x => x.units) : s.units)}</div>)}
            </div>

            <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Langkah 2 · Rumus dan potongan tafa'il</div>
            {best.shatr.map((s, i) => <Shatr key={i} title={best.single ? 'Shatr' : i === 0 ? 'Shadr (shatr pertama)' : "'Ajuz (shatr kedua)"} data={s}/>)}

            {r.alternatives.length > 0 && (
              <div className="text-xs text-ink-muted">
                Juga bisa dibaca sebagai: {r.alternatives.map(a => <span key={a.bahr.id} className="mr-2"><span dir="rtl" lang="ar" style={AR}>{a.bahr.name}</span> ({a.bahr.latin})</span>)}
                <span className="text-ink-soft">dengan zihaf yang lebih jarang.</span>
              </div>
            )}
          </div>
        )}

        {r && !r.ok && r.error === 'nomatch' && (
          <div className="mt-5 space-y-3" data-arudh-nomatch>
            <div className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-3 text-sm text-rose-100">
              Bait ini belum cocok dengan bahr mana pun.
              {r.miss && <> Paling dekat dengan <b dir="rtl" lang="ar" style={AR}>{r.miss.bahr.name}</b> ({r.miss.bahr.latin}); rumusnya mulai menyimpang di kata <b dir="rtl" lang="ar" style={AR}>«{r.miss.word}»</b> pada {r.miss.shatr === 0 ? 'shatr pertama' : 'shatr kedua'}. Cek harakat kata itu.</>}
            </div>
            {r.scans.map((s, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <div dir="rtl" lang="ar" className="text-xl text-ink" style={AR}>{kitabahLine(s.units)}</div>
                <div className="mt-1 text-sm"><Rumus p={r.patterns[i]}/></div>
              </div>
            ))}
          </div>
        )}

        <details className="mt-6 rounded-xl border border-white/10 px-3 py-2.5" data-arudh-buhur>
          <summary className="text-xs font-semibold text-ink cursor-pointer">16 bahr dan bait kuncinya</summary>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {BUHUR.map(b => (
              <div key={b.id} className="rounded-lg border border-white/10 px-3 py-2">
                <div className="flex items-baseline justify-between"><span dir="rtl" lang="ar" className="text-lg text-gold-200" style={AR}>{b.name}</span><span className="text-[11px] text-ink-muted">{b.latin}</span></div>
                <div dir="rtl" lang="ar" className="text-ink" style={AR}>{b.miftah}</div>
                <div dir="rtl" lang="ar" className="text-sm text-ink-muted" style={AR}>{b.miftahWazn}</div>
              </div>
            ))}
          </div>
        </details>
        <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
          Mesin ini memakai zihaf dan 'illah yang lazim di kitab 'arudh. Kalau muqarrar kuliahmu memakai istilah atau rincian berbeda, ikuti muqarrar dan dukturmu.
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { LabArudhPage });
