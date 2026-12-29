/* Fungsi murni simulasi tahriri (src/pages/tahriri-sim.jsx). */
// Soal tahriri per materi: tiap permintaan menambah ±5 soal sampai batas ini (dipakai juga oleh api/ai-partner.js).
export const ESSAY_BATCH = 5;
export const MAX_ESSAYS = 60;

const shuffle = (a) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/* Pilih n soal dari pool. weakness(soal) → angka: makin kecil makin diutamakan (belum pernah dikerjakan / nilai rendah / masih bingung);
   yang sama diacak, lalu urutan akhirnya diacak lagi seperti lembar ujian. */
export const pickQuestions = (pool, n, weakness = () => 0) => {
  const order = pool.map((q, i) => ({ i, w: weakness(q) })).sort((a, b) => (a.w - b.w) || (Math.random() - 0.5));
  return shuffle(order.slice(0, Math.min(n, pool.length)).map(o => pool[o.i]));
};

// Jalankan tugas dengan paling banyak `limit` sekaligus; hasil berurutan seperti masukannya.
export const runLimited = async (items, limit, fn) => {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
};

/* ── Soal dari Bank Soal ──
   Satu baris bank_soal = satu lembar ujian (maddah + tahun + fashl); soalnya berupa blok "[SOAL_ARAB] … [ARTI] …" dan
   jawaban resmi/terjemah per nomor ada di array jawaban / arti_soal (lihat pages/soal-detail.jsx). */
const ARABIC = /[؀-ۿݐ-ݿ]/g;
// Buang tanda markdown, pertahankan baris (soal bagian a/b/c perlu tetap terpisah).
export const cleanSoalText = (t) => String(t || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/\[([^\]]*)\]/g, '$1').replace(/#{1,6}\s*/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export const bankBlocks = (row) => {
  const raw = String(row?.soal || '');
  const arr = (v) => (Array.isArray(v) ? v : []);
  const arti = arr(row?.arti_soal), jawaban = arr(row?.jawaban);
  const blocks = raw.includes('[SOAL_ARAB]')
    ? raw.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).map(b => { const p = b.split('[ARTI]'); return { arab: p[0] || '', arti: (p[1] || '').replace(/^---\s*/m, '') }; })
    : (raw.trim() ? [{ arab: raw, arti: '' }] : []);
  return blocks.map((b, i) => ({ i, arab: cleanSoalText(b.arab), arti: cleanSoalText(arti[i] || b.arti), jawaban: cleanSoalText(jawaban[i]) }));
};

// Soal yang layak jadi soal tahriri: ada teks Arab yang cukup (bukan sisa judul / nomor saja).
export const isEssayLike = (arab) => (String(arab || '').match(ARABIC) || []).length >= 8;

// Daftar soal siap pakai dari baris bank_soal. key unik per baris + nomor.
export const bankQuestions = (rows) => (Array.isArray(rows) ? rows : []).flatMap(row =>
  bankBlocks(row).filter(b => isEssayLike(b.arab)).map(b => ({
    key: `bank:${row.id}:${b.i}`, origin: 'bank', rowId: row.id, i: b.i,
    soal_ar: b.arab, soal_id: b.arti, ref: b.jawaban,
    maddah: row.maddah_nama || '', tahun: row.tahun || '', fashl: row.fashl || '', fakultas: row.fakultas || '', tingkat: row.tingkat || '',
  })));

// Mata kuliah beserta jumlah soalnya ([{ maddah, count, years }]), urut nama.
export const bankMaddahs = (questions) => {
  const map = new Map();
  for (const q of questions) {
    if (!q.maddah) continue;
    const m = map.get(q.maddah) || { maddah: q.maddah, count: 0, years: new Set() };
    m.count++; if (q.tahun) m.years.add(q.tahun);
    map.set(q.maddah, m);
  }
  return [...map.values()].map(m => ({ ...m, years: [...m.years].sort().reverse() })).sort((a, b) => a.maddah.localeCompare(b.maddah));
};

// Soal yang kamu tandai "masih bingung" paling dulu, lalu yang belum ditandai, "paham" paling akhir. progress: { "<id>-<nomor>": 'paham'|'belum' }.
export const bankWeakness = (progress = {}) => (q) => {
  const s = progress[`${q.rowId}-${q.i}`];
  return s === 'belum' ? -2 : s === 'paham' ? 9 : -1;
};
