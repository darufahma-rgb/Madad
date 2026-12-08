/* Maskot Duktur Talqeeh untuk simulasi syafawi: pengajar Azhari bergaya kartun (imamah merah-putih, kacamata, janggut).
   speaking → mulut bergerak & gelombang suara; thinking → mata melirik + titik-titik; listening → telinga "mendengar"
   (gelombang hijau). Murni SVG + CSS, tanpa gambar luar. */
import React from 'react';

const CSS = `
@keyframes dk-talk{0%,100%{transform:scaleY(.25)}30%{transform:scaleY(1)}60%{transform:scaleY(.5)}80%{transform:scaleY(.9)}}
@keyframes dk-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes dk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes dk-wave{0%{transform:scale(.9);opacity:.6}100%{transform:scale(1.35);opacity:0}}
@keyframes dk-dot{0%,80%,100%{opacity:.25}40%{opacity:1}}
.dk-mouth{transform-origin:100px 139px}
.dk-talking .dk-mouth{animation:dk-talk .32s ease-in-out infinite}
.dk-eye{transform-box:fill-box;transform-origin:center;animation:dk-blink 4.5s infinite}
.dk-body{animation:dk-bob 3.2s ease-in-out infinite}
.dk-talking .dk-body{animation-duration:1.1s}
.dk-ring{position:absolute;inset:0;border-radius:9999px;animation:dk-wave 1.4s ease-out infinite}
.dk-dots span{animation:dk-dot 1.2s infinite}
.dk-dots span:nth-child(2){animation-delay:.2s}.dk-dots span:nth-child(3){animation-delay:.4s}
@media (prefers-reduced-motion: reduce){.dk-talking .dk-mouth,.dk-eye,.dk-body,.dk-ring,.dk-dots span{animation:none}}
`;

const DukturMascot = ({ speaking = false, thinking = false, listening = false, size = 168 }) => {
  const ring = speaking ? 'rgba(201,168,106,0.45)' : listening ? 'rgba(62,207,142,0.45)' : null;
  return (
    <div className={`relative ${speaking ? 'dk-talking' : ''}`} style={{ width: size, height: size }} data-duktur={speaking ? 'speaking' : thinking ? 'thinking' : listening ? 'listening' : 'idle'}>
      <style>{CSS}</style>
      {ring && <><span className="dk-ring" style={{ border: `2px solid ${ring}` }}/><span className="dk-ring" style={{ border: `2px solid ${ring}`, animationDelay: '.7s' }}/></>}
      <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 50% 35%, rgba(201,168,106,0.28), rgba(62,207,142,0.12) 60%, rgba(255,255,255,0.02))', border: '2px solid rgba(201,168,106,0.55)' }}/>
      <svg viewBox="26 26 148 148" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <clipPath id="dk-clip"><circle cx="100" cy="100" r="72"/></clipPath>
          <linearGradient id="dk-jubah" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2f5e4a"/><stop offset="1" stopColor="#1d3b2f"/></linearGradient>
        </defs>
        <g clipPath="url(#dk-clip)">
          <g className="dk-body">
            {/* jubah (kakula) */}
            <path d="M30 205 C35 165 62 150 100 150 C138 150 165 165 170 205 Z" fill="url(#dk-jubah)"/>
            <path d="M100 150 L88 205 M100 150 L112 205" stroke="#c9a86a" strokeWidth="3" opacity=".8"/>
            {/* leher & wajah */}
            <rect x="88" y="132" width="24" height="22" rx="8" fill="#d9a77c"/>
            <ellipse cx="100" cy="108" rx="40" ry="44" fill="#e8b98f"/>
            <ellipse cx="60" cy="110" rx="7" ry="10" fill="#dca97f"/>
            <ellipse cx="140" cy="110" rx="7" ry="10" fill="#dca97f"/>
            {/* janggut */}
            <path d="M64 118 C66 150 84 166 100 166 C116 166 134 150 136 118 C128 136 116 142 100 142 C84 142 72 136 64 118 Z" fill="#3a2f2a"/>
            {/* mulut */}
            <ellipse className="dk-mouth" cx="100" cy="139" rx="9" ry={speaking ? 6 : 2.2} fill="#6b2b24"/>
            {/* kumis */}
            <path d="M84 131 C92 126 98 129 100 131 C102 129 108 126 116 131 C108 134 104 133 100 133 C96 133 92 134 84 131 Z" fill="#3a2f2a"/>
            {/* hidung */}
            <path d="M100 108 C97 118 96 121 101 123" stroke="#c48a63" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
            {/* alis */}
            <path d={thinking ? 'M74 90 L92 86' : 'M74 92 L92 90'} stroke="#3a2f2a" strokeWidth="4" strokeLinecap="round"/>
            <path d={thinking ? 'M108 88 L126 90' : 'M108 90 L126 92'} stroke="#3a2f2a" strokeWidth="4" strokeLinecap="round"/>
            {/* mata */}
            <g className="dk-eye"><circle cx={thinking ? 86 : 83} cy={thinking ? 100 : 102} r="4.2" fill="#241c18"/></g>
            <g className="dk-eye"><circle cx={thinking ? 120 : 117} cy={thinking ? 100 : 102} r="4.2" fill="#241c18"/></g>
            {/* kacamata */}
            <g stroke="#c9a86a" strokeWidth="3" fill="rgba(255,255,255,0.08)">
              <circle cx="83" cy="102" r="12"/><circle cx="117" cy="102" r="12"/>
            </g>
            <path d="M95 101 L105 101" stroke="#c9a86a" strokeWidth="3"/>
            {/* imamah Azhar: peci merah + lilitan putih */}
            <path d="M58 82 C58 48 78 34 100 34 C122 34 142 48 142 82 Z" fill="#b3262e"/>
            <path d="M54 84 C62 66 82 62 100 62 C118 62 138 66 146 84 C140 92 124 92 100 92 C76 92 60 92 54 84 Z" fill="#f4f1ea"/>
            <path d="M60 80 C76 72 124 72 140 80" stroke="#d9d4c8" strokeWidth="3" fill="none"/>
            <path d="M64 87 C80 81 120 81 136 87" stroke="#d9d4c8" strokeWidth="2.5" fill="none"/>
            <circle cx="100" cy="36" r="4" fill="#7f1a20"/>
          </g>
        </g>
      </svg>
      {thinking && (
        <div className="dk-dots absolute -right-1 top-3 flex gap-1 rounded-full px-2.5 py-1.5" style={{ background: '#1b221e', border: '1px solid rgba(201,168,106,0.4)' }}>
          {[0, 1, 2].map(i => <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: '#c9a86a' }}/>)}
        </div>
      )}
    </div>
  );
};

export default DukturMascot;
