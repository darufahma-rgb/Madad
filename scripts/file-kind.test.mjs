// Jenis file unggahan: dikenali dari akhiran nama, dan dari isinya bila akhirannya hilang.
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectFileKind, resolveFileKind } from '../src/file-kind.js';

const berkas = (name, isi, type = '') => Object.assign(new Blob(isi, { type }), { name });
const jenis = async (...a) => (await resolveFileKind(berkas(...a))).kind;
const byte = (...n) => new Uint8Array(n);
const PK = byte(0x50, 0x4b, 3, 4);

test('akhiran nama tetap diutamakan', async () => {
  assert.equal(detectFileKind({ name: 'Tarikh.PDF', type: '' }).kind, 'pdf');
  assert.equal(await jenis('catatan.docx', ['apa saja']), 'docx');
  assert.match((await resolveFileKind(berkas('lama.doc', ['%PDF-']))).error, /Save As/);
});

test('PDF tanpa akhiran dikenali dari isinya, juga bila ada byte lain di depannya', async () => {
  assert.equal(await jenis('tarikh adab', ['%PDF-1.7\n']), 'pdf');
  assert.equal(await jenis('tarikh adab', ['\n\n%PDF-1.4\n']), 'pdf');
  assert.equal(await jenis('Bab 1. tarikh adab', ['%PDF-1.7\n']), 'pdf');
  assert.equal(await jenis('tarikh adab', ['x'], 'application/pdf'), 'pdf');
});

test('Word, PowerPoint, dan Excel dibedakan dari daftar isi ZIP di ujung file', async () => {
  const isi = 'x'.repeat(600000);
  assert.equal(await jenis('materi', [PK, isi, 'word/document.xml']), 'docx');
  assert.equal(await jenis('materi', [PK, isi, 'ppt/presentation.xml']), 'pptx');
  assert.equal(await jenis('materi', [PK, isi, 'xl/workbook.xml']), 'xlsx');
  assert.equal(await jenis('arsip', [PK, isi, 'foto/1.jpg']), null, 'ZIP biasa tetap ditolak');
  assert.match((await resolveFileKind(berkas('materi', [byte(0xd0, 0xcf, 0x11, 0xe0)]))).error, /Office lama/);
});

test('foto, audio, dan video tanpa akhiran', async () => {
  assert.equal(await jenis('a', [byte(0xff, 0xd8, 0xff, 0xe0)]), 'foto');
  assert.equal(await jenis('a', [byte(0x89), 'PNG']), 'foto');
  assert.equal(await jenis('a', ['RIFF....WEBP']), 'foto');
  assert.equal(await jenis('a', ['RIFF....WAVE']), 'audio');
  assert.equal(await jenis('a', [byte(0, 0, 0, 24), 'ftypheic']), 'foto');
  assert.equal(await jenis('a', [byte(0, 0, 0, 24), 'ftypM4A ']), 'audio');
  assert.equal(await jenis('a', [byte(0, 0, 0, 24), 'ftypisom']), 'video');
  assert.equal(await jenis('a', ['OggS']), 'audio');
  assert.equal(await jenis('a', [byte(0xff, 0xfb, 0x90)]), 'audio');
});

test('teks polos tanpa akhiran diterima, isi yang bukan teks dan jenis lain ditolak', async () => {
  assert.equal(await jenis('catatan', ['تاريخ الأدب '.repeat(900)]), 'txt', 'huruf yang terpotong di ujung cuplikan bukan masalah');
  assert.equal(await jenis('halaman.html', ['<html>halo']), null);
  assert.equal(await jenis('acak', [byte(1, 2, 0, 200, 9)]), null);
  assert.equal(await jenis('kosong', []), null);
  assert.match((await resolveFileKind(berkas('acak', [byte(1, 2, 0)]))).error, /tidak dikenali/);
});
