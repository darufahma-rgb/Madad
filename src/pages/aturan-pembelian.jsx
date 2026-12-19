import React from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Aturan Pembelian (publik): pembelian final, dua pengecualian. Ringkasannya (PurchaseNote, layout.jsx)
   tampil di dekat tombol bayar. Kalau isinya berubah, ubah juga tanggal berlakunya. */

const RULES_UPDATED = "19 Desember 2026";
const RULES_ADMIN_WA = "https://wa.me/6281311506025";

const RuleBlock = ({ title, children }) => (
  <div className="card-glass p-6 md:p-8">
    <h2 className="font-display text-xl font-semibold text-ink mb-3">{title}</h2>
    <div className="text-ink-muted leading-relaxed space-y-3">{children}</div>
  </div>
);

const PurchaseRulesPage = () => (
  <div className="page-enter">
    <PageHeader
      kicker={t("Aturan Pembelian")}
      title={t("Sebelum membeli, baca ini dulu.")}
      subtitle={t("Berlaku sejak {date}.", { date: RULES_UPDATED })}
    />
    <section className="pb-24">
      <div className="container-x max-w-3xl space-y-4">
        <RuleBlock title={t("Semua pembelian bersifat final")}>
          <p>{t("Uang yang sudah dibayarkan tidak dapat dikembalikan, termasuk kalau kamu berubah pikiran, salah pilih paket, atau belum sempat memakainya.")}</p>
          <p>{t("Akun gratis tersedia supaya kamu bisa mencoba dulu. Pastikan Talqeeh cocok untukmu sebelum membeli.")}</p>
        </RuleBlock>
        <RuleBlock title={t("Pengecualian")}>
          <p>{t("Uang dikembalikan penuh kalau:")}</p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>{t("Kamu terbayar dua kali untuk pembelian yang sama.")}</li>
            <li>{t("Pembayaranmu berhasil, tapi aksesnya tidak bisa kami aktifkan dalam 3 hari kerja setelah kamu melapor.")}</li>
          </ol>
        </RuleBlock>
        <RuleBlock title={t("Garansi Siap Imtihan")}>
          <p>{t("Tetap berlaku untuk Paket Imtihan. Penggantinya berupa token, bukan uang. Syaratnya ada di halaman Paket & Harga.")}</p>
        </RuleBlock>
        <RuleBlock title={t("Ada kendala?")}>
          <p>
            {t("Hubungi admin lewat WhatsApp dengan kode akunmu. Kami bantu sampai bisa dipakai:")}{" "}
            <a href={RULES_ADMIN_WA} target="_blank" rel="noopener noreferrer" className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
              {t("WhatsApp admin Talqeeh")}
            </a>
          </p>
        </RuleBlock>
      </div>
    </section>
  </div>
);

Object.assign(window, { PurchaseRulesPage });
