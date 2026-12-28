// Soal cepat waktu membangun (benar/salah dan lengkapi) dan kartu bacaan yang berpasangan dengan artinya.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import * as B from '../src/monopoli-bab.js';
import { PRESETS } from '../src/arena-paket.js';
import { CEPAT_PAKET } from '../src/arena-cepat.js';
import { bacaCepat, soalCepat } from '../src/monopoli-cepat.js';
import { bukaMateri, kemasMateri } from '../src/monopoli-ruang.js';
import { cleanArti, cleanBattleQuiz, handleBattleQuiz } from '../api/_lib/ai-partner/battle-quiz.js';

const utuh = (q, isi) => `${q.depan}${isi.teks}${q.belakang}`;

test('tiap soal paket bawaan punya satu kalimat singkat dengan tiga isian', () => {
  for (const p of PRESETS) {
    assert.equal(CEPAT_PAKET[p.id].length, p.quiz.length, p.id);
    for (const [i, s] of CEPAT_PAKET[p.id].entries()) { const x = bacaCepat(s); assert.equal(x?.isi.length, 3, `${p.id} ${i}`); assert.ok(s.length < 210, `${p.id} ${i}: ${s.length}`); assert.ok(!/\[\[|\]\]/.test(x.depan + x.belakang)); }
    M.materiPaket(p).soal.forEach((q, i) => assert.equal(q.quick, CEPAT_PAKET[p.id][i]));
  }
});

test('benar/salah: kalimatnya cocok dengan kuncinya, dan dua-duanya keluar', () => {
  for (const p of PRESETS) for (const q of M.materiPaket(p).soal) {
    const lihat = new Set();
    for (let n = 0; n < 24; n++) { const x = soalCepat(q, 1); assert.equal(x.cepat, 'bs'); assert.equal(x.answer, x.isi.teks === x.kunci.teks ? 0 : 1); assert.ok(q.quick.includes(x.isi.teks)); lihat.add(x.answer); }
    assert.equal(lihat.size, 2);
  }
});

test('lengkapi: dua pilihan untuk sedang, tiga untuk sulit, satu yang benar', () => {
  for (const p of PRESETS) for (const q of M.materiPaket(p).soal) for (const [tingkat, banyak] of [[2, 2], [3, 3]]) {
    const x = soalCepat(q, tingkat), benar = bacaCepat(q.quick).isi[0];
    assert.equal(x.cepat, 'lengkapi'); assert.equal(x.options.length, banyak); assert.equal(new Set(x.options.map(o => o.teks)).size, banyak); assert.equal(x.options[x.answer].teks, benar);
    assert.equal(utuh(x, x.kunci), q.quick.replace(/\[\[([^|]+)\|[^\]]+\]\]/, '$1')); if (banyak === 3) assert.equal(M.buangDua(x).length, 1);
  }
});

test('materi lama tanpa kalimat singkat dan soal benar/salah dari AI tetap bisa', () => {
  const q = { question: 'ما حكم التيمم؟', questionTranslation: 'Apa hukum tayammum?', options: ['واجب (wajib)', 'مباح (mubah)', 'حرام (haram)', 'مكروه (makruh)'], answer: 1, explanation: 'x' };
  const a = soalCepat(q, 3); assert.equal(a.tanya, 'Apa hukum tayammum?'); assert.equal(a.options.length, 3); assert.deepEqual(a.options[a.answer], { teks: 'mubah', kecil: 'مباح' });
  const b = soalCepat(q, 1, () => 0.1); assert.deepEqual([b.isi.teks, b.answer], ['mubah', 0]); assert.equal(soalCepat(q, 1, () => 0.9).answer, 1);
  const tf = soalCepat({ type: 'tf', question: 'النية شرط', questionTranslation: 'Niat itu syarat.', options: ['صواب (Benar)', 'خطأ (Salah)'], answer: 1 }, 3);
  assert.deepEqual([tf.cepat, tf.depan, tf.arab, tf.answer, tf.kunci], ['bs', 'Niat itu syarat.', 'النية شرط', 1, null]);
  for (const s of ['', 'tanpa lubang', 'satu [[isi]] saja', 'kembar [[a|a]]']) assert.equal(bacaCepat(s), null);
});

