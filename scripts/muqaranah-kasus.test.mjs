import test from 'node:test';
import assert from 'node:assert/strict';
import { opinionsFromLibrary, menyebutMadzhab } from '../api/_lib/ai-partner/muqaranah-kasus.js';

const HALAMAN = 'باب صلاة الجمعة للمسافر. وقال الشافعي رحمه الله: لا تجب الجمعة على المسافر ولا على العبد. وقال أبو حنيفة: لا جمعة على مسافر كذلك. وأما المقيم فتجب عليه بالإجماع.';

const pasangFetch = () => {
  const asli = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('rpc/search_reference_passages')) {
      return new Response(JSON.stringify([{ document_id: '11111111-1111-1111-1111-111111111111', page_no: 42, text: HALAMAN, title: 'المجموع', edition: { title: 'المجموع', author: 'النووي' }, printed: null, score: 3, before_text: '', after_text: '', topics: [] }]), { status: 200 });
    }
    return new Response('[]', { status: 200 });
  };
  return () => { globalThis.fetch = asli; };
};

const depsDengan = (jawabanOpini, didukung) => ({
  sbConfig: () => ({ url: 'http://sb.test', key: 'k' }),
  sbHeaders: () => ({}),
  resolveModels: async () => ({ ilmi: 'm', chat: 'm', grade: 'm' }),
  requestAI: async ({ system }) => {
    if (system.includes('kata kunci')) return { text: JSON.stringify({ keywords: ['صلاة الجمعة', 'المسافر'], subject: 'fiqh' }) };
    if (system.includes('membandingkan pendapat madzhab')) return { text: JSON.stringify(jawabanOpini) };
    return { text: JSON.stringify({ supported: didukung }) };
  },
});

test('muqaranah-kasus: penanda madzhab dikenali di teks Arab berharakat', () => {
  assert.ok(menyebutMadzhab('وَقَالَ الشَّافِعِيُّ: لَا تَجِبُ', 'syafii'));
  assert.ok(menyebutMadzhab('قال أبو حنيفة', 'hanafi'));
  assert.ok(menyebutMadzhab('وعند الحنابلة', 'hanbali'));
  assert.equal(menyebutMadzhab('لا تجب الجمعة على المسافر', 'maliki'), false);
});

test('muqaranah-kasus: hanya qaul dengan kutipan persis yang menyebut madzhabnya yang lolos', async () => {
  const lepas = pasangFetch();
  try {
    const opini = { masalah_id: 'Jumat bagi musafir', aqwal: [
      { madzhab: 'syafii', qaul: "Syafi'iyah: Jumat tidak wajib bagi musafir.", source: 'S1', quote: 'وقال الشافعي رحمه الله: لا تجب الجمعة على المسافر' },
      { madzhab: 'hanafi', qaul: 'Hanafiyah: wajib.', source: 'S1', quote: 'وقال أبو حنيفة: تجب الجمعة على المسافر دائما' },   // tidak ada di halaman
      { madzhab: 'maliki', qaul: 'Malikiyah: wajib bagi mukim.', source: 'S1', quote: 'وأما المقيم فتجب عليه بالإجماع' },     // tidak menyebut Malik
      { madzhab: 'hanbali', qaul: 'Hanabilah: …', source: 'S9', quote: 'وقال الشافعي رحمه الله: لا تجب الجمعة على المسافر' },   // sumber tidak dikenal
    ] };
    const r = await opinionsFromLibrary({ kasus: 'Hukum shalat Jumat bagi musafir' }, depsDengan(opini, [0]));
    assert.equal(r.found, true);
    assert.deepEqual(r.aqwal.map(a => a.madzhab), ['syafii']);
    assert.equal(r.aqwal[0].ref.page, 42);
    assert.match(r.aqwal[0].ref.quote, /الشافعي/);
  } finally { lepas(); }
});

test('muqaranah-kasus: pemeriksa kedua menolak → tidak ada pendapat yang ditampilkan', async () => {
  const lepas = pasangFetch();
  try {
    const opini = { aqwal: [{ madzhab: 'syafii', qaul: 'x', source: 'S1', quote: 'وقال الشافعي رحمه الله: لا تجب الجمعة على المسافر' }] };
    const r = await opinionsFromLibrary({ kasus: 'Hukum shalat Jumat bagi musafir' }, depsDengan(opini, []));
    assert.equal(r.found, false);
    assert.equal(r.aqwal.length, 0);
  } finally { lepas(); }
});
