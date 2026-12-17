import React, { useState, useMemo } from 'react';
import { taqthi, unitText, BUHUR } from '../arudh-engine.js';
import { BAIT_BANK, CIRI, PILIHAN } from '../arudh-bank.js';
import { AR, FontAmiri, LabHero, Langkah, PapanSkor, nadaPilihan, Umpan } from './lab-ui.jsx';
import { t } from '../i18n.js';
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
// Warna bergantian untuk tiap taf'ilah supaya potongannya kelihatan.
const TONE = ['bg-sky-400/10', 'bg-emerald-400/10'];

// Rumus ditulis dari kanan seperti di kitab: / = mutaharrik, 0 = sakin.
const Rumus = ({ p, className = '' }) => (
  <span dir="rtl" className={`inline-flex gap-[3px] font-semibold tracking-wide ${className}`} aria-label={`${t('rumus')} ${p.split('').map(c => (c === '1' ? t('garis miring') : t('nol'))).join(' ')}`}>
    {p.split('').map((c, i) => <span key={i} className={c === '1' ? 'text-gold-300' : 'text-emerald-300'}>{c === '1' ? '/' : '0'}</span>)}
  </span>
);

// Kalimat Indonesia yang memuat kata Arab dan rumus: tiap potongan diisolasi supaya arah tulisannya tidak kacau.
const teksCampur = (s) => s.split(/([؀-ۿ][؀-ۿ\s]*[؀-ۿ]|[؀-ۿ]|[/0]{2,})/).map((p, i) => {
  if (!p) return null;
  if (/^[/0]+$/.test(p)) return <bdi key={i} dir="ltr" className="font-semibold text-gold-200">{p}</bdi>;
  if (/[؀-ۿ]/.test(p)) return <bdi key={i} dir="rtl" lang="ar" style={{ ...AR, fontSize: '1.1em' }}>{p}</bdi>;
  return <React.Fragment key={i}>{p}</React.Fragment>;
});

const kitabahLine = (units) => {
  let out = '', w = -1;
  units.forEach(u => { if (w >= 0 && u.word !== w && u.kind !== 'isyba') out += ' '; out += unitText(u); w = u.word; });
  return out;
};

// Setiap huruf yang diucapkan di atas tandanya: titik penuh = berharakat (/), lingkaran = sukun (0).
// groups: daftar kelompok unit (satu kelompok per taf'ilah) supaya baris hanya patah di batas taf'ilah.
const Huruf = ({ groups }) => (
  <div dir="rtl" className="flex flex-wrap justify-center gap-x-3 gap-y-2">
    {groups.map((units, g) => (
      <div key={g} className="flex gap-x-[3px]">
        {units.map((u, i) => (
          <div key={i} className="flex flex-col items-center w-[18px]">
            <span lang="ar" className="text-lg leading-none text-ink" style={AR}>{unitText(u)}</span>
            <span className={`mt-1 w-2.5 h-2.5 rounded-full ${u.mut ? 'bg-gold-300' : 'ring-2 ring-inset ring-emerald-300'}`} aria-hidden="true"/>
          </div>
        ))}
      </div>
    ))}
  </div>
);

const Legenda = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-muted">
    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gold-300"/> {t('berharakat (mutaharrik)')} = <b className="text-gold-300">/</b></span>
    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full ring-2 ring-inset ring-emerald-300"/> {t('mati (sakin)')} = <b className="text-emerald-300">0</b></span>
  </div>
);

