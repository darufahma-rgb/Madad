import React from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Kebijakan Privasi (publik; juga dipakai sebagai privacy policy link di Google OAuth) */

const PRIVACY_UPDATED = "26 Desember 2026";
const ADMIN_WA = "https://wa.me/6281311506025";

const PRIVACY_SECTIONS = [
  {
    title: t("Data dari akun Google"),
    body: [
      t("Saat kamu masuk dengan Google, Talqeeh hanya menerima nama, alamat email, dan foto profil dasar akunmu. Data ini dipakai untuk mengenali akunmu dan menghubungkannya ke keanggotaan Talqeeh."),
      t("Talqeeh tidak mengakses Gmail, Drive, kontak, atau data Google lainnya."),
    ],
  },
  {
    title: t("Data keanggotaan"),
    body: [
      t("ID member internal, email akun Google yang terhubung, nama, nomor WhatsApp (dari checkout atau yang kamu berikan ke admin), paket yang kamu ambil, status dan masa berlaku keanggotaan serta langganan AI Partner, dan waktu login terakhir. Data ini dipakai untuk mengelola akses dan menghubungimu soal keanggotaan."),
      t("Untuk member lama, admin bisa membuat PIN aktivasi sekali pakai yang berlaku 14 hari. PIN dihapus begitu dipakai untuk menghubungkan keanggotaan ke akun Google."),
    ],
  },
  {
    title: t("Data belajar"),
    body: [
      t("Profil belajar dari onboarding (fakultas, tingkat, gaya belajar), catatan Kurasah, progress, niat dan presensi harian, aktivitas maddah, muqaranah buatanmu, dan tanda \"paham/belum\" di Bank Soal. Data ini disinkronkan supaya kamu bisa melanjutkan belajar di perangkat lain."),
      t("Kalau kamu masuk, progres game Talqeeh World juga disimpan di akunmu: nama karakter, level, uang dan barang di game, hasil belajar, serta judul talkhis dan contoh yang kamu tulis di talaqqi. Isi talkhis yang kamu pasang di game tetap di perangkatmu. Kalau kamu masuk lewat tautan ajakan teman, kami mencatat akun mana yang mengajakmu."),
    ],
  },
  {
    title: t("AI Partner Belajar"),
    body: [
      t("Kalau kamu memakai AI Partner, teks materi yang kamu unggah disimpan bersama hasil belajarnya (ringkasan, peta konsep, mufradat, flashcard, kuis, soal tahriri beserta jawaban dan nilaimu, hasil terjemah/i'rab, dan riwayat chat tutor). File asli tidak pernah disimpan."),
      t("Dokumen Word, PowerPoint, Excel, TXT, dan PDF berteks dibaca langsung di perangkatmu. Foto, halaman PDF hasil scan, dan potongan rekaman audio/video (per 1 menit) dikirim ke penyedia AI untuk dibaca atau ditranskrip, lalu hanya teksnya yang disimpan."),
      t("Pemrosesan AI dilakukan oleh penyedia pihak ketiga melalui OpenRouter: model Claude (Anthropic) untuk materi dan model Gemini (Google) untuk transkrip rekaman. Jangan mengunggah data pribadi atau rahasia ke dalam materi."),
      t("Muqarrar di Ilmi Index privat secara bawaan. Kalau kamu memilih menyumbangkannya ke Pustaka Talqeeh, admin membaca teksnya untuk memeriksa. Kalau diterima, teks dan indeksnya disalin ke pustaka dan bisa dikutip dalam jawaban untuk pengguna lain, tanpa menampilkan namamu. File PDF asli tidak dikirim. Sumbangan yang belum diterima bisa kamu batalkan. Salinan yang sudah diterima tetap ada walau dokumenmu dihapus, dan bisa dicabut dengan menghubungi admin Talqeeh."),
      t("Materi AI Partner juga privat secara bawaan. Materi dari PDF atau foto kitab/muqarrar bisa kamu sumbangkan lewat tombol \"Sumbangkan materi\". Setelah kamu setuju, admin membaca teksnya untuk memeriksa. Kalau diterima, teks materi dan talkhisnya disalin ke Talqeeh dan bisa dipakai untuk membantu pengguna lain, misalnya talkhisnya langsung diberikan kepada pengguna yang mengunggah muqarrar yang sama, tanpa menampilkan namamu. Ringkasan, kuis, flashcard, chat tutor, dan nilaimu tidak ikut disalin. Aturan pembatalan dan pencabutannya sama dengan sumbangan Ilmi Index."),
    ],
  },
  {
    title: t("Bank Soal"),
    body: [
      t("Saat kamu mengirim soal imtihan, kami menyimpan nama, nomor WhatsApp, dan foto soal untuk verifikasi dan pengiriman reward. Foto soal dihapus setelah soal diproses atau ditolak; hanya teks soal yang disetujui yang ditampilkan."),
    ],
  },
  {
    title: t("Pembayaran"),
    body: [
      t("Pembayaran diproses oleh Mayar. Talqeeh hanya menerima konfirmasi pembayaran (produk, nominal, nama, email, dan nomor HP yang kamu isi saat checkout) untuk mengaktifkan keanggotaan. Data kartu, rekening, atau dompet digitalmu tidak pernah kami terima atau simpan."),
    ],
  },
  {
    title: t("Penyimpanan dan pihak ketiga"),
    body: [
      t("Data disimpan di Supabase (database dan autentikasi) dan aplikasi dijalankan di Vercel. Sebagian data juga disimpan di browsermu (localStorage) supaya aplikasi tetap cepat."),
      t("Kami tidak menjual datamu dan tidak memakainya untuk iklan."),
      t("Penggunaan informasi yang diterima dari Google API mematuhi Google API Services User Data Policy, termasuk ketentuan Limited Use."),
    ],
  },
  {
    title: t("Hak kamu"),
    body: [
      t("Kamu bisa meminta salinan, perbaikan, atau penghapusan seluruh datamu kapan saja dengan menghubungi admin Talqeeh lewat WhatsApp. Setelah akun dihapus, akses keanggotaan ikut berakhir."),
    ],
  },
];

const PrivacyPage = () => (
  <div className="page-enter">
    <PageHeader
      kicker={t("Kebijakan Privasi")}
      title={t("Data apa yang kami simpan, dan untuk apa.")}
      subtitle={t("Berlaku sejak {date}.", { date: PRIVACY_UPDATED })}
    />
    <section className="pb-24">
      <div className="container-x max-w-3xl space-y-4">
        {PRIVACY_SECTIONS.map(s => (
          <div key={s.title} className="card-glass p-6 md:p-8">
            <h2 className="font-display text-xl font-semibold text-ink mb-3">{s.title}</h2>
            {s.body.map((p, i) => (
              <p key={i} className="text-ink-muted leading-relaxed mb-3 last:mb-0">{p}</p>
            ))}
          </div>
        ))}
        <div className="card-glass p-6 md:p-8">
          <h2 className="font-display text-xl font-semibold text-ink mb-3">{t("Kontak")}</h2>
          <p className="text-ink-muted leading-relaxed">
            {t("Pertanyaan atau permintaan soal data:")}{" "}
            <a href={ADMIN_WA} target="_blank" rel="noopener noreferrer" className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
              {t("WhatsApp admin Talqeeh")}
            </a>{" "}
            · Instagram @ai.gypt
          </p>
        </div>
      </div>
    </section>
  </div>
);

Object.assign(window, { PrivacyPage });
