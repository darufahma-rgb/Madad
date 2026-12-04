/* Aktivasi akun baru (Admin → Analitik → Corong): dari akun yang daftar di periode ini, siapa yang sudah mengunggah materi
   dan siapa yang sudah mendapat hasil AI. Yang belum, dikembalikan sebagai daftar kerja (paling baru dulu) lengkap dengan kontak. */
export const STUCK_LIMIT = 40;

export const computeActivation = (signups, sets, costLog, limit = STUCK_LIMIT) => {
  const hadSet = new Set((sets || []).map(s => s.member_code));
  const aiUsers = new Set((costLog || []).filter(c => c.member_code && !['ADMIN', 'system'].includes(c.member_code)).map(c => c.member_code));
  const notDone = (signups || []).filter(x => !aiUsers.has(x.code));
  const stuck = [...notDone]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, limit)
    .map(x => ({
      code: x.code, name: x.name || '', email: x.email || '', wa: x.whatsapp || '', at: x.created_at,
      stage: hadSet.has(x.code) ? 'sudah unggah materi, belum ada hasil AI' : 'belum mengunggah materi',
    }));
  return {
    madeSet: (signups || []).filter(x => hadSet.has(x.code)).length,
    gotResult: (signups || []).filter(x => aiUsers.has(x.code)).length,
    stuck, stuckTotal: notDone.length,
  };
};
