import { t } from './i18n.js';
/* Label jurusan & kelas Bank Talkhis, dipakai halaman bank, landing, dan admin.
   Ma'had (Bu'uts) bukan fakultas dan kelasnya bukan "tingkat": kolom tingkat 1–3 = I'dadi 1–3, 4–6 = Tsanawi 1–3. */
export const FAKULTAS_LABEL = { ushuluddin: 'Ushuluddin', syariah: 'Syariah', lughah: "Lughah 'Arabiyah", dirasat: 'Dirasat Islamiyah', dakwah: 'Dakwah', mahad: "Ma'had", umum: t('Umum') };
export const kelasMahad = (n) => (n > 3 ? `Tsanawi ${n - 3}` : `I'dadi ${n}`);
export const labelJurusan = (x) => (x.fakultas === 'mahad' ? FAKULTAS_LABEL.mahad : t('Jurusan {nama}', { nama: FAKULTAS_LABEL[x.fakultas] || FAKULTAS_LABEL.umum }));
export const labelTingkat = (x) => (!x.tingkat ? '' : x.fakultas === 'mahad' ? kelasMahad(Number(x.tingkat)) : t('Tingkat {n}', { n: x.tingkat }));
