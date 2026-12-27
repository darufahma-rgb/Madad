/* Gambar pixel Talqeeh Boardgame: panjang baris dalam satu gambar sama, huruf = warna, titik = kosong. */
export const WARNA = {
  o: '#14110f', y: '#e9b949', c: '#f4f1ea', C: '#cfcabd', g: '#1a9e68', G: '#0f6b45', r: '#c8382a', b: '#3f8fd6', a: '#9fd0f0',
  s: '#e3c07a', S: '#b98a3a', n: '#8a5a30', R: '#1a9e68', N: '#5a3819', w: '#ffffff',
};

export const GAMBAR = {
  kubah: [
    '.....yy.....', '.....oo.....', '....ocCo....', '...occcCo...', '..occcccCo..', '..oooooooo..',
    '.osssssssSo.', '.osoosoosSo.', '.osoosoosSo.', '.osoosoosSo.', '.oooooooooo.',
  ],
  menara: [
    '.....yy.....', '.....oo.....', '....ocCo....', '...oooooo...', '....osSo....', '....osSo....',
    '...oooooo...', '....osSo....', '....osSo....', '..oooooooo..', '..osssssSo..', '..oooooooo..',
  ],
  pasar: [
    '.oooooooooo.', '.orcrcrcrco.', 'orcrcrcrcrco', 'oooooooooooo', '.onccccccno.', '.onyybbrrno.', '.onyybbrrno.',
    '.onnnnnnnno.', '.onNNNNNNno.', '.oooooooooo.',
  ],
  flat: [
    '..oooooooo..', '..occcccCo..', '..obcbcbCo..', '..occcccCo..', '..obcbcbCo..', '..occcccCo..', '..obcbcbCo..',
    '..occcccCo..', '..occnncCo..', '..occnncCo..', '..oooooooo..',
  ],
  taman: [
    '....oooo....', '...oggggo...', '..ogggggGo..', '..oggggGGo..', '..oogggGoo..', '....onno....', '....onno....',
    '.oo.onno.oo.', 'oggoonnooggo', 'oggggggggGGo', 'oooooooooooo',
  ],
  benteng: [
    '.oo..oo..oo.', '.osooosooso.', '.osssssssSo.', '.osssssssSo.', '.osssoossSo.', '.ossoNNosSo.', '.ossoNNosSo.',
    '.ossoNNosSo.', '.oooooooooo.',
  ],
  tower: [
    '.....oo.....', '.....oo.....', '....oyyo....', '...occcCo...', '...oooooo...', '....ocCo....', '....ocCo....',
    '....ocCo....', '....ocCo....', '...occcCo...', '...occcCo...', '...oooooo...',
  ],
  nil: [
    '......o.....', '.....oco....', '.....occo...', '.....occco..', '.....occcco.', '.....ooooooo', '.oooooooooo.',
    '.onnnnnnnno.', '..onnnnnno..', 'bbbaabbbaabb', 'aabbbbaabbbb',
  ],
  museum: [
    '.....oo.....', '...oorroo...', '.oorrrrrroo.', '.oooooooooo.', '.occNccNcco.', '.occNccNcco.', '.occNccNcco.',
    '.occNccNcco.', '.oooooooooo.', 'occcccccccCo', 'oooooooooooo',
  ],
  piramida: [
    '..........y.', '.....oo..yyy', '....osSo..y.', '...ossSSo...', '..osssSSSo..', '.ossssSSSSo.', 'osssssSSSSSo', 'oooooooooooo',
  ],
  kampus: [
    '.....oo.....', '....oyyo....', '.oooooooooo.', '.ogggggggGo.', '.occcccccCo.', '.ocbbccbbCo.', '.occcccccCo.',
    '.ocboNNobCo.', '.occoNNocCo.', '.oooooooooo.',
  ],
  perpus: [
    '..oooooooo..', '.orrrrrrrco.', '.oooooooooo.', '..obbbbbbco.', '..oooooooooo', '..ogggggggco', '..oooooooooo',
    '.oyyyyyyyco.', '.oooooooooo.',
  ],
  mulai: [   // lengkung mihrab di logo Talqeeh
    '.....yy.....', '....yyyy....', '...yyGGyy...', '..yyGGGGyy..', '.yyGGGGGGyy.', '.yGGGGGwGGy.', '.yGGwGGwwGy.',
    '.yGwwGwwGGy.', '.wwwwwwGGGy.', 'wwGwwGGGGGy.', 'w.GGGGGGGGy.', 'www.......y.',
  ],
  kartu: [
    '..oooooooo..', '..occcccco..', '..ocyyyyco..', '..ocyccyco..', '..ocyyyyco..', '..occcccco..', '..ocggggco..',
    '..occcccco..', '..ocgggcco..', '..occcccco..', '..oooooooo..',
  ],
  kitab: [
    'oooooooooooo', 'occccoocccco', 'ocNNcoocNNco', 'occccoocccco', 'ocNNcoocNNco', 'occccoocccco', 'oggggooggggo', 'oooooooooooo',
  ],
  kejutan: [
    '...oo..oo...', '..oyyooyyo..', '.oooooooooo.', '.orrryyrrro.', '.oooooooooo.', '..orryyrro..', '..orryyrro..',
    '..orryyrro..', '..oooooooo..',
  ],
  ahwah: [
    '...c..c.....', '..c..c......', '...c..c.....', '..oooooooo..', '..ocnnnncooo', '..occcccco.o', '..occcccCooo',
    '...occcCo...', '..oooooooo..', '..osssssso..', '...oooooo...',
  ],
  syuun: [
    '....oooo....', '..oooyyooo..', '..occcccco..', '..ocNNNNco..', '..occcccco..', '..ocNNNNco..', '..occcccco..',
    '..ocNNcrro..', '..occccrro..', '..oooooooo..',
  ],
  uang: [
    'oooooooooooo', 'oggggggggggo', 'ogGgwwwwgGgo', 'ogggwGGwgggo', 'ogGgwwwwgGgo', 'oggggggggggo', 'oooooooooooo',
  ],
  kurma: [
    '..ggg.ggg...', '.gGGgggGGg..', 'gG.gggggGGg.', 'g.gGGgGGg.Gg', '..gG.nn.Gg.g', '..g..nn..g..', '.....nN.....', '.....nn.....',
    '.....nN.....', '.....nn.....', '.....nN.....', '....nnnN....',
  ],
  taksi: [
    '...oooooo....', '..oaaoaaao...', '.ooaaoaaaooo.', 'occcccccccrco', 'occcccccccyco', 'ooNooooooNooo', '..NN.....NN..',
  ],
  rumah: [   // R dan r: atap, diganti warna pemiliknya
    '....o....', '...oRo...', '..oRRro..', '.oRRRRro.', 'oRRRRRrro', 'ooooooooo', '.oconoCo.', '.oconoCo.', '.ooooooo.',
  ],
};
