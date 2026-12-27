/* CSS Talqeeh Boardgame. Di papan permainan: gembul seperti mainan, hurufnya Lilita One, warnanya hijau, emas, dan krem Talqeeh
   di semua map. Di luar papan (.mp-app: halaman awal, pilihan materi, hasil): ikut warna aplikasi, sama dengan Talqeeh World. */
const svg = (isi, u) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 48 48'>${isi}</svg>`)}")`;
// Bintang segi delapan, motif yang sama dengan pinggir papan 3D.
const BINTANG = "M24 6 28.6 13 36.7 11.3 35 19.4 42 24 35 28.6 36.7 36.7 28.6 35 24 42 19.4 35 11.3 36.7 13 28.6 6 24 13 19.4 11.3 11.3 19.4 13Z";
const khatam = (warna, tebal, u) => svg(`<path d='${BINTANG}' fill='none' stroke='${warna}' stroke-width='${tebal}'/><path d='M0 24H6M42 24H48M24 0V6M24 42V48' stroke='${warna}' stroke-width='${tebal}'/>`, u);
// Mihrab: bingkai kartu lawan.
const mihrab = (alas, tepi) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 100' preserveAspectRatio='none'><path d='M4 89V38C4 24 22 20 40 4 58 20 76 24 76 38V89Q76 96 69 96H11Q4 96 4 89Z' fill='${alas}' stroke='#fff6df' stroke-width='7' stroke-linejoin='round'/><path d='M4 89V38C4 24 22 20 40 4 58 20 76 24 76 38V89Q76 96 69 96H11Q4 96 4 89Z' fill='none' stroke='${tepi}' stroke-width='2.5' stroke-linejoin='round'/></svg>`)}")`;
export const GAYA = `
.mp { --tinta: #12384a; --emas: #ffc93c; --hijau: #0f6244; --krem: #fff6df; --tepi: #d3e6ee; --redup: #46606f; --aksen: #0f6244; --baik: #d3f7e0; --buruk: #f8d5cf; --huruf: "Lilita One", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #0a84c6; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-pil b, .mp-tingkat b, .mp-peta b { font-family: var(--huruf); font-weight: 400; letter-spacing: .01em; }
.mp-langit { background-color: #0f6244; }
.mp-gelap { background-color: #0f6244; }
.mp-khatam { background-image: ${khatam('rgba(255,195,34,.2)', 1.6, 56)}; }
.mp-duktur { flex: none; border: 3px solid #ffc322; border-radius: 50%; background-color: #bfe3cf; background-origin: content-box; }
.mp-judul { font-family: var(--huruf); font-weight: 400; text-transform: uppercase; line-height: .88; color: #fff; -webkit-text-stroke: .17em #0f6244; paint-order: stroke fill; text-shadow: 0 .1em 0 #0a3d2b; }
.mp-judul b { display: block; color: #ffd23e; font-weight: 400; }

.mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 10px 20px; border-radius: 18px; background: var(--emas); color: var(--tinta); font-size: 18px; line-height: 1.15; text-align: center; box-shadow: inset 0 -5px 0 #eba313, inset 0 2px 0 rgba(255,255,255,.55), 0 3px 0 rgba(10,60,84,.14); transition: transform .08s, filter .08s; }
.mp-btn:hover { filter: brightness(1.03); }
.mp-btn:active { transform: translateY(3px); filter: brightness(.96); }
.mp-btn:disabled { opacity: .5; pointer-events: none; }
.mp-btn.hijau { background: #12704e; color: #fff; box-shadow: inset 0 -5px 0 #0a4a33, inset 0 2px 0 rgba(255,255,255,.3), 0 3px 0 rgba(10,60,84,.14); }
.mp-btn.polos { background: #fff; box-shadow: inset 0 0 0 2px var(--tepi), inset 0 -5px 0 var(--tepi); }
.mp-btn.rapat { min-width: 0; padding: 6px 8px 9px; font-size: 16px; } .mp-btn.rapat small { display: block; margin-top: 2px; font: 700 12.5px/1.1 "DM Sans", sans-serif; }
.mp-btn.kecil { min-height: 44px; padding: 6px 14px 9px; font-size: 15px; border-radius: 14px; }
.mp-kartu { background: #fff; border-radius: 24px; box-shadow: 0 5px 0 rgba(10,82,110,.12); }
.mp-pilih { display: flex; width: 100%; align-items: center; gap: 12px; padding: 12px 14px; border: 2px solid var(--tepi); border-radius: 16px; background: #fff; text-align: left; transition: border-color .12s, background .12s; }
.mp-pilih:hover { border-color: #9fd0e2; }
.mp-pilih[aria-checked="true"], .mp-pilih[aria-pressed="true"] { border-color: #12704e; background: #e6f6ea; }

.mp-dunia-luar { position: absolute; inset: 0; overflow: hidden; touch-action: none; cursor: grab; background: #35c3dc; }
.mp-dunia-luar:active { cursor: grabbing; }
.mp-dunia-luar > canvas { display: block; width: 100%; height: 100%; animation: mp-muncul .5s ease-out; }
.mp-siap { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--huruf); font-size: 22px; color: #fff; }

.mp-atas { position: absolute; inset: 0 0 auto; z-index: 10; padding: max(8px, env(safe-area-inset-top)) 8px 0; pointer-events: none; }
.mp-atas button { pointer-events: auto; }
.mp-pil { display: flex; align-items: center; gap: 6px; max-width: 420px; min-height: 44px; margin: 0 auto; background: var(--krem); border: 2px solid #fff; border-radius: 28px; box-shadow: inset 0 0 0 2px #f0d58c, 0 3px 0 rgba(8,40,30,.28); padding: 0 5px 0 0; }
.mp-pil b { font-size: 19px; }
.mp-pil small { font-size: 12px; }
.mp-foto { position: relative; flex: none; width: 48px; height: 48px; margin: -4px 0 -6px -3px; border: 3px solid #fff; border-radius: 50%; background: linear-gradient(#7fe0b0, #2f9f70); overflow: hidden; display: grid; place-items: end center; box-shadow: 0 0 0 2px #ffc322, 0 3px 0 2px rgba(8,40,30,.24); }
.mp-sekat { align-self: stretch; width: 2px; margin: 8px 1px; background: #ecd79d; }
.mp-bantuan { position: relative; display: flex; }
.mp-bantuan > span + span { margin-left: -10px; }
.mp-bantuan i { position: absolute; right: -4px; bottom: -4px; min-width: 20px; padding: 0 4px; border-radius: 10px; background: #0f6244; color: #fff; font: 800 13px/20px "DM Sans", sans-serif; text-align: center; }
.mp-menubtn { display: grid; align-content: center; justify-items: center; gap: 4px; width: 44px; height: 44px; border-radius: 22px; }
.mp-menubtn span { width: 20px; height: 4px; border-radius: 3px; background: #b88a1c; }

/* Papan acara di tengah atas. */
.mp-acara { width: calc(100% - 152px); max-width: 236px; margin: 20px auto 0; text-align: center; }
.mp-acara > button { position: relative; display: flex; align-items: center; gap: 3px; width: 100%; height: 44px; padding: 0 4px; border: 3px solid var(--krem); border-radius: 30px; background: #0f6244 ${khatam('rgba(255,195,34,.26)', 1.8, 34)}; box-shadow: 0 0 0 2px #ffc322, 0 3px 0 1px rgba(8,40,30,.3); }
.mp-acara-judul { position: absolute; inset: -15px -20px auto; font-family: var(--huruf); font-size: 16px; line-height: 1.1; text-transform: uppercase; color: #ffd75e; -webkit-text-stroke: 5px #0a3d2b; paint-order: stroke fill; white-space: nowrap; }
.mp-acara-bulat { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #d8f2c2; box-shadow: 0 0 0 2px var(--krem); overflow: hidden; }
.mp-acara-bar { position: relative; display: block; flex: 1; min-width: 0; height: 16px; border-radius: 8px; background: #06281c; overflow: hidden; }
.mp-acara-bar > i { position: absolute; inset: 0 auto 0 0; border-radius: 10px; background: linear-gradient(#ffe27a, #f7ae17); transition: width .5s; }
.mp-acara-bar > b { position: relative; display: block; font-family: var(--huruf); font-weight: 400; font-size: 13px; line-height: 16px; color: #fff; -webkit-text-stroke: 4px #06281c; paint-order: stroke fill; }
.mp-acara-hadiah { position: relative; flex: none; width: 34px; height: 34px; }
.mp-acara-hadiah b { position: absolute; inset: auto -12px -4px; font-family: var(--huruf); font-weight: 400; font-size: 13px; line-height: 1; color: #ffe27a; -webkit-text-stroke: 4px #0a3d2b; paint-order: stroke fill; }
.mp-acara-ronde { width: fit-content; margin: 0 auto; padding: 3px 11px 3px; border-radius: 0 0 11px 11px; background: var(--krem); font-size: 12px; font-weight: 700; line-height: 1.2; box-shadow: 0 3px 0 rgba(8,40,30,.25); }
.mp-acara-ronde[data-musim] { background: #e8402c; color: #fff; } .mp-acara-ronde b { font-family: var(--huruf); font-weight: 400; font-size: 13px; }

/* Stiker di pinggir kiri dan kartu lawan di pinggir kanan. */
.mp-sisi { position: absolute; top: calc(max(8px, env(safe-area-inset-top)) + 56px); display: grid; gap: 8px; justify-items: center; }
.mp-sisi.kiri { left: 6px; } .mp-sisi.kanan { right: 6px; gap: 5px; }
.mp-lencana { width: 62px; display: grid; justify-items: center; transition: transform .08s; }
.mp-lencana:active { transform: scale(.95); }
.mp-lencana .gambar { filter: drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 3px 0 rgba(8,40,30,.3)); }
.mp-lencana .pita { position: relative; z-index: 1; margin-top: -8px; min-width: 54px; padding: 2px 8px 3px; background: #0f6244; color: #fff; font-family: var(--huruf); font-size: 12px; line-height: 1.1; clip-path: polygon(0 0, 100% 0, calc(100% - 6px) 50%, 100% 100%, 0 100%, 6px 50%); }
.mp-lencana[aria-pressed="true"] .pita { background: #ffc322; color: #0a3d2b; }
.mp-kali { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #ffe27a, #f7ae17); font-family: var(--huruf); font-weight: 400; font-size: 18px; color: #0a3d2b; }
.mp-mihrab { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 64px; height: 78px; padding: 0 5px 7px; background: ${mihrab('#0f6244', '#ffc322')} 0 0 / 100% 100% no-repeat; color: #fff; text-align: center; line-height: 1.1; filter: drop-shadow(0 3px 0 rgba(8,40,30,.3)); }
.mp-mihrab .nama { width: 100%; margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; font-weight: 700; }
.mp-mihrab b { font-family: var(--huruf); font-weight: 400; font-size: 13px; color: #ffd75e; white-space: nowrap; }
.mp-mihrab .mp-wajah { width: 33px; height: 33px; box-shadow: 0 0 0 2px #ffc322; }
.mp-mihrab[data-giliran] { background-image: ${mihrab('#ffcf45', '#0f6244')}; color: #0a3d2b; }
.mp-mihrab[data-giliran] b { color: #0a3d2b; }
.mp-wajah { flex: none; display: grid; place-items: end center; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: linear-gradient(#a6e4ff, #69c8f2); }
.mp-wajah-besar { width: 48px; height: 48px; box-shadow: 0 0 0 3px #ffc322; }
.mp-awas { position: absolute; z-index: 1; top: 8px; right: -3px; display: grid; place-items: center; width: 24px; height: 24px; border: 2px solid #fff; border-radius: 50%; background: #e8402c; color: #fff; font: 400 16px/1 var(--huruf); animation: mp-sorak .7s infinite; pointer-events: none; }
.mp-ucap { position: absolute; z-index: 2; top: 24px; right: calc(100% + 9px); width: max-content; max-width: 150px; padding: 7px 11px 8px; border-radius: 14px; background: #fff; color: #12384a; font-size: 13.5px; font-weight: 700; line-height: 1.2; box-shadow: 0 3px 0 rgba(8,40,30,.28); animation: mp-loncat .3s cubic-bezier(.3,1.5,.5,1) both; pointer-events: none; }
.mp-ucap::after { content: ""; position: absolute; right: -7px; top: 12px; border: 7px solid transparent; border-right: 0; border-left-color: #fff; }
.mp-runtun { display: inline-flex; gap: 3px; margin-right: 7px; vertical-align: -1px; } .mp-runtun i { width: 11px; height: 11px; border-radius: 50%; background: #ecd79d; } .mp-runtun i[data-isi] { background: radial-gradient(circle at 40% 30%, #ff9d4d, #e8402c); }
.mp-deret { position: relative; display: flex; gap: 7px; margin: 9px -12px 0; padding: 3px 12px 5px; overflow-x: auto; scrollbar-width: none; } .mp-deret::-webkit-scrollbar { display: none; }
.mp-deret button { flex: none; display: grid; justify-items: center; align-content: start; width: 92px; padding: 5px 5px 7px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; font-size: 12px; line-height: 1.15; text-align: center; } .mp-deret button b { margin: 1px 0; font-size: 12.5px; }
.mp-deret button[aria-checked="true"] { background: #e6f6ea; box-shadow: inset 0 0 0 3px #12704e; }

/* Pengumuman besar di tengah papan. */
.mp-semarak { --w1: #ffc322; --w2: #ef9d1a; --garis: #0a3d2b; position: absolute; inset: 0; z-index: 25; display: grid; place-items: center; overflow: hidden; background: rgba(6,24,34,.42); animation: mp-muncul .15s ease-out; }
.mp-semarak[data-warna="merah"] { --w1: #ff5f46; --w2: #cf2a1a; --garis: #5a0f08; } .mp-semarak[data-warna="hijau"] { --w1: #2fc486; --w2: #0f7a4f; --garis: #06281c; }
.mp-semarak .pancar { position: absolute; left: 50%; top: 46%; width: 1300px; height: 1300px; margin: -650px 0 0 -650px; background: repeating-conic-gradient(rgba(255,255,255,.3) 0 8deg, transparent 8deg 20deg); -webkit-mask: radial-gradient(circle, #000 8%, transparent 46%); mask: radial-gradient(circle, #000 8%, transparent 46%); animation: mp-putar 26s linear infinite; }
.mp-semarak .isi { position: relative; display: grid; justify-items: center; width: 100%; margin-top: -8vh; padding: 0 0 18px; text-align: center; }
.mp-semarak .isi::before { content: ""; position: absolute; inset: 104px 0 0; background: linear-gradient(var(--w1), var(--w2)); border-block: 5px solid #fff6df; box-shadow: 0 8px 0 rgba(6,24,34,.35); animation: mp-bentang .32s cubic-bezier(.2,.9,.3,1) both; }
.mp-semarak .isi > * { position: relative; }
.mp-semarak .tokoh { display: flex; align-items: flex-end; height: 150px; margin-bottom: -14px; animation: mp-jatuh .5s .08s cubic-bezier(.3,1.5,.5,1) both; } .mp-semarak .benda { width: 92px; height: 92px; margin-left: -14px; }
.mp-semarak .besar { font-family: var(--huruf); font-weight: 400; font-size: clamp(38px, 12vw, 74px); line-height: 1; text-transform: uppercase; color: #fff; -webkit-text-stroke: .2em var(--garis); paint-order: stroke fill; animation: mp-hantam .42s .1s cubic-bezier(.2,1.5,.4,1) both; }
.mp-semarak .kecil { max-width: 440px; margin-top: 7px; padding: 0 22px; font-size: 16px; font-weight: 700; line-height: 1.3; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.4); } .mp-semarak[data-warna="emas"] .kecil { color: #3a2604; text-shadow: none; }
@keyframes mp-bentang { from { transform: scaleY(0); } }
@keyframes mp-hantam { from { transform: scale(2.3) rotate(-5deg); opacity: 0; } }
.mp-zum { display: grid; width: 44px; border: 2px solid #fff; border-radius: 22px; background: var(--krem); box-shadow: inset 0 0 0 1.5px #f0d58c, 0 3px 0 rgba(8,40,30,.28); overflow: hidden; }
.mp-zum button { display: grid; place-items: center; height: 42px; transition: background .1s; } .mp-zum button + button { border-top: 2px solid #ecd79d; } .mp-zum button:active { background: #ffe08a; }
.mp-zum svg { width: 21px; height: 21px; fill: none; stroke: #0f6244; stroke-width: 4; stroke-linecap: round; }
.mp-kartu-tokoh { display: flex; align-items: center; gap: 10px; padding: 8px 16px 0 6px; border-radius: 20px; background-color: #0f6244; color: #fff; }
.mp-angka { padding: 9px 13px 10px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; line-height: 1.25; } .mp-angka dt, .mp-angka dd { font-size: 14px; } .mp-angka dt { font-weight: 700; } .mp-angka .mp-h { font-size: 22px; color: #0f6244; }
@media (min-width: 760px) { .mp-sisi { top: 12px; gap: 12px; } .mp-sisi.kiri { left: 16px; } .mp-sisi.kanan { right: 16px; gap: 8px; } .mp-mihrab { width: 78px; height: 96px; padding-bottom: 9px; } .mp-mihrab .mp-wajah { width: 42px; height: 42px; } .mp-mihrab .nama { font-size: 13px; } .mp-mihrab b { font-size: 15px; } .mp-lencana { width: 68px; } }

/* Menu bawah. Garis emasnya terputus di belakang tombol bintang. */
.mp-bawah { position: absolute; inset: auto 0 0; z-index: 10; margin: 0 auto; max-width: 500px; background: var(--krem); border-top: 3px solid #ffc322; border-radius: 22px 22px 0 0; box-shadow: 0 -4px 0 #fff6df, 0 -7px 0 rgba(8,40,30,.16); padding: 12px 12px max(12px, env(safe-area-inset-bottom)); }
.mp-bawah[data-memilih] { border-radius: 0; box-shadow: none; padding: 5px 8px max(8px, env(safe-area-inset-bottom)); }
@media (min-width: 640px) { .mp-bawah, .mp-bawah[data-memilih] { bottom: 12px; max-width: 470px; border: 3px solid #ffc322; border-radius: 22px; box-shadow: 0 4px 0 rgba(8,40,30,.3); } }
.mp-menubaris { display: grid; grid-template-columns: 1fr 1fr 100px 1fr 1fr; height: 56px; }
.mp-menu { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 0; border-radius: 14px; }
.mp-menu + .mp-menu { border-left: 2px solid #ecd79d; border-radius: 0; }
.mp-menu:active { transform: scale(.95); }
.mp-menu .label { max-width: 100%; font-size: 11.5px; font-weight: 700; line-height: 1.15; letter-spacing: -.02em; text-align: center; }
.mp-menu i { position: absolute; top: -5px; right: -7px; min-width: 18px; padding: 0 4px; border-radius: 9px; background: #c7321f; color: #fff; font: 800 11px/17px "DM Sans", sans-serif; white-space: nowrap; box-shadow: 0 0 0 2px var(--krem); }
.mp-khatambtn { position: absolute; left: 50%; bottom: -7px; width: 132px; height: 132px; margin-left: -66px; border-radius: 50%; pointer-events: auto; }
.mp-khatambtn svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.mp-khatambtn .muka, .mp-khatambtn .teks { transition: transform .08s; }
.mp-khatambtn .muka, .mp-khatambtn .kilat, .mp-khatambtn .teks { animation: mp-napas 2.4s ease-in-out infinite; }
.mp-khatambtn:active .muka, .mp-khatambtn:active .kilat, .mp-khatambtn:active .teks { animation: none; transform: translateY(5px); }
.mp-khatambtn .langkah { animation: mp-lambung 2.4s ease-in-out infinite; }
.mp-khatambtn .kilat { position: absolute; inset: 0; overflow: hidden; clip-path: polygon(50.0% 15.5%, 60.6% 24.5%, 74.4% 25.6%, 75.5% 39.4%, 84.5% 50.0%, 75.5% 60.6%, 74.4% 74.4%, 60.6% 75.5%, 50.0% 84.5%, 39.4% 75.5%, 25.6% 74.4%, 24.5% 60.6%, 15.5% 50.0%, 24.5% 39.4%, 25.6% 25.6%, 39.4% 24.5%); }
.mp-khatambtn .kilat::after { content: ''; position: absolute; inset: -20% 0; background: linear-gradient(105deg, transparent 40%, rgba(255,255,255,.1) 45%, rgba(255,255,255,.5) 50%, rgba(255,255,255,.1) 55%, transparent 60%); animation: mp-kilat 3.6s ease-in-out infinite; }
.mp-khatambtn .teks { position: absolute; inset: 0 0 5px; display: grid; place-items: center; font-family: var(--huruf); font-size: 22px; line-height: 1; text-transform: uppercase; color: #fff; -webkit-text-stroke: 5.5px #0a3d2b; paint-order: stroke fill; }
.mp-khatambtn .langkah { position: absolute; left: 92px; top: 9px; display: grid; place-items: center; width: 33px; height: 33px; border-radius: 50%; background: radial-gradient(circle at 50% 30%, #ffe27a, #f7ae17); box-shadow: 0 2px 0 #c17f08; font-family: var(--huruf); font-size: 16px; color: #0a3d2b; }
.mp-tujuan { margin-top: 5px; font-size: 13px; line-height: 1.25; text-align: center; }
.mp-tingkat { color: #12384a; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 44px; padding: 2px 4px 5px; border-radius: 13px; font-size: 12.5px; font-weight: 600; line-height: 1.15; box-shadow: inset 0 -4px 0 rgba(10,60,84,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 16px; }
.mp-tingkat[aria-checked="true"] { box-shadow: inset 0 0 0 3px #0f6244; }
.mp-lembar { position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; justify-content: center; background: rgba(8,44,62,.58); animation: mp-muncul .15s ease-out; }
.mp-lembar > div { width: 100%; max-width: 560px; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain; background: var(--krem); border-top: 3px solid #ffc322; border-radius: 24px 24px 0 0; --sisi: 16px; --dasar: max(18px, env(safe-area-inset-bottom)); padding: 18px var(--sisi) var(--dasar); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); }
@media (min-width: 700px) { .mp-lembar { align-items: center; padding: 20px; } .mp-lembar > div { --sisi: 26px; --dasar: 26px; border: 4px solid #ffc322; border-radius: 28px; padding: 26px; } }
.mp-lembar { --tepi: #ecdcae; }

/* Tepi layar sedikit digelapkan supaya papannya menonjol. */
.mp-dunia-luar::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 75% 70% at 50% 46%, transparent 55%, rgba(6,22,48,.34)); }
.mp-siap { z-index: 1; }

.mp-panen { display: flex; align-items: center; gap: 8px; width: fit-content; margin: 2px 0 7px; padding: 2px 11px 2px 5px; font-size: 14px; border-radius: 14px; background: #ffe9a3; color: #12384a; line-height: 1.2; }

.mp-peta { display: flex; flex-direction: column; overflow: hidden; border: 3px solid var(--tepi); border-radius: 18px; background: #fff; text-align: center; transition: border-color .12s, transform .12s; }
.mp-peta img { display: block; width: 100%; height: auto; aspect-ratio: 56 / 38; object-fit: cover; }
.mp-peta b { display: grid; place-items: center; flex: 1; width: 100%; padding: 7px 6px 9px; font-size: 17px; line-height: 1.1; }
.mp-peta:hover { border-color: #9fd0e2; }
.mp-peta[aria-checked="true"] { border-color: #0f6244; background: #0f6244; color: #fff; box-shadow: 0 0 0 3px #ffc322; }

.mp-panggung { display: flex; align-items: flex-end; justify-content: center; gap: 4px; height: 148px; padding: 12px; border-radius: 20px; }
.mp-panggung > span { flex: none; width: min(124px, 31%); aspect-ratio: 1; filter: drop-shadow(0 6px 5px rgba(10,50,70,.28)); }
.mp-sumber { display: flex; width: 100%; align-items: center; gap: 14px; padding: 14px 16px 16px 12px; border-radius: 20px; background: #fff; text-align: left; box-shadow: inset 0 0 0 2px #ecdcae, inset 0 -5px 0 #ecdcae; transition: transform .08s, box-shadow .12s; }
.mp-sumber:hover { box-shadow: inset 0 0 0 3px #0f6244, inset 0 -5px 0 #0f6244; } .mp-sumber:active { transform: translateY(2px); }
.mp-sumber b { font-family: var(--huruf); font-weight: 400; font-size: 20px; line-height: 1.1; } .mp-sumber i { padding: 2px 9px 3px; border-radius: 9px; background: #d8f2c2; color: #0a3d2b; font: 700 13px/1.25 "DM Sans", sans-serif; }
.mp-isian { width: 100%; min-height: 46px; padding: 8px 14px; border: 2px solid var(--tepi); border-radius: 14px; background: #fff; color: var(--tinta); font-size: 16px; } .mp-isian:focus { border-color: #0f6244; outline: none; }
.mp-syahadah { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 1130; border-radius: 12px; background: #fdf0d2; box-shadow: 0 6px 18px rgba(10,60,84,.22); }
.mp-aturan-kaki { position: sticky; bottom: 0; margin: 4px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 12px var(--sisi) var(--dasar); background: var(--krem); box-shadow: 0 40px 0 var(--krem); }
.mp-aturan-isi { min-height: min(292px, 42dvh); padding-top: 16px; font-size: 16px; line-height: 1.5; }
.mp-tabel { width: 100%; border-collapse: separate; border-spacing: 0 4px; font-size: 15px; }
.mp-tabel caption { padding-bottom: 4px; text-align: left; font-weight: 700; }
.mp-tabel th, .mp-tabel td { padding: 7px 12px; background: #eaf6fa; text-align: left; line-height: 1.25; }
.mp-tabel th { border-radius: 10px 0 0 10px; font-weight: 500; } .mp-tabel td { border-radius: 0 10px 10px 0; font-weight: 700; text-align: right; white-space: nowrap; }

.mp-kartu-ruang { position: absolute; left: 0; right: 0; z-index: 11; display: grid; place-items: center; pointer-events: none; perspective: 900px; container-type: size; animation: mp-muncul .25s ease-out; }
.mp-balik { --t: 250px; --t: clamp(150px, min(100cqh - 12px, 78cqw), 320px); position: relative; height: var(--t); aspect-ratio: 3 / 4; font-size: calc(var(--t) / 19); transform-style: preserve-3d; animation: mp-balik .85s cubic-bezier(.3,.9,.3,1.12) both; }
.mp-muka { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; border: .45em solid #fff; border-radius: 1.5em; background: #fff; color: var(--tinta); text-align: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 1em 2em rgba(6,20,46,.4); overflow: hidden; }
.mp-muka.belakang { justify-content: center; border-color: #ffc322; background: #0f6244 ${khatam('rgba(255,195,34,.34)', 1.8, 44)} 50% 50%; transform: rotateY(180deg); }
.mp-muka .judul { width: 100%; padding: .3em 0 .4em; border-radius: .9em; color: #fff; font-family: var(--huruf); font-weight: 400; font-size: 1.45em; line-height: 1; }
.mp-muka .gambar { height: 42%; aspect-ratio: 1; margin-top: .4em; background-repeat: no-repeat; }
.mp-muka .teks { flex: 1; display: grid; place-items: center; padding: 0 .5em; font-weight: 600; line-height: 1.25; }
.mp-muka .jumlah { margin: .3em 0 .5em; padding: .22em .9em .3em; border-radius: 2em; background: #d3f7e0; color: #085c3d; font-family: var(--huruf); font-weight: 400; font-size: 1.55em; line-height: 1; }

.mp-piala { width: 92px; height: 92px; margin-bottom: -6px; background-repeat: no-repeat; filter: drop-shadow(0 8px 6px rgba(6,60,80,.35)); animation: mp-jatuh .8s .25s cubic-bezier(.3,1.5,.5,1) both; }
.mp-sinar { position: absolute; left: 50%; top: 46%; width: 900px; height: 900px; margin: -450px 0 0 -450px; background: repeating-conic-gradient(rgba(255,255,255,.17) 0 9deg, transparent 9deg 22.5deg); -webkit-mask: radial-gradient(circle, #000 12%, transparent 58%); mask: radial-gradient(circle, #000 12%, transparent 58%); animation: mp-putar 60s linear infinite; }
.mp-loncat { animation: mp-loncat .5s cubic-bezier(.3,1.6,.5,1) both; }
.mp-denyut { animation: mp-denyut .5s cubic-bezier(.3,1.6,.5,1); }
.mp-mihrab[data-giliran] { animation: mp-sorak .55s cubic-bezier(.3,1.6,.5,1); }
.mp-acara-bar i { transition: width .7s cubic-bezier(.3,1.2,.5,1); }
@keyframes mp-napas { 50% { transform: scale(1.035); } }
@keyframes mp-lambung { 0%, 100% { transform: none; } 50% { transform: translateY(-4px) scale(1.06); } }
@keyframes mp-kilat { 0%, 45% { transform: translateX(-75%); } 80%, 100% { transform: translateX(75%); } }
@keyframes mp-denyut { 35% { transform: scale(1.3) rotate(-8deg); } }
@keyframes mp-sorak { 40% { transform: scale(1.1); } }
@keyframes mp-balik { 0% { transform: translateY(26px) scale(.55) rotateY(180deg); } 32% { transform: translateY(0) scale(1.02) rotateY(180deg); } 100% { transform: none; } }
@keyframes mp-jatuh { from { transform: translateY(-70px) scale(.6); opacity: 0; } }
@keyframes mp-putar { to { transform: rotate(360deg); } }
@keyframes mp-loncat { from { transform: translateY(26px) scale(.7); opacity: 0; } }
@keyframes mp-muncul { from { opacity: 0; } }
@keyframes mp-naik { from { transform: translateY(24px); opacity: 0; } }
@keyframes mp-jalan { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
/* ── Di luar papan: warna aplikasi, gelap atau terang mengikuti temanya ── */
.mp-app { --tinta: rgb(var(--c-ink)); --redup: rgb(var(--c-ink-muted)); --tepi: rgba(var(--fg, 255,255,255), .14); --alas: rgba(var(--fg, 255,255,255), .05); --krem: rgb(var(--c-night-800)); --aksen: var(--a-green, #3ecf8e); --baik: rgba(62,207,142,.15); --buruk: rgba(239,68,68,.17); --huruf: "DM Sans", system-ui, sans-serif; color-scheme: dark; }
html.light .mp-app { color-scheme: light; }
.mp-app :focus-visible { outline-color: #c9a86a; }
.mp-app .mp-h { font-weight: 600; letter-spacing: -.01em; }
.mp-app .mp-judul { font-family: "Lilita One", "DM Sans", sans-serif; }
.mp-app .mp-btn { min-height: 46px; padding: 10px 18px; border: 1px solid var(--tepi); border-radius: 8px; background: var(--alas); color: var(--tinta); font-size: 15px; font-weight: 600; letter-spacing: 0; box-shadow: none; }
.mp-app .mp-btn:hover { background: rgba(var(--fg, 255,255,255), .09); filter: none; }
.mp-app .mp-btn.kecil { min-height: 44px; padding: 8px 14px; font-size: 14px; }
.mp-app .mp-btn.hijau, .mp-app .mp-btn.hijau:hover { border-color: transparent; background: linear-gradient(160deg, #d9bd85, #c9a86a); color: #0c0c0c; box-shadow: 0 1px 0 rgba(255,255,255,.25) inset, 0 4px 16px rgba(201,168,106,.3); }
.mp-app .mp-kartu { border: 1px solid var(--tepi); border-radius: 16px; background: var(--alas); box-shadow: none; }
.mp-app .mp-pilih { border-width: 1px; border-radius: 12px; background: var(--alas); }
.mp-app .mp-pilih:not(div):hover { border-color: rgba(var(--fg, 255,255,255), .3); }
.mp-app .mp-pilih[aria-checked="true"], .mp-app .mp-peta[aria-checked="true"] { border-color: #c9a86a; background: rgba(201,168,106,.14); color: var(--tinta); box-shadow: 0 0 0 1px #c9a86a; }
.mp-app .mp-peta { border-width: 1px; border-radius: 14px; background: var(--alas); }
.mp-app .mp-peta b { font-size: 15px; font-weight: 600; }
.mp-app .mp-peta:not([aria-checked="true"]):hover { border-color: rgba(var(--fg, 255,255,255), .3); }
.mp-opsi { min-height: 44px; padding: 8px 16px; border-radius: 999px; background: rgba(var(--fg, 255,255,255), .07); font-size: 14px; transition: background .15s; }
.mp-opsi:hover { background: rgba(var(--fg, 255,255,255), .12); }
.mp-opsi[aria-pressed="true"] { background: rgba(201,168,106,.2); box-shadow: inset 0 0 0 1.5px #c9a86a; font-weight: 600; }
.mp-app .mp-lembar { --tepi: rgba(var(--fg, 255,255,255), .14); background: rgba(0,0,0,.66); }
.mp-app .mp-lembar > div { border: 1px solid var(--tepi); border-width: 1px 0 0; border-radius: 20px 20px 0 0; }
@media (min-width: 700px) { .mp-app .mp-lembar > div { border-width: 1px; border-radius: 20px; } }
.mp-app .mp-panggung { background: #0b3d2c ${khatam('rgba(217,189,133,.2)', 1.5, 56)} !important; }
.mp-app .mp-sumber { border-radius: 14px; background: var(--alas); box-shadow: inset 0 0 0 1px var(--tepi); }
.mp-app .mp-sumber:hover { box-shadow: inset 0 0 0 1.5px #c9a86a; }
.mp-app .mp-sumber b { font-size: 18px; font-weight: 600; } .mp-app .mp-sumber i { background: var(--baik); color: var(--aksen); }
.mp-app .mp-isian { border-width: 1px; border-radius: 10px; background: var(--alas); } .mp-app .mp-isian:focus { border-color: #c9a86a; }
.mp-app .mp-tabel th, .mp-app .mp-tabel td { background: var(--alas); }
.mp-app .mp-tingkat b { font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-dunia-luar > canvas, .mp-kartu-ruang, .mp-balik, .mp-piala, .mp-sinar, .mp-loncat, .mp-khatambtn *, .mp-khatambtn .kilat::after, .mp-denyut, .mp-mihrab, .mp-semarak, .mp-semarak *, .mp-semarak .isi::before, .mp-awas, .mp-ucap { animation: none !important; } }
`;
