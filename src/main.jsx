import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './theme-light.css';

// Foundation (urutan ini penting — jangan diubah)
// Terjemahan dulu: t() dipakai saat komponen dirender, kamus harus sudah terdaftar.
import './i18n.js';
import './i18n/landing.js';
import './i18n/layout.js';
import './i18n/onboarding.js';
import './i18n/gabung.js';
import './i18n/shared.js';
import './components/lang-switch.jsx';
import './icons.jsx';
import './ui.jsx';
import './theme.jsx';
import './data.jsx';
import './supabase.jsx';
import './funnel.jsx';
import './auth.jsx';
import './layout.jsx';
import './app-shell.jsx';
import './pwa.jsx';

// Data layers
import './maddah-data.jsx';
import './mahad-data.jsx';
import './muqaranah-data.jsx';
import './intentions-data.jsx';
import './adaptive-prompt.jsx';
import './output-format.jsx';
import './prompt-rubric.jsx';
import './learning-frameworks-data.jsx';
import './learning-methods.jsx';
import './learning-profile.jsx';

// Shared components
import './markdown-render.jsx';
import './file-extract.jsx';
import './charts.jsx';
import './quick-note.jsx';
import './dashboard-companions.jsx';

// Pages
import './pages/landing.jsx';
import './pages/maddah-publik.jsx';
import './pages/maddah-hub.jsx';
import './pages/maddah-detail.jsx';
import './pages/mahad-maddah.jsx';
import './pages/mahad-detail.jsx';
import './pages/sample-nahwu.jsx';
import './pages/onboarding.jsx';
import './pages/welcome.jsx';
import './pages/dashboard.jsx';
import './pages/tool-guide.jsx';
import './pages/paths.jsx';
import './pages/ethics.jsx';
import './pages/event-imtihan.jsx';
import './pages/privacy.jsx';
import './pages/developer.jsx';
import './pages/seminar-ai.jsx';
import './pages/seminar-viz.jsx';
import './pages/seminar-qr.jsx';
import './pages/seminar-slides.jsx';
import './pages/seminar-gate.jsx';
import './pages/seminar-guide.jsx';
import './pages/presentasi.jsx';
import './pages/admin.jsx';
import './pages/admin-eval.jsx';
import './pages/admin-seminar.jsx';
import './pages/admin-workshop.jsx';
import './pages/admin-challenge.jsx';
import './pages/admin-email.jsx';
import './pages/admin-ai-usage.jsx';
import './pages/admin-reports.jsx';
import './pages/admin-prompt-quality.jsx';
import './pages/muqaranah.jsx';
import './pages/muqaranah-detail.jsx';
import './pages/muqaranah-form.jsx';
import './pages/kurasah.jsx';
import './pages/kurasah-editor.jsx';
import './pages/prompt-library.jsx';
import './pages/siap-imtihan.jsx';
import './pages/soal-detail.jsx';
import './pages/s2-maddah.jsx';
import './pages/framework.jsx';
import './pages/framework-detail.jsx';
import './pages/tutorial.jsx';
import './pages/submit-soal.jsx';
import './pages/bank-soal-publik.jsx';
import './pages/bank-talkhis.jsx';
import './pages/checklist-soal.jsx';
import './pages/ai-partner-shared.jsx';
import './components/kanvas.jsx';
import './pages/ai-partner-create.jsx';
import './pages/ai-partner-study.jsx';
import './pages/ai-partner-talkhis.jsx';
import './pages/ai-partner.jsx';
import './pages/ai-partner-prompt.jsx';
import './pages/live-caption.jsx';
import './pages/ilmi-index.jsx';
import './pages/statistik.jsx';
import './pages/gabung.jsx';
import './pages/mitra.jsx';
import './pages/admin-mitra.jsx';
import './pages/admin-talkhis-bank.jsx';
import './pages/upgrade-wall.jsx';
import './pages/profil-belajar.jsx';
import './pages/battle-page.jsx';
import './pages/mawaris.jsx';
import './pages/lab-arudh.jsx';
import './pages/lab-mantiq.jsx';
import './pages/mulai.jsx';
import './pages/materi-imtihan.jsx';
import './pages/panitia.jsx';
import './pages/sertifikat.jsx';
import './pages/event-testimonial.jsx';
import './pages/challenge.jsx';
import './pages/syafawi-hub.jsx';
import './pages/tahriri-hub.jsx';
import './pages/pola-soal.jsx';
import './pages/mode-imtihan.jsx';
import './pages/program30.jsx';

// App shell — terakhir
import App from './app.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
