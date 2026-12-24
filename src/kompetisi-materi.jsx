/* Bagian "Poster dan caption" di halaman Piala Talqeeh: pilih poster, lalu share, unduh, atau salin caption-nya.
   Daftar poster dan teksnya dari susunMateri() di kompetisi-caption.js. */
import React, { useEffect, useRef, useState } from 'react';
import { pesertaPiala } from './kompetisi-config.js';
import { susunMateri, timBerposter } from './kompetisi-caption.js';
import { Langit } from './kompetisi-art.jsx';

// Nama pendek untuk deretan pilihan di HP.
const PENDEK = { tim: 'Timmu', 'nomor-1': 'Nomor 1', utama: 'Lomba', misi: 'Misi', 'cara-ikut': 'Cara ikut', belajar: 'Belajar' };

const bisaShareFile = () => {
  try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch { return false; }
};

export const MateriShare = ({ timku, ikut, signedIn, api }) => {
  const [slug, setSlug] = useState('');
  const [tim, setTim] = useState('');
  const [pilihan, setPilihan] = useState('');
  const [file, setFile] = useState(null);   // { src, isi }: disiapkan begitu gambarnya tampil, supaya menu share langsung terbuka
  const [pesan, setPesan] = useState('');
  const [tersalin, setTersalin] = useState(false);
  const [buka, setBuka] = useState(false);   // di HP caption dilipat dulu supaya tombolnya dekat dengan posternya
  const [bisaShare] = useState(bisaShareFile);
  const aktif = useRef('');

  // Yang sudah ikut lomba: caption-nya memakai link dia sendiri.
  useEffect(() => {
    if (!signedIn) { setSlug(''); return undefined; }
    let batal = false;
    api('affiliate-me', {}, true).then(d => { const a = d?.affiliate; if (!batal) setSlug(a?.status === 'approved' && pesertaPiala(a.slug) ? a.slug : ''); });
    return () => { batal = true; };
  }, [signedIn, ikut]);

  const daftarTim = timBerposter();
  const kode = tim || timku || '';
  const timDipilih = daftarTim.find(k => k.kode === kode) || null;
  const materi = susunMateri({ slug, tim: timDipilih || daftarTim[0] });
  const m = materi.find(x => x.id === pilihan) || materi.find(x => x.id === (timDipilih ? 'tim' : 'utama'));
  aktif.current = m.src;

  const siapkan = async () => {
    const { src, file: nama } = m;
    try {
      const b = await (await fetch(src)).blob();
      if (aktif.current === src && b.type.startsWith('image/')) setFile({ src, isi: new File([b], `piala-talqeeh-${nama}`, { type: b.type }) });
    } catch {}
  };
  const siap = file?.src === m.src;
  const share = async () => {
    setPesan('');
    try { await navigator.share({ files: [file.isi], text: m.caption }); }
    catch (e) { if (e?.name !== 'AbortError') setPesan('Menu share tidak terbuka. Unduh posternya, lalu salin caption-nya.'); }
  };
  const salin = async () => {
    setPesan('');
    try { await navigator.clipboard.writeText(m.caption); setTersalin(true); setTimeout(() => setTersalin(false), 1500); }
    catch { setPesan('Caption tidak bisa disalin otomatis. Tekan lama teksnya untuk menyalin.'); }
  };

  return (
    <div data-materi={m.id}>
      <div className="max-sm:grid max-sm:grid-cols-3 sm:flex sm:flex-wrap sm:gap-2 max-sm:rounded-xl max-sm:bg-[#0c2a1f] max-sm:p-1" role="group" aria-label="Pilih poster">
        {materi.map(x => (
          <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => { setPilihan(x.id); setPesan(''); setTersalin(false); setBuka(false); }} data-materi-pilih={x.id}
            className={`min-h-[44px] sm:min-h-[48px] max-sm:flex-auto rounded-lg sm:rounded-xl px-1 sm:px-4 py-2.5 text-sm sm:text-base font-bold whitespace-nowrap ${x.id === m.id ? 'bg-[#fbd56f] text-[#0a2419] sm:bg-[#0c2a1f] sm:text-[#ffffff]' : 'text-[#ffffff] sm:bg-[#f8efda] sm:text-[#0a2419]'}`}><span className="sm:hidden">{PENDEK[x.id]}</span><span className="max-sm:hidden">{x.id === 'tim' ? 'Poster timmu' : x.label}</span></button>
        ))}
      </div>
      <div className="mt-3 sm:mt-4 grid gap-5 sm:gap-7 rounded-2xl bg-[#f8efda] p-4 sm:p-6 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="relative max-md:-mx-4 max-md:-mt-4 max-md:overflow-hidden max-md:rounded-t-2xl max-md:px-4 max-md:py-5 sm:max-md:-mx-6 sm:max-md:-mt-6">
          <span className="md:hidden"><Langit gelap/></span>
          <img key={m.src} src={m.src} onLoad={siapkan} loading="lazy" width="1080" height="1350" alt={m.label} className="relative mx-auto h-auto w-full max-w-[264px] sm:max-w-[340px] rounded-xl bg-[#166347] max-md:ring-1 max-md:ring-[#fbd56f]/50"/>
        </div>
        <div className="flex min-w-0 flex-col">
          <h3 className="text-xl sm:text-2xl font-extrabold leading-tight text-ink">{m.label}</h3>
          <p className="mt-1 text-[15px] sm:text-base leading-snug sm:leading-relaxed text-ink-muted">{m.guna}</p>
          {m.id === 'tim' && (
            <label className="mt-4 block">
              <span className="text-sm text-ink">Kekeluargaan</span>
              <select value={(timDipilih || daftarTim[0]).kode} onChange={(e) => { setTim(e.target.value); setPilihan('tim'); }} data-materi-tim
                className="mt-1.5 w-full rounded-xl border border-white/25 bg-[#fffaf0] px-3.5 py-3 text-ink outline-none focus:border-emerald-500/60">
                {daftarTim.map(k => <option key={k.kode} value={k.kode}>{k.nama}, {k.daerah}</option>)}
              </select>
            </label>
          )}
          <div className="md:order-last">
            <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
              {bisaShare && <button type="button" onClick={share} disabled={!siap} className="btn btn-primary col-span-2 !py-3.5 !text-base disabled:opacity-60" data-materi-share>{siap ? 'Share poster' : 'Menyiapkan poster…'}</button>}
              <a href={m.src} download={`piala-talqeeh-${m.file}`} className={`btn ${bisaShare ? 'btn-ghost' : 'btn-primary'} !py-3 text-center text-[15px]`} data-materi-unduh>Unduh poster</a>
              <button type="button" onClick={salin} className="btn btn-ghost !py-3 text-[15px]" data-materi-salin>{tersalin ? 'Tersalin' : 'Salin caption'}</button>
            </div>
            {bisaShare && <p className="mt-2 text-sm leading-snug text-ink-muted">Kalau caption-nya tidak ikut terkirim, salin dulu lalu tempel.</p>}
            {pesan && <p className="mt-2 text-sm text-rose-300" role="alert">{pesan}</p>}
          </div>
          <div className="mt-4 whitespace-pre-line break-words rounded-xl bg-[#fffaf0] p-4 text-[15px] leading-relaxed text-ink select-text" data-materi-caption><span className={buka ? '' : 'max-md:line-clamp-4'}>{m.caption}</span>
            <button type="button" aria-expanded={buka} onClick={() => setBuka(b => !b)} className="-mb-2.5 block min-h-[44px] text-left font-bold text-emerald-400 underline underline-offset-4 md:hidden" data-materi-buka>{buka ? 'Lipat caption' : 'Lihat caption lengkap'}</button></div>
          <p className="mt-2 text-sm leading-snug text-ink-muted" data-materi-link={slug}>{slug ? 'Link di caption sudah pakai linkmu.' : 'Ikut lomba dulu supaya link di caption jadi linkmu sendiri dan ajakanmu tercatat.'}</p>
        </div>
      </div>
    </div>
  );
};
