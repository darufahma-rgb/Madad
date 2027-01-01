import React, { useState, useEffect, useRef } from 'react';
import { t } from '../i18n.js';
import { readPagesParallel } from '../ocr-pool.js';
import { fotoJawabanOn, MAKS_FOTO, jumlahKabur } from '../foto-jawaban.js';

/* Tombol foto jawaban di bawah kotak jawaban tahriri (latihan & simulasi). Aturannya di src/foto-jawaban.js.
   value: isi kotak sekarang · onTeks(teks) → true kalau salinannya terpotong batas huruf · onSibuk(bool): foto sedang dibaca.
   Fotonya hanya ada di layar ini untuk dicocokkan; yang tersimpan cuma teks jawabannya. */
const TIPE = 'image/jpeg,image/png,image/webp';   // iPhone mengubah HEIC ke JPEG kalau HEIC tidak disebut

const FotoJawaban = ({ value, onTeks, onSibuk, disabled }) => {
  const [foto, setFoto] = useState([]);           // alamat sementara di perangkat
  const [buka, setBuka] = useState(-1);
  const [maju, setMaju] = useState(null);         // { done, total } selama membaca
  const [kabar, setKabar] = useState(null);       // { ok, teks }
  const kamera = useRef(null), galeri = useRef(null), semua = useRef([]);
  useEffect(() => () => semua.current.forEach(u => URL.revokeObjectURL(u)), []);
  if (!fotoJawabanOn()) return null;

  const baca = async (e) => {
    const dipilih = [...(e.target.files || [])];
    e.target.value = '';
    if (!dipilih.length || maju) return;
    const files = dipilih.slice(0, MAKS_FOTO);
    const alamat = files.map(f => URL.createObjectURL(f));
    semua.current.push(...alamat);
    setFoto(f => [...f, ...alamat]); setKabar(null); setBuka(-1);
    setMaju({ done: 0, total: files.length });
    onSibuk?.(true);
    try {
      const r = await readPagesParallel({
        pages: files.map((_, i) => i),
        readPage: async (i) => {
          const kecil = await window.compressImage(files[i]);
          return window.aiCall('ocr', { jenis: 'jawaban', foto_base64: await window.fileToBase64(kecil), mime_type: kecil.type || 'image/jpeg' });
        },
        onFinish: () => setMaju(m => m && { ...m, done: m.done + 1 }),
      });
      const hasil = files.map((_, i) => r.texts[i]).filter(Boolean).join('\n\n');
      const terpotong = hasil ? onTeks(hasil) : false;
      const gagal = files.length - Object.keys(r.texts).length;
      const pesan = [];
      if (hasil) pesan.push(t('Tulisanmu sudah disalin ke kotak jawaban. Cocokkan dulu dengan kertasmu, baru dinilai.'));
      if (jumlahKabur(hasil)) pesan.push(t('Ada {n} bagian yang tidak terbaca, ditandai [؟]. Lengkapi sendiri ya.', { n: jumlahKabur(hasil) }));
      if (r.truncated.length) pesan.push(t('Ujung tulisannya mungkin belum tersalin semua.'));
      if (terpotong) pesan.push(t('Jawabannya melewati batas huruf, jadi bagian akhirnya tidak ikut.'));
      if (gagal) pesan.push(r.failed?.error || (hasil ? t('{n} foto tidak terbaca. Coba foto ulang yang lebih terang dan tegak.', { n: gagal }) : t('Tulisannya belum terbaca. Coba foto ulang yang lebih terang, tegak, dan dekat.')));
      if (dipilih.length > MAKS_FOTO) pesan.push(t('Sekali baca paling banyak {n} foto. Sisanya belum dibaca.', { n: MAKS_FOTO }));
      setKabar({ ok: !!hasil && !gagal, teks: pesan.join(' ') });
    } catch {
      setKabar({ ok: false, teks: t('Fotonya belum bisa dibaca. Coba lagi sebentar.') });
    } finally {
      setMaju(null);
      onSibuk?.(false);
    }
  };
  const mati = disabled || !!maju;
  const sisaKabur = jumlahKabur(value);
  return (
    <div className="mt-3" data-foto-jawaban>
      <input ref={kamera} type="file" accept={TIPE} capture="environment" onChange={baca} className="hidden" data-foto-jawaban-kamera/>
      <input ref={galeri} type="file" accept={TIPE} multiple onChange={baca} className="hidden" data-foto-jawaban-galeri/>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => kamera.current?.click()} disabled={mati} className="btn btn-ghost text-sm px-4 py-2.5 disabled:opacity-50">{t('Foto jawaban di kertas')}</button>
        <button type="button" onClick={() => galeri.current?.click()} disabled={mati} className="btn btn-ghost text-sm px-4 py-2.5 disabled:opacity-50">{t('Pilih dari galeri')}</button>
      </div>
      <p className="text-xs text-ink-muted mt-2 leading-relaxed">{t('Tulis di kertas, foto dari atas di tempat terang, satu halaman per foto. Tiap foto memakai token atau jatah baca foto.')}</p>
      <div role="status">
        {maju && <p className="mt-2 text-sm text-emerald-300 flex items-center gap-2"><span className="w-4 h-4 shrink-0 border-2 border-emerald-300/30 border-t-emerald-300 rounded-full animate-spin" aria-hidden="true"/>{t('Membaca tulisanmu… {done} dari {total} foto', maju)}</p>}
        {kabar && <p className={`mt-2 text-sm leading-relaxed ${kabar.ok ? 'text-emerald-300' : 'text-amber-300'}`}>{kabar.teks}</p>}
        {!kabar && !maju && sisaKabur > 0 && <p className="mt-2 text-sm text-amber-300">{t('Masih ada {n} bagian bertanda [؟]. Lengkapi dulu sebelum dinilai.', { n: sisaKabur })}</p>}
      </div>
      {foto.length > 0 && (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            {foto.map((u, i) => (
              <button type="button" key={u} onClick={() => setBuka(b => (b === i ? -1 : i))} aria-expanded={buka === i} aria-label={t('Lihat foto {n}', { n: i + 1 })}
                className={`w-16 h-16 rounded-lg overflow-hidden border ${buka === i ? 'border-emerald-400' : 'border-white/15'}`}><img src={u} alt="" className="w-full h-full object-cover"/></button>
            ))}
          </div>
          {foto[buka] && <img src={foto[buka]} alt={t('Foto jawabanmu')} className="mt-2 w-full rounded-xl border border-white/10"/>}
        </div>
      )}
    </div>
  );
};

export default FotoJawaban;
