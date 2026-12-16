import React, { useState, useMemo } from 'react';
import { periksa, kalimatBagian, JENIS, DHARB, SYAKL_NAMA, SYAKL_LETAK, CONTOH_QIYAS } from '../mantiq-engine.js';
import { NisabArba } from './mantiq-nisab.jsx';
import { TanaqudhAks } from './mantiq-tanaqudh.jsx';

const JUDUL = {
  qiyas: ['Susun dua muqaddimah,', 'lihat natijahnya.', "Had asghar, awsath, dan akbar ditandai, syakl-nya dikenali, syarat intaj dicek satu per satu, lalu natijahnya ditulis. Kalau tidak muntij, kelihatan syarat mana yang tidak terpenuhi. Dihitung dari makna qadhiyyahnya, bukan ditebak AI."],
  nisab: ['Dua kulli,', 'empat kemungkinan.', "Tasawi, tabayun, 'umum wa khushush muthlaq, dan min wajh digambar sebagai dua lingkaran, lengkap dengan mādat al-ijtimā', mādat al-iftirāq, dan qadhiyyah yang membuktikannya."],
  tanaqudh: ['Cari naqidh dan', "'aks-nya.", "Satu qadhiyyah ditampilkan, kamu pilih naqidh atau 'aks mustawi-nya, lalu langsung dapat koreksi dan alasannya. Soalnya dibuat otomatis, jadi latihannya tanpa batas."],
};
/* Talqeeh — Lab Mantiq: Pemeriksa Qiyas (#/mantiq).
   Susun dua muqaddimah → had asghar/awsath/akbar ditandai, syakl dikenali, syarat intaj dicek satu per satu,
   lalu natijah ditulis. Semua dihitung src/mantiq-engine.js di browser (tanpa AI, tanpa server). */

const AR = { fontFamily: '"Amiri", serif' };
const WARNA = { asghar: 'text-sky-300', awsath: 'text-gold-300', akbar: 'text-emerald-300' };
const HAD_NAMA = { asghar: 'الحد الأصغر', awsath: 'الحد الأوسط', akbar: 'الحد الأكبر' };

// Kalimat qadhiyyah dengan tiap had diwarnai sesuai perannya.
const Qadhiyyah = ({ q, s, p, had, className = '' }) => {
  const peran = (t) => (!had ? null : t.replace(/^ال/, '') === had.asghar ? 'asghar' : t.replace(/^ال/, '') === had.awsath ? 'awsath' : t.replace(/^ال/, '') === had.akbar ? 'akbar' : null);
  return (
    <span dir="rtl" lang="ar" style={AR} className={className}>
      {kalimatBagian(q, s, p).map(([t, r], i) => {
        const x = r ? peran(t) : null;
        return <span key={i} className={x ? `${WARNA[x]} font-bold` : ''}>{t}</span>;
      })}
    </span>
  );
};

