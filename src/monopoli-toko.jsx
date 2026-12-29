/* Toko Talqeeh Boardgame: membuka karakter, kekuatan, barang, andalan, dan dadu dengan token Talqeeh. Harganya di monopoli-harga.js; saldo dan daftar
   milik akun dari server (api/_lib/game-toko.js), dan salinannya disimpan di `tabungan.beli` supaya tetap terbuka saat internetnya putus.
   Gayanya di monopoli-gaya.js (.mp-toko, .mp-tawar). */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import * as P from './monopoli-petualangan.js';
import { HARGA, dibeli, hargaToko } from './monopoli-harga.js';
import { DADU, gambarDadu, koleksiDadu } from './monopoli-isi-dadu.js';
import { LIONTIN, gambarLiontin, koleksiLiontin } from './monopoli-liontin.js';
import { Dada, IkonPetak } from './monopoli-art.jsx';
import { Lembar } from './monopoli-panggung.jsx';
import { le } from './monopoli-uang.js';

const panggil = async (isi) => {
  await window.whenSupabaseReady?.();
  const r = await window.authFetch('/api/login?action=game-toko', { method: 'POST', body: JSON.stringify(isi) });
  return r.json();
};
const sama = (a, b) => a.length === b.length && a.every(x => b.includes(x));

/* `akun`: kode member yang sedang masuk (null = tamu). `simpan(daftar)`: menyimpan daftar miliknya di tabungan. `aktif`: lobinya terbuka.
   Kembalian: status 'tamu' | 'muat' | 'siap' | 'tutup', `buka` (tokonya boleh ditampilkan), saldo, dan beli(jenis, kode). */
export const useToko = ({ akun, aktif, daftar = [], simpan }) => {
  const [x, setX] = useState({ status: akun ? 'muat' : 'tamu', saldo: null }), kini = useRef({}); kini.current = { akun, daftar, simpan };
  const muat = async () => {
    const d = await panggil({ op: 'lihat' }).catch(() => null);
    if (!kini.current.akun) return;
    if (d?.ok && d.akun === kini.current.akun) { if (!sama(d.punya, kini.current.daftar)) kini.current.simpan(d.punya); setX({ status: 'siap', saldo: d.saldo }); } else setX(a => (a.status === 'siap' ? a : { status: 'tutup', saldo: null }));
  };
  useEffect(() => {
    if (!akun) { setX({ status: 'tamu', saldo: null }); return; } if (!aktif) return;
    muat(); window.addEventListener('talqeeh:ai-status-changed', muat); return () => window.removeEventListener('talqeeh:ai-status-changed', muat);
  }, [akun, aktif]);
  // Kembalian: null = berhasil, atau alasan gagalnya.
  const beli = async (jenis, kode) => {
    const d = await panggil({ op: 'beli', jenis, kode, harga: hargaToko(jenis, kode) }).catch(() => null);
    if (d?.ok && d.akun === kini.current.akun) {
      if (!kini.current.daftar.includes(d.barang)) kini.current.simpan([...kini.current.daftar, d.barang]);
      setX({ status: 'siap', saldo: d.saldo }); if (!d.sudah) window.logFunnel?.('arena', 'toko_beli'); return null;
    }
    muat(); return d?.status || 'jaringan';   // jawabannya mungkin hilang di jalan sesudah tokennya terpotong; daftar terbarunya diambil lagi
  };
  return { ...x, buka: x.status === 'siap' || x.status === 'tamu', beli };
};

