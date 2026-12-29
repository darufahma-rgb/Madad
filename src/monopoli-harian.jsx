/* Layar misi harian Talqeeh Boardgame: tombol dan lembarnya di lobi, kabar selama main, dan ringkasannya di layar juara. Aturannya di
   monopoli-harian.js, gayanya di monopoli-gaya.js (.mp-harian dan sesudahnya). */
import React, { useEffect } from 'react';
import { t } from './i18n.js';
import * as H from './monopoli-harian.js';
import { IkonPetak } from './monopoli-art.jsx';

export const namaMisi = ({ jenis, target }) => ({
  benar: () => t('Jawab {n} soal dengan benar', { n: target }), deret: () => t('{n} kali benar berturut-turut', { n: target }), daya: () => t('Pakai kekuatanmu {n} kali', { n: target }),
  bangun: () => t('Bangun atau tambah lantai {n} kali', { n: target }), selesai: () => t('Selesaikan satu permainan'), utang: () => t('Betulkan {n} soal yang dulu salah', { n: target }),
}[jenis]());
const poin = (n) => t('+{n} poin ilmu', { n });

/* Tombol di lobi, di bawah nama pemain. `t0`: tabungan yang misinya sudah untuk hari ini (H.segar). */
export const TombolHarian = ({ t0, hari, onBuka }) => {
  const n = H.misiKini(t0).filter(m => m.selesai).length, deret = H.deretKini(t0, hari), sudah = H.sudahHariIni(t0, hari);
  return (
    <button type="button" className="mp-harian-tombol" data-lobi-buka="harian" data-nyala={sudah || undefined} aria-label={`${t('Misi hari ini')}, ${t('{n} dari {m} selesai', { n, m: 3 })}`} onClick={onBuka}>
      <IkonPetak nama="fanus"/><span><b>{t('Misi hari ini')}</b><small>{deret ? t('Istiqamah {n} hari', { n: deret }) : t('Nyalakan lampu pertamamu')}</small></span><em>{n}/3</em>
    </button>
  );
};

const pesan = (t0, hari) => (H.sudahHariIni(t0, hari) ? t('Hari ini sudah tercatat. Lanjut lagi besok.')
  : H.dimaafkan(t0, hari) ? t('Kemarin bolong, tidak apa-apa. Satu misi hari ini, hitungannya lanjut.')
    : H.deretKini(t0, hari) ? t('Selesaikan satu misi supaya lampu berikutnya menyala.') : t('Selesaikan satu misi, lampu pertamamu menyala.'));

/* Lembar di lobi. `utang`: H.daftarUtang. `onMateri(id)`: memakai materi yang masih punya soal salah. */
export const LembarHarian = ({ t0, hari, utang, materi, onMateri }) => {
  const misi = H.misiKini(t0), deret = H.deretKini(t0, hari), semua = misi.every(m => m.selesai), di = utang.find(x => x.id === materi.id) || utang[0];
  return (
    <div className="mp-harian">
      <section>
        <ol className="misi">{misi.map((m, i) => (
          <li key={i} data-misi-harian={m.jenis} data-selesai={m.selesai || undefined}><i aria-hidden="true"/>
            <span className="nama"><b>{namaMisi(m)}</b>{m.jenis === 'utang' && di && !m.selesai ? <small>{t('Ada {n} di {judul}', { n: di.n, judul: di.judul })}</small> : <span className="batang" aria-hidden="true"><u style={{ width: `${m.n / m.target * 100}%` }}/></span>}</span>
            <span className="nilai"><b>{m.selesai ? t('Tercapai') : `${m.n}/${m.target}`}</b><small>+{H.POIN_MISI}</small></span></li>))}</ol>
        <p className="lengkap" data-selesai={semua || undefined}>{semua ? t('Tiga-tiganya selesai. Misi baru datang besok.') : t('Selesaikan ketiganya, dapat +{n} poin ilmu lagi.', { n: H.POIN_LENGKAP })}</p>
      </section>
      <div><section className="istiqamah" data-deret={deret}>
        <h3>{deret ? t('Istiqamah {n} hari', { n: deret }) : t('Istiqamah')}</h3>
        <p>{pesan(t0, hari)}</p>
        <ol className="lampu">{H.lampu(t0, hari).map(x => <li key={x.hari} data-nyala={x.nyala || undefined} data-kini={x.kini || undefined} aria-label={`${t('Hari ke-{n}', { n: x.hari })}, ${poin(x.poin)}`}><IkonPetak nama="fanus"/><b>+{x.poin}</b></li>)}</ol>
        <small>{t('Bolong sehari dimaafkan. Poin yang sudah didapat tidak pernah hilang.')}</small>
      </section>
        {di && di.id !== materi.id && !misi[2].selesai && misi[2].jenis === 'utang' && <button type="button" className="mp-btn polos kecil" data-materi-utang={di.id} onClick={() => onMateri(di.id)}>{t('Main pakai {judul}', { judul: di.judul })}</button>}
      </div>
    </div>
  );
};

// Kabar yang tampil 2,6 detik. Kalau tertutup soal atau adegan sesudah sempat terbaca, tidak diulang lagi.
export const useSebentar = (onSelesai) => useEffect(() => { let usai = false; const awal = Date.now(), tutup = () => { if (!usai) { usai = true; onSelesai(); } }, id = setTimeout(tutup, 2600); return () => { clearTimeout(id); if (Date.now() - awal > 1100) tutup(); }; }, []);

/* Kabar sebentar di atas papan. `k`: satu kabar dari H.catatLangkah atau H.catatLunas. */
export const KabarHarian = ({ k, onSelesai }) => {
  useSebentar(onSelesai);
  const [atas, isi] = { misi: () => [t('Misi harian selesai'), namaMisi(k.misi)], lunas: () => [t('Dulu salah, sekarang benar'), t('Poinnya dobel')], lengkap: () => [t('Misi hari ini'), t('Tiga-tiganya selesai')], istiqamah: () => [t('Istiqamah'), t('Hari ke-{n}', { n: k.hari })] }[k.jenis]();
  return <p className="mp-kabar-misi" role="status" data-kabar-harian={k.jenis}>{k.jenis === 'istiqamah' ? <IkonPetak nama="fanus"/> : <i aria-hidden="true"/>}<span><small>{atas}</small>{isi}</span><b className="poin">+{k.poin}</b></p>;
};

// Satu butir di hasil akhir. `h`: { n: misi yang selesai hari ini, poin: dari misi selama permainan ini }.
export const ButirHarian = ({ h }) => <div data-harian={h.n}><dt>{t('Misi')}</dt><dd>{h.n}/3{h.poin > 0 && <small>+{h.poin}</small>}</dd></div>;
