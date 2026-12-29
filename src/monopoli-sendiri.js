/* Gambar karakter buatan sendiri. Berbeda dari enam karakter bawaan yang sudah tercetak di lembar, yang ini digambar di perangkat
   pemainnya. Kode gambarnya baru dimuat kalau dipakai. Hasil: { kanvas, badan, muka } (kanvas 400 x 400 dan dua alamat gambar). */
import { useEffect, useState } from 'react';
import { rapikanRupa } from './monopoli-rupa.js';
import { setelanKe } from './monopoli-lembar.js';

// Tampilan karakter sendiri milik pemain `p`, atau null kalau ia memakai karakter bawaan.
// Yang tampilannya persis sama dengan pemain lain (setelkan() di monopoli.js) diganti warna bajunya.
const BAJU_LAIN = ['marun', 'biru', 'kuning', 'zamrud'];
export const rupaSendiri = (p) => {
  if (p?.keahlian !== 'sendiri') return null; const r = { ...rapikanRupa(p.rupa?.sendiri), putri: !!(p.putri ?? p.rupa?.putri) }, n = setelanKe(p);
  return n ? { ...r, warnaBaju: BAJU_LAIN.filter(w => w !== r.warnaBaju)[n - 1] } : r;
};

const simpanan = new Map(), MAKS = 24;
const lukis = async (rupa) => {
  const { svg } = await import('./monopoli-gambar/alat.js'), { tokohSendiri, KOTAK_BADAN, KOTAK_MUKA } = await import('./monopoli-gambar/tokoh.js');
  const buat = async (kotak, sisi) => {
    const g = new Image(), c = document.createElement('canvas'); g.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(() => tokohSendiri(rupa), kotak))}`; await g.decode();
    c.width = c.height = sisi; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, sisi, sisi); return c;
  };
  const alamat = (c) => new Promise((ok, gagal) => c.toBlob(b => (b ? ok(URL.createObjectURL(b)) : gagal(new Error('Gambar karakter gagal dibuat'))), 'image/png'));
  const [badan, muka] = [await buat(KOTAK_BADAN, 400), await buat(KOTAK_MUKA, 176)]; return { kanvas: badan, badan: await alamat(badan), muka: await alamat(muka) };
};
export const lukisSendiri = (rupa) => {
  const k = JSON.stringify(rupa); let x = simpanan.get(k);
  if (!x) {
    x = lukis(rupa); simpanan.set(k, x); x.catch(() => simpanan.delete(k));
    if (simpanan.size > MAKS) { const [lama, isi] = simpanan.entries().next().value; simpanan.delete(lama); isi.then(g => setTimeout(() => { URL.revokeObjectURL(g.badan); URL.revokeObjectURL(g.muka); }, 5000), () => {}); }
  }
  return x;
};
// Gambar yang lama tetap tampil sampai yang baru selesai.
export const useSendiri = (p) => {
  const rupa = rupaSendiri(p), k = rupa ? JSON.stringify(rupa) : '', [g, setG] = useState(null);
  useEffect(() => { if (!k) return; let batal = false; lukisSendiri(JSON.parse(k)).then(x => !batal && setG(x), () => {}); return () => { batal = true; }; }, [k]);
  return [rupa, g];
};
