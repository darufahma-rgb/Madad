// Jawaban Arab yang mudah dihafal: sumbernya, penjaga ayat/hadits, dan aksi 'ulang-arab' di server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jawabanArab, kebanyakanArab, pasanganModel } from '../src/hafalan-arab.js';
import { bahanDari } from '../src/ulang-mesin.js';
import { tipsSoal } from '../src/tips-jawab.js';
import { bersihHafalan, handleUlangArab, kutipanSah, MAKS_ARAB, perluArab } from '../api/_lib/ai-partner/hafalan.js';
import { cleanEssays } from '../api/_lib/ai-partner/sanitize.js';
import { normalizeText } from '../api/_lib/ai-partner/chunks.js';
import { HAFALAN_PROMPT, PROMPTS } from '../api/_lib/ai-partner/prompts.js';

const A = 'الطَّهَارَةُ لُغَةً: النَّظَافَةُ.', B = 'وَاصْطِلَاحًا: رَفْعُ الْحَدَثِ.';

test('soal lama: pasangan Arab dan terjemah diambil dari jawaban model', () => {
  assert.deepEqual(pasanganModel(`**Definisi**\n\n> ${A}\n↳ Bersuci secara bahasa: kebersihan.\n\n> **${B}**\n> ↳ Secara istilah: mengangkat hadats.`),
    [{ ar: A, id: 'Bersuci secara bahasa: kebersihan.' }, { ar: B, id: 'Secara istilah: mengangkat hadats.' }]);
  assert.deepEqual(pasanganModel(`> ${A}\n> ${B}\n↳ gabungan`), [{ ar: `${A} ${B}`, id: 'gabungan' }], 'kutipan dua baris = satu');
  assert.deepEqual(pasanganModel(`> ${A}\\n↳ arti`), [{ ar: A, id: 'arti' }], 'baris baru yang tertulis \\n');
  assert.deepEqual(pasanganModel('Hanya penjelasan Indonesia.\n> kutipan Indonesia'), []);
  assert.deepEqual(pasanganModel(null), []);
});

test('urutan sumber: buatan khusus, bawaan soal, lalu jawaban model', () => {
  const model = `> ${A}\n↳ arti`;
  assert.deepEqual(jawabanArab({ arab: [{ ar: B, id: 'b' }], hafalan: [{ ar: A, id: 'a' }], jawaban_model: model }), { baris: [{ ar: B, id: 'b' }], mudah: true });
  assert.equal(jawabanArab({ hafalan: [{ ar: A, id: 'a' }], jawaban_model: model }).mudah, true);
  assert.deepEqual(jawabanArab({ jawaban_model: model }), { baris: [{ ar: A, id: 'arti' }], mudah: false });
  assert.deepEqual(jawabanArab({ q: 'x', a: 'y' }), { baris: [], mudah: false });
  assert.ok(kebanyakanArab(A)); assert.ok(!kebanyakanArab("Sababiyyah: رعينا yang artinya hujan")); assert.ok(!kebanyakanArab(''));
});

test('ayat dan hadits hanya lolos bila teksnya ada di sumber', () => {
  const sumber = normalizeText('قال تعالى: إن الله يحب التوابين. وحديث: إنما الأعمال بالنيات');
  assert.ok(kutipanSah('قَالَ تَعَالَى: ﴿إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ﴾', sumber));
  assert.ok(!kutipanSah('قَالَ تَعَالَى: ﴿وَأَقِيمُوا الصَّلَاةَ﴾', sumber), 'ayat yang tidak ada di materi');
  assert.ok(!kutipanSah('قَالَ تَعَالَى: وَأَقِيمُوا الصَّلَاةَ', sumber), 'mengaku firman tanpa tanda kutip');
  assert.ok(!kutipanSah('لِقَوْلِهِ تَعَالَى: وَأَقِيمُوا الصَّلَاةَ', sumber));
  assert.ok(!kutipanSah('الدَّلِيلُ: «الدِّينُ النَّصِيحَةُ»', sumber));
  assert.ok(kutipanSah('الدَّلِيلُ: «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ»', sumber));
  assert.ok(kutipanSah(A, sumber), 'kalimat biasa tidak perlu ada di sumber');
});

test('hasil AI dibersihkan', () => {
  assert.deepEqual(bersihHafalan([{ ar: `1. ${A}`, id: ' Bersih ' }, { ar: `${B} yaitu hadats`, id: 'campur Latin' }, { ar: 'Bersuci', id: '' }, null, { ar: '﴿وأقيموا الصلاة﴾', id: 'x' }], ''), [{ ar: A, id: 'Bersih' }]);
  assert.deepEqual(bersihHafalan('rusak', ''), []);
  assert.equal(bersihHafalan(Array.from({ length: 12 }, () => ({ ar: A, id: 'a' })), '').length, 8);
  const [baru, tanpa] = cleanEssays([{ soal_ar: 'عرف الطهارة', poin: ['a'], hafalan: [{ ar: A, id: 'a' }] }, { soal_ar: 'عرف الحدث', poin: ['a'] }], '');
  assert.deepEqual(baru.hafalan, [{ ar: A, id: 'a' }]);
  assert.ok(!('hafalan' in tanpa));
});

const materi = (x = {}) => ({
  id: 'set-1', title: 'Thaharah', content: 'الطهارة', maddah_id: 'fiqh',
  flashcards: [{ q: 'Apa itu thaharah?', a: 'Bersuci' }, { q: 'ما الطهارة؟', a: A }],
  quiz: [{ question: 'Thaharah artinya?', options: ['Kotor', 'Bersih', 'a', 'b'], answer: 1, explanation: 'x' }],
  glossary: [{ ar: 'الحدث', makna: 'hadats' }], essays: [{ soal_ar: 'عرف الطهارة', poin: ['bahasa', 'istilah'], jawaban_model: `> ${A}\n↳ arti` }],
  progress: { summary_read: true }, ...x,
});

