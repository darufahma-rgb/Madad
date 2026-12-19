/* Gambar klasemen Piala Talqeeh yang bisa dibagikan (1080 x 1350), digambar di browser dari papan skor yang sedang tampil.
   Latarnya (judul, umbul-umbul, alamat situs) sudah jadi di public/assets/dauri/klasemen-latar.jpg; yang digambar di sini
   tanggal, urutan tim, dan kalimat persaingannya. Hitungannya susunKlasemen() di kompetisi-config.js. */
import React, { useEffect, useRef, useState } from 'react';
import { KOMPETISI, KEKELUARGAAN, pesertaPiala, susunKlasemen } from './kompetisi-config.js';

const W = 1080, H = 1350, KIRI = 60, LEBAR = 960;
const GELAP = '#0c2a1f', TINTA = '#0a2419', KREM = '#f8efda', EMAS = '#fbd56f', HIJAU = '#0c7a50';
const gambar = (src) => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
const waktuKairo = (iso, o) => new Date(iso || Date.now()).toLocaleString('id-ID', { timeZone: 'Africa/Cairo', ...o });

async function gambarKlasemen({ baris, satuan, kalimat }, updatedAt) {
  const [latar, logo] = await Promise.all([gambar('/assets/dauri/klasemen-latar.jpg?v=2'), gambar('/assets/dauri/logo-tim.webp'),
    ...['500 26px "DM Sans"', '800 80px "DM Sans"'].map(f => document.fonts.load(f).catch(() => {}))]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const tulis = (teks, px, py, font, warna, rata = 'left', maks) => { x.font = `${font} "DM Sans", sans-serif`; x.fillStyle = warna; x.textAlign = rata; x.textBaseline = 'alphabetic'; x.fillText(teks, px, py, maks); return Math.min(x.measureText(teks).width, maks || Infinity); };
  const kartu = (y, t, warna) => { x.fillStyle = warna; x.beginPath(); x.roundRect(KIRI, y, LEBAR, t, 14); x.fill(); };
  const lambang = (kode, px, py, s) => { const i = KEKELUARGAAN.findIndex(k => k.kode === kode), q = logo.width / 4; if (i >= 0) x.drawImage(logo, (i % 4) * q, Math.floor(i / 4) * q, q, q, px, py, s, s); };
  x.drawImage(latar, 0, 0, W, H);

  // Pita di bawah judul miring 2 derajat.
  x.save(); x.translate(540, 330); x.rotate(-2 * Math.PI / 180);
  tulis(`Piala Talqeeh, ${waktuKairo(updatedAt, { day: 'numeric', month: 'long' })}`, 0, 14, '800 36px', '#0b3a28', 'center', 600);
  x.restore();

  const angka = (n, tengah, besar, warna, warnaSatuan) => {   // angka rata kanan, satuannya di bawah
    tulis(String(n), KIRI + LEBAR - 34, tengah + besar * 0.2, `800 ${besar}px`, warna, 'right');
    tulis(satuan, KIRI + LEBAR - 34, tengah + besar * 0.2 + 32, '600 24px', warnaSatuan, 'right');
  };
  const [satu, ...sisa] = baris;
  kartu(400, 190, GELAP);
  tulis('1', KIRI + 56, 530, '800 92px', EMAS, 'center');
  lambang(satu.kode, KIRI + 112, 422, 146);
  tulis(satu.nama, KIRI + 284, 505, '800 68px', '#ffffff', 'left', 340);
  tulis(satu.ket, KIRI + 286, 548, '500 28px', '#d5e0d8', 'left', 400);
  angka(satu.nilai, 484, 108, EMAS, '#d5e0d8');
  for (let i = 0; i < 4; i++) {
    const y = 606 + i * 116, r = sisa[i];
    x.globalAlpha = r ? 1 : 0.62;
    kartu(y, 104, KREM);
    tulis(String(i + 2), KIRI + 56, y + 70, '800 52px', TINTA, 'center');
    if (r) {
      lambang(r.kode, KIRI + 112, y + 12, 80);
      tulis(r.nama, KIRI + 216, y + 54, '800 42px', TINTA, 'left', 460);
      tulis(r.ket, KIRI + 217, y + 84, '500 23px', '#43584d', 'left', 460);
      angka(r.nilai, y + 44, 58, HIJAU, '#43584d');
    } else tulis('Timmu bisa di sini', KIRI + 112, y + 65, '700 34px', TINTA);
    x.globalAlpha = 1;
  }
  tulis(kalimat, W / 2, 1124, '800 38px', TINTA, 'center', LEBAR);
  return new Promise((ok, gagal) => c.toBlob(b => (b ? ok(b) : gagal(new Error('gambar kosong'))), 'image/png'));
}

/* Tombol "Share klasemen": membuat gambar, memperlihatkannya, lalu membuka menu share HP (atau unduh). */
export const ShareKlasemen = ({ board, signedIn, api }) => {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [hasil, setHasil] = useState(null);   // { url, file, teks }
  const [tersalin, setTersalin] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    if (!hasil) return undefined;
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(hasil.url);
  }, [hasil]);
  const k = susunKlasemen(board?.teams);
  if (!k) return null;

  const buat = async () => {
    setBusy(true); setErr('');
    try {
      const [blob, akun] = await Promise.all([gambarKlasemen(k, board.updatedAt), signedIn ? api('affiliate-me', {}, true) : null]);
      const a = akun?.affiliate;
      // Peserta membagikan link ajakannya sendiri, jadi yang ikut lomba dari sini tercatat ke dia.
      const link = `https://talqeeh.id/kompetisi${a?.status === 'approved' && pesertaPiala(a.slug) ? `?ajak=${a.slug}` : ''}`;
      const teks = [`Klasemen ${KOMPETISI.name}, ${waktuKairo(board.updatedAt, { day: 'numeric', month: 'long' })}`, '',
        ...k.baris.map((r, i) => `${i + 1}. ${r.nama}: ${r.nilai} ${k.satuan}`), '', k.kalimat, `Bela timmu di sini: ${link}`].join('\n');
      setHasil({ url: URL.createObjectURL(blob), file: new File([blob], 'klasemen-piala-talqeeh.png', { type: 'image/png' }), teks });
    } catch { setErr('Gambarnya belum bisa dibuat. Cek koneksimu lalu coba lagi.'); }
    setBusy(false);
  };
  const bisaShare = !!hasil && !!navigator.canShare?.({ files: [hasil.file] });
  const share = async () => { try { await navigator.share({ files: [hasil.file], text: hasil.teks }); } catch {} };
  const salin = async () => { try { await navigator.clipboard.writeText(hasil.teks); setTersalin(true); setTimeout(() => setTersalin(false), 1500); } catch {} };
  return (
    <div className="mt-4 sm:mt-8">
      <button type="button" onClick={buat} disabled={busy} className="btn btn-primary max-sm:w-full !px-6 !py-4 sm:!py-3.5 !text-base disabled:opacity-60" data-klasemen-share>{busy ? 'Menyiapkan gambar…' : 'Share klasemen'}</button>
      {err && <p className="mt-2 text-sm text-rose-300" role="alert">{err}</p>}
      {hasil && (
        <dialog ref={dialog} onClose={() => setHasil(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} aria-label="Gambar klasemen"
          className="piala-gelap m-auto w-[min(92vw,400px)] max-h-[94dvh] overflow-y-auto rounded-2xl bg-[#10261f] p-4 text-[#ffffff] backdrop:bg-black/80" data-klasemen-dialog>
          <img src={hasil.url} alt={`Klasemen ${KOMPETISI.name}: ${k.baris.map(r => `${r.nama} ${r.nilai} ${k.satuan}`).join(', ')}`} className="mx-auto max-h-[68dvh] w-auto rounded-lg"/>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {bisaShare && <button type="button" onClick={share} className="btn btn-primary col-span-2 !py-3 text-base">Share gambar</button>}
            <a href={hasil.url} download={hasil.file.name} className={`btn ${bisaShare ? 'btn-ghost' : 'btn-primary'} !py-3 text-center text-sm`}>Unduh</a>
            <button type="button" onClick={salin} className="btn btn-ghost !py-3 text-sm">{tersalin ? 'Tersalin' : 'Salin teks'}</button>
            <button type="button" onClick={() => dialog.current?.close()} className="col-span-2 py-2 text-sm text-[#d5e0d8]">Tutup</button>
          </div>
        </dialog>
      )}
    </div>
  );
};
