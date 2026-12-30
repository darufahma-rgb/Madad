/* Fitur non-AI yang dicatat pemakaiannya per anggota (tabel feature_usage, migrations/feature_usage.sql).
   Daftar putih: hanya kunci di sini yang diterima server. Pemetaan alamat → fitur ada di src/feature-track.jsx
   (diulang di sana karena bundel browser tidak mengimpor api/). */
import { sbConfig, sbHeaders } from './member.js';

export const FEATURES = {
  dashboard: 'Beranda', library: 'Library', maddah: 'Maddah', ai_partner: 'AI Partner (halaman)', bank_soal: 'Bank Soal',
  checklist_soal: 'Checklist Soal', submit_soal: 'Kirim Soal', mawaris: 'Majelis Waris', arena: 'Talqeeh Boardgame', seribu_menara: 'Talqeeh World',
  siap_imtihan: 'Siap Imtihan', kurasah: 'Kurasah', statistik: 'Statistik Belajarku', profil_belajar: 'Profil Belajar',
  ilmi_index: 'Ilmi Index', murajaah: "Muraja'ah", prompt_library: 'Prompt Library', tools: 'Tool Guide', paths: 'Learning Path', mulai: 'Coba 1 Menit',
  materi_imtihan: 'Materi Menuju Imtihan', tutorial: 'Tutorial', mahad_maddah: "Maddah Ma'had",
  mawaris_hitung: 'Majelis Waris: hitungan',
};

// Mencatat satu baris per anggota per fitur per hari. Tidak pernah melempar error.
export const recordFeature = async (memberCode, feature, kind = 'view') => {
  if (!memberCode || !FEATURES[feature] || !['view', 'use'].includes(kind)) return false;
  try {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/feature_usage?on_conflict=day,member_code,feature,kind`, {
      method: 'POST',
      headers: sbHeaders(key, { Prefer: 'resolution=ignore-duplicates,return=minimal' }),
      body: JSON.stringify({ member_code: String(memberCode).slice(0, 40), feature, kind }),
    });
    return r.ok;
  } catch { return false; }
};
