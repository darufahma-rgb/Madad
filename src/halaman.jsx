/* Talqeeh: daftar halaman. Tiap halaman terunduh saat dibuka.

   Halaman baru:
     1. berkasnya menaruh komponennya di window, seperti halaman lain: Object.assign(window, { HalamanBaruPage })
     2. tambah satu baris di sini
     3. impor dari sini di src/app.jsx
   'bagian:NamaKomponen' memuat berkas yang menyediakan nama itu beserta semua yang dibutuhkannya. Kebutuhannya dihitung
   sendiri saat build (scripts/bagian.mjs). Tanda + menambah nama lain yang harus ikut dimuat. */
import { buatPemuat, halaman, pelengkap } from './muat.jsx';

// Umum & info
export const LandingPage = halaman('LandingPage', () => import('bagian:LandingPage'));
export const EthicsPage = halaman('EthicsPage', () => import('bagian:EthicsPage'));
export const PrivacyPage = halaman('PrivacyPage', () => import('bagian:PrivacyPage'));
export const PurchaseRulesPage = halaman('PurchaseRulesPage', () => import('bagian:PurchaseRulesPage'));
export const DeveloperPage = halaman('DeveloperPage', () => import('bagian:DeveloperPage'));
export const TutorialPage = halaman('TutorialPage', () => import('bagian:TutorialPage'));

// Gabung & mitra
export const GabungPage = halaman('GabungPage', () => import('bagian:GabungPage'));
export const RombonganPage = halaman('RombonganPage', () => import('bagian:RombonganPage'));
export const MitraPage = halaman('MitraPage', () => import('bagian:MitraPage'));
export const StarterPage = halaman('StarterPage', () => import('bagian:StarterPage'));

// Beranda member
export const DashboardPage = halaman('DashboardPage', () => import('bagian:DashboardPage'));
export const LibraryPage = halaman('LibraryPage', () => import('bagian:LibraryPage'));
export const OnboardingPage = halaman('OnboardingPage', () => import('bagian:OnboardingPage'));
export const WelcomePage = halaman('WelcomePage', () => import('bagian:WelcomePage'));
export const StatistikPage = halaman('StatistikPage', () => import('bagian:StatistikPage'));
// Nama maddahnya dibaca lewat maddahName(), jadi daftar maddahnya ikut dimuat.
export const MurajaahPage = halaman('MurajaahPage', () => import('bagian:MurajaahPage+MADDAHS+MAHAD_MADDAH'));
export const ProgresBelajarPage = halaman('ProgresBelajarPage', () => import('bagian:ProgresBelajarPage'));
export const ProfilBelajarPage = halaman('ProfilBelajarPage', () => import('bagian:ProfilBelajarPage'));

// Maddah & prompt. Gerbang akun gratis (FreeMaddahGate) menyebut maddah pilihan pengguna, yang bisa dari kuliah atau Ma'had,
// jadi kedua datanya dimuat.
const maddahDetail = () => import('bagian:MaddahDetailPage+MAHAD_MADDAH');
export const MaddahPublikPage = halaman('MaddahPublikPage', () => import('bagian:MaddahPublikPage'));
export const MaddahHubPage = halaman('MaddahHubPage', () => import('bagian:MaddahHubPage'));
export const MaddahDetailPage = halaman('MaddahDetailPage', maddahDetail);
export const MaddahDetailErrorBoundary = halaman('MaddahDetailErrorBoundary', maddahDetail);
export const MahadMaddahPage = halaman('MahadMaddahPage', () => import('bagian:MahadMaddahPage'));
export const MahadDetailPage = halaman('MahadDetailPage', () => import('bagian:MahadDetailPage+MADDAHS'));
export const S2MaddahPage = halaman('S2MaddahPage', () => import('bagian:S2MaddahPage'));
export const SampleNahwuPage = halaman('SampleNahwuPage', () => import('bagian:SampleNahwuPage'));
export const PromptLibraryPage = halaman('PromptLibraryPage', () => import('bagian:PromptLibraryPage'));
export const ToolGuidePage = halaman('ToolGuidePage', () => import('bagian:ToolGuidePage'));
export const PathsPage = halaman('PathsPage', () => import('bagian:PathsPage'));
export const FrameworkPage = halaman('FrameworkPage', () => import('bagian:FrameworkPage'));
export const FrameworkDetailPage = halaman('FrameworkDetailPage', () => import('bagian:FrameworkDetailPage'));

// Muqaranah & Kurasah
export const MuqaranahPage = halaman('MuqaranahPage', () => import('bagian:MuqaranahPage'));
export const MuqaranahDetailPage = halaman('MuqaranahDetailPage', () => import('bagian:MuqaranahDetailPage'));
export const MuqaranahFormPage = halaman('MuqaranahFormPage', () => import('bagian:MuqaranahFormPage'));
export const KurasahPage = halaman('KurasahPage', () => import('bagian:KurasahPage'));
export const KurasahEditorPage = halaman('KurasahEditorPage', () => import('bagian:KurasahEditorPage'));

