/* Maskot Duktur Talqeeh untuk simulasi syafawi (gambar duktur Azhari berimamah merah-putih).
   speaking → wajah bergoyang lembut + gelombang emas; thinking → titik-titik; listening → gelombang hijau. */
import React from 'react';

const CSS = `
@keyframes dk-say{0%,100%{transform:scale(1)}50%{transform:scale(1.035) translateY(-1px)}}
@keyframes dk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes dk-wave{0%{transform:scale(.9);opacity:.6}100%{transform:scale(1.35);opacity:0}}
@keyframes dk-dot{0%,80%,100%{opacity:.25}40%{opacity:1}}
.dk-body{animation:dk-bob 3.2s ease-in-out infinite}
.dk-face{transform-origin:50% 70%;transition:filter .3s}
.dk-talking .dk-face{animation:dk-say .5s ease-in-out infinite}
.dk-think{filter:brightness(.85)}
.dk-ring{position:absolute;inset:0;border-radius:9999px;animation:dk-wave 1.4s ease-out infinite}
.dk-dots span{animation:dk-dot 1.2s infinite}
.dk-dots span:nth-child(2){animation-delay:.2s}.dk-dots span:nth-child(3){animation-delay:.4s}
@media (prefers-reduced-motion: reduce){.dk-talking .dk-face,.dk-body,.dk-ring,.dk-dots span{animation:none}}
`;

const DukturMascot = ({ speaking = false, thinking = false, listening = false, size = 168 }) => {
  const ring = speaking ? 'rgba(201,168,106,0.45)' : listening ? 'rgba(62,207,142,0.45)' : null;
  return (
    <div className={`relative ${speaking ? 'dk-talking' : ''}`} style={{ width: size, height: size }} data-duktur={speaking ? 'speaking' : thinking ? 'thinking' : listening ? 'listening' : 'idle'}>
      <style>{CSS}</style>
      {ring && <><span className="dk-ring" style={{ border: `2px solid ${ring}` }}/><span className="dk-ring" style={{ border: `2px solid ${ring}`, animationDelay: '.7s' }}/></>}
      {/* Gambar duktur (public/assets/duktur.webp), dipotong lingkaran; bingkai emas dari CSS. */}
      <div className="dk-body absolute inset-0 rounded-full overflow-hidden" style={{ border: '2px solid rgba(201,168,106,0.7)', background: '#123222' }}>
        <img src="/assets/duktur.webp" alt="Duktur" width="480" height="480" draggable="false"
          className={`dk-face w-full h-full object-cover select-none ${thinking ? 'dk-think' : ''}`}/>
      </div>
      {thinking && (
        <div className="dk-dots absolute -right-1 top-3 flex gap-1 rounded-full px-2.5 py-1.5" style={{ background: '#1b221e', border: '1px solid rgba(201,168,106,0.4)' }}>
          {[0, 1, 2].map(i => <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: '#c9a86a' }}/>)}
        </div>
      )}
    </div>
  );
};

export default DukturMascot;
