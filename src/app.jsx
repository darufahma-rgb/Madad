import React, { useState, useEffect, useRef } from 'react';
import { namaUtama } from './termin.js';
import TutorialModal, { openTutorial } from './components/tutorial-modal.jsx';
import WhatsappPrompt from './components/whatsapp-prompt.jsx';
import RatingPrompt from './components/rating-prompt.jsx';
import UnpaidNotice from './components/unpaid-notice.jsx';
import H3Offer from './components/h3-offer.jsx';
import PosterImtihan from './components/poster-imtihan.jsx';
import PopupGrupPiala from './piala-grup.jsx';
import BuyerInvite from './components/buyer-invite.jsx';
import { trackFeature } from './feature-track.jsx';
import { pesertaPiala } from './kompetisi-config.js';
import { simpanAjakan, kirimAjakan, panggilAjak } from './game-ajak.js';
import { halamanPertama } from './muat.jsx';
// Halaman diunduh saat dibuka. Halaman baru didaftarkan di src/halaman.jsx.
import {
  LandingPage, EthicsPage, PrivacyPage, PurchaseRulesPage, DeveloperPage, TutorialPage, GabungPage, RombonganPage,
  MitraPage, StarterPage, DashboardPage, LibraryPage, OnboardingPage, WelcomePage, StatistikPage, ProgresBelajarPage, MurajaahPage,
  ProfilBelajarPage, MaddahPublikPage, MaddahHubPage, MaddahDetailPage, MaddahDetailErrorBoundary, MahadMaddahPage,
  MahadDetailPage, S2MaddahPage, SampleNahwuPage, PromptLibraryPage, ToolGuidePage, PathsPage, FrameworkPage,
  FrameworkDetailPage, MuqaranahPage, MuqaranahDetailPage, MuqaranahFormPage, KurasahPage, KurasahEditorPage,
  AiPartnerPage, AiPartnerDetailPage, AiPromptPage, LiveCaptionPage, IlmiIndexPage, SiapImtihanPage, ModeImtihanPage,
  PolaSoalPage, SyafawiHubPage, TahririHubPage, SoalDetailPage, SubmitSoalPage, BankSoalPublikPage, BankTalkhisPage,
  ChecklistSoalPage, Program30Page, SeribuMenaraPage, MonopoliPage, BattlePage, MawarisPage, LabArudhPage,
  LabMantiqPage, EventImtihanPage, EventImtihanRoute, MateriImtihanPage, PanitiaPage, SertifikatPage, ChallengePage,
  KompetisiPage, PialaPage, SeminarGate, PresentasiPage, AdminPage,
} from './halaman.jsx';

/* Talqih, App shell + routing */

/* ── Error Boundary (BN-6) ── */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("Talqeeh ErrorBoundary:", error, info?.componentStack);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight:"100vh", display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center",
          background:"var(--bg-0, #0c0c0c)", padding:"24px", textAlign:"center",
        }}>
          <div style={{fontFamily:"Georgia,'Times New Roman',serif",fontSize:"2rem",color:"var(--a-gold, #C9A86A)",marginBottom:"12px"}}>
            تَلْقِيح
          </div>
          <h2 style={{fontFamily:"DM Sans,sans-serif",color:"#F5F0FF",fontSize:"1.25rem",marginBottom:"8px"}}>
            Ada yang tidak beres
          </h2>
          <p style={{color:"var(--a-green, #6ee7b7)",fontSize:"0.9rem",marginBottom:"16px",maxWidth:"520px",lineHeight:"1.6"}}>
            {this.state.error?.message || "Coba refresh halaman. Kalau masalah berlanjut, hubungi admin Talqeeh."}
          </p>
          {this.state.error && (
            <pre style={{color:"var(--a-red, #f87171)",fontSize:"0.75rem",textAlign:"left",background:"rgba(var(--fg, 255,255,255),0.05)",padding:"12px",borderRadius:"8px",maxWidth:"90vw",overflowX:"auto",marginBottom:"20px",maxHeight:"200px"}}>
              {this.state.error.stack}
            </pre>
          )}
          <button
            onClick={() => window.location.reload()}
            style={{
              background:"linear-gradient(160deg,#3ecf8e,#2aa870)", color:"#0c0c0c",
              border:"none", borderRadius:"12px", padding:"12px 28px",
              fontSize:"15px", cursor:"pointer", fontFamily:"DM Sans,sans-serif",
            }}>
            Refresh Halaman
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Paket yang dipilih sebelum login; bertahan melewati redirect OAuth Google.
const JOIN_PLAN_KEY = "talqeeh_join_plan";
const readJoinPlan = () => { try { return localStorage.getItem(JOIN_PLAN_KEY); } catch { return null; } };
const saveJoinPlan = (plan) => {
  try { plan ? localStorage.setItem(JOIN_PLAN_KEY, plan) : localStorage.removeItem(JOIN_PLAN_KEY); } catch {}
};