/* ── Yang dijual ── */
const ISI = { kekuatan: M.KEKUATAN, barang: M.BARANG, liontin: LIONTIN, dadu: DADU }, KOLEKSI = { liontin: koleksiLiontin, dadu: koleksiDadu, kekuatan: M.koleksi };
const punya = (jenis, kode, tb) => (KOLEKSI[jenis] ? !!KOLEKSI[jenis](tb).find(x => x.kode === kode)?.buka : jenis === 'karakter' ? M.bukaKarakter(tb, kode).buka : P.punyaBarang(tb, kode));
const isiJual = (jenis, kode, putri) => (jenis === 'karakter' ? { nama: t(M.namaKarakter(kode, putri)), ket: t(M.KEAHLIAN[kode].ket), daya: M.KEKUATAN[M.KEAHLIAN[kode].daya] } : { nama: t(ISI[jenis][kode].nama), ket: t(ISI[jenis][kode].ket), gambar: ISI[jenis][kode].gambar || (jenis === 'dadu' ? gambarDadu : gambarLiontin)(kode) });
// Cara mendapatkannya tanpa token.
const gratisnya = (jenis, kode, tb) => {
  if (jenis === 'barang') { const a = P.asalBarang(kode); return t('Gratis: lolos {kota}, tahap {n}', { kota: t(P.WILAYAH[a.wilayah].nama), n: a.nomor }); }
  const x = jenis === 'karakter' ? M.bukaKarakter(tb, kode) : KOLEKSI[jenis](tb).find(k => k.kode === kode), n = x.target - x.n;
  return { benar: t('Gratis: jawab {n} soal benar lagi', { n }), main: t('Gratis: main {n} kali lagi', { n }), menang: t('Gratis: juara {n} kali lagi', { n }) }[x.apa];
};
export const HargaToken = ({ n }) => <span className="mp-token"><IkonPetak nama="token"/>{le(n)}<span className="sr-only"> {t('token')}</span></span>;
const Gambar = ({ jenis, kode, putri, gambar }) => (jenis === 'karakter' ? <span className="foto" data-tingkat={M.KEAHLIAN[kode].tingkat}><Dada p={{ keahlian: kode, putri, rupa: { putri } }}/></span> : <span className="benda"><IkonPetak nama={gambar}/></span>);

export const Toko = ({ toko, tabungan, putri, onTawar, onIsi, onMasuk }) => {
  const [jenis, setJenis] = useState('karakter');
  return (
    <div className="mp-toko" data-toko={toko.status}>
      <div className="bilah">
        <div className="tab" role="tablist" aria-label={t('Isi toko')}>{[['karakter', t('Karakter')], ['kekuatan', t('Kekuatan')], ['barang', t('Barang')], ['liontin', t('Andalan')], ['dadu', t('Dadu')]].map(([k, teks]) => <button key={k} type="button" role="tab" aria-selected={jenis === k} data-tab-toko={k} onClick={() => setJenis(k)}>{teks}</button>)}</div>
        {toko.status === 'tamu' ? <button type="button" className="mp-btn hijau kecil" data-masuk-akun onClick={onMasuk}>{t('Masuk akun')}</button>
          : <p className="saldo" data-saldo={toko.saldo}><IkonPetak nama="token"/><b>{le(toko.saldo || 0)}</b><button type="button" className="mp-btn hijau kecil" data-isi-token onClick={onIsi}>{t('Isi token')}</button></p>}
      </div>
      <div className="rak" role="tabpanel" data-jenis={jenis}>
        {Object.keys(HARGA[jenis]).map(k => { const x = isiJual(jenis, k, putri), ada = punya(jenis, k, tabungan); return (
          <button key={k} type="button" data-jual={k} data-punya={ada || undefined} disabled={ada} onClick={() => onTawar({ jenis, kode: k })}>
            <Gambar jenis={jenis} kode={k} putri={putri} gambar={x.gambar}/>
            <span className="isi"><b>{x.nama}</b><small>{x.daya ? t(x.daya.nama) : x.ket}</small></span>
            {ada ? <span className="ada"><IkonPetak nama="centang"/>{t('Punyamu')}</span> : <HargaToken n={hargaToko(jenis, k)}/>}
          </button>); })}
      </div>
      <p className="kaki">{t('Semuanya juga terbuka gratis dari belajar dan petualangan. Token cuma jalan pintasnya.')}</p>
    </div>
  );
};

