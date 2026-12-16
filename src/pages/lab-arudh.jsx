import React, { useState, useMemo } from 'react';
import { taqthi, unitText, BUHUR } from '../arudh-engine.js';
import { BAIT_BANK, CIRI, PILIHAN } from '../arudh-bank.js';
/* Talqeeh — Lab Arudh (#/arudh). Dua mode:
   - Mesin Taqthi': tempel bait berharakat → kitabah 'arudhiyyah, rumus, potongan tafa'il, bahr, zihaf dan 'illah.
   - Tebak Bahr: bait dari bank (src/arudh-bank.js), pilih bahrnya, lalu taqthi' lengkapnya dibuka sebagai pembahasan.
   Semua dihitung src/arudh-engine.js di browser (tanpa AI, tanpa server), jadi gratis dan hasilnya selalu sama. */

const BAHR = Object.fromEntries(BUHUR.map(b => [b.id, b]));
// Satu contoh per bahr (bait pertama di bank).
const CONTOH = [...new Set(BAIT_BANK.map(b => b.bahr))].map(id => [BAHR[id].latin, BAIT_BANK.find(b => b.bahr === id).bait]);
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pilihanUntuk = (id) => shuffle([id, ...shuffle(PILIHAN.filter(p => p !== id)).slice(0, 3)]);
const ROLE = { arudh: 'العروض', dharb: 'الضرب', akhir: 'آخر الشطر' };
const AR = { fontFamily: '"Amiri", serif' };

// Rumus ditulis dari kanan seperti di kitab: / = mutaharrik, 0 = sakin.
const Rumus = ({ p, className = '' }) => (
  <span dir="rtl" className={`inline-flex gap-[2px] font-mono ${className}`} aria-label={`rumus ${p}`}>
    {p.split('').map((c, i) => <span key={i} className={c === '1' ? 'text-gold-300' : 'text-emerald-300'}>{c === '1' ? '/' : '0'}</span>)}
  </span>
);

// Kalimat Indonesia yang memuat kata Arab dan rumus: tiap potongan diisolasi supaya arah tulisannya tidak kacau.
const teksCampur = (s) => s.split(/([؀-ۿ][؀-ۿ\s]*[؀-ۿ]|[؀-ۿ]|[/0]{2,})/).map((p, i) => {
  if (!p) return null;
  if (/^[/0]+$/.test(p)) return <bdi key={i} dir="ltr" className="font-mono text-gold-200">{p}</bdi>;
  if (/[؀-ۿ]/.test(p)) return <bdi key={i} dir="rtl" lang="ar" style={{ ...AR, fontSize: '1.1em' }}>{p}</bdi>;
  return <React.Fragment key={i}>{p}</React.Fragment>;
});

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

// Hasil taqthi' lengkap: kartu bahr, kitabah, lalu potongan tafa'il per shatr.
const Hasil = ({ r }) => {
  if (!r) return null;
  if (!r.ok) {
    if (r.error !== 'nomatch') return null;
    return (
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
    );
  }
  const best = r.best;
  const segOf = (role) => best.shatr.flatMap(s => s.segments).find(s => s.role === role);
  return (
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
  );
};

const MesinTaqthi = () => {
  const [text, setText] = useState(CONTOH[0][1]);
  const [input, setInput] = useState(CONTOH[0][1]);
  const r = useMemo(() => (input.trim() ? taqthi(input) : null), [input]);
  const run = () => setInput(text);
  return (
    <>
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
      <Hasil r={r}/>
    </>
  );
};