// Halaman premium yang terkunci untuk akun gratis (cocok awalan path).
const FREE_LOCKED_PATHS = ["/siap-imtihan", "/paths", "/prompt-library", "/tools", "/s2-maddah"];
const isFreeLocked = (path) => FREE_LOCKED_PATHS.some(p => path === p || path.startsWith(p + "/") || path.startsWith(p + "?"));

// Tujuan setelah login. Halaman yang meminta login (mis. gerbang seminar) menitipkan tujuannya di sessionStorage
// (berlaku 15 menit); tanpa titipan, pengguna ke dashboard seperti biasa.
const postLoginPath = () => {
  try {
    const raw = sessionStorage.getItem("talqeeh_return_to");
    if (raw) {
      sessionStorage.removeItem("talqeeh_return_to");
      const r = JSON.parse(raw);
      if (r && typeof r.path === "string" && r.path.startsWith("/") && Date.now() - (r.at || 0) < 15 * 60 * 1000) return r.path;
    }
  } catch {}
  return "/dashboard";
};

// Paket token disimpan sebagai "token:<id paket>" supaya pilihan tidak hilang saat login Google (halaman bisa dimuat ulang).
const isTokenPlan = (plan) => typeof plan === "string" && plan.startsWith("token:");
// "imtihan_bayar": datang dari tautan langsung bayar; sesudah login kembali ke pembuatan tagihannya.
// "imtihan_bayar100": sama, dengan pilihan 100rb token.
const isDirectPay = (plan) => plan === "imtihan_bayar" || plan === "imtihan_bayar100";
const gabungPath = (plan) => (isDirectPay(plan) ? (plan === "imtihan_bayar100" ? window.DIRECT_PAY_PLUS_PATH : window.DIRECT_PAY_PATH) : isTokenPlan(plan) ? `/gabung?plan=token&pack=${encodeURIComponent(plan.slice(6))}` : `/gabung${plan ? `?plan=${plan}` : ""}`);

