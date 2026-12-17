import React from 'react';
import { UI_LANGS, uiLang, setUiLang } from '../i18n.js';

// Pemilih bahasa tampilan: tiga tombol kecil (ID · MS · EN). Ganti bahasa memuat ulang halaman.
const LangSwitch = ({ className = '' }) => {
  const cur = uiLang();
  return (
    <div role="group" aria-label="Bahasa / Language" className={`inline-flex rounded-full bg-white/5 p-0.5 text-xs ${className}`} data-lang-switch>
      {UI_LANGS.map(l => (
        <button key={l.id} type="button" title={l.label} aria-pressed={cur === l.id} onClick={() => setUiLang(l.id)}
          className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${cur === l.id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
          {l.short}
        </button>
      ))}
    </div>
  );
};

Object.assign(window, { LangSwitch });
export default LangSwitch;
