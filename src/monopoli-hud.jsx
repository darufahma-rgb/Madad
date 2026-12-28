/* Tampilan selama bermain di Talqeeh Boardgame: pemain di kiri, putaran, bab, Pohon Talqeeh, dan menu di kanan atas, tombol Lempar yang sekaligus
   meteran tenaganya, dan isi lembar menunya. Gayanya di monopoli-gaya.js. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { petakPeta, namaKawasan, WARNA_KAWASAN } from './monopoli-peta.js';
import { GambarPohon, IkonPetak, Logo, Potret, Wajah, tintaDi } from './monopoli-art.jsx';
import { LencanaKelas, BatangStat, DaftarBekal, KartuKekuatan } from './monopoli-karakter.jsx';
import { EMOT } from './monopoli-semarak.jsx';
import { warnaTim } from './kompetisi-art.jsx';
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

// Ruas daya: terisi tiap jawaban benar, berkedip kalau kekuatannya siap.
const Daya = ({ p }) => { const n = Math.min(M.DAYA_PENUH, p.daya || 0); return <span className="daya" data-daya={n} data-siap={n >= M.DAYA_PENUH || undefined} aria-hidden="true">{Array.from({ length: M.DAYA_PENUH }, (_, i) => <i key={i} data-isi={i < n || undefined}/>)}</span>; };

/* ── Emotikon ── Wajah karakternya sendiri dengan enam ekspresi; begitu diketuk, tokohnya di papan ikut bergaya. */
const Emot = ({ p, onKirim }) => {
  const [buka, setBuka] = useState(false), [tahan, setTahan] = useState(false), ref = useRef(null);
  useEffect(() => { if (!buka) return; const luar = (e) => { if (!ref.current?.contains(e.target)) setBuka(false); }, esc = (e) => { if (e.key === 'Escape') setBuka(false); }; window.addEventListener('pointerdown', luar); window.addEventListener('keydown', esc); return () => { window.removeEventListener('pointerdown', luar); window.removeEventListener('keydown', esc); }; }, [buka]);
  useEffect(() => { if (!tahan) return; const id = setTimeout(() => setTahan(false), 1400); return () => clearTimeout(id); }, [tahan]);
  return (
    <span className="mp-emot" ref={ref}>
      <button type="button" className="tombol" data-emot aria-expanded={buka} aria-label={t('Kirim emotikon')} disabled={tahan} onClick={() => setBuka(!buka)}><Wajah p={p} muka="senang"/></button>
      {buka && <span className="pilihan" role="group" aria-label={t('Kirim emotikon')}>{Object.entries(EMOT).map(([k, e], i) => <button key={k} type="button" data-kirim-emot={k} style={{ animationDelay: `${i * 35}ms` }} onClick={() => { setBuka(false); setTahan(true); onKirim(e); }}><Wajah p={p} muka={e.muka}/><b>{e.teks()}</b></button>)}</span>}
    </span>
  );
};

/* ── Pemain ── Lawan berderet di kiri atas, pemilik akun di kiri bawah. */
export const PanelPemain = ({ s, awas = [], ucap = {}, rasa = {}, onTokoh, onEmot }) => {   // ucap: { nomor pemain: { teks, muka } }, rasa: { nomor pemain: ekspresi }
  const urut = M.peringkat(s);
  const kartu = (x, i) => {
    const n = urut.indexOf(i) + 1, u = ucap[i], muka = u?.muka || rasa[i] || (x.keluar ? 'sedih' : x.antre ? 'kesal' : 'biasa');
    return (
      <div key={i} className="mp-panel" data-giliran={i === s.giliran || undefined} style={{ '--w': warnaTim(x.rupa.kode), opacity: x.keluar ? 0.55 : 1 }}>
        {u && <span key={u.teks} className="mp-ucap" role="status"><span className="muka"><Wajah p={x} muka={u.muka}/></span>{u.teks}</span>}{awas.some(a => a.siapa === i) && <i className="mp-awas" title={t('Tinggal satu tempat lagi menang')}>!</i>}
        <button type="button" data-pemain={i} data-lihat-tokoh={i} aria-label={`${t('Info {nama}', { nama: x.nama })}. ${t('Uang')} ${le(x.uang)} LE, ${t('Total')} ${le(M.kekayaan(s, i))} LE, ${t('Urutan {n}', { n })}`} onClick={() => onTokoh(i)}>
          <span className="foto"><Wajah key={muka} p={x} dim={x.keluar} muka={muka}/><i className="urut" data-urutan={n}>{n}</i></span>
          <span className="isi"><b className="nama">{x.nama}</b><b className="uang" data-uang={i ? undefined : ''}>{x.keluar ? t('Keluar') : <Uang n={x.uang}/>}</b>{!x.keluar && <span className="bekal"><Daya p={x}/><span className="total">{t('total {n}', { n: le(M.kekayaan(s, i)) })}</span></span>}</span>
        </button>
        {!i && !x.keluar && onEmot && <Emot p={x} onKirim={onEmot}/>}
      </div>
    );
  };
  return <><div className="mp-lawan">{s.pemain.map((x, i) => i > 0 && kartu(x, i))}</div><div className="mp-aku">{kartu(s.pemain[0], 0)}</div></>;
};

