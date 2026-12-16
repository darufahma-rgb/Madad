/* Talqeeh — Nisab Arba' (النسب الأربع) antara dua kulli, untuk Lab Mantiq.
   Tiap pasangan: a dan b (untuk 'umum wa khushush muthlaq, a = yang lebih umum), contoh ijtima' dan iftiraq. */
import { kalimat } from './mantiq-engine.js';

export const NISBAH = {
  tasawi: { ar: 'التساوي', latin: 'Tasawi', inti: 'Setiap anggota yang satu pasti anggota yang lain, dan sebaliknya.',
    naqidh: 'Naqidh keduanya juga mutasawi (لا إنسان ولا ناطق).' },
  tabayun: { ar: 'التباين', latin: 'Tabayun', inti: 'Keduanya tidak pernah bertemu pada satu anggota pun.',
    naqidh: "Naqidh keduanya berbeda secara juz'i (تباين جزئي)." },
  muthlaq: { ar: 'العموم والخصوص المطلق', latin: "'Umum wa khushush muthlaq", inti: 'Setiap anggota yang khusus pasti anggota yang umum, tapi tidak sebaliknya.',
    naqidh: 'Naqidh keduanya terbalik: naqidh yang khusus menjadi umum (لا إنسان أعمّ من لا حيوان).' },
  minwajh: { ar: 'العموم والخصوص الوجهي', latin: "'Umum wa khushush min wajh", inti: 'Keduanya bertemu pada sebagian anggota, dan masing-masing punya anggota yang tidak dimiliki yang lain.',
    naqidh: "Naqidh keduanya berbeda secara juz'i (تباين جزئي)." },
};

export const PASANGAN = [
  { a: 'إنسان', b: 'ناطق', nisbah: 'tasawi', ijtima: 'زيد' },
  { a: 'إنسان', b: 'ضاحك', nisbah: 'tasawi', ijtima: 'زيد' },
  { a: 'إنسان', b: 'حجر', nisbah: 'tabayun', hanyaA: 'زيد', hanyaB: 'الصخرة' },
  { a: 'إنسان', b: 'فرس', nisbah: 'tabayun', hanyaA: 'زيد', hanyaB: 'هذا الفرس' },
  { a: 'ماء', b: 'نار', nisbah: 'tabayun', hanyaA: 'ماء النيل', hanyaB: 'نار الحطب' },
  { a: 'حيوان', b: 'إنسان', nisbah: 'muthlaq', ijtima: 'زيد', hanyaA: 'الفرس' },
  { a: 'جسم', b: 'حيوان', nisbah: 'muthlaq', ijtima: 'الفرس', hanyaA: 'الحجر' },
  { a: 'معدن', b: 'ذهب', nisbah: 'muthlaq', ijtima: 'الخاتم الذهبي', hanyaA: 'الحديد' },
  { a: 'حيوان', b: 'أبيض', nisbah: 'minwajh', ijtima: 'الفرس الأبيض', hanyaA: 'الفرس الأسود', hanyaB: 'الثلج' },
  { a: 'إنسان', b: 'أبيض', nisbah: 'minwajh', ijtima: 'الرومي', hanyaA: 'الزنجي', hanyaB: 'القطن' },
  { a: 'طير', b: 'أسود', nisbah: 'minwajh', ijtima: 'الغراب', hanyaA: 'الحمام الأبيض', hanyaB: 'الفحم' },
];

// Qadhiyyah yang menjadi bukti nisbah (sebagaimana di kitab).
export const qadhayaNisbah = ({ a, b, nisbah }) => {
  if (nisbah === 'tasawi') return [kalimat('A', a, b), kalimat('A', b, a)];
  if (nisbah === 'tabayun') return [kalimat('E', a, b), kalimat('E', b, a)];
  if (nisbah === 'muthlaq') return [kalimat('A', b, a), kalimat('O', a, b)];
  return [kalimat('I', a, b), kalimat('O', a, b), kalimat('O', b, a)];
};
