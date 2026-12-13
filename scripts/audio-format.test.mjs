import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAudio, mp3Seconds } from '../api/_lib/audio.js';

// Frame MPEG-2 Layer III, 16 kHz, 32 kbps, mono, tanpa padding: 72 * 32000 / 16000 = 144 byte, 576 sampel (36 ms).
const frame = () => {
  const f = Buffer.alloc(144);
  f[0] = 0xff; f[1] = 0xf3; f[2] = 0x48; f[3] = 0xc4;
  return f;
};
const mp3 = (n) => Buffer.concat(Array.from({ length: n }, frame));

test('MP3: durasi dihitung dari frame', () => {
  const secs = mp3Seconds(mp3(1000));
  assert.ok(Math.abs(secs - 36) < 0.001);
  const parsed = parseAudio(mp3(1000).toString('base64'));
  assert.equal(parsed.format, 'mp3');
  assert.ok(Math.abs(parsed.seconds - 36) < 0.001);
});

test('MP3: tag ID3v2 di depan dan ID3v1 di belakang dilewati', () => {
  const id3 = Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 20, ...Buffer.alloc(20)]);
  const tag = Buffer.concat([Buffer.from('TAG'), Buffer.alloc(125)]);
  const parsed = parseAudio(Buffer.concat([id3, mp3(10), tag]).toString('base64'));
  assert.equal(parsed.format, 'mp3');
  assert.ok(Math.abs(parsed.seconds - 0.36) < 0.001);
});

test('MP3: frame terakhir yang terpotong tetap diterima', () => {
  const parsed = parseAudio(mp3(5).subarray(0, 5 * 144 - 50).toString('base64'));
  assert.equal(parsed.format, 'mp3');
});

test('MP3: sampah setelah frame ditolak', () => {
  assert.equal(parseAudio(Buffer.concat([mp3(2), Buffer.alloc(5000, 7)]).toString('base64')), null);
});

test('MP3: header palsu ditolak', () => {
  assert.equal(parseAudio(Buffer.from([0xff, 0xff, 0xff, 0xff, 1, 2, 3]).toString('base64')), null);
  assert.equal(parseAudio('/'), null);
});

test('WAV lama tetap diterima dengan durasi dari ukuran', () => {
  const wav = Buffer.alloc(44 + 32000 * 10);
  wav.write('RIFF', 0); wav.write('WAVE', 8);
  const parsed = parseAudio(wav.toString('base64'));
  assert.equal(parsed.format, 'wav');
  assert.ok(Math.abs(parsed.seconds - 10) < 0.01);
});

test('Bukan audio ditolak', () => {
  assert.equal(parseAudio(''), null);
  assert.equal(parseAudio(null), null);
  assert.equal(parseAudio(Buffer.from('hello world').toString('base64')), null);
});
