/* Muqarrar sendiri jadi soal: baca teks dari PDF/Word/PowerPoint/teks, lalu minta AI menyusun soalnya.
   Dipakai monopoli (src/pages/monopoli.jsx) dan mode duel (src/pages/battle-page.jsx). */
import { t } from './i18n.js';

/* Baca halaman PDF scan dengan OCR AI Partner. Halaman awal (sampul, muqaddimah, daftar isi) dilewati dan
   halaman yang dibaca disebar di sepanjang materi supaya soalnya beragam; jumlahnya dibatasi sisa jatah baca. */
const OCR_SCAN_PAGES = 5;
const ocrScanPages = async (pdf, pageNums, catat, maju) => {
  const body = pageNums.length > OCR_SCAN_PAGES * 2 ? pageNums.filter(n => n > 4) : pageNums;
  const spread = (list, count) => [...new Set(Array.from({ length: count }, (_, k) => list[Math.floor((k * list.length) / count)]))];
  // Halaman yang sudah pernah dibaca AI (cache OCR bersama per muqarrar) dipakai dulu — gratis, tanpa jatah baca.
  catat(t('PDF ini hasil scan — mengecek halaman yang sudah pernah dibaca…'));
  const hash = await window.pdfFileHash?.(pdf);
  const cached = hash ? await window.aiCall('ocr-cache', { file_hash: hash, pages: body.slice(0, 400) }) : null;
  const cachedTexts = cached?.ok && cached.texts ? cached.texts : {};
  const fromCache = spread(body.filter(n => n in cachedTexts), Math.min(OCR_SCAN_PAGES, Object.keys(cachedTexts).length));
  const texts = fromCache.map(n => String(cachedTexts[n]).trim()).filter(Boolean);
  const want = OCR_SCAN_PAGES - fromCache.length;
  if (want < 1) return { text: texts.join('\n\n'), reason: '' };

  const quota = await window.aiCall('ocr-quota', {});
  const remaining = quota?.ok && Number.isFinite(quota.remaining) ? quota.remaining : want;
  const fresh = body.filter(n => !(n in cachedTexts));
  const count = Math.min(want, remaining, fresh.length);
  if (count < 1) {
    return {
      text: texts.join('\n\n'),
      reason: t('PDF ini hasil scan, dan jatah AI membaca halaman scan untuk akunmu sudah habis. Coba lagi nanti, atau tempel teks materinya lewat "Paste Catatan".'),
    };
  }
  const picks = spread(fresh, count);
  let reason = '';
  for (let k = 0; k < picks.length; k++) {
    catat(t('PDF ini hasil scan — AI membaca halaman {page} ({i} dari {n})…', { page: picks[k], i: k + 1, n: picks.length }));
    maju({ tahap: 'scan', n: k + 1, total: picks.length });
    const img = await window.renderPdfPage(pdf, picks[k]);
    const compressed = await window.compressImage(img);
    const d = await window.aiCall('ocr', {
      foto_base64: await window.fileToBase64(compressed), mime_type: compressed.type || 'image/jpeg',
      ...(hash ? { file_hash: hash, page: picks[k] } : {}),
    });
    if (!d.ok) { reason = String(d.error || t('AI gagal membaca halaman scan.')); break; }
    if (d.teks?.trim()) texts.push(d.teks.trim());
  }
  return { text: texts.join('\n\n'), reason: reason || t('Halaman scan di PDF ini tidak berisi teks yang bisa dibaca.') };
};

