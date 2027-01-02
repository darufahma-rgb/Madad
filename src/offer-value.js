/* Tawaran Paket Imtihan ala "$100M Offers": tumpukan nilai dengan harga ASLI Talqeeh kalau dibeli terpisah
   (Library + isi ulang token di katalog), dan Garansi Siap Imtihan. Tidak ada angka karangan: tiap baris memakai harga
   produk yang memang dijual; kalau harganya tidak ada di katalog, baris itu tidak diberi harga. */

import { TERMIN_BULAN } from './termin.js';

// Harga token sebanyak n kalau dibeli lewat isi ulang: paket isi ulang yang jumlahnya persis sama, atau tarif isi ulang terdekat.
export const tokenPrice = (n, addons = []) => {
  const list = (addons || []).filter(a => a && a.tokens > 0 && a.price > 0);
  if (!n || !list.length) return null;
  const exact = list.find(a => a.tokens === n);
  if (exact) return { price: exact.price, via: exact.name };
  const near = [...list].sort((a, b) => Math.abs(a.tokens - n) - Math.abs(b.tokens - n))[0];
  return { price: Math.round((near.price / near.tokens) * n / 1000) * 1000, via: near.name };
};

export const valueStack = ({ pack, addons, libraryPrice, price }) => {
  const rows = [{ id: 'library', label: 'Library semua maddah + bank soal, selamanya', price: libraryPrice || null }];
  if (pack?.tokens) { const t = tokenPrice(pack.tokens, addons); rows.push({ id: 'tokens', label: `${Number(pack.tokens).toLocaleString('id-ID')} token AI bulan ini`, price: t?.price || null, via: t?.via }); }
  if (pack?.refill && (pack.months || 1) > 1) { const t = tokenPrice(pack.refill, addons); rows.push({ id: 'refill', label: `Bulan depan diisi ulang jadi ${Number(pack.refill).toLocaleString('id-ID')} token`, price: t?.price ? t.price * (pack.months - 1) : null, via: t?.via }); }
  // Bank Talkhis dibuka selama paket termin aktif; tanpa harga, supaya hitungan "kalau dibeli terpisah" tidak dibesar-besarkan.
  if (Number(pack?.months) >= TERMIN_BULAN) rows.push({ id: 'talkhis', label: 'Semua Bank Talkhis', price: null });
  const priced = rows.filter(r => r.price);
  const separate = priced.length === rows.filter(r => r.id !== 'talkhis').length ? priced.reduce((s, r) => s + r.price, 0) : null;
  return { rows, separate, saving: separate && price && separate > price ? separate - price : null };
};

/* Sudut pandang harga untuk calon pembeli, semuanya dari harga dan isi paket yang berlaku:
   perDay  harga dibagi masa paketnya (30 hari per bulan token), dibulatkan ke atas ke ratusan;
   times   token paket ini dibanding paket kecil, dibulatkan ke bawah, isi ulang bulanan dihitung penuh (karena itu ditulis "sampai");
   gap     selisih harganya;
   sets    materi 30 halaman (baca scan, ringkasan, kuis, flashcard) yang muat di token bulan pertama, sesudah 100 tanya tutor dan 1 talkhis. */
const packTotal = (p) => (Number(p?.tokens) || 0) + Math.max(0, (Number(p?.months) || 1) - 1) * (Number(p?.refill) || 0);
export const priceAngles = ({ pack, small, price, guide = {} }) => {
  const days = (Number(pack?.months) || 1) * 30;
  const times = packTotal(small) > 0 ? Math.floor(packTotal(pack) / packTotal(small)) : 0;
  const gap = price - (Number(small?.price) || 0);
  const chat = guide.chat || 200, gen = guide.generate || 1200, ocr = guide.ocr || 120, talkhis = guide.talkhis || 30000;
  // Paket termin sudah membuka semua Bank Talkhis, jadi tokennya tidak perlu disisihkan untuk membuat talkhis.
  const left = (Number(pack?.tokens) || 0) - 100 * chat - (Number(pack?.months) >= TERMIN_BULAN ? 0 : talkhis);
  return {
    days, perDay: price > 0 && days >= 60 ? Math.ceil(price / days / 100) * 100 : null,
    times: times >= 2 && gap > 0 ? times : null, gap,
    sets: Math.max(0, Math.floor(left / (30 * ocr + 3 * gen))),
  };
};

/* Sejauh apa sejumlah token kalau SEMUANYA dipakai untuk satu hal saja, dibulatkan ke bawah (ke puluhan kalau sudah ratusan).
   Perkiraan dari panduan tarif yang berlaku (tokenGuide di server), jadi angkanya ikut berubah kalau tarif diganti. */
export const jangkauanToken = (n, guide = {}) => {
  const bagi = (k, d) => { const x = Math.floor((Number(n) || 0) / (guide[k] || d)); return x >= 100 ? Math.floor(x / 10) * 10 : x; };
  return { tutor: bagi('chat', 200), buat: bagi('generate', 1200), menit: bagi('livePerMinute', 120), talkhis: bagi('talkhis', 30000) };
};

/* Garansi Siap Imtihan: selesaikan ≥80% tugas rencana Mode Imtihan sebelum imtihan terakhir; kalau tetap merasa tidak
   terbantu, token sebanyak yang didapat saat membeli diberikan lagi. Klaim paling lambat 7 hari setelah imtihan terakhir. */
export const GUARANTEE = { minPct: 80, claimDays: 7 };
const addDaysIso = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const guaranteeStatus = (m, today) => {
  if (!m?.tasks?.length || !m.exams?.length) return null;
  const done = m.done || {};
  // Tugas di hari imtihan/sesudahnya tidak ikut dihitung setelah imtihan berakhir; yang dihitung tugas sampai imtihan terakhir.
  const last = [...m.exams].map(e => e.date).sort().at(-1);
  const tasks = m.tasks.filter(t => t.date < last);
  const pct = Math.round((tasks.filter(t => done[t.id]).length / Math.max(1, tasks.length)) * 100);
  const deadline = addDaysIso(last, GUARANTEE.claimDays);
  const ended = today >= last;
  return { pct, met: pct >= GUARANTEE.minPct, ended, deadline, canClaim: ended && pct >= GUARANTEE.minPct && today <= deadline, expired: today > deadline };
};
