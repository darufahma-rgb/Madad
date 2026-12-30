/* Mode Imtihan — penyusun rencana belajar (murni, tanpa AI, tanpa jaringan).
   Masukan: jadwal imtihan [{ id, maddah, date: 'YYYY-MM-DD', kind: 'tahriri'|'syafawi'|'keduanya', setId?, bankMaddah? }],
   lama persiapan (30 / 14 / 7 hari), dan tanggal hari ini. Keluaran: daftar tugas harian per mata kuliah.
   Cara menyusun:
   - Tiap mata kuliah butuh sejumlah sesi (lebih banyak untuk persiapan yang lebih panjang) dengan urutan
     peta prioritas → pahami → hafalkan → uji, lalu satu sesi muraja'ah akhir di hari sebelum imtihannya.
   - Tiap hari ada beberapa slot sesi. Slot diisi mata kuliah yang paling "mepet" (sisa slot sebelum imtihannya
     dikurangi sesi yang belum dikerjakan paling kecil), jadi imtihan yang lebih dulu disiapkan lebih dulu tanpa
     menelantarkan yang belakangan.
   - Hari imtihan: hanya muraja'ah ringan untuk imtihan berikutnya (kalau ada). */

export const MODES = {
  30: { id: 30, label: '1 bulan', name: 'Lengkap', perDay: 3, sessions: 12, desc: 'Semua bab dipahami, dihafal, lalu diuji berulang. Cocok kalau imtihan masih jauh.' },
  14: { id: 14, label: '2 minggu', name: 'Padat', perDay: 3, sessions: 7, desc: 'Fokus ke bab yang sering keluar, tiap mata kuliah tetap dapat latihan soal.' },
  7:  { id: 7,  label: '1 minggu', name: 'Kilat', perDay: 4, sessions: 4, desc: 'Darurat: talkhis bab penting, flashcard, dan simulasi soal tahun lalu.' },
};

const DAY = 86400000;
export const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
export const isoOf = (d) => d.toISOString().slice(0, 10);
export const addDays = (iso, n) => isoOf(new Date(toDate(iso).getTime() + n * DAY));
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
export const validDate = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) && !isNaN(toDate(iso));

/* Urutan langkah untuk n sesi: sesi pertama selalu peta prioritas (Pola Soal), sesi terakhir selalu simulasi soal,
   sisanya kira-kira 50% pahami, 25% hafalkan, 25% uji. */
export const stepsFor = (n) => {
  if (n <= 0) return [];
  if (n === 1) return ['simulasi'];
  if (n === 2) return ['peta', 'simulasi'];
  if (n === 3) return ['peta', 'pahami', 'simulasi'];
  const mid = n - 2;
  const hafal = Math.max(1, Math.round(mid * 0.3));
  const uji = Math.max(0, Math.round(mid * 0.2));
  const pahami = Math.max(1, mid - hafal - uji);
  const out = ['peta'];
  for (let i = 0; i < pahami; i++) out.push('pahami');
  for (let i = 0; i < hafal; i++) out.push('hafal');
  for (let i = 0; i < mid - pahami - hafal; i++) out.push('uji');
  out.push('simulasi');
  return out;
};

const STEP_INFO = {
  peta:     { min: 20, title: 'Peta prioritas', desc: 'Lihat Pola Soal: bab mana yang paling sering keluar. Tandai bab yang belum kamu punya materinya.' },
  pahami:   { min: 50, title: 'Pahami bab', desc: 'Baca talkhis/ringkasan satu bab (mulai dari yang paling sering keluar), tanyakan yang belum paham ke tutor.' },
  hafal:    { min: 30, title: 'Hafalkan', desc: "Flashcard dan mufradat: ta'rif, pembagian, dan istilah kunci bab yang sudah dipahami." },
  uji:      { min: 30, title: 'Uji diri', desc: 'Kerjakan kuis tanpa melihat catatan. Soal yang salah dicatat dan diulang besok.' },
  simulasi: { min: 45, title: 'Simulasi ujian', desc: 'Kerjakan soal imtihan tahun lalu dengan waktu seperti ujian asli, lalu baca koreksinya.' },
  murajaah: { min: 60, title: "Muraja'ah akhir", desc: 'Besok imtihan: ulang semua hafalan maddah ini, yang belum hafal didahulukan. Lalu baca talkhis bab yang sering keluar, dan tidur cukup.' },
  ringan:   { min: 25, title: "Muraja'ah ringan", desc: 'Hari ini ada imtihan. Setelah selesai, ulang sebentar flashcard mata kuliah berikutnya.' },
};
export const stepInfo = (step) => STEP_INFO[step] || STEP_INFO.pahami;