/* ── Memastikan pembelian ── Harga, saldo, sisanya, dan jalan gratisnya ditulis sebelum tombol belinya. */
const GAGAL = () => ({ no_tokens: t('Tokenmu tidak cukup.'), harga_beda: t('Harganya baru saja berubah. Muat ulang halamannya dulu.'), no_member: t('Akunmu belum aktif.'), rate_limited: t('Terlalu sering. Tunggu beberapa menit.') });
export const Tawaran = ({ jenis, kode, toko, tabungan, putri, onPakai, onTutup, onIsi, onMasuk }) => {
  const [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState(''), [jadi, setJadi] = useState(false), harga = hargaToko(jenis, kode), x = isiJual(jenis, kode, putri), sisa = (toko.saldo || 0) - harga, tamu = toko.status === 'tamu';
  // Terbuka sendiri selagi layarnya tampil: jawaban servernya sempat hilang, tapi barangnya ternyata sudah tercatat.
  const milik = jadi || dibeli(tabungan, jenis, kode);
  const beli = async () => { if (sibuk) return; setSibuk(true); setGalat(''); const e = await toko.beli(jenis, kode); setSibuk(false); if (!e) setJadi(true); else setGalat(GAGAL()[e] || t('Pembeliannya belum bisa dipastikan. Cek saldomu, lalu coba lagi. Barang yang sama tidak akan terpotong dua kali.')); };
  return (
    <Lembar jenis="tawar" label={x.nama} onTutup={sibuk ? undefined : onTutup}>
      <div className="mp-tawar" data-tawar={`${jenis}:${kode}`} data-jadi={milik || undefined}>
        <Gambar jenis={jenis} kode={kode} putri={putri} gambar={x.gambar}/>
        <div className="data">
          <h2>{milik ? t('{nama} jadi milikmu!', { nama: x.nama }) : x.nama}</h2>
          <p>{x.ket}{x.daya && <> <b>{t(x.daya.nama)}:</b> {t(x.daya.ket)}</>}{jenis === 'kekuatan' && <> {t('Dipasang di Karakterku.')}</>}</p>
          {milik ? <div className="tombol"><button type="button" className="mp-btn hijau" data-pakai-beli onClick={onPakai}>{t('Pakai sekarang')}</button><button type="button" className="mp-btn polos" data-tutup onClick={onTutup}>{t('Nanti')}</button></div> : <>
            <dl><div><dt>{t('Harganya')}</dt><dd><HargaToken n={harga}/></dd></div>{!tamu && <><div><dt>{t('Saldomu')}</dt><dd>{le(toko.saldo || 0)}</dd></div><div data-kurang={sisa < 0 || undefined}><dt>{sisa < 0 ? t('Kurangnya') : t('Sisanya')}</dt><dd>{le(Math.abs(sisa))}</dd></div></>}</dl>
            {galat ? <p className="galat" role="alert">{galat}</p> : <p className="gratis"><IkonPetak nama="buku"/>{gratisnya(jenis, kode, tabungan)}</p>}
            <div className="tombol">
              {tamu ? <button type="button" className="mp-btn hijau" data-masuk-akun onClick={onMasuk}>{t('Masuk dulu buat beli')}</button> : sisa < 0 ? <button type="button" className="mp-btn" data-isi-token onClick={onIsi}>{t('Isi token')}</button>
                : <button type="button" className="mp-btn hijau" data-beli disabled={sibuk} onClick={beli}>{sibuk ? t('Sebentar…') : t('Beli, {n} token', { n: le(harga) })}</button>}
              <button type="button" className="mp-btn polos" data-tutup disabled={sibuk} onClick={onTutup}>{t('Batal')}</button>
            </div>
            <small>{t('Tokennya sama dengan yang dipakai fitur AI Talqeeh. Yang sudah dibeli tidak bisa dikembalikan jadi token.')}</small>
          </>}
        </div>
      </div>
    </Lembar>
  );
};
