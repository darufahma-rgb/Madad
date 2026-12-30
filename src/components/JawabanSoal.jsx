/* Jawaban resmi satu soal Bank Soal: teks jawaban, terjemah, kata kunci, cara hafal; atau gembok untuk yang belum member.
   Dipakai halaman Detail Soal dan jendela paket di Bank Soal. Isinya diambil dari server (api/_lib/jawaban-soal.js),
   jadi untuk yang belum member teks jawabannya memang tidak pernah sampai ke browser. */
import React, { useState, useEffect, useCallback } from 'react';
import { AiInline } from './AiRichText.jsx';
import { plainAi } from './aiMarkdown.js';
import SoalTeks from './SoalTeks.jsx';
import { pecahPenjelasan, barisJawaban } from '../soal-jawaban.js';
import { t } from '../i18n.js';

export const ambilJawaban = async (ids) => {
  const r = await window.authFetch('/api/bank-soal?action=jawaban', { method: 'POST', body: JSON.stringify({ ids }) });
  const d = await r.json();
  if (!r.ok || !d?.ok) throw new Error(d?.error || 'gagal');
  return d;
};

// kunci: null = sedang dimuat, { gagal: true } = gagal, selain itu balasan server.
export const useJawaban = (ids) => {
  const tanda = (ids || []).join(',');
  const [kunci, setKunci] = useState(null);
  const [putaran, setPutaran] = useState(0);
  useEffect(() => {
    if (!tanda) return;
    let hidup = true;
    setKunci(null);
    ambilJawaban(tanda.split(',')).then(d => hidup && setKunci(d), () => hidup && setKunci({ gagal: true }));
    return () => { hidup = false; };
  }, [tanda, putaran]);
  const muatUlang = useCallback(() => setPutaran(n => n + 1), []);
  return [kunci, muatUlang];
};

const Terjemah = ({ teks, buka }) => (
  <details className="sj-terjemah" open={buka}>
    <summary>{t('Terjemah jawaban')}</summary>
    <SoalTeks lines={barisJawaban(teks)} fontSize={13} lineHeight={1.55}/>
  </details>
);

const BekalHafal = ({ p }) => (
  <div className="sj-bekal">
    {p.kunci.length > 0 && (
      <dl className="sj-kunci" aria-label={t('Kata kunci')}>
        {p.kunci.map((k, i) => (
          <div key={i}><dt dir="rtl" lang="ar">{k.ar}</dt><dd><AiInline text={k.arti}/></dd></div>
        ))}
      </dl>
    )}
    {p.hafal && <p className="sj-hafal"><b>{t('Cara hafal')}</b> <AiInline text={p.hafal}/></p>}
    {(p.catatan || p.rujukan) && (
      <p className="sj-kecil">
        {p.catatan && <span><AiInline text={p.catatan}/></span>}
        {p.rujukan && <span>{t('Rujukan')}: <AiInline text={p.rujukan}/></span>}
      </p>
    )}
  </div>
);

const Gembok = ({ masuk }) => {
  // Perangkat ini milik member, tapi login Google-nya sudah habis: yang dibutuhkan masuk lagi, bukan membeli.
  const perluMasuk = !masuk && !!window.isPaidMember?.();
  return (
    <div className="sj-kunci-member">
      <b>{perluMasuk ? t('Masuk lagi untuk membuka jawabannya') : t('Jawaban lengkap untuk member')}</b>
      <button onClick={() => window.dispatchEvent(perluMasuk
        ? new CustomEvent('talqeeh:open-login')
        : new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }))}>
        {perluMasuk ? t('Masuk dengan Google') : t('Gabung Member →')}
      </button>
    </div>
  );
};

/* status: hasil statusJawaban() di src/soal-jawaban.js. sempit: satu kolom (jendela kecil). children: tombol di bawah jawaban. */
const JawabanSoal = ({ status, kunci, jawaban, penjelasan, muatUlang, sempit = false, children }) => {
  // Di layar lebar terjemah duduk di samping jawaban; di HP dilipat supaya jawabannya dulu yang terbaca.
  const [lebar] = useState(() => !sempit && !!window.matchMedia?.('(min-width: 900px)').matches);
  if (status === 'muat') return <p className="sj-status" role="status">{t('Memuat jawaban…')}</p>;
  if (status === 'gagal') {
    return (
      <p className="sj-status" role="alert">
        {t('Jawaban belum bisa dimuat.')} <button onClick={muatUlang}>{t('Coba lagi')}</button>
      </p>
    );
  }
  if (status === 'terkunci') return <Gembok masuk={kunci?.masuk}/>;
  if (status !== 'ada') return null;
  const bagian = pecahPenjelasan(penjelasan);
  return (
    <>
      <div className={bagian ? 'sj-dua' : undefined}>
        <div className="sj-jawaban" lang="ar">
          <SoalTeks rtl lines={barisJawaban(plainAi(jawaban))} fontSize="var(--sj-arab)" lineHeight={1.82}/>
        </div>
        {bagian && <Terjemah teks={bagian.terjemah} buka={lebar}/>}
      </div>
      {bagian ? <BekalHafal p={bagian}/> : penjelasan && <div className="sj-lama"><AiInline text={penjelasan}/></div>}
      {children}
    </>
  );
};

export default JawabanSoal;
