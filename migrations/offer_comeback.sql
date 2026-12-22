-- Tawaran balik Paket Imtihan Rp129.000 untuk yang sudah menekan bayar tapi belum jadi membayar (api/_lib/offer.js, COMEBACK_OFFER).
-- offer_comeback_at: kapan tawaran dimulai (saat akun membuka Talqeeh lagi); hitung mundur 24 jam dari sini. Satu akun sekali.
alter table members add column if not exists offer_comeback_at timestamptz;