// Latihan: bait diacak, pilih bahrnya, lalu pembahasan taqthi' dibuka.
const TebakBahr = () => {
  const [urutan, setUrutan] = useState(() => shuffle(BAIT_BANK.map((_, i) => i)));
  const [pos, setPos] = useState(0);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ benar: 0, total: 0 });
  const soal = BAIT_BANK[urutan[pos]];
  const opsi = useMemo(() => pilihanUntuk(soal.bahr), [pos, urutan]);
  const r = useMemo(() => (jawab ? taqthi(soal.bait) : null), [jawab, soal]);
  const selesai = pos >= urutan.length - 1 && jawab;
  const pilih = (id) => {
    if (jawab) return;
    setJawab(id);
    setSkor(s => ({ benar: s.benar + (id === soal.bahr ? 1 : 0), total: s.total + 1 }));
  };
  const lanjut = () => {
    if (selesai) { setUrutan(shuffle(BAIT_BANK.map((_, i) => i))); setPos(0); setSkor({ benar: 0, total: 0 }); }
    else setPos(p => p + 1);
    setJawab(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const benar = jawab === soal.bahr;
  return (
    <div className="mt-5" data-tebak-bahr>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>Soal {pos + 1} dari {urutan.length}</span>
        <span data-tebak-skor>Benar {skor.benar} dari {skor.total}</span>
      </div>
      <div className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-4 md:p-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Bait ini dari bahr apa?</div>
        <div dir="rtl" lang="ar" className="mt-3 text-2xl md:text-3xl text-ink leading-loose text-center" style={AR} data-tebak-bait>
          {soal.bait.split('\n').map((s, i) => <div key={i}>{s}</div>)}
        </div>
        {soal.sumber && <div className="mt-1 text-center text-[11px] text-ink-soft">{soal.sumber}</div>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {opsi.map(id => {
            const b = BAHR[id];
            const tone = !jawab ? 'border-white/10 hover:border-gold-500/50 hover:bg-gold-500/5'
              : id === soal.bahr ? 'border-emerald-400/60 bg-emerald-400/15'
              : id === jawab ? 'border-rose-400/60 bg-rose-400/15' : 'border-white/10 opacity-60';
            return (
              <button key={id} onClick={() => pilih(id)} disabled={!!jawab} data-tebak-opsi={id}
                className={`rounded-xl border px-3 py-2.5 text-center transition-colors ${tone}`}>
                <div dir="rtl" lang="ar" className="text-xl text-ink" style={AR}>{b.name}</div>
                <div className="text-[11px] text-ink-muted">{b.latin}</div>
              </button>
            );
          })}
        </div>
        {jawab && (
          <div className={`mt-4 rounded-xl border px-3 py-2.5 text-sm ${benar ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100' : 'border-rose-400/40 bg-rose-400/10 text-rose-100'}`} data-tebak-umpan>
            <b>{benar ? 'Benar!' : `Belum tepat. Jawabannya ${BAHR[soal.bahr].latin}.`}</b>{' '}
            <span className="text-ink">{teksCampur(CIRI[soal.bahr])}</span>
          </div>
        )}
        {jawab && <button onClick={lanjut} className="btn btn-gold w-full mt-3" data-tebak-lanjut>{selesai ? 'Ulangi dari awal' : 'Soal berikutnya'}</button>}
      </div>
      {jawab && (
        <>
          <div className="mt-5 text-[11px] uppercase tracking-[0.18em] text-gold-300">Pembahasan: taqthi' bait ini</div>
          <Hasil r={r}/>
          <button onClick={lanjut} className="btn btn-ghost w-full mt-4">{selesai ? 'Ulangi dari awal' : 'Soal berikutnya'}</button>
        </>
      )}
    </div>
  );
};

const LabArudhPage = () => {
  const [tab, setTab] = useState(() => (/[?&]mode=tebak/.test(window.location.hash) ? 'tebak' : 'mesin'));
  return (
    <div className="min-h-screen pb-24">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');`}</style>
      <div className="container-x pt-8 md:pt-12 max-w-4xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">Lab Arudh</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">
          {tab === 'mesin' ? <>Tempel baitnya,<br className="md:hidden"/> lihat wazannya.</> : <>Baca baitnya,<br className="md:hidden"/> tebak bahrnya.</>}
        </h1>
        <p className="text-sm md:text-base text-ink-muted mt-3 max-w-2xl leading-relaxed">
          {tab === 'mesin'
            ? "Kitabah 'arudhiyyah, rumus harakat-sukun, potongan tafa'il, nama bahr, sampai zihaf dan 'illah-nya, langkah demi langkah. Dihitung dengan aturan Khalil, bukan ditebak AI."
            : `${BAIT_BANK.length} bait syahid terkenal. Pilih bahrnya, lalu lihat taqthi' lengkapnya sebagai pembahasan.`}
        </p>
        <div className="mt-5 flex rounded-xl border border-white/10 p-1 bg-black/20 w-fit" role="tablist" aria-label="Mode Lab Arudh">
          {[['mesin', "Mesin Taqthi'"], ['tebak', 'Tebak Bahr']].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-arudh-tab={id}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === id ? 'bg-gold-500 text-black' : 'text-ink-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'mesin' ? <MesinTaqthi/> : <TebakBahr/>}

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
