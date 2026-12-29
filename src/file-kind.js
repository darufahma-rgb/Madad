/* Deteksi jenis file: dari akhiran nama dulu, lalu dari isinya. File yang diganti namanya di HP atau disimpan dari WhatsApp
   sering kehilangan akhiran (.pdf, .docx), padahal isinya utuh. Tanpa DOM, supaya bisa dites di Node. */

export const FILE_KINDS = {
  pdf:   { label: 'PDF',        exts: ['pdf'] },
  docx:  { label: 'Word',       exts: ['docx'] },
  pptx:  { label: 'PowerPoint', exts: ['pptx'] },
  xlsx:  { label: 'Excel',      exts: ['xlsx'] },
  txt:   { label: 'Teks',       exts: ['txt', 'md'] },
  foto:  { label: 'Foto',       exts: ['jpg', 'jpeg', 'png', 'webp', 'heic'] },
  audio: { label: 'Audio',      exts: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac'] },
  video: { label: 'Video',      exts: ['mp4', 'mov', 'webm', 'm4v', 'mkv'] },
};
const LEGACY_OFFICE = { doc: 'docx', ppt: 'pptx', xls: 'xlsx' };
const MIME_KIND = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/plain': 'txt',
};

const extOf = (name) => (String(name || '').split('.').pop() || '').toLowerCase();

export const detectFileKind = (file) => {
  const ext = extOf(file.name), type = file.type || '';
  if (LEGACY_OFFICE[ext]) return { kind: null, error: `Format .${ext} lama belum didukung. Buka filenya lalu "Save As" .${LEGACY_OFFICE[ext]}.`, legacy: true };
  const byExt = Object.entries(FILE_KINDS).find(([, v]) => v.exts.includes(ext));
  if (byExt) return { kind: byExt[0] };
  if (type.startsWith('image/')) return { kind: 'foto' };
  if (type.startsWith('audio/')) return { kind: 'audio' };
  if (type.startsWith('video/')) return { kind: 'video' };
  if (MIME_KIND[type]) return { kind: MIME_KIND[type] };
  return { kind: null, error: `Jenis file "${file.name}" tidak dikenali. Gunakan PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), teks, foto, audio, atau video.` };
};

const HEAD_BYTES = 4096;
const TAIL_BYTES = 256 * 1024;   // daftar isi ZIP (docx/pptx/xlsx) ada di ujung file
const latin1 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());

// Jenis dari byte pertama file. null = tidak dikenali.
const kindFromContent = async (file) => {
  const head = await bytesOf(file.slice(0, HEAD_BYTES));
  const s = latin1(head);
  if (s.slice(0, 1024).includes('%PDF-')) return 'pdf';
  if (s.startsWith('PK\x03\x04')) {
    const names = s + latin1(await bytesOf(file.slice(Math.max(0, file.size - TAIL_BYTES))));
    if (names.includes('word/document')) return 'docx';
    if (names.includes('ppt/presentation')) return 'pptx';
    if (names.includes('xl/workbook')) return 'xlsx';
    return null;
  }
  if (s.startsWith('\xD0\xCF\x11\xE0')) return 'legacy';
  if (s.startsWith('\xFF\xD8\xFF') || s.startsWith('\x89PNG')) return 'foto';
  if (s.startsWith('RIFF')) return { WEBP: 'foto', WAVE: 'audio' }[s.slice(8, 12)] || null;
  if (s.slice(4, 8) === 'ftyp') {
    const brand = s.slice(8, 12);
    if (/^(hei|hev|mif1|msf1)/.test(brand)) return 'foto';
    return /^M4[AB]/.test(brand) ? 'audio' : 'video';
  }
  if (s.startsWith('ID3') || s.startsWith('OggS') || s.startsWith('fLaC') || /^\xFF[\xE2-\xFB]/.test(s)) return 'audio';
  if (s.startsWith('\x1A\x45\xDF\xA3')) return 'video';
  // Teks polos hanya untuk nama tanpa akhiran: "data.html" atau "catatan.rtf" tetap ditolak, bukan dibaca beserta kodenya.
  if (head.length && !/^[a-z0-9]{1,5}$/.test(String(file.name || '').includes('.') ? extOf(file.name) : '')) {
    // stream: huruf yang terpotong di ujung cuplikan tidak dihitung rusak.
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(head, { stream: true });
      if (/\p{L}/u.test(text) && !/[\x00-\x08\x0E-\x1F]/.test(text)) return 'txt';
    } catch { /* bukan teks UTF-8 */ }
  }
  return null;
};

// Seperti detectFileKind, tapi file yang tidak dikenali dari namanya diperiksa isinya.
export const resolveFileKind = async (file) => {
  const byName = detectFileKind(file);
  if (byName.kind || byName.legacy) return byName;
  const kind = await kindFromContent(file).catch(() => null);
  if (kind === 'legacy') return { kind: null, error: 'File ini berformat Office lama (.doc, .ppt, atau .xls). Buka filenya lalu "Save As" ke .docx, .pptx, atau .xlsx.' };
  return kind ? { kind } : byName;
};

export const ACCEPTED_FILE_TYPES = Object.values(FILE_KINDS).flatMap(v => v.exts.map(e => '.' + e)).join(',') + ',image/*,audio/*,video/*';
