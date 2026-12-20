// Kiriman besar datang per potongan; huruf Arab (2 byte) yang terpotong di batasnya rusak jadi U+FFFD kalau potongan disambung sebagai teks tanpa setEncoding.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PassThrough } from 'node:stream';

test('setiap api yang menyambung potongan jadi teks memakai setEncoding utf8', () => {
  let n = 0;
  for (const f of fs.readdirSync('api').filter(x => x.endsWith('.js'))) {
    for (const line of fs.readFileSync('api/' + f, 'utf8').split('\n')) {
      const m = line.match(/(\w+)\.on\('data', .*\+=/);
      if (!m) continue;
      n++;
      assert.ok(line.includes(m[1] + ".setEncoding('utf8')"), f + ': ' + line.trim());
    }
  }
  assert.ok(n >= 10, 'pola pembacaan kiriman masih dikenali');
});

test('huruf Arab yang terpotong di batas potongan tetap utuh', async () => {
  const teks = 'أكبر من المصلحة', buf = Buffer.from(teks), req = new PassThrough();
  let body = '';
  const selesai = new Promise(resolve => { req.setEncoding('utf8'); req.on('data', c => body += c); req.on('end', resolve); });
  req.write(buf.subarray(0, 3)); req.end(buf.subarray(3));
  await selesai;
  assert.equal(body, teks);
});
