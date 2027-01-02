/* Tabel funnel_events hanya menerima beberapa nama event (check constraint, lihat migrations/funnel_*.sql). Event di bawah ini
   tidak ada di daftarnya, jadi dulu selalu ditolak database dan angkanya kosong di Admin (Mode Imtihan, video tutorial, kupon
   grup WhatsApp, dan lain-lain). Disimpan sebagai 'visit' dengan nama event di depan detailnya, lalu dikembalikan ke nama
   aslinya saat dibaca analitik, supaya database tidak perlu diubah. */
export const SEBAGAI_VISIT = ['imtihan', 'tutorial_video', 'selftest', 'kanvas_open', 'coupon', 'wa_prompt', 'view_live_caption', 'view_ilmi_index', 'asal', 'asal_akun', 'mitra'];

const PEMISAH = '__';   // detail biasa tidak pernah memakai dua garis bawah

export const keTabel = (event, detail = '') => (SEBAGAI_VISIT.includes(event) ? { event: 'visit', detail: `${event}${PEMISAH}${detail}` } : { event, detail });

export const dariTabel = (row) => {
  if (row?.event !== 'visit') return row;
  const i = String(row.detail || '').indexOf(PEMISAH);
  const event = i > 0 ? row.detail.slice(0, i) : '';
  return SEBAGAI_VISIT.includes(event) ? { ...row, event, detail: row.detail.slice(i + PEMISAH.length) } : row;
};
