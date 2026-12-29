/* Tampilan selama bermain di Talqeeh Boardgame: pemain di kiri, putaran, bab, Pohon Talqeeh, dan menu di kanan atas, tombol Lempar yang sekaligus
   meteran tenaganya. Lembar menunya di monopoli-menu.jsx, gayanya di monopoli-gaya.js. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { GambarPohon, IkonPetak, Logo, Wajah, namaKarakter } from './monopoli-art.jsx';
import { pisahNama } from './monopoli-lembar.js';
import { EMOT } from './monopoli-semarak.jsx';
import { DeretPegangan } from './monopoli-liontin.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { le } from './monopoli-uang.js';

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
export const PanelPemain = ({ s, awas = [], ucap = {}, rasa = {}, putus, onTokoh, onEmot }) => {   // ucap: { nomor pemain: { teks, muka } }, rasa: { nomor pemain: ekspresi }, putus(i): HP-nya sedang tidak tersambung
  const urut = M.peringkat(s), dasar = s.pemain.map(p => (p.keahlian === 'sendiri' ? null : pisahNama(namaKarakter(p))[0])), kembar = (i) => !!dasar[i] && dasar.some((n, k) => k !== i && n === dasar[i]);
  const kartu = (x, i) => {
    const n = urut.indexOf(i) + 1, u = ucap[i], lepas = !x.keluar && !!putus?.(i), muka = u?.muka || rasa[i] || (x.keluar ? 'sedih' : x.antre ? 'kesal' : 'biasa');
    return (
      <div key={i} className="mp-panel" data-giliran={i === s.giliran || undefined} style={{ '--w': warnaTim(x.rupa.kode), opacity: x.keluar || lepas ? 0.55 : 1 }} data-putus={lepas || undefined}>
        {u && <span key={u.chat || u.teks} className="mp-ucap" data-ucap-chat={u.chat} role="status"><span className="muka"><Wajah p={x} muka={u.muka}/></span><span className="kata" dir="auto">{u.teks}</span></span>}{awas.some(a => a.siapa === i) && <i className="mp-awas" title={t('Tinggal satu tempat lagi menang')}>!</i>}
        <button type="button" data-pemain={i} data-lihat-tokoh={i} aria-label={`${t('Info {nama}', { nama: x.nama })}. ${t('Uang')} ${le(x.uang)} LE, ${t('Total')} ${le(M.kekayaan(s, i))} LE, ${t('Urutan {n}', { n })}`} onClick={() => onTokoh(i)}>
          <span className="bingkai"><span><Wajah key={muka} p={x} dim={x.keluar} muka={muka} bahu={kembar(i)}/></span></span><span className="foto"><i className="urut" data-urutan={n}>{n}</i></span>
          <span className="isi"><b className="nama">{x.nama}</b><b className="uang" data-uang={i ? undefined : ''}>{x.keluar ? t('Keluar') : <><Uang n={x.uang}/><small>LE</small></>}</b>{!x.keluar && <span className="bekal">{lepas ? <span className="total">{t('Terputus')}</span> : <><Daya p={x}/><span className="total">{t('total {n} LE', { n: le(M.kekayaan(s, i)) })}</span></>}</span>}</span>
        </button>
        {!i && !x.keluar && onEmot && <DeretPegangan p={x} onBuka={() => onTokoh(0, 'bekal')}/>}
        {!i && !x.keluar && onEmot && <Emot p={x} onKirim={onEmot}/>}
      </div>
    );
  };
  return <><div className="mp-lawan">{s.pemain.map((x, i) => i > 0 && kartu(x, i))}</div><div className="mp-aku">{kartu(s.pemain[0], 0)}</div></>;
};

/* ── Pilih giliran ── Kartu tertutup di tengah papan; nomor di baliknya urutan jalan. Nomornya sudah diacak sebelum dipilih. */
// `nomorku`: urutannya sudah diundi untuk semua HP (main online), jadi kartu mana pun yang diketuk berisi nomor itu.
export const PilihGiliran = ({ s, bisu, onPilih, bunyi, nomorku }) => {
  const n = s.pemain.length, [nomor, setNomor] = useState(() => Array.from({ length: n }, (_, i) => i).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])), [pilih, setPilih] = useState(-1);
  const buka = (k) => { if (nomorku != null) setNomor(a => { const b = [...a], j = b.indexOf(nomorku); [b[k], b[j]] = [b[j], b[k]]; return b; }); setPilih(k); };
  useEffect(() => { if (nomorku == null || pilih >= 0) return; const id = setTimeout(() => buka(0), 7000); return () => clearTimeout(id); }, [pilih]);   // yang lain menunggu
  const urutan = pilih < 0 ? null : M.urutanJalan(n, nomor[pilih]), siapa = (k) => s.pemain[urutan.indexOf(nomor[k])];
  useEffect(() => { if (pilih < 0) return; bunyi('giliran', bisu); const id = setTimeout(() => onPilih(nomor[pilih]), 2300); return () => clearTimeout(id); }, [pilih]);
  const awal = urutan && s.pemain[urutan.indexOf(0)];
  return (
    <div className="mp-giliran" data-pilih-giliran>
      <div className="pita" aria-live="polite"><b>{!awal ? t('Pilih satu kartu') : awal.jenis === 'aku' ? t('Kamu jalan duluan!') : t('{nama} jalan duluan.', { nama: awal.nama })}</b><span>{awal ? t('Nomor di kartu itu urutan jalannya.') : t('Isinya urutan jalanmu.')}</span></div>
      <div className="kartu">{nomor.map((x, k) => (
        <button key={k} type="button" data-kartu-giliran={k} data-buka={pilih >= 0 || undefined} data-punyaku={pilih === k || undefined} disabled={pilih >= 0} aria-label={pilih < 0 ? t('Kartu {n}', { n: k + 1 }) : t('{nama}, urutan {n}', { nama: siapa(k).nama, n: x + 1 })} onClick={() => buka(k)} style={{ animationDelay: `${k * 90}ms` }}>
          <span className="balik"><span className="belakang"><Logo/></span><span className="depan">{urutan && <><b>{x + 1}</b><span className="wajah" style={{ '--w': warnaTim(siapa(k).rupa.kode) }}><Wajah p={siapa(k)}/></span><i>{siapa(k).nama}</i></>}</span></span>
        </button>))}</div>
    </div>
  );
};

