// Muraja'ah lintas materi: penjadwalan, pemilihan soal, pencatatan hasil, dan aksi 'ulang' di server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bahanDari, bobot, grupDari, hitung, jadwalBerikut, jawabanKuis, jatuhTempo, kunciTeks, pilihSesi, selang, sisaHari, terapkan, ujianGrup } from '../src/ulang-mesin.js';
import { bersihHasil, bersihUjian, handleUlang } from '../api/_lib/ai-partner/ulang.js';

const HARI = 86400000, now = Date.parse('2027-01-05T09:00:00Z'), hariIni = '2027-01-05';
const iso = (n) => new Date(now + n * HARI).toISOString();
const kuis = (n, p = 'Soal') => Array.from({ length: n }, (_, i) => ({ question: `${p} ${i}?`, options: ['a', 'b', 'c', 'd'], answer: i % 4, explanation: 'x' }));
const materi = (x = {}) => ({ id: 'set-1', title: 'Bab Thaharah', maddah_id: 'fiqh', progress: {}, ...x });
const baris = () => { let i = 7; return () => { i = (i * 16807) % 2147483647; return i / 2147483647; }; };

test('sisa hari dan tanggal ujian per kelompok', () => {
  assert.equal(sisaHari('2027-01-08', hariIni), 3);
  assert.equal(sisaHari('2027-01-04', hariIni), -1);
  assert.equal(sisaHari('besok', hariIni), null);
  assert.equal(sisaHari(null, hariIni), null);
  assert.equal(grupDari({ id: 'a', maddah_id: 'fiqh' }), 'fiqh');
  assert.equal(grupDari({ id: 'a', maddah_id: 'mandiri' }), 's:a');
  const sets = [{ id: 'a' }, { id: 'b' }];
  assert.equal(ujianGrup('fiqh', sets, { fiqh: '2027-01-20', b: '2027-01-10' }, hariIni), '2027-01-20', 'tanggal maddahnya sendiri menang');
  assert.equal(ujianGrup('fiqh', sets, { a: '2027-01-20', b: '2027-01-10' }, hariIni), '2027-01-10', 'yang terdekat');
  assert.equal(ujianGrup('fiqh', sets, { fiqh: '2027-01-02', b: '2027-01-10' }, hariIni), '2027-01-10', 'yang sudah lewat tidak dipakai');
  assert.equal(ujianGrup('fiqh', sets, { fiqh: '2027-01-02' }, hariIni), '2027-01-02');
  assert.equal(ujianGrup('s:a', [{ id: 'a' }], { mandiri: '2027-01-09' }, hariIni), '2027-01-09');
  assert.equal(ujianGrup('fiqh', sets, { mandiri: '2027-01-09' }, hariIni), null);
  assert.equal(ujianGrup('fiqh', sets, undefined, hariIni), null);
});

test('semua jenis latihan jadi bahan, yang rusak dan kembar dibuang', () => {
  const b = bahanDari(materi({
    flashcards: [{ q: 'الطهارة', a: 'Bersuci' }, { q: '...', a: 'x' }, { q: 'الطهارة', a: 'kembar' }],
    quiz: [...kuis(2), { question: 'rusak', options: ['a'], answer: 3 }],
    glossary: [{ ar: 'الطهارة', makna: 'sudah jadi kartu' }, { ar: 'النجاسة', makna: 'Najis', jenis: 'isim' }],
    essays: [{ soal_ar: 'عرف الطهارة', poin: ['lughatan', 'istilahan'] }, { soal_ar: 'tanpa poin', poin: [] }],
    progress: { tf_quiz: [{ statement: 'الماء طاهر', answer: true }, { statement: 'x', answer: 'ya' }] },
  }));
  assert.deepEqual(b.map(x => x.jenis), ['kartu', 'kuis', 'kuis', 'bs', 'mufradat', 'tahriri']);
  assert.ok(b.every(x => !x.pernah && !x.lemah));
  assert.equal(new Set(b.map(x => x.k)).size, b.length);
  assert.deepEqual(bahanDari({ id: 'x' }), []);
  assert.deepEqual(bahanDari({ id: 'x', progress: null, quiz: 'rusak' }), []);
});