/* Isi teks satu berkas. `catat(pesan)` memberi kabar kemajuan ke layar, `maju({ tahap, n, total })` hitungan halamannya. Gagal → melempar Error dengan pesan siap tampil. */
export const bacaBerkas = async (file, catat = () => {}, maju = () => {}) => {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  let extracted = '';
  if (ext === 'pdf') {
    if (typeof window.readPdfPages !== 'function') throw new Error(t('Pembaca PDF belum siap. Muat ulang halaman lalu coba lagi.'));
    const sizeMB = Math.round(file.size / 1024 / 1024);
    if (sizeMB > 150) {
      throw new Error(t('PDF ini {mb}MB, terlalu besar untuk dibuka (maks 150MB). Kompres dulu (misalnya di iLovePDF atau Smallpdf, pilih "Compress PDF") atau pisahkan per bab, lalu unggah lagi.', { mb: sizeMB }));
    }
    // readPdfPages sengaja mengembalikan pages: null bila PDF melebihi batas; dulu itu dianggap "tidak terbaca"
    // sehingga muqarrar > 40 halaman selalu gagal. Soal AI dicuplik merata dari seluruh materi, jadi baca sampai 200 halaman.
    const MAX_PAGES = 200;
    const halaman = (n, total) => maju({ tahap: 'baca', n, total });
    const res = await window.readPdfPages(file, MAX_PAGES, halaman);
    const pages = res.pages || await window.readPdfRange(res.pdf, 1, Math.min(MAX_PAGES, res.numPages), halaman);
    const usable = pages.filter(p => (p.status === 'ok' || p.status === 'fixed') && p.text?.trim());
    extracted = usable.map(p => p.text).join('\n\n');
    // Muqarrar hasil scan (atau huruf Arabnya rusak): tidak ada teks yang bisa diambil, jadi beberapa halaman
    // dibaca AI (OCR) memakai jatah baca member. Game hanya butuh beberapa paragraf, jadi secukupnya saja.
    if (extracted.trim().length < 600) {
      const needOcr = pages.filter(p => p.status === 'empty' || p.status === 'garbled').map(p => p.n);
      if (needOcr.length) {
        const ocr = await ocrScanPages(res.pdf, needOcr, catat, maju);
        if (ocr.text) extracted = [extracted, ocr.text].filter(s => s.trim()).join('\n\n');
        else if (extracted.trim().length < 40) throw new Error(ocr.reason);
      }
    }
  } else if (ext === 'doc') {
    throw new Error(t('Format .doc lama belum didukung. Buka filenya lalu "Save As" .docx, atau unggah PDF-nya.'));
  } else if (ext === 'docx') {
    extracted = await window.extractDocx(file);
  } else if (ext === 'pptx') {
    extracted = await window.extractPptx(file);
  } else if (file.type === 'text/plain' || ext === 'txt' || ext === 'md') {
    extracted = await file.text();
  } else {
    throw new Error(t('Format file belum didukung. Gunakan PDF, Word (.docx), PowerPoint (.pptx), atau teks (.txt).'));
  }

  if (extracted && window.looksSymbolGarbage?.(extracted.slice(0, 30000))) {
    throw new Error(t('Teks PDF ini tidak terbaca (hurufnya rusak) dan pembacaan ulang lewat gambar juga gagal. Coba PDF lain atau foto halamannya.'));
  }
  if (!extracted || extracted.trim().length < 40) {
    throw new Error(t('Isi dokumen terlalu sedikit untuk dijadikan arena (minimal beberapa paragraf).'));
  }
  return extracted;
};

/* Terjemahan Indonesia untuk bacaan yang belum ada artinya. `ringkas`: ringkasan materinya. Hasilnya { data: ringkasan yang sudah
   dilengkapi } atau { data: null, error }. Isi yang sudah berbahasa Indonesia tidak ikut dikirim. */
export const artikanBacaan = async (ringkas) => {
  const arab = (s) => (String(s || '').match(/[\u0621-\u064A]/g) || []).length > (String(s || '').match(/[a-zA-Z]/g) || []).length;
  try {
    const res = await window.aiCall('battle-quiz', { arti: ringkas.map(r => ({ arabic: r.arabicTranslation ? '' : r.arabic || '', body: String(r.body || '').split(/\n+/).some(arab) && !r.points?.length ? r.body : '' })) });
    if (!res?.ok || !Array.isArray(res.data) || res.data.length !== ringkas.length) return { data: null, error: res?.error || t('Terjemahannya belum berhasil. Coba lagi.') };
    return { data: ringkas.map((r, i) => ({ ...r, ...(res.data[i].arabicTranslation && { arabicTranslation: res.data[i].arabicTranslation }), ...(res.data[i].bodyTranslation && { bodyTranslation: res.data[i].bodyTranslation }) })) };
  } catch { return { data: null, error: t('Terjemahannya belum berhasil. Coba lagi.') }; }
};

/* Soal imtihan & intisari dari isi muqarrar, disusun AI (aksi 'battle-quiz'). Gagal → { data: null, error }
   dan game memakai soal sederhana dari teks. `maju({ ringkasan, kartu, soal })`: yang sudah ditulis AI sejauh ini. */
export const generateAiQuiz = async (title, text, maju) => {
  if (window.looksSymbolGarbage?.(String(text || '').slice(0, 30000))) return { data: null, error: t('teks materinya rusak (huruf Arab tidak terbaca dari PDF), unggah ulang PDF-nya.') };
  try {
    const isi = { title, text: text.slice(0, 200000) }, res = maju && window.aiStream ? await window.aiStream('battle-quiz', isi, null, maju) : await window.aiCall('battle-quiz', isi);
    if (res?.ok && res.data?.quiz?.length) return { data: res.data };
    return { data: null, error: res?.error || t('AI belum bisa menyusun soal dari materi ini.') };
  } catch {
    return { data: null, error: t('AI belum bisa menyusun soal dari materi ini.') };
  }
};