// AI Partner. Nama maddah di kartu materi dibaca lewat maddahName(), jadi daftar maddahnya ikut dimuat.
export const AiPartnerPage = halaman('AiPartnerPage', () => import('bagian:AiPartnerPage+MADDAHS+MAHAD_MADDAH'));
export const AiPartnerDetailPage = halaman('AiPartnerDetailPage', () => import('bagian:AiPartnerDetailPage+SummaryTab+TalkhisTab+PolaMateriTab+MADDAHS+MAHAD_MADDAH'));
export const AiPromptPage = halaman('AiPromptPage', () => import('bagian:AiPromptPage'));
export const LiveCaptionPage = halaman('LiveCaptionPage', () => import('bagian:LiveCaptionPage'));
export const IlmiIndexPage = halaman('IlmiIndexPage', () => import('bagian:IlmiIndexPage+MADDAHS+MAHAD_MADDAH'));

// Imtihan
export const SiapImtihanPage = halaman('SiapImtihanPage', () => import('bagian:SiapImtihanPage'));
export const ModeImtihanPage = halaman('ModeImtihanPage', () => import('bagian:ModeImtihanPage'));
export const PolaSoalPage = halaman('PolaSoalPage', () => import('bagian:PolaSoalPage'));
export const SyafawiHubPage = halaman('SyafawiHubPage', () => import('bagian:SyafawiHubPage'));
export const TahririHubPage = halaman('TahririHubPage', () => import('bagian:TahririHubPage'));
export const SoalDetailPage = halaman('SoalDetailPage', () => import('bagian:SoalDetailPage'));
export const SubmitSoalPage = halaman('SubmitSoalPage', () => import('bagian:SubmitSoalPage'));
export const BankSoalPublikPage = halaman('BankSoalPublikPage', () => import('bagian:BankSoalPublikPage'));
export const BankTalkhisPage = halaman('BankTalkhisPage', () => import('bagian:BankTalkhisPage'));
export const ChecklistSoalPage = halaman('ChecklistSoalPage', () => import('bagian:ChecklistSoalPage'));
export const Program30Page = halaman('Program30Page', () => import('bagian:Program30Page'));

// Permainan & lab
export const SeribuMenaraPage = halaman('SeribuMenaraPage', () => import('bagian:SeribuMenaraPage'));
export const MonopoliPage = halaman('MonopoliPage', () => import('bagian:MonopoliPage'));
export const BattlePage = halaman('BattlePage', () => import('bagian:BattlePage'));
export const MawarisPage = halaman('MawarisPage', () => import('bagian:MawarisPage'));
export const LabArudhPage = halaman('LabArudhPage', () => import('bagian:LabArudhPage'));
export const LabMantiqPage = halaman('LabMantiqPage', () => import('bagian:LabMantiqPage'));

// Acara
export const EventImtihanPage = halaman('EventImtihanPage', () => import('bagian:EventImtihanPage'));
export const EventImtihanRoute = halaman('EventImtihanRoute', () => import('bagian:EventImtihanRoute'));
export const MateriImtihanPage = halaman('MateriImtihanPage', () => import('bagian:MateriImtihanPage'));
export const PanitiaPage = halaman('PanitiaPage', () => import('bagian:PanitiaPage'));
export const SertifikatPage = halaman('SertifikatPage', () => import('bagian:SertifikatPage'));
export const ChallengePage = halaman('ChallengePage', () => import('bagian:ChallengePage'));
export const KompetisiPage = halaman('KompetisiPage', () => import('bagian:KompetisiPage'));
export const PialaPage = halaman('PialaPage', () => import('bagian:PialaPage'));
export const SeminarGate = halaman('SeminarGate', () => import('bagian:SeminarGate'));
export const PresentasiPage = halaman('PresentasiPage', () => import('bagian:PresentasiPage'));

// Admin
export const AdminPage = halaman('AdminPage', () => import('bagian:AdminPage'));

// Jendela onboarding dan tawaran sesudahnya di Beranda: hanya untuk pengguna baru, jadi menyusul.
export const OnboardingJendela = pelengkap('OnboardingPage', () => import('bagian:OnboardingPage'));
export const UpgradeOfferModal = pelengkap('UpgradeOfferModal', () => import('bagian:UpgradeOfferModal'));

// Data maddah untuk kotak pencarian (⌘K) dan ringkasan di halaman Gabung, dimuat saat dibutuhkan.
export const dataMaddah = buatPemuat(() => import('bagian:MADDAHS'));
export const dataPencarian = buatPemuat(() => import('bagian:MADDAHS+MUQARANAH_LIBRARY'));
