/* Seruan amiyah Mesir di Talqeeh Boardgame. Semua seruan satu suara ada di satu berkas pendek di public/assets/monopoli/suara,
   dipotong menurut POTONGAN (detik mulai dan panjangnya). Berkasnya baru diunduh saat permainan dibuka dan suaranya menyala. */
import { POTONGAN } from './monopoli-ucap-potongan.js';

/* Tulisan amiyahnya, dan kejadian yang memunculkannya. `yalla` dan `istanna` netral, jadi cocok untuk semua karakter. */
export const SERUAN = {
  yalla: 'يلا بينا!', kaman: 'كمان مرة!', bravo: 'برافو!', maalesh: 'معلش!', mabruk: 'مبروك!', nawwartuna: 'نورتونا!', ghali: 'غالي أوي!', ehda: 'إيه ده؟!',
  balak: 'خلي بالك!', khusara: 'يا خسارة!', kisibna: 'كسبنا!', imtihan: 'الامتحانات جت!', salam: 'يا سلام!', gamid: 'جامد!', ahlan: 'أهلا وسهلا!', istanna: 'استنى شوية!',
};
const SEMARAK = { markaz: 'salam', rebut: 'ehda', tukar: 'ehda', jemput: 'balak', kawasan: 'gamid', istimewa: 'gamid', daurah: 'salam', awas: 'balak', lagi: 'kaman', panen: 'salam', ngebut: 'khusara', musim: 'imtihan', talang: 'maalesh', bangkrut: 'khusara', menang: 'kisibna' };
const EMOT = { salam: 'ahlan', mabruk: 'mabruk', mikir: 'istanna', kaget: 'salam', sedih: 'khusara', kesal: 'balak', ayo: 'yalla', semangat: 'yalla' };   // yang tidak ada di sini tidak bersuara
export const seruanEmot = (kode) => EMOT[kode] || null;
// Siapa yang berseru untuk satu pengumuman: { kata, siapa }. Waktu rumahnya diambil alih, yang kaget pemilik lamanya.
export const seruanSemarak = (x) => (SEMARAK[x.jenis] ? { kata: SEMARAK[x.jenis], siapa: ['rebut', 'tukar'].includes(x.jenis) ? x.dari : x.siapa } : null);
// Sesudah membayar mampir: yang numpang mengeluh kalau mahal, selain itu pemilik rumahnya yang menyambut.
export const MAHAL = 3000;
export const seruanTiba = (s) => { const x = s.tiba; return !x?.dibayar ? null : x.dibayar >= MAHAL ? { kata: 'ghali', siapa: s.giliran } : { kata: 'nawwartuna', siapa: x.pemilik }; };

export const jenisSuara = (p) => ((p?.putri ?? p?.rupa?.putri) ? 'putri' : 'putra');
// Potongan untuk satu kata; kalau suara itu tidak punya katanya, dipakai suara yang satunya.
export const cariPotongan = (kata, jenis) => { for (const j of [jenis, jenis === 'putri' ? 'putra' : 'putri']) if (POTONGAN[j]?.[kata]) return { jenis: j, mulai: POTONGAN[j][kata][0], panjang: POTONGAN[j][kata][1] }; return null; };

const KERAS = 0.45, JEDA = 0.12, TUNDA = 0.14, VERSI = 1;   // TUNDA: bunyi 8-bitnya terdengar dulu. Naikkan VERSI kalau berkas suaranya diganti.
let ac = null, kini = null, habis = 0;
const isi = {};   // jenis suara → janji berisi AudioBuffer

const muat = (jenis) => (isi[jenis] ||= fetch(`/assets/monopoli/suara/${jenis}.mp3?v=${VERSI}`).then(r => { if (!r.ok) throw new Error('suara'); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(() => { delete isi[jenis]; return null; }));
const siapkan = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); };
// Diunduh lebih dulu supaya seruan pertamanya tidak terlambat. Hanya suara yang dipakai para pemainnya.
export const siapkanSeruan = (pemain) => { try { siapkan(); for (const j of new Set(pemain.map(jenisSuara))) muat(j); } catch {} };

/* Membunyikan satu seruan. Tidak pernah bertumpuk: yang `penting` memotong yang sedang berbunyi, selain itu dilewati.
   `lambat`: seruan yang datang terlambat lebih dari setengah detik karena berkasnya baru diunduh tidak dibunyikan. */
export const serukan = async (kata, p, { bisu, penting = false } = {}) => {
  if (bisu || typeof window === 'undefined' || document.hidden) return false;
  const c = cariPotongan(kata, jenisSuara(p)); if (!c) return false;
  try {
    siapkan(); const minta = performance.now(), b = await muat(c.jenis);
    if (!b || performance.now() - minta > 500 || ac.state === 'closed') return false;
    const t = ac.currentTime; if (t < habis && !penting) return false;
    if (kini) { const { gain, sumber } = kini; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, 0.015); sumber.stop(t + 0.08); }
    const sumber = ac.createBufferSource(), gain = ac.createGain(); sumber.buffer = b; gain.gain.value = KERAS;
    sumber.connect(gain).connect(ac.destination); sumber.start(t + TUNDA, c.mulai, c.panjang);
    const ini = { sumber, gain }; kini = ini; habis = t + TUNDA + c.panjang + JEDA; sumber.onended = () => { sumber.disconnect(); gain.disconnect(); if (kini === ini) kini = null; };
    return true;
  } catch { return false; }
};
