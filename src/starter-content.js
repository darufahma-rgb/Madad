/* Talqeeh — materi contoh untuk "Coba dalam 1 menit" (/mulai).
   Sumber: Matan al-Ajurrumiyyah karya Ibn Ajurrum (w. 723 H), awal Bab al-Kalam. Matan klasik yang tidak berhak cipta
   dan paling umum dipelajari semua fakultas sebagai dasar nahwu.
   Ringkasan dan soal di bawah ditulis tangan (bukan hasil AI) dan hanya memuat isi teks ini, jadi bisa dicek langsung
   ke kitabnya. Konten khusus fakultas bisa ditambahkan sebagai entri baru di STARTER_SAMPLES; tiap entri butuh teks
   sumber yang nyata.
   Semua tampil gratis dan tanpa memotong token. Token baru terpakai saat pengguna meminta soal baru dari AI. */

import { uiLang } from './i18n.js';

const BASE_SAMPLES = [
  {
    id: 'ajurrumiyyah-kalam',
    title: 'Al-Ajurrumiyyah · Bab Al-Kalam (materi contoh)',
    short: 'Al-Ajurrumiyyah, Bab Al-Kalam',
    source: 'Matan al-Ajurrumiyyah, Ibn Ajurrum',
    arabic: [
      'الكَلامُ هُوَ اللَّفْظُ المُرَكَّبُ المُفِيدُ بِالوَضْعِ، وَأَقْسَامُهُ ثَلاثَةٌ: اسْمٌ، وَفِعْلٌ، وَحَرْفٌ جَاءَ لِمَعْنًى.',
      'فَالاسْمُ يُعْرَفُ بِالخَفْضِ، وَالتَّنْوِينِ، وَدُخُولِ الأَلِفِ وَاللامِ، وَحُرُوفِ الخَفْضِ، وَهِيَ: مِنْ، وَإِلَى، وَعَنْ، وَعَلَى، وَفِي، وَرُبَّ، وَالبَاءُ، وَالكَافُ، وَاللامُ، وَحُرُوفِ القَسَمِ، وَهِيَ: الوَاوُ، وَالبَاءُ، وَالتَّاءُ.',
      'وَالفِعْلُ يُعْرَفُ بِقَدْ، وَالسِّينِ، وَسَوْفَ، وَتَاءِ التَّأْنِيثِ السَّاكِنَةِ.',
      'وَالحَرْفُ مَا لا يَصْلُحُ مَعَهُ دَلِيلُ الاسْمِ وَلا دَلِيلُ الفِعْلِ.',
    ],
    summary: [
      ['Kalam', 'Lafaz yang tersusun (murakkab), memberi faedah (mufid), dan sesuai wadh\' bahasa Arab. Keempat syarat itu harus ada: lafzh, murakkab, mufid, wadh\'.'],
      ['Tiga bagian', 'Isim, fi\'il, dan harf yang datang untuk makna (harf ma\'na).'],
      ['Tanda isim', 'Khafdh (majrur), tanwin, masuknya alif-lam, huruf khafdh (min, ila, \'an, \'ala, fi, rubba, ba, kaf, lam), dan huruf qasam (waw, ba, ta).'],
      ['Tanda fi\'il', 'Masuknya qad, sin, saufa, dan ta\' ta\'nits yang sakinah.'],
      ['Harf', 'Kata yang tidak cocok dengan tanda isim maupun tanda fi\'il.'],
    ],
    quiz: [
      {
        q: 'Kata «كِتَابٌ» termasuk bagian kalam yang mana?',
        options: ['Isim', 'Fi\'il', 'Harf'],
        answer: 0,
        why: 'Ia bertanwin, dan tanwin adalah salah satu tanda isim.',
      },
      {
        q: 'Pada «قَدْ قَامَ زَيْدٌ», kata «قَامَ» adalah…',
        options: ['Isim', 'Fi\'il', 'Harf'],
        answer: 1,
        why: 'Ia didahului «قَدْ», dan masuknya qad adalah tanda fi\'il.',
      },
      {
        q: 'Mana yang BUKAN tanda isim?',
        options: ['Tanwin', 'Masuknya «قَدْ»', 'Masuknya alif-lam', 'Huruf khafdh'],
        answer: 1,
        why: '«قَدْ» adalah tanda fi\'il. Tanwin, alif-lam, dan huruf khafdh adalah tanda isim.',
      },
      {
        q: 'Pada «ذَهَبْتُ مِنَ الْبَيْتِ», kata «الْبَيْتِ» dikenali sebagai isim karena…',
        options: ['Didahului «مِنْ» dan ada alif-lam', 'Didahului «قَدْ»', 'Berakhir dengan ta\' ta\'nits sakinah'],
        answer: 0,
        why: '«مِنْ» adalah huruf khafdh, dan «الْ» adalah alif-lam. Keduanya tanda isim.',
      },
    ],
  },
];

