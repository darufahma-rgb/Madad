/* Piala Talqeeh Boardgame (/piala). Aturan, tanggal, dan maddahnya di src/piala-config.js, tabelnya di migrations/piala_boardgame.sql.
   Papannya dihitung di HP pemain, jadi yang dipercaya server hanya jawabannya. Soal dikirim tanpa kunci; HP mengirim pilihannya, dan
   server yang memeriksa lalu mencatat poinnya. Urutan pilihan diacak per peserta per hari dari kunci rahasia, jadi server bisa
   menyusunnya lagi saat memeriksa tanpa menyimpannya. */
import crypto from 'crypto';
import { sbConfig, sbHeaders } from './member.js';
import { grantTokens } from './tokens.js';
import { soalCepat } from '../../src/monopoli-cepat.js';
import { JURUSAN, PIALA, babakPiala, cairoDay, finalTerbuka, idFinal, jurusanDari, jurusanFinal, maddahDari, nilaiFinal, publicName, sudahBuka, urutkanPiala } from '../../src/piala-config.js';

const MUSIM = `musim=eq.${PIALA.musim}`;
const db = async (path, { method = 'GET', body, prefer } = {}) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers: sbHeaders(key, prefer ? { Prefer: prefer } : {}), ...(body && { body: JSON.stringify(body) }) });
  const teks = await r.text();
  // Tabelnya belum dibuat: halamannya tetap tampil, pendaftarannya belum dibuka.
  if (!r.ok) throw Object.assign(new Error(`piala ${path.split('?')[0]} ${r.status}`), { belum: r.status === 404 || /PGRST20[25]|42P01/.test(teks) });
  return teks ? JSON.parse(teks) : null;
};
const satu = (kode) => `piala_peserta?${MUSIM}&member_code=eq.${encodeURIComponent(kode)}`;
const KOLOM = 'member_code,nama,jurusan,tingkat,poin,benar,jawab,poin_at,gugur,final_poin,final_urutan,juara';

