/* Tampilan selama bermain di Talqeeh Boardgame: bilah atas, papan Pohon Talqeeh, kartu lawan berbentuk mihrab, tombol Jawab
   berbentuk bintang segi delapan, menu bawah, dan isi lembar menunya. Gayanya di monopoli-gaya.js. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { petakPeta, namaKawasan } from './monopoli-peta.js';
import { IkonPetak, Merek, Tokoh3d, Wajah } from './monopoli-art.jsx';
import { TINGKAT, WARNA_TINGKAT } from './monopoli-layar.jsx';
import { KEKELUARGAAN } from './kompetisi-config.js';
import { le, rupiah } from './monopoli-uang.js';

// Angka uang berjalan ke nilai barunya.
const useAngka = (n) => {
  const [v, setV] = useState(n), kini = useRef(n);
  useEffect(() => {
    const awal = kini.current, taruh = (x) => { kini.current = x; setV(x); }; if (awal === n) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return taruh(n);
    const mulai = performance.now(); let id = requestAnimationFrame(function maju(k) { const u = Math.min(1, Math.max(0, k - mulai) / 700); taruh(Math.round(awal + (n - awal) * (1 - (1 - u) ** 3))); if (u < 1) id = requestAnimationFrame(maju); });
    return () => cancelAnimationFrame(id);
  }, [n]);
  return v;
};
const Uang = ({ n }) => le(useAngka(n));
export const namaLantai = (n) => (n >= M.MARKAZ ? t('markaz') : t('{n} lantai', { n }));

/* ── Bilah atas ── */
export const BilahAtas = ({ aku, foto, onMenu, onTokoh }) => (
  <div className="mp-pil" data-pemain="0">
    <button type="button" className="mp-foto" data-lihat-tokoh="0" aria-label={t('Info {nama}', { nama: aku.nama })} onClick={() => onTokoh(0)}><Wajah foto={foto} rupa={aku.rupa} size={42} dim={aku.keluar}/></button>
    <IkonPetak key={aku.uang} nama="uang" className="mp-denyut h-7 w-7 shrink-0"/>
    <b className="min-w-0 flex-1 whitespace-nowrap leading-none" data-uang>{aku.keluar ? t('Keluar') : <Uang n={aku.uang}/>}<small> LE</small></b>
    <span className="mp-sekat"/>
    <span className="mp-bantuan" role="img" aria-label={t('{n} bantuan', { n: aku.bantuan })}>
      {[0, 1, 2].map(i => <IkonPetak key={i} nama="bantuan" className="h-6 w-6" style={i < aku.bantuan ? undefined : { filter: 'grayscale(1) brightness(.8)', opacity: 0.4 }}/>)}
      {aku.bantuan > 3 && <i aria-hidden="true">{aku.bantuan}</i>}
    </span>
    <span className="mp-sekat"/>
    <button type="button" className="mp-menubtn" data-menu aria-label={t('Menu')} onClick={onMenu}><span/><span/><span/></button>
  </div>
);

/* ── Papan acara: Pohon Talqeeh dan putaran ── */
export const PapanPohon = ({ s, onBuka }) => {
  const n = M.tahapPohon(s);
  return (
    <div className="mp-acara">
      <button type="button" data-pohon={n} onClick={onBuka} aria-label={t('Pohon Talqeeh, tahap {n} dari {m}', { n, m: M.TAHAP_BUAH })}>
        <span className="mp-acara-judul" aria-hidden="true">{t('Pohon Talqeeh')}</span>
        <span className="mp-acara-bulat"><Merek key={n} nama={`pohon${n}`} className="mp-loncat h-8 w-8"/></span>
        <span className="mp-acara-bar" aria-hidden="true"><i style={{ width: `${n / M.TAHAP_BUAH * 100}%` }}/><b>{n}/{M.TAHAP_BUAH}</b></span>
        <span className="mp-acara-hadiah" aria-hidden="true"><Merek nama="panen" className="h-8 w-8"/><b>+{le(M.PANEN)}</b></span>
      </button>
      <p className="mp-acara-ronde" data-musim={M.musimImtihan(s) || undefined}>{M.musimImtihan(s) && <b>{t('Musim Imtihan, biaya 2x')}<br/></b>}{t('Putaran {n} dari {m}', { n: s.ronde, m: s.rondeMaks })}</p>
    </div>
  );
};