test('bacaan bawaan: teks Arab selalu berpasangan dengan artinya, dan tiap poin dibaca sekali', () => {
  for (const p of PRESETS) for (const ronde of Object.values(M.RONDE)) {
    const bab = B.daftarBab(M.materiPaket(p), ronde); assert.equal(B.kurangArti(bab), false, p.id);
    for (const b of bab) {
      const hal = B.halamanBab(b), poin = hal.flatMap(h => h.poin || []); assert.equal(hal[0].jenis, 'buka'); assert.ok(hal[0].arti && !B.barisArab(hal[0].arti));
      assert.deepEqual(poin.map(x => x.nama), b.bagian.flatMap(x => x.poin.map(y => y.nama))); assert.equal(hal.flatMap(h => h.istilah || []).length, b.istilah.length); assert.ok(hal.length <= 9, `${b.judul} ${hal.length}`);
      for (const h of hal) if (h.poin) { assert.ok(h.poin.length <= 2); if (h.poin.length === 2) assert.ok(!h.poin[1].ar); }
      for (const x of poin) { assert.ok(x.nama && x.isi && x.nama.length <= 34, x.nama); if (x.ar) assert.ok(B.barisArab(x.ar) && x.arti && !B.barisArab(x.arti), x.nama); }
    }
  }
});

const LAMA = { id: 'lama', ringkas: [{ heading: 'الطهارة', arabic: 'الطَّهَارَةُ لُغَةً النَّظَافَةُ', body: 'الوضوء واجب للصلاة.\nالتيمم بدل عن الماء.' }], istilah: [], kartu: [], soal: Array.from({ length: 6 }, (_, i) => ({ question: `q${i}`, options: ['a', 'b'], answer: 0 })) };
test('bacaan lama yang Arab semua: artinya dipasangkan baris demi baris, dan pembagian babnya tidak berubah', () => {
  const bab = B.daftarBab(LAMA); assert.equal(B.kurangArti(bab), true);
  const baru = B.daftarBab({ ...LAMA, ringkas: [{ ...LAMA.ringkas[0], arabicTranslation: 'Thaharah artinya bersih', bodyTranslation: 'Wudhu wajib untuk shalat.\nTayammum pengganti air.' }] });
  assert.equal(B.kurangArti(baru), false); assert.deepEqual(baru.map(b => b.soal), bab.map(b => b.soal)); assert.equal(B.halamanBab(baru[0]).length, B.halamanBab(bab[0]).length);
  assert.deepEqual(B.poinBagian(baru[0].bagian[0]).map(x => x.arti), ['Wudhu wajib untuk shalat.', 'Tayammum pengganti air.']);
  assert.deepEqual(B.poinBagian({ isi: '- Wudhu: bersuci dengan air.\n2. Mandi itu wajib.' }), [{ nama: 'Wudhu', isi: 'Bersuci dengan air.' }, { nama: '', isi: 'Mandi itu wajib.' }]);
});

const mcq = (i, x) => ({ level: 1 + (i % 4), bab: 1, question: `ما الحكم رقم ${i}؟`, options: ['أ', 'ب', 'ج', 'د'].map((a, k) => ({ ar: `${a}${i}`, id: `p${k}` })), answer: 0, explanation: 'x', ...x });
const RAW = { summary: [{ heading: 'Wudhu', arabic: 'الْوُضُوءُ', arabicTranslation: 'Wudhu', points: [{ nama: 'Hukumnya', isi: 'Wajib untuk shalat.', ar: 'الوضوء واجب', arti: 'Wudhu itu wajib' }, { nama: 'Kosong' }] }],
  quiz: [mcq(0, { quick: 'Wudhu itu [[wajib|sunnah|mubah]] untuk shalat.' }), mcq(1, { quick: 'tanpa lubang' }), mcq(2, { quick: '[[a|b]] dan [[c|d]]' }), mcq(3), mcq(4), mcq(5)] };
