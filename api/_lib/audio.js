/* Potongan audio dari browser untuk transkripsi & Live Caption.
   Klien baru mengirim MP3 32 kbps mono (±8× lebih kecil dari WAV, jadi hemat kuota transfer Vercel);
   klien lama yang masih ter-cache mengirim WAV 16kHz mono 16-bit. Keduanya diterima.
   Durasi dibaca dari header (WAV) atau dari frame MP3, dipakai untuk batas panjang & jatah menit. */

// Bitrate Layer III (kbps) per indeks 1..14: MPEG-1, lalu MPEG-2/2.5.
const BITRATES = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
// Sample rate per bit versi: 3 = MPEG-1, 2 = MPEG-2, 0 = MPEG-2.5 (1 = cadangan, tidak sah).
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

// Durasi (detik) MP3 Layer III, atau null bila isinya bukan rangkaian frame MP3 yang sah.
export const mp3Seconds = (buf) => {
  let i = 0;
  // Tag ID3v2 di depan (bila ada) dilewati.
  if (buf.length >= 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
    i = 10 + size + ((buf[5] & 0x10) ? 10 : 0);
  }
  let seconds = 0;
  let frames = 0;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) break;
    const version = (buf[i + 1] >> 3) & 3;
    const layer = (buf[i + 1] >> 1) & 3;
    const brIndex = buf[i + 2] >> 4;
    const srIndex = (buf[i + 2] >> 2) & 3;
    const padding = (buf[i + 2] >> 1) & 1;
    if (version === 1 || layer !== 1 || brIndex === 0 || brIndex === 15 || srIndex === 3) break;
    const rate = RATES[version][srIndex];
    const kbps = BITRATES[version === 3 ? 1 : 2][brIndex];
    const samples = version === 3 ? 1152 : 576;
    const length = Math.floor((samples / 8) * kbps * 1000 / rate) + padding;
    seconds += samples / rate;
    frames++;
    i += length;
  }
  if (!frames) return null;
  // Sisa di belakang frame terakhir hanya boleh tag ID3v1 (128 byte) atau potongan kecil.
  const rest = buf.length - Math.min(i, buf.length);
  if (rest > 2048) return null;
  return seconds;
};

/* Mengembalikan { format: 'wav' | 'mp3', seconds } atau null bila bukan audio yang dikenali.
   WAV selalu diawali "RIFF" → base64 "UklGR". MP3 diawali frame sync (0xFF → base64 "/") atau "ID3" → "SUQz". */
export const parseAudio = (b64) => {
  if (typeof b64 !== 'string' || !b64) return null;
  if (b64.startsWith('UklGR')) {
    // WAV 16kHz mono 16-bit = 32.000 byte per detik (+44 byte header).
    return { format: 'wav', seconds: Math.max(0, (Math.floor(b64.length * 3 / 4) - 44) / 32000) };
  }
  if (!b64.startsWith('/') && !b64.startsWith('SUQz')) return null;
  const seconds = mp3Seconds(Buffer.from(b64, 'base64'));
  return seconds == null ? null : { format: 'mp3', seconds };
};