/* ── Soal ── */
const simpanan = new Map(), LAMA_MATERI = 5 * 60e3;
const ambilMateri = async (id) => {
  const ada = simpanan.get(id); if (ada && Date.now() - ada.at < LAMA_MATERI) return ada.isi;
  const isi = (await db(`piala_materi?${MUSIM}&id=eq.${encodeURIComponent(id)}&select=isi`))?.[0]?.isi || null;
  if (isi) simpanan.set(id, { at: Date.now(), isi });
  return isi;
};
const rahasia = (teks) => crypto.createHmac('sha256', sbConfig().key).update(`piala:${PIALA.musim}:${teks}`).digest();
const acakDari = (teks) => { let a = rahasia(teks).readUInt32LE(0); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* Dua bentuk satu soal: pilihan ganda, dan "lengkapi" dengan tiga pilihan untuk waktu membangun. Benar/salah tidak dipakai, karena
   setengahnya bisa ditebak. `kunci` tidak pernah dikirim sebelum dijawab. `acak`: angka acak dari benih yang tetap. */
export const bentukSoal = (q, acak) => {
  const urut = q.options.map((_, i) => i);
  for (let i = urut.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [urut[i], urut[j]] = [urut[j], urut[i]]; }
  const c = soalCepat({ ...q, hint: '' }, 3, acak);
  return {
    tampil: {
      level: q.level, ...(q.bab && { bab: q.bab }), question: q.question, questionTranslation: q.questionTranslation || '', options: urut.map(i => q.options[i]),
      cepat: { cepat: 'lengkapi', tanya: c.tanya, arab: c.arab, depan: c.depan, belakang: c.belakang, options: c.options },
    },
    kunci: { biasa: urut.indexOf(q.answer), cepat: c.answer },
  };
};
const susun = (q, kode, id, i, hari) => bentukSoal(q, acakDari(`${kode}|${id}|${i}|${hari}`));
// Kode ruang final, sama untuk keempat finalis. Hurufnya yang dipakai monopoli-ruang.js.
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const kodeFinal = (jurusan) => [...rahasia(`ruang|${jurusan}`)].slice(0, 5).map(b => HURUF[b % HURUF.length]).join('');

/* ── Papan skor ── */
let papan = { at: 0, urut: null };
const semuaPeserta = async () => { const out = []; for (let n = 0; n < 20; n++) { const x = await db(`piala_peserta?${MUSIM}&select=${KOLOM}&order=member_code.asc&limit=1000&offset=${n * 1000}`); out.push(...x); if (x.length < 1000) break; } return out; };
const ambilPapan = async (umur = 30e3) => { if (!papan.urut || Date.now() - papan.at > umur) papan = { at: Date.now(), urut: urutkanPiala(await semuaPeserta()) }; return papan.urut; };
const TAMPIL = 20;
export const papanUmum = (urut, kode = null) => Object.fromEntries(JURUSAN.map(j => {
  const semua = urut[j.kode] || [], bersih = (b) => ({ pos: b.pos, nama: publicName(b.nama), tingkat: b.tingkat, poin: b.poin, benar: b.benar, finalis: b.finalis, ...(b.juara && { juara: b.juara }), ...(kode && b.member_code === kode && { aku: true }) });
  return [j.kode, { jumlah: semua.length, baris: semua.slice(0, TAMPIL).map(bersih), juara: semua.filter(b => b.juara).sort((a, b) => a.juara - b.juara).map(bersih) }];
}));

export async function pialaPapan(member, now = Date.now()) {
  try {
    const kode = member?.code || null, [urut, aku] = await Promise.all([ambilPapan(), kode ? db(`${satu(kode)}&select=${KOLOM}`).then(x => x?.[0] || null) : null]);
    const pos = aku && urut[aku.jurusan]?.find(b => b.member_code === kode), hari = cairoDay(now);
    const jawaban = aku ? await db(`piala_jawaban?${MUSIM}&member_code=eq.${encodeURIComponent(kode)}&babak=eq.kualifikasi&select=soal,benar,hari`) : [];
    const maju = {}; for (const x of jawaban) { const id = x.soal.split(':')[0], m = maju[id] ||= { jawab: 0, benar: 0 }; m.jawab += 1; if (x.benar) m.benar += 1; }
    const finalis = !!pos?.finalis && now > Date.parse(PIALA.endsAt);
    return {
      ok: true, papan: papanUmum(urut, kode),
      aku: aku && { jurusan: aku.jurusan, tingkat: aku.tingkat, poin: aku.poin, pos: pos?.pos || null, gugur: aku.gugur, juara: aku.juara, maju, sisa: Math.max(0, PIALA.maksSehari - jawaban.filter(x => x.hari === hari).length), bisaGanti: !jawaban.length, finalis },
    };
  } catch (err) {
    if (!err.belum) throw err;
    return { ok: true, belum: true, papan: papanUmum({}), aku: null };
  }
}

export async function pialaDaftar(member, { jurusan, tingkat } = {}, now = Date.now()) {
  const n = Number(tingkat);
  if (!jurusanDari(jurusan) || ![1, 2, 3, 4].includes(n)) return { ok: false, error: 'Pilih jurusan dan tingkatmu dulu.' };
  if (now > Date.parse(PIALA.endsAt)) return { ok: false, error: 'Pendaftarannya sudah ditutup.' };
  try {
    const nama = String(member.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const baru = await db(`piala_peserta?on_conflict=musim,member_code`, { method: 'POST', prefer: 'resolution=ignore-duplicates,return=representation', body: { musim: PIALA.musim, member_code: member.code, nama, jurusan, tingkat: n } });
    if (!baru?.length) {
      // Sudah terdaftar: jurusannya masih boleh diganti selama belum menjawab satu soal pun.
      const jawab = await db(`piala_jawaban?${MUSIM}&member_code=eq.${encodeURIComponent(member.code)}&select=soal&limit=1`);
      if (jawab.length) return { ok: false, error: 'Kamu sudah mulai menjawab soal, jadi jurusannya tidak bisa diganti lagi.' };
      await db(satu(member.code), { method: 'PATCH', prefer: 'return=minimal', body: { jurusan, tingkat: n } });
    }
    papan.at = 0;
    return { ok: true };
  } catch (err) { if (err.belum) return { ok: false, error: 'Pendaftarannya belum dibuka. Coba lagi nanti, ya.' }; throw err; }
}

/* Boleh tidaknya peserta ini memainkan materi `id` sekarang. → { orang, babak } atau { status }. `longgar`: jawaban yang dikirim tepat
   sebelum waktunya habis masih diterima. */
const izin = async (member, id, now, longgar = 0) => {
  const m = maddahDari(id), final = jurusanFinal(id); if (!m && !final) return { status: 'tidak_ada' };
  const orang = (await db(`${satu(member.code)}&select=${KOLOM}`))?.[0];
  if (!orang) return { status: 'bukan_peserta' }; if (orang.gugur) return { status: 'gugur' };
  if (final) {
    if (orang.jurusan !== final.kode || !(await ambilPapan())[final.kode].some(b => b.member_code === member.code && b.finalis)) return { status: 'bukan_finalis' };
    return finalTerbuka(final.kode, now) ? { orang, babak: 'final' } : { status: 'belum_buka' };
  }
  if (orang.jurusan !== m.jurusan) return { status: 'jurusan_lain' };
  if (babakPiala(now - longgar) !== 'main') return { status: babakPiala(now) === 'daftar' ? 'belum_buka' : 'tutup' };
  return sudahBuka(m, now) ? { orang, babak: 'kualifikasi' } : { status: 'belum_buka' };
};

export async function pialaMulai(member, { materi: id } = {}, now = Date.now()) {
  const x = await izin(member, String(id || ''), now); if (x.status) return { ok: false, status: x.status };
  const isi = await ambilMateri(id); if (!isi) return { ok: false, status: 'belum_buka' };
  const hari = cairoDay(now), jawaban = await db(`piala_jawaban?${MUSIM}&member_code=eq.${encodeURIComponent(member.code)}&babak=eq.${x.babak}&select=soal,benar,hari`);
  // 1 = pernah benar, 0 = pernah salah dan boleh diulang, -1 = salah hari ini (poinnya baru bisa dikejar besok).
  const riwayat = {}; for (const j of jawaban) { const [m, i] = j.soal.split(':'); if (m === id) riwayat[i] = j.benar ? 1 : j.hari === hari ? -1 : 0; }
  const maks = x.babak === 'final' ? null : PIALA.maksSehari, sisa = maks == null ? null : Math.max(0, maks - jawaban.filter(j => j.hari === hari).length);
  if (sisa === 0 && !Object.keys(riwayat).length) return { ok: false, status: 'jatah_habis' };
  return {
    ok: true, babak: x.babak, hari, sisa, riwayat, total: x.babak === 'final' ? x.orang.final_poin : x.orang.poin, ...(x.babak === 'final' && { ruang: kodeFinal(x.orang.jurusan) }),
    materi: { id, judul: isi.judul, maddah: isi.maddah, ringkas: isi.ringkas || [], soal: isi.soal.map((q, i) => susun(q, member.code, id, i, hari).tampil) },
  };
}

export async function pialaJawab(member, { materi: id, i, cepat, pilih, hari } = {}, now = Date.now()) {
  const hariIni = cairoDay(now);
  if (!Number.isInteger(i) || !Number.isInteger(pilih) || ![hariIni, cairoDay(now - 86400e3)].includes(hari)) return { ok: false, status: 'kedaluwarsa' };
  const x = await izin(member, String(id || ''), now, 2 * 60e3); if (x.status) return { ok: false, status: x.status };
  const q = (await ambilMateri(id))?.soal?.[i]; if (!q) return { ok: false, status: 'tidak_ada' };
  const kunci = susun(q, member.code, id, i, hari).kunci[cepat ? 'cepat' : 'biasa'], benar = pilih === kunci, final = x.babak === 'final';
  const catatan = await db('rpc/piala_catat', { method: 'POST', body: { p_musim: PIALA.musim, p_kode: member.code, p_babak: x.babak, p_soal: `${id}:${i}`, p_benar: benar, p_hari: hariIni, p_pertama: final ? PIALA.poin.final : PIALA.poin.pertama, p_ulang: final ? 0 : PIALA.poin.ulang, p_maks: final ? 1000 : PIALA.maksSehari } });
  if (['jatah_habis', 'bukan_peserta'].includes(catatan?.status)) return { ok: false, status: catatan.status };
  return { ok: true, benar, answer: kunci, explanation: q.explanation || '', utuh: { options: q.options, answer: q.answer }, catatan: { ...catatan, sisa: final ? null : catatan.sisa } };
}

// Urutan di papan final, dikirim HP tiap finalis sesudah permainannya selesai. Laporan pertama yang dipakai; panitia bisa membetulkan.
export async function pialaFinalUsai(member, { urutan } = {}, now = Date.now()) {
  const n = Number(urutan), orang = (await db(`${satu(member.code)}&select=${KOLOM}`))?.[0];
  if (!orang || ![1, 2, 3, 4].includes(n)) return { ok: false };
  const x = await izin(member, idFinal(orang.jurusan), now); if (x.status) return { ok: false, status: x.status };
  await db(`${satu(member.code)}&final_urutan=is.null`, { method: 'PATCH', prefer: 'return=minimal', body: { final_urutan: n } });
  return { ok: true, total: orang.final_poin };
}

/* ── Panitia (Admin > Mitra) ── */
export async function pialaAdmin() {
  try {
    const semua = await semuaPeserta(), urut = urutkanPiala(semua), ada = await db(`piala_materi?${MUSIM}&select=id`);
    return { ok: true, materi: ada.map(x => x.id), gugur: semua.filter(b => b.gugur), jurusan: Object.fromEntries(JURUSAN.map(j => [j.kode, { peserta: urut[j.kode], final: nilaiFinal(urut[j.kode].filter(b => b.finalis)) }])) };
  } catch (err) { if (err.belum) return { ok: true, belum: true }; throw err; }
}
export async function pialaUbah({ code, gugur, urutan }) {
  const body = typeof gugur === 'boolean' ? { gugur } : [1, 2, 3, 4, null].includes(urutan) ? { final_urutan: urutan } : null;
  if (!code || !body) return { ok: false, error: 'Data tidak lengkap' };
  await db(satu(String(code)), { method: 'PATCH', prefer: 'return=minimal', body }); papan.at = 0;
  return { ok: true };
}
// Mengesahkan juara satu jurusan, lalu mengirim token juara 2 sampai 4. Ref token unik per akun, jadi aman ditekan dua kali.
export async function pialaSahkan({ jurusan }, now = Date.now()) {
  const j = jurusanDari(jurusan); if (!j) return { ok: false, error: 'Jurusan tidak dikenal' };
  if (now < Date.parse(j.finalAt)) return { ok: false, error: 'Finalnya belum dimulai' };
  const { bentrok, belum, urut } = nilaiFinal(urutkanPiala(await semuaPeserta())[jurusan].filter(b => b.finalis));
  if (!urut.length) return { ok: false, error: 'Belum ada finalis yang main' };
  if (bentrok || belum) return { ok: false, error: 'Isi dulu urutan papan tiap finalis, dan jangan ada yang sama' };
  await db(`piala_peserta?${MUSIM}&jurusan=eq.${jurusan}&juara=not.is.null`, { method: 'PATCH', prefer: 'return=minimal', body: { juara: null } });
  for (const [n, b] of urut.slice(0, 4).entries()) {
    await db(satu(b.member_code), { method: 'PATCH', prefer: 'return=minimal', body: { juara: n + 1 } });
    if (n && PIALA.token[n - 1]) await grantTokens(b.member_code, PIALA.token[n - 1], 'gift', `piala:${PIALA.musim}:juara`);
  }
  papan.at = 0;
  return { ok: true, juara: urut.slice(0, 4).map(b => b.member_code) };
}