test('server: poin, arti, dan kalimat singkat dibersihkan, dan ikut terkirim ke teman seruang', () => {
  const d = cleanBattleQuiz(RAW); assert.equal(d.summary[0].points.length, 1); assert.equal(d.summary[0].body, 'Hukumnya: Wajib untuk shalat. الوضوء واجب (Wudhu itu wajib)');
  assert.deepEqual(d.quiz.map(q => q.quick), ['Wudhu itu [[wajib|sunnah|mubah]] untuk shalat.', ...Array(5).fill(undefined)]);
  const m = M.materiAi({ id: 'pdf-9', judul: 'Fiqh', data: d }); assert.equal(B.kurangArti(B.daftarBab(m)), false);
  const y = bukaMateri(JSON.parse(JSON.stringify(kemasMateri(m))), []); assert.deepEqual(y.ringkas[0].points, d.summary[0].points); assert.equal(y.ringkas[0].arabicTranslation, 'Wudhu'); assert.equal(y.soal[0].quick, d.quiz[0].quick);
});

test('server: terjemahan bacaan lama harus lengkap dan benar-benar Indonesia', async () => {
  const minta = [{ arabic: 'الطهارة', lines: ['الوضوء واجب', 'التيمم بدل'] }], sah = { hasil: [{ arabic: 'Bersuci', lines: ['Wudhu wajib', 'Tayammum pengganti'] }] };
  assert.deepEqual(cleanArti(sah, minta), [{ arabicTranslation: 'Bersuci', bodyTranslation: 'Wudhu wajib\nTayammum pengganti' }]);
  assert.equal(cleanArti({ hasil: [{ arabic: 'Bersuci', lines: ['cuma satu'] }] }, minta)[0].bodyTranslation, ''); assert.equal(cleanArti({ hasil: [{ arabic: 'الطهارة', lines: ['الوضوء واجب', 'x'] }] }, minta), null); assert.equal(cleanArti({}, minta), null);
  const asli = globalThis.fetch, kunci = {}, lihat = []; for (const [k, v] of Object.entries({ OPENROUTER_API_KEY: 'uji', SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'uji' })) { kunci[k] = process.env[k]; process.env[k] = v; }
  globalThis.fetch = async (url, init = {}) => { const u = String(url); if (u.includes('/rpc/')) lihat.push(JSON.parse(init.body).p_kind); return new Response(JSON.stringify(u.includes('/chat/completions') ? { choices: [{ message: { content: JSON.stringify(sah) }, finish_reason: 'stop' }] } : u.includes('/rpc/') ? true : [])); };
  try {
    let kode = 0, hasil = null; const res = { status: (c) => { kode = c; return res; }, json: (x) => { hasil = x; return res; } }, body = { arti: [{ arabic: 'الطهارة', body: 'الوضوء واجب\nالتيمم بدل' }] };
    await handleBattleQuiz({ code: 'UJI', tier: 'pro', memberTier: 'library' }, body, res, {}); assert.equal(kode, 200); assert.equal(hasil.data[0].arabicTranslation, 'Bersuci'); assert.ok(lihat.includes('battle_arti') && !lihat.includes('battle_quiz'));
    let tolak = 0; await handleBattleQuiz({ code: 'UJI', tier: 'pro', memberTier: 'free' }, body, res, { upgradeRequired: () => { tolak++; } }); assert.equal(tolak, 1);
    await handleBattleQuiz({ code: 'UJI', tier: 'pro', memberTier: 'library' }, { arti: [{}] }, res, {}); assert.equal(kode, 400);
  } finally { globalThis.fetch = asli; for (const [k, v] of Object.entries(kunci)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
});