test('bukti belajar yang lama terbaca: kuis salah, kartu berjadwal, nilai tahriri', () => {
  const b = bahanDari(materi({
    flashcards: [{ q: 'satu', a: 'x', box: 4, due: iso(3) }, { q: 'dua', a: 'x', box: 1, due: iso(-1) }],
    quiz: kuis(3), quiz_best_score: 2,
    essays: [{ soal_ar: 'س١', poin: ['a'] }, { soal_ar: 'س٢', poin: ['a'] }],
    essay_attempts: [{ index: 0, skor: 9, at: iso(-9) }, { index: 0, skor: 4, at: iso(-1) }, { index: 1, skor: 8, at: iso(-1) }],
    progress: { quiz_wrong: [1] },
  }));
  assert.deepEqual(b.map(x => x.kotak), [4, 1, 2, 1, 2, 1, 3]);
  assert.deepEqual(b.map(x => x.lemah), [false, true, false, true, false, true, false]);
  const h = hitung(b, null, now);
  assert.deepEqual(h, { total: 7, kuat: 1, sedang: 3, lemah: 3, baru: 0, perlu: 5 });
});

test('jarak ulang memendek mendekati ujian', () => {
  const hari = (st) => (st.tempo - now) / HARI;
  assert.deepEqual([1, 2, 3, 4, 5].map(k => hari(jadwalBerikut(k, true, null, now))), [1, 3, 7, 14, 14]);
  assert.equal(hari(jadwalBerikut(4, true, 10, now)), 5);
  assert.equal(hari(jadwalBerikut(4, true, 2, now)), 1);
  assert.equal(hari(jadwalBerikut(4, true, 0, now)), 1);
  assert.equal(hari(jadwalBerikut(4, true, -3, now)), 14, 'ujian yang sudah lewat tidak berpengaruh');
  assert.deepEqual(jadwalBerikut(5, false, 10, now), { kotak: 1, tempo: now, terakhir: now });
});

test("menjelang ujian: H-3 yang belum kuat, H-1 semuanya, ujian lewat tidak menagih", () => {
  const kuat = { pernah: true, kotak: 5, tempo: now + 9 * HARI, terakhir: now - 2 * HARI };
  const sedang = { ...kuat, kotak: 2 };
  assert.equal(jatuhTempo(sedang, 5, now), false);
  assert.equal(jatuhTempo(sedang, 3, now), true);
  assert.equal(jatuhTempo(kuat, 3, now), false);
  assert.equal(jatuhTempo(kuat, 1, now), true);
  assert.equal(jatuhTempo({ ...kuat, terakhir: now - HARI / 8 }, 1, now), false, 'baru saja diulang hari ini');
  assert.equal(jatuhTempo({ ...kuat, tempo: now - HARI }, -1, now), false);
  assert.equal(jatuhTempo({ ...kuat, pernah: false }, 1, now), false);
});

test('urutan: pernah salah, hampir lupa, lalu yang belum pernah; ujian dekat didahulukan', () => {
  const lemah = { pernah: true, lemah: true, kotak: 1, tempo: now - 1, terakhir: 0 }, lupa = { ...lemah, lemah: false, kotak: 3 }, baru = { pernah: false, kotak: 1 };
  const w = (b, sisa = null) => bobot(b, sisa, now);
  assert.ok(w(lemah) > w(lupa) && w(lupa) > w(baru) && w(baru) > w({ ...lupa, tempo: now + HARI }));
  assert.ok(w(lupa, 2) > w(lupa, 20) && w(lupa, 20) > w(lupa));
  assert.ok(w(baru, 1) > w({ ...lupa, tempo: now + HARI, terakhir: now }, 1));
});

const banyak = (grup, jenis, n, x = {}) => Array.from({ length: n }, (_, i) => ({ k: `${grup}-${jenis}-${i}`, jenis, grup, sisa: null, pernah: false, kotak: 1, tempo: 0, terakhir: 0, ...x }));

test('satu sesi: jumlah pas, tahriri dibatasi, maddah diselang', () => {
  const s = pilihSesi([...banyak('a', 'tahriri', 30), ...banyak('a', 'kuis', 30), ...banyak('b', 'mufradat', 30), ...banyak('b', 'kartu', 30)], { jumlah: 20, now, rand: baris() });
  assert.equal(s.length, 20);
  assert.equal(new Set(s.map(x => x.k)).size, 20);
  assert.ok(s.filter(x => x.jenis === 'tahriri').length <= 8);
  assert.ok(s.filter(x => ['kartu', 'mufradat'].includes(x.jenis)).length <= 5, 'terutama soal');
  const hafal = pilihSesi([...banyak('a', 'kartu', 30, { pernah: true, lemah: true }), ...banyak('a', 'kuis', 6)], { jumlah: 20, now, rand: baris() });
  assert.deepEqual([hafal.length, hafal.filter(x => x.jenis === 'kuis').length], [20, 6], 'soalnya habis: sisanya diisi hafalan');
  assert.equal(pilihSesi(banyak('a', 'tahriri', 30), { jumlah: 20, now }).length, 20, 'kalau hanya ada tahriri, tetap penuh');
  assert.deepEqual(pilihSesi([], { now }), []);
  const sl = selang([...banyak('a', 'kuis', 5), ...banyak('b', 'kuis', 4)]).map(x => x.grup).join('');
  assert.equal(sl, 'ababababa');
});