/* ── Kendali di kanan atas ── `bab`: [bab ke berapa, jumlahnya], kosong kalau materinya tidak punya bacaan. `misi`: [yang selesai, jumlahnya], hanya di petualangan. `children`: tombol lain. */
export const Pelat = ({ s, bab, misi, menu, onPohon, onBab, onMisi, children }) => {
  const n = M.tahapPohon(s), musim = M.musimImtihan(s);
  return (
    <div className="mp-kendali" data-musim={musim || undefined}>
      <div><p>{musim && <strong>{t('Biaya 2x')}</strong>}{t('Putaran')}<b>{s.ronde}/{s.rondeMaks}</b><i aria-hidden="true"><u style={{ width: `${s.ronde / s.rondeMaks * 100}%` }}/></i></p>{menu}</div>
      <div>{bab && <button type="button" className="pil" data-buka-bab onClick={onBab} aria-label={t('Baca lagi bab {n} dari {m}', { n: bab[0], m: bab[1] })}><IkonPetak nama="kitab"/>{t('Bab')} {bab[0]}/{bab[1]}</button>}
        <button type="button" className="pil" data-pohon={n} onClick={onPohon} aria-label={t('Pohon Talqeeh, tahap {n} dari {m}', { n, m: M.TAHAP_BUAH })}><GambarPohon key={n} tahap={n} className="mp-loncat"/>{n}/{M.TAHAP_BUAH}</button></div>
      <div>{misi && <button type="button" className="pil" data-buka-misi={misi[0]} onClick={onMisi} aria-label={t('Misi, {n} dari {m} selesai', { n: misi[0], m: misi[1] })}><IkonPetak nama="bintang"/>{misi[0]}/{misi[1]}</button>}{children}</div>
    </div>
  );
};
export const Bulat = ({ children, ...x }) => <button type="button" className="mp-bulat" {...x}>{children}</button>;

/* ── Tombol Lempar ──
   Ditahan lalu dilepas, atau diketuk dua kali. Kuningnya cuma tenaga: pelan, sedang, kencang. Angka dadunya acak (tenagaAcak di
   monopoli.js), jadi tidak ada angka yang ditulis di sini. */
export const Lempar = ({ s, onLempar, onSoal, onTebus, onKocok }) => {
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
      <p className={`mp-petunjuk ${s.ronde > 1 && p.jenis === 'aku' && !p.antre && !s.lagiDaya && !s.ekstra ? 'sr-only' : ''}`} aria-live="polite">{p.jenis !== 'aku' && <b>{t('Giliran {nama}', { nama: p.nama })}. </b>}{p.antre ? t("Ditahan di Syu'un. Jawab soal, bayar, atau lempar kembar.") : jalan ? t('Lepas!') : (s.lagiDaya ? t('Begadang Bahts: lempar sekali lagi!') : s.ekstra ? t('Dadu kembar, lempar lagi!') : t('Tahan, lalu lepas dadunya'))}</p>
      {p.antre ? !jalan && <div className="pihak"><button type="button" className="mp-pihak bebas" data-tanya onClick={onSoal}><b>{t('Jawab soal')}</b><IkonPetak nama="kitab"/></button><button type="button" className="mp-pihak bebas" data-tebus disabled={!M.bisaTebus(s)} onClick={onTebus}><b>{t('Bayar {n} LE', { n: le(M.biayaTebus(s)) })}</b><IkonPetak nama="uang"/></button></div> : <div className="pihak">{pilih('ganjil')}{pilih('genap')}</div>}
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
          <span>{!x.kawasan ? '\u00a0' : !m ? `${le(x.harga)} LE` : bidik.aksi === 'tramco' ? (m.p === s.giliran ? t('punyamu') : t('bayar {n} LE', { n: le(M.biayaMampir(s, i)) })) : bidik.aksi === 'tukang' ? t('jadi {l}', { l: namaLantai(m.lantai + 1) }) : bidik.aksi === 'bangun' ? `${le(M.hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1))} LE` : namaLantai(m.lantai)}</span>
        </button>); })}
    </div>
  );
};
