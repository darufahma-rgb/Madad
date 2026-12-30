/* Muraja'ah lintas materi (aksi 'ulang' di api/ai-partner.js). Tidak memanggil AI dan tidak memotong token, jadi terbuka untuk
   semua anggota. Penjadwalannya di src/ulang-mesin.js.
   op 'buka'  → ringkasan tiap maddah (jumlah kuat/lemah/perlu diulang, sisa hari ke ujian)
   op 'sesi'  → isi satu sesi soal (jumlah, grup, semua; materi = satu PDF saja, imtihan = soal ujian berbahasa Arab saja,
                baru = yang belum pernah dibaca saja)
   op 'catat' → simpan hasil jawaban, sekaligus token hadiah untuk yang baru mencoba (api/_lib/hadiah-murajaah.js) */
import { bahanDari, grupDari, hitung, jatuhTempo, pilihSesi, sisaHari, terapkan, ujianGrup } from '../../../src/ulang-mesin.js';
import { soalArab, soalImtihan } from '../../../src/hafalan-arab.js';
import { beriHadiahMurajaah, tawaranMurajaah } from '../hadiah-murajaah.js';

const KOLOM = 'id,title,maddah_id,flashcards,quiz,quiz_best_score,glossary,essays,essay_attempts,progress';
const HARI = 86400000;
export const MAKS_HASIL = 120;

const isoHari = (v, now) => {
  const hari = /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '';
  // Hari menurut perangkat dipakai (zona waktu pengguna), asal tidak jauh dari jam server.
  return hari && Math.abs(Date.parse(`${hari}T12:00:00Z`) - now) < 2 * HARI ? hari : new Date(now).toISOString().slice(0, 10);
};
export const bersihUjian = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})
  .filter(([k, v]) => k.length <= 80 && /^\d{4}-\d{2}-\d{2}$/.test(String(v))).slice(0, 150));

export const bersihHasil = (raw, now) => (Array.isArray(raw) ? raw : []).slice(0, MAKS_HASIL)
  .filter(h => h && typeof h.set === 'string' && typeof h.k === 'string' && h.k.length <= 24 && typeof h.benar === 'boolean' && Number.isFinite(h.at))
  // Jawaban yang tertahan karena sinyal putus tetap diterima; jam perangkat yang ngawur dijepit.
  .map(h => ({ set: h.set, k: h.k, benar: h.benar, at: Math.min(now, Math.max(now - 14 * HARI, Math.floor(h.at))) }));

const poin = (b) => ({ ...b.isi, jenis: b.jenis });
// Hafalan yang pernah ditandai di muraja'ah (bukan yang pernah dikerjakan di tab Kuis atau Tahriri).
const sudahDitandai = (set) => Object.keys(set.progress?.ulang || {}).length + (Array.isArray(set.flashcards) ? set.flashcards : []).filter(c => c?.last).length;
const kelompokkan = (rows, ujian, hari) => {
  const by = new Map();
  for (const s of rows) { const g = grupDari(s); if (!by.has(g)) by.set(g, []); by.get(g).push(s); }
  return [...by.entries()].map(([id, sets]) => { const tgl = ujianGrup(id, sets, ujian, hari); return { id, sets, ujian: tgl, sisa: tgl ? sisaHari(tgl, hari) : null }; });
};

export async function handleUlang(ctx, body, res, { ambilSemua, getOwnedSet, updateSet, now = Date.now(), beriHadiah = beriHadiahMurajaah, tawaran = tawaranMurajaah }) {
  const hari = isoHari(body.hari, now), ujian = bersihUjian(body.ujian);

  if (body.op === 'catat') {
    const hasil = bersihHasil(body.hasil, now);
    const by = new Map();
    for (const h of hasil) { if (!by.has(h.set)) by.set(h.set, []); by.get(h.set).push(h); }
    let ditandai = 0, tersedia = 0;
    const jumlah = await Promise.all([...by.entries()].map(async ([id, list]) => {
      const set = await getOwnedSet(ctx.code, id, KOLOM);
      if (!set) return 0;                                   // materinya sudah dihapus
      const tgl = ujianGrup(grupDari(set), [set], ujian, hari);
      const patch = terapkan(set, list, tgl ? sisaHari(tgl, hari) : null);
      if (!patch) return 0;
      const { diterapkan, ...kolom } = patch;
      await updateSet(ctx.code, set.id, kolom);
      ditandai += sudahDitandai({ ...set, ...kolom });
      tersedia += bahanDari(set).length;
      return diterapkan;
    }));
    const hadiah = ditandai ? await beriHadiah(ctx.code, { ditandai, tersedia, now }) : null;
    return res.status(200).json({ ok: true, data: { diterapkan: jumlah.reduce((a, b) => a + b, 0), ...(hadiah ? { hadiah } : {}) } });
  }

  const [semuaSet, hadiah] = await Promise.all([ambilSemua(ctx.code, KOLOM), body.op === 'buka' ? tawaran(ctx.code, { now }) : null]);
  const grup = kelompokkan(semuaSet, ujian, hari);

  if (body.op === 'sesi') {
    const jumlah = Math.min(40, Math.max(5, parseInt(body.jumlah, 10) || 20));
    // set: dari tugas Mode Imtihan (tahu materinya, belum tentu maddahnya) → kelompok tempat materi itu berada.
    const mau = body.set ? grup.find(g => g.sets.some(s => s.id === body.set))?.id || '-' : body.grup;
    const satu = typeof body.materi === 'string' && body.materi, imtihan = body.imtihan === true;
    const bahan = grup.filter(g => satu || !mau || g.id === mau)
      .flatMap(g => g.sets.filter(s => !satu || s.id === satu).flatMap(s => bahanDari(s)
        .filter(b => (!imtihan || soalImtihan(poin(b))) && !(body.baru === true && b.pernah))
        .map(b => ({ ...b, indo: !soalArab(poin(b)), set: s.id, judul: s.title, maddah: s.maddah_id || null, grup: g.id, sisa: g.sisa }))));
    const isi = pilihSesi(bahan, { jumlah, semua: body.semua === true, imtihan, now })
      .map(({ k, jenis, set, judul, maddah, grup: g, kotak, pernah, isi: soal }) => ({ k, jenis, set, judul, maddah, grup: g, kotak, pernah, ...soal, ...(jenis === 'mufradat' ? { kata: soal.jenis, jenis } : {}) }));
    return res.status(200).json({ ok: true, data: isi });
  }

  const data = grup.map(g => {
    const bahan = g.sets.map(s => ({ s, b: bahanDari(s) }));
    const semua = bahan.flatMap(x => x.b);
    return {
      id: g.id, maddah: g.sets[0].maddah_id || null, judul: g.sets[0].title, ujian: g.ujian, sisa: g.sisa,
      ...hitung(semua, g.sisa, now),
      besok: g.sisa !== null && g.sisa < 1 ? 0 : semua.filter(b => b.pernah && !jatuhTempo(b, g.sisa, now) && b.tempo <= now + HARI).length,
      materi: bahan.map(({ s, b }) => ({ id: s.id, judul: s.title, tahriri: b.filter(x => x.jenis === 'tahriri').length, imtihan: b.filter(x => soalImtihan(poin(x))).length, ...hitung(b, g.sisa, now) })),
    };
  });
  return res.status(200).json({ ok: true, data, hadiah });
}