test('soal berbahasa Arab didahulukan; khusus soal imtihan, tahriri tidak dibatasi', () => {
  const s = pilihSesi([...banyak('a', 'kuis', 30, { indo: true, pernah: true, lemah: true }), ...banyak('a', 'tahriri', 6), ...banyak('a', 'bs', 5)], { jumlah: 20, now, rand: baris() });
  assert.equal(s.length, 20);
  assert.deepEqual([s.filter(x => x.jenis === 'tahriri').length, s.filter(x => x.jenis === 'bs').length], [6, 5], 'yang Arab masuk semua, yang Indonesia mengisi sisanya');
  assert.equal(pilihSesi([...banyak('a', 'tahriri', 30), ...banyak('a', 'bs', 30, { pernah: true, lemah: true })], { jumlah: 40, imtihan: true, semua: true, now }).length, 40);
  assert.equal(pilihSesi([...banyak('a', 'tahriri', 10, { pernah: true, lemah: true }), ...banyak('a', 'bs', 30)], { jumlah: 10, imtihan: true, semua: true, now }).filter(x => x.jenis === 'tahriri').length, 10);
});

test('sesi harian tidak memasukkan yang belum waktunya; latihan tambahan boleh', () => {
  const nanti = banyak('a', 'kartu', 3, { pernah: true, kotak: 3, tempo: now + 2 * HARI, terakhir: now });
  const lewat = banyak('b', 'kartu', 3, { sisa: -2 });
  assert.equal(pilihSesi([...nanti, ...lewat], { now }).length, 0);
  assert.equal(pilihSesi([...nanti, ...lewat], { now, semua: true }).length, 6);
  const campur = pilihSesi([...banyak('a', 'kartu', 40), ...banyak('a', 'kuis', 5, { pernah: true, lemah: true })], { jumlah: 10, now, rand: baris() });
  assert.equal(campur.filter(x => x.jenis === 'kuis').length, 5, 'semua yang pernah salah ikut');
});

test('hasil dicatat, tidak dobel, dan daftar salah milik tab Kuis tidak disentuh', () => {
  const set = materi({ flashcards: [{ q: 'satu', a: 'x', box: 1, due: null }], quiz: kuis(2), quiz_best_score: 1, progress: { quiz_wrong: [0], summary_read: true, ulang: { klama: [3, 1, 1] } } });
  const [kartu, s0, s1] = bahanDari(set);
  const hasil = [{ k: kartu.k, benar: true, at: now }, { k: s0.k, benar: true, at: now }, { k: s1.k, benar: false, at: now }, { k: 'khilang', benar: true, at: now }];
  const p = terapkan(set, hasil, null);
  assert.equal(p.diterapkan, 3);
  assert.equal(p.flashcards[0].box, 2);
  assert.equal(p.flashcards[0].due, iso(1));
  assert.deepEqual(p.progress.quiz_wrong, [0]);
  assert.equal(p.progress.summary_read, true);
  assert.equal(p.progress.ulang.klama, undefined, 'catatan soal yang sudah tidak ada dibuang');
  assert.equal(set.flashcards[0].box, 1, 'materi asal tidak diubah');
  const sesudah = { ...set, ...p };
  assert.equal(terapkan(sesudah, hasil, null), null, 'terkirim dua kali');
  const b = bahanDari(sesudah);
  assert.deepEqual(b.map(x => [x.kotak, x.pernah]), [[2, true], [2, true], [1, true]]);
});

test('salah lalu benar di sesi yang sama: besok ditanya lagi, bukan hari ini', () => {
  const set = materi({ quiz: kuis(1) }), [b] = bahanDari(set);
  const p = terapkan(set, [{ k: b.k, benar: true, at: now + 20000 }, { k: b.k, benar: false, at: now }], null);
  assert.equal(p.diterapkan, 2);
  const [x] = bahanDari({ ...set, ...p });
  assert.equal(x.kotak, 2);
  assert.equal(jatuhTempo(x, null, now + 60000), false);
  assert.equal(jatuhTempo(x, null, now + 1.1 * HARI), true);
  assert.equal(p.progress.quiz_wrong, undefined);
});

