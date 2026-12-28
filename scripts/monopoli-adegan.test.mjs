// Adegan (cutscene) Talqeeh Boardgame: tiap kejadian, pilihan, dan tempat punya naskah yang bisa dimainkan.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import { PETA, petakPeta } from '../src/monopoli-peta.js';
import { ADEGAN_KEJUTAN, NAMA_TEMPAT, adeganUntuk } from '../src/monopoli-adegan.js';
import { ALAT, LATAR, ORANG, adaAlat, rakitAlat } from '../src/monopoli-alat.js';
import { TEMPAT } from '../src/monopoli-tempat.js';
import { Rakit } from '../src/monopoli-mainan.js';
import { SEKALI } from '../src/monopoli-gerak.js';
import { MUKA } from '../src/monopoli-wajah.js';
import { cerita } from '../src/monopoli-cerita.js';

const semua = [
  ...M.KEJUTAN.flatMap((k, i) => [[`kejutan ${i}`, { kejutan: i }], ...(k.pilihan || []).map((_, n) => [`kejutan ${i} pilihan ${n}`, { kejutan: i, pilih: n }])]),
  ...NAMA_TEMPAT.map(n => [n, { tempat: n }]),
];
const AKU = { laku: 2, jalan: 3, bawa: 1, lepas: 0 }, LAIN = ['ke', 'jalan', 'lompat', 'goyang', 'putar', 'besar', 'padam', 'muncul', 'hilang'];
const EFEK = ['koin', 'pesta', 'asap', 'debu', 'air', 'salju', 'cincin', 'kilat', 'bunyi'], BUNYI = ['benar', 'salah', 'langkah', 'hadiah', 'beli', 'menang', 'giliran', 'markaz', 'rebut', 'awas', 'lagi', 'koin', 'bayar', 'daya', 'emot', 'muncul'];

test('tiap kartu Kejutan, tiap pilihannya, dan tiap petak di semua map punya adegan', () => {
  assert.equal(ADEGAN_KEJUTAN.length, M.KEJUTAN.length);
  M.KEJUTAN.forEach((k, i) => assert.equal(ADEGAN_KEJUTAN[i].hasil?.length || 0, k.pilihan?.length || 0, k.teks));
  for (const id of Object.keys(PETA)) for (const p of petakPeta(id)) if (p.jenis !== 'kejutan') { assert.ok(adeganUntuk({ tempat: p.nama }), `${id} ${p.nama}`); assert.ok(cerita(p.nama), p.nama); }
  assert.equal(adeganUntuk({ kejutan: 999 }), null); assert.equal(adeganUntuk({ tempat: 'Entah' }), null); assert.equal(adeganUntuk({ kejutan: 0, pilih: 1 }), null);
});

test('di tempat yang tanahnya air, karakternya berdiri di pasir', () => {
  for (const [nama, [tanah]] of Object.entries(TEMPAT)) assert.equal(adeganUntuk({ tempat: nama }).latar, tanah === TEMPAT['Sungai Nil'][0] ? 'tepi' : 'polos', nama);
});

test('naskahnya hanya memakai benda, orang, gerakan, dan perintah yang ada', () => {
  for (const [nama, apa] of semua) {
    const A = adeganUntuk(apa), id = [...Object.keys(A.benda || {}), ...Object.keys(A.orang || {})]; assert.ok(LATAR[A.latar], nama); assert.ok(!id.includes('aku') && new Set(id).size === id.length, nama);
    for (const [alat] of Object.values(A.benda || {})) { const [n, isi] = [].concat(alat); assert.ok(adaAlat(n), `${nama}: ${n}`); if (n === 'tempat') assert.ok(TEMPAT[isi], isi); }
    for (const [jenis] of Object.values(A.orang || {})) assert.ok(ORANG[jenis], `${nama}: ${jenis}`);
    for (const [t, siapa, perintah, ...isi] of A.alur) {
      assert.ok(t >= 0 && t < A.lama - 0.2, `${nama}: ${perintah} di detik ${t}`);
      if (siapa === '*') { assert.ok(EFEK.includes(perintah), `${nama}: ${perintah}`); if (perintah === 'bunyi') assert.ok(BUNYI.includes(isi[0]), isi[0]); else assert.ok(isi.flat().every(Number.isFinite), `${nama}: ${perintah}`); }
      else if (siapa === 'aku') { assert.ok(isi.length >= AKU[perintah], `${nama}: ${perintah}`); if (perintah === 'laku') { assert.ok(SEKALI.includes(isi[0]), isi[0]); assert.ok(isi[1] in MUKA, isi[1]); } }
      else { assert.ok(id.includes(siapa), `${nama}: ${siapa}`); assert.ok(LAIN.includes(perintah), `${nama}: ${perintah}`); assert.ok(isi.every(Number.isFinite), `${nama}: ${siapa} ${perintah}`); }
    }
  }
});

test('semuanya di atas panggung, karakternya selalu bergerak, dan lamanya wajar', () => {
  const di = (x, z) => Math.abs(x) <= 3.3 && z >= -2.7 && z <= 2.5;
  for (const [nama, apa] of semua) {
    const A = adeganUntuk(apa); assert.ok(A.lama >= 2.4 && A.lama <= 4, nama); assert.ok(di(...A.aku), nama); assert.ok(A.alur.some(a => a[1] === 'aku' && a[2] === 'laku' && a[0] < 2.1), nama);
    for (const [id, [, x, z]] of Object.entries({ ...A.benda, ...A.orang })) assert.ok(di(x, z), `${nama}: ${id}`);
    for (const [, id, p, ...i] of A.alur) if (p === 'ke') assert.ok(di(i[0], i[2]), `${nama}: ${id} ke`); else if (p === 'jalan') assert.ok(di(i[0], i[1]), `${nama}: ${id} jalan`);
    // Orang tidak berdiri menutupi karakternya.
    for (const [id, [, x, z]] of Object.entries(A.orang || {})) assert.ok(Math.hypot(x - A.aku[0], z - A.aku[1]) > 0.7, `${nama}: ${id} terlalu dekat`);
  }
});

test('tiap benda, orang, dan latar bisa dirakit dan tetap ringan, siang dan malam', () => {
  const segitiga = (malam, f) => { const r = new Rakit(malam); f(r); const g = [r.padat.length && r.jadi(), r.jadiNyala()].filter(Boolean); return g.reduce((n, x) => { const p = x.attributes.position; assert.ok([...p.array].every(Number.isFinite)); return n + p.count / 3; }, 0); };
  for (const malam of [false, true]) {
    for (const n of Object.keys(ALAT)) if (!['tempat', 'orang'].includes(n)) { const s = segitiga(malam, r => ALAT[n](r)); assert.ok(s > 10 && s < 9000, `${n} ${s}`); }
    for (const n of Object.keys(ORANG)) { const s = segitiga(malam, r => rakitAlat(r, 'orang', n)); assert.ok(s < 6000, `${n} ${s}`); }
    for (const [n, [, f]] of Object.entries(LATAR)) if (n !== 'polos') segitiga(malam, f);
  }
});
