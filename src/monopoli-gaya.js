/* CSS Talqeeh Boardgame: gembul seperti mainan, hurufnya Lilita One, warnanya hijau, emas, dan krem Talqeeh di semua map. Tidak
   ikut tema aplikasi. */
const svg = (isi, u) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 48 48'>${isi}</svg>`)}")`;
// Bintang segi delapan, motif yang sama dengan pinggir papan 3D.
const BINTANG = "M24 6 28.6 13 36.7 11.3 35 19.4 42 24 35 28.6 36.7 36.7 28.6 35 24 42 19.4 35 11.3 36.7 13 28.6 6 24 13 19.4 11.3 11.3 19.4 13Z";
const khatam = (warna, tebal, u) => svg(`<path d='${BINTANG}' fill='none' stroke='${warna}' stroke-width='${tebal}'/><path d='M0 24H6M42 24H48M24 0V6M24 42V48' stroke='${warna}' stroke-width='${tebal}'/>`, u);
const LIS = svg(`<path d='${BINTANG}' fill='#ffc322'/><circle cx='24' cy='24' r='7' fill='#0f6244'/><path d='M0 18 6 24 0 30ZM48 18 42 24 48 30Z' fill='#17805a'/>`, 20);
export const KHATAM_HALAMAN = khatam('rgba(255,255,255,.2)', 1.4, 72);
// Mihrab: bingkai kartu lawan.
const mihrab = (alas, tepi) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 100' preserveAspectRatio='none'><path d='M4 89V38C4 24 22 20 40 4 58 20 76 24 76 38V89Q76 96 69 96H11Q4 96 4 89Z' fill='${alas}' stroke='#fff6df' stroke-width='7' stroke-linejoin='round'/><path d='M4 89V38C4 24 22 20 40 4 58 20 76 24 76 38V89Q76 96 69 96H11Q4 96 4 89Z' fill='none' stroke='${tepi}' stroke-width='2.5' stroke-linejoin='round'/></svg>`)}")`;
export const GAYA = `
.mp { --tinta: #12384a; --emas: #ffc93c; --hijau: #0f6244; --krem: #fff6df; --tepi: #d3e6ee; --huruf: "Lilita One", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #0a84c6; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-pil b, .mp-tingkat b, .mp-peta b { font-family: var(--huruf); font-weight: 400; letter-spacing: .01em; }
.mp-halaman { background: linear-gradient(#58cfe6, #c9f1f8 520px, #eefafd 1100px); min-height: 100dvh; }
.mp-langit { background-color: #0f6244; }
.mp-gelap { background-color: #0f6244; }
.mp-khatam { background-image: ${khatam('rgba(255,195,34,.2)', 1.6, 56)}; }
.mp-lis { position: absolute; inset: auto 0 0; height: 24px; border: solid #ffc322; border-width: 2px 0; background: #0f6244 ${LIS} 50% 0 / 20px 20px repeat-x; }
.mp-duktur { flex: none; border: 3px solid #ffc322; border-radius: 50%; background-color: #bfe3cf; background-origin: content-box; }
.mp-judul { font-family: var(--huruf); font-weight: 400; text-transform: uppercase; line-height: .88; color: #fff; -webkit-text-stroke: .17em #0f6244; paint-order: stroke fill; text-shadow: 0 .1em 0 #0a3d2b; }
.mp-judul b { display: block; color: #ffd23e; font-weight: 400; }
.mp-sampul { position: relative; overflow: hidden; border-radius: 28px; background: #35c3dc; box-shadow: 0 8px 0 rgba(10,82,110,.16); }
.mp-sampul img { display: block; width: 100%; height: auto; aspect-ratio: 78 / 98; object-fit: cover; }
.mp-sampul-isi { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 26px 16px 42px; text-align: center; }
.mp-sampul-isi h1 { font-size: clamp(42px, 13.2vw, 72px); }
.mp-sampul-isi p { margin: 0 auto; width: fit-content; max-width: 31ch; padding: 8px 16px; border-radius: 16px; background: rgba(255,255,255,.94); font-size: 16px; font-weight: 700; line-height: 1.3; }
@media (min-width: 640px) { .mp-sampul img { aspect-ratio: 16 / 9; } .mp-sampul-isi { justify-content: center; padding: 0 0 0 5%; text-align: left; } .mp-sampul-isi h1 { font-size: clamp(40px, 5.3vw, 66px); } .mp-sampul-isi p { margin: 22px 0 0; font-size: 18px; max-width: 24ch; } }

.mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 10px 20px; border-radius: 18px; background: var(--emas); color: var(--tinta); font-size: 18px; line-height: 1.15; text-align: center; box-shadow: inset 0 -5px 0 #eba313, inset 0 2px 0 rgba(255,255,255,.55), 0 3px 0 rgba(10,60,84,.14); transition: transform .08s, filter .08s; }
.mp-btn:hover { filter: brightness(1.03); }
.mp-btn:active { transform: translateY(3px); filter: brightness(.96); }
.mp-btn:disabled { opacity: .5; pointer-events: none; }
.mp-btn.hijau { background: #12704e; color: #fff; box-shadow: inset 0 -5px 0 #0a4a33, inset 0 2px 0 rgba(255,255,255,.3), 0 3px 0 rgba(10,60,84,.14); }
.mp-btn.polos { background: #fff; box-shadow: inset 0 0 0 2px var(--tepi), inset 0 -5px 0 var(--tepi); }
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
.mp-pil { display: flex; align-items: center; gap: 7px; max-width: 640px; min-height: 52px; margin: 0 auto; background: var(--krem); border: 3px solid #fff; border-radius: 28px; box-shadow: inset 0 0 0 2px #f0d58c, 0 4px 0 rgba(8,40,30,.28); padding: 0 5px 0 0; }
.mp-pil b { font-size: 25px; }
.mp-pil small { font-size: 15px; }
.mp-foto { position: relative; flex: none; width: 62px; height: 62px; margin: -7px 0 -9px -5px; border: 4px solid #fff; border-radius: 50%; background: linear-gradient(#7fe0b0, #2f9f70); overflow: hidden; display: grid; place-items: end center; box-shadow: 0 0 0 3px #ffc322, 0 4px 0 3px rgba(8,40,30,.24); }
.mp-sekat { align-self: stretch; width: 2px; margin: 8px 1px; background: #ecd79d; }
.mp-bantuan { position: relative; display: flex; }
.mp-bantuan > span + span { margin-left: -13px; }
.mp-bantuan i { position: absolute; right: -4px; bottom: -4px; min-width: 20px; padding: 0 4px; border-radius: 10px; background: #0f6244; color: #fff; font: 800 13px/20px "DM Sans", sans-serif; text-align: center; }
.mp-menubtn { display: grid; align-content: center; justify-items: center; gap: 5px; width: 44px; height: 44px; border-radius: 22px; }
.mp-menubtn span { width: 25px; height: 5px; border-radius: 3px; background: #b88a1c; }

/* Papan acara di tengah atas. */
.mp-acara { width: calc(100% - 172px); max-width: 330px; margin: 25px auto 0; text-align: center; }
.mp-acara > button { position: relative; display: flex; align-items: center; gap: 3px; width: 100%; height: 54px; padding: 0 4px; border: 4px solid var(--krem); border-radius: 30px; background: #0f6244 ${khatam('rgba(255,195,34,.26)', 1.8, 34)}; box-shadow: 0 0 0 2px #ffc322, 0 5px 0 1px rgba(8,40,30,.3); }
.mp-acara-judul { position: absolute; inset: -23px -20px auto; font-family: var(--huruf); font-size: clamp(17px, 4.9vw, 23px); line-height: 1.1; text-transform: uppercase; color: #ffd75e; -webkit-text-stroke: 6px #0a3d2b; paint-order: stroke fill; white-space: nowrap; }
.mp-acara-bulat { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #d8f2c2; box-shadow: 0 0 0 2px var(--krem); overflow: hidden; }
.mp-acara-bar { position: relative; display: block; flex: 1; min-width: 0; height: 20px; border-radius: 10px; background: #06281c; overflow: hidden; }
.mp-acara-bar > i { position: absolute; inset: 0 auto 0 0; border-radius: 10px; background: linear-gradient(#ffe27a, #f7ae17); transition: width .5s; }
.mp-acara-bar > b { position: relative; display: block; font-family: var(--huruf); font-weight: 400; font-size: 15px; line-height: 20px; color: #fff; -webkit-text-stroke: 4px #06281c; paint-order: stroke fill; }
.mp-acara-hadiah { position: relative; flex: none; width: 44px; height: 44px; }
.mp-acara-hadiah b { position: absolute; inset: auto -4px -4px; font-family: var(--huruf); font-weight: 400; font-size: 17px; line-height: 1; color: #ffe27a; -webkit-text-stroke: 4px #0a3d2b; paint-order: stroke fill; }
.mp-acara-ronde { width: fit-content; margin: 0 auto; padding: 5px 14px 4px; border-radius: 0 0 14px 14px; background: var(--krem); font-size: 14px; font-weight: 700; line-height: 1.2; box-shadow: 0 3px 0 rgba(8,40,30,.25); }

/* Stiker di pinggir kiri dan kartu lawan di pinggir kanan. */
.mp-sisi { position: absolute; top: calc(max(8px, env(safe-area-inset-top)) + 68px); display: grid; gap: 10px; }
.mp-sisi.kiri { left: 6px; } .mp-sisi.kanan { right: 6px; gap: 5px; }
.mp-lencana { width: 76px; display: grid; justify-items: center; transition: transform .08s; }
.mp-lencana:active { transform: scale(.95); }
.mp-lencana .gambar { filter: drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 3px 0 rgba(8,40,30,.3)); }
.mp-lencana .pita { position: relative; z-index: 1; margin-top: -10px; min-width: 66px; padding: 3px 10px 4px; background: #0f6244; color: #fff; font-family: var(--huruf); font-size: 15px; line-height: 1.1; clip-path: polygon(0 0, 100% 0, calc(100% - 6px) 50%, 100% 100%, 0 100%, 6px 50%); }
.mp-lencana[aria-pressed="true"] .pita { background: #ffc322; color: #0a3d2b; }
.mp-kali { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #ffe27a, #f7ae17); font-family: var(--huruf); font-weight: 400; font-size: 25px; color: #0a3d2b; }
.mp-mihrab { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 78px; height: 98px; padding: 0 7px 8px; background: ${mihrab('#0f6244', '#ffc322')} 0 0 / 100% 100% no-repeat; color: #fff; text-align: center; line-height: 1.1; filter: drop-shadow(0 3px 0 rgba(8,40,30,.3)); }
.mp-mihrab .nama { width: 100%; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 700; }
.mp-mihrab b { font-family: var(--huruf); font-weight: 400; font-size: 16px; color: #ffd75e; white-space: nowrap; }
.mp-mihrab .mp-wajah { width: 42px; height: 42px; box-shadow: 0 0 0 2px #ffc322; }
.mp-mihrab[data-giliran] { background-image: ${mihrab('#ffcf45', '#0f6244')}; color: #0a3d2b; }
.mp-mihrab[data-giliran] b { color: #0a3d2b; }
.mp-wajah { flex: none; display: grid; place-items: end center; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: linear-gradient(#a6e4ff, #69c8f2); }
.mp-wajah-besar { width: 64px; height: 64px; box-shadow: 0 0 0 3px #ffc322; }
@media (min-width: 760px) { .mp-sisi { top: 14px; gap: 14px; } .mp-sisi.kiri { left: 20px; } .mp-sisi.kanan { right: 20px; } .mp-mihrab { width: 104px; height: 130px; padding-bottom: 12px; } .mp-mihrab .mp-wajah { width: 58px; height: 58px; } .mp-mihrab .nama { font-size: 15px; } .mp-mihrab b { font-size: 20px; } .mp-lencana { width: 92px; } }
@media (min-width: 760px) and (max-height: 640px) { .mp-sisi.kanan { grid-auto-flow: column; } }

/* Menu bawah. Garis emasnya terputus di belakang tombol bintang. */
.mp-bawah { position: absolute; inset: auto 0 0; z-index: 10; margin: 0 auto; max-width: 620px; background: var(--krem); border-top: 4px solid #ffc322; border-radius: 26px 26px 0 0; box-shadow: 0 -4px 0 #fff6df, 0 -7px 0 rgba(8,40,30,.16); padding: 14px 14px max(14px, env(safe-area-inset-bottom)); }
.mp-bawah[data-memilih] { border-radius: 0; box-shadow: none; padding: 8px 10px max(10px, env(safe-area-inset-bottom)); }
@media (min-width: 640px) { .mp-bawah, .mp-bawah[data-memilih] { bottom: 14px; border: 4px solid #ffc322; border-radius: 26px; box-shadow: 0 6px 0 rgba(8,40,30,.3); } }
.mp-menubaris { display: grid; grid-template-columns: 1fr 1fr 132px 1fr 1fr; height: 78px; }
.mp-menu { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 0; border-radius: 14px; }
.mp-menu + .mp-menu { border-left: 2px solid #ecd79d; border-radius: 0; }
.mp-menu:active { transform: scale(.95); }
.mp-menu .label { max-width: 100%; font-size: clamp(11px, 3.2vw, 13px); font-weight: 700; line-height: 1.15; letter-spacing: -.02em; text-align: center; }
.mp-menu i { position: absolute; top: -5px; right: -7px; min-width: 22px; padding: 0 5px; border-radius: 11px; background: #c7321f; color: #fff; font: 800 12px/21px "DM Sans", sans-serif; white-space: nowrap; box-shadow: 0 0 0 2px var(--krem); }
.mp-khatambtn { position: absolute; left: 50%; bottom: -10px; width: 176px; height: 176px; margin-left: -88px; border-radius: 50%; pointer-events: auto; }
.mp-khatambtn svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.mp-khatambtn .muka, .mp-khatambtn .teks { transition: transform .08s; }
.mp-khatambtn:active .muka, .mp-khatambtn:active .teks { transform: translateY(5px); }
.mp-khatambtn .teks { position: absolute; inset: 0 0 7px; display: grid; place-items: center; font-family: var(--huruf); font-size: 29px; line-height: 1; text-transform: uppercase; color: #fff; -webkit-text-stroke: 7px #0a3d2b; paint-order: stroke fill; }
.mp-khatambtn .langkah { position: absolute; left: 122px; top: 12px; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: radial-gradient(circle at 50% 30%, #ffe27a, #f7ae17); box-shadow: 0 3px 0 #c17f08; font-family: var(--huruf); font-size: 21px; color: #0a3d2b; }
.mp-tujuan { margin-top: 7px; font-size: 14px; line-height: 1.25; text-align: center; }
.mp-tingkat { color: var(--tinta); display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 54px; padding: 4px 4px 8px; border-radius: 16px; line-height: 1.15; box-shadow: inset 0 -5px 0 rgba(10,60,84,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 19px; }
.mp-tingkat[aria-checked="true"] { box-shadow: inset 0 0 0 4px #0f6244; }
.mp-lembar { position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; justify-content: center; background: rgba(8,44,62,.58); animation: mp-muncul .15s ease-out; }
.mp-lembar > div { width: 100%; max-width: 620px; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain; background: var(--krem); border-top: 4px solid #ffc322; border-radius: 28px 28px 0 0; --sisi: 18px; --dasar: max(18px, env(safe-area-inset-bottom)); padding: 22px var(--sisi) var(--dasar); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); }
@media (min-width: 700px) { .mp-lembar { align-items: center; padding: 20px; } .mp-lembar > div { --sisi: 26px; --dasar: 26px; border: 4px solid #ffc322; border-radius: 28px; padding: 26px; } }
.mp-lembar { --tepi: #ecdcae; }

/* Tepi layar sedikit digelapkan supaya papannya menonjol. */
.mp-dunia-luar::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 75% 70% at 50% 46%, transparent 55%, rgba(6,22,48,.34)); }
.mp-siap { z-index: 1; }

.mp-panen { display: flex; align-items: center; gap: 8px; width: fit-content; margin: 2px 0 7px; padding: 3px 12px 3px 6px; border-radius: 14px; background: #ffe9a3; color: #12384a; line-height: 1.2; }

.mp-peta { display: flex; flex-direction: column; overflow: hidden; border: 3px solid var(--tepi); border-radius: 18px; background: #fff; text-align: center; transition: border-color .12s, transform .12s; }
.mp-peta img { display: block; width: 100%; height: auto; aspect-ratio: 56 / 38; object-fit: cover; }
.mp-peta b { display: grid; place-items: center; flex: 1; width: 100%; padding: 7px 6px 9px; font-size: 17px; line-height: 1.1; }
.mp-peta:hover { border-color: #9fd0e2; }
.mp-peta[aria-checked="true"] { border-color: #0f6244; background: #0f6244; color: #fff; box-shadow: 0 0 0 3px #ffc322; }

.mp-panggung { display: flex; align-items: flex-end; justify-content: center; gap: 4px; height: 148px; padding: 12px; border-radius: 20px; }
.mp-panggung > span { flex: none; width: min(124px, 31%); aspect-ratio: 1; filter: drop-shadow(0 6px 5px rgba(10,50,70,.28)); }
.mp-aturan-kaki { position: sticky; bottom: 0; margin: 4px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 12px var(--sisi) var(--dasar); background: var(--krem); }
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
@keyframes mp-balik { 0% { transform: translateY(26px) scale(.55) rotateY(180deg); } 32% { transform: translateY(0) scale(1.02) rotateY(180deg); } 100% { transform: none; } }
@keyframes mp-jatuh { from { transform: translateY(-70px) scale(.6); opacity: 0; } }
@keyframes mp-putar { to { transform: rotate(360deg); } }
@keyframes mp-loncat { from { transform: translateY(26px) scale(.7); opacity: 0; } }
@keyframes mp-muncul { from { opacity: 0; } }
@keyframes mp-naik { from { transform: translateY(24px); opacity: 0; } }
@keyframes mp-jalan { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-dunia-luar > canvas, .mp-kartu-ruang, .mp-balik, .mp-piala, .mp-sinar, .mp-loncat { animation: none !important; } }
`;