test('yang perlu dibuatkan: kartu dan kuis berjawaban Indonesia, dan soal tahriri tanpa versi mudah', () => {
  assert.deepEqual(bahanDari(materi()).map(b => [b.jenis, perluArab(b)]), [['kartu', true], ['kartu', false], ['kuis', true], ['mufradat', false], ['tahriri', true]]);
});

const server = (row, jawab, x = {}) => {
  const log = { ai: 0, simpan: 0, pesan: null };
  const deps = {
    getOwnedSet: async (code, id) => (id === row.id ? structuredClone(row) : null), updateSet: async (code, id, patch) => { log.simpan++; Object.assign(row, patch); },
    takeQuota: async () => null, quotaExceeded: (res) => res.status(429).json({ ok: false, error: 'quota' }), resolveModels: async () => ({ default: 'm' }),
    chargeOnSuccess: (fn) => fn(), callAIJson: async (o) => { log.ai++; log.pesan = JSON.parse(o.messages[0].content); return jawab(log.pesan, row); }, ...x,
  };
  const panggil = async (body) => { let out; await handleUlangArab({ code: 'MSR-1' }, { set_id: 'set-1', ...body }, { status: (s) => ({ json: (d) => { out = { status: s, ...d }; } }) }, deps); return out; };
  return { panggil, log };
};
const semua = (tugas) => tugas.map(t => ({ no: t.no, hafalan: [{ ar: A, id: 'a' }, { ar: B, id: 'b' }] }));

test('server: dibuat sekali, tersimpan, dan muncul lagi di sesi berikutnya tanpa AI', async () => {
  const row = materi(), k = bahanDari(row).map(b => b.k), { panggil, log } = server(row, semua);
  const a = await panggil({ k });
  assert.deepEqual(Object.keys(a.data).sort(), [k[0], k[2], k[4]].sort());
  assert.match(log.pesan[2].jawaban, /bahasa\nistilah/);
  assert.equal(row.progress.summary_read, true);
  const b = bahanDari(row);
  assert.deepEqual(b[0].isi.arab, [{ ar: A, id: 'a' }, { ar: B, id: 'b' }]);
  assert.deepEqual(b.map(x => x.k), k, 'kunci soal tidak berubah, jadi catatan hafalannya aman');
  assert.ok(b.every(x => !perluArab(x)));
  assert.deepEqual((await panggil({ k })).data, a.data);
  assert.equal(log.ai, 1);
});

test('server: tanda hafal yang masuk selama AI bekerja tidak hilang', async () => {
  const row = materi(), k = bahanDari(row).map(b => b.k);
  const { panggil } = server(row, (t, r) => { r.progress = { ...r.progress, ulang: { [k[0]]: [2, 1, 1] } }; return semua(t); });
  await panggil({ k: [k[0]] });
  assert.deepEqual(row.progress.ulang, { [k[0]]: [2, 1, 1] });
  assert.ok(row.progress.ulang_arab[k[0]]);
});

test('server: hasil rusak tidak disimpan, kuota habis tidak memanggil AI, permintaan dibatasi', async () => {
  const row = materi(), k = bahanDari(row).map(b => b.k);
  const rusak = server(row, () => [{ no: 1, hafalan: [{ ar: 'latin', id: '' }] }, { no: 99, hafalan: [{ ar: A, id: '' }] }]);
  await assert.rejects(rusak.panggil({ k }), /AI gagal/);
  assert.equal(rusak.log.simpan, 0);
  const habis = server(row, semua, { takeQuota: async () => 'user' });
  assert.equal((await habis.panggil({ k })).status, 429);
  assert.equal(habis.log.ai, 0);
  assert.equal((await habis.panggil({ k, set_id: 'lain' })).status, 404);
  assert.deepEqual((await habis.panggil({ k: 'x' })).data, {});
  const banyak = materi({ quiz: Array.from({ length: 30 }, (_, i) => ({ question: `Soal ${i}`, options: ['a', 'b'], answer: 0 })) });
  const s = server(banyak, semua);
  await s.panggil({ k: bahanDari(banyak).map(b => b.k) });
  assert.equal(s.log.pesan.length, MAKS_ARAB);
});

test('tips menghitung kalimat yang tampil bernomor', () => {
  const p = { jenis: 'tahriri', k: 'a', soal_ar: 'اذكر شروط الوضوء', poin: ['1', '2', '3', '4'], hafalan: [{ ar: A }, { ar: B }] };
  assert.equal(tipsSoal(p).nilai.n, 2);
  assert.equal(tipsSoal({ ...p, hafalan: undefined }).nilai.n, 4);
});

test('aturannya dipakai di soal baru dan di pembuatan ulang; aksinya khusus pelanggan dan memotong token', () => {
  for (const p of [PROMPTS.essays, HAFALAN_PROMPT]) { assert.match(p, /Aturan hafalan/); assert.match(p, /"hafalan":\[\{"ar":"\.\.\.","id":"\.\.\."\}\]/); }
  const src = readFileSync(new URL('../api/ai-partner.js', import.meta.url), 'utf8');
  assert.match(src.match(/const COST_KIND = \{[\s\S]*?\};/)[0], /'ulang-arab': 'generate'/);
  assert.match(src.match(/const PRO_ONLY_ACTIONS = .*/)[0], /'ulang-arab'/);
});
