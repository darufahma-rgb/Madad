/* Potongan kecil onboarding yang dipakai di luar halaman onboarding, dipisah supaya halaman lain tidak ikut mengunduh
   seluruh src/pages/onboarding.jsx. */
// Satu pertanyaan lanjutan untuk pelajar non-Azhar (onboarding tetap pendek: mereka melewati pertanyaan khusus Azhar).
export const STUDY_COUNTRIES = [
  { id: "SA", label: "Arab Saudi", code: "SA" }, { id: "YE", label: "Yaman", code: "YE" }, { id: "SD", label: "Sudan", code: "SD" },
  { id: "MA", label: "Maroko", code: "MA" }, { id: "TR", label: "Turki", code: "TR" }, { id: "JO", label: "Yordania", code: "JO" },
  { id: "KW", label: "Kuwait", code: "KW" }, { id: "QA", label: "Qatar", code: "QA" }, { id: "AE", label: "Uni Emirat Arab", code: "AE" },
  { id: "LY", label: "Libya", code: "LY" }, { id: "TN", label: "Tunisia", code: "TN" }, { id: "PK", label: "Pakistan", code: "PK" },
  { id: "MY", label: "Malaysia", code: "MY" }, { id: "other", label: "Negara lain", icon: "compass" },
];

// Setelah onboarding, akun gratis ditawari paket berbayar sekali (UpgradeOfferModal). "Nanti saja" menutupnya.
export const UPGRADE_OFFER_KEY = "talqeeh_upgrade_offer_pending";
export const readUpgradeOffer = () => { try { return localStorage.getItem(UPGRADE_OFFER_KEY) === "1"; } catch { return false; } };
export const clearUpgradeOffer = () => { try { localStorage.removeItem(UPGRADE_OFFER_KEY); } catch {} };

Object.assign(window, { STUDY_COUNTRIES, readUpgradeOffer });
