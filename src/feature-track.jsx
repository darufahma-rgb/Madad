/* Talqeeh — pencatat pemakaian fitur non-AI per anggota (lihat migrations/feature_usage.sql, api/_lib/features.js).
   Dikirim paling banyak sekali per fitur per hari per perangkat; kegagalan diabaikan. Hanya untuk anggota yang sudah masuk. */
const ROUTES = [
  ['/dashboard', 'dashboard'], ['/library', 'library'], ['/maddah', 'maddah'], ['/mapel', 'maddah'], ['/ai-partner', 'ai_partner'],
  ['/bank-soal', 'bank_soal'], ['/bank-talkhis', 'bank_talkhis'], ['/checklist-soal', 'checklist_soal'], ['/submit-soal', 'submit_soal'], ['/mawaris', 'mawaris'],
  ['/battle', 'arena'], ['/game', 'arena'], ['/seribu-menara', 'seribu_menara'], ['/siap-imtihan', 'siap_imtihan'], ['/kurasah', 'kurasah'], ['/statistik', 'statistik'], ['/murajaah', 'murajaah'],
  ['/profil-belajar', 'profil_belajar'], ['/ilmi-index', 'ilmi_index'], ['/prompt-library', 'prompt_library'], ['/tools', 'tools'],
  ['/paths', 'paths'], ['/mulai', 'mulai'], ['/materi-imtihan', 'materi_imtihan'], ['/event-imtihan', 'materi_imtihan'], ['/program-30-hari', 'program_30_hari'], ['/tutorial', 'tutorial'], ['/mahad-maddah', 'mahad_maddah'],
];
export const featureOf = (path) => {
  const p = String(path || '').split('?')[0].replace(/\/+$/, '');
  return ROUTES.find(([prefix]) => p === prefix || p.startsWith(`${prefix}/`))?.[1] || null;
};

const SENT_KEY = 'talqeeh_feature_sent';
export const trackFeature = (path) => {
  try {
    const feature = featureOf(path);
    if (!feature) return;
    const today = new Date().toISOString().slice(0, 10);
    let sent = {};
    try { sent = JSON.parse(localStorage.getItem(SENT_KEY) || '{}'); } catch {}
    if (sent.day !== today) sent = { day: today, keys: [] };
    if (sent.keys.includes(feature)) return;
    sent.keys.push(feature);
    localStorage.setItem(SENT_KEY, JSON.stringify(sent));
    Promise.resolve(window.authFetch?.('/api/login?action=track-feature', { method: 'POST', keepalive: true, body: JSON.stringify({ feature }) })).catch(() => {});
  } catch {}
};
