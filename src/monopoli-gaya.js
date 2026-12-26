/* CSS Monopoli Imtihan: cerah dan gembul seperti mainan, hurufnya Lilita One. Selalu terang, tidak ikut tema gelap. */
export const GAYA = `
.mp { --tinta: #12384a; --emas: #ffc93c; --hijau: #087a4c; --tepi: #d3e6ee; --huruf: "Lilita One", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #0a84c6; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-pil b, .mp-stiker b, .mp-tingkat b { font-family: var(--huruf); font-weight: 400; letter-spacing: .01em; }
.mp-halaman { background: linear-gradient(#58cfe6, #c9f1f8 520px, #eefafd 1100px); min-height: 100dvh; }
.mp-langit { background: linear-gradient(#19a9d6, #7fdcee); }
.mp-gelap { background: linear-gradient(120deg, #0a7f8f, #0b8f63); }
.mp-judul { font-family: var(--huruf); font-weight: 400; text-transform: uppercase; line-height: .88; color: #fff; -webkit-text-stroke: .17em #0b7a55; paint-order: stroke fill; text-shadow: 0 .1em 0 #075a3e; }
.mp-judul b { display: block; color: #ffd23e; font-weight: 400; }
.mp-sampul { position: relative; overflow: hidden; border-radius: 28px; background: #35c3dc; box-shadow: 0 8px 0 rgba(10,82,110,.16); }
.mp-sampul img { display: block; width: 100%; height: auto; aspect-ratio: 78 / 98; object-fit: cover; }
.mp-sampul-isi { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 26px 16px 18px; text-align: center; }
.mp-sampul-isi h1 { font-size: clamp(46px, 15vw, 76px); }
.mp-sampul-isi p { margin: 0 auto; width: fit-content; max-width: 31ch; padding: 8px 16px; border-radius: 16px; background: rgba(255,255,255,.94); font-size: 16px; font-weight: 700; line-height: 1.3; }
@media (min-width: 640px) { .mp-sampul img { aspect-ratio: 16 / 9; } .mp-sampul-isi { justify-content: center; padding: 0 0 0 5%; text-align: left; } .mp-sampul-isi h1 { font-size: clamp(44px, 6.4vw, 84px); } .mp-sampul-isi p { margin: 22px 0 0; font-size: 18px; max-width: 24ch; } }

.mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 10px 20px; border-radius: 18px; background: var(--emas); color: var(--tinta); font-size: 18px; line-height: 1.15; text-align: center; box-shadow: inset 0 -5px 0 #eba313, inset 0 2px 0 rgba(255,255,255,.55), 0 3px 0 rgba(10,60,84,.14); transition: transform .08s, filter .08s; }
.mp-btn:hover { filter: brightness(1.03); }
.mp-btn:active { transform: translateY(3px); filter: brightness(.96); }
.mp-btn:disabled { opacity: .5; pointer-events: none; }
.mp-btn.hijau { background: #0a8b57; color: #fff; box-shadow: inset 0 -5px 0 #066a41, inset 0 2px 0 rgba(255,255,255,.3), 0 3px 0 rgba(10,60,84,.14); }
.mp-btn.polos { background: #fff; box-shadow: inset 0 0 0 2px var(--tepi), inset 0 -5px 0 var(--tepi); }
.mp-btn.kecil { min-height: 44px; padding: 6px 14px 9px; font-size: 15px; border-radius: 14px; }
.mp-kartu { background: #fff; border-radius: 24px; box-shadow: 0 5px 0 rgba(10,82,110,.12); }
.mp-pilih { display: flex; width: 100%; align-items: center; gap: 12px; padding: 12px 14px; border: 2px solid var(--tepi); border-radius: 16px; background: #fff; text-align: left; transition: border-color .12s, background .12s; }
.mp-pilih:hover { border-color: #9fd0e2; }
.mp-pilih[aria-checked="true"], .mp-pilih[aria-pressed="true"] { border-color: #0ea566; background: #e2fbea; }

.mp-dunia-luar { position: absolute; inset: 0; overflow: hidden; touch-action: none; cursor: grab; background: #35c3dc; }
.mp-dunia-luar:active { cursor: grabbing; }
.mp-dunia-luar > canvas { display: block; width: 100%; height: 100%; animation: mp-muncul .5s ease-out; }
.mp-siap { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--huruf); font-size: 22px; color: #fff; }

.mp-atas { position: absolute; inset: 0 0 auto; z-index: 10; padding: max(10px, env(safe-area-inset-top)) 10px 0; pointer-events: none; }
.mp-atas button { pointer-events: auto; }
.mp-pil { display: flex; align-items: center; gap: 8px; min-height: 54px; background: #fff; border-radius: 27px; box-shadow: 0 4px 0 rgba(10,60,84,.2); padding: 0 8px 0 0; }
.mp-pil b { font-size: 25px; }
.mp-foto { position: relative; flex: none; width: 66px; height: 66px; margin: -5px 0 -7px -3px; border: 4px solid #fff; border-radius: 50%; background: linear-gradient(#7fe0b0, #43c98a); overflow: hidden; display: grid; place-items: end center; box-shadow: 0 0 0 3px var(--emas), 0 5px 0 3px rgba(10,60,84,.18); }
.mp-ikonbtn { display: grid; place-items: center; min-width: 44px; height: 44px; border-radius: 22px; font-weight: 800; font-size: 15px; }
.mp-ikonbtn:hover { background: #e8f6fb; }
.mp-stiker { display: block; width: 76px; padding-bottom: 3px; border-radius: 18px; background: #fff; box-shadow: 0 4px 0 rgba(10,60,84,.2); text-align: center; overflow: hidden; }
.mp-stiker > b { display: block; padding: 3px 2px; font-size: 16px; line-height: 1.1; }
.mp-stiker > b > span { font-family: "DM Sans", system-ui, sans-serif; font-size: 12.5px; }
.mp-lawan { display: flex; align-items: center; gap: 6px; width: 112px; height: 46px; padding: 0 6px 0 0; border-radius: 23px; text-align: left; line-height: 1.12; font-size: 13px; }
.mp-lawan b { font-size: 15px; }
.mp-lawan[data-giliran] { background: #ffe27a; }
.mp-wajah { flex: none; display: grid; place-items: end center; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: linear-gradient(#a6e4ff, #69c8f2); }
.mp-wajah-besar { width: 64px; height: 64px; }
@media (min-width: 760px) { .mp-lawan { width: 158px; height: 54px; font-size: 15px; border-radius: 27px; } .mp-lawan b { font-size: 18px; } .mp-lawan .mp-wajah { width: 54px; height: 54px; } }
.mp-putaran { flex: 1 1 0; min-width: 0; max-width: 200px; padding: 7px 12px 9px; border-radius: 18px; background: #0a8b57; color: #fff; text-align: center; box-shadow: inset 0 -4px 0 #066a41, 0 4px 0 rgba(10,60,84,.16); }
.mp-putaran p { font-family: var(--huruf); font-size: 16px; line-height: 1.15; }
.mp-bar { height: 9px; margin-top: 5px; border-radius: 9px; background: #066a41; overflow: hidden; }
.mp-bar > div { height: 100%; border-radius: 9px; background: linear-gradient(#ffe27a, #ffc21f); transition: width .4s; }
.mp-bawah { position: absolute; inset: auto 0 0; z-index: 10; margin: 0 auto; max-width: 620px; background: #fff; border-radius: 28px 28px 0 0; box-shadow: 0 -5px 0 rgba(10,60,84,.12); padding: 16px 14px max(16px, env(safe-area-inset-bottom)); }
@media (min-width: 640px) { .mp-bawah { bottom: 16px; border-radius: 28px; padding: 18px 20px; box-shadow: 0 6px 0 rgba(10,60,84,.18); } }
.mp-besar { position: relative; display: grid; place-items: center; width: 168px; height: 92px; margin: -58px auto 0; border: 6px solid #fff; border-radius: 48px; background: linear-gradient(#ffb03a, #ff7a1f); box-shadow: inset 0 -9px 0 #dd5407, inset 0 4px 0 rgba(255,255,255,.45), 0 6px 0 rgba(10,60,84,.2); transition: transform .08s; }
.mp-besar span { font-family: var(--huruf); font-size: 37px; line-height: 1; text-transform: uppercase; color: #fff; -webkit-text-stroke: 6px #b23f00; paint-order: stroke fill; margin-top: -7px; }
.mp-besar:active { transform: translateY(4px); }
.mp-tingkat { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 58px; padding: 6px 4px 9px; border-radius: 18px; line-height: 1.15; box-shadow: inset 0 -5px 0 rgba(10,60,84,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 19px; }
.mp-tingkat[aria-checked="true"] { box-shadow: inset 0 0 0 4px var(--tinta); }
.mp-lembar { position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; justify-content: center; background: rgba(8,44,62,.58); animation: mp-muncul .15s ease-out; }
.mp-lembar > div { width: 100%; max-width: 620px; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain; background: #fff; border-radius: 28px 28px 0 0; padding: 22px 18px max(18px, env(safe-area-inset-bottom)); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); }
@media (min-width: 700px) { .mp-lembar { align-items: center; padding: 20px; } .mp-lembar > div { border-radius: 28px; padding: 26px; } }
@keyframes mp-muncul { from { opacity: 0; } }
@keyframes mp-naik { from { transform: translateY(24px); opacity: 0; } }
@keyframes mp-jalan { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-dunia-luar > canvas { animation: none !important; } }
`;