/* ── Pilih giliran ── Kartu tertutup di tengah papan; nomor di baliknya urutan jalan. Nomornya sudah diacak sebelum dipilih. */
export const PilihGiliran = ({ s, bisu, onPilih, bunyi }) => {
  const n = s.pemain.length, [nomor] = useState(() => Array.from({ length: n }, (_, i) => i).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])), [pilih, setPilih] = useState(-1);
  const urutan = pilih < 0 ? null : M.urutanJalan(n, nomor[pilih]), siapa = (k) => s.pemain[urutan.indexOf(nomor[k])];
  useEffect(() => { if (pilih < 0) return; bunyi('giliran', bisu); const id = setTimeout(() => onPilih(nomor[pilih]), 2300); return () => clearTimeout(id); }, [pilih]);
  const awal = urutan && s.pemain[urutan.indexOf(0)];
  return (
    <div className="mp-giliran" data-pilih-giliran>
      <div className="pita" aria-live="polite"><b>{!awal ? t('Pilih satu kartu') : awal.jenis === 'aku' ? t('Kamu jalan duluan!') : t('{nama} jalan duluan.', { nama: awal.nama })}</b><span>{awal ? t('Nomor di kartu itu urutan jalannya.') : t('Isinya urutan jalanmu.')}</span></div>
      <div className="kartu">{nomor.map((x, k) => (
        <button key={k} type="button" data-kartu-giliran={k} data-buka={pilih >= 0 || undefined} data-punyaku={pilih === k || undefined} disabled={pilih >= 0} aria-label={pilih < 0 ? t('Kartu {n}', { n: k + 1 }) : t('{nama}, urutan {n}', { nama: siapa(k).nama, n: x + 1 })} onClick={() => setPilih(k)} style={{ animationDelay: `${k * 90}ms` }}>
          <span className="balik"><span className="belakang"><Logo/></span><span className="depan">{urutan && <><b>{x + 1}</b><span className="wajah" style={{ '--w': warnaTim(siapa(k).rupa.kode) }}><Wajah p={siapa(k)}/></span><i>{siapa(k).nama}</i></>}</span></span>
        </button>))}</div>
    </div>
  );
};

/* ── Kendali di kanan atas ── `bab`: [bab ke berapa, jumlahnya], kosong kalau materinya tidak punya bacaan. `children`: tombol lain. */
export const Pelat = ({ s, bab, menu, onPohon, onBab, children }) => {
  const n = M.tahapPohon(s), musim = M.musimImtihan(s);
  return (
    <div className="mp-kendali" data-musim={musim || undefined}>
      <div><p>{musim && <strong>{t('Biaya 2x')}</strong>}{t('Putaran')}<b>{s.ronde}/{s.rondeMaks}</b><i aria-hidden="true"><u style={{ width: `${s.ronde / s.rondeMaks * 100}%` }}/></i></p>{menu}</div>
      <div>{bab && <button type="button" className="pil" data-buka-bab onClick={onBab} aria-label={t('Baca lagi bab {n} dari {m}', { n: bab[0], m: bab[1] })}><IkonPetak nama="kitab"/>{t('Bab')} {bab[0]}/{bab[1]}</button>}
        <button type="button" className="pil" data-pohon={n} onClick={onPohon} aria-label={t('Pohon Talqeeh, tahap {n} dari {m}', { n, m: M.TAHAP_BUAH })}><GambarPohon key={n} tahap={n} className="mp-loncat"/>{n}/{M.TAHAP_BUAH}</button></div>
      <div>{children}</div>
    </div>
  );
};
export const Bulat = ({ children, ...x }) => <button type="button" className="mp-bulat" {...x}>{children}</button>;

/* ── Tombol Lempar ──
   Ditahan lalu dilepas, atau diketuk dua kali. Kuningnya cuma tenaga: pelan, sedang, kencang. Angka dadunya acak (tenagaAcak di
   monopoli.js), jadi tidak ada angka yang ditulis di sini. */
