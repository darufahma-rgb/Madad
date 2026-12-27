/* Layar sebelum main di Talqeeh Boardgame: mau belajar dari PDF sendiri, atau dari materi yang ada di Talqeeh (paket soal siap
   main, atau talkhis di Bank Talkhis yang sudah terbuka di akunnya dan dijadikan soal oleh AI). */
import React, { useEffect, useState } from 'react';
import { t } from './i18n.js';
import { IkonPetak, Merek } from './monopoli-art.jsx';
import { labelJurusan, labelTingkat } from './talkhis-jenjang.js';

const tanyaBank = async (body) => {
  const kirim = window.authFetch || ((url, o) => fetch(url, { ...o, headers: { 'Content-Type': 'application/json' } }));
  return (await kirim('/api/login?action=talkhis-bank', { method: 'POST', body: JSON.stringify(body) })).json();
};
// Isi talkhis untuk akun ini: { teks } kalau sudah terbuka, { terkunci: true } kalau belum.
export const isiTalkhis = async (slug) => {
  const d = await tanyaBank({ op: 'get', slug });
  if (!d?.ok) throw new Error(t('Talkhisnya gagal dibuka. Coba lagi sebentar.'));
  return d.locked || !d.md ? { terkunci: true } : { teks: d.md };
};

const Sumber = ({ gambar, judul, tanda, children, ...x }) => (
  <button type="button" className="mp-sumber" {...x}>
    {gambar}
    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b>{judul}</b><i>{tanda}</i></span><span className="mt-1 block text-[15px] leading-snug">{children}</span></span>
  </button>
);
const Sub = ({ children }) => <h3 className="mp-h mb-2 mt-5 text-lg">{children}</h3>;

const DariBank = ({ sudah, sibuk, onTalkhis }) => {
  const [daftar, setDaftar] = useState(null), [cari, setCari] = useState('');
  useEffect(() => { let batal = false; tanyaBank({ op: 'list' }).then(d => !batal && setDaftar(d?.ok ? d.items || [] : [])).catch(() => !batal && setDaftar([])); return () => { batal = true; }; }, []);
  if (daftar && !daftar.length) return null;
  const cocok = (daftar || []).filter(x => !sudah.has(`talkhis-${x.slug}`) && `${x.title} ${x.maddah} ${x.kitab || ''}`.toLowerCase().includes(cari.trim().toLowerCase()));
  return (
    <section data-bekal-bank>
      <Sub>{t('Dari Bank Talkhis')}</Sub>
      <p className="mb-2.5 text-sm leading-snug" style={{ color: 'var(--redup)' }}>{t('Talkhis yang sudah terbuka di akunmu bisa dijadikan soal. Memakai token AI, cukup sekali per talkhis.')}</p>
      {!daftar ? <p role="status" className="text-[15px]">{t('Memuat daftar talkhis…')}</p> : <>
        {daftar.length > 6 && <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder={t('Cari maddah…')} aria-label={t('Cari maddah…')} className="mp-isian mb-2"/>}
        <div className="grid max-h-[46cqh] gap-2 overflow-y-auto overscroll-contain pr-0.5">
          {cocok.map(x => (
            <button key={x.slug} type="button" disabled={sibuk} data-talkhis={x.slug} className="mp-pilih !py-2.5" onClick={() => onTalkhis(x)}>
              <span className="min-w-0 flex-1"><b className="block text-[15px] leading-tight">{x.maddah}</b><span className="block text-sm leading-snug" style={{ color: 'var(--redup)' }}>{[labelJurusan(x), x.tingkat && labelTingkat(x)].filter(Boolean).join(', ')}</span></span>
              <span className="shrink-0 text-sm font-bold" style={{ color: 'var(--aksen)' }}>{t('Jadikan soal')}</span>
            </button>
          ))}
          {!cocok.length && <p className="text-[15px]">{t('Belum ada talkhis yang cocok.')}</p>}
        </div>
      </>}
    </section>
  );
};