const Shatr = ({ title, data }) => (
  <div>
    <div className="text-sm font-semibold text-ink mb-2">{title}</div>
    <div dir="rtl" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${data.segments.length}, minmax(0, 1fr))` }} data-arudh-segments>
      {data.segments.map((s, i) => {
        const ujung = s.role !== 'hasyw';
        const utuh = !s.cost;
        return (
          <div key={i} className={`rounded-xl px-1 py-2 text-center ${ujung ? 'bg-gold-500/15 ring-1 ring-gold-500/40' : TONE[i % 2]}`}>
            <div dir="rtl" lang="ar" className="text-ink text-base md:text-xl leading-snug break-words" style={AR}>{s.kitabah}</div>
            <div className="mt-1 text-[13px]"><Rumus p={s.rumus}/></div>
            <div dir="rtl" lang="ar" className="mt-1 text-gold-200 text-[17px] md:text-lg leading-tight" style={AR}>{s.wazn}</div>
            <div dir="rtl" lang="ar" className={`mt-1 inline-block rounded-full px-1.5 text-[12px] ${utuh ? 'text-emerald-300' : 'bg-amber-400/15 text-amber-200'}`} style={AR}>{s.tasri ? `${s.sifat} (تصريع)` : s.sifat}</div>
            {ujung && <div dir="rtl" lang="ar" className="mt-1 text-[12px] font-bold text-gold-300" style={AR}>{ROLE[s.role]}</div>}
          </div>
        );
      })}
    </div>
  </div>
);

// Hasil taqthi' lengkap: kartu bahr dulu (jawaban), lalu langkah-langkah yang menjelaskannya.
const Hasil = ({ r }) => {
  if (!r) return null;
  if (!r.ok) {
    if (r.error !== 'nomatch') return null;
    return (
      <div className="mt-4 space-y-3" data-arudh-nomatch>
        <div className="rounded-2xl bg-rose-500/15 px-4 py-3 text-sm text-ink leading-relaxed">
          <div className="text-base font-bold text-rose-300">{t('Belum cocok dengan bahr mana pun')}</div>
          {r.miss && <>{t('Paling dekat dengan')} <b dir="rtl" lang="ar" style={AR}>{r.miss.bahr.name}</b> ({r.miss.bahr.latin}). {t('Wazannya mulai menyimpang di kata')} <b dir="rtl" lang="ar" className="text-rose-200" style={{ ...AR, fontSize: '1.15em' }}>«{r.miss.word}»</b> {r.miss.shatr === 0 ? t('pada shatr pertama.') : t('pada shatr kedua.')} {t('Biasanya harakat kata itu yang salah ketik.')}</>}
        </div>
        {r.scans.map((s, i) => (
          <div key={i} className="rounded-2xl bg-white/[0.04] p-4">
            <Huruf groups={[s.units]}/>
            <div className="mt-2 text-center text-sm"><Rumus p={r.patterns[i]}/></div>
          </div>
        ))}
      </div>
    );
  }
  const best = r.best;
  const segOf = (role) => best.shatr.flatMap(s => s.segments).find(s => s.role === role);
  return (
    <div className="mt-4 space-y-3" data-arudh-result>
      <div className="rounded-2xl bg-gold-500 text-black p-4 md:p-5">
        <div className="text-sm font-semibold text-black/70">{t('Bait ini dari')}</div>
        <div dir="rtl" lang="ar" className="text-4xl md:text-5xl leading-tight text-right" style={AR} data-arudh-bahr>البحر {best.bahr.name}</div>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className="font-semibold">{t('Bahr {nama}', { nama: best.bahr.latin })}</span>
          <span dir="rtl" lang="ar" style={AR} className="text-base">{best.form.label}</span>
        </div>
        {!best.single && (
          <div dir="rtl" lang="ar" className="mt-2 text-base text-black/80" style={AR}>
            العروض {segOf('arudh').sifat}{segOf('arudh').tasri ? ' (تصريع)' : ''}، والضرب {segOf('dharb').sifat}
          </div>
        )}
        <div className="mt-3 rounded-xl bg-black/10 px-3 py-2">
          <div className="text-xs font-semibold text-black/70">{t('Hafalkan dengan bait kuncinya')}</div>
          <div dir="rtl" lang="ar" className="mt-1.5 text-lg leading-snug" style={AR}>{best.bahr.miftah}</div>
          <div dir="rtl" lang="ar" className="text-[15px] text-black/75" style={AR}>{best.bahr.miftahWazn}</div>
        </div>
      </div>

      <Langkah n="1" judul={t('Tulis seperti yang diucapkan')} ket={t("Kitabah 'arudhiyyah: tanwin jadi nun, syaddah jadi dua huruf, hamzah washal gugur, akhir shatr dibaca panjang.")}>
        <div className="space-y-3">
          {r.scans.map((s, i) => (
            <div key={i}>
              <div dir="rtl" lang="ar" className="text-xl text-ink leading-relaxed text-center" style={AR}>{kitabahLine(best.shatr[i] ? best.shatr[i].segments.flatMap(x => x.units) : s.units)}</div>
            </div>
          ))}
        </div>
      </Langkah>

      <Langkah n="2" judul={t('Tandai berharakat dan sukun')} ket={t('Setiap huruf yang diucapkan diberi tanda. Inilah rumus baitnya.')}>
        <Legenda/>
        <div className="mt-3 space-y-3">
          {best.shatr.map((s, i) => (
            <div key={i} className="rounded-xl bg-black/20 px-2 py-3">
              <Huruf groups={s.segments.map(x => x.units)}/>
              <div className="mt-2 text-center text-sm"><Rumus p={s.segments.map(x => x.rumus).join('')}/></div>
            </div>
          ))}
        </div>
      </Langkah>

      <Langkah n="3" judul={t("Potong jadi tafa'il")} ket={t("Rumus dicocokkan ke wazan bahr. Kotak emas adalah 'arudh dan dharb; label kuning berarti taf'ilahnya terkena zihaf atau 'illah.")}>
        <div className="space-y-4">
          {best.shatr.map((s, i) => <Shatr key={i} title={best.single ? 'Shatr' : i === 0 ? t('Shadr (shatr pertama)') : t("'Ajuz (shatr kedua)")} data={s}/>)}
        </div>
      </Langkah>

      {r.alternatives.length > 0 && (
        <p className="text-[13px] text-ink-muted px-1">
          {t('Bisa juga dibaca sebagai')} {r.alternatives.map((a, i) => <React.Fragment key={a.bahr.id}>{i ? ', ' : ''}<bdi dir="rtl" lang="ar" style={AR}>{a.bahr.name}</bdi> ({a.bahr.latin})</React.Fragment>)}, {t('tapi dengan zihaf yang lebih jarang.')}
        </p>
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
      <div className="mt-5 rounded-2xl bg-white/[0.04] p-4">
        <label htmlFor="bait" className="text-sm font-semibold text-ink">{t('Tempel bait berharakat')}</label>
        <p className="text-[13px] text-ink-muted">{t("Shadr di baris pertama, 'ajuz di baris kedua.")}</p>
        <textarea id="bait" dir="rtl" lang="ar" rows={3} value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); }}
          className="mt-2 w-full rounded-xl bg-black/30 px-3 py-2.5 text-ink text-xl leading-relaxed focus:outline-none focus:ring-2 focus:ring-gold-500/60"
          style={AR} placeholder="قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ" data-arudh-input/>
        <button onClick={run} className="btn btn-gold w-full mt-2 active:scale-[0.99]" data-arudh-run>{t("Taqthi' bait ini")}</button>
        <div className="mt-3 text-[13px] text-ink-muted">{t('Atau coba contoh dari tiap bahr:')}</div>
        <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {CONTOH.map(([nama, bait]) => (
            <button key={nama} onClick={() => { setText(bait); setInput(bait); }} aria-pressed={input === bait}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[13px] transition-colors ${input === bait ? 'bg-gold-500 text-black font-semibold' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{nama}</button>
          ))}
        </div>
        <details className="mt-3">
          <summary className="text-[13px] text-gold-300 cursor-pointer">{t('Cara menulis bait supaya terbaca benar')}</summary>
          <ul className="mt-2 text-[13px] text-ink-muted leading-relaxed list-disc pl-4 space-y-1">
            <li>{t('Tulis harakat lengkap, terutama harakat akhir kata. Huruf tanpa tanda di tengah kata dibaca sakin.')}</li>
            <li>{t("Hamzah qath' ditulis dengan hamzahnya")} (<span style={AR}>أ إ</span>). {t('Alif tanpa hamzah di awal kata dianggap hamzah washal.')}</li>
            <li>{t("Pisahkan shadr dan 'ajuz dengan baris baru (atau tanda ***). Satu shatr saja juga bisa.")}</li>
            <li>{t("Ha' kinayah")} (<span style={AR}>لَهُ، بِهِ</span>) {t('dan mim jamak dibaca panjang otomatis bila wazannya memerlukan.')}</li>
          </ul>
        </details>
      </div>
      {r && r.warnings && r.warnings.includes('harakat') && (
        <div className="mt-3 rounded-2xl bg-amber-400/15 px-4 py-3 text-sm text-amber-100">
          {t('Harakat bait ini sepertinya belum lengkap, jadi hasilnya bisa meleset. Lengkapi dulu harakatnya, terutama huruf sakin dan akhir kata.')}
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
  const [skor, setSkor] = useState({ benar: 0, total: 0, runtun: 0 });
  const soal = BAIT_BANK[urutan[pos]];
  const opsi = useMemo(() => pilihanUntuk(soal.bahr), [pos, urutan]);
  const r = useMemo(() => (jawab ? taqthi(soal.bait) : null), [jawab, soal]);
  const selesai = pos >= urutan.length - 1 && jawab;
  const pilih = (id) => {
    if (jawab) return;
    setJawab(id);
    const ok = id === soal.bahr;
    setSkor(s => ({ benar: s.benar + (ok ? 1 : 0), total: s.total + 1, runtun: ok ? s.runtun + 1 : 0 }));
  };
  const lanjut = () => {
    if (selesai) { setUrutan(shuffle(BAIT_BANK.map((_, i) => i))); setPos(0); setSkor({ benar: 0, total: 0, runtun: 0 }); }
    else setPos(p => p + 1);
    setJawab(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const benar = jawab === soal.bahr;
  return (
    <div className="mt-5 space-y-3" data-tebak-bahr>
      <PapanSkor ke={pos + 1} dari={urutan.length} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <span className="sr-only" data-tebak-skor>{t('Benar {a} dari {b}', { a: skor.benar, b: skor.total })}</span>
      <div className="rounded-2xl bg-white/[0.04] p-4 md:p-5">
        <h2 className="text-base font-semibold text-ink">{t('Bait ini dari bahr apa?')}</h2>
        <div dir="rtl" lang="ar" className="mt-3 rounded-xl bg-black/25 px-3 py-4 text-[1.6rem] md:text-3xl text-ink leading-[1.9] text-center" style={AR} data-tebak-bait>
          {soal.bait.split('\n').map((s, i) => <div key={i}>{s}</div>)}
        </div>
        {soal.sumber && <div className="mt-1.5 text-center text-[13px] text-ink-muted">{t(soal.sumber)}</div>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {opsi.map(id => {
            const b = BAHR[id];
            return (
              <button key={id} onClick={() => pilih(id)} disabled={!!jawab} data-tebak-opsi={id}
                className={`rounded-2xl px-3 py-3 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, id, soal.bahr, jawab)}`}>
                <div dir="rtl" lang="ar" className="text-2xl text-ink leading-tight" style={AR}>{b.name}</div>
                <div className="text-[13px] text-ink-muted">{b.latin}</div>
              </button>
            );
          })}
        </div>
        {jawab && (
          <div className="mt-4 space-y-3">
            <Umpan benar={benar} dataAttr={{ 'data-tebak-umpan': true }}>
              {!benar && <div className="mb-1">{t('Jawabannya')} <b>{BAHR[soal.bahr].latin}</b> (<bdi dir="rtl" lang="ar" style={AR}>{BAHR[soal.bahr].name}</bdi>).</div>}
              <span className="text-ink-muted">{t('Ciri cepatnya:')} </span>{teksCampur(t(CIRI[soal.bahr]))}
            </Umpan>
            <button onClick={lanjut} className="btn btn-gold w-full active:scale-[0.99]" data-tebak-lanjut>{selesai ? t('Ulangi dari awal') : t('Soal berikutnya')}</button>
          </div>
        )}
      </div>
      {jawab && (
        <>
          <h2 className="pt-3 text-lg font-semibold text-ink">{t("Pembahasan: taqthi' bait ini")}</h2>
          <Hasil r={r}/>
          <button onClick={lanjut} className="btn btn-ghost w-full mt-2">{selesai ? t('Ulangi dari awal') : t('Soal berikutnya')}</button>
        </>
      )}
    </div>
  );
};

// ---------- Latihan taqthi': potong sendiri satu shatr, taf'ilah demi taf'ilah ----------
// Semua wazan yang muncul di bank bait, untuk pengecoh. Dihitung sekali saat tab latihan dibuka.
let POOL = null;
const poolWazan = () => {
  if (POOL) return POOL;
  const m = new Map();
  for (const b of BAIT_BANK) {
    const r = taqthi(b.bait);
    if (!r.ok) continue;
    for (const sh of r.best.shatr) for (const s of sh.segments) if (!m.has(s.wazn)) m.set(s.wazn, s.p);
  }
  POOL = [...m.entries()].map(([wazn, p]) => ({ wazn, p }));
  return POOL;
};
// Pengecoh: wazan lain dengan panjang rumus paling dekat. Wazan yang rumusnya sama persis
// (mis. مستفعلن dan مستفع لن, مفاعيلن dan مفاعلْتن) dibuang supaya soalnya tidak punya dua jawaban.
const opsiWazan = (seg) => {
  const lain = shuffle(poolWazan().filter(x => x.wazn !== seg.wazn && x.p !== seg.p))
    .sort((a, b) => Math.abs(a.p.length - seg.p.length) - Math.abs(b.p.length - seg.p.length));
  return shuffle([seg.wazn, ...lain.slice(0, 3).map(x => x.wazn)]);
};
const buatSoalTaqthi = () => {
  const b = BAIT_BANK[Math.floor(Math.random() * BAIT_BANK.length)];
  const r = taqthi(b.bait);
  const si = Math.random() < 0.5 ? 0 : 1;
  const sh = r.best.shatr[si] || r.best.shatr[0];
  return { b, r, si: r.best.shatr[si] ? si : 0, segs: sh.segments, opsi: sh.segments.map(opsiWazan) };
};

const LatihanTaqthi = () => {
  const [soal, setSoal] = useState(buatSoalTaqthi);
  const [jawab, setJawab] = useState([]); // wazan pilihan per taf'ilah
  const [skor, setSkor] = useState({ ke: 1, benar: 0, total: 0, runtun: 0 });
  const { b, r, si, segs } = soal;
  const i = jawab.length; // taf'ilah yang sedang ditanya
  const selesai = i >= segs.length;
  const tepat = jawab.filter((w, k) => w === segs[k].wazn).length;
  const pilih = (w) => {
    if (selesai) return;
    const baru = [...jawab, w];
    setJawab(baru);
    if (baru.length === segs.length) {
      const semua = baru.every((x, k) => x === segs[k].wazn);
      setSkor(s => ({ ...s, benar: s.benar + (semua ? 1 : 0), total: s.total + 1, runtun: semua ? s.runtun + 1 : 0 }));
    }
  };
  const lanjut = () => { setSoal(buatSoalTaqthi()); setJawab([]); setSkor(s => ({ ...s, ke: s.ke + 1 })); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const baris = b.bait.split('\n');

  return (
    <div className="mt-5 space-y-3" data-taqthi-latihan>
      <PapanSkor ke={skor.ke} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <div className="rounded-2xl bg-white/[0.04] p-4 md:p-5">
        <h2 className="text-base font-semibold text-ink">{si === 0 ? t("Potong shadr ini jadi tafa'il") : t("Potong 'ajuz ini jadi tafa'il")}</h2>
        <p className="text-[13px] text-ink-muted">{t("Sudah ditulis secara 'arudhi. Pilih wazan tiap potongan, dari kanan ke kiri.")}</p>
        <div dir="rtl" lang="ar" className="mt-3 rounded-xl bg-black/25 px-3 py-3 text-center text-[1.35rem] leading-[1.9]" style={AR} data-taqthi-bait>
          {baris.map((s, k) => <div key={k} className={k === si ? 'text-ink' : 'text-ink-muted/60'}>{s}</div>)}
        </div>

        <div dir="rtl" className="mt-3 flex flex-wrap justify-center gap-1.5" data-taqthi-potongan>
          {segs.map((s, k) => {
            const sudah = k < i, ok = sudah && jawab[k] === s.wazn, aktif = k === i;
            return (
              <div key={k} className={`min-w-[4.5rem] rounded-xl px-2.5 py-1.5 text-center transition-colors ${aktif ? 'bg-gold-500/20 ring-2 ring-gold-500/70' : sudah ? (ok ? 'bg-emerald-500/15' : 'bg-rose-500/15') : 'bg-white/[0.06]'}`}>
                <div lang="ar" className="text-xl text-ink leading-tight" style={AR}>{s.kitabah}</div>
                {sudah && <div className="mt-0.5 text-[12px] tracking-wider text-ink-muted" dir="ltr">{s.p.replace(/1/g, '/')}</div>}
                {sudah && <div lang="ar" className={`text-[15px] leading-tight ${ok ? 'text-emerald-300' : 'text-rose-300 line-through'}`} style={AR}>{jawab[k]}</div>}
                {sudah && !ok && <div lang="ar" className="text-[15px] leading-tight text-emerald-300" style={AR}>{s.wazn}</div>}
              </div>
            );
          })}
        </div>

        {!selesai ? (
          <>
            <div className="mt-4 text-sm text-ink">{t('Potongan ke-{a} dari {b}:', { a: i + 1, b: segs.length })} <bdi dir="rtl" lang="ar" className="text-gold-200 text-lg" style={AR}>{segs[i].kitabah}</bdi></div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {soal.opsi[i].map(w => (
                <button key={w} onClick={() => pilih(w)} data-taqthi-opsi={w === segs[i].wazn ? 'benar' : 'salah'}
                  className="rounded-2xl px-3 py-3 bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98] transition-[background-color,transform]">
                  <div dir="rtl" lang="ar" className="text-2xl text-ink leading-tight" style={AR}>{w}</div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-3">
            <Umpan benar={tepat === segs.length} dataAttr={{ 'data-taqthi-umpan': true }}>
              <div>{t("{a} dari {b} taf'ilah tepat.", { a: tepat, b: segs.length })} {t('Bait ini dari')} <b>{r.best.bahr.latin}</b> (<bdi dir="rtl" lang="ar" style={AR}>{r.best.bahr.name}</bdi>).</div>
              {segs.some(s => s.sifat && s.sifat !== 'سالمة' && s.sifat !== 'صحيحة' && s.sifat !== 'صحيح') && (
                <div className="mt-1 text-ink-muted">{t('Yang berubah:')} {segs.filter(s => s.sifat && !['سالمة', 'صحيحة', 'صحيح'].includes(s.sifat)).map((s, k) => <span key={k}>{k ? ', ' : ''}<bdi dir="rtl" lang="ar" style={AR} className="text-ink">{s.wazn} ({s.sifat})</bdi></span>)}.</div>
              )}
            </Umpan>
            <button onClick={lanjut} className="btn btn-gold w-full active:scale-[0.99]" data-taqthi-lanjut>{t('Bait berikutnya')}</button>
          </div>
        )}
      </div>
      {selesai && (
        <>
          <h2 className="pt-3 text-lg font-semibold text-ink">{t("Pembahasan: taqthi' lengkap bait ini")}</h2>
          <Hasil r={r}/>
        </>
      )}
    </div>
  );
};

const MODES = [
  { id: 'mesin', label: "Mesin Taqthi'", desc: t('Tempel bait, lihat wazan dan bahrnya') },
  { id: 'latihan', label: "Latihan Taqthi'", desc: t("Potong sendiri, taf'ilah demi taf'ilah") },
  { id: 'tebak', label: 'Tebak Bahr', desc: t('{n} bait syahid, tebak bahrnya', { n: BAIT_BANK.length }) },
];
const JUDUL = {
  mesin: [t('Tempel baitnya, lihat wazannya.'), t("Bait dipecah langkah demi langkah: dibaca seperti diucapkan, ditandai berharakat dan sukun, lalu dipotong jadi tafa'il sampai ketemu bahr, zihaf, dan 'illah-nya.")],
  latihan: [t('Potong sendiri, satu per satu.'), t("Satu shatr dari bait syahid sudah ditulis secara 'arudhi. Tentukan wazan tiap potongan, lalu cocokkan dengan taqthi' lengkapnya.")],
  tebak: [t('Baca baitnya, tebak bahrnya.'), t("{n} bait syahid terkenal. Pilih bahrnya, lalu lihat taqthi' lengkapnya sebagai pembahasan.", { n: BAIT_BANK.length })],
};

const LabArudhPage = () => {
  const [tab, setTab] = useState(() => (window.location.hash.match(/[?&]mode=(tebak|latihan)/) || [])[1] || 'mesin');
  return (
    <div className="min-h-screen pb-24">
      <FontAmiri/>
      <div className="container-x pt-6 md:pt-12 max-w-4xl">
        <LabHero lab="Lab Arudh" judul={JUDUL[tab][0]} sub={JUDUL[tab][1]} modes={MODES} tab={tab} setTab={setTab} dataAttr="data-arudh-tab"/>

        {tab === 'mesin' && <MesinTaqthi/>}
        {tab === 'latihan' && <LatihanTaqthi/>}
        {tab === 'tebak' && <TebakBahr/>}

        <details className="mt-6 rounded-2xl bg-white/[0.04] px-4 py-3" data-arudh-buhur>
          <summary className="text-sm font-semibold text-ink cursor-pointer">{t('16 bahr dan bait kuncinya')}</summary>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {BUHUR.map(b => (
              <div key={b.id} className="rounded-xl bg-black/20 px-3 py-2.5">
                <div className="flex items-baseline justify-between gap-2"><span dir="rtl" lang="ar" className="text-xl text-gold-200" style={AR}>{b.name}</span><span className="text-[13px] text-ink-muted">{b.latin}</span></div>
                <div dir="rtl" lang="ar" className="text-ink text-[17px] leading-snug" style={AR}>{b.miftah}</div>
                <div dir="rtl" lang="ar" className="text-[15px] text-ink-muted" style={AR}>{b.miftahWazn}</div>
              </div>
            ))}
          </div>
        </details>
        <p className="mt-3 text-[13px] text-ink-muted leading-relaxed">
          {t("Mesin ini memakai zihaf dan 'illah yang lazim di kitab 'arudh. Kalau muqarrar kuliahmu memakai istilah atau rincian berbeda, ikuti muqarrar dan dukturmu.")}
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { LabArudhPage });
