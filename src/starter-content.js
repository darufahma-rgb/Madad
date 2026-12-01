/* Talqeeh — materi contoh untuk "Coba dalam 1 menit" (/mulai).
   Sumber: Matan al-Ajurrumiyyah karya Ibn Ajurrum (w. 723 H), awal Bab al-Kalam. Matan klasik yang tidak berhak cipta
   dan paling umum dipelajari semua fakultas sebagai dasar nahwu.
   Ringkasan dan soal di bawah ditulis tangan (bukan hasil AI) dan hanya memuat isi teks ini, jadi bisa dicek langsung
   ke kitabnya. Konten khusus fakultas bisa ditambahkan sebagai entri baru di STARTER_SAMPLES; tiap entri butuh teks
   sumber yang nyata.
   Semua tampil gratis dan tanpa memotong token. Token baru terpakai saat pengguna meminta soal baru dari AI. */

export const STARTER_SAMPLES = [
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

// Teks polos untuk dikirim ke AI Partner sebagai materi (judul + matan).
export const starterPlainText = (s) => `${s.title}\nSumber: ${s.source}\n\n${s.arabic.join('\n')}`;

// Materi contoh yang cocok untuk profil. Saat ini satu materi untuk semua; tambahkan entri per fakultas bila ada teks sumbernya.
export const pickStarter = (profile) => STARTER_SAMPLES.find(s => !profile?.faculty || !s.faculties || s.faculties.includes(profile.faculty)) || STARTER_SAMPLES[0];

// Status "Coba dalam 1 menit" per perangkat: seen, quiz (selesai), setId (materi contoh yang sudah dibuat di AI Partner).
export const STARTER_KEY = 'talqeeh_starter_v1';
export const readStarter = () => { try { return JSON.parse(localStorage.getItem(STARTER_KEY) || '{}') || {}; } catch { return {}; } };
export const writeStarter = (patch) => { try { localStorage.setItem(STARTER_KEY, JSON.stringify({ ...readStarter(), ...patch })); } catch {} };