/* `baris(m)` menggambar satu materi yang bisa dipilih; `pesan` kabar atau kegagalan dari halamannya. */
export const PilihBekal = ({ awal = null, sendiri, bawaan, materi, member, sibuk, baris, pesan, onUnggah, onTalkhis, onMulai, onAsal, onBaca }) => {
  const [asal, setAsal] = useState(awal), pergi = (x) => { setAsal(x); onAsal?.(x); }, dariPdf = sendiri.filter(m => !m.id.startsWith('talkhis-')), dariTalkhis = sendiri.filter(m => m.id.startsWith('talkhis-'));
  const daftar = asal === 'pdf' ? dariPdf : [...bawaan, ...dariTalkhis], siap = daftar.some(m => m.id === materi.id);
  if (!asal) return (
    <div data-bekal="asal">
      <div className="flex items-center gap-3"><Merek nama="wajah" className="mp-duktur h-14 w-14"/><h2 className="mp-h min-w-0 flex-1 text-2xl leading-tight">{t('Mau muraja\'ah pakai apa?')}</h2></div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Sumber gambar={<IkonPetak nama="kitab" className="h-16 w-16 shrink-0"/>} judul={t('PDF muqarrarku')} tanda={member ? t('pakai token AI') : t('khusus member')} data-asal="pdf" onClick={() => pergi('pdf')}>{t('Unggah muqarrar, diktat, atau talkhisanmu. AI menyusun soal imtihannya, lalu langsung bisa dimainkan.')}</Sumber>
        <Sumber gambar={<Merek nama="lambang" className="h-16 w-16 shrink-0"/>} judul={t('Materi dari Talqeeh')} tanda={t('gratis')} data-asal="talqeeh" onClick={() => pergi('talqeeh')}>{t('Soal nahwu, balaghah, dan ushul fiqh yang siap main. Talkhis dari Bank Talkhis juga bisa dijadikan soal.')}</Sumber>
      </div>
    </div>
  );
  return (
    <div data-bekal={asal}>
      <h2 className="mp-h text-2xl leading-tight">{asal === 'pdf' ? t('PDF muqarrarku') : t('Materi dari Talqeeh')}</h2>
      {asal === 'pdf' ? <>
        <button type="button" className="mp-btn mt-3.5 w-full" disabled={sibuk} data-unggah onClick={onUnggah}><IkonPetak nama="kitab" className="h-8 w-8 shrink-0"/>{dariPdf.length ? t('Unggah PDF lain') : t('Unggah PDF')}</button>
        <p className="mt-2.5 text-sm leading-snug" style={{ color: 'var(--redup)' }}>{member ? t('AI menyusun soal dari isinya, memakai token AI-mu. Cukup sekali, setelah itu bisa dimainkan berkali-kali. Word dan PowerPoint juga bisa.') : t('Khusus member, karena soalnya disusun AI. Belum member? Pilih Materi dari Talqeeh, gratis tanpa daftar.')}</p>
      </> : null}
      {pesan}
      {daftar.length > 0 && <><Sub>{asal === 'pdf' ? t('Yang sudah jadi soal') : t('Soal siap main')}</Sub><div role="radiogroup" aria-label={t('Pilih materinya')} className="grid grid-cols-2 gap-2">{daftar.map(baris)}</div></>}
      {asal === 'talqeeh' && <DariBank sudah={new Set(dariTalkhis.map(m => m.id))} sibuk={sibuk} onTalkhis={onTalkhis}/>}
      <div className="mp-aturan-kaki !mt-4 flex gap-2.5">
        <button type="button" className="mp-btn polos" data-bekal-kembali onClick={() => pergi(null)}>{t('Kembali')}</button>
        {siap && onBaca && <button type="button" className="mp-btn polos" data-baca onClick={onBaca}>{t('Baca ringkasannya')}</button>}
        <button type="button" className="mp-btn hijau flex-1" disabled={!siap || sibuk} data-bekal-mulai onClick={onMulai}>{t('Mulai main')}</button>
      </div>
    </div>
  );
};