/* ── Stiker kiri ── */
export const Lencana = ({ gambar, label, ...x }) => <button type="button" className="mp-lencana" {...x}><span className="gambar" aria-hidden="true">{gambar}</span><span className="pita">{label}</span></button>;

/* ── Lawan: kartu berbentuk mihrab ── */
export const Lawan = ({ s, wajah, awas = [], ucap, onTokoh }) => (
  <ul className="mp-sisi kanan">
    {s.pemain.map((x, i) => i > 0 && (
      <li key={i} className="relative">{ucap && ucap.siapa === i && <span className="mp-ucap" role="status">{ucap.teks}</span>}{awas.some(a => a.siapa === i) && <i className="mp-awas" title={t('Tinggal satu tempat lagi menang')}>!</i>}<button type="button" data-pemain={i} className="mp-mihrab" data-giliran={i === s.giliran || undefined} aria-label={t('Info {nama}', { nama: x.nama })} style={{ opacity: x.keluar ? 0.6 : 1 }} onClick={() => onTokoh(i)}>
        <span className="mp-wajah"><Wajah foto={wajah[i]} rupa={x.rupa} size={34} dim={x.keluar}/></span>
        <span className="nama">{x.nama}</span><b>{x.keluar ? t('Keluar') : <Uang n={x.uang}/>}</b>
      </button></li>
    ))}
  </ul>
);
export const TombolZoom = ({ onZum }) => (
  <div className="mp-zum" role="group" aria-label={t('Zoom papan')}>
    <button type="button" data-zoom="dekat" aria-label={t('Perbesar papan')} onClick={() => onZum(1.3)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
    <button type="button" data-zoom="jauh" aria-label={t('Perkecil papan')} onClick={() => onZum(1 / 1.3)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
  </div>
);

/* ── Tombol Jawab ── */
const bintang = (R, r, x = 90, y = 90) => `M${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 - Math.PI / 2, j = i % 2 ? r : R; return `${(x + Math.cos(a) * j).toFixed(1)} ${(y + Math.sin(a) * j).toFixed(1)}`; }).join('L')}Z`;
const BINTANG = bintang(58, 46), SUDUT = { strokeLinejoin: 'round' };
export const TombolKhatam = ({ langkah, children, ...x }) => (
  <button type="button" className="mp-khatambtn" {...x}>
    {/* Alas krem ini menyatu dengan menu bawah; garis emasnya hanya digambar di atas tepi menu. */}
    <svg viewBox="0 0 180 180" className="alas" aria-hidden="true">
      <clipPath id="mp-tepi"><rect width="180" height="80"/></clipPath>
      <g clipPath="url(#mp-tepi)" fill="#ffc322" stroke="#ffc322" strokeWidth="38" {...SUDUT}><path d={BINTANG}/><circle cx="147" cy="35" r="12"/></g>
      <g fill="#fff6df" stroke="#fff6df" strokeWidth="32" {...SUDUT}><path d={BINTANG}/><circle cx="147" cy="35" r="12"/></g>
    </svg>
    <svg viewBox="0 0 180 180" className="muka" aria-hidden="true">
      <path d={bintang(58, 46, 90, 101)} fill="#06281c" stroke="#06281c" strokeWidth="16" {...SUDUT}/>
      <path d={BINTANG} fill="#ffc322" stroke="#ffc322" strokeWidth="16" {...SUDUT}/>
      <path d={bintang(55, 43)} fill="#0f6244" stroke="#0f6244" strokeWidth="13" {...SUDUT}/>
      <path d={bintang(52, 40, 90, 86)} fill="#1c8f64" stroke="#1c8f64" strokeWidth="11" {...SUDUT}/>
      <path d={bintang(47, 36, 90, 87)} fill="none" stroke="#ffd75e" strokeOpacity=".55" strokeWidth="1.6" {...SUDUT}/>
      <path d="M56 40Q90 14 124 40" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round"/>
    </svg>
    <i className="kilat" aria-hidden="true"/>
    <span className="teks">{children}</span>
    {langkah && <span className="langkah" aria-hidden="true">{langkah}</span>}
  </button>
);

/* ── Menu bawah saat giliran sendiri ── */
const Menu = ({ gambar, label, tanda, ...x }) => <button type="button" className="mp-menu" {...x}><span className="relative block">{gambar}{tanda != null && <i>{tanda}</i>}</span><span className="label">{label}</span></button>;
export const MenuGiliran = ({ s, materi, ingat, kartu, tingkat, tujuan, petak, onTingkat, onJawab, onBuka }) => {
  const p = s.pemain[s.giliran], tempat = tujuan >= 0 && petak[tujuan], m = s.milik[tujuan];
  const rumah = Object.values(s.milik).filter(x => x.p === s.giliran).length, u = 'h-8 w-8', butuh = M.butuhRuntun(s, s.giliran), runtun = Math.min(p.runtun || 0, butuh), kosong = tempat && tempat.kawasan && !m;
  return (
    <div data-pilih-kartu>
      <div className="mp-menubaris">
        <Menu gambar={<IkonPetak nama="rumah" className={u}/>} label={t('Rumahku')} tanda={rumah || null} data-buka="rumah" onClick={() => onBuka('rumah')}/>
        <Menu gambar={<IkonPetak nama="kitab" className={u}/>} label={t('Ilmuku')} tanda={`${M.dikuasai(materi.soal, ingat)}/${materi.soal.length}`} data-buka="ilmu" onClick={() => onBuka('ilmu')}/>
        <div className="relative"><TombolKhatam data-jawab langkah={p.antre ? null : `+${kartu[tingkat].langkah}`} onClick={onJawab}>{t('Jawab')}</TombolKhatam></div>
        <Menu gambar={<IkonPetak nama="piala" className={u}/>} label={t('Peringkat')} tanda={`#${M.peringkat(s).indexOf(s.giliran) + 1}`} data-buka="peringkat" onClick={() => onBuka('peringkat')}/>
        <Menu gambar={<Merek nama="wajah" className={`${u} rounded-full`} style={{ backgroundColor: '#bfe3cf' }}/>} label={t('Cara main')} data-lihat-aturan onClick={() => onBuka('aturan')}/>
      </div>
      <div role="radiogroup" aria-label={t('Tingkat soal')} className="mt-1.5 grid grid-cols-3 gap-1.5">
        {kartu.map((k, i) => (
          <button key={i} type="button" role="radio" aria-checked={tingkat === i} data-kartu={k.tingkat} className="mp-tingkat" style={{ background: WARNA_TINGKAT[i] }} onClick={() => onTingkat(i)}>
            <b>{TINGKAT()[i]}</b><span>{p.antre ? t('soal') : t('maju {n}', { n: k.langkah })}</span>
          </button>
        ))}
      </div>
      <p className="mp-tujuan" aria-live="polite"><span className="mp-runtun" role="img" aria-label={t('Benar beruntun {n} dari {m} untuk main lagi', { n: runtun, m: butuh })}>{Array.from({ length: butuh }, (_, i) => <i key={i} data-isi={i < runtun || undefined}/>)}</span>{p.jenis !== 'aku' && <b>{t('Giliran {nama}', { nama: p.nama })}. </b>}
        {p.antre ? <>{t("Antre di Syu'un")}. {t('Benar = keluar')}.</> : <>{t('Kalau benar, singgah di')} <b>{t(tempat.nama)}</b>{m ? (m.p === s.giliran ? `, ${t('rumahmu sendiri')}` : `, ${t('milik {nama}', { nama: s.pemain[m.p].nama })}, ${t('bayar {n} LE', { n: le(M.biayaMampir(s, tujuan)) })}`) : kosong ? `, ${le(M.hargaBangun(s, tujuan, s.giliran, 0, 1))} LE${tingkat ? `, ${t('boleh langsung {n} lantai', { n: tingkat + 1 })}` : ''}` : ''}</>}</p>
    </div>
  );
};

/* ── Memilih satu tempat: tujuan tramco, tempat daurah, atau rumah yang kena kartu. Bisa juga diketuk di papannya. ── */
export const PilihTempat = ({ s, bidik, incar, petak, onIncar }) => {
  const ref = useRef(null);
  useEffect(() => { const a = ref.current?.querySelector('[aria-checked="true"]'); if (a) ref.current.scrollTo({ left: a.offsetLeft - ref.current.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); }, [incar]);
  return (
    <div ref={ref} className="mp-deret" role="radiogroup" aria-label={t('Pilih tempatnya')} data-pilih-tempat={bidik.aksi}>
      {bidik.petak.map(i => { const m = s.milik[i], x = petak[i]; return (
        <button key={i} type="button" role="radio" aria-checked={incar === i} data-tempat={i} onClick={() => onIncar(i)}>
          <IkonPetak nama={x.gambar} className="h-9 w-9"/><b>{t(x.nama)}</b>
          <span>{!x.kawasan ? '\u00a0' : !m ? `${le(x.harga)} LE` : bidik.aksi === 'tramco' ? (m.p === s.giliran ? t('punyamu') : t('bayar {n} LE', { n: le(M.biayaMampir(s, i)) })) : bidik.aksi === 'bangun' ? `${le(M.hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1))} LE` : namaLantai(m.lantai)}</span>
        </button>); })}
    </div>
  );
};

/* ── Isi lembar menu ── */
const Judul = ({ children }) => <h2 className="mp-h text-[24px] leading-tight">{children}</h2>;
export const LembarRumah = ({ s, siapa }) => {
  const petak = petakPeta(s.peta), punya = Object.entries(s.milik).filter(([, m]) => m.p === siapa);
  return (
    <div data-lembar="rumah">
      <Judul>{t('Rumahku')}</Judul>
      <p className="mt-1 text-[15px] leading-snug">{punya.length ? t('{n} rumah belajar, {l} lantai seluruhnya.', { n: punya.length, l: punya.reduce((a, [, m]) => a + m.lantai, 0) }) : t('Belum ada rumah belajar. Jawab benar dan berhenti di tempat kosong untuk membukanya.')} {t('Punya tiga tempat dalam satu kawasan membuat biaya singgahnya dua kali lipat.')}</p>
      <div className="mt-3 rounded-2xl p-3" style={{ background: '#ffe9a3' }} data-jalan-menang>
        <h3 className="text-[15px] font-bold leading-snug">{t('Menang mendadak: kuasai satu sisi papan, atau tiga kawasan')}</h3>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm leading-tight">{M.SISI_PAPAN.map((b, n) => { const k = b.filter(i => s.milik[i]?.p === siapa).length; return <li key={n}><span className="flex justify-between gap-2"><span className="truncate">{t(petak[n * 6].nama)}–{t(petak[(n * 6 + 6) % 24].nama)}</span><b>{k}/{b.length}</b></span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#ffffff]"><i className="block h-full rounded-full" style={{ width: `${k / b.length * 100}%`, background: k >= b.length - 1 ? '#e8402c' : '#12704e' }}/></span></li>; })}</ul>
        <p className="mt-2 text-sm font-semibold">{t('Kawasan lengkap: {n} dari {m}', { n: Object.keys(M.KAWASAN).filter(k => M.lengkap(s, k, siapa)).length, m: M.KAWASAN_MENANG })}</p>
      </div>
      <div className="mt-4 grid gap-3">
        {Object.entries(M.KAWASAN).map(([k, { warna }]) => {
          const isi = M.PETAK.map((p, i) => i).filter(i => M.PETAK[i].kawasan === k), n = isi.filter(i => s.milik[i]?.p === siapa).length;
          return (
            <section key={k} className="overflow-hidden rounded-2xl bg-[#ffffff]" style={{ boxShadow: `inset 0 0 0 2px ${warna}55` }}>
              <h3 className="flex items-center justify-between gap-2 px-3 py-1.5 text-[15px] font-bold text-[#ffffff]" style={{ background: `color-mix(in srgb, ${warna} 78%, #1a2a22)` }}><span>{t(namaKawasan(s.peta, k))}</span><span className="whitespace-nowrap">{n}/{isi.length}</span></h3>
              <ul className="px-3 py-1">
                {isi.map(i => { const m = s.milik[i]; return (
                  <li key={i} className="flex items-center gap-2.5 py-1 text-[15px] leading-tight" style={{ opacity: !m || m.p === siapa ? 1 : 0.72 }}>
                    <IkonPetak nama={petak[i].gambar} className="h-8 w-8 shrink-0"/><b className="min-w-0 flex-1">{t(petak[i].nama)}</b>
                    <span className="text-right text-sm font-semibold">{!m ? t('kosong, {n} LE', { n: le(M.PETAK[i].harga) }) : m.p === siapa ? t('{l}, dibayar {b} LE', { l: namaLantai(m.lantai), b: le(M.biayaMampir(s, i)) }) : t('milik {nama}', { nama: s.pemain[m.p].nama })}</span>
                  </li>
                ); })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};

export const LembarIlmu = ({ materi, ingat, daftar, Teks }) => {
  const n = M.dikuasai(materi.soal, ingat), ulang = materi.soal.filter((_, i) => ingat[i]?.k === 0);
  return (
    <div data-lembar="ilmu">
      <Judul>{t('Ilmuku')}</Judul>
      <p className="mt-1 text-[15px] leading-snug">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n, m: materi.soal.length })}</p>
      <div className="mp-acara-bar mt-2.5 !flex-none"><i style={{ width: `${n / materi.soal.length * 100}%` }}/></div>
      {ulang.length > 0 && <><h3 className="mp-h mt-5 text-lg">{t('Akan muncul lagi')}</h3><ul className="mt-1 divide-y divide-[#12384a]/10">{ulang.map((q, i) => <li key={i} className="py-2 text-[15px] leading-snug"><Teks>{q.question}</Teks></li>)}</ul></>}
      {daftar.length > 0 && <><h3 className="mp-h mt-5 text-lg">{t('Kartu dari materimu')}</h3>
        <div className="mt-2 grid gap-2">{daftar.slice(0, 40).map((k, i) => (
          <details key={i} className="rounded-2xl bg-[#ffffff] px-3.5 text-[15px] leading-snug" style={{ boxShadow: 'inset 0 0 0 2px #ecdcae' }}>
            <summary className="cursor-pointer py-3 font-bold"><Teks>{k.judul}</Teks></summary><div className="pb-3">{k.arab && <Teks>{k.arab}</Teks>}<Teks>{k.isi}</Teks></div>
          </details>))}</div></>}
    </div>
  );
};

export const LembarPeringkat = ({ s }) => (
  <div data-lembar="peringkat">
    <Judul>{t('Peringkat')}</Judul>
    <p className="mt-1 text-[15px] leading-snug">{t('Dihitung dari uang ditambah nilai rumah belajar.')}</p>
    <ol className="mt-3 grid gap-2">
      {M.peringkat(s).map((i, n) => { const p = s.pemain[i], r = Object.values(s.milik).filter(m => m.p === i).length; return (
        <li key={i} className="flex items-center gap-3 rounded-2xl px-3 py-1.5" style={{ background: n ? '#fff' : '#ffe08a', boxShadow: `inset 0 0 0 2px ${n ? '#ecdcae' : '#ffc322'}` }}>
          <b className="mp-h w-6 text-center text-2xl">{n + 1}</b><Tokoh3d rupa={p.rupa} size={58} dim={p.keluar}/>
          <span className="min-w-0 flex-1 text-sm leading-snug"><b className="block truncate text-base">{p.nama}</b>{p.keluar ? t('Keluar') : <>{t('{n} rumah belajar', { n: r })}<br/>{t('{b} dari {j} soal benar', { b: p.benar, j: p.jawab })}</>}</span>
          <b className="mp-h whitespace-nowrap text-xl">{le(M.kekayaan(s, i))} LE</b>
        </li>
      ); })}
    </ol>
  </div>
);

/* Info satu tokoh: asal kekeluargaan, uang, jawaban, dan rumah belajarnya. */
export const LembarTokoh = ({ s, n }) => {
  const p = s.pemain[n], petak = petakPeta(s.peta), rumah = Object.entries(s.milik).filter(([, m]) => m.p === n), asal = KEKELUARGAAN.find(k => k.kode === p.rupa.kode), persen = p.jawab ? Math.round(p.benar / p.jawab * 100) : 0;
  const angka = [[t('Uang di tangan'), `${le(p.uang)} LE`, rupiah(p.uang)], [t('Total kekayaan'), `${le(M.kekayaan(s, n))} LE`, t('urutan {n} dari {m}', { n: M.peringkat(s).indexOf(n) + 1, m: s.pemain.length })], [t('Jawaban benar'), `${persen}%`, t('{b} dari {j} soal', { b: p.benar, j: p.jawab })], [t('Bantuan'), String(p.bantuan), p.karneh ? t('dan {n} karneh', { n: p.karneh }) : t('buang 2 pilihan')]], ahli = M.KEAHLIAN[p.keahlian];
  return (
    <div data-lembar="tokoh" data-tokoh-info={n}>
      <div className="mp-kartu-tokoh mp-khatam"><Tokoh3d rupa={p.rupa} size={118} dim={p.keluar}/>
        <div className="min-w-0 flex-1"><h2 className="mp-h truncate text-[26px] leading-tight">{p.nama}</h2><p className="text-[15px] font-bold leading-snug">{asal?.lengkap}</p>
          <p className="mt-1.5 text-[15px] leading-snug">{p.keluar ? t('Sudah keluar dari permainan.') : p.antre ? t("Lagi antre di Syu'un.") : t('Sekarang di {tempat}.', { tempat: t(petak[p.pos].nama) })}</p></div></div>
      <dl className="mt-3 grid grid-cols-2 gap-2">{angka.map(([k, v, x]) => <div key={k} className="mp-angka"><dt>{k}</dt><dd className="mp-h">{v}</dd><dd>{x}</dd></div>)}</dl>
      {ahli && <div className="mt-2 flex items-center gap-3 rounded-2xl px-3 py-2" style={{ background: '#ffe9a3' }}><IkonPetak nama={ahli.gambar} className="h-11 w-11 shrink-0"/><p className="text-[15px] leading-snug"><b className="block">{t(ahli.nama)}</b>{t(ahli.ket)}</p></div>}
      <h3 className="mp-h mt-4 text-lg">{t('Rumah belajar')} ({rumah.length})</h3>
      {rumah.length ? <ul className="mt-1.5 grid gap-1.5">{rumah.map(([i, m]) => <li key={i} className="flex items-center gap-2.5 rounded-xl bg-[#ffffff] px-3 py-1.5 text-[15px] leading-tight" style={{ boxShadow: 'inset 0 0 0 2px #ecdcae' }}><IkonPetak nama={petak[i].gambar} className="h-8 w-8 shrink-0"/><b className="min-w-0 flex-1">{t(petak[i].nama)}</b><span className="text-right text-sm font-semibold">{t('{l}, dibayar {b} LE', { l: namaLantai(m.lantai), b: le(M.biayaMampir(s, +i)) })}</span></li>)}</ul>
        : <p className="mt-1 text-[15px]">{t('Belum punya rumah belajar.')}</p>}
    </div>
  );
};

export const LembarMenu = ({ atur, setAtur, onAturan, onKeluar }) => (
  <div data-lembar="menu">
    <Judul>{t('Menu')}</Judul>
    <div className="mt-4 grid gap-2.5">
      <button type="button" className="mp-btn polos !justify-start" aria-pressed={!atur.bisu} onClick={() => setAtur({ bisu: !atur.bisu })}><IkonPetak nama={atur.bisu ? 'bisu' : 'suara'} className="h-8 w-8"/>{atur.bisu ? t('Suara mati') : t('Suara nyala')}</button>
      <button type="button" className="mp-btn polos !justify-start" aria-pressed={!!atur.musik} onClick={() => setAtur({ musik: !atur.musik })}><IkonPetak nama="musik" className="h-8 w-8" style={atur.musik ? undefined : { filter: 'grayscale(1)' }}/>{atur.musik ? t('Musik nyala') : t('Musik mati')}</button>
      <button type="button" className="mp-btn polos !justify-start" data-lihat-aturan onClick={onAturan}><IkonPetak nama="kartu" className="h-8 w-8"/>{t('Cara main')}</button>
      <button type="button" className="mp-btn hijau" data-keluar onClick={onKeluar}>{t('Simpan dan keluar')}</button>
    </div>
    <p className="mt-3 text-[15px] leading-snug">{t('Permainannya tersimpan di perangkat ini dan bisa dilanjutkan nanti.')}</p>
  </div>
);