const App = () => {
  const path = useRoute();
  const { session, profile, authStatus, authInfo, isFree, canUpgrade, startFreeAccount } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const autoFreeStarted = useRef(false);
  const resumePath = useRef(null);   // tujuan bayar yang dilanjutkan sesudah login; mengalahkan pengalihan "/" → dashboard di bawah
  // Corong konversi: satu "kunjungan" per pengunjung per hari (src/funnel.jsx).
  useEffect(() => { window.logFunnel?.('visit'); window.catatAsal?.(); }, []);
  useEffect(() => { if (session?.code) window.catatAsalAkun?.(); }, [session?.code]);
  // Pemakaian fitur non-AI per anggota (src/feature-track.jsx): sekali per fitur per hari.
  useEffect(() => { if (session?.code) trackFeature(path); }, [session?.code, path]);
  // Akun yang datang lewat tautan kerja sama ditandai ke kekeluargaannya, di halaman mana pun ia kembali setelah login.
  useEffect(() => { if (session?.code) window.tagPartnerReferral?.(); }, [session?.code]);
  // Tautan ajakan mitra (?ref=<kode>): disimpan di browser, lalu akun ditandai ke mitranya setelah login.
  useEffect(() => { window.captureAffiliateRef?.(); }, [path]);
  // Ajakan teman dari game Talqeeh World (?teman=<kode>): disimpan di browser, lalu dicatat sekali akunnya jadi.
  useEffect(() => { try { simpanAjakan(window.localStorage, window.location.href); } catch {} }, [path]);
  useEffect(() => { if (session?.code) kirimAjakan(window.localStorage, panggilAjak).catch(() => {}); }, [session?.code]);
  // Tautan kupon dari admin: diklaim sekali akunnya sudah login, lalu pengguna dibawa ke halaman bayar.
  useEffect(() => { window.captureCouponLink?.(); }, [path]);
  useEffect(() => {
    if (!session?.code) return;
    window.claimCouponLink?.(session.code).then(r => {
      if (!r) return;
      // Paket yang dipilih sebelum kupon (mis. paket token harga normal) tidak dilanjutkan lagi: tujuannya sekarang harga kupon.
      if (r.ok) { saveJoinPlan(null); navigate("/gabung?plan=imtihan"); }
      window.alert(r.ok ? `Kupon aktif! Harga ${namaUtama()} ${formatRupiah(r.offer.price)} berlaku sampai ${window.offerEndLabel(r.offer.endsAt)}. Kodenya sudah terpasang otomatis.` : r.message);
    }).catch(() => {});
  }, [session?.code]);
  // Selesai main 1 ronde coba sebelum masuk: potongannya diambil begitu akunnya siap, lalu ke halaman bayar.
  useEffect(() => {
    if (!session?.code) return;
    window.claimGameBonus?.(session.code).then(r => {
      if (!r) return;
      if (r.ok) { saveJoinPlan(null); navigate("/gabung?plan=imtihan"); } else if (!r.diam) window.alert(r.message);
    }).catch(() => {});
  }, [session?.code]);
  useEffect(() => { if (session?.code && window.readAffiliateRef?.()) window.tagAffiliateRef?.(); }, [session?.code]);
  const [joinPlan, setJoinPlan] = useState(null);
  const [aiPaymentOpen, setAiPaymentOpen] = useState(false);

  useEffect(() => {
    halamanPertama().then(() => {
      const s = document.getElementById("splash");
      if (s) { s.style.opacity = "0"; setTimeout(() => s.remove(), 580); }
    });
  }, []);

  // Kembali dari halaman pembayaran Mayar (redirectUrl /?checkout=<id>) → lanjut menunggu di halaman Gabung.
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("checkout");
    if (!id) return;
    url.searchParams.delete("checkout");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return;
    const pending = readPendingCheckout();
    if (pending?.id !== id) savePendingCheckout({ id, at: Date.now() });
    // Tambahan talkhis dibeli dari halaman talkhis: kembali ke sana (pemantau tagihan global mengecek lunasnya).
    if (pending?.id === id && pending.returnTo && pending.returnTo.startsWith("/")) { navigate(pending.returnTo); return; }
    navigate("/gabung");
  }, []);

  // Member (gratis/Library) yang memilih paket token sebelum login, lalu kembali dari redirect Google → lanjut ke pembayarannya.
  useEffect(() => {
    if (authStatus !== "member") return;
    const plan = readJoinPlan();
    // Juga Paket Imtihan yang dipilih sebelum login (mis. dari popup undangan mitra): kembali ke pembayarannya.
    if ((isTokenPlan(plan) || isDirectPay(plan) || plan === "imtihan") && !path.startsWith("/gabung")) { resumePath.current = gabungPath(plan); navigate(resumePath.current); }
    // Paket Imtihan dibawa lewat alamat (?plan=imtihan); simpanannya dihapus supaya tidak dialihkan lagi di kunjungan berikutnya.
    if (plan === "imtihan" || isDirectPay(plan)) saveJoinPlan(null);
  }, [authStatus]);

  // Sudah login Google tapi belum punya akun (juga jalur balik dari redirect OAuth):
  // langsung buatkan akun gratis dan masuk dashboard — onboarding & tawaran paket muncul di sana.
  // Yang memilih paket berbayar sebelum login, atau member lama (perlu PIN), tetap ke halaman Gabung.
  useEffect(() => {
    if (authStatus === "needs_activation") {
      setLoginOpen(false);
      // Tautan langsung bayar dibuka saat sudah login Google: halaman Gabung yang membuatkan akunnya lalu tagihannya.
      const plan = readJoinPlan() || (/^\/gabung\?.*\bbayar=1/.test(path) ? "imtihan_bayar" : null);
      const wantsPaid = plan === "library" || plan === "library_ai" || plan === "imtihan" || plan === "rombongan" || isDirectPay(plan) || isTokenPlan(plan);
      if (wantsPaid || authInfo?.likelyLegacyMember) {
        if (!path.startsWith("/gabung")) navigate(gabungPath(plan));
        return;
      }
      if (autoFreeStarted.current) return;
      autoFreeStarted.current = true;
      startFreeAccount().then(r => {
        if (r.ok) { saveJoinPlan(null); navigate(postLoginPath()); }
        else { autoFreeStarted.current = false; if (!path.startsWith("/gabung")) navigate(gabungPath()); }
      });
    } else if (authStatus === "inactive") {
      setLoginOpen(true);
    }
  }, [authStatus]);

  // Auto-redirect logic on path change
  useEffect(() => {
    const memberOnly = [
      "/dashboard", "/library", "/tools", "/paths", "/onboarding",
      "/kurasah", "/maddah", "/siap-imtihan",
      "/s2-maddah", "/mahad-maddah", "/prompt-library",
      "/soal-detail", "/ai-partner", "/statistik", "/progres-belajar", "/murajaah", "/profil-belajar", "/ilmi-index", "/mulai", "/syafawi", "/tahriri", "/pola-soal",
    ];
    const isMemberRoute = memberOnly.some(r => path === r || path.startsWith(r + "?") || path.startsWith(r + "/"));

    // Teman yang diajak peserta Piala mencoba /mulai tanpa akun; login baru diminta saat memakai AI atau mengambil paket.
    const guestTrial = path.split("?")[0] === "/mulai" && pesertaPiala(window.readAffiliateRef?.());

    // 1) Belum punya akun tapi buka route terproteksi → login dulu, atau ke halaman Gabung kalau sudah login Google
    if (isMemberRoute && !session && !guestTrial) {
      if (authStatus === "needs_activation") { navigate(gabungPath()); return; }
      navigate("/");
      setTimeout(() => setLoginOpen(true), 100);
      return;
    }

    // 2) Sudah login & sedang di landing murni → dorong ke "rumah"-nya
    //    (jangan ganggu /maddah-publik, /framework, /ethics, /sample — itu memang publik)
    if (session && (path === "/" || path === "")) {
      navigate(resumePath.current || postLoginPath());
      resumePath.current = null;
      return;
    }

    // 3) Sudah login tapi belum onboarded & nyasar ke halaman member → ke dashboard (onboarding muncul di sana)
    if (session && profile && !profile.onboarded) {
      if (path === "/library" || path.startsWith("/tools") || path === "/paths") {
        navigate("/dashboard");
      }
    }
  }, [path, session, profile, authStatus]);

  const handleLoginSuccess = (plan) => {
    setLoginOpen(false);
    const saved = plan || readJoinPlan();
    saveJoinPlan(null);
    // Paket token yang dipilih sebelum login → langsung lanjut ke pembayarannya (akun apa pun).
    if (isTokenPlan(saved) || isDirectPay(saved)) { setTimeout(() => navigate(gabungPath(saved)), 50); return; }
    // Akun gratis yang tadinya memilih paket berbayar → lanjut ke halaman Gabung untuk upgrade.
    if (isFreeTier() && (saved === "library" || saved === "library_ai" || saved === "imtihan")) {
      setTimeout(() => navigate(gabungPath(saved)), 50);
      return;
    }
    setTimeout(() => navigate(postLoginPath()), 50);
    if (saved === "library_ai") setTimeout(() => setAiPaymentOpen(true), 400);
  };

  // Semua tombol "Gabung": login dulu → halaman Gabung (pilih gratis/berbayar). Member Library yang pilih AI → langganan AI.
  const openJoin = (plan = "library") => {
    setAiPaymentOpen(false);
    if (session) {
      setLoginOpen(false);
      if (canUpgrade) navigate(gabungPath(plan));
      else if (plan === "library_ai" || plan === "imtihan") setAiPaymentOpen(true);
      else navigate("/dashboard");
      return;
    }
    saveJoinPlan(plan);
    setJoinPlan(plan);
    if (authStatus === "needs_activation") { setLoginOpen(false); navigate(gabungPath(plan)); }
    else setLoginOpen(true);
  };
  // keepPlan: dipanggil dari halaman Gabung setelah pengunjung memilih paket (plan sudah disimpan).
  const openLogin = (keepPlan = false) => {
    if (keepPlan !== true) saveJoinPlan(null);
    setJoinPlan(keepPlan === true ? readJoinPlan() : null);
    setAiPaymentOpen(false);
    setLoginOpen(true);
  };

  // Halaman tanpa props (bank soal publik, sample) memicu alur gabung lewat event.
  useEffect(() => {
    const onOpenJoin = (e) => { window.logFunnel?.('view_join', e.detail?.plan || 'library'); openJoin(e.detail?.plan || "library"); };
    const onOpenLogin = (e) => openLogin(!!e.detail?.keepPlan);
    window.addEventListener("talqeeh:open-join", onOpenJoin);
    window.addEventListener("talqeeh:open-login", onOpenLogin);
    return () => {
      window.removeEventListener("talqeeh:open-join", onOpenJoin);
      window.removeEventListener("talqeeh:open-login", onOpenLogin);
    };
  }, [session, authStatus, profile, isFree, canUpgrade]);

  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  const isPublic = path === "/promo" || path.split("?")[0] === "/seribu-menara" || path === "/" || path.startsWith("/gabung") || path === "/rombongan" || path === "/mitra" || path.startsWith("/mitra?") || path.startsWith("/sample/") || path === "/ethics" || path === "/event" || path.startsWith("/event/") || path.startsWith("/event?") || path === "/privacy" || path === "/aturan-pembelian" || path === "/developer" || path.split("?")[0] === "/presentasi" || path === "/seminar" || path.startsWith("/seminar/") || path.startsWith("/seminar?") || path === "/maddah-publik" || path.startsWith("/framework") || path === "/tutorial" || path === "/submit-soal" || path === "/bank-soal" || path === "/bank-talkhis" || path.startsWith("/bank-talkhis/") || path === "/checklist-soal" || path === "/battle" || path.startsWith("/battle") || path === "/game" || path === "/mawaris" || path.split("?")[0] === "/arudh" || path.split("?")[0] === "/mantiq" || path === "/materi-imtihan" || path === "/event-imtihan" || path.startsWith("/event-imtihan/") || path === "/panitia" || path === "/program-30-hari" || path === "/sertifikat" || path === "/challenge" || path === "/kompetisi" || path.split("?")[0] === "/piala";

  // Admin gets its own layout (no public nav/footer)
  if (isAdmin) {
    return (
      <ToastProvider>
        <div data-screen-label="Admin">
          <AdminPage/>
        </div>
      </ToastProvider>
    );
  }

  let routeLabel = "Beranda";
  let page = <LandingPage onOpenLogin={openLogin} onOpenJoin={openJoin}/>;
  if (session && isFree && isFreeLocked(path))      { page = <FreeUpgradeWall path={path}/>; routeLabel = "Khusus Library"; }
  else if (path === "/promo") { page = <PromoPage/>; routeLabel = "Promo Imtihan"; }
  else if (path === "/gabung" || path.startsWith("/gabung?")) { page = <GabungPage key={path}/>; routeLabel = "Gabung"; }
  else if (path === "/rombongan") { page = <RombonganPage/>; routeLabel = "Paket Rombongan"; }
  else if (path === "/mitra" || path.startsWith("/mitra?")) { page = <MitraPage/>; routeLabel = "Mitra Talqeeh"; }
  else if (path.startsWith("/sample/nahwu"))        { page = <SampleNahwuPage/>; routeLabel = "Sample Nahwu"; }
  else if (path === "/ethics")            { page = <EthicsPage/>; routeLabel = "Etika"; }
  else if (path === "/event" || path.startsWith("/event/") || path.startsWith("/event?")) { page = <EventImtihanPage/>; routeLabel = "Workshop Menuju Imtihan"; }
  else if (path === "/privacy")           { page = <PrivacyPage/>; routeLabel = "Kebijakan Privasi"; }
  else if (path === "/aturan-pembelian")  { page = <PurchaseRulesPage/>; routeLabel = "Aturan Pembelian"; }
  else if (path === "/seminar/pemateri") { page = <SeminarGate view="pemateri"/>; routeLabel = "Panduan Pemateri"; }
  else if (path.split("?")[0] === "/seminar/slides") { page = <SeminarGate view="slides"/>; routeLabel = "Slide Seminar"; }
  else if (path === "/seminar" || path.startsWith("/seminar/") || path.startsWith("/seminar?")) { page = <SeminarGate view="baca"/>; routeLabel = "Materi Seminar"; }
  else if (path === "/developer")         { page = <DeveloperPage/>; routeLabel = "Tentang Developer"; }
  else if (path.split("?")[0] === "/presentasi") { page = <PresentasiPage/>; routeLabel = "Presentasi"; }
  else if (path === "/maddah-publik")    { page = <MaddahPublikPage onOpenPayment={() => openJoin("library")} onOpenJoin={openJoin} onOpenLogin={openLogin}/>; routeLabel = "Katalog Maddah"; }
  else if (path === "/onboarding" || path.startsWith("/onboarding?"))   { page = <OnboardingPage/>; routeLabel = "Onboarding"; }
  else if (path === "/welcome")      { page = <WelcomePage/>; routeLabel = "Selamat Datang"; }
  else if (path === "/dashboard")    { page = <DashboardPage/>; routeLabel = "Beranda Member"; }
  else if (path === "/library")      { page = <LibraryPage/>; routeLabel = "Library"; }
  else if (path === "/statistik")    { page = <StatistikPage/>; routeLabel = "Statistik Belajarku"; }
  else if (path.split("?")[0] === "/murajaah") { page = <MurajaahPage key={path}/>; routeLabel = "Muraja'ah"; }
  else if (path === "/progres-belajar") { page = <ProgresBelajarPage/>; routeLabel = "Progres Belajar"; }
  else if (path === "/profil-belajar" || path.startsWith("/profil-belajar?")) { page = <ProfilBelajarPage key={path}/>; routeLabel = "Profil Belajar"; }
  else if (path.startsWith("/tools")) { page = <ToolGuidePage/>; routeLabel = "Tool Guide"; }
  else if (path === "/paths")                              { page = <PathsPage/>; routeLabel = "Learning Path"; }
  else if (path === "/paths/muqaranah" && !path.includes("?id=")) { page = <MuqaranahPage/>; routeLabel = "Muqaranah"; }
  else if (path.startsWith("/paths/muqaranah?id="))       { page = <MuqaranahDetailPage/>; routeLabel = "Muqaranah Detail"; }
  else if (path === "/paths/muqaranah/new" || path.startsWith("/paths/muqaranah/new?")) { page = <MuqaranahFormPage/>; routeLabel = "Susun Muqaranah"; }
  else if (path === "/kurasah" && !path.includes("?id=")) { page = <KurasahPage/>; routeLabel = "Kurasah"; }
  else if (path.startsWith("/kurasah?id="))               { page = <KurasahEditorPage/>; routeLabel = "Kurasah Editor"; }
  else if (path === "/kurasah/new" || path.startsWith("/kurasah/new?")) { page = <KurasahEditorPage/>; routeLabel = "Catatan Baru"; }
  else if (path.startsWith("/mapel"))                       { const subPath = path.replace(/^\/mapel/, ''); navigate("/maddah" + subPath); page = null; routeLabel = "Maddah"; }
  else if (path === "/maddah" || path === "/maddah/")      { page = <MaddahHubPage/>; routeLabel = "Maddah"; }
  else if (path.startsWith("/maddah/"))                    { page = <MaddahDetailErrorBoundary><MaddahDetailPage/></MaddahDetailErrorBoundary>; routeLabel = "Maddah"; }
  else if (path === "/siap-imtihan" || path.startsWith("/siap-imtihan")) { page = <SiapImtihanPage/>; routeLabel = "Siap Imtihan"; }
  else if (path.startsWith("/soal-detail/")) { page = <SoalDetailPage/>; routeLabel = "Detail Soal"; }
  else if (path === "/s2-maddah" || path.startsWith("/s2-maddah")) { page = <S2MaddahPage/>; routeLabel = "Maddah S2"; }
  else if (path === "/prompt-library") { page = <PromptLibraryPage/>; routeLabel = "Prompt Library"; }
  else if (path.startsWith("/mahad-maddah/")) { page = <MahadDetailPage/>; routeLabel = "Maddah Ma'had"; }
  else if (path === "/mahad-maddah" || path.startsWith("/mahad-maddah?")) { page = <MahadMaddahPage/>; routeLabel = "Maddah Ma'had"; }
  else if (path.startsWith("/framework/")) { page = <FrameworkDetailPage/>; routeLabel = "Framework Detail"; }
  else if (path === "/framework") { page = <FrameworkPage/>; routeLabel = "Framework Belajar"; }
  else if (path === "/tutorial") { page = <TutorialPage/>; routeLabel = "Tutorial"; }
  else if (path === "/submit-soal") { page = <SubmitSoalPage/>; routeLabel = "Submit Soal"; }
  else if (path === "/bank-soal") { page = <BankSoalPublikPage/>; routeLabel = "Bank Soal"; }
  else if (path === "/bank-talkhis" || path.startsWith("/bank-talkhis/")) { page = <BankTalkhisPage/>; routeLabel = "Bank Talkhis"; }
  else if (path === "/checklist-soal") { page = <ChecklistSoalPage/>; routeLabel = "Checklist Soal"; }
  else if (path === "/ai-partner" || path === "/ai-partner/") { page = <AiPartnerPage/>; routeLabel = "AI Partner"; }
  else if (path === "/ai-partner/prompt" || path.startsWith("/ai-partner/prompt?")) { page = <AiPromptPage/>; routeLabel = "AI Partner"; }
  else if (path === "/ai-partner/live") { page = <LiveCaptionPage/>; routeLabel = "Live Caption"; }
  else if (path === "/ilmi-index" || path.startsWith("/ilmi-index?")) { page = <IlmiIndexPage/>; routeLabel = "Ilmi Index"; }
  else if (path.startsWith("/ai-partner/")) { page = <AiPartnerDetailPage key={path} setId={path.split("/")[2].split("?")[0]}/>; routeLabel = "AI Partner"; }
  else if (path === "/materi-imtihan") { page = <MateriImtihanPage/>; routeLabel = "Materi Menuju Imtihan"; }
  else if (path === "/program-30-hari") { page = <Program30Page/>; routeLabel = "Program 30 Hari"; }
  else if (path === "/panitia") { page = <PanitiaPage/>; routeLabel = "Daftar Periksa Panitia"; }
  else if (path === "/sertifikat") { page = <SertifikatPage/>; routeLabel = "Sertifikat Workshop"; }
  else if (path === "/challenge") { page = <ChallengePage/>; routeLabel = "Challenge Story & Reels"; }
  else if (path.split("?")[0] === "/kompetisi") { page = <KompetisiPage/>; routeLabel = "Piala Talqeeh"; }
  else if (path.split("?")[0] === "/piala") { page = <PialaPage/>; routeLabel = "Piala Talqeeh Boardgame"; }
  else if (path === "/syafawi") { page = <SyafawiHubPage/>; routeLabel = "Latihan Syafawi"; }
  else if (path === "/tahriri") { page = <TahririHubPage/>; routeLabel = "Simulasi Tahriri"; }
  // Publik: pengunjung tanpa akun boleh menyusun rencana (tersimpan di perangkat); alat AI-nya meminta masuk dulu.
  else if (path.split("?")[0] === "/mode-imtihan") { page = <ModeImtihanPage/>; routeLabel = "Mode Imtihan"; }
  else if (path === "/pola-soal") { page = <PolaSoalPage/>; routeLabel = "Pola Soal Imtihan"; }
  else if (path === "/event-imtihan" || path.startsWith("/event-imtihan/")) { page = <EventImtihanRoute/>; routeLabel = "Materi per Sesi"; }
  else if (path.split("?")[0] === "/mulai") { page = <StarterPage/>; routeLabel = "Coba 1 Menit"; }
  else if (path === "/mawaris") { page = <MawarisPage/>; routeLabel = "Majelis Waris"; }
      else if (path.split("?")[0] === "/arudh") { page = <LabArudhPage/>; routeLabel = "Lab Arudh"; }
      else if (path.split("?")[0] === "/mantiq") { page = <LabMantiqPage/>; routeLabel = "Lab Mantiq"; }
  // Game 3D (public/permainan/seribu-menara.html) dalam iframe sepenuh layar.
  else if (path.split("?")[0] === "/seribu-menara") { page = <SeribuMenaraPage/>; routeLabel = "Talqeeh World"; }
  else if (path.split("?")[0] === "/battle/duel") { page = <BattlePage/>; routeLabel = "Arena Imtihan"; }
  else if (path === "/battle" || path.startsWith("/battle") || path === "/game") { page = <MonopoliPage/>; routeLabel = "Talqeeh Boardgame"; }

  // QuickNote muncul di semua halaman member yang sudah onboarded, kecuali admin & public — dan Live Caption,
  // karena tombol melayangnya menutupi tombol rekam (halaman itu punya "Tandai" sendiri).
  const showQuickNote = session && profile?.onboarded && !isAdmin && !isPublic && !path.startsWith("/ai-partner/live");
  const isMember = session && profile?.onboarded;
  // Member memakai kerangka aplikasi (sidebar); landing & Ubah Profil tetap layout publik. Pengguna baru
  // (belum onboarding) juga sudah memakai kerangka ini di dashboard, dengan onboarding sebagai jendela.
  const useShell = session && path !== "/" && path !== "" && !path.startsWith("/onboarding");

  return (
    <ToastProvider>
      {useShell ? (
        <div data-screen-label={routeLabel}>
          <AppShell title={routeLabel === "Beranda Member" ? "Beranda" : routeLabel}>
            <EventBanner/>
            <ErrorBoundary>{page}</ErrorBoundary>
          </AppShell>
        </div>
      ) : (
        <div data-screen-label={routeLabel} className="min-h-screen flex flex-col">
          <Navbar onOpenLogin={openLogin} onOpenPayment={() => openJoin("library")}/>
          <EventBanner/>
          <main className={"flex-1" + (isMember ? " has-tabbar" : "")}>
            <ErrorBoundary>{page}</ErrorBoundary>
          </main>
          <Footer/>
        </div>
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onSuccess={handleLoginSuccess} joinPlan={joinPlan}/>
      <AiSubscriptionModal open={aiPaymentOpen} onClose={() => setAiPaymentOpen(false)} onNeedMembership={() => openJoin("library_ai")}/>
      <CheckoutWatcher paused={aiPaymentOpen}/>
      {session && <UpgradeWall/>}
      {session && <H3Offer/>}
      {session && <PosterImtihan/>}
      {session && <PopupGrupPiala/>}
      {session && <UnpaidNotice/>}
      {session && <BuyerInvite/>}
      {session && <WelcomeOfferPopup/>}
      <TokenAnnouncement/>
      {session && <TokenNews/>}
      {session && <TokenNudge/>}
      {session && window.EventTestimonialPopup && <window.EventTestimonialPopup/>}
      {session && <WhatsappPrompt/>}
      {session && <RatingPrompt/>}
      {showQuickNote && <QuickNoteButton/>}
      {isMember && <SupportButton/>}
      {isMember && !useShell && <MobileTabBar/>}
      <TutorialModal/>
      <PwaHost/>
    </ToastProvider>
  );
};

export default App;