// Terjemahan tampilan per bahasa (Arab, id, dan kunci jawaban tetap dari BASE_SAMPLES).
// Kunci jawaban berupa indeks, jadi urutan pilihan di sini harus sama dengan versi Indonesia.
const LOCALIZED = {
  ms: {
    'ajurrumiyyah-kalam': {
      title: 'Al-Ajurrumiyyah · Bab Al-Kalam (bahan contoh)',
      summary: [
        ['Kalam', 'Lafaz yang tersusun (murakkab), memberi faedah (mufid), dan menepati wadh\' bahasa Arab. Keempat-empat syarat ini mesti ada: lafzh, murakkab, mufid, wadh\'.'],
        ['Tiga bahagian', 'Isim, fi\'il, dan harf yang datang untuk makna (harf ma\'na).'],
        ['Tanda isim', 'Khafdh (majrur), tanwin, kemasukan alif-lam, huruf khafdh (min, ila, \'an, \'ala, fi, rubba, ba, kaf, lam), dan huruf qasam (waw, ba, ta).'],
        ['Tanda fi\'il', 'Kemasukan qad, sin, saufa, dan ta\' ta\'nits yang sakinah.'],
        ['Harf', 'Kata yang tidak sesuai dengan tanda isim mahupun tanda fi\'il.'],
      ],
      quiz: [
        { q: 'Kata «كِتَابٌ» tergolong dalam bahagian kalam yang mana?', options: ['Isim', 'Fi\'il', 'Harf'], why: 'Ia bertanwin, dan tanwin ialah salah satu tanda isim.' },
        { q: 'Dalam «قَدْ قَامَ زَيْدٌ», kata «قَامَ» ialah…', options: ['Isim', 'Fi\'il', 'Harf'], why: 'Ia didahului «قَدْ», dan kemasukan qad ialah tanda fi\'il.' },
        { q: 'Yang manakah BUKAN tanda isim?', options: ['Tanwin', 'Kemasukan «قَدْ»', 'Kemasukan alif-lam', 'Huruf khafdh'], why: '«قَدْ» ialah tanda fi\'il. Tanwin, alif-lam, dan huruf khafdh ialah tanda isim.' },
        { q: 'Dalam «ذَهَبْتُ مِنَ الْبَيْتِ», kata «الْبَيْتِ» dikenali sebagai isim kerana…', options: ['Didahului «مِنْ» dan ada alif-lam', 'Didahului «قَدْ»', 'Berakhir dengan ta\' ta\'nits sakinah'], why: '«مِنْ» ialah huruf khafdh, dan «الْ» ialah alif-lam. Kedua-duanya tanda isim.' },
      ],
    },
  },
  en: {
    'ajurrumiyyah-kalam': {
      title: 'Al-Ajurrumiyyah · Chapter on Al-Kalam (sample material)',
      summary: [
        ['Kalam', 'An utterance that is composed (murakkab), conveys a complete meaning (mufid), and follows the conventions (wadh\') of Arabic. All four conditions must be met: lafzh, murakkab, mufid, wadh\'.'],
        ['Three parts', 'Ism, fi\'l, and a harf that comes for a meaning (harf ma\'na).'],
        ['Signs of an ism', 'Khafdh (majrur), tanwin, taking alif-lam, the khafdh particles (min, ila, \'an, \'ala, fi, rubba, ba, kaf, lam), and the oath particles (waw, ba, ta).'],
        ['Signs of a fi\'l', 'Taking qad, sin, saufa, and the sakin ta\' ta\'nits.'],
        ['Harf', 'A word that accepts neither the signs of an ism nor those of a fi\'l.'],
      ],
      quiz: [
        { q: 'Which part of speech is the word «كِتَابٌ»?', options: ['Ism', 'Fi\'l', 'Harf'], why: 'It has tanwin, and tanwin is one of the signs of an ism.' },
        { q: 'In «قَدْ قَامَ زَيْدٌ», the word «قَامَ» is…', options: ['Ism', 'Fi\'l', 'Harf'], why: 'It is preceded by «قَدْ», and taking qad is a sign of a fi\'l.' },
        { q: 'Which one is NOT a sign of an ism?', options: ['Tanwin', 'Taking «قَدْ»', 'Taking alif-lam', 'A khafdh particle'], why: '«قَدْ» is a sign of a fi\'l. Tanwin, alif-lam, and the khafdh particles are signs of an ism.' },
        { q: 'In «ذَهَبْتُ مِنَ الْبَيْتِ», the word «الْبَيْتِ» is recognised as an ism because…', options: ['It follows «مِنْ» and has alif-lam', 'It follows «قَدْ»', 'It ends with a sakin ta\' ta\'nits'], why: '«مِنْ» is a khafdh particle, and «الْ» is alif-lam. Both are signs of an ism.' },
      ],
    },
  },
};

// Gabungkan teks terjemahan ke materi dasar; kunci jawaban (indeks) tetap milik versi Indonesia.
export const localizeSample = (s, lang) => {
  const tr = LOCALIZED[lang]?.[s.id];
  if (!tr) return s;
  return {
    ...s,
    title: tr.title || s.title,
    summary: tr.summary || s.summary,
    quiz: s.quiz.map((q, i) => (tr.quiz?.[i] ? { ...q, q: tr.quiz[i].q, options: tr.quiz[i].options, why: tr.quiz[i].why } : q)),
  };
};

// Bahasa dibaca sekali saat modul dimuat; ganti bahasa memuat ulang halaman.
export const STARTER_SAMPLES = BASE_SAMPLES.map(s => localizeSample(s, uiLang()));

// Teks polos untuk dikirim ke AI Partner sebagai materi (judul + matan).
export const starterPlainText = (s) => `${s.title}\nSumber: ${s.source}\n\n${s.arabic.join('\n')}`;

// Materi contoh yang cocok untuk profil. Saat ini satu materi untuk semua; tambahkan entri per fakultas bila ada teks sumbernya.
export const pickStarter = (profile) => STARTER_SAMPLES.find(s => !profile?.faculty || !s.faculties || s.faculties.includes(profile.faculty)) || STARTER_SAMPLES[0];

// Status "Coba dalam 1 menit" per perangkat: seen, quiz (selesai), setId (materi contoh yang sudah dibuat di AI Partner).
export const STARTER_KEY = 'talqeeh_starter_v1';
export const readStarter = () => { try { return JSON.parse(localStorage.getItem(STARTER_KEY) || '{}') || {}; } catch { return {}; } };
export const writeStarter = (patch) => { try { localStorage.setItem(STARTER_KEY, JSON.stringify({ ...readStarter(), ...patch })); } catch {} };
