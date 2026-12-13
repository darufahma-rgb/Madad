/* Kalimat bukti sosial dari angka asli (api/_lib/social-proof.js). Angka kecil tidak ditampilkan: "3 orang" justru
   membuat ragu. Dipakai komponen SocialProof (src/layout.jsx). */
export const PROOF_MIN = { cohort: 15, buyers30: 10, members: 100 };
const fmt = (n) => Number(n).toLocaleString('id-ID');
// Dibulatkan ke bawah supaya tidak melebih-lebihkan: 1.234 → "1.200+".
export const roundDown = (n) => (n >= 1000 ? Math.floor(n / 100) * 100 : n >= 100 ? Math.floor(n / 10) * 10 : n);

export const proofLines = ({ members, buyers30, cohort, facultyLabel, level } = {}) => {
  const out = [];
  if (Number(cohort) >= PROOF_MIN.cohort && facultyLabel && level) out.push({ id: 'cohort', icon: '🎓', text: `${fmt(roundDown(cohort))}${cohort >= 100 ? '+' : ''} mahasiswa ${facultyLabel} Tingkat ${level} sudah pakai Talqeeh` });
  else if (Number(members) >= PROOF_MIN.members) out.push({ id: 'members', icon: '🎓', text: `${fmt(roundDown(members))}+ Masisir sudah pakai Talqeeh` });
  if (Number(buyers30) >= PROOF_MIN.buyers30) out.push({ id: 'buyers', icon: '🔥', text: `${fmt(roundDown(buyers30))}${buyers30 >= 100 ? '+' : ''} orang ambil paket dalam 30 hari terakhir` });
  return out;
};