/* exams: jadwal; mode: 30|14|7; today: 'YYYY-MM-DD'; done: { [examId]: jumlah sesi yang sudah dikerjakan } (dipakai saat menyusun ulang,
   langkah yang sudah dikerjakan tidak diulang). */
export const buildPlan = (exams, mode, today, done = {}) => {
  const cfg = MODES[mode] || MODES[14];
  const list = (exams || []).filter(e => e && e.maddah && validDate(e.date) && daysBetween(today, e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.maddah.localeCompare(b.maddah));
  if (!list.length) return { start: today, end: today, tasks: [], short: false, perDay: cfg.perDay };
  const first = list[0].date, last = list[list.length - 1].date;
  const wanted = addDays(first, -cfg.id);
  const start = wanted > today ? wanted : today;
  const short = daysBetween(today, first) < cfg.id;   // waktu sebelum imtihan pertama kurang dari pilihan
  const examDates = new Set(list.map(e => e.date));
  const dayBefore = new Map(list.map(e => [addDays(e.date, -1), e]));   // tanggal → imtihan esok hari (yang pertama kalau dua)

  // slot belajar per hari (hari imtihan & hari muraja'ah akhir tidak dipakai untuk sesi biasa)
  const days = [];
  for (let d = start; d < last; d = addDays(d, 1)) days.push(d);
  const freeSlots = (d) => (examDates.has(d) || dayBefore.has(d) ? 0 : cfg.perDay);
  const slotsBefore = (date) => days.filter(d => d < addDays(date, -1)).reduce((s, d) => s + freeSlots(d), 0);

  // sesi tiap mata kuliah: jumlah sesi pilihan mode, dipangkas kalau slotnya tidak cukup
  const totalSlots = (date) => slotsBefore(date);
  const st = list.map(e => {
    const steps = stepsFor(cfg.sessions);
    const skip = Math.min(steps.length, Math.max(0, Number(done[e.id]) || 0));
    return { e, steps, next: skip };
  });
  // kalau total kebutuhan sebelum suatu imtihan melebihi slot, kurangi sesi pahami/hafal dulu (peta & simulasi dipertahankan)
  for (const s of st) {
    const before = st.filter(x => x.e.date <= s.e.date);
    const need = before.reduce((n, x) => n + (x.steps.length - x.next), 0);
    const cap = totalSlots(s.e.date);
    if (need > cap) {
      const ratio = cap / need;
      for (const x of before) {
        const remain = x.steps.length - x.next;
        const keep = Math.max(Math.min(remain, 1), Math.floor(remain * ratio));
        if (keep < remain) x.steps = [...x.steps.slice(0, x.next), ...stepsFor(keep).slice(-keep)];
      }
    }
  }

  const tasks = [];
  const push = (date, s, step, k) => {
    const info = stepInfo(step);
    tasks.push({ id: `${s.e.id}:${k}:${step}`, date, examId: s.e.id, maddah: s.e.maddah, step, title: info.title, desc: info.desc, minutes: info.min, kind: s.e.kind || 'tahriri' });
  };
  for (const d of days) {
    // hari imtihan → muraja'ah ringan mata kuliah berikutnya
    if (examDates.has(d)) {
      const nxt = st.find(s => s.e.date > d);
      if (nxt) push(d, nxt, 'ringan', `r${d}`);
      continue;
    }
    // sehari sebelum imtihan → muraja'ah akhir (semua imtihan esok hari)
    if (dayBefore.has(d)) {
      for (const s of st.filter(x => x.e.date === addDays(d, 1))) push(d, s, 'murajaah', 'm');
      continue;
    }
    // Beban diratakan: sesi yang tersisa dibagi rata ke hari bebas yang tersisa (tidak semua dikerjakan di awal lalu kosong
    // menjelang imtihan). Mata kuliah yang sudah tidak punya kelonggaran tetap dijadwalkan hari ini.
    const left = st.reduce((n, s) => n + (d < addDays(s.e.date, -1) ? s.steps.length - s.next : 0), 0);
    const freeLeft = days.filter(x => x >= d && freeSlots(x) > 0).length;
    const tight = st.filter(s => s.next < s.steps.length && d < addDays(s.e.date, -1)
      && days.filter(x => x >= d && x < addDays(s.e.date, -1) && freeSlots(x) > 0).length * cfg.perDay <= s.steps.length - s.next).length;
    const quota = Math.min(cfg.perDay, Math.max(Math.ceil(left / Math.max(1, freeLeft)), tight));
    for (let slot = 0; slot < quota; slot++) {
      const cand = st.filter(s => s.next < s.steps.length && d < addDays(s.e.date, -1));
      if (!cand.length) break;
      // paling mepet dulu: sisa slot sebelum imtihannya (dari hari ini) dikurangi sesi yang belum dikerjakan
      const slack = (s) => days.filter(x => x >= d && x < addDays(s.e.date, -1)).reduce((n, x) => n + freeSlots(x), 0) - slot - (s.steps.length - s.next);
      // satu mata kuliah paling banyak 2 sesi sehari, kecuali tidak ada pilihan lain
      const today_ = tasks.filter(t => t.date === d);
      const fresh = cand.filter(s => today_.filter(t => t.examId === s.e.id).length < 2);
      const pool = fresh.length ? fresh : cand;
      pool.sort((a, b) => slack(a) - slack(b) || a.e.date.localeCompare(b.e.date));
      const s = pool[0];
      push(d, s, s.steps[s.next], s.next);
      s.next++;
    }
  }
  // imtihan hari ini (start = tanggal imtihan) atau besok tanpa hari lain: tetap beri muraja'ah
  return { start, end: last, tasks, short, perDay: cfg.perDay };
};

// Kesiapan per mata kuliah: tugas selesai / tugas total (0–100).
export const readiness = (tasks, done) => {
  const by = {};
  for (const t of tasks) {
    const r = by[t.examId] ||= { total: 0, done: 0 };
    r.total++; if (done[t.id]) r.done++;
  }
  return Object.fromEntries(Object.entries(by).map(([k, r]) => [k, Math.round((r.done / Math.max(1, r.total)) * 100)]));
};

// Jumlah sesi biasa (bukan muraja'ah) yang sudah dikerjakan per imtihan → dipakai buildPlan saat menyusun ulang.
export const doneCounts = (tasks, done) => {
  const out = {};
  for (const t of tasks) if (done[t.id] && !['murajaah', 'ringan'].includes(t.step)) out[t.examId] = (out[t.examId] || 0) + 1;
  return out;
};

// Tugas yang terlewat (tanggalnya sudah lewat, belum dicentang).
export const overdue = (tasks, done, today) => tasks.filter(t => t.date < today && !done[t.id]);

// Bersihkan jadwal hasil baca AI / isian pengguna.
export const cleanExams = (raw) => (Array.isArray(raw) ? raw : []).map((e, i) => ({
  id: String(e?.id || `e${Date.now().toString(36)}${i}`),
  maddah: String(e?.maddah || '').trim().slice(0, 120),
  date: validDate(e?.date) ? e.date : '',
  kind: ['tahriri', 'syafawi', 'keduanya'].includes(e?.kind) ? e.kind : 'tahriri',
  setId: e?.setId ? String(e.setId) : '',
  bankMaddah: e?.bankMaddah ? String(e.bankMaddah).slice(0, 160) : '',
})).filter(e => e.maddah).slice(0, 20);

/* Akun gratis: rencana & centang tetap gratis, tapi alat AI di balik tugasnya terbuka bertahap. Peta prioritas selalu terbuka,
   dan semua tugas di 2 hari pertama rencana terbuka supaya hasilnya terasa dulu. Sisanya dibuka dengan Paket Imtihan. */
export const FREE_DAYS = 2;
export const isTaskFree = (task, start) => task.step === 'peta' || (validDate(start) && task.date < addDays(start, FREE_DAYS));