const Muqaddimah = ({ judul, nilai, ubah }) => (
  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
    <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">{judul}</div>
    <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="radiogroup" aria-label={`Jenis ${judul}`}>
      {Object.entries(JENIS).map(([q, j]) => (
        <button key={q} role="radio" aria-checked={nilai.q === q} onClick={() => ubah({ ...nilai, q })}
          className={`rounded-lg border px-2 py-1.5 text-center ${nilai.q === q ? 'border-gold-500/60 bg-gold-500/15' : 'border-white/10 hover:border-gold-500/40'}`}>
          <div dir="rtl" lang="ar" className="text-base text-ink" style={AR}>{j.nama}</div>
          <div className="text-[10px] text-ink-muted">{j.latin}</div>
        </button>
      ))}
    </div>
    <div className="mt-2 grid grid-cols-2 gap-2" dir="rtl">
      <label className="block">
        <span className="block text-[11px] text-ink-muted text-right">الموضوع (maudhu')</span>
        <input dir="rtl" lang="ar" value={nilai.s} onChange={e => ubah({ ...nilai, s: e.target.value })}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-lg text-ink focus:outline-none focus:border-gold-500/60" style={AR}/>
      </label>
      <label className="block">
        <span className="block text-[11px] text-ink-muted text-right">المحمول (mahmul)</span>
        <input dir="rtl" lang="ar" value={nilai.p} onChange={e => ubah({ ...nilai, p: e.target.value })}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-lg text-ink focus:outline-none focus:border-gold-500/60" style={AR}/>
      </label>
    </div>
    {nilai.s.trim() && nilai.p.trim() && (
      <div className="mt-2 text-center text-xl text-ink"><Qadhiyyah q={nilai.q} s={nilai.s} p={nilai.p}/></div>
    )}
  </div>
);

const ERR = {
  kosong: 'Isi maudhu\' dan mahmul kedua muqaddimah dulu.',
  sama: 'Maudhu\' dan mahmul dalam satu qadhiyyah tidak boleh sama.',
  tanpa: 'Belum ada had awsath: kedua muqaddimah harus punya satu had yang sama persis.',
  dua: 'Kedua muqaddimah memakai dua had yang sama, jadi bukan qiyas (hanya mengulang qadhiyyah).',
};

const LabMantiqPage = () => {
  const [m1, setM1] = useState(CONTOH_QIYAS[0].m1);
  const [m2, setM2] = useState(CONTOH_QIYAS[0].m2);
  const r = useMemo(() => periksa(m1, m2), [m1, m2]);
  const [tab, setTab] = useState(() => (window.location.hash.match(/[?&]mode=(nisab|tanaqudh)/) || [])[1] || 'qiyas');

  return (
    <div className="min-h-screen pb-24">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');`}</style>
      <div className="container-x pt-8 md:pt-12 max-w-4xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">Lab Mantiq</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">{JUDUL[tab][0]}<br className="md:hidden"/> {JUDUL[tab][1]}</h1>
        <p className="text-sm md:text-base text-ink-muted mt-3 max-w-2xl leading-relaxed">{JUDUL[tab][2]}</p>
        <div className="mt-5 flex flex-wrap rounded-xl border border-white/10 p-1 bg-black/20 w-fit" role="tablist" aria-label="Mode Lab Mantiq">
          {[['qiyas', 'Pemeriksa Qiyas'], ['nisab', "Nisab Arba'"], ['tanaqudh', "Tanaqudh & 'Aks"]].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-mantiq-tab={id}
              className={`px-3 md:px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === id ? 'bg-gold-500 text-black' : 'text-ink-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'nisab' && <NisabArba/>}
        {tab === 'tanaqudh' && <TanaqudhAks/>}
        {tab === 'qiyas' && (<>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-ink-soft">Contoh:</span>
          {CONTOH_QIYAS.map(c => (
            <button key={c.label} onClick={() => { setM1(c.m1); setM2(c.m2); }} data-mantiq-contoh
              className="px-2.5 py-1 rounded-lg border border-white/10 text-[11px] text-ink-muted hover:text-ink hover:border-gold-500/40">{c.label}</button>
          ))}
        </div>

        <div className="mt-3 grid md:grid-cols-2 gap-3">
          <Muqaddimah judul="Muqaddimah sughra (pertama)" nilai={m1} ubah={setM1}/>
          <Muqaddimah judul="Muqaddimah kubra (kedua)" nilai={m2} ubah={setM2}/>
        </div>

        {!r.ok && <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-sm text-amber-100" data-mantiq-error>{ERR[r.error]}</div>}

        {r.ok && (
          <div className="mt-5 space-y-3" data-mantiq-hasil>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3 md:p-4">
              <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Langkah 1 · Tiga had</div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center" dir="rtl">
                {['asghar', 'awsath', 'akbar'].map(k => (
                  <div key={k} className="rounded-lg border border-white/10 px-2 py-2">
                    <div dir="rtl" lang="ar" className={`text-xl ${WARNA[k]}`} style={AR}>{r.had[k]}</div>
                    <div dir="rtl" lang="ar" className="text-[12px] text-ink-muted" style={AR}>{HAD_NAMA[k]}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-ink-muted leading-relaxed">
                Awsath adalah had yang diulang di kedua muqaddimah. Asghar menjadi maudhu' natijah, akbar menjadi mahmulnya.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-3 md:p-4">
              <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Langkah 2 · Syakl</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <span dir="rtl" lang="ar" className="text-2xl text-ink" style={AR} data-mantiq-syakl>{SYAKL_NAMA[r.syakl]}</span>
                <span className="text-xs text-ink-muted">{SYAKL_LETAK[r.syakl]}</span>
              </div>
              <div className="mt-2 space-y-1 text-center text-xl text-ink">
                <div><Qadhiyyah {...r.sughra} had={r.had}/></div>
                <div><Qadhiyyah {...r.kubra} had={r.had}/></div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-3 md:p-4">
              <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Langkah 3 · Syarat intaj</div>
              <ul className="mt-2 space-y-1.5">
                {r.syarat.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center text-[11px] flex-shrink-0 ${s.ok ? 'bg-emerald-400/20 text-emerald-300' : 'bg-rose-400/20 text-rose-300'}`}>{s.ok ? '✓' : '✗'}</span>
                    <span className="text-ink">{s.teks}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 text-[11px] text-ink-muted">
                Sughra: {JENIS[r.sughra.q].latin} · Kubra: {JENIS[r.kubra.q].latin}
              </div>
            </div>

            <div className={`rounded-2xl border p-4 ${r.muntij ? 'border-gold-500/40 bg-gold-500/10' : 'border-rose-400/30 bg-rose-400/10'}`} data-mantiq-natijah>
              <div className="text-[11px] uppercase tracking-[0.18em] text-gold-300">Langkah 4 · Natijah</div>
              {r.muntij ? (
                <>
                  <div className="mt-2 text-center text-3xl text-ink"><Qadhiyyah q={r.natijah.q} s={r.had.asghar} p={r.had.akbar} had={r.had}/></div>
                  <div className="mt-1 text-center text-xs text-ink-muted"><span dir="rtl" lang="ar" style={AR}>{JENIS[r.natijah.q].nama}</span> · {JENIS[r.natijah.q].latin}</div>
                  {(JENIS[r.natijah.q].kayf === 'salb' || JENIS[r.natijah.q].kamm === 'juzi') && (
                    <p className="mt-2 text-[11px] text-ink-muted leading-relaxed text-center">
                      Natijah mengikuti muqaddimah yang lebih lemah, <bdi dir="rtl" lang="ar" style={AR}>«النتيجة تتبع الأخسّ»</bdi>: salb lebih lemah dari ijab, juz'iyyah lebih lemah dari kulliyyah.
                      {JENIS[r.natijah.q].kamm === 'juzi' && JENIS[r.sughra.q].kamm === 'kulli' && JENIS[r.kubra.q].kamm === 'kulli' ? ' Di syakl ini natijahnya juz\'iyyah walaupun kedua muqaddimah kulliyyah.' : ''}
                    </p>
                  )}
                </>
              ) : (
                <div className="mt-2 text-sm text-rose-100">
                  <b>Tidak muntij.</b> Qiyas ini tidak menghasilkan natijah yang pasti.
                  {r.umum.map((u, i) => <div key={i} className="mt-1">{u.id} <bdi dir="rtl" lang="ar" style={AR}>«{u.ar}»</bdi></div>)}
                  {!r.umum.length && <div className="mt-1">Lihat syarat bertanda ✗ di atas.</div>}
                </div>
              )}
            </div>

            <details className="rounded-xl border border-white/10 px-3 py-2.5" data-mantiq-dharb>
              <summary className="text-xs font-semibold text-ink cursor-pointer">Semua dharb muntij syakl ke-{r.syakl} ({DHARB[r.syakl].length})</summary>
              <table className="mt-2 w-full text-sm" dir="rtl">
                <thead><tr className="text-[11px] text-ink-muted"><th className="text-right font-normal py-1">الصغرى</th><th className="text-right font-normal">الكبرى</th><th className="text-right font-normal">النتيجة</th></tr></thead>
                <tbody>
                  {DHARB[r.syakl].map(d => {
                    const kini = d.sughra === r.sughra.q && d.kubra === r.kubra.q;
                    return (
                      <tr key={d.sughra + d.kubra} className={`border-t border-white/5 ${kini ? 'text-gold-200' : 'text-ink'}`} style={AR}>
                        <td className="py-1">{JENIS[d.sughra].nama}</td><td>{JENIS[d.kubra].nama}</td><td>{JENIS[d.natijah].nama}{kini ? ' ←' : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </details>
          </div>
        )}

        </>)}

        <p className="mt-6 text-[11px] text-ink-soft leading-relaxed">
          {tab === 'qiyas'
            ? "Pemeriksa ini untuk qiyas iqtirani hamli dengan qadhiyyah mahshurah (kulliyyah dan juz'iyyah), dan menganggap setiap had punya anggota sebagaimana kitab mantiq. Rincian syarat syakl keempat berbeda antar kitab; ikuti muqarrar dan dukturmu."
            : 'Contoh dan istilah mengikuti kitab mantiq yang umum diajarkan. Kalau berbeda dengan muqarrar, ikuti muqarrar dan dukturmu.'}
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { LabMantiqPage });