test('kuis dibaca sebagai tanya-jawab: jawaban benarnya saja, kecuali jawabannya merujuk pilihan lain', () => {
  assert.deepEqual(jawabanKuis({ options: ['Suci', 'Najis'], answer: 1 }), { jawaban: 'Najis', lain: [] });
  assert.deepEqual(jawabanKuis({ options: ['Suci', 'Menyucikan', 'Semua jawaban benar'], answer: 2 }).lain, ['Suci', 'Menyucikan']);
  assert.deepEqual(jawabanKuis({ options: ['أ', 'ب', 'كل ما سبق'], answer: 2 }).lain, ['أ', 'ب']);
  assert.deepEqual(jawabanKuis({ options: ['Semua jawaban benar', 'Suci'], answer: 1 }).lain, []);
});

test('soal yang dibuat ulang tidak mewarisi catatan lama', () => {
  const set = materi({ quiz: kuis(1) }), [b] = bahanDari(set);
  const p = terapkan(set, [{ k: b.k, benar: true, at: now }], null);
  const [baru] = bahanDari({ ...set, ...p, quiz: kuis(1, 'Soal lain') });
  assert.equal(baru.pernah, false);
  assert.notEqual(kunciTeks('a b'), kunciTeks('a c'));
  assert.equal(kunciTeks(' a   b '), kunciTeks('a b'));
});

test('nilai tahriri dari AI yang lebih baru mengalahkan catatan muraja\'ah', () => {
  const dasar = materi({ essays: [{ soal_ar: 'س١', poin: ['a'] }] }), [b] = bahanDari(dasar);
  const p = terapkan(dasar, [{ k: b.k, benar: true, at: now }], null);
  assert.equal(bahanDari({ ...dasar, ...p })[0].kotak, 2);
  assert.equal(bahanDari({ ...dasar, ...p, essay_attempts: [{ index: 0, skor: 3, at: iso(1) }] })[0].lemah, true);
});

test('masukan dari browser dibersihkan', () => {
  const h = bersihHasil([{ set: 'a', k: 'k1', benar: true, at: now + 9 * HARI }, { set: 'a', k: 'k1', benar: 'ya', at: now }, null, { set: 1, k: 'k', benar: true, at: 1 }, { set: 'a', k: 'k2', benar: false, at: 5 }], now);
  assert.deepEqual(h.map(x => x.at), [now, now - 14 * HARI]);
  assert.deepEqual(bersihHasil('x', now), []);
  assert.deepEqual(bersihUjian({ fiqh: '2027-01-10', x: 'besok' }), { fiqh: '2027-01-10' });
  assert.deepEqual(bersihUjian(['2027-01-10']), {});
});

const server = (rows, hadiah = {}) => {
  const simpan = [];
  const deps = {
    now, beriHadiah: async () => null, tawaran: async () => null, ...hadiah, ambilSemua: async () => rows, getOwnedSet: async (code, id) => rows.find(r => r.id === id) || null,
    updateSet: async (code, id, patch) => { simpan.push([code, id, Object.keys(patch).sort()]); Object.assign(rows.find(r => r.id === id), patch); },
  };
  const panggil = async (body) => { let out; await handleUlang({ code: 'MSR-1' }, { hari: hariIni, ...body }, { status: () => ({ json: (d) => { out = d; } }) }, deps); return out; };
  return { panggil, simpan };
};

test('server: buka → sesi → catat → buka lagi', async () => {
  const rows = [materi({ quiz: kuis(8) }), materi({ id: 'set-2', title: 'Bab Shalat', quiz: kuis(4, 'Shalat') }), materi({ id: 'set-3', title: 'Lepas', maddah_id: null, glossary: [{ ar: 'النحو', makna: 'Nahwu', jenis: 'isim' }] }), materi({ id: 'set-4', title: 'Kosong', maddah_id: 'nahwu' })];
  const { panggil, simpan } = server(rows);
  const a = (await panggil({ op: 'buka', ujian: { fiqh: '2027-01-08' } })).data;
  assert.deepEqual(a.map(g => [g.id, g.total, g.baru, g.sisa]), [['fiqh', 12, 12, 3], ['s:set-3', 1, 1, null], ['nahwu', 0, 0, null]]);
  assert.deepEqual(a[0].materi.map(m => [m.total, m.tahriri]), [[8, 0], [4, 0]]);

  const s = (await panggil({ op: 'sesi', jumlah: 40 })).data;
  assert.equal(s.length, 13);
  assert.equal(s.find(x => x.jenis === 'mufradat').kata, 'isim');
  assert.ok(s.every(x => x.k && x.set && x.judul && x.jenis));
  assert.equal((await panggil({ op: 'sesi', jumlah: 40, set: 'set-2' })).data.length, 12, 'materi dibuka bersama maddahnya');
  assert.equal((await panggil({ op: 'sesi', set: 'tidak-ada' })).data.length, 0);
  assert.equal((await panggil({ op: 'sesi', jumlah: 5, grup: 'fiqh' })).data.length, 5);

  const hasil = s.map((x, i) => ({ set: x.set, k: x.k, benar: i % 2 === 0, at: now - 1000 + i }));
  assert.equal((await panggil({ op: 'catat', hasil })).data.diterapkan, 13);
  assert.equal(simpan.length, 3);
  assert.ok(simpan.every(([code, , kolom]) => code === 'MSR-1' && !kolom.includes('diterapkan')));
  assert.equal((await panggil({ op: 'catat', hasil })).data.diterapkan, 0);
  const b = (await panggil({ op: 'buka' })).data;
  assert.equal(b.reduce((n, g) => n + g.lemah, 0), 6);
  assert.equal(b.reduce((n, g) => n + g.baru, 0), 0);
  assert.equal(b.reduce((n, g) => n + g.perlu, 0), 6);
  assert.equal(b.reduce((n, g) => n + g.besok, 0), 7);
});

