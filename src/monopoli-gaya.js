/* CSS Talqeeh Boardgame. Di papan permainan: gembul seperti mainan, hurufnya Lilita One, warnanya hijau, emas, dan krem Talqeeh
   di semua map. Di luar papan (.mp-app: halaman awal, pilihan materi, hasil): ikut warna aplikasi, sama dengan Talqeeh World. */
const svg = (isi, u) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 48 48'>${isi}</svg>`)}")`;
// Bintang segi delapan, motif yang sama dengan pinggir papan 3D.
const BINTANG = "M24 6 28.6 13 36.7 11.3 35 19.4 42 24 35 28.6 36.7 36.7 28.6 35 24 42 19.4 35 11.3 36.7 13 28.6 6 24 13 19.4 11.3 11.3 19.4 13Z";
const khatam = (warna, tebal, u) => svg(`<path d='${BINTANG}' fill='none' stroke='${warna}' stroke-width='${tebal}'/><path d='M0 24H6M42 24H48M24 0V6M24 42V48' stroke='${warna}' stroke-width='${tebal}'/>`, u);
export const GAYA = `
.mp { --tinta: #12384a; --emas: #ffc93c; --hijau: #0f6244; --krem: #fff6df; --tepi: #d3e6ee; --redup: #46606f; --aksen: #0f6244; --baik: #d3f7e0; --buruk: #f8d5cf; --huruf: "Lilita One", "DM Sans", system-ui, sans-serif; color: var(--tinta); font-family: "DM Sans", system-ui, sans-serif; color-scheme: light; }
.mp :focus-visible { outline: 3px solid #0a84c6; outline-offset: 2px; }
.mp-h, .mp-btn, .mp-tingkat b, .mp-peta b { font-family: var(--huruf); font-weight: 400; letter-spacing: .01em; }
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
.mp-panel[data-sudut^="kiri"] { left: 9px; } .mp-panel[data-sudut^="kanan"] { right: 9px; } .mp-panel[data-sudut$="atas"] { top: calc(max(8px, env(safe-area-inset-top)) + 7px); } .mp-panel[data-sudut$="bawah"] { bottom: calc(max(9px, env(safe-area-inset-bottom)) + var(--naik, 0px)); }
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
.mp-sisi { position: absolute; top: calc(max(8px, env(safe-area-inset-top)) + 80px); display: grid; gap: 8px; justify-items: center; } .mp-sisi.kiri { left: 8px; } .mp-sisi.kanan { right: 8px; }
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
.mp-petunjuk { position: absolute; left: 50%; top: 0; width: max-content; max-width: calc(100vw - 24px); padding: 3px 12px 4px; border-radius: 12px; background: rgba(6,40,28,.8); color: #fff; font-size: 13px; font-weight: 600; line-height: 1.25; text-align: center; transform: translateX(-50%); pointer-events: none; }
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
@media (min-width: 760px) {
  .mp-panel { width: 232px; } .mp-panel > button { height: 86px; gap: 9px; border-width: 3px; border-radius: 20px; } .mp-panel .foto { width: 78px; border-radius: 15px; }
  .mp-panel .nama { font-size: 15px; } .mp-panel .total { font-size: 14px; letter-spacing: 0; } .mp-panel .isi b { font-size: 27px; } .mp-panel .medali { width: 42px; height: 42px; top: -14px; font-size: 24px; border-width: 3px; } .mp-panel .mp-kelas { min-width: 33px; height: 30px; font-size: 20px; }
  .mp-panel[data-sudut^="kiri"] { left: 20px; } .mp-panel[data-sudut^="kanan"] { right: 20px; } .mp-panel[data-sudut$="atas"] { top: 22px; } .mp-panel[data-sudut$="bawah"] { bottom: 22px; } .mp-awas { top: 70px; width: 30px; height: 30px; font-size: 20px; }
  .mp-sisi { top: 130px; } .mp-sisi.kiri { left: 20px; } .mp-sisi.kanan { right: 20px; } .mp-bulat { width: 50px; height: 50px; } .mp-zum { width: 50px; border-radius: 25px; } .mp-pelat { min-width: 150px; padding: 6px 12px 7px; margin-top: 8px; } .mp-pelat p { font-size: 13px; } .mp-pelat p b { font-size: 24px; }
  .mp-lempar { height: 236px; } .mp-lempar > svg { top: 28px; width: 270px; height: 162px; margin-left: -135px; } .mp-tombol-lempar { top: 122px; width: 112px; height: 112px; margin-left: -56px; } .mp-tombol-lempar b { font-size: 24px; } .mp-pihak { top: 150px; height: 46px; min-width: 104px; } .mp-pihak[data-pihak="ganjil"] { left: 50px; } .mp-pihak[data-pihak="genap"] { right: 50px; } .mp-pihak b { font-size: 17px; } .mp-petunjuk { left: 28px; top: 78px; width: 124px; padding: 6px 8px; font-size: 13.5px; line-height: 1.2; transform: none; } .mp-jawab-antre { top: 64px; } .mp-angka-dadu b { font-size: 92px; }
}
.mp-kartu-tokoh { display: flex; align-items: center; gap: 10px; padding: 8px 16px 0 6px; border-radius: 20px; background-color: #0f6244; color: #fff; }
.mp-angka { padding: 9px 13px 10px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 2px #ecdcae; line-height: 1.25; } .mp-angka dt, .mp-angka dd { font-size: 14px; } .mp-angka dt { font-weight: 700; } .mp-angka .mp-h { font-size: 22px; color: #0f6244; }
/* Panel bawah: tombol Lempar, atau kartu petak yang baru disinggahi. */
.mp-bawah { position: absolute; inset: auto 0 0; z-index: 10; margin: 0 auto; max-width: 500px; background: var(--krem); border-top: 3px solid #ffc322; border-radius: 22px 22px 0 0; box-shadow: 0 -4px 0 #fff6df, 0 -7px 0 rgba(8,40,30,.16); padding: 12px 12px max(12px, env(safe-area-inset-bottom)); }
.mp-bawah[data-memilih] { max-width: 560px; padding: 0 0 max(4px, env(safe-area-inset-bottom)); border: 0; border-radius: 0; background: none; box-shadow: none; pointer-events: none; } .mp-bawah[data-memilih] button { pointer-events: auto; }
@media (min-width: 640px) { .mp-bawah { bottom: 12px; max-width: 470px; border: 3px solid #ffc322; border-radius: 22px; box-shadow: 0 4px 0 rgba(8,40,30,.3); } }
.mp-tingkat { color: #12384a; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 44px; padding: 2px 4px 5px; border-radius: 13px; font-size: 12.5px; font-weight: 600; line-height: 1.15; box-shadow: inset 0 -4px 0 rgba(10,60,84,.13); transition: transform .08s; }
.mp-tingkat b { font-size: 16px; } button.mp-tingkat { flex: 1; min-width: 0; padding: 5px 4px 8px; box-shadow: inset 0 0 0 2px rgba(10,60,84,.12), inset 0 -5px 0 rgba(10,60,84,.16); } button.mp-tingkat:active { transform: translateY(2px); } button.mp-tingkat:disabled { filter: grayscale(.8); opacity: .55; } .mp-tingkat .harga { margin-top: 1px; font-weight: 800; font-size: 13.5px; }
.mp-lembar { position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; justify-content: center; background: rgba(8,44,62,.58); animation: mp-muncul .15s ease-out; }
.mp-lembar > div { width: 100%; max-width: 560px; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain; background: var(--krem); border-top: 3px solid #ffc322; border-radius: 24px 24px 0 0; --sisi: 16px; --dasar: max(18px, env(safe-area-inset-bottom)); padding: 18px var(--sisi) var(--dasar); animation: mp-naik .24s cubic-bezier(.2,.8,.3,1); }
@media (min-width: 700px) { .mp-lembar { align-items: center; padding: 20px; } .mp-lembar > div { --sisi: 26px; --dasar: 26px; border: 4px solid #ffc322; border-radius: 28px; padding: 26px; } }
.mp-lembar { --tepi: #ecdcae; }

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
@media (prefers-reduced-motion: reduce) { .mp-lembar, .mp-lembar > div, .mp-dunia-luar > canvas, .mp-kartu-ruang, .mp-balik, .mp-piala, .mp-sinar, .mp-loncat, .mp-tombol-lempar, .mp-panel > button, .mp-angka-dadu, .mp-denyut, .mp-semarak, .mp-semarak *, .mp-semarak .isi::before, .mp-awas, .mp-ucap { animation: none !important; } }
`;
