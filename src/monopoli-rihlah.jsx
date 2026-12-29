/* Layar mode petualangan Talqeeh Boardgame: peta perjalanan di lobi, daftar misi selama main, dan hasil tahapnya. Aturan dan
   kemajuannya di monopoli-petualangan.js, gayanya di monopoli-gaya.js (.mp-rihlah dan sesudahnya). */
import React, { useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import * as P from './monopoli-petualangan.js';
import { PETA } from './monopoli-peta.js';
import { VERSI } from './monopoli-lembar.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { le } from './monopoli-uang.js';
import { ButirHarian, useSebentar } from './monopoli-harian.jsx';

export const namaMisi = ({ jenis, target }) => ({
  benar: () => t('Jawab {n} soal dengan benar', { n: target }), deret: () => t('{n} kali benar berturut-turut', { n: target }), tepat: () => t('Minimal {n}% jawabanmu benar', { n: target }),
  juara: () => t('Menangkan permainannya'), tempat: () => t('Punya {n} tempat sekaligus', { n: target }), tinggi: () => (target >= M.MARKAZ ? t('Dirikan satu markaz') : t('Bangun rumah {n} lantai', { n: target })),
  kaya: () => t('Kekayaan tembus {n} LE', { n: le(target) }), rebut: () => t('Ambil alih satu rumah lawan'), panen: () => t('Panen Pohon Talqeeh sekali'), daya: () => t('Pakai kekuatanmu {n} kali', { n: target }),
}[jenis]());
const kemajuan = (m, usai) => (m.selesai ? t('Tercapai') : m.jenis === 'juara' && usai ? t('Belum') : m.jenis === 'juara' ? t('Dinilai di akhir') : m.jenis === 'tepat' ? `${m.n}%` : m.jenis === 'kaya' ? t('{n}/{m} rb', { n: Math.floor(m.n / 1000), m: m.target / 1000 }) : `${m.n}/${m.target}`);
const ubahMisi = (x) => x.misi.map(([jenis, target = 1]) => ({ jenis, target }));
export const Bintang = ({ n }) => <span className="mp-bintang" role="img" aria-label={t('{n} dari 3 bintang', { n })}>{[1, 2, 3].map(i => <i key={i} data-nyala={i <= n || undefined}/>)}</span>;

/* Tiga misi satu tahap. `misi`: [{ jenis, target, n?, selesai? }]. Yang pertama wajib. */
export const DaftarMisi = ({ misi, angka, usai }) => (
  <ol className="mp-misi">{misi.map((m, i) => <li key={i} data-misi={m.jenis} data-selesai={m.selesai || undefined}><i aria-hidden="true"/><span>{namaMisi(m)}{i === 0 && <em>{t('wajib')}</em>}</span>{angka ? <b>{kemajuan(m, usai)}</b> : m.selesai && <span className="sr-only">{t('Tercapai')}</span>}</li>)}</ol>
);
const Hadiah = ({ x, sudah, ganti }) => { const b = !ganti && x.hadiah.barang && M.BARANG[x.hadiah.barang]; return (
  <p className="hadiah" data-hadiah-tahap={x.hadiah.barang || 'poin'} data-sudah={sudah || undefined}><IkonPetak nama={b ? b.gambar : 'buku'}/><span><b>{b ? t(b.nama) : t('{n} poin ilmu', { n: ganti ? P.POIN_GANTI : x.hadiah.poin })}</b><small>{sudah ? t('Sudah kamu dapat') : ganti ? t('Bekalnya sudah kamu beli di toko') : b ? t(b.ket) : t('Buat menaikkan level karaktermu')}</small></span></p>); };

/* ── Peta perjalanan ── Lima tahap satu kota di atas gambar kotanya. Titik jalannya dalam persen bidang petanya. */
const TITIK = [[8, 66], [29, 34], [50, 64], [71, 30], [92, 58]];
const JALAN = TITIK.slice(1).map(([x, y], i) => { const [a, b] = TITIK[i], c = (a + x) / 2; return `M${a} ${b}C${c} ${b} ${c} ${y} ${x} ${y}`; });
export const PetaRihlah = ({ p, tabungan, awal, simpanan, onMulai, onBalik, Bulat, Skala }) => {
  const kini = P.berikutnya(tabungan) || P.TAHAP[P.TAHAP.length - 1], [id, setId] = useState(() => (P.tahapDari(awal) && P.terbuka(tabungan, awal) ? awal : kini.id)), x = P.tahapDari(id), w = P.WILAYAH[x.wilayah];
  const isi = P.TAHAP.filter(q => q.wilayah === x.wilayah), buka = P.terbuka(tabungan, id), lolos = P.lolos(tabungan, id), pernah = P.misiTahap(tabungan, id), bukaKota = (i) => P.terbuka(tabungan, `${P.WILAYAH[i].peta}-1`);
  const keKota = (i) => { const q = P.TAHAP.filter(y => y.wilayah === i); setId((q.find(y => !P.lolos(tabungan, y.id)) || q[q.length - 1]).id); };
  return (
    <div className="mp-rihlah" data-rihlah={id} style={{ '--alas': PETA[w.peta].latar, '--tua': PETA[w.peta].tua }}>
      <img key={w.peta} className="mp-latar" src={`/assets/monopoli/peta-${w.peta}.webp?v=${VERSI}`} alt="" width="1600" height="900"/>
      <Skala>
        <header className="atas"><Bulat ikon="balik" data-balik aria-label={t('Kembali')} onClick={onBalik}/><h2>{t('Petualangan')}</h2>
          <nav aria-label={t('Pilih kota')}>{P.WILAYAH.map((k, i) => <button key={k.peta} type="button" data-kota={k.peta} aria-pressed={i === x.wilayah} disabled={!bukaKota(i)} onClick={() => keKota(i)}>{!bukaKota(i) && <IkonPetak nama="gembok"/>}{t(k.nama)}</button>)}</nav>
          <span className="jumlah" data-bintang-total={P.jumlahBintang(tabungan)}><i aria-hidden="true"/>{P.jumlahBintang(tabungan)}/{P.TAHAP.length * 3}</span></header>
        <div className="jalan">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{['tepi', 'isi'].map(k => JALAN.map((d, i) => <path key={k + i} className={k} d={d} data-lewat={P.lolos(tabungan, isi[i].id) || undefined}/>))}</svg>
          {isi.map((q, i) => { const b = P.terbuka(tabungan, q.id), sudah = P.lolos(tabungan, q.id), ini = q.id === kini.id && !sudah; return (
            <button key={q.id} type="button" className="tahap" data-tahap-rihlah={q.id} data-lolos={sudah || undefined} data-kini={ini || undefined} data-tutup-tahap={!b || undefined} aria-pressed={q.id === id} aria-label={`${t('Tahap {n}', { n: q.nomor })}: ${t(q.nama)}${b ? '' : `, ${t('Terkunci')}`}`} style={{ left: `${TITIK[i][0]}%`, top: `${TITIK[i][1]}%`, '--w': warnaTim(p.rupa.kode) }} onClick={() => setId(q.id)}>
              {ini && <span className="aku"><Wajah p={p} muka="senang"/></span>}
              <span className="bulat">{b ? q.nomor : <IkonPetak nama="gembok"/>}</span>
              {sudah ? <Bintang n={P.bintang(tabungan, q.id)}/> : q.hadiah.barang && <span className="isi"><IkonPetak nama={M.BARANG[q.hadiah.barang].gambar}/></span>}
            </button>); })}
        </div>
        <section className="kartu" aria-live="polite">
          <h3><small>{t('Tahap {n}', { n: x.nomor })}</small>{t(x.nama)}</h3>
          <p className="cerita">{t(x.cerita)}</p>
          <DaftarMisi misi={ubahMisi(x).map((m, i) => ({ ...m, selesai: pernah[i] }))}/>
          <Hadiah x={x} sudah={lolos} ganti={P.bekalGanti(tabungan, id)}/>
          <div className="bawah"><span className="lawan" aria-label={t('Lawanmu')}>{x.lawan.map((k, i) => <Wajah key={i} p={{ keahlian: k, putri: i % 2 === 0, rupa: { putri: i % 2 === 0 } }}/>)}</span><small>{t('{n} putaran', { n: x.ronde })}</small>
            <button type="button" className="mp-utama" data-berangkat disabled={!buka} onClick={() => onMulai(id)}>{!buka ? t('Terkunci') : lolos ? t('Main lagi') : t('Berangkat')}</button></div>
          {simpanan && buka && <p className="catatan">{t('Permainan yang belum selesai akan diganti.')}</p>}
        </section>
        <section className="rak" data-bekal-rihlah={P.bekalTerkumpul(tabungan)}>
          <p><b>{P.bekalTerkumpul(tabungan)}/{P.BEKAL_RIHLAH.length}</b>{P.tamat(tabungan) ? t('Kamu sudah jadi Rahhalah!') : t('Kumpulkan semua bekalnya, jadi Rahhalah')}</p>
          <div>{P.BEKAL_RIHLAH.map(b => { const punya = P.lolos(tabungan, b.tahap), a = P.tahapDari(b.tahap); return <button key={b.kode} type="button" data-bekal-rak={b.kode} data-punya={punya || undefined} aria-pressed={b.tahap === id} aria-label={`${t(M.BARANG[b.kode].nama)}, ${punya ? t('Sudah kamu dapat') : t('{kota}, tahap {n}', { kota: t(P.WILAYAH[a.wilayah].nama), n: a.nomor })}`} onClick={() => setId(b.tahap)}><IkonPetak nama={M.BARANG[b.kode].gambar}/></button>; })}</div>
        </section>
      </Skala>
    </div>
  );
};

/* Tombol petualangan di lobi: tahap yang menunggu dan berapa bekal yang sudah terkumpul. */
export const TombolRihlah = ({ tabungan, onBuka }) => { const x = P.berikutnya(tabungan), n = P.bekalTerkumpul(tabungan), m = P.BEKAL_RIHLAH.length; return (
  <button type="button" className="rihlah" data-buka-rihlah onClick={onBuka}><IkonPetak nama="kompas"/><span><b>{t('Petualangan')}</b><small>{x ? `${t(P.WILAYAH[x.wilayah].nama)}: ${t(x.nama)}` : t('Semua tahap sudah lolos')}</small></span><em aria-label={t('{n} dari {m} bekal terkumpul', { n, m })}><IkonPetak nama="ransel"/>{n}/{m}</em></button>
); };

/* ── Selama main ── Misi yang baru selesai lewat sebentar di atas papan. */
export const KabarMisi = ({ m, onSelesai }) => { useSebentar(onSelesai); return <p className="mp-kabar-misi" role="status" data-kabar-misi={m.jenis}><i aria-hidden="true"/><span><small>{t('Misi selesai')}</small>{namaMisi(m)}</span></p>; };
export const LembarMisi = ({ s }) => { const x = P.tahapDari(s.rihlah.id); return <div className="mp-isi mp-lembar-misi" data-lembar="misi"><p>{t(x.cerita)}</p><DaftarMisi misi={P.misiKini(s)} angka/><Hadiah x={x} ganti={s.rihlah.ganti}/></div>; };

/* ── Sesudah main ── `h`: hasil P.tutupTahap. Bekal baru diperlihatkan dulu, baru rinciannya. */
export const DapatBekal = ({ h, onLanjut }) => { const b = M.BARANG[h.barang]; return (
  <button type="button" className="mp-dapat" data-dapat={h.barang} onClick={onLanjut}>
    <span className="sinar" aria-hidden="true"/><span className="benda"><IkonPetak nama={b.gambar}/></span>
    <b>{t(b.nama)}</b><span className="ket">{t(b.ket)}</span><span className="info">{h.tamat ? t('Delapan bekal lengkap. Sekarang kamu Rahhalah!') : t('Bekal baru, bisa dibawa di semua mode.')}</span><em>{t('Lanjut')}</em>
  </button>
); };
export const HasilRihlah = ({ h, harian, s, poin, dibuka = [], onLanjut, onUlang, onPeta, onSyahadah }) => {
  const x = P.tahapDari(h.id), aku = s.pemain[0], urutan = M.peringkat(s).indexOf(0) + 1;
  return (
    <section className="hasil mp-hasil-rihlah" data-hasil-rihlah={h.id} data-lolos={h.lolos || undefined} data-padat={dibuka.length > 0 || undefined}>
      <small className="tahap-ke">{t(P.WILAYAH[x.wilayah].nama)}, {t('Tahap {n}', { n: x.nomor })}</small>
      <h1 data-panjang={x.nama.length > 14 || undefined}>{h.lolos ? t('{nama}: lolos!', { nama: t(x.nama) }) : t('Belum lolos')}</h1>
      {!h.lolos && <p className="sub">{t('Selesaikan misi wajibnya buat membuka tahap berikutnya. Bintang yang sudah dapat tetap tersimpan.')}</p>}
      <DaftarMisi misi={h.misi} angka usai/>
      <dl><div><dt>{t('Soal benar')}</dt><dd>{aku.benar}/{aku.jawab}</dd></div>{!harian && <div><dt>{t('Urutan')}</dt><dd>{urutan}/{s.pemain.length}</dd></div>}<div data-poin-baru={poin}><dt>{t('Poin ilmu')}</dt><dd>+{poin}</dd></div>{harian && <ButirHarian h={harian}/>}</dl>
      {dibuka.length > 0 && <p className="baru"><IkonPetak nama="sendiri"/><span>{t('Baru terbuka!')} <b>{dibuka.join(', ')}</b></span></p>}
      <div className="pilihan">{h.lolos && h.lanjut ? <button type="button" className="mp-utama" data-tahap-lanjut onClick={() => onLanjut(h.lanjut)}>{t('Tahap berikutnya')}</button> : h.lolos ? <button type="button" className="mp-utama" data-ke-peta onClick={onPeta}>{t('Lihat petanya')}</button> : <button type="button" className="mp-utama" data-ulang-tahap onClick={onUlang}>{t('Coba lagi')}</button>}
        <button type="button" className="mp-lagi" data-lihat-syahadah onClick={onSyahadah}>{t('Lihat syahadah')}</button>{!(h.lolos && !h.lanjut) && <button type="button" className="mp-lagi" data-ke-peta onClick={onPeta}>{t('Peta')}</button>}</div>
    </section>
  );
};