export const Lempar = ({ s, onLempar, onSoal, onKocok }) => {
  const p = s.pemain[s.giliran], [jalan, setJalan] = useState(false), [pihak, setPihak] = useState(null), isi = useRef(null), u = useRef(0), tekan = useRef(0);
  useEffect(() => {
    if (!jalan) return; const lama = 1150 * (1 + M.nilaiStat(p, 'dadu') / 60) * (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1.8 : 1), awal = performance.now();
    let id = requestAnimationFrame(function putar(k) { const x = Math.max(0, k - awal) / lama % 2; u.current = x < 1 ? x : 2 - x; if (isi.current) isi.current.style.setProperty('--isi', u.current.toFixed(3)); id = requestAnimationFrame(putar); });
    onKocok?.(true); return () => { cancelAnimationFrame(id); onKocok?.(false); };
  }, [jalan]);
  const lepas = () => { setJalan(false); tekan.current = 0; onLempar(u.current, pihak); };
  const pilih = (x) => <button type="button" className="mp-pihak" data-pihak={x} aria-pressed={pihak === x} disabled={p.pihak < 1} onClick={() => setPihak(pihak === x ? null : x)}><b>{x === 'ganjil' ? t('Ganjil') : t('Genap')}</b><i>{p.pihak}</i></button>;
  return (
    <div className="mp-lempar" data-lempar-panel data-jalan={jalan || undefined}>
      {/* Cara melemparnya cukup ditulis di putaran pertama; sesudah itu hanya untuk pembaca layar. */}
      <p className={`mp-petunjuk ${s.ronde > 1 && p.jenis === 'aku' && !p.antre && !s.lagiDaya && !s.ekstra ? 'sr-only' : ''}`} aria-live="polite">{p.jenis !== 'aku' && <b>{t('Giliran {nama}', { nama: p.nama })}. </b>}{p.antre ? t("Antre di Syu'un: jawab soal atau lempar kembar.") : jalan ? t('Lepas!') : (s.lagiDaya ? t('Begadang Bahts: lempar sekali lagi!') : s.ekstra ? t('Dadu kembar, lempar lagi!') : t('Tahan, lalu lepas dadunya'))}</p>
      {p.antre ? !jalan && <button type="button" className="mp-btn mp-jawab-antre" data-tanya onClick={onSoal}>{t('Jawab soal dulu')}</button> : <div className="pihak">{pilih('ganjil')}{pilih('genap')}</div>}
      <button type="button" className="mp-tombol-lempar" data-lempar aria-label={jalan ? t('Lepas dadunya') : t('Lempar dadu')}
        onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} if (jalan) lepas(); else { tekan.current = performance.now(); setJalan(true); } }}
        onPointerUp={() => { if (tekan.current && performance.now() - tekan.current > 260) lepas(); else tekan.current = 0; }} onContextMenu={e => e.preventDefault()}
        onClick={e => { if (e.detail === 0) { if (jalan) lepas(); else setJalan(true); } }}><i ref={isi} className="tenaga" aria-hidden="true"/><IkonPetak nama="dadu"/><b>{jalan ? t('Lepas') : t('Lempar')}</b></button>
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
      <div className="mt-3 rounded-[18px] px-4 py-3.5" style={{ background: 'var(--lunak)' }} data-jalan-menang>
        <h3 className="text-[15px] font-bold leading-snug">{t('Menang mendadak: kuasai satu sisi papan, atau tiga kawasan')}</h3>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm leading-tight">{M.SISI_PAPAN.map((b, n) => { const k = b.filter(i => s.milik[i]?.p === siapa).length; return <li key={n}><span className="flex justify-between gap-2"><span className="truncate">{t(petak[n * 6].nama)}–{t(petak[(n * 6 + 6) % 24].nama)}</span><b>{k}/{b.length}</b></span><span className="mp-bar mt-1 !h-1.5 !bg-[#ffffff]"><i style={{ width: `${k / b.length * 100}%`, background: k >= b.length - 1 ? 'var(--merah)' : undefined }}/></span></li>; })}</ul>
        <p className="mt-2 text-sm font-semibold">{t('Kawasan lengkap: {n} dari {m}', { n: Object.keys(M.KAWASAN).filter(k => M.lengkap(s, k, siapa)).length, m: M.KAWASAN_MENANG })}</p>
      </div>
      <div className="mt-4 grid gap-3">
        {Object.keys(M.KAWASAN).map(k => { const warna = WARNA_KAWASAN[k];
          const isi = M.PETAK.map((p, i) => i).filter(i => M.PETAK[i].kawasan === k), n = isi.filter(i => s.milik[i]?.p === siapa).length;
          return (
            <section key={k} className="overflow-hidden rounded-[18px] bg-[#ffffff]">
              <h3 className="flex items-center justify-between gap-2 px-4 pb-1 pt-3 text-[15px] font-extrabold"><i className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: warna }} aria-hidden="true"/><span className="min-w-0 flex-1">{t(namaKawasan(s.peta, k))}</span><span className="whitespace-nowrap">{n}/{isi.length}</span></h3>
              <ul className="px-4 pb-2">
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
      <div className="mp-bar mt-2.5"><i style={{ width: `${n / materi.soal.length * 100}%` }}/></div>
      {ulang.length > 0 && <><h3 className="mp-h mt-5 text-lg">{t('Akan muncul lagi')}</h3><ul className="mt-1 divide-y divide-[#05271a]/10">{ulang.map((q, i) => <li key={i} className="py-2 text-[15px] leading-snug"><Teks>{q.question}</Teks></li>)}</ul></>}
      {daftar.length > 0 && <><h3 className="mp-h mt-5 text-lg">{t('Kartu dari materimu')}</h3>
        <div className="mt-2 grid gap-2">{daftar.slice(0, 40).map((k, i) => (
          <details key={i} className="rounded-[18px] bg-[#ffffff] px-4 text-[15px] leading-snug">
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
        <li key={i} className="flex items-center gap-3 rounded-[18px] px-4 py-2.5" style={{ background: n ? '#fff' : 'var(--kuning)' }}>
          <b className="mp-h w-6 text-center text-2xl">{n + 1}</b><span className="mp-wajah mp-wajah-besar" style={{ '--w': warnaTim(p.rupa.kode) }}><Wajah p={p} dim={p.keluar}/></span>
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
  const angka = [[t('Uang di tangan'), `${le(p.uang)} LE`, rupiah(p.uang)], [t('Total kekayaan'), `${le(M.kekayaan(s, n))} LE`, t('urutan {n} dari {m}', { n: M.peringkat(s).indexOf(n) + 1, m: s.pemain.length })], [t('Jawaban benar'), `${persen}%`, t('{b} dari {j} soal', { b: p.benar, j: p.jawab })], [t('Kiriman tiap putaran'), `${le(M.kiriman(s, n))} LE`, t('saat lewat Mulai')]], ahli = M.karakter(p.keahlian), daya = Math.min(M.DAYA_PENUH, p.daya || 0);
  return (
    <div data-lembar="tokoh" data-tokoh-info={n}>
      <div className="mp-kartu-tokoh" style={{ '--w': warnaTim(p.rupa.kode), color: tintaDi(warnaTim(p.rupa.kode)) }}><Potret p={p} pose={p.keluar ? 'sedih' : 'biasa'}/>
        <div className="min-w-0 flex-1"><h2 className="mp-h truncate text-[26px] leading-tight">{p.nama}</h2><p className="text-[15px] font-bold leading-snug">{asal?.lengkap}</p>
          <p className="mt-1.5 text-[15px] leading-snug">{p.keluar ? t('Sudah keluar dari permainan.') : p.antre ? t("Lagi antre di Syu'un.") : t('Sekarang di {tempat}.', { tempat: t(petak[p.pos].nama) })}</p></div></div>
      <dl className="mt-3 grid grid-cols-2 gap-2">{angka.map(([k, v, x]) => <div key={k} className="mp-angka"><dt>{k}</dt><dd className="mp-h">{v}</dd><dd>{x}</dd></div>)}</dl>
      {ahli && <><h3 className="mp-h mt-4 flex items-baseline justify-between gap-3 text-lg">{t('Kekuatan karakter')}<span className="text-sm">{daya >= M.DAYA_PENUH ? t('Siap dipakai!') : t('{n} jawaban benar lagi', { n: M.DAYA_PENUH - daya })}</span></h3><div className="mt-1.5 grid gap-2">{M.kekuatanDari(p).map(k => <KartuKekuatan key={k} kode={k}/>)}</div></>}
      {ahli && <section className="mt-3 rounded-[18px] px-4 py-3.5" style={{ background: 'var(--lunak)' }}><div className="flex items-center gap-3"><IkonPetak nama={ahli.gambar} className="h-11 w-11 shrink-0"/><p className="min-w-0 flex-1 text-[15px] leading-snug"><b className="block">{t(M.namaKarakter(p.keahlian, p.rupa?.putri ?? p.putri))}, Lv {p.lv || 1}</b>{t(ahli.ket)}</p><LencanaKelas p={p} className="besar"/></div><BatangStat karakter={p}/></section>}
      <h3 className="mp-h mt-4 text-lg">{t('Bekal')}</h3><DaftarBekal p={p}/>
      <h3 className="mp-h mt-4 text-lg">{t('Rumah belajar')} ({rumah.length})</h3>
      {rumah.length ? <ul className="mt-1.5 grid gap-1.5">{rumah.map(([i, m]) => <li key={i} className="flex items-center gap-2.5 rounded-[16px] bg-[#ffffff] px-4 py-2 text-[15px] leading-tight"><IkonPetak nama={petak[i].gambar} className="h-8 w-8 shrink-0"/><b className="min-w-0 flex-1">{t(petak[i].nama)}</b><span className="text-right text-sm font-semibold">{t('{l}, dibayar {b} LE', { l: namaLantai(m.lantai), b: le(M.biayaMampir(s, +i)) })}</span></li>)}</ul>
        : <p className="mt-1 text-[15px]">{t('Belum punya rumah belajar.')}</p>}
    </div>
  );
};

const ISI_MENU = [['rumah', 'rumah', () => t('Rumahku')], ['ilmu', 'kitab', () => t('Ilmuku')], ['peringkat', 'piala', () => t('Peringkat')]];
export const LembarMenu = ({ atur, setAtur, onBuka, onAturan, onKeluar, onZum }) => (
  <div data-lembar="menu">
    <Judul>{t('Menu')}</Judul>
    <div className="mt-3.5 grid grid-cols-3 gap-2">{ISI_MENU.map(([k, ikon, nama]) => <button key={k} type="button" className="mp-btn polos !flex-col !gap-1.5 !rounded-[20px] !px-2 !py-3" data-buka={k} onClick={() => onBuka(k)}><IkonPetak nama={ikon} className="h-8 w-8"/>{nama()}</button>)}</div>
    <div className="mt-2 grid grid-cols-2 gap-2">
      <button type="button" className="mp-btn polos !justify-start" aria-pressed={!atur.bisu} onClick={() => setAtur({ bisu: !atur.bisu })}><IkonPetak nama={atur.bisu ? 'bisu' : 'suara'} className="h-6 w-6"/>{atur.bisu ? t('Suara mati') : t('Suara nyala')}</button>
      <button type="button" className="mp-btn polos !justify-start" data-musik aria-pressed={!!atur.musik} onClick={() => setAtur({ musik: !atur.musik })}><IkonPetak nama={atur.musik ? 'musik' : 'senyap'} className="h-6 w-6"/>{atur.musik ? t('Musik nyala') : t('Musik mati')}</button>
      <button type="button" className="mp-btn polos !justify-start" data-seruan aria-pressed={atur.seruan !== false && !atur.bisu} disabled={!!atur.bisu} onClick={() => setAtur({ seruan: atur.seruan === false })}><IkonPetak nama={atur.seruan === false || atur.bisu ? 'bisu' : 'toa'} className="h-6 w-6"/>{atur.seruan === false || atur.bisu ? t('Seruan Mesir mati') : t('Seruan Mesir nyala')}</button>
      <button type="button" className="mp-btn polos !justify-start" data-lihat-aturan onClick={onAturan}><IkonPetak nama="kartu" className="h-6 w-6"/>{t('Cara main')}</button>
      <div className="col-span-2 flex items-center justify-between gap-1 rounded-full pl-5" style={{ background: 'var(--lunak)' }} role="group" aria-label={t('Zoom papan')}><b className="text-[15px]">{t('Papan')}</b><span className="flex">
        <button type="button" className="mp-bulat !h-12 !w-12 !bg-transparent !text-inherit" data-zoom="jauh" aria-label={t('Perkecil papan')} onClick={() => onZum(1 / 1.3)}><IkonPetak nama="kurang"/></button>
        <button type="button" className="mp-bulat !h-12 !w-12 !bg-transparent !text-inherit" data-zoom="dekat" aria-label={t('Perbesar papan')} onClick={() => onZum(1.3)}><IkonPetak nama="tambah"/></button></span></div>
    </div>
    <button type="button" className="mp-btn hijau mt-2 w-full" data-keluar onClick={onKeluar}>{t('Simpan dan keluar')}</button>
    <p className="mt-3 text-[14px] leading-snug" style={{ color: 'var(--redup)' }}>{t('Permainannya tersimpan di perangkat ini dan bisa dilanjutkan nanti.')}</p>
  </div>
);
