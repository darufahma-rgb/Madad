import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { KUNCI, KUNCI_AWAN, buatAwan } from '../src/game-progres.js';

/* Data belajar di browser tidak boleh pindah ke akun lain, dan tidak boleh hilang untuk pemiliknya.
   Yang dijalankan di sini src/auth.jsx yang asli, dengan browser, Supabase, dan server tiruan. */

const gudangBaru = (muat = Infinity) => {
  const m = new Map();
  const besar = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), removeItem: (k) => { m.delete(k); },
    setItem(k, v) {
      const lama = m.get(k); m.set(k, String(v));
      if (besar() > muat) { if (lama === undefined) m.delete(k); else m.set(k, lama); throw new DOMException('penuh', 'QuotaExceededError'); }
    },
    semua: () => Object.fromEntries(m), teks: () => [...m].map(x => x.join('=')).join('\n'),
  };
};

const kode = (await build({
  entryPoints: [fileURLToPath(new URL('../src/auth.jsx', import.meta.url))], bundle: true, write: false, format: 'esm', jsx: 'automatic', logLevel: 'silent',
  plugins: [{ name: 'react-tiruan', setup(b) {
    b.onResolve({ filter: /^react/ }, () => ({ path: 'react', namespace: 'tiruan' }));
    b.onLoad({ filter: /.*/, namespace: 'tiruan' }, () => ({ contents: 'const f=()=>{};export const useState=v=>[typeof v==="function"?v():v,f],useEffect=f,useRef=f,useCallback=x=>x,useMemo=x=>x(),createContext=f,useContext=f;export default {};' }));
  } }],
})).outputFiles[0].text;