test('server: soal imtihan satu materi saja, dan hanya yang baru dibuat', async () => {
  const essays = (n, p) => Array.from({ length: n }, (_, i) => ({ soal_ar: `عرف ${p} ${'ا'.repeat(i + 1)}`, poin: ['a'] }));
  const rows = [materi({ quiz: kuis(3), essays: essays(7, 'الطهارة'), glossary: [{ ar: 'النجاسة', makna: 'Najis' }], progress: { tf_quiz: [{ statement: 'الماء طاهر', answer: true }] } }), materi({ id: 'set-2', essays: essays(4, 'الصلاة') })];
  const { panggil } = server(rows);
  const [g] = (await panggil({ op: 'buka' })).data;
  assert.deepEqual(g.materi.map(m => [m.tahriri, m.imtihan]), [[7, 8], [4, 4]]);
  const isi = { op: 'sesi', materi: 'set-1', imtihan: true, semua: true, jumlah: 40 };
  const a = (await panggil(isi)).data;
  assert.deepEqual([a.length, [...new Set(a.map(x => x.set))], [...new Set(a.map(x => x.jenis))].sort()], [8, ['set-1'], ['bs', 'tahriri']]);
  await panggil({ op: 'catat', hasil: a.slice(0, 6).map(x => ({ set: x.set, k: x.k, benar: true, at: now })) });
  const b = (await panggil({ ...isi, baru: true })).data;
  assert.deepEqual(b.map(x => x.k).sort(), a.slice(6).map(x => x.k).sort());
  assert.equal((await panggil({ ...isi, materi: 'punya-orang' })).data.length, 0);
});

test('server: hadiah dihitung dari hafalan yang ditandai di muraja\'ah, bukan dari kuis yang pernah dikerjakan', async () => {
  const minta = [];
  const rows = [materi({ quiz: kuis(8), quiz_best_score: 8 })];
  const { panggil } = server(rows, { beriHadiah: async (code, x) => { minta.push([code, x.ditandai, x.tersedia]); return x.ditandai >= 5 ? { status: 'ok', tokens: 5000 } : null; }, tawaran: async () => ({ tokens: 5000 }) });
  assert.deepEqual((await panggil({ op: 'buka' })).hadiah, { tokens: 5000 });
  const s = (await panggil({ op: 'sesi', jumlah: 8, semua: true })).data;
  const catat = (a, b) => panggil({ op: 'catat', hasil: s.slice(a, b).map(x => ({ set: x.set, k: x.k, benar: false, at: now })) });
  assert.equal((await catat(0, 3)).data.hadiah, undefined);
  assert.equal((await catat(0, 3)).data.diterapkan, 0);
  assert.deepEqual((await catat(3, 5)).data, { diterapkan: 2, hadiah: { status: 'ok', tokens: 5000 } });
  assert.deepEqual(minta, [['MSR-1', 3, 8], ['MSR-1', 5, 8]]);
});

test('aksi ulang gratis: tidak memotong token dan tidak dikunci untuk akun gratis', () => {
  const src = readFileSync(new URL('../api/ai-partner.js', import.meta.url), 'utf8');
  assert.match(src, /case 'ulang':/);
  assert.doesNotMatch(src.match(/const COST_KIND = \{[\s\S]*?\};/)[0], /\bulang'?:/);
  assert.doesNotMatch(src.match(/const PRO_ONLY_ACTIONS = .*/)[0], /'ulang'/);
});
