/* CSS Talqeeh Boardgame. Di panggung (lobi, papan, dan lembarnya): gaya poster datar. Hurufnya Poppins, warnanya hijau, krem, dan emas seperti Piala Talqeeh
   di semua map; bidangnya rata, tanpa garis tepi gelap dan tanpa kilap. Di luar panggung (.mp-app: halaman sampul, pembahasan, dan syahadah): ikut warna aplikasi, sama dengan Talqeeh World.
   Panggungnya bisa diputar di HP, jadi di dalamnya ukuran layar dibaca lewat @container layar dan cqw/cqh, bukan @media dan vw/vh. */
const svg = (isi, u) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 48 48'>${isi}</svg>`)}")`;
// Bintang segi delapan, motif yang sama dengan pinggir papan 3D.
const BINTANG = "M24 6 28.6 13 36.7 11.3 35 19.4 42 24 35 28.6 36.7 36.7 28.6 35 24 42 19.4 35 11.3 36.7 13 28.6 6 24 13 19.4 11.3 11.3 19.4 13Z";
const khatam = (warna, tebal, u) => svg(`<path d='${BINTANG}' fill='none' stroke='${warna}' stroke-width='${tebal}'/><path d='M0 24H6M42 24H48M24 0V6M24 42V48' stroke='${warna}' stroke-width='${tebal}'/>`, u);
// Hiasan poster di langit lobi: bidang miring, lengkung tipis, bintang, dan panah kuning.
const PANAH = 'M0 0H16V16L11 11 4 18 -2 12 5 5Z', HIAS = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 370' preserveAspectRatio='xMidYMid slice'><path d='M470 0H650V370H470ZM150 90H300V370H150Z' fill='#fff' opacity='.06'/><path d='M-20 250C200 150 420 330 620 -20M560 380C480 220 640 90 820 120' fill='none' stroke='#fff' stroke-opacity='.22' stroke-width='1.2'/><g stroke='#f2bd45' stroke-width='6'><path d='M258 45V75M243 60H273M247.500 49.500L268.500 70.500M268.500 49.500L247.500 70.500'/></g><path transform='translate(556 66)' d='${PANAH}' fill='#f2bd45'/><path transform='translate(232 118) scale(.8)' d='${PANAH}' fill='#f2bd45'/><path d='M600 120h11v11h-11zM589 131h11v11h-11z' fill='#fff' opacity='.3'/></svg>`)}") 50% 50% / cover`;
export const GAYA = `
.mp { --tinta: #05271a; --emas: #ffc93c; --hijau: #0f704b; --krem: #fdfaf2; --tepi: #f7ecd1; --redup: #5d6d65; --aksen: #0f704b; --baik: #d3f7e0; --buruk: #f8d5cf; --huruf: "Poppins", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #f2bd45; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-tingkat b, .mp-peta b { font-family: var(--huruf); font-weight: 700; letter-spacing: .01em; }

/* Panggung. Lekuk layar HP ada di sisi lain kalau panggungnya diputar. */
.mp-luar { position: fixed; inset: 0; z-index: 105; overflow: hidden; background: #062c1d; overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
.mp-layar { container: layar / size; position: absolute; left: 0; top: 0; overflow: hidden; transform-origin: 0 0; touch-action: manipulation; --aman-atas: env(safe-area-inset-top, 0px); --aman-bawah: env(safe-area-inset-bottom, 0px); --aman-kiri: env(safe-area-inset-left, 0px); --aman-kanan: env(safe-area-inset-right, 0px); }
.mp-layar[data-putar] { --aman-atas: env(safe-area-inset-right, 0px); --aman-bawah: env(safe-area-inset-left, 0px); --aman-kiri: env(safe-area-inset-top, 0px); --aman-kanan: env(safe-area-inset-bottom, 0px); }
.mp-gelap { background-color: #0f704b; }
.mp-khatam { background-image: ${khatam('rgba(255,195,34,.2)', 1.6, 56)}; }
.mp-duktur { flex: none; border: 3px solid #f2bd45; border-radius: 50%; background-color: #f7ebcf; background-origin: content-box; }
.mp-judul { font-family: var(--huruf); font-weight: 700; letter-spacing: -.045em; line-height: .98; color: #fff; }
.mp-judul b { display: block; color: #fbd56f; font-weight: 700; }

.mp-bingkai { position: relative; display: inline-block; padding: .04em .2em .1em; border: 2px solid #f2bd45; } .mp-bingkai::after { content: ""; position: absolute; inset: -6px; background: linear-gradient(#f2bd45, #f2bd45) 0 0, linear-gradient(#f2bd45, #f2bd45) 100% 0, linear-gradient(#f2bd45, #f2bd45) 0 100%, linear-gradient(#f2bd45, #f2bd45) 100% 100%; background-size: 10px 10px; background-repeat: no-repeat; pointer-events: none; }
.mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 9px 20px 12px; border-radius: 13px; background: var(--emas); color: var(--tinta); font-size: 16.5px; line-height: 1.15; text-align: center; box-shadow: inset 0 -5px 0 #c98d24; transition: transform .08s, filter .08s; }
.mp-btn:hover { filter: brightness(1.03); }
.mp-btn:active { transform: translateY(3px); filter: brightness(.96); }
.mp-btn:disabled { opacity: .5; pointer-events: none; }
.mp-btn.hijau { background: #0f704b; color: #fff; box-shadow: inset 0 -5px 0 #0b5136; }
.mp-btn.polos { background: #fff; box-shadow: inset 0 0 0 2px var(--tepi), inset 0 -5px 0 var(--tepi); }
.mp-btn.rapat { min-width: 0; padding: 6px 8px 9px; font-size: 16px; } .mp-btn.rapat small { display: block; margin-top: 2px; font: 700 12.5px/1.1 "DM Sans", sans-serif; }
.mp-btn.kecil { min-height: 44px; padding: 6px 14px 9px; font-size: 15px; border-radius: 14px; }
.mp-kartu { background: #fff; border-radius: 24px; box-shadow: 0 5px 0 rgba(10,60,42,.12); }
.mp-pilih { display: flex; width: 100%; align-items: center; gap: 12px; padding: 12px 14px; border: 2px solid var(--tepi); border-radius: 16px; background: #fff; text-align: left; transition: border-color .12s, background .12s; }
.mp-pilih:hover { border-color: #e5cc8c; }
.mp-pilih[aria-checked="true"], .mp-pilih[aria-pressed="true"] { border-color: #0f704b; background: #fcf6ea; }

.mp-dunia-luar { position: absolute; inset: 0; overflow: hidden; touch-action: none; cursor: grab; background: #0f704b; }
.mp-dunia-luar:active { cursor: grabbing; }
.mp-dunia-luar > canvas { display: block; width: 100%; height: 100%; animation: mp-muncul .5s ease-out; }
.mp-siap { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--huruf); font-size: 22px; color: #fff; }

.mp-atas { position: absolute; inset: 0; z-index: 10; pointer-events: none; }
.mp-atas button { pointer-events: auto; }

/* Panel pemain di empat sudut, berwarna kekeluargaannya: foto di pinggir layar, urutannya di sisi dalam. */
.mp-panel { position: absolute; z-index: 11; width: 164px; transition: filter .2s; }
.mp-panel > button { display: flex; width: 100%; height: 54px; align-items: stretch; gap: 5px; border: 2px solid #fffaf0; border-radius: 12px; background: linear-gradient(90deg, rgba(6,28,20,.55), rgba(6,28,20,.3)), var(--w); color: #fff; text-align: left; box-shadow: 0 3px 0 rgba(6,28,20,.4); }
.mp-panel .foto { position: relative; flex: none; display: grid; place-items: end center; width: 48px; border-radius: 10px 0 0 10px; background: linear-gradient(#faf1de, #e1c47a); } .mp-panel[data-sudut^="kanan"] .foto { border-radius: 0 10px 10px 0; }
.mp-muka-foto { display: block; width: 100%; aspect-ratio: 1; background-repeat: no-repeat; }
.mp-panel .isi { display: grid; align-content: center; gap: 1px; min-width: 0; flex: 1; padding: 0 25px 0 1px; line-height: 1.1; }
.mp-panel .nama { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 700; }
.mp-panel .uang { display: flex; align-items: baseline; gap: 5px; white-space: nowrap; } .mp-panel .uang i { min-width: 27px; font: 600 9.5px/1 "DM Sans", sans-serif; opacity: .85; } .mp-panel .uang b { font: 700 14.5px/1.1 var(--huruf); } .mp-panel .total b { font-size: 11px; color: #fbd56f; }
.mp-panel .medali { position: absolute; top: 50%; display: grid; place-items: center; width: 38px; height: 38px; margin-top: -19px; border: 3px solid #fffaf0; border-radius: 50%; background: #35556b; color: #fff; font: 700 18px/1 var(--huruf); box-shadow: 0 3px 0 rgba(6,28,20,.4); pointer-events: none; }
.mp-panel .medali[data-urutan="1"] { background: #d8432f; } .mp-panel .medali[data-urutan="2"] { background: #2f7fc6; }
.mp-panel[data-sudut^="kiri"] { left: max(8px, var(--aman-kiri)); } .mp-panel[data-sudut^="kanan"] { right: max(8px, var(--aman-kanan)); } .mp-panel[data-sudut$="atas"] { top: max(8px, var(--aman-atas)); } .mp-panel[data-sudut$="bawah"] { bottom: max(9px, var(--aman-bawah)); }
.mp-panel[data-sudut^="kiri"] .medali { right: -17px; } .mp-panel[data-sudut^="kanan"] .medali { left: -17px; } .mp-panel[data-sudut^="kanan"] > button { flex-direction: row-reverse; text-align: right; } .mp-panel[data-sudut^="kanan"] .isi { padding: 0 2px 0 25px; } .mp-panel[data-sudut^="kanan"] .uang { flex-direction: row-reverse; }
.mp-panel:not([data-giliran]) { filter: brightness(.72) saturate(.85); }
.mp-panel[data-giliran] > button { box-shadow: 0 0 0 3px #f2bd45, 0 0 16px 4px rgba(255,214,92,.75), 0 4px 0 rgba(6,28,20,.4); animation: mp-sorak .55s cubic-bezier(.3,1.6,.5,1); }
.mp-kelas { display: grid; place-items: center; min-width: 24px; height: 22px; padding: 0 5px; border: 2px solid #fff; border-radius: 8px; background: #5aa7ea; color: #fff; font: 700 12px/1 var(--huruf); }
.mp-kelas[data-kelas="B"] { background: #ff5a43; } .mp-kelas[data-kelas="A"] { background: #259268; } .mp-kelas[data-kelas="A+"] { background: #e9469a; } .mp-kelas[data-kelas="S"] { background: #ffb81c; color: #083a27; }
.mp-kelas.besar { min-width: 42px; height: 42px; font-size: 25px; border-radius: 12px; }
.mp-panel .mp-kelas { position: absolute; left: -4px; top: -6px; min-width: 21px; height: 19px; font-size: 11px; } .mp-panel[data-sudut^="kanan"] .mp-kelas { left: auto; right: -4px; } .mp-panel[data-sudut$="atas"] .mp-kelas { top: auto; bottom: -6px; }

/* Pelat putaran, di dalam papan dekat pojok belakangnya. */
.mp-pelat { position: absolute; left: 50%; top: 23.5cqh; width: 124px; transform: translateX(-50%); border: 2px solid #e1c47a; border-radius: 9px; background: #fdfaf2; color: #083a27; text-align: center; box-shadow: 0 3px 0 rgba(6,28,20,.35); overflow: hidden; }
.mp-pelat p { display: flex; justify-content: center; align-items: baseline; gap: 5px; padding: 2px 4px; background: #0a3d2b; color: #fbd56f; font-size: 10.5px; font-weight: 700; line-height: 1.2; } .mp-pelat p b { font: 700 13px/1.1 var(--huruf); color: #fff; } .mp-pelat strong { font: 700 10.5px/1.1 var(--huruf); color: #fff; }
.mp-pelat button { display: flex; align-items: center; gap: 4px; width: 100%; height: 26px; padding: 0 7px 0 4px; } .mp-pelat strong { white-space: nowrap; } .mp-pelat[data-musim] { width: 152px; border-color: #f2bd45; } .mp-pelat[data-musim] p { background: #c7321f; }
.mp-acara-bar { position: relative; display: block; flex: 1; min-width: 34px; height: 16px; border-radius: 8px; background: #062c1d; overflow: hidden; }
.mp-acara-bar > i { position: absolute; inset: 0 auto 0 0; border-radius: 10px; background: #fbcd55; transition: width .5s; }
.mp-acara-bar > b { position: relative; display: block; font-family: var(--huruf); font-weight: 700; font-size: 13px; line-height: 16px; color: #fff; }

/* Tombol bulat kecil di pinggir. */
.mp-sisi { position: absolute; top: 50cqh; display: grid; gap: 7px; justify-items: center; transform: translateY(-50%); } .mp-sisi.kiri { left: max(8px, var(--aman-kiri)); } .mp-sisi.kanan { right: max(8px, var(--aman-kanan)); }
.mp-bulat { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; background: #fff; color: #0f704b; font: 700 14.6px/1 var(--huruf); box-shadow: inset 0 -4px 0 #f7ebcf, 0 3px 0 rgba(6,28,20,.25); transition: transform .08s; }
.mp-bulat:active { transform: scale(.93); } .mp-bulat[aria-pressed="true"] { background: #fbcd55; color: #083a27; box-shadow: inset 0 -4px 0 #c98d24, 0 3px 0 rgba(6,28,20,.25); }
.mp-zum { display: grid; width: 44px; border-radius: 14px; background: #fff; box-shadow: inset 0 -4px 0 #f7ebcf, 0 3px 0 rgba(6,28,20,.25); overflow: hidden; } .mp-zum button { display: grid; place-items: center; height: 42px; } .mp-zum button + button { border-top: 2px solid #faf1de; } .mp-zum button:active { background: rgba(255,255,255,.25); } .mp-zum svg { width: 20px; height: 20px; fill: none; stroke: #0f704b; stroke-width: 4; stroke-linecap: round; }
.mp-bulat .garis { display: grid; gap: 4px; } .mp-bulat .garis i { width: 19px; height: 3.5px; border-radius: 3px; background: currentColor; }
.mp-wajah { flex: none; display: grid; place-items: end center; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: linear-gradient(#f7ebcf, #e1c47a); }
.mp-wajah-besar { width: 48px; height: 48px; box-shadow: 0 0 0 3px #f2bd45; }
.mp-awas { position: absolute; z-index: 2; top: -9px; left: 50%; display: grid; place-items: center; width: 24px; height: 24px; margin-left: -12px; border: 2px solid #fff; border-radius: 50%; background: #e8402c; color: #fff; font: 700 13.8px/1 var(--huruf); animation: mp-sorak .7s infinite; pointer-events: none; }
.mp-ucap { position: absolute; z-index: 3; left: 0; right: 0; width: max-content; max-width: 160px; padding: 7px 11px 8px; border-radius: 14px; background: #fff; color: #05271a; font-size: 13.5px; font-weight: 700; line-height: 1.2; box-shadow: 0 3px 0 rgba(6,28,20,.28); animation: mp-loncat .3s cubic-bezier(.3,1.5,.5,1) both; pointer-events: none; }
.mp-panel[data-sudut$="atas"] .mp-ucap { top: calc(100% + 11px); } .mp-panel[data-sudut$="bawah"] .mp-ucap { bottom: calc(100% + 16px); } .mp-panel[data-sudut^="kanan"] .mp-ucap { margin-left: auto; }

/* Tombol Lempar di tengah busur tenaganya. */
.mp-lempar { position: relative; height: 206px; } .mp-lempar > svg { position: absolute; left: 50%; top: 24px; width: 220px; height: 132px; margin-left: -110px; overflow: visible; filter: drop-shadow(0 3px 0 rgba(6,28,20,.35)); pointer-events: none; }
.mp-lempar .angka { font-family: var(--huruf); fill: #fff;  paint-order: stroke fill; }
.mp-petunjuk { position: absolute; left: 50%; top: 0; width: max-content; max-width: calc(100cqw - 24px); padding: 3px 12px 4px; border-radius: 12px; background: rgba(6,28,20,.8); color: #fff; font-size: 13px; font-weight: 600; line-height: 1.25; text-align: center; transform: translateX(-50%); pointer-events: none; }
.mp-tombol-lempar { position: absolute; left: 50%; top: 104px; display: grid; justify-items: center; align-content: center; width: 98px; height: 98px; margin-left: -49px; border: 4px solid #fff; border-radius: 50%; background: #fbcd55; color: #083a27; box-shadow: 0 7px 0 rgba(6,28,20,.45), inset 0 -8px 0 #c98d24; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; animation: mp-napas 1.8s ease-in-out infinite; }
.mp-tombol-lempar b { margin-top: -3px; font: 700 17.5px/1 var(--huruf); } .mp-tombol-lempar > span { pointer-events: none; }
.mp-lempar[data-jalan] .mp-tombol-lempar { animation: none; transform: scale(.94); filter: brightness(1.08); }
.mp-pihak { position: absolute; top: 101px; display: flex; align-items: center; justify-content: center; gap: 5px; min-width: 84px; height: 40px; padding: 0 8px; border: 2.5px solid #fff; border-radius: 13px; background: #ff8a3a; color: #fff; box-shadow: 0 3px 0 rgba(6,28,20,.35); } .mp-pihak[data-pihak="ganjil"] { left: 8px; } .mp-pihak[data-pihak="genap"] { right: 8px; background: #3f8fdc; }
.mp-pihak b { font: 700 12.9px/1 var(--huruf); } .mp-pihak i { min-width: 19px; border-radius: 10px; background: #fff; color: #05271a; font: 800 12px/19px "DM Sans", sans-serif; text-align: center; }
.mp-pihak[aria-pressed="true"] { box-shadow: 0 0 0 3px #ffe14d, 0 0 14px 3px rgba(255,225,77,.8); } .mp-pihak:disabled { filter: grayscale(.85); opacity: .72; }
.mp-jawab-antre { position: absolute; left: 50%; top: 56px; transform: translateX(-50%); white-space: nowrap; } .mp-jawab-antre:active { transform: translate(-50%, 3px); }
/* Angka dadu sesudah dilempar: koin emas di tengah papan. */
.mp-angka-dadu { position: absolute; left: 0; right: 0; top: 39cqh; z-index: 13; display: grid; justify-items: center; pointer-events: none; animation: mp-hantam .3s cubic-bezier(.2,1.5,.4,1) both; } .mp-angka-dadu b { display: grid; place-items: center; width: 72px; height: 72px; border: 4px solid #fffaf0; border-radius: 50%; background: #fbcd55; box-shadow: inset 0 -6px 0 #c98d24, 0 5px 0 rgba(6,28,20,.35); color: #083a27; font: 700 38px/1 var(--huruf); } .mp-angka-dadu span { margin-top: 7px; padding: 3px 13px 4px; border-radius: 12px; background: #083a27; color: #fbd56f; font: 700 14.6px/1.15 var(--huruf); }

/* Pilih giliran: kartu tertutup di tengah papan. */
.mp-giliran { position: absolute; inset: 0; z-index: 14; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4cqh; background: rgba(6,28,20,.34); animation: mp-muncul .25s ease-out; }
.mp-giliran .pita { width: 100%; padding: 8px 20px 9px; background: linear-gradient(90deg, transparent, rgba(6,28,20,.86) 28%, rgba(6,28,20,.86) 72%, transparent); color: #fff; text-align: center; } .mp-giliran .pita b { display: block; font: 700 clamp(22px, 7.4cqh, 40px)/1.1 var(--huruf); letter-spacing: -.03em; } .mp-giliran .pita span { font-size: clamp(13px, 4cqh, 20px); font-weight: 600; }
.mp-giliran .kartu { display: flex; gap: clamp(12px, 3cqw, 30px); } .mp-giliran .kartu button { width: clamp(78px, 24cqh, 150px); aspect-ratio: 5 / 7; perspective: 700px; animation: mp-jatuh .45s cubic-bezier(.3,1.5,.5,1) both; transition: transform .12s; } .mp-giliran .kartu button:not(:disabled):hover { transform: translateY(-6px); }
.mp-giliran .balik { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .6s cubic-bezier(.3,.9,.3,1.1); } .mp-giliran [data-buka] .balik { transform: rotateY(180deg); }
.mp-giliran .balik > span { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; border: 4px solid #fffaf0; border-radius: 13px; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 6px 0 rgba(6,28,20,.35); } .mp-giliran .belakang { background: #0f704b ${khatam('rgba(255,195,34,.4)', 1.8, 36)} 50% 50%; } .mp-giliran .depan { padding: 3px; background: #fdfaf2; color: #083a27; transform: rotateY(180deg); } .mp-giliran .depan b { font: 700 clamp(22px, 7.5cqh, 44px)/1 var(--huruf); } .mp-giliran .depan > span { width: 52%; } .mp-giliran .depan i { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 clamp(11px, 3.2cqh, 16px)/1.2 "DM Sans", sans-serif; }
.mp-giliran [data-punyaku] .balik > span { border-color: #f2bd45; } .mp-giliran [data-buka]:not([data-punyaku]) { opacity: .82; }

.mp-karakter { position: relative; display: grid; align-content: start; padding: 0 0 8px; border: 2px solid var(--garis-k, #5aa7ea); border-radius: 16px; background: var(--garis-k, #5aa7ea); text-align: center; overflow: hidden; transition: transform .12s, box-shadow .12s; }
.mp-karakter[data-kelas="B"] { --garis-k: #f2684a; } .mp-karakter[data-kelas="A"] { --garis-k: #1f9a6c; } .mp-karakter[data-kelas="A+"] { --garis-k: #e9569f; } .mp-karakter[data-kelas="S"] { --garis-k: #f7a51c; }
.mp-karakter:hover { transform: translateY(-2px); } .mp-karakter[aria-checked="true"] { box-shadow: 0 0 0 3px #f2bd45; }
.mp-karakter .mp-kelas { position: absolute; z-index: 1; left: 6px; top: 6px; min-width: 30px; height: 28px; font-size: 18px; } .mp-karakter .lv { position: absolute; z-index: 1; right: 7px; top: 9px; padding: 1px 7px 2px; border-radius: 8px; background: rgba(6,28,20,.62); color: #fff; font: 700 12px/1.3 "DM Sans", sans-serif; }
.mp-karakter .foto { position: relative; display: block; width: 96%; margin: 14px auto 0; filter: drop-shadow(0 4px 4px rgba(0,0,0,.35)); } .mp-karakter .nama { padding: 3px 5px 0; color: #fff; font-size: 13.5px; font-weight: 600; line-height: 1.15; }
.mp-stat { display: grid; gap: 7px; margin-top: 12px; font-size: 13.5px; line-height: 1.2; } .mp-stat > div { display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: 8px; } .mp-stat dt { font-weight: 600; } .mp-stat dd { display: flex; align-items: center; gap: 8px; } .mp-stat dd > span { display: flex; flex: 1; height: 11px; border-radius: 6px; background: rgba(6,28,20,.28); overflow: hidden; } .mp-stat dd i { background: #f2bd45; } .mp-stat dd u { background: #2db682; } .mp-stat dd b { min-width: 34px; text-align: right; font-weight: 700; }
.mp-bekal { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-top: 6px; } .mp-bekal li { position: relative; display: grid; justify-items: center; padding: 7px 3px 8px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 2px #f7ecd1; font-size: 12px; line-height: 1.15; text-align: center; } .mp-bekal li b { position: absolute; right: 7px; top: 5px; min-width: 20px; border-radius: 10px; background: #0f704b; color: #fff; font: 800 12px/20px "DM Sans", sans-serif; } .mp-bekal li[data-kosong] { opacity: .5; }
.mp-harga { display: inline-block; margin: 3px 0 1px; padding: 2px 12px 4px; border-radius: 11px; background: #e8402c; color: #fff; font: 700 18.9px/1.1 var(--huruf); } .mp-harga[data-lunas] { background: #0f704b; }
.mp-hadiah { display: flex; align-items: center; gap: 7px; width: fit-content; margin-top: 5px; padding: 2px 11px 2px 5px; border-radius: 13px; background: #d3f7e0; font-size: 14px; font-weight: 700; line-height: 1.2; }
.mp-deret { position: relative; display: flex; gap: 7px; margin: 9px -12px 0; padding: 3px 12px 5px; overflow-x: auto; scrollbar-width: none; } .mp-deret::-webkit-scrollbar { display: none; }
.mp-deret button { flex: none; display: grid; justify-items: center; align-content: start; width: 92px; padding: 5px 5px 7px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 2px #f7ecd1; font-size: 12px; line-height: 1.15; text-align: center; } .mp-deret button b { margin: 1px 0; font-size: 12.5px; }
.mp-deret button[aria-checked="true"] { background: #fcf6ea; box-shadow: inset 0 0 0 3px #0f704b; }

/* Pengumuman besar di tengah papan. */
.mp-semarak { --tk: 150px; --tk: min(150px, 34cqh); --w1: #fbcd55; --w2: #fbcd55; --huruf-besar: #083a27; position: absolute; inset: 0; z-index: 25; display: grid; place-items: center; overflow: hidden; background: rgba(6,28,20,.42); animation: mp-muncul .15s ease-out; }
.mp-semarak[data-warna="merah"] { --w1: #f2503a; --w2: #f2503a; --huruf-besar: #fff; } .mp-semarak[data-warna="hijau"] { --w1: #259268; --w2: #259268; --huruf-besar: #fff; }
.mp-semarak .pancar { display: none; }
.mp-semarak .isi { position: relative; display: grid; justify-items: center; width: 100%; margin-top: -8cqh; padding: 0 0 18px; text-align: center; }
.mp-semarak .isi::before { content: ""; position: absolute; inset: calc(var(--tk) * .69) 0 0; background: linear-gradient(var(--w1), var(--w2)); border-block: 0; box-shadow: 0 8px 0 rgba(6,28,20,.35); animation: mp-bentang .32s cubic-bezier(.2,.9,.3,1) both; }
.mp-semarak .isi > * { position: relative; }
.mp-semarak .tokoh > :first-child { width: var(--tk) !important; height: var(--tk) !important; }
.mp-semarak .tokoh { display: flex; align-items: flex-end; height: var(--tk); margin-bottom: -14px; animation: mp-jatuh .5s .08s cubic-bezier(.3,1.5,.5,1) both; } .mp-semarak .benda { width: 92px; height: 92px; margin-left: -14px; }
.mp-semarak .besar { font-family: var(--huruf); font-weight: 700; font-size: clamp(34px, min(9.4cqw, 15cqh), 64px); line-height: 1; letter-spacing: -.045em; color: var(--huruf-besar); animation: mp-hantam .42s .1s cubic-bezier(.2,1.5,.4,1) both; }
.mp-semarak .kecil { max-width: 440px; margin-top: 7px; padding: 0 22px; font-size: 16px; font-weight: 700; line-height: 1.3; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.4); } .mp-semarak[data-warna="emas"] .kecil { color: #083a27; text-shadow: none; }
@keyframes mp-bentang { from { transform: scaleY(0); } }
@keyframes mp-hantam { from { transform: scale(2.3) rotate(-5deg); opacity: 0; } }
@container layar (min-width: 760px) and (min-height: 560px) {
  .mp-panel { width: 258px; } .mp-panel > button { height: 88px; gap: 9px; border-width: 3px; border-radius: 17px; } .mp-panel .foto { width: 80px; border-radius: 13px 0 0 13px; } .mp-panel[data-sudut^="kanan"] .foto { border-radius: 0 13px 13px 0; }
  .mp-panel .isi { padding-right: 32px; } .mp-panel[data-sudut^="kanan"] .isi { padding: 0 1px 0 32px; } .mp-panel .nama { font-size: 15.5px; } .mp-panel .uang i { min-width: 38px; font-size: 13px; } .mp-panel .uang b { font-size: 22px; } .mp-panel .total b { font-size: 16px; } .mp-panel .medali { width: 58px; height: 58px; margin-top: -29px; font-size: 28px; border-width: 4px; } .mp-panel .mp-kelas { min-width: 32px; height: 28px; font-size: 17px; }
  .mp-panel[data-sudut^="kiri"] { left: 18px; } .mp-panel[data-sudut^="kanan"] { right: 18px; } .mp-panel[data-sudut^="kiri"] .medali { right: -26px; } .mp-panel[data-sudut^="kanan"] .medali { left: -26px; } .mp-panel[data-sudut$="atas"] { top: 18px; } .mp-panel[data-sudut$="bawah"] { bottom: 18px; } .mp-awas { width: 30px; height: 30px; font-size: 20px; }
  .mp-sisi.kiri { left: 18px; } .mp-sisi.kanan { right: 18px; } .mp-sisi { gap: 11px; } .mp-bulat { width: 50px; height: 50px; } .mp-zum { width: 50px; } .mp-zum button { height: 48px; }
  .mp-pelat { width: 190px; border-width: 3px; border-radius: 13px; } .mp-pelat p { font-size: 15px; padding: 4px 6px; } .mp-pelat p b { font-size: 20px; } .mp-pelat strong { font-size: 14px; } .mp-pelat[data-musim] { width: 230px; } .mp-pelat button { height: 38px; }
  .mp-lempar { height: 236px; } .mp-lempar > svg { top: 28px; width: 270px; height: 162px; margin-left: -135px; } .mp-tombol-lempar { top: 122px; width: 112px; height: 112px; margin-left: -56px; } .mp-tombol-lempar b { font-size: 20px; } .mp-pihak { top: 150px; height: 46px; min-width: 104px; } .mp-pihak[data-pihak="ganjil"] { left: 50px; } .mp-pihak[data-pihak="genap"] { right: 50px; } .mp-pihak b { font-size: 17px; } .mp-petunjuk { font-size: 15px; } .mp-jawab-antre { top: 64px; } .mp-angka-dadu b { width: 118px; height: 118px; font-size: 62px; border-width: 6px; } .mp-angka-dadu span { font-size: 21px; }
}
.mp-kartu-tokoh { display: flex; align-items: center; gap: 10px; padding: 8px 16px 0 6px; border-radius: 20px; background-color: #0f704b; color: #fff; }
.mp-angka { padding: 9px 13px 10px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 2px #f7ecd1; line-height: 1.25; } .mp-angka dt, .mp-angka dd { font-size: 14px; } .mp-angka dt { font-weight: 700; } .mp-angka .mp-h { font-size: 22px; color: #0f704b; }
/* Panel di tengah papan. lempar: tombol Lempar. pita: kabar yang lewat, tembus pandang. kartu: pilihan pemain. */
.mp-bawah { position: absolute; z-index: 12; left: 50%; width: 344px; max-width: calc(100cqw - 16px); transform: translateX(-50%); }
.mp-bawah[data-mode="lempar"] { bottom: 13cqh; pointer-events: none; } .mp-bawah[data-mode="lempar"] button { pointer-events: auto; }
.mp-bawah[data-mode="kartu"] { top: 56cqh; max-height: calc(100cqh - 24px); overflow-y: auto; padding: 11px 12px 12px; border: 3px solid #f2bd45; border-radius: 17px; background: var(--krem); box-shadow: 0 6px 0 rgba(6,28,20,.35); transform: translate(-50%, -50%); animation: mp-muncul-kartu .22s cubic-bezier(.3,1.4,.5,1); scrollbar-width: none; }
.mp-bawah[data-mode="kartu"][data-kartu] { left: calc(50% + 96px); width: 300px; }
.mp-bawah[data-mode="pita"] { top: 69cqh; width: 560px; padding: 9px 96px 10px; background: linear-gradient(90deg, transparent, rgba(6,28,20,.82) 20%, rgba(6,28,20,.82) 80%, transparent); color: #fff; text-align: center; transform: translate(-50%, -50%); animation: mp-muncul .2s ease-out; pointer-events: none; }
.mp-bawah[data-mode="pita"][data-kartu] { top: auto; bottom: 12px; transform: translateX(-50%); } .mp-bawah[data-guling] { opacity: 0; }
.mp-bawah[data-mode="pita"] .mp-wajah { display: none; } .mp-bawah[data-mode="pita"] h2 { color: #fbd56f; } .mp-bawah[data-mode="pita"] .mp-harga { margin-inline: auto; } .mp-bawah[data-mode="pita"] .mp-hadiah { margin-inline: auto; color: #05271a; }
@keyframes mp-muncul-kartu { from { transform: translate(-50%, -46%) scale(.94); opacity: 0; } }
@container layar (min-width: 760px) and (min-height: 560px) { .mp-bawah { width: 460px; } .mp-bawah[data-mode="kartu"] { padding: 18px 20px 20px; border-radius: 22px; } .mp-bawah[data-mode="kartu"][data-kartu] { left: calc(50% + 130px); width: 410px; } .mp-bawah[data-mode="pita"] { width: 780px; padding: 16px 130px 18px; } .mp-bawah[data-mode="pita"] h2 { font-size: 26px; } .mp-bawah[data-mode="pita"] h2 + div { font-size: 17px; } .mp-bawah[data-mode="pita"][data-kartu] { bottom: 30px; } }
.mp-tingkat { color: #05271a; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 44px; padding: 2px 4px 5px; border-radius: 13px; font-size: 12.5px; font-weight: 600; line-height: 1.15; box-shadow: inset 0 -4px 0 rgba(10,60,42,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 16px; } button.mp-tingkat { flex: 1; min-width: 0; padding: 5px 4px 8px; box-shadow: inset 0 0 0 2px rgba(10,60,42,.12), inset 0 -5px 0 rgba(10,60,42,.16); } button.mp-tingkat:active { transform: translateY(2px); } button.mp-tingkat:disabled { filter: grayscale(.8); opacity: .55; } .mp-tingkat .harga { margin-top: 1px; font-weight: 800; font-size: 13.5px; }
.mp-aksi { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }

/* Lembar di tengah panggung. */
.mp-lembar { position: absolute; inset: 0; z-index: 30; display: grid; place-items: center; padding: max(8px, var(--aman-atas)) max(8px, var(--aman-kanan)) max(8px, var(--aman-bawah)) max(8px, var(--aman-kiri)); background: rgba(6,28,20,.62); color: var(--tinta); animation: mp-muncul .15s ease-out; --tepi: #f7ecd1; }
.mp-lembar > div { --sisi: 16px; --dasar: 14px; width: 100%; max-width: 600px; max-height: calc(100cqh - 16px); overflow-y: auto; overscroll-behavior: contain; padding: 14px var(--sisi) var(--dasar); border-radius: 20px; background: var(--krem); box-shadow: 0 12px 30px rgba(6,28,20,.4); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); scrollbar-width: thin; scrollbar-color: #e5cc8c transparent; }
.mp-lembar[data-jenis="lebar"] > div { max-width: 900px; }
.mp-lembar[data-jenis="soal"] > div { max-width: 940px; padding: 0; overflow: hidden; }
@container layar (min-height: 560px) { .mp-lembar { padding: 20px; } .mp-lembar > div { --sisi: 26px; --dasar: 24px; padding-top: 24px; max-height: calc(100cqh - 40px); } }

/* Tepi layar sedikit digelapkan supaya papannya menonjol. */
.mp-dunia-luar::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 75% 70% at 50% 46%, transparent 55%, rgba(10,60,42,.34)); }
.mp-siap { z-index: 1; }


.mp-peta { display: flex; flex-direction: column; overflow: hidden; border: 3px solid var(--tepi); border-radius: 18px; background: #fff; text-align: center; transition: border-color .12s, transform .12s; }
.mp-peta img { display: block; width: 100%; height: auto; aspect-ratio: 56 / 38; object-fit: cover; }
.mp-peta b { display: grid; place-items: center; flex: 1; width: 100%; padding: 7px 6px 9px; font-size: 17px; line-height: 1.1; }
.mp-peta:hover { border-color: #e5cc8c; }
.mp-peta[aria-checked="true"] { border-color: #0f704b; background: #0f704b; color: #fff; box-shadow: 0 0 0 3px #f2bd45; }

.mp-panggung { display: flex; align-items: flex-end; justify-content: center; gap: 4px; height: 148px; padding: 12px; border-radius: 20px; }
.mp-panggung > span { flex: none; width: min(124px, 31%); aspect-ratio: 1; filter: drop-shadow(0 6px 5px rgba(10,60,42,.28)); }
.mp-sumber { display: flex; width: 100%; align-items: center; gap: 14px; padding: 14px 16px 16px 12px; border-radius: 20px; background: #fff; text-align: left; box-shadow: inset 0 0 0 2px #f7ecd1, inset 0 -5px 0 #f7ecd1; transition: transform .08s, box-shadow .12s; }
.mp-sumber:hover { box-shadow: inset 0 0 0 3px #0f704b, inset 0 -5px 0 #0f704b; } .mp-sumber:active { transform: translateY(2px); }
.mp-sumber b { font-family: var(--huruf); font-weight: 700; font-size: 20px; line-height: 1.1; } .mp-sumber i { padding: 2px 9px 3px; border-radius: 9px; background: #d8f2c2; color: #083a27; font: 700 13px/1.25 "DM Sans", sans-serif; }
.mp-isian { width: 100%; min-height: 46px; padding: 8px 14px; border: 2px solid var(--tepi); border-radius: 14px; background: #fff; color: var(--tinta); font-size: 16px; } .mp-isian:focus { border-color: #0f704b; outline: none; }
.mp-syahadah { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 1130; border-radius: 12px; background: #fcf8ef; box-shadow: 0 6px 18px rgba(10,60,42,.22); }
.mp-kepala-lobi { position: sticky; top: calc(-1 * var(--atas, 14px)); z-index: 3; display: flex; align-items: center; gap: 14px; margin: -14px calc(-1 * var(--sisi)) 10px; padding: 11px var(--sisi) 9px; background: linear-gradient(var(--krem) 84%, transparent); } .mp-kepala-lobi h2 { flex: 1; } .mp-kepala-lobi .mp-btn { min-height: 44px; }
.mp-kaki { position: sticky; bottom: calc(-1 * var(--dasar)); z-index: 2; display: flex; justify-content: flex-end; margin: 12px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 10px var(--sisi) var(--dasar); background: linear-gradient(transparent, var(--krem) 12px); } .mp-kaki .mp-btn { min-width: 170px; }
.mp-aturan-kaki { position: sticky; bottom: calc(-1 * var(--dasar)); z-index: 2; margin: 4px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 12px var(--sisi) var(--dasar); background: var(--krem); box-shadow: 0 40px 0 var(--krem); }
.mp-aturan { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 0 20px; } .mp-aturan-kaki { grid-column: 1 / -1; }
.mp-aturan .mp-panggung { position: sticky; top: 0; flex-direction: column; align-items: center; height: min(330px, calc(100cqh - 118px)); } .mp-aturan .mp-panggung > span { width: min(116px, 21cqh); }
.mp-pilih-karakter { display: grid; grid-template-columns: 1.2fr 1fr; align-items: start; gap: 14px; }
.mp-aturan-isi { min-height: min(330px, calc(100cqh - 118px)); padding-top: 2px; font-size: 16px; line-height: 1.5; }
.mp-tabel { width: 100%; border-collapse: separate; border-spacing: 0 4px; font-size: 15px; }
.mp-tabel caption { padding-bottom: 4px; text-align: left; font-weight: 700; }
.mp-tabel th, .mp-tabel td { padding: 7px 12px; background: #fcf7eb; text-align: left; line-height: 1.25; }
.mp-tabel th { border-radius: 10px 0 0 10px; font-weight: 500; } .mp-tabel td { border-radius: 0 10px 10px 0; font-weight: 700; text-align: right; white-space: nowrap; }

.mp-kartu-ruang { position: absolute; left: 0; right: 0; z-index: 11; display: grid; place-items: center; pointer-events: none; perspective: 900px; container-type: size; animation: mp-muncul .25s ease-out; }
.mp-balik { --t: 250px; --t: clamp(150px, min(100cqh - 12px, 78cqw), 320px); position: relative; height: var(--t); aspect-ratio: 3 / 4; font-size: calc(var(--t) / 19); transform-style: preserve-3d; animation: mp-balik .85s cubic-bezier(.3,.9,.3,1.12) both; }
.mp-muka { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; border: .45em solid #fff; border-radius: 1.5em; background: #fff; color: var(--tinta); text-align: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 1em 2em rgba(10,60,42,.4); overflow: hidden; }
.mp-muka.belakang { justify-content: center; border-color: #f2bd45; background: #0f704b ${khatam('rgba(255,195,34,.34)', 1.8, 44)} 50% 50%; transform: rotateY(180deg); }
.mp-muka .judul { width: 100%; padding: .3em 0 .4em; border-radius: .9em; color: #fff; font-family: var(--huruf); font-weight: 700; font-size: 1.45em; line-height: 1; }
.mp-muka .gambar { height: 42%; aspect-ratio: 1; margin-top: .4em; background-repeat: no-repeat; }
.mp-muka .teks { flex: 1; display: grid; place-items: center; padding: 0 .5em; font-weight: 600; line-height: 1.25; }
.mp-muka .jumlah { margin: .3em 0 .5em; padding: .22em .9em .3em; border-radius: 2em; background: #d3f7e0; color: #085c3d; font-family: var(--huruf); font-weight: 700; font-size: 1.55em; line-height: 1; }

.mp-piala { width: 92px; height: 92px; margin-bottom: -6px; background-repeat: no-repeat; filter: drop-shadow(0 8px 6px rgba(6,28,20,.35)); animation: mp-jatuh .8s .25s cubic-bezier(.3,1.5,.5,1) both; }
.mp-sinar { position: absolute; left: 50%; top: 46%; width: 900px; height: 900px; margin: -450px 0 0 -450px; background: repeating-conic-gradient(rgba(255,255,255,.17) 0 9deg, transparent 9deg 22.5deg); -webkit-mask: radial-gradient(circle, #000 12%, transparent 58%); mask: radial-gradient(circle, #000 12%, transparent 58%); animation: mp-putar 60s linear infinite; }
.mp-loncat { animation: mp-loncat .5s cubic-bezier(.3,1.6,.5,1) both; }
.mp-denyut { animation: mp-denyut .5s cubic-bezier(.3,1.6,.5,1); }
.mp-acara-bar i { transition: width .7s cubic-bezier(.3,1.2,.5,1); }
@keyframes mp-napas { 50% { transform: scale(1.035); } }
@keyframes mp-denyut { 35% { transform: scale(1.3) rotate(-8deg); } }
@keyframes mp-sorak { 40% { transform: scale(1.1); } }
@keyframes mp-balik { 0% { transform: translateY(26px) scale(.55) rotateY(180deg); } 32% { transform: translateY(0) scale(1.02) rotateY(180deg); } 100% { transform: none; } }
@keyframes mp-jatuh { from { transform: translateY(-70px) scale(.6); opacity: 0; } }
@keyframes mp-putar { to { transform: rotate(360deg); } }
@keyframes mp-loncat { from { transform: translateY(26px) scale(.7); opacity: 0; } }
@keyframes mp-muncul { from { opacity: 0; } }
@keyframes mp-naik { from { transform: translateY(24px); opacity: 0; } }
@keyframes mp-jalan { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
/* ── Lembar soal: soal di kiri, pilihan di kanan ── */
.mp-soal { display: grid; grid-template: auto minmax(0, 1fr) / 1fr 1.06fr; height: min(calc(100cqh - 22px), 580px); }
.mp-soal header { grid-column: 1 / -1; display: flex; align-items: center; gap: 11px; padding: 7px 16px 8px 10px; background: #0f704b ${khatam('rgba(255,195,34,.16)', 1.6, 44)}; color: #fff; transition: background-color .2s; }
.mp-soal[data-hasil="benar"] header { background-color: #0b8a55; } .mp-soal[data-hasil="salah"] header { background-color: #b8321f; }
.mp-soal .mp-wajah { width: 42px; height: 42px; box-shadow: 0 0 0 2.5px #f2bd45; }
.mp-soal .kabar { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12px; line-height: 1.2; } .mp-soal .kabar b { font: 700 18.1px/1.15 var(--huruf); color: #fbd56f; } .mp-soal .kabar span { font-size: 14px; font-weight: 600; } .mp-soal[data-hasil] .kabar b { color: #fff; }
.mp-soal .bintang { flex: none; display: flex; gap: 3px; } .mp-soal .bintang i { width: 21px; height: 21px; background: rgba(6,28,20,.45); clip-path: polygon(50% 2%, 63% 34%, 98% 37%, 71% 59%, 80% 94%, 50% 75%, 20% 94%, 29% 59%, 2% 37%, 37% 34%); } .mp-soal .bintang i[data-isi] { background: #ffc93c; }
.mp-soal .tanya { display: flex; flex-direction: column; min-height: 0; border-right: 2px solid #f7ecd1; }
.mp-soal .gulung { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px 18px 12px; outline-offset: -4px; scrollbar-width: thin; scrollbar-color: #e5cc8c transparent; }
.mp-soal h2 { font-size: 18px; font-weight: 700; line-height: 1.42; text-wrap: pretty; } .mp-soal .arti { margin-top: 7px; color: #5d6d65; font-size: 14.5px; line-height: 1.42; } .mp-soal[data-hasil] h2 { font-size: 16px; }
.mp-arab { display: block; font-size: 19px; font-weight: 600; line-height: 1.8; text-align: right; text-wrap: pretty; } .mp-arab[data-besar] { font-size: 24px; line-height: 1.75; } .mp-soal[data-hasil] h2 .mp-arab { font-size: 19px; }
.mp-soal .petunjuk { margin-top: 12px; padding: 10px 13px; border-radius: 13px; background: #ffedb3; font-size: 14.5px; line-height: 1.45; }
.mp-soal .bahas { margin-top: 13px; padding-top: 12px; border-top: 2px solid #f7ecd1; font-size: 15px; line-height: 1.55; } .mp-soal .bahas:first-child { margin-top: 0; padding-top: 0; border-top: 0; } .mp-soal .bahas.ujian:first-child { padding-top: 11px; } .mp-soal .bahas h3 { margin-bottom: 2px; color: #0f704b; font-size: 14px; font-weight: 800; }
.mp-soal .bahas.ujian { padding: 11px 14px 12px; border: 0; border-radius: 14px; background: #faf3e3; } .mp-soal .bahas b { font-weight: 700; }
.mp-soal footer { display: flex; flex-wrap: wrap; gap: 8px; padding: 9px 14px 12px; } .mp-soal footer:empty { display: none; } .mp-soal footer .mp-btn { min-height: 46px; } .mp-soal footer .mp-btn.kecil { padding: 4px 12px 8px; }
.mp-soal .jawab { display: grid; grid-auto-rows: minmax(min-content, 1fr); gap: 7px; min-height: 0; overflow-y: auto; padding: 9px 13px 10px; background: #fbf5e6; }
.mp-soal .jawab button { display: flex; align-items: center; gap: 11px; min-height: 46px; padding: 3px 12px 7px; border-radius: 15px; background: #fff; color: #05271a; text-align: start; box-shadow: inset 0 0 0 2px #f5e6c3, inset 0 -4px 0 #f5e6c3; transition: transform .08s, box-shadow .12s; }
.mp-soal .jawab button:not(:disabled):hover { box-shadow: inset 0 0 0 2px #0f704b, inset 0 -4px 0 #0f704b; } .mp-soal .jawab button:not(:disabled):active { transform: translateY(2px); }
.mp-soal .huruf { flex: none; display: grid; place-items: center; width: 33px; height: 33px; border-radius: 50%; background: #0f704b; color: #fff; font: 700 13.8px/1 var(--huruf), "Noto Naskh Arabic", serif; }
.mp-soal .isi { flex: 1; min-width: 0; font-size: 16px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; } .mp-soal .isi .mp-arab { font-size: 19px; line-height: 1.5; } .mp-soal .isi small { display: block; color: #5d6d65; font-size: 13.5px; font-weight: 500; line-height: 1.3; } .mp-soal [dir="rtl"] .isi small { text-align: right; }
.mp-soal .huruf svg { width: 60%; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.mp-soal .jawab button[data-kunci] { background: #d3f7e0; box-shadow: inset 0 0 0 2.5px #0b8a55, inset 0 -4px 0 #0b8a55; } .mp-soal .jawab button[data-kunci] .huruf { background: #0b8a55; }
.mp-soal .jawab button[data-salah] { background: #fbdcd5; box-shadow: inset 0 0 0 2.5px #b8321f, inset 0 -4px 0 #b8321f; } .mp-soal .jawab button[data-salah] .huruf { background: #b8321f; }
.mp-soal .jawab button[data-mati] { opacity: .32; } .mp-soal[data-hasil] .jawab button:not([data-kunci]):not([data-salah]) { opacity: .6; }
@container layar (min-height: 560px) {
  .mp-soal header { padding: 12px 22px 13px 16px; } .mp-soal .mp-wajah { width: 52px; height: 52px; } .mp-soal .kabar b { font-size: 26px; } .mp-soal .kabar span { font-size: 16px; } .mp-soal .bintang i { width: 27px; height: 27px; }
  .mp-soal .gulung { padding: 22px 26px; } .mp-soal h2 { font-size: 21px; } .mp-arab[data-besar] { font-size: 30px; } .mp-soal[data-hasil] h2 { font-size: 18px; } .mp-soal[data-hasil] h2 .mp-arab { font-size: 22px; } .mp-soal .bahas .mp-arab { font-size: 21px; } .mp-soal .arti { font-size: 16px; } .mp-soal .bahas { font-size: 16px; }
  .mp-soal .jawab { gap: 12px; padding: 20px; } .mp-soal .jawab button { min-height: 64px; padding: 9px 16px 13px; } .mp-soal .huruf { width: 40px; height: 40px; font-size: 19px; } .mp-soal .isi { font-size: 18px; } .mp-soal .isi .mp-arab { font-size: 23px; } .mp-soal .isi small { font-size: 15px; } .mp-soal footer { padding: 12px 22px 20px; }
}

/* ── HP yang dimiringkan ── */
@container layar (max-height: 559.9px) {
  .mp-bulat { width: 38px; height: 38px; font-size: 15px; } .mp-bulat > span:not(.garis) { width: 26px; height: 26px; } .mp-bulat .garis i { width: 16px; height: 3px; } .mp-zum { width: 38px; } .mp-zum button { height: 37px; }
  .mp-bawah .mp-btn { min-height: 44px; padding: 6px 12px 9px; font-size: 16px; } .mp-wajah-besar { width: 40px; height: 40px; }
  .mp-lempar { height: 176px; } .mp-lempar > svg { top: 18px; } .mp-tombol-lempar { top: 80px; width: 94px; height: 94px; margin-left: -47px; } .mp-tombol-lempar b { font-size: 17px; } .mp-pihak { top: 122px; height: 40px; } .mp-pihak[data-pihak="ganjil"] { left: 22px; } .mp-pihak[data-pihak="genap"] { right: 22px; } .mp-jawab-antre { top: 34px; }
  .mp-soal .isi .mp-arab { font-size: 17.5px; } .mp-soal .isi small { font-size: 13px; }
  .mp-ucap { max-width: 150px; }
  .mp-karakter { padding-bottom: 5px; } .mp-karakter .foto { width: min(96%, 21cqh); margin-top: 8px; } .mp-karakter .nama { font-size: 12.5px; } .mp-lembar .mp-stat { gap: 3px; margin-top: 8px; } .mp-lembar .mp-kartu { padding: 11px 13px; }
}

/* ── Lobi, perkenalan, dan juara ── */
.mp-lobi { position: absolute; inset: 0; overflow: hidden; color: #fff; user-select: none; -webkit-user-select: none; }
.mp-skala { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.mp-latar { --l1: #0f5a3e; --l2: #45a87c; --d1: #e9c46a; --d2: #f8efda; position: absolute; inset: 0; overflow: hidden; background: linear-gradient(var(--l1), var(--l2) 66%); }
.mp-latar[data-latar="malam"] { --l1: #0a2419; --l2: #166347; --d1: #a8843f; --d2: #cdb27a; } .mp-latar[data-latar="gurun"] { --l1: #166347; --l2: #e9b45a; --d1: #e9c46a; --d2: #f8efda; } .mp-latar[data-latar="iskandariyah"] { --l1: #125a5a; --l2: #4fb0a4; --d1: #e2cf96; --d2: #f8f3e4; }
.mp-latar .mp-sinar { display: none; }
.mp-latar .deret { position: absolute; left: -3%; right: -3%; bottom: 30%; display: flex; align-items: flex-end; justify-content: space-between; } .mp-latar .deret span { flex: none; width: 27cqh; height: 27cqh; margin: 0 -2.4cqh; background-repeat: no-repeat; } .mp-latar .deret [data-n="tower"], .mp-latar .deret [data-n="mercusuar"], .mp-latar .deret [data-n="gunung"], .mp-latar .deret [data-n="piramida"], .mp-latar .deret [data-n="azhar"] { width: 36cqh; height: 36cqh; } .mp-latar .deret [data-n="kurma"] { width: 19cqh; height: 19cqh; }
.mp-latar[data-latar="malam"] .deret { filter: brightness(.74); }
.mp-latar .lantai { position: absolute; left: 0; right: 0; bottom: 0; height: 37%; background: var(--d2); clip-path: polygon(0 22%, 100% 0, 100% 100%, 0 100%); } .mp-latar .lantai::after { content: ""; position: absolute; inset: 0; background: var(--d1); clip-path: polygon(0 74%, 100% 34%, 100% 100%, 0 100%); }
.mp-latar::before { content: ""; position: absolute; inset: 0; background: ${HIAS}; }

.mp-lobi .mp-bulat { width: 44px; height: 44px; } .mp-lobi .mp-bulat > span { width: 29px; height: 29px; } .mp-lobi .mp-bulat svg { width: 23px; fill: none; stroke: #0f704b; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; } .mp-lobi .mp-bulat > b { font: 700 22px/1 var(--huruf); }
.mp-lobi .foto { position: relative; flex: none; display: grid; place-items: end center; overflow: hidden; background: linear-gradient(#faf1de, #e1c47a); }
.mp-lobi .batang { display: block; height: 7px; border-radius: 4px; background: #e9dcb8; overflow: hidden; } .mp-lobi .batang i { display: block; height: 100%; border-radius: 4px; background: #2db682; }
.mp-mulai { display: grid; place-content: center; justify-items: center; width: 100%; min-width: 0; height: 56px; padding: 0 8px 6px; border-radius: 17px; background: #fbcd55; color: #083a27; box-shadow: inset 0 -7px 0 #c98d24, 0 5px 0 rgba(6,28,20,.4); animation: mp-napas 1.8s ease-in-out infinite; } .mp-mulai b { font: 700 25px/1 var(--huruf); white-space: nowrap; } .mp-mulai:active { filter: brightness(.94); }

/* Rumah: tombol di kiri, kartu pelajar dan Masuk, catatan main di tengah, tombol kecil di kanan, angka di bawah. */
.mp-rumah { display: grid; grid-template: "menu kartu catatan sisi" minmax(0, 1fr) "bawah bawah bawah bawah" 34px / 72px 186px minmax(0, 1fr) 46px; gap: 10px 13px; padding: calc(10px + var(--aman-atas)) calc(12px + var(--aman-kanan)) 0 calc(12px + var(--aman-kiri)); }
.mp-rumah nav { grid-area: menu; display: grid; grid-auto-rows: minmax(0, 72px); align-content: space-between; } .mp-rumah nav button { position: relative; display: grid; justify-items: center; align-content: center; gap: 2px; padding: 3px 2px 7px; border-radius: 16px; background: var(--krem); color: #083a27; box-shadow: inset 0 -5px 0 #f0ddaf, 0 4px 0 rgba(6,28,20,.35); transition: transform .08s; } .mp-rumah nav button:active { transform: translateY(2px); } .mp-rumah nav button > span { width: 38px; height: 38px; } .mp-rumah nav b { font: 700 11.5px/1.1 var(--huruf); }
.mp-rumah nav i { position: absolute; right: -5px; top: -5px; display: grid; place-items: center; width: 23px; height: 23px; border: 2.5px solid #fff; border-radius: 50%; background: #d8432f; color: #fff; font: 700 12.9px/1 var(--huruf); }
.kartu-pelajar { grid-area: kartu; position: relative; display: flex; flex-direction: column; gap: 9px; min-height: 0; } .kartu-pelajar::before { content: ""; position: absolute; left: 50%; top: -30px; width: 26px; height: 40px; margin-left: -13px; background: #0a3d2b; box-shadow: inset 5px 0 0 #166347; }
.mp-idku { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; width: 100%; overflow: hidden; border: 4px solid #fffaf0; border-radius: 20px; background: ${khatam('rgba(255,255,255,.13)', 1.6, 40)} 50% 0, linear-gradient(rgba(6,28,20,.05), rgba(6,28,20,.4)), var(--w); color: #fff; box-shadow: 0 5px 0 rgba(6,28,20,.4); }
.mp-idku .kepala { display: flex; align-items: center; gap: 6px; padding: 6px 8px; background: rgba(6,28,20,.62); } .mp-idku .kepala > b:not(.mp-kelas) { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; font: 700 14px/1.15 var(--huruf); } .mp-idku .kepala i { flex: none; color: #fbd56f; font: 700 12.5px/1 var(--huruf); }
.mp-idku .badan { flex: 1; min-height: 0; display: grid; place-items: end center; animation: mp-loncat .4s cubic-bezier(.3,1.5,.5,1) both; } .mp-idku .badan > span { height: 100% !important; width: auto !important; max-width: 100%; }
.mp-idku .nama { display: flex; align-items: center; gap: 7px; padding: 5px 9px 6px 7px; background: #fdfaf2; color: #083a27; text-align: left; } .mp-idku .nama > span:last-child { min-width: 0; } .mp-idku .nama b, .mp-idku .nama small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .mp-idku .nama b { font: 700 14.5px/1.15 var(--huruf); } .mp-idku .nama small { font-size: 11.5px; font-weight: 600; line-height: 1.2; color: #4a5f55; }
.papan-catatan { grid-area: catatan; display: flex; flex-direction: column; gap: 6px; min-height: 0; } .papan-catatan .merek { display: flex; align-items: center; justify-content: center; gap: 6px; height: 32px; font: 700 21px/1 var(--huruf); letter-spacing: -.03em; } .papan-catatan .merek b { color: #fbcd55; }
.papan-catatan .bingkai { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border: 4px solid #0a3d2b; border-radius: 18px; background: #fdfaf2; color: #083a27; box-shadow: 0 0 0 2px #e1c47a, 0 6px 0 rgba(6,28,20,.35); }
.papan-catatan .tab { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 0 4px 4px; background: #0a3d2b; } .papan-catatan .tab button { height: 34px; border-radius: 11px; color: #cfe6d9; font: 700 13.5px/1 var(--huruf); } .papan-catatan .tab button[aria-selected="true"] { background: #fbcd55; color: #083a27; }
.papan-catatan .isi { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-evenly; gap: 3px; padding: 5px 8px; overflow: hidden; } .papan-catatan .baris { display: flex; align-items: center; gap: 9px; flex: 0 1 42px; min-height: 0; padding: 0 10px 0 7px; border-radius: 11px; background: #f7ecd1; } .papan-catatan .aku { background: #0f704b; color: #fff; } .papan-catatan .aku .foto { width: 34px; height: 34px; border-radius: 9px; } .papan-catatan .aku > b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 15px/1.1 var(--huruf); } .papan-catatan .nilai { display: flex; align-items: center; gap: 5px; } .papan-catatan .nilai b { font: 700 16px/1 var(--huruf); color: #fbd56f; }
.papan-catatan .isi:has([data-riwayat]) { justify-content: flex-start; gap: 6px; } .papan-catatan .ikon { flex: none; width: 31px; height: 31px; } .papan-catatan .baris .nama { flex: 1; min-width: 0; display: grid; gap: 3px; } .papan-catatan .baris .nama b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; line-height: 1.15; } .papan-catatan .baris .nama small { font-size: 11.5px; font-weight: 600; line-height: 1; color: #4a5f55; } .papan-catatan .hitung { flex: none; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.papan-catatan .urutan { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #35556b; color: #fff; font: 700 15px/1 var(--huruf); } .papan-catatan .urutan[data-n="1"] { background: #d8432f; } .papan-catatan .urutan[data-n="2"] { background: #2f7fc6; } .papan-catatan .kosong { margin: auto; max-width: 250px; font-size: 14px; font-weight: 600; line-height: 1.4; text-align: center; color: #4a5f55; }
.mp-bintang { flex: none; display: flex; } .mp-bintang svg { width: 18px; fill: #dccb9d; } .mp-bintang [data-nyala] { fill: #e9a21f; }
.papan-catatan .kaki { display: flex; align-items: center; gap: 12px; padding: 5px 7px 6px 12px; background: #ecd9a5; font-size: 13px; font-weight: 700; line-height: 1.2; } .papan-catatan .kaki > span { flex: 1; min-width: 0; display: grid; gap: 4px; } .papan-catatan .kaki .batang { background: #fffaf0; } .papan-catatan .kaki button { flex: none; height: 36px; padding: 0 15px 3px; border-radius: 11px; background: #0f704b; color: #fff; font: 700 13.5px/1 var(--huruf); box-shadow: inset 0 -4px 0 #0b5136; } .papan-catatan .kaki button:disabled { background: #d8c48c; color: #4d4526; box-shadow: none; }
.mp-rumah aside { grid-area: sisi; display: flex; flex-direction: column; gap: 9px; }
.mp-rumah footer { grid-area: bawah; display: flex; align-items: center; justify-content: space-around; gap: 10px; margin: 0 calc(-12px - var(--aman-kanan)) 0 calc(-12px - var(--aman-kiri)); padding: 0 12px var(--aman-bawah); background: #083a27; font-size: 12.5px; font-weight: 600; } .mp-rumah footer > span { display: flex; align-items: center; gap: 6px; white-space: nowrap; } .mp-rumah footer > span > span { width: 25px; height: 25px; } .mp-rumah footer b { font: 700 15px/1 var(--huruf); color: #fbd56f; }

/* Pilih map dan mode main. */
.mp-lobi[data-tahap="pilih"] .mp-latar::before, .mp-jumpa .mp-latar::before, .mp-juara .mp-latar::before { content: none; }
.mp-pilih-mode { display: grid; grid-template: "judul judul" 44px "korsel mode" minmax(0, 1fr) / minmax(0, 1fr) 268px; gap: 8px 18px; padding: calc(10px + var(--aman-atas)) calc(14px + var(--aman-kanan)) calc(16px + var(--aman-bawah)) calc(14px + var(--aman-kiri)); }
.mp-pilih-mode > header { grid-area: judul; display: flex; align-items: center; } .mp-pilih-mode h2 { flex: 1; text-align: center; font: 700 26px/1 var(--huruf); letter-spacing: -.03em; }
.korsel { grid-area: korsel; position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto; justify-items: center; gap: 9px; min-height: 0; } .korsel > img { position: absolute; top: 14%; width: 42%; height: 50%; object-fit: cover; border: 3px solid #fffaf0; border-radius: 16px; filter: brightness(.55); } .korsel > img[data-sisi="-1"] { left: 0; } .korsel > img[data-sisi="1"] { right: 0; }
.korsel .kini { position: relative; width: 70%; min-height: 0; overflow: hidden; border: 4px solid #fbcd55; border-radius: 20px; box-shadow: 0 7px 0 rgba(6,28,20,.4); animation: mp-loncat .3s cubic-bezier(.3,1.4,.5,1) both; } .korsel .kini img { width: 100%; height: 100%; object-fit: cover; } .korsel .kini b { position: absolute; inset: auto 0 0; padding: 7px 10px 9px; background: rgba(8,58,39,.9); text-align: center; font: 700 18px/1.1 var(--huruf); }
.korsel p { max-width: 400px; padding: 5px 14px 6px; border-radius: 13px; background: rgba(6,28,20,.8); font-size: 13px; font-weight: 600; line-height: 1.35; text-align: center; text-wrap: balance; }
.mp-panah { position: absolute; z-index: 2; right: 0; top: 30%; display: grid; place-items: center; width: 46px; height: 54px; border-radius: 15px; background: #fffaf0; box-shadow: inset 0 -5px 0 #f0ddaf, 0 4px 0 rgba(6,28,20,.35); } .mp-panah[data-kiri] { right: auto; left: 0; } .mp-panah svg { width: 25px; fill: none; stroke: #0f704b; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; } .mp-panah:active { transform: scale(.94); }
.mp-pilih-mode .mode { grid-area: mode; display: grid; grid-template-rows: 1fr 1fr; gap: 14px; min-height: 0; } .mp-pilih-mode .mode button { display: flex; align-items: center; gap: 12px; padding: 8px 14px 14px; border: 4px solid #fffaf0; border-radius: 20px; background: #e07a2f; text-align: left; box-shadow: inset 0 -8px 0 rgba(6,28,20,.2), 0 6px 0 rgba(6,28,20,.4); transition: transform .08s; } .mp-pilih-mode .mode button:active { transform: translateY(3px); } .mp-pilih-mode .mode [data-mode="teman"] { background: #0f8a5a; }
.mp-pilih-mode .mode .gambar { flex: none; display: flex; width: 78px; } .mp-pilih-mode .mode .gambar > span { flex: none; width: 78px; height: 78px; } .mp-pilih-mode .mode .gambar > .mp-muka-foto { width: 52px; height: 52px; } .mp-pilih-mode .mode .gambar > .mp-muka-foto + .mp-muka-foto { margin: 22px 0 0 -26px; } .mp-pilih-mode .mode b { display: block; font: 700 19px/1.1 var(--huruf); text-shadow: 0 1px 1px rgba(6,28,20,.45); } .mp-pilih-mode .mode small { display: block; margin-top: 5px; font-size: 13px; font-weight: 700; line-height: 1.25; text-shadow: 0 1px 1px rgba(6,28,20,.55); }

/* Ruang persiapan. */
.mp-kamar { display: grid; grid-template: "judul judul" 48px "bawaan peserta" minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr); padding: calc(10px + var(--aman-atas)) calc(22px + var(--aman-kanan)) calc(14px + var(--aman-bawah)) calc(22px + var(--aman-kiri)); color: #083a27; }
.mp-kamar > header { grid-area: judul; display: flex; align-items: center; gap: 12px; padding: 0 6px; border-radius: 18px 18px 0 0; background: #0f704b; color: #fff; } .mp-kamar > header .mp-bulat { width: 38px; height: 38px; } .mp-kamar h2 { font: 700 20px/1 var(--huruf); } .mp-kamar > header > span { flex: 1; color: #fbd56f; font-size: 14px; font-weight: 700; }
.mp-kamar > section { display: flex; flex-direction: column; min-height: 0; padding: 10px 14px 12px; background: #fdfaf2; } .mp-kamar .bawaan { grid-area: bawaan; gap: 7px; border-radius: 0 0 0 18px; } .mp-kamar .peserta { grid-area: peserta; gap: 8px; border-radius: 0 0 18px 0; background: #f1e1b6; }
.mp-kamar h3 { font: 700 15px/1.1 var(--huruf); } .mp-kamar .barang { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; } .mp-kamar .barang button { position: relative; display: grid; justify-items: center; gap: 1px; padding: 5px 2px 6px; border-radius: 13px; background: #f7ecd1; } .mp-kamar .barang button > span { width: 40px; height: 40px; } .mp-kamar .barang b { font-size: 12px; line-height: 1.15; } .mp-kamar .barang [aria-checked="true"] { background: #fff; box-shadow: 0 0 0 3px #0f704b; } .mp-kamar .barang [aria-checked="true"]::after { content: "✓"; position: absolute; right: -5px; top: -6px; display: grid; place-items: center; width: 21px; height: 21px; border-radius: 50%; background: #0f704b; color: #fff; font: 800 13px/1 "DM Sans", sans-serif; }
.mp-kamar .ket { font-size: 13px; font-weight: 600; line-height: 1.3; color: #40564b; }
.mp-kamar .dipakai { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; gap: 11px; padding: 7px 10px 7px 8px; border-radius: 15px; background: #0a3d2b; color: #fff; text-align: left; } .mp-kamar .dipakai .foto { width: 72px; height: 72px; border-radius: 13px; } .mp-kamar .dipakai .mp-kelas { position: absolute; left: 3px; top: 3px; } .mp-kamar .dipakai .data { flex: 1; min-width: 0; } .mp-kamar .dipakai .data > b { font: 700 14.5px/1.1 var(--huruf); color: #fbd56f; } .mp-kamar .dipakai > i { position: absolute; right: 10px; top: 7px; font: 700 12px/1.2 "DM Sans", sans-serif; text-decoration: underline; text-underline-offset: 2px; }
.mp-kamar .mp-stat { grid-template-columns: 1fr; gap: 1px; margin-top: 4px; font-size: 11px; line-height: 1.12; } .mp-kamar .mp-stat > div { grid-template-columns: 96px 1fr; gap: 6px; } .mp-kamar .mp-stat dd > span { height: 6px; background: rgba(255,255,255,.22); } .mp-kamar .mp-stat dd b { min-width: 27px; }
.mp-kamar .slot { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; } .mp-kamar .slot > * { display: grid; justify-items: center; align-content: center; gap: 4px; height: 92px; padding: 5px 3px; border-radius: 14px; background: rgba(8,58,39,.13); color: #083a27; } .mp-kamar .slot > [data-isi] { background: linear-gradient(rgba(6,28,20,.3), rgba(6,28,20,.3)), var(--w, #35735a); color: #fff; box-shadow: 0 3px 0 rgba(6,28,20,.3); } .mp-kamar .slot b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 1.15; } .mp-kamar .slot .foto { width: 52px; height: 52px; border-radius: 12px; } .mp-kamar .slot button .foto { place-items: center; background: #fdfaf2; } .mp-kamar .slot button .foto > span { width: 40px; height: 40px; } .mp-kamar .tambah { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #fdfaf2; color: #0f704b; font: 700 27px/1 var(--huruf); }
.mp-kamar .mp-ruas { font-size: 14px; } .mp-kamar .mp-ruas > div { background: #fdfaf2; } .mp-kamar .mp-ruas button { min-width: 52px; height: 34px; font-size: 14px; } .mp-kamar .mp-materi-lobi { margin: 0; padding: 4px 10px 5px 6px; box-shadow: none; } .mp-kamar .mp-materi-lobi b { font-size: 14px; } .mp-kamar .mp-materi-lobi i { font-size: 11.5px; } .mp-kamar .mp-mulai { margin-top: auto; flex: none; height: 54px; } .mp-kamar .catatan { margin: -2px 0 -4px; font-size: 11.5px; font-weight: 600; line-height: 1.2; text-align: center; color: #40564b; }
.mp-ruas { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; font-weight: 700; } .mp-ruas > div { display: flex; gap: 2px; padding: 2px; border-radius: 11px; background: #f7ecd1; } .mp-ruas button { min-width: 37px; height: 28px; padding: 0 8px; border-radius: 9px; font-size: 12.5px; font-weight: 700; } .mp-ruas button[aria-pressed="true"] { background: #0f704b; color: #fff; } .mp-lembar .mp-ruas button { height: 36px; padding: 0 16px; font-size: 14px; }
.mp-materi-lobi { display: flex; align-items: center; gap: 7px; margin: 1px 0 0 -4px; padding: 3px 8px 4px 4px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 2px #f7ecd1; text-align: left; line-height: 1.15; } .mp-materi-lobi > span:last-child { display: grid; min-width: 0; } .mp-materi-lobi i { font: 600 11px/1.2 "DM Sans", sans-serif; color: #5d6d65; } .mp-materi-lobi b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }

.mp-jumpa { width: 100%; text-align: center; } .mp-jumpa-isi { display: flex; flex-direction: column; align-items: center; justify-content: center; } .mp-jumpa::after { content: none; }
.mp-jumpa .judul { font: 700 36.1px/1 var(--huruf); color: #fbcd55; } .mp-jumpa .tip { margin-top: 12px; } .mp-jumpa .sub { margin-top: 5px; padding: 3px 13px 4px; border-radius: 12px; background: rgba(6,28,20,.78); font-size: 14px; font-weight: 600; line-height: 1.3; }
.mp-jumpa .deret { display: flex; justify-content: center; gap: 12px; margin: 13px 0 14px; } .mp-jumpa .mp-latar .deret { margin: 0; gap: 0; justify-content: space-between; }
.mp-jumpa .lawan { width: 138px; padding: 6px 6px 9px; border: 3px solid #fff; border-radius: 20px; background: linear-gradient(rgba(6,28,20,.28), rgba(6,28,20,.28)), var(--w); box-shadow: 0 5px 0 rgba(6,28,20,.4); font-size: 12px; font-weight: 700; line-height: 1.25; text-shadow: 0 1px 1px rgba(6,28,20,.7); animation: mp-jatuh .5s cubic-bezier(.3,1.5,.5,1) both; } .mp-jumpa .lawan > b, .mp-jumpa .lawan > span:last-child { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .mp-jumpa .lawan > b { font: 700 16.3px/1.15 var(--huruf); color: #fff; } .mp-jumpa .foto { position: relative; display: block; } .mp-jumpa .foto .mp-kelas { position: absolute; left: 0; top: 0; min-width: 32px; height: 29px; font-size: 19px; }
.mp-jumpa .muat { width: 260px; height: 14px; padding: 3px; border-radius: 8px; background: #083a27; box-shadow: 0 0 0 2px #fff; } .mp-jumpa .muat i { display: block; height: 100%; border-radius: 5px; background: #fbcd55; transform-origin: 0 0; animation: mp-isi 2.6s ease-out both; }
@keyframes mp-isi { from { transform: scaleX(.04); } }

.mp-juara-isi { display: grid; grid-template: "judul judul" auto "sub sub" auto "podium ringkas" minmax(0, 1fr) / minmax(0, 1fr) 236px; column-gap: 20px; padding: calc(14px + var(--aman-atas)) calc(18px + var(--aman-kanan)) 0 calc(18px + var(--aman-kiri)); }
.mp-juara .mp-judul { grid-area: judul; font-size: 38px; text-align: center; color: #fbcd55; } .mp-juara .sub { grid-area: sub; justify-self: center; margin-top: 9px; padding: 3px 13px 4px; border-radius: 12px; background: rgba(6,28,20,.78); font-size: 13.5px; font-weight: 600; }
.mp-juara .podium { grid-area: podium; display: flex; align-items: flex-end; justify-content: center; gap: 7px; min-height: 0; } .mp-juara .podium > div { flex: 1; max-width: 138px; min-width: 0; display: grid; justify-items: center; } .mp-juara .mp-piala { width: 64px; height: 64px; margin-bottom: -9px; }
.mp-juara .alas { display: grid; align-content: center; width: 100%; padding: 0 4px; border-radius: 14px 14px 0 0; background: #e5cc8c; color: #05271a; box-shadow: inset 0 5px 0 rgba(255,255,255,.55), 0 0 0 2px #083a27; text-align: center; } .mp-juara [data-urutan="1"] .alas { background: #ffc93c; } .mp-juara [data-urutan="3"] .alas { background: #ffb98a; } .mp-juara [data-urutan="4"] .alas { background: #f7ecd1; } .mp-juara .alas b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 14.6px/1.2 var(--huruf); } .mp-juara .alas span { font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.mp-juara .ringkas { grid-area: ringkas; align-self: center; display: grid; gap: 9px; padding-bottom: 12px; } .mp-juara dl { display: grid; gap: 3px; padding: 9px 14px 10px; border-radius: 17px; background: var(--krem); color: #05271a; box-shadow: 0 4px 0 rgba(6,28,20,.35); font-size: 14px; font-weight: 700; } .mp-juara dl div { display: flex; align-items: baseline; justify-content: space-between; } .mp-juara dd { font: 700 17.2px/1.15 var(--huruf); color: #0f704b; } .mp-juara .mp-mulai { height: 54px; } .mp-juara .mp-btn { min-height: 44px; padding: 5px 10px 9px; font-size: 16px; }

/* ── Di luar panggung: warna aplikasi, gelap atau terang mengikuti temanya ── */
.mp-app { --tinta: rgb(var(--c-ink)); --redup: rgb(var(--c-ink-muted)); --tepi: rgba(var(--fg, 255,255,255), .14); --alas: rgba(var(--fg, 255,255,255), .05); --krem: rgb(var(--c-night-800)); --aksen: var(--a-green, #3ecf8e); --baik: rgba(62,207,142,.15); --buruk: rgba(239,68,68,.17); --huruf: "DM Sans", system-ui, sans-serif; color-scheme: dark; }
html.light .mp-app { color-scheme: light; }
.mp-app :focus-visible { outline-color: #c9a86a; }
.mp-app .mp-h { font-weight: 600; letter-spacing: -.01em; }
.mp-app .mp-judul { font-family: "Poppins", "DM Sans", sans-serif; color: var(--tinta); } .mp-app .mp-judul b { color: inherit; }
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
.mp-app .mp-sumber { border-radius: 14px; background: var(--alas); box-shadow: inset 0 0 0 1px var(--tepi); }
.mp-app .mp-sumber:hover { box-shadow: inset 0 0 0 1.5px #c9a86a; }
.mp-app .mp-sumber b { font-size: 18px; font-weight: 600; } .mp-app .mp-sumber i { background: var(--baik); color: var(--aksen); }
.mp-app .mp-isian { border-width: 1px; border-radius: 10px; background: var(--alas); } .mp-app .mp-isian:focus { border-color: #c9a86a; }
.mp-app .mp-tabel th, .mp-app .mp-tabel td { background: var(--alas); }
.mp-app .mp-tingkat b { font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-mulai, .mp-lobi .badan, .mp-lobi nav i, .mp-jumpa .lawan, .mp-jumpa .muat i, .mp-dunia-luar > canvas, .mp-kartu-ruang, .mp-balik, .mp-piala, .mp-sinar, .mp-loncat, .mp-tombol-lempar, .mp-panel > button, .mp-angka-dadu, .mp-denyut, .mp-semarak, .mp-semarak *, .mp-semarak .isi::before, .mp-awas, .mp-ucap, .mp-giliran, .mp-giliran *, .mp-bawah { animation: none !important; } }
`;
