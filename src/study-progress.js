const DAY = 86400000;
const empty = () => ({ attempts: [], studied: {}, plans: {}, bankReports: [] });
const storageKey = (owner) => `talqeeh_study_progress_v1:${owner}`;

export const materialQuestion = (setId, essay, index) => ({
  key: `m:${setId}:${index}`, origin: 'materi', index,
  soal_ar: essay.soal_ar, soal_id: essay.soal_id || '', jenis: essay.jenis, ref: essay.jawaban_model || '',
});

export function readStudyProgress(owner) {
  if (!owner) return empty();
  try { return { ...empty(), ...JSON.parse(localStorage.getItem(storageKey(owner))) }; }
  catch { return empty(); }
}

export function updateStudyProgress(owner, update) {
  if (!owner) return false;
  try {
    localStorage.setItem(storageKey(owner), JSON.stringify(update(readStudyProgress(owner))));
    window.dispatchEvent(new Event('talqeeh:study-progress'));
    return true;
  } catch { return false; }
}

export function recordTahriri(owner, { at, title, setId, questions, report }) {
  return updateStudyProgress(owner, (state) => {
    const attempts = questions.filter(q => q.answered).map(q => ({
      id: `${at}:${setId || title}:${q.key}`,
      key: JSON.stringify([setId || q.q.origin, q.key, q.q.soal_ar, q.q.ref]),
      at, title, setId, question: q.q, score: q.skor,
      correct: q.sudah_benar || [], missing: q.kurang || [],
      language: q.koreksi_bahasa || [], tips: q.tips || '',
    }));
    const ids = new Set(attempts.map(a => a.id));
    const bankReports = !setId && report
      ? [{ at, title, skor: report.skor }, ...state.bankReports.filter(r => r.at !== at || r.title !== title)].slice(0, 100)
      : state.bankReports;
    return { ...state, bankReports, attempts: [...attempts, ...state.attempts.filter(a => !ids.has(a.id))].slice(0, 300) };
  });
}

export function tahririSeries(attempts) {
  const series = new Map();
  [...attempts].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).forEach(attempt => {
    const items = series.get(attempt.key) || [];
    items.push(attempt);
    series.set(attempt.key, items);
  });
  return [...series.values()].sort((a, b) => Date.parse(b.at(-1).at) - Date.parse(a.at(-1).at));
}

export function reviewQueue(series, sets, now = Date.now()) {
  const available = new Set(sets.map(set => set.id));
  return series.map(items => items.at(-1))
    .filter(a => a.missing.length && (!a.setId || available.has(a.setId)))
    .map(a => ({ ...a, due: Date.parse(a.at) + DAY }))
    .sort((a, b) => a.due - b.due)
    .map(a => ({ ...a, ready: a.due <= now }));
}

export function materialStatus(set, studied, reviews) {
  const progress = set.progress || {};
  if (progress.quiz_wrong?.length || reviews.some(r => r.setId === set.id)) return 'Perlu diulang';
  if (set.quiz_best_score != null || progress.essays_done || progress.tahriri_reports?.length || progress.syafawi_reports?.length) return 'Teruji';
  return studied[set.id] ? 'Dipelajari' : 'Belum mulai';
}

export function dateInputValue(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function daysUntil(date, now = new Date()) {
  return Math.round((Date.parse(date) - Date.parse(dateInputValue(now))) / DAY);
}
