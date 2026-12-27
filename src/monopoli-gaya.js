/* CSS Talqeeh Boardgame. Di panggung (lobi, papan, dan lembarnya): gembul seperti mainan, hurufnya Lilita One, warnanya hijau, emas, dan krem Talqeeh
   di semua map. Di luar panggung (.mp-app: halaman sampul, pembahasan, dan syahadah): ikut warna aplikasi, sama dengan Talqeeh World.
   Panggungnya bisa diputar di HP, jadi di dalamnya ukuran layar dibaca lewat @container layar dan cqw/cqh, bukan @media dan vw/vh. */
const svg = (isi, u) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 48 48'>${isi}</svg>`)}")`;
// Bintang segi delapan, motif yang sama dengan pinggir papan 3D.
const BINTANG = "M24 6 28.6 13 36.7 11.3 35 19.4 42 24 35 28.6 36.7 36.7 28.6 35 24 42 19.4 35 11.3 36.7 13 28.6 6 24 13 19.4 11.3 11.3 19.4 13Z";
const khatam = (warna, tebal, u) => svg(`<path d='${BINTANG}' fill='none' stroke='${warna}' stroke-width='${tebal}'/><path d='M0 24H6M42 24H48M24 0V6M24 42V48' stroke='${warna}' stroke-width='${tebal}'/>`, u);
export const GAYA = `
.mp { --tinta: #12384a; --emas: #ffc93c; --hijau: #0f6244; --krem: #fff6df; --tepi: #d3e6ee; --redup: #46606f; --aksen: #0f6244; --baik: #d3f7e0; --buruk: #f8d5cf; --huruf: "Lilita One", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #0a84c6; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-tingkat b, .mp-peta b { font-family: var(--huruf); font-weight: 400; letter-spacing: .01em; }

/* Panggung. Lekuk layar HP ada di sisi lain kalau panggungnya diputar. */
.mp-luar { position: fixed; inset: 0; z-index: 105; overflow: hidden; background: #06281c; overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
.mp-layar { container: layar / size; position: absolute; left: 0; top: 0; overflow: hidden; transform-origin: 0 0; touch-action: manipulation; --aman-atas: env(safe-area-inset-top, 0px); --aman-bawah: env(safe-area-inset-bottom, 0px); --aman-kiri: env(safe-area-inset-left, 0px); --aman-kanan: env(safe-area-inset-right, 0px); }
.mp-layar[data-putar] { --aman-atas: env(safe-area-inset-right, 0px); --aman-bawah: env(safe-area-inset-left, 0px); --aman-kiri: env(safe-area-inset-top, 0px); --aman-kanan: env(safe-area-inset-bottom, 0px); }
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

.mp-atas { position: absolute; inset: 0 0 auto; z-index: 10; padding: max(8px, var(--aman-atas)) 8px 0; pointer-events: none; }
.mp-atas button { pointer-events: auto; }

/* Panel pemain di empat sudut, berwarna kekeluargaannya. Di HP panel bawah naik di atas kartu yang sedang terbuka. */
.mp-panel { position: absolute; z-index: 11; width: 124px; transition: bottom .28s cubic-bezier(.3,.9,.3,1); }
.mp-panel > button { display: flex; width: 100%; height: 54px; align-items: stretch; gap: 5px; border: 2.5px solid #fff; border-radius: 15px; background: linear-gradient(rgba(255,255,255,.3), rgba(255,255,255,0) 46%), linear-gradient(rgba(6,28,22,.18), rgba(6,28,22,.42)), var(--w); color: #fff; text-align: left; box-shadow: 0 0 0 2px #0a3d2b, 0 4px 0 1px rgba(8,40,30,.4); }
.mp-panel .foto { position: relative; flex: none; display: grid; place-items: end center; width: 41px; border-radius: 11px; background: linear-gradient(#d9f4ff, #7ccbf0); }
.mp-muka-foto { display: block; width: 100%; aspect-ratio: 1; background-repeat: no-repeat; }
.mp-panel .isi { display: grid; align-content: center; min-width: 0; flex: 1; line-height: 1.08; padding: 0 5px 0 1px; text-shadow: 0 1px 0 rgba(6,28,22,.75), 0 0 3px rgba(6,28,22,.5); }
.mp-panel .nama, .mp-panel .total { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; font-weight: 700; }
.mp-panel .total { font-size: 10.5px; letter-spacing: -.2px; font-weight: 600; } .mp-panel .isi b { font-family: var(--huruf); font-weight: 400; font-size: 17px; line-height: 1.12; color: #ffe27a; white-space: nowrap; }
.mp-panel .medali { position: absolute; top: -11px; display: grid; place-items: center; width: 27px; height: 27px; border: 2.5px solid #fff; border-radius: 50%; background: radial-gradient(circle at 40% 28%, rgba(255,255,255,.65), transparent 52%), var(--w); color: #fff; font: 400 15px/1 var(--huruf); -webkit-text-stroke: 3px rgba(6,28,22,.7); paint-order: stroke fill; box-shadow: 0 2px 0 rgba(8,40,30,.4); pointer-events: none; }
.mp-panel .medali[data-urutan="1"] { background: radial-gradient(circle at 40% 28%, #fff6cf, #ffc322 52%, #d98a06); }
.mp-panel[data-sudut^="kiri"] { left: 9px; } .mp-panel[data-sudut^="kanan"] { right: 9px; } .mp-panel[data-sudut$="atas"] { top: calc(max(8px, var(--aman-atas)) + 7px); } .mp-panel[data-sudut$="bawah"] { bottom: calc(max(9px, var(--aman-bawah)) + var(--naik, 0px)); }
.mp-panel[data-sudut^="kiri"] .medali { right: -8px; } .mp-panel[data-sudut="kiri-bawah"] .medali { right: auto; left: -5px; } .mp-panel[data-sudut="kanan-bawah"] .medali { left: auto !important; right: -5px; } .mp-panel[data-sudut^="kanan"] .medali { left: -8px; } .mp-panel[data-sudut^="kanan"] > button { flex-direction: row-reverse; text-align: right; } .mp-panel[data-sudut^="kanan"] .isi { padding: 0 1px 0 5px; }
.mp-panel[data-giliran] > button { box-shadow: 0 0 0 3px #ffc322, 0 0 16px 4px rgba(255,214,92,.75), 0 4px 0 2px rgba(8,40,30,.4); animation: mp-sorak .55s cubic-bezier(.3,1.6,.5,1); }
.mp-kelas { display: grid; place-items: center; min-width: 24px; height: 22px; padding: 0 5px; border: 2px solid #fff; border-radius: 8px; background: linear-gradient(#7fb8d8, #3a7fae); color: #fff; font: 400 14px/1 "Lilita One", sans-serif; -webkit-text-stroke: 2.5px rgba(10,24,40,.6); paint-order: stroke fill; }
.mp-kelas[data-kelas="B"] { background: linear-gradient(#ff8f7a, #d23c28); } .mp-kelas[data-kelas="A"] { background: linear-gradient(#c98cf5, #7d3cc4); } .mp-kelas[data-kelas="A+"] { background: linear-gradient(#ff8fd0, #c22c8d); } .mp-kelas[data-kelas="S"] { background: linear-gradient(#fff0a0, #ffb81c 55%, #dd7a00); }
.mp-kelas.besar { min-width: 42px; height: 42px; font-size: 25px; border-radius: 12px; -webkit-text-stroke-width: 4px; }
.mp-panel .mp-kelas { position: absolute; left: -7px; bottom: -6px; } .mp-panel[data-sudut^="kanan"] .mp-kelas { left: auto; right: -7px; }

.mp-pelat { width: max-content; min-width: 82px; max-width: calc(100% - 280px); margin: 0 auto; padding: 4px 6px 5px; border: 2.5px solid #fff; border-radius: 14px; background: #0f6244 ${khatam('rgba(255,195,34,.2)', 1.8, 34)}; color: #fff; text-align: center; box-shadow: 0 0 0 2px #0a3d2b, 0 4px 0 1px rgba(8,40,30,.4); }
.mp-pelat p { font-size: 11px; font-weight: 700; line-height: 1.15; } .mp-pelat p b { display: block; font: 400 18px/1 var(--huruf); color: #ffe27a; }
.mp-pelat button { display: flex; align-items: center; gap: 1px; width: 100%; min-height: 32px; } .mp-pelat strong { display: block; font: 400 13px/1.1 var(--huruf); color: #ffe27a; } .mp-pelat[data-musim] { background: #c7321f; }
.mp-acara-bar { position: relative; display: block; flex: 1; min-width: 34px; height: 16px; border-radius: 8px; background: #06281c; overflow: hidden; }
.mp-acara-bar > i { position: absolute; inset: 0 auto 0 0; border-radius: 10px; background: linear-gradient(#ffe27a, #f7ae17); transition: width .5s; }
.mp-acara-bar > b { position: relative; display: block; font-family: var(--huruf); font-weight: 400; font-size: 13px; line-height: 16px; color: #fff; -webkit-text-stroke: 4px #06281c; paint-order: stroke fill; }

/* Tombol bulat kecil di pinggir. */
.mp-sisi { position: absolute; top: calc(max(8px, var(--aman-atas)) + 80px); display: grid; gap: 8px; justify-items: center; } .mp-sisi.kiri { left: 8px; } .mp-sisi.kanan { right: 8px; }
.mp-bulat { display: grid; place-items: center; width: 44px; height: 44px; border: 2.5px solid #fff; border-radius: 50%; background: radial-gradient(circle at 50% 24%, #37a87a, #0f6244 70%); color: #fff; font: 400 17px/1 var(--huruf); box-shadow: 0 0 0 1.5px #0a3d2b, 0 3px 0 1px rgba(8,40,30,.35); transition: transform .08s; }
.mp-bulat:active { transform: scale(.93); } .mp-bulat[aria-pressed="true"] { background: radial-gradient(circle at 50% 24%, #ffe88f, #f7ae17 70%); color: #0a3d2b; }
.mp-zum { display: grid; width: 44px; border: 2.5px solid #fff; border-radius: 22px; background: linear-gradient(#37a87a, #0f6244); box-shadow: 0 0 0 1.5px #0a3d2b, 0 3px 0 1px rgba(8,40,30,.35); overflow: hidden; } .mp-zum button { display: grid; place-items: center; height: 42px; } .mp-zum button + button { border-top: 2px solid rgba(255,255,255,.5); } .mp-zum button:active { background: rgba(255,255,255,.25); } .mp-zum svg { width: 20px; height: 20px; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; }
.mp-bulat .garis { display: grid; gap: 4px; } .mp-bulat .garis i { width: 19px; height: 3.5px; border-radius: 3px; background: currentColor; }
.mp-wajah { flex: none; display: grid; place-items: end center; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: linear-gradient(#a6e4ff, #69c8f2); }
.mp-wajah-besar { width: 48px; height: 48px; box-shadow: 0 0 0 3px #ffc322; }
.mp-awas { position: absolute; z-index: 2; top: 40px; left: 50%; display: grid; place-items: center; width: 24px; height: 24px; margin-left: -12px; border: 2px solid #fff; border-radius: 50%; background: #e8402c; color: #fff; font: 400 16px/1 var(--huruf); animation: mp-sorak .7s infinite; pointer-events: none; }
.mp-ucap { position: absolute; z-index: 3; left: 0; right: 0; width: max-content; max-width: 160px; padding: 7px 11px 8px; border-radius: 14px; background: #fff; color: #12384a; font-size: 13.5px; font-weight: 700; line-height: 1.2; box-shadow: 0 3px 0 rgba(8,40,30,.28); animation: mp-loncat .3s cubic-bezier(.3,1.5,.5,1) both; pointer-events: none; }
.mp-panel[data-sudut$="atas"] .mp-ucap { top: calc(100% + 11px); } .mp-panel[data-sudut$="bawah"] .mp-ucap { bottom: calc(100% + 16px); } .mp-panel[data-sudut^="kanan"] .mp-ucap { margin-left: auto; }

/* Tombol Lempar di tengah busur tenaganya. */
.mp-lempar { position: relative; height: 206px; } .mp-lempar > svg { position: absolute; left: 50%; top: 24px; width: 220px; height: 132px; margin-left: -110px; overflow: visible; filter: drop-shadow(0 3px 0 rgba(8,40,30,.35)); pointer-events: none; }
.mp-lempar .angka { font-family: var(--huruf); fill: #fff; stroke: #0a3d2b; stroke-width: 4px; paint-order: stroke fill; }
.mp-petunjuk { position: absolute; left: 50%; top: 0; width: max-content; max-width: calc(100cqw - 24px); padding: 3px 12px 4px; border-radius: 12px; background: rgba(6,40,28,.8); color: #fff; font-size: 13px; font-weight: 600; line-height: 1.25; text-align: center; transform: translateX(-50%); pointer-events: none; }
.mp-tombol-lempar { position: absolute; left: 50%; top: 104px; display: grid; justify-items: center; align-content: center; width: 98px; height: 98px; margin-left: -49px; border: 4px solid #fff; border-radius: 50%; background: radial-gradient(circle at 50% 22%, #ff9d6e, #ee4a2c 55%, #c22e16); color: #fff; box-shadow: 0 0 0 3px #ffc322, 0 0 0 6px #0a3d2b, 0 9px 0 4px rgba(8,40,30,.45), inset 0 -7px 0 rgba(110,16,4,.34); touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; animation: mp-napas 1.8s ease-in-out infinite; }
.mp-tombol-lempar b { margin-top: -3px; font: 400 21px/1 var(--huruf); text-transform: uppercase; -webkit-text-stroke: 4.5px #7a1c0a; paint-order: stroke fill; } .mp-tombol-lempar > span { pointer-events: none; }
.mp-lempar[data-jalan] .mp-tombol-lempar { animation: none; transform: scale(.94); filter: brightness(1.08); }
.mp-pihak { position: absolute; top: 101px; display: flex; align-items: center; justify-content: center; gap: 5px; min-width: 84px; height: 40px; padding: 0 8px; border: 2.5px solid #fff; border-radius: 13px; background: linear-gradient(#ffb35c, #e87410); color: #fff; box-shadow: 0 0 0 1.5px #0a3d2b, 0 3px 0 1px rgba(8,40,30,.35); } .mp-pihak[data-pihak="ganjil"] { left: 8px; } .mp-pihak[data-pihak="genap"] { right: 8px; background: linear-gradient(#7cc9ff, #1f84d8); }
.mp-pihak b { font: 400 15px/1 var(--huruf); text-transform: uppercase; -webkit-text-stroke: 3px rgba(8,30,50,.6); paint-order: stroke fill; } .mp-pihak i { min-width: 19px; border-radius: 10px; background: #fff; color: #12384a; font: 800 12px/19px "DM Sans", sans-serif; text-align: center; }
.mp-pihak[aria-pressed="true"] { box-shadow: 0 0 0 3px #ffe14d, 0 0 14px 3px rgba(255,225,77,.8); } .mp-pihak:disabled { filter: grayscale(.85); opacity: .72; }
.mp-jawab-antre { position: absolute; left: 50%; top: 56px; transform: translateX(-50%); white-space: nowrap; } .mp-jawab-antre:active { transform: translate(-50%, 3px); }
/* Angka dadu sesudah dilempar. */
.mp-angka-dadu { position: absolute; left: 0; right: 0; z-index: 12; display: grid; justify-items: center; pointer-events: none; animation: mp-hantam .3s cubic-bezier(.2,1.5,.4,1) both; } .mp-angka-dadu b { font: 400 66px/.9 var(--huruf); color: #ffe27a; -webkit-text-stroke: 14px #0a3d2b; paint-order: stroke fill; } .mp-angka-dadu span { margin-top: 4px; padding: 3px 13px 4px; border-radius: 12px; background: #ffc322; color: #0a3d2b; font: 400 17px/1.15 var(--huruf); }

.mp-karakter { position: relative; display: grid; align-content: start; padding: 0 0 8px; border: 2px solid var(--garis-k, #4d93bd); border-radius: 16px; background: linear-gradient(170deg, var(--garis-k, #4d93bd), rgba(10,28,36,.5) 62%); text-align: center; overflow: hidden; transition: transform .12s, box-shadow .12s; }
.mp-karakter[data-kelas="B"] { --garis-k: #d8553f; } .mp-karakter[data-kelas="A"] { --garis-k: #9a5bdc; } .mp-karakter[data-kelas="A+"] { --garis-k: #d2429c; } .mp-karakter[data-kelas="S"] { --garis-k: #f0a91c; }
.mp-karakter:hover { transform: translateY(-2px); } .mp-karakter[aria-checked="true"] { box-shadow: 0 0 0 3px #ffc322; }
.mp-karakter .mp-kelas { position: absolute; z-index: 1; left: 6px; top: 6px; min-width: 30px; height: 28px; font-size: 18px; } .mp-karakter .lv { position: absolute; z-index: 1; right: 7px; top: 9px; padding: 1px 7px 2px; border-radius: 8px; background: rgba(6,20,28,.62); color: #fff; font: 700 12px/1.3 "DM Sans", sans-serif; }
.mp-karakter .foto { position: relative; display: block; width: 96%; margin: 14px auto 0; filter: drop-shadow(0 4px 4px rgba(0,0,0,.35)); } .mp-karakter .nama { padding: 3px 5px 0; color: #fff; font-size: 13.5px; font-weight: 600; line-height: 1.15; }
.mp-stat { display: grid; gap: 7px; margin-top: 12px; font-size: 13.5px; line-height: 1.2; } .mp-stat > div { display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: 8px; } .mp-stat dt { font-weight: 600; } .mp-stat dd { display: flex; align-items: center; gap: 8px; } .mp-stat dd > span { display: flex; flex: 1; height: 11px; border-radius: 6px; background: rgba(10,40,50,.28); overflow: hidden; } .mp-stat dd i { background: linear-gradient(#ffd977, #f0a01c); } .mp-stat dd u { background: rgba(62,207,142,.75); } .mp-stat dd b { min-width: 34px; text-align: right; font-weight: 700; }
.mp-bekal { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-top: 6px; } .mp-bekal li { position: relative; display: grid; justify-items: center; padding: 7px 3px 8px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; font-size: 12px; line-height: 1.15; text-align: center; } .mp-bekal li b { position: absolute; right: 7px; top: 5px; min-width: 20px; border-radius: 10px; background: #0f6244; color: #fff; font: 800 12px/20px "DM Sans", sans-serif; } .mp-bekal li[data-kosong] { opacity: .5; }
.mp-harga { display: inline-block; margin: 3px 0 1px; padding: 2px 12px 4px; border-radius: 11px; background: #e8402c; color: #fff; font: 400 22px/1.1 var(--huruf); } .mp-harga[data-lunas] { background: #0f6244; }
.mp-hadiah { display: flex; align-items: center; gap: 7px; width: fit-content; margin-top: 5px; padding: 2px 11px 2px 5px; border-radius: 13px; background: #d3f7e0; font-size: 14px; font-weight: 700; line-height: 1.2; }
.mp-deret { position: relative; display: flex; gap: 7px; margin: 9px -12px 0; padding: 3px 12px 5px; overflow-x: auto; scrollbar-width: none; } .mp-deret::-webkit-scrollbar { display: none; }
.mp-deret button { flex: none; display: grid; justify-items: center; align-content: start; width: 92px; padding: 5px 5px 7px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; font-size: 12px; line-height: 1.15; text-align: center; } .mp-deret button b { margin: 1px 0; font-size: 12.5px; }
.mp-deret button[aria-checked="true"] { background: #e6f6ea; box-shadow: inset 0 0 0 3px #12704e; }

/* Pengumuman besar di tengah papan. */
.mp-semarak { --tk: 150px; --tk: min(150px, 34cqh); --w1: #ffc322; --w2: #ef9d1a; --garis: #0a3d2b; position: absolute; inset: 0; z-index: 25; display: grid; place-items: center; overflow: hidden; background: rgba(6,24,34,.42); animation: mp-muncul .15s ease-out; }
.mp-semarak[data-warna="merah"] { --w1: #ff5f46; --w2: #cf2a1a; --garis: #5a0f08; } .mp-semarak[data-warna="hijau"] { --w1: #2fc486; --w2: #0f7a4f; --garis: #06281c; }
.mp-semarak .pancar { position: absolute; left: 50%; top: 46%; width: 1300px; height: 1300px; margin: -650px 0 0 -650px; background: repeating-conic-gradient(rgba(255,255,255,.3) 0 8deg, transparent 8deg 20deg); -webkit-mask: radial-gradient(circle, #000 8%, transparent 46%); mask: radial-gradient(circle, #000 8%, transparent 46%); animation: mp-putar 26s linear infinite; }
.mp-semarak .isi { position: relative; display: grid; justify-items: center; width: 100%; margin-top: -8cqh; padding: 0 0 18px; text-align: center; }
.mp-semarak .isi::before { content: ""; position: absolute; inset: calc(var(--tk) * .69) 0 0; background: linear-gradient(var(--w1), var(--w2)); border-block: 5px solid #fff6df; box-shadow: 0 8px 0 rgba(6,24,34,.35); animation: mp-bentang .32s cubic-bezier(.2,.9,.3,1) both; }
.mp-semarak .isi > * { position: relative; }
.mp-semarak .tokoh > :first-child { width: var(--tk) !important; height: var(--tk) !important; }
.mp-semarak .tokoh { display: flex; align-items: flex-end; height: var(--tk); margin-bottom: -14px; animation: mp-jatuh .5s .08s cubic-bezier(.3,1.5,.5,1) both; } .mp-semarak .benda { width: 92px; height: 92px; margin-left: -14px; }
.mp-semarak .besar { font-family: var(--huruf); font-weight: 400; font-size: clamp(38px, min(11cqw, 17cqh), 74px); line-height: 1; text-transform: uppercase; color: #fff; -webkit-text-stroke: .2em var(--garis); paint-order: stroke fill; animation: mp-hantam .42s .1s cubic-bezier(.2,1.5,.4,1) both; }
.mp-semarak .kecil { max-width: 440px; margin-top: 7px; padding: 0 22px; font-size: 16px; font-weight: 700; line-height: 1.3; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.4); } .mp-semarak[data-warna="emas"] .kecil { color: #3a2604; text-shadow: none; }
@keyframes mp-bentang { from { transform: scaleY(0); } }
@keyframes mp-hantam { from { transform: scale(2.3) rotate(-5deg); opacity: 0; } }
@container layar (min-width: 760px) and (min-height: 560px) {
  .mp-panel { width: 232px; } .mp-panel > button { height: 86px; gap: 9px; border-width: 3px; border-radius: 20px; } .mp-panel .foto { width: 78px; border-radius: 15px; }
  .mp-panel .nama { font-size: 15px; } .mp-panel .total { font-size: 14px; letter-spacing: 0; } .mp-panel .isi b { font-size: 27px; } .mp-panel .medali { width: 42px; height: 42px; top: -14px; font-size: 24px; border-width: 3px; } .mp-panel .mp-kelas { min-width: 33px; height: 30px; font-size: 20px; }
  .mp-panel[data-sudut^="kiri"] { left: 20px; } .mp-panel[data-sudut^="kanan"] { right: 20px; } .mp-panel[data-sudut$="atas"] { top: 22px; } .mp-panel[data-sudut$="bawah"] { bottom: 22px; } .mp-awas { top: 70px; width: 30px; height: 30px; font-size: 20px; }
  .mp-sisi { top: 130px; } .mp-sisi.kiri { left: 20px; } .mp-sisi.kanan { right: 20px; } .mp-bulat { width: 50px; height: 50px; } .mp-zum { width: 50px; border-radius: 25px; } .mp-pelat { min-width: 150px; padding: 6px 12px 7px; margin-top: 8px; } .mp-pelat p { font-size: 13px; } .mp-pelat p b { font-size: 24px; }
  .mp-lempar { height: 236px; } .mp-lempar > svg { top: 28px; width: 270px; height: 162px; margin-left: -135px; } .mp-tombol-lempar { top: 122px; width: 112px; height: 112px; margin-left: -56px; } .mp-tombol-lempar b { font-size: 24px; } .mp-pihak { top: 150px; height: 46px; min-width: 104px; } .mp-pihak[data-pihak="ganjil"] { left: 50px; } .mp-pihak[data-pihak="genap"] { right: 50px; } .mp-pihak b { font-size: 17px; } .mp-petunjuk { left: 28px; top: 78px; width: 124px; padding: 6px 8px; font-size: 13.5px; line-height: 1.2; transform: none; } .mp-jawab-antre { top: 64px; } .mp-angka-dadu b { font-size: 92px; }
}
.mp-kartu-tokoh { display: flex; align-items: center; gap: 10px; padding: 8px 16px 0 6px; border-radius: 20px; background-color: #0f6244; color: #fff; }
.mp-angka { padding: 9px 13px 10px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; line-height: 1.25; } .mp-angka dt, .mp-angka dd { font-size: 14px; } .mp-angka dt { font-weight: 700; } .mp-angka .mp-h { font-size: 22px; color: #0f6244; }
/* Panel bawah: tombol Lempar, atau kartu petak yang baru disinggahi. */
.mp-bawah { position: absolute; inset: auto 0 0; z-index: 10; margin: 0 auto; max-width: 500px; background: var(--krem); border-top: 3px solid #ffc322; border-radius: 22px 22px 0 0; box-shadow: 0 -4px 0 #fff6df, 0 -7px 0 rgba(8,40,30,.16); padding: 12px 12px max(12px, var(--aman-bawah)); }
.mp-bawah[data-memilih] { max-width: 560px; padding: 0 0 max(4px, var(--aman-bawah)); border: 0; border-radius: 0; background: none; box-shadow: none; pointer-events: none; } .mp-bawah[data-memilih] button { pointer-events: auto; }
@container layar (min-width: 640px) and (min-height: 560px) { .mp-bawah { bottom: 12px; max-width: 470px; border: 3px solid #ffc322; border-radius: 22px; box-shadow: 0 4px 0 rgba(8,40,30,.3); } }
.mp-tingkat { color: #12384a; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 44px; padding: 2px 4px 5px; border-radius: 13px; font-size: 12.5px; font-weight: 600; line-height: 1.15; box-shadow: inset 0 -4px 0 rgba(10,60,84,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 16px; } button.mp-tingkat { flex: 1; min-width: 0; padding: 5px 4px 8px; box-shadow: inset 0 0 0 2px rgba(10,60,84,.12), inset 0 -5px 0 rgba(10,60,84,.16); } button.mp-tingkat:active { transform: translateY(2px); } button.mp-tingkat:disabled { filter: grayscale(.8); opacity: .55; } .mp-tingkat .harga { margin-top: 1px; font-weight: 800; font-size: 13.5px; }
.mp-aksi { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }

/* Lembar di tengah panggung. */
.mp-lembar { position: absolute; inset: 0; z-index: 30; display: grid; place-items: center; padding: max(8px, var(--aman-atas)) max(8px, var(--aman-kanan)) max(8px, var(--aman-bawah)) max(8px, var(--aman-kiri)); background: rgba(6,34,28,.62); color: var(--tinta); animation: mp-muncul .15s ease-out; --tepi: #ecdcae; }
.mp-lembar > div { --sisi: 16px; --dasar: 14px; width: 100%; max-width: 600px; max-height: calc(100cqh - 16px); overflow-y: auto; overscroll-behavior: contain; padding: 14px var(--sisi) var(--dasar); border: 3px solid #ffc322; border-radius: 22px; background: var(--krem); box-shadow: 0 0 0 2px #0a3d2b, 0 12px 30px rgba(6,24,20,.4); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); scrollbar-width: thin; scrollbar-color: #d9c48a transparent; }
.mp-lembar[data-jenis="lebar"] > div { max-width: 900px; }
.mp-lembar[data-jenis="soal"] > div { max-width: 940px; padding: 0; overflow: hidden; }
@container layar (min-height: 560px) { .mp-lembar { padding: 20px; } .mp-lembar > div { --sisi: 26px; --dasar: 24px; padding-top: 24px; max-height: calc(100cqh - 40px); } }

/* Tepi layar sedikit digelapkan supaya papannya menonjol. */
.mp-dunia-luar::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 75% 70% at 50% 46%, transparent 55%, rgba(6,22,48,.34)); }
.mp-siap { z-index: 1; }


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
.mp-kepala-lobi { position: sticky; top: calc(-1 * var(--atas, 14px)); z-index: 3; display: flex; align-items: center; gap: 14px; margin: -14px calc(-1 * var(--sisi)) 10px; padding: 11px var(--sisi) 9px; background: linear-gradient(var(--krem) 84%, transparent); } .mp-kepala-lobi h2 { flex: 1; } .mp-kepala-lobi .mp-btn { min-height: 44px; }
.mp-kaki { position: sticky; bottom: calc(-1 * var(--dasar)); z-index: 2; display: flex; justify-content: flex-end; margin: 12px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 10px var(--sisi) var(--dasar); background: linear-gradient(transparent, var(--krem) 12px); } .mp-kaki .mp-btn { min-width: 170px; }
.mp-aturan-kaki { position: sticky; bottom: calc(-1 * var(--dasar)); z-index: 2; margin: 4px calc(-1 * var(--sisi)) calc(-1 * var(--dasar)); padding: 12px var(--sisi) var(--dasar); background: var(--krem); box-shadow: 0 40px 0 var(--krem); }
.mp-aturan { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 0 20px; } .mp-aturan-kaki { grid-column: 1 / -1; }
.mp-aturan .mp-panggung { position: sticky; top: 0; flex-direction: column; align-items: center; height: min(330px, calc(100cqh - 118px)); } .mp-aturan .mp-panggung > span { width: min(116px, 21cqh); }
.mp-pilih-karakter { display: grid; grid-template-columns: 1.2fr 1fr; align-items: start; gap: 14px; }
.mp-aturan-isi { min-height: min(330px, calc(100cqh - 118px)); padding-top: 2px; font-size: 16px; line-height: 1.5; }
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
.mp-soal header { grid-column: 1 / -1; display: flex; align-items: center; gap: 11px; padding: 7px 16px 8px 10px; background: #0f6244 ${khatam('rgba(255,195,34,.16)', 1.6, 44)}; color: #fff; transition: background-color .2s; }
.mp-soal[data-hasil="benar"] header { background-color: #0b8a55; } .mp-soal[data-hasil="salah"] header { background-color: #b8321f; }
.mp-soal .mp-wajah { width: 42px; height: 42px; box-shadow: 0 0 0 2.5px #ffc322; }
.mp-soal .kabar { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12px; line-height: 1.2; } .mp-soal .kabar b { font: 400 21px/1.15 var(--huruf); color: #ffe27a; } .mp-soal .kabar span { font-size: 14px; font-weight: 600; } .mp-soal[data-hasil] .kabar b { color: #fff; }
.mp-soal .bintang { flex: none; display: flex; gap: 3px; } .mp-soal .bintang i { width: 21px; height: 21px; background: rgba(6,40,28,.45); clip-path: polygon(50% 2%, 63% 34%, 98% 37%, 71% 59%, 80% 94%, 50% 75%, 20% 94%, 29% 59%, 2% 37%, 37% 34%); } .mp-soal .bintang i[data-isi] { background: #ffc93c; }
.mp-soal .tanya { display: flex; flex-direction: column; min-height: 0; border-right: 2px solid #ecdcae; }
.mp-soal .gulung { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px 18px 12px; outline-offset: -4px; scrollbar-width: thin; scrollbar-color: #d9c48a transparent; }
.mp-soal h2 { font-size: 18px; font-weight: 700; line-height: 1.42; text-wrap: pretty; } .mp-soal .arti { margin-top: 7px; color: #46606f; font-size: 14.5px; line-height: 1.42; } .mp-soal[data-hasil] h2 { font-size: 16px; }
.mp-arab { display: block; font-size: 19px; font-weight: 600; line-height: 1.8; text-align: right; text-wrap: pretty; } .mp-arab[data-besar] { font-size: 24px; line-height: 1.75; } .mp-soal[data-hasil] h2 .mp-arab { font-size: 19px; }
.mp-soal .petunjuk { margin-top: 12px; padding: 10px 13px; border-radius: 13px; background: #ffedb3; font-size: 14.5px; line-height: 1.45; }
.mp-soal .bahas { margin-top: 13px; padding-top: 12px; border-top: 2px solid #ecdcae; font-size: 15px; line-height: 1.55; } .mp-soal .bahas:first-child { margin-top: 0; padding-top: 0; border-top: 0; } .mp-soal .bahas.ujian:first-child { padding-top: 11px; } .mp-soal .bahas h3 { margin-bottom: 2px; color: #0f6244; font-size: 14px; font-weight: 800; }
.mp-soal .bahas.ujian { padding: 11px 14px 12px; border: 0; border-radius: 14px; background: #ddf0e2; } .mp-soal .bahas b { font-weight: 700; }
.mp-soal footer { display: flex; flex-wrap: wrap; gap: 8px; padding: 9px 14px 12px; } .mp-soal footer:empty { display: none; } .mp-soal footer .mp-btn { min-height: 46px; } .mp-soal footer .mp-btn.kecil { padding: 4px 12px 8px; }
.mp-soal .jawab { display: grid; grid-auto-rows: minmax(min-content, 1fr); gap: 7px; min-height: 0; overflow-y: auto; padding: 9px 13px 10px; background: #fbeecb; }
.mp-soal .jawab button { display: flex; align-items: center; gap: 11px; min-height: 46px; padding: 3px 12px 7px; border-radius: 15px; background: #fff; color: #12384a; text-align: start; box-shadow: inset 0 0 0 2px #e6d6a6, inset 0 -4px 0 #e6d6a6; transition: transform .08s, box-shadow .12s; }
.mp-soal .jawab button:not(:disabled):hover { box-shadow: inset 0 0 0 2px #0f6244, inset 0 -4px 0 #0f6244; } .mp-soal .jawab button:not(:disabled):active { transform: translateY(2px); }
.mp-soal .huruf { flex: none; display: grid; place-items: center; width: 33px; height: 33px; border-radius: 50%; background: #0f6244; color: #fff; font: 400 16px/1 var(--huruf), "Noto Naskh Arabic", serif; }
.mp-soal .isi { flex: 1; min-width: 0; font-size: 16px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; } .mp-soal .isi .mp-arab { font-size: 19px; line-height: 1.5; } .mp-soal .isi small { display: block; color: #46606f; font-size: 13.5px; font-weight: 500; line-height: 1.3; } .mp-soal [dir="rtl"] .isi small { text-align: right; }
.mp-soal .huruf svg { width: 60%; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.mp-soal .jawab button[data-kunci] { background: #d3f7e0; box-shadow: inset 0 0 0 2.5px #0b8a55, inset 0 -4px 0 #0b8a55; } .mp-soal .jawab button[data-kunci] .huruf { background: #0b8a55; }
.mp-soal .jawab button[data-salah] { background: #fbdcd5; box-shadow: inset 0 0 0 2.5px #b8321f, inset 0 -4px 0 #b8321f; } .mp-soal .jawab button[data-salah] .huruf { background: #b8321f; }
.mp-soal .jawab button[data-mati] { opacity: .32; } .mp-soal[data-hasil] .jawab button:not([data-kunci]):not([data-salah]) { opacity: .6; }
@container layar (min-height: 560px) {
  .mp-soal header { padding: 12px 22px 13px 16px; } .mp-soal .mp-wajah { width: 52px; height: 52px; } .mp-soal .kabar b { font-size: 26px; } .mp-soal .kabar span { font-size: 16px; } .mp-soal .bintang i { width: 27px; height: 27px; }
  .mp-soal .gulung { padding: 22px 26px; } .mp-soal h2 { font-size: 21px; } .mp-arab[data-besar] { font-size: 30px; } .mp-soal[data-hasil] h2 { font-size: 18px; } .mp-soal[data-hasil] h2 .mp-arab { font-size: 22px; } .mp-soal .bahas .mp-arab { font-size: 21px; } .mp-soal .arti { font-size: 16px; } .mp-soal .bahas { font-size: 16px; }
  .mp-soal .jawab { gap: 12px; padding: 20px; } .mp-soal .jawab button { min-height: 64px; padding: 9px 16px 13px; } .mp-soal .huruf { width: 40px; height: 40px; font-size: 19px; } .mp-soal .isi { font-size: 18px; } .mp-soal .isi .mp-arab { font-size: 23px; } .mp-soal .isi small { font-size: 15px; } .mp-soal footer { padding: 12px 22px 20px; }
}

/* ── HP yang dimiringkan: papan di kiri dan tengah, tombol dan kartunya di kanan ── */
@container layar (max-height: 559.9px) {
  .mp-panel { width: 134px; } .mp-panel > button { height: 48px; border-radius: 14px; } .mp-panel .foto { width: 38px; }
  .mp-panel[data-sudut^="kiri"] { left: calc(max(11px, var(--aman-kiri)) + 2px); } .mp-panel[data-sudut^="kanan"] { right: max(13px, var(--aman-kanan)); } .mp-panel[data-sudut$="atas"] { top: calc(max(7px, var(--aman-atas)) + 7px); }
  .mp-panel[data-sudut="kanan-bawah"] { right: auto; left: calc(max(11px, var(--aman-kiri)) + 158px); }
  .mp-atas { padding-top: max(6px, var(--aman-atas)); } .mp-pelat { width: 104px; min-width: 0; max-width: none; padding: 2px 6px 3px; } .mp-pelat p { display: flex; justify-content: center; align-items: baseline; gap: 5px; } .mp-pelat p b { font-size: 16px; } .mp-pelat button { min-height: 28px; } .mp-pelat button > span:first-child { width: 26px; height: 26px; } .mp-pelat strong { font-size: 12px; }
  .mp-sisi.kiri { left: calc(max(11px, var(--aman-kiri))); top: calc(max(7px, var(--aman-atas)) + 74px); } .mp-sisi.kanan { top: max(8px, var(--aman-atas)); right: calc(max(13px, var(--aman-kanan)) + 146px); display: flex; flex-direction: row-reverse; gap: 6px; }
  .mp-bulat { width: 38px; height: 38px; font-size: 15px; } .mp-bulat > span:not(.garis) { width: 26px; height: 26px; } .mp-bulat .garis i { width: 16px; height: 3px; } .mp-zum { width: 38px; border-radius: 19px; } .mp-zum button { height: 37px; }
  .mp-bawah { inset: auto max(8px, var(--aman-kanan)) max(8px, var(--aman-bawah)) auto; width: 290px; max-width: none; max-height: calc(100cqh - 78px); overflow-y: auto; padding: 10px 11px 11px; border: 3px solid #ffc322; border-radius: 20px; box-shadow: 0 0 0 2px #0a3d2b, 0 4px 0 1px rgba(8,40,30,.4); scrollbar-width: none; } .mp-bawah[data-memilih] { max-width: none; overflow: visible; bottom: max(2px, var(--aman-bawah)); padding: 0; }
  .mp-bawah .mp-btn { min-height: 44px; padding: 6px 12px 9px; font-size: 16px; } .mp-wajah-besar { width: 40px; height: 40px; }
  .mp-lempar { height: 200px; } .mp-lempar > svg { top: 22px; } .mp-tombol-lempar { top: 98px; width: 96px; height: 96px; margin-left: -48px; } .mp-pihak { top: 146px; min-width: 82px; height: 42px; } .mp-pihak[data-pihak="ganjil"] { left: 2px; } .mp-pihak[data-pihak="genap"] { right: 2px; } .mp-petunjuk { max-width: 290px; } .mp-jawab-antre { top: 52px; }
  .mp-angka-dadu { right: 300px; } .mp-angka-dadu b { font-size: 58px; }
  .mp-soal .isi .mp-arab { font-size: 17.5px; } .mp-soal .isi small { font-size: 13px; }
  .mp-awas { top: 34px; } .mp-ucap { max-width: 150px; }
  .mp-tombol-lempar b { font-size: 19px; }
  .mp-karakter { padding-bottom: 5px; } .mp-karakter .foto { width: min(96%, 21cqh); margin-top: 8px; } .mp-karakter .nama { font-size: 12.5px; } .mp-lembar .mp-stat { gap: 3px; margin-top: 8px; } .mp-lembar .mp-kartu { padding: 11px 13px; }
}

@container layar (max-height: 559.9px) and (max-width: 740px) { .mp-pelat { margin-left: calc(50% - 76px); } }

/* ── Lobi, perkenalan, dan juara ── */
.mp-lobi { position: absolute; inset: 0; overflow: hidden; color: #fff; user-select: none; -webkit-user-select: none; }
.mp-skala { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.mp-latar { --l1: #39b6ec; --l2: #c9f1ff; --d1: #7fd163; --d2: #3f9f45; position: absolute; inset: 0; overflow: hidden; background: linear-gradient(var(--l1), var(--l2) 66%); }
.mp-latar[data-latar="malam"] { --l1: #101d4d; --l2: #45509d; --d1: #3f8560; --d2: #1c4a3c; } .mp-latar[data-latar="gurun"] { --l1: #ef7f55; --l2: #ffd9a0; --d1: #f3c274; --d2: #cf8b46; } .mp-latar[data-latar="iskandariyah"] { --l1: #4d8bab; --l2: #cfe3ea; --d1: #86bd8c; --d2: #477f68; }
.mp-latar .mp-sinar { top: 52%; }
.mp-latar .deret { position: absolute; left: -3%; right: -3%; bottom: 26%; display: flex; align-items: flex-end; justify-content: space-between; } .mp-latar .deret span { flex: none; width: 27cqh; height: 27cqh; margin: 0 -2.4cqh; background-repeat: no-repeat; } .mp-latar .deret [data-n="tower"], .mp-latar .deret [data-n="mercusuar"], .mp-latar .deret [data-n="gunung"], .mp-latar .deret [data-n="piramida"], .mp-latar .deret [data-n="azhar"] { width: 36cqh; height: 36cqh; } .mp-latar .deret [data-n="kurma"] { width: 19cqh; height: 19cqh; }
.mp-latar[data-latar="malam"] .deret { filter: brightness(.62) saturate(.9) hue-rotate(8deg); }
.mp-latar .lantai { position: absolute; left: -12%; right: -12%; bottom: 0; height: 31%; border-radius: 50% 50% 0 0 / 34% 34% 0 0; background: linear-gradient(var(--d1), var(--d2)); box-shadow: inset 0 5px 0 rgba(255,255,255,.35); }

.mp-lobi-isi { display: grid; grid-template: "atas atas atas" 44px "kiri tengah kanan" minmax(0, 1fr) / 206px minmax(0, 1fr) 216px; gap: 9px 14px; padding: calc(8px + var(--aman-atas)) calc(14px + var(--aman-kanan)) calc(12px + var(--aman-bawah)) calc(14px + var(--aman-kiri)); }
.mp-lobi-isi > header { grid-area: atas; display: flex; align-items: center; gap: 8px; } .mp-lobi-isi .mp-bulat { width: 42px; height: 42px; font-size: 16px; } .mp-lobi-isi .mp-bulat svg { width: 20px; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; } .mp-lobi-isi .mp-bulat > span { width: 28px; height: 28px; }
.mp-lobi .merek { flex: 1; display: flex; align-items: center; gap: 5px; font: 400 21px/1 var(--huruf); text-transform: uppercase; -webkit-text-stroke: 5px #0a3d2b; paint-order: stroke fill; } .mp-lobi .merek b { color: #ffd23e; font-weight: 400; }
.mp-poin { display: flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px 2px 6px; border: 2.5px solid #fff; border-radius: 20px; background: #0a3d2b; color: #fff; box-shadow: 0 0 0 1.5px #0a3d2b, 0 3px 0 1px rgba(8,40,30,.35); } .mp-poin span:last-child { display: flex; align-items: baseline; gap: 7px; font-size: 12px; font-weight: 700; } .mp-poin b { font: 400 19px/1 var(--huruf); color: #ffe27a; }
.mp-lobi .kiri { grid-area: kiri; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; min-height: 0; }
.mp-profil { display: block; width: 100%; padding: 8px 9px 9px; border: 3px solid #fff; border-radius: 18px; background: linear-gradient(rgba(255,255,255,.26), transparent 44%), linear-gradient(rgba(6,28,22,.3), rgba(6,28,22,.55)), var(--w); color: #fff; text-align: left; box-shadow: 0 0 0 2px #0a3d2b, 0 4px 0 1px rgba(8,40,30,.4); }
.mp-profil .atas { display: flex; align-items: center; gap: 11px; } .mp-profil .foto { position: relative; flex: none; display: grid; place-items: end center; width: 58px; height: 58px; border-radius: 14px; background: linear-gradient(#d9f4ff, #7ccbf0); } .mp-profil .foto .mp-kelas { position: absolute; left: -6px; bottom: -5px; }
.mp-profil .nama { display: grid; min-width: 0; font-size: 12px; font-weight: 600; line-height: 1.25; text-shadow: 0 1px 1px rgba(6,28,22,.7); } .mp-profil .nama > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .mp-profil .nama b { font: 400 18px/1.15 var(--huruf); color: #ffe27a; }
.mp-profil .angka { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 9px; padding: 4px 0 5px; border-radius: 11px; background: rgba(6,28,22,.5); text-align: center; } .mp-profil .angka span { font-size: 11px; font-weight: 600; line-height: 1.15; } .mp-profil .angka b { display: block; font: 400 16px/1.15 var(--huruf); color: #fff; }
.mp-lobi nav { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; } .mp-lobi nav button { position: relative; display: grid; justify-items: center; align-content: center; gap: 1px; height: 74px; padding: 3px 4px 7px; border-radius: 17px; background: var(--krem); color: #0a3d2b; box-shadow: 0 0 0 2px #0a3d2b, inset 0 0 0 2.5px #ffc322, inset 0 -6px 0 #eec25a, 0 4px 0 1px rgba(8,40,30,.35); transition: transform .08s; } .mp-lobi nav button:active { transform: translateY(2px); } .mp-lobi nav b { font: 400 13.5px/1.1 var(--huruf); } .mp-lobi nav button > span { width: 42px; height: 42px; }
.mp-lobi nav i { position: absolute; right: -5px; top: -7px; display: grid; place-items: center; width: 24px; height: 24px; border: 2.5px solid #fff; border-radius: 50%; background: #e8402c; color: #fff; font: 400 15px/1 var(--huruf); animation: mp-sorak 1.2s infinite; }
.mp-lobi .tengah { grid-area: tengah; position: relative; display: flex; flex-direction: column; align-items: center; min-height: 0; } .mp-lobi .badan { position: relative; flex: 1; min-height: 0; display: grid; place-items: end center; width: 100%; animation: mp-loncat .4s cubic-bezier(.3,1.5,.5,1) both; } .mp-lobi .badan > span { height: 100% !important; width: auto !important; max-width: 100%; filter: drop-shadow(0 6px 3px rgba(6,40,30,.3)); }
.mp-lobi .badan::before { content: ""; position: absolute; left: 50%; bottom: -9px; width: 190px; height: 44px; margin-left: -95px; border-radius: 50%; background: #fff1cf; box-shadow: inset 0 0 0 5px #ffc322, 0 9px 0 #0f6244, 0 9px 0 2px #0a3d2b; }
.papan-nama { display: flex; align-items: center; gap: 7px; padding: 4px 13px 5px 7px; border-radius: 15px; background: #0a3d2b; box-shadow: 0 0 0 2.5px #fff; white-space: nowrap; } .papan-nama b { font: 400 17px/1.1 var(--huruf); } .papan-nama span { color: #ffe27a; font-size: 13px; font-weight: 700; }
.mp-lobi .ket { position: relative; max-width: 100%; margin-top: 23px; padding: 5px 13px 6px; border-radius: 13px; background: rgba(6,40,28,.78); font-size: 12.5px; font-weight: 600; line-height: 1.3; text-align: center; text-wrap: balance; }
.mp-panah { position: absolute; z-index: 2; right: 0; top: 40%; display: grid; place-items: center; width: 44px; height: 52px; border-radius: 15px; background: rgba(6,40,28,.55); box-shadow: 0 0 0 2.5px rgba(255,255,255,.85); } .mp-panah[data-kiri] { right: auto; left: 0; } .mp-panah svg { width: 24px; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; } .mp-panah:active { transform: scale(.94); }
.mp-lobi .kanan { grid-area: kanan; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; min-height: 0; }
.mp-peta-lobi { position: relative; display: block; flex: 1 1 60px; min-height: 52px; max-height: 110px; overflow: hidden; border: 3px solid #fff; border-radius: 17px; box-shadow: 0 0 0 2px #0a3d2b, 0 4px 0 1px rgba(8,40,30,.4); } .mp-peta-lobi img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .mp-peta-lobi > span { position: absolute; inset: auto 0 0; display: flex; align-items: baseline; justify-content: space-between; gap: 6px; padding: 14px 10px 5px; background: linear-gradient(transparent, rgba(6,40,28,.88) 55%); color: #fff; } .mp-peta-lobi b { font: 400 15px/1.1 var(--huruf); white-space: nowrap; } .mp-peta-lobi i { color: #ffe27a; font: 700 11.5px/1.1 "DM Sans", sans-serif; white-space: nowrap; }
.mp-lobi .setelan { display: grid; gap: 6px; padding: 8px 8px 9px 11px; border-radius: 17px; background: var(--krem); color: #12384a; box-shadow: 0 0 0 2px #0a3d2b, inset 0 0 0 2.5px #ffc322, 0 4px 0 1px rgba(8,40,30,.35); }
.mp-ruas { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; font-weight: 700; } .mp-ruas > div { display: flex; gap: 2px; padding: 2px; border-radius: 11px; background: #ecdcae; } .mp-ruas button { min-width: 37px; height: 28px; padding: 0 8px; border-radius: 9px; font-size: 12.5px; font-weight: 700; } .mp-ruas button[aria-pressed="true"] { background: #0f6244; color: #fff; } .mp-lembar .mp-ruas button { height: 36px; padding: 0 16px; font-size: 14px; }
.mp-materi-lobi { display: flex; align-items: center; gap: 7px; margin: 1px 0 0 -4px; padding: 3px 8px 4px 4px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; text-align: left; line-height: 1.15; } .mp-materi-lobi > span:last-child { display: grid; min-width: 0; } .mp-materi-lobi i { font: 600 11px/1.2 "DM Sans", sans-serif; color: #46606f; } .mp-materi-lobi b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.mp-lobi .mulai { display: flex; gap: 9px; } .mp-mulai { flex: 1.15; display: grid; place-content: center; justify-items: center; min-width: 0; height: 60px; padding: 0 8px 5px; border: 3.5px solid #fff; border-radius: 20px; background: linear-gradient(#ffa34f, #f0561f 62%); color: #fff; box-shadow: 0 0 0 2.5px #0a3d2b, inset 0 -7px 0 rgba(120,20,4,.35), inset 0 3px 0 rgba(255,255,255,.4), 0 5px 0 2px rgba(8,40,30,.4); animation: mp-napas 1.8s ease-in-out infinite; } .mp-mulai b { font: 400 28px/1 var(--huruf); text-transform: uppercase; white-space: nowrap; -webkit-text-stroke: 5px #7a1c0a; paint-order: stroke fill; } .mp-mulai:active { filter: brightness(.94); }
.mp-lobi .mulai .mp-mulai:not(:only-child) b { font-size: 16px; -webkit-text-stroke-width: 4px; } .mp-mulai.kecil { background: linear-gradient(#3ecf8e, #12805a 62%); box-shadow: 0 0 0 2.5px #0a3d2b, inset 0 -7px 0 rgba(4,60,40,.4), inset 0 3px 0 rgba(255,255,255,.4), 0 5px 0 2px rgba(8,40,30,.4); } .mp-mulai.kecil b { -webkit-text-stroke-color: #063c29; } .mp-mulai span { white-space: nowrap; font-size: 10.5px; font-weight: 700; line-height: 1.2; }
.mp-mulai + .mp-mulai { animation: none; }

.mp-jumpa { width: 100%; text-align: center; } .mp-jumpa-isi { display: flex; flex-direction: column; align-items: center; justify-content: center; } .mp-jumpa::after { content: none; }
.mp-jumpa .judul { font: 400 42px/1 var(--huruf); text-transform: uppercase; color: #ffd23e; -webkit-text-stroke: 9px #0a3d2b; paint-order: stroke fill; } .mp-jumpa .sub { margin-top: 5px; padding: 3px 13px 4px; border-radius: 12px; background: rgba(6,40,28,.78); font-size: 14px; font-weight: 600; line-height: 1.3; }
.mp-jumpa .deret { display: flex; justify-content: center; gap: 12px; margin: 13px 0 14px; } .mp-jumpa .mp-latar .deret { margin: 0; gap: 0; justify-content: space-between; }
.mp-jumpa .lawan { width: 138px; padding: 6px 6px 9px; border: 3px solid #fff; border-radius: 20px; background: linear-gradient(rgba(255,255,255,.34), transparent 50%), linear-gradient(transparent, rgba(6,28,22,.5)), var(--w); box-shadow: 0 0 0 2px #0a3d2b, 0 5px 0 1px rgba(8,40,30,.4); font-size: 12px; font-weight: 700; line-height: 1.25; text-shadow: 0 1px 1px rgba(6,28,22,.7); animation: mp-jatuh .5s cubic-bezier(.3,1.5,.5,1) both; } .mp-jumpa .lawan > b, .mp-jumpa .lawan > span:last-child { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .mp-jumpa .lawan > b { font: 400 19px/1.15 var(--huruf); color: #ffe27a; } .mp-jumpa .foto { position: relative; display: block; } .mp-jumpa .foto .mp-kelas { position: absolute; left: 0; top: 0; min-width: 32px; height: 29px; font-size: 19px; }
.mp-jumpa .muat { width: 260px; height: 14px; padding: 3px; border-radius: 8px; background: #0a3d2b; box-shadow: 0 0 0 2px #fff; } .mp-jumpa .muat i { display: block; height: 100%; border-radius: 5px; background: linear-gradient(#ffe27a, #f7ae17); transform-origin: 0 0; animation: mp-isi 2.6s ease-out both; }
@keyframes mp-isi { from { transform: scaleX(.04); } }

.mp-juara-isi { display: grid; grid-template: "judul judul" auto "sub sub" auto "podium ringkas" minmax(0, 1fr) / minmax(0, 1fr) 236px; column-gap: 20px; padding: calc(14px + var(--aman-atas)) calc(18px + var(--aman-kanan)) 0 calc(18px + var(--aman-kiri)); }
.mp-juara .mp-judul { grid-area: judul; font-size: 38px; text-align: center; color: #ffd23e; } .mp-juara .sub { grid-area: sub; justify-self: center; margin-top: 9px; padding: 3px 13px 4px; border-radius: 12px; background: rgba(6,40,28,.78); font-size: 13.5px; font-weight: 600; }
.mp-juara .podium { grid-area: podium; display: flex; align-items: flex-end; justify-content: center; gap: 7px; min-height: 0; } .mp-juara .podium > div { flex: 1; max-width: 138px; min-width: 0; display: grid; justify-items: center; } .mp-juara .mp-piala { width: 64px; height: 64px; margin-bottom: -9px; }
.mp-juara .alas { display: grid; align-content: center; width: 100%; padding: 0 4px; border-radius: 14px 14px 0 0; background: #8fd3ff; color: #12384a; box-shadow: inset 0 5px 0 rgba(255,255,255,.55), 0 0 0 2px #0a3d2b; text-align: center; } .mp-juara [data-urutan="1"] .alas { background: #ffc93c; } .mp-juara [data-urutan="3"] .alas { background: #ffb98a; } .mp-juara [data-urutan="4"] .alas { background: #d9e6ee; } .mp-juara .alas b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 17px/1.2 var(--huruf); } .mp-juara .alas span { font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.mp-juara .ringkas { grid-area: ringkas; align-self: center; display: grid; gap: 9px; padding-bottom: 12px; } .mp-juara dl { display: grid; gap: 3px; padding: 9px 14px 10px; border-radius: 17px; background: var(--krem); color: #12384a; box-shadow: 0 0 0 2px #0a3d2b, inset 0 0 0 2.5px #ffc322, 0 4px 0 1px rgba(8,40,30,.35); font-size: 14px; font-weight: 700; } .mp-juara dl div { display: flex; align-items: baseline; justify-content: space-between; } .mp-juara dd { font: 400 20px/1.15 var(--huruf); color: #0f6244; } .mp-juara .mp-mulai { height: 54px; } .mp-juara .mp-btn { min-height: 44px; padding: 5px 10px 9px; font-size: 16px; }

/* ── Di luar panggung: warna aplikasi, gelap atau terang mengikuti temanya ── */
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
.mp-app .mp-sumber { border-radius: 14px; background: var(--alas); box-shadow: inset 0 0 0 1px var(--tepi); }
.mp-app .mp-sumber:hover { box-shadow: inset 0 0 0 1.5px #c9a86a; }
.mp-app .mp-sumber b { font-size: 18px; font-weight: 600; } .mp-app .mp-sumber i { background: var(--baik); color: var(--aksen); }
.mp-app .mp-isian { border-width: 1px; border-radius: 10px; background: var(--alas); } .mp-app .mp-isian:focus { border-color: #c9a86a; }
.mp-app .mp-tabel th, .mp-app .mp-tabel td { background: var(--alas); }
.mp-app .mp-tingkat b { font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-mulai, .mp-lobi .badan, .mp-lobi nav i, .mp-jumpa .lawan, .mp-jumpa .muat i, .mp-dunia-luar > canvas, .mp-kartu-ruang, .mp-balik, .mp-piala, .mp-sinar, .mp-loncat, .mp-tombol-lempar, .mp-panel > button, .mp-angka-dadu, .mp-denyut, .mp-semarak, .mp-semarak *, .mp-semarak .isi::before, .mp-awas, .mp-ucap { animation: none !important; } }
`;