let ke = 0;
/* Satu browser. `akun`: { token: jawaban server }. `awan`: data tiap akun di server, dipakai saat menarik data sesudah masuk. */
const buka = async (gudang, awan = {}) => {
  let dengar, sesi = null;
  const jawab = {}, jam = [];
  const client = { auth: {
    onAuthStateChange: (f) => { dengar = f; }, getSession: async () => ({ data: { session: sesi } }),
    signOut: async () => { sesi = null; dengar('SIGNED_OUT', null); },
  } };
  const w = {
    localStorage: gudang, addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    location: { search: '', href: 'https://talqeeh.test/', origin: 'https://talqeeh.test', pathname: '/', hash: '' }, history: { replaceState() {} },
    whenSupabaseReady: async () => client,
    authFetch: async (url, _o, token) => ({ json: async () => jawab[token || sesi?.access_token] }),
    // Sama seperti src/supabase.jsx: yang kosong di server tidak menimpa apa pun di browser.
    sbPullAllUserData: async () => { const c = JSON.parse(gudang.getItem('madad_session')).code; for (const [k, v] of Object.entries(awan[c] || {})) gudang.setItem(k, v); },
    sbSaveProgress: async (p) => { (awan[JSON.parse(gudang.getItem('madad_session') || '{}').code] ||= {}).madad_progress = JSON.stringify(p); },
    setTimeout: (f) => { jam.push(f); },
  };
  w.window = w;
  Object.assign(globalThis, { window: w, localStorage: gudang, whenSupabaseReady: w.whenSupabaseReady, authFetch: w.authFetch, sbPullAllUserData: w.sbPullAllUserData, sbSaveProgress: w.sbSaveProgress });
  const asli = globalThis.setTimeout;
  await import(`data:text/javascript;base64,${Buffer.from(kode + `\n//${++ke}`).toString('base64')}`);
  await null; await null;
  const status = async () => { for (let i = 0; i < 12; i++) await new Promise(r => asli(r, 0)); return w.getAuthState(); };
  return {
    w, status,
    masuk: async (c, ganti = {}) => { sesi = { access_token: c, user: { email: `${c}@tes.test`, user_metadata: ganti.meta } }; jawab[c] = ganti.status ? { ok: false, status: ganti.status } : { ok: true, member: { code: c, name: c, email: `${c}@tes.test`, tier: 'free' } }; dengar('SIGNED_IN', sesi); return status(); },
    keluar: async () => { w.useAuth().logout(); return status(); },
    habis: async () => { sesi = null; dengar('SIGNED_OUT', null); return status(); },
  };
};

const PUNYA_A = {
  madad_notes: '[{"id":"n1","title":"rahasia A"}]', madad_progress: '{"modules":{"nahwu.1":{"completed":true}}}', madad_profile: '{"faculty":"syariah","catatan":"rahasia A"}',
  talqee_maddah_activity: '{"nahwu":{"opens":3}}', 'haromi-talkhis': '[{"judul":"rahasia A"}]',
  talqeeh_prompt_chats: '[{"id":"pc_1","messages":[{"role":"user","content":"rahasia A"}]}]', talqeeh_live_caption_draft: '{"teks":"rahasia A"}',
  talqeeh_tahriri_sim: '{"questions":[1],"jawaban":"rahasia A"}', talqeeh_imtihan_mode: '{"exams":["rahasia A"]}', talqeeh_battle_progress: '{"totalExp":120}',
  talqeeh_prompt_slots_nahwu: '{"bab":"rahasia A"}', madad_framework_check_feynman: '[1,2]', talqeeh_pending_checkout: '{"id":"tagihan-A","at":1}',
};
const PERANGKAT = { talqeeh_theme: 'light', talqeeh_ui_lang: 'en', talqeeh_vid: 'v1', 'tk_bank:A:nahwu': '{"u":1}', 'talqeeh_study_progress_v1:A': '{"attempts":[1]}', talqee_admin_token: 'x' };
const isi = (g, data) => Object.entries(data).forEach(([k, v]) => g.setItem(k, v));
const terbaca = (g, data) => Object.keys(data).filter(k => g.getItem(k) === data[k]);

test('foto profil mengikuti akun Google yang sedang masuk, tidak terbawa ke akun lain', async () => {
  const g = gudangBaru(), b = await buka(g), foto = () => JSON.parse(g.getItem('madad_session')).foto;
  const A = 'https://lh3.googleusercontent.com/a/A=s96-c';
  await b.masuk('A', { meta: { avatar_url: A } });
  assert.equal(foto(), A);
  await b.keluar(); await b.masuk('B', { meta: { avatar_url: 'https://pelacak.test/b.png' } });
  assert.equal(foto(), null);
  await b.keluar(); await b.masuk('C');
  assert.equal(foto(), null);
});

test('A keluar lalu B masuk: B mulai kosong, dan progres A tidak terkirim ke akun B', async () => {
  const g = gudangBaru(), awan = {}, b = await buka(g, awan);
  await b.masuk('A'); isi(g, { ...PUNYA_A, ...PERANGKAT });
  await b.keluar();
  assert.equal((await b.masuk('B')).status, 'member');
  assert.deepEqual(terbaca(g, PUNYA_A), []);
  assert.deepEqual(terbaca(g, PERANGKAT), Object.keys(PERANGKAT), 'setelan perangkat tidak ikut hilang');
  b.w.markModuleComplete('sharaf', '1');
  assert.deepEqual(Object.keys(JSON.parse(awan.B.madad_progress).modules), ['sharaf.1']);
});

test('sesi A berakhir tanpa tombol keluar (sesi habis, akun nonaktif) lalu B masuk: tetap terpisah', async () => {
  for (const akhiri of [(b) => b.habis(), (b) => b.masuk('A', { status: 'disabled' }), (b) => b.masuk('A', { status: 'not_member' })]) {
    const g = gudangBaru(), b = await buka(g);
    await b.masuk('A'); isi(g, PUNYA_A); await akhiri(b);
    await b.masuk('B');
    assert.deepEqual(terbaca(g, PUNYA_A), []);
  }
});

test('ganti akun langsung tanpa keluar, dan sesudah halaman dimuat ulang', async () => {
  const g = gudangBaru(); let b = await buka(g);
  await b.masuk('A'); isi(g, PUNYA_A);
  await b.masuk('B');
  assert.deepEqual(terbaca(g, PUNYA_A), []);
  const g2 = gudangBaru(); b = await buka(g2);
  await b.masuk('A'); isi(g2, PUNYA_A); await b.keluar();
  b = await buka(g2); await b.masuk('B');
  assert.deepEqual(terbaca(g2, PUNYA_A), []);
});

test('A keluar lalu A masuk lagi: datanya utuh', async () => {
  const g = gudangBaru(), b = await buka(g);
  await b.masuk('A'); isi(g, PUNYA_A); await b.keluar();
  await b.masuk('A');
  assert.deepEqual(terbaca(g, PUNYA_A), Object.keys(PUNYA_A));
});

test('A, lalu B, lalu A lagi: data A kembali, data B tidak terbaca A', async () => {
  const g = gudangBaru(), b = await buka(g), PUNYA_B = { talqeeh_prompt_chats: '[{"id":"pc_B"}]', madad_notes: '[{"id":"nB"}]', talqeeh_prompt_slots_fiqh: '{"bab":"B"}' };
  await b.masuk('A'); isi(g, PUNYA_A); await b.keluar();
  await b.masuk('B'); isi(g, PUNYA_B); await b.keluar();
  await b.masuk('A');
  assert.deepEqual(terbaca(g, PUNYA_A), Object.keys(PUNYA_A));
  assert.deepEqual(terbaca(g, PUNYA_B), []);
  await b.keluar(); await b.masuk('B');
  assert.deepEqual(terbaca(g, PUNYA_B), Object.keys(PUNYA_B));
  assert.deepEqual(terbaca(g, PUNYA_A), []);
});

test('tamu yang baru pertama kali masuk membawa datanya', async () => {
  const g = gudangBaru(); isi(g, { talqeeh_battle_progress: '{"totalExp":5}', 'haromi-pekan': '{"exp":3}' });
  const b = await buka(g); await b.masuk('A');
  assert.equal(g.getItem('talqeeh_battle_progress'), '{"totalExp":5}');
  assert.equal(g.getItem('haromi-pekan'), '{"exp":3}');
});

test('member lama (masuk pakai kode) tetap dikenali, dan layar PIN tidak ikut muncul untuk akun lain', async () => {
  const g = gudangBaru(); isi(g, { madad_session: '{"code":"LAMA","name":"x"}', madad_notes: '[{"id":"lama"}]' });
  let b = await buka(g); b.w.getSession();
  assert.equal(g.getItem('madad_legacy_code'), 'LAMA');
  assert.equal((await b.masuk('LAMA')).status, 'member');
  assert.equal(g.getItem('madad_notes'), '[{"id":"lama"}]');
  await b.keluar();
  assert.equal((await b.masuk('X', { status: 'not_member' })).likelyLegacyMember, false, 'keluar dari akun biasa bukan tanda member lama');
});

test('penyimpanan penuh: B tetap bisa masuk dan tidak melihat data A', async () => {
  const g = gudangBaru(2600), b = await buka(g), penuh = JSON.stringify(Array(500).fill('A'));   // titipannya lebih besar dari aslinya, jadi tidak muat
  await b.masuk('A'); isi(g, { talqeeh_prompt_chats: penuh }); await b.keluar();
  assert.equal((await b.masuk('B')).status, 'member');
  assert.equal(g.getItem('talqeeh_prompt_chats'), null);
  assert.equal(JSON.parse(g.getItem('madad_session')).code, 'B');
});

test('titipan dibatasi: paling banyak tiga akun, dan yang lebih dari 30 hari dihapus', async () => {
  const g = gudangBaru(), punya = (k) => k === 'catatan', titipan = () => Object.keys(g.semua()).filter(k => k.startsWith('talqeeh_titip:')).map(k => k.slice(14)).sort(), hari = 86400e3;
  const { gantiPemilik } = await import('../src/data-akun.js');
  const urutan = ['A', 'B', 'C', 'D', 'E'];
  urutan.forEach((k, i) => { gantiPemilik(g, urutan[i - 1] || null, k, punya, i * hari); g.setItem('catatan', k); });
  assert.deepEqual(titipan(), ['B', 'C', 'D']);
  gantiPemilik(g, 'E', 'B', punya, 5 * hari);
  assert.equal(g.getItem('catatan'), 'B');
  gantiPemilik(g, 'B', 'C', punya, 60 * hari);
  assert.equal(g.getItem('catatan'), null, 'titipan C sudah lewat 30 hari');
  assert.deepEqual(titipan(), ['B']);
  g.setItem('talqeeh_titip:Z', 'rusak{'); gantiPemilik(g, 'C', 'Z', punya, 60 * hari);
  assert.equal(g.getItem('catatan'), null, 'titipan rusak diabaikan');
});

/* Progres game: tandanya dipasang auth.jsx, dipisahkannya oleh buatAwan saat halaman game dibuka. */
const server = () => { const db = {}; return { db, panggil: async (b) => { const r = db[b.kode]; if (b.op === 'get') return { ok: true, rev: r?.rev || 0, data: r?.data || null }; db[b.kode] = { rev: b.rev + 1, data: b.data }; return { ok: true, rev: b.rev + 1 }; } }; };
const simpanan = (l, nama) => ({ coins: 7, nama: { ikhwan: nama, akhwat: '' }, own: ['baru'], sosok: { l, x: 0 } });

test('progres game A tidak masuk ke akun B, dan yang belum terkirim kembali ke A', async () => {
  for (const bertanda of [true, false]) {
    const g = gudangBaru(), b = await buka(g), s = server();
    await b.masuk('A');
    if (bertanda) await buatAwan({ kode: 'A', gudang: g, panggil: s.panggil }).simpan();
    g.setItem(KUNCI, JSON.stringify(simpanan(6, 'Punya A')));
    await b.keluar(); await b.masuk('B');
    assert.equal(JSON.parse(g.getItem(KUNCI_AWAN)).kode, 'A');
    // Game A masih terbuka di tab lain dan terus menulis sesudah B masuk: B menunggu, tidak ikut mengirimnya.
    g.setItem(KUNCI, JSON.stringify(simpanan(6, 'Punya A')));
    assert.equal((await buatAwan({ kode: 'B', gudang: g, panggil: s.panggil, boleh: () => false }).simpan()).ok, false);
    await buatAwan({ kode: 'B', gudang: g, panggil: s.panggil }).simpan();
    assert.equal(g.getItem(KUNCI), null); assert.equal(s.db.B, undefined);
    await b.keluar(); await b.masuk('A');
    await buatAwan({ kode: 'A', gudang: g, panggil: s.panggil }).simpan();
    assert.equal(JSON.parse(g.getItem(KUNCI)).nama.ikhwan, 'Punya A'); assert.equal(s.db.A.data.sosok.l, 6);
  }
});
