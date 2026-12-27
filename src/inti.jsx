/* Talqeeh: bagian yang selalu dimuat, di halaman mana pun. Urutannya penting, jangan diubah.
   Halaman TIDAK ditaruh di sini: daftarkan di src/halaman.jsx supaya hanya terunduh saat dibuka.
   Berkas yang ditambahkan di sini membuat semua halaman lebih berat. */
import React from 'react';
import ReactDOM from 'react-dom/client';

// Fondasi
import './components/lang-switch.jsx';
import './icons.jsx';
import './ui.jsx';
import './theme.jsx';
import './data.jsx';
import './supabase.jsx';
import './funnel.jsx';
import './auth.jsx';
import './onboarding-kecil.js';
import './event-promo.jsx';
import './layout.jsx';
import './app-shell.jsx';
import './pwa.jsx';

// Dipakai kerangka aplikasi dan popup di semua halaman
import './quick-note.jsx';
import './pages/ai-partner-shared.jsx';
import './pages/upgrade-wall.jsx';
import './pages/event-testimonial.jsx';

// App shell, terakhir
import App from './app.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
