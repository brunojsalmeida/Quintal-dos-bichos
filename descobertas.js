/* Native-pixel details found along the banks. The ground touches (40, 48). */
(() => {
  'use strict';

  const width = 80, height = 56;
  const scenery = {
    pantanal: {
      x: 17, y: 35,
      colors: { g: '#6b9047', G: '#abc35d', b: '#826947', s: '#62563f', m: '#a78458', h: '#ccb07a', w: '#a7ad83', l: '#d5cf94' },
      rows: [
        '.......G........G......................',
        '........g..g...g...............gg......',
        '........gg.Gg.g.............mmmmmg.....',
        '......gggggGgg...mmmmmmmmmmmmmmbbb.....',
        '........bbbbbbbbmmmmhhhhhhhmmmmmmbb....',
        '....bbbbbmmmmmmmmmhhhhmmmmmmhhmmmmbb...',
        '..bbmmmwwllllllwwwwmmmmmbbbmmmmbbbb....',
        '.bmmmwwwwwwwwwwmmmmmbbbmmmwwwwmmmmmbb..',
        '..bmmmmmmmmbbbmmmmbbmmmmwwllllwwmmmmmb.',
        '....bbbbbmmmmmmmmmmmmbbmmwwwwmmmmmmbbs.',
        '......ssbbbbmmmmmmmbbbmmmmmmmmbbbbbs...',
        '.........ssssbbbbbmmmmmmmbbbbbss.......',
        '................ssbbbbbbbss............'
      ]
    },
    cerrado: {
      x: 24, y: 28,
      colors: { d: '#52593d', a: '#737b47', l: '#9caa67', h: '#b7bd79', v: '#879058', b: '#755940', B: '#a58251', f: '#af86a6', F: '#e7b8c4', p: '#f5cd71' },
      rows: [
        '.................dhhd.............',
        '................dhlad.............',
        '........dhld...dhllad.............',
        '.......dhhhad..dvladd.............',
        '.......dvlhla...daa....dfd........',
        '........dvllad...b...dfFFFfd......',
        '....dllld.ddab...b....FFpFF.......',
        '...dhhllla..db..Bb....dfFfd.......',
        '....dllhhladddb.Bb..Bbd...........',
        '.....dvvllad..Bbb..Bb..dhhhla.....',
        '......dddddd..bBbbBb.dhlllvla.....',
        '...dhhllad..B..bBbbdllllhllad.....',
        '.dhlllllvaadbB..bBb..ddvvadd......',
        '..dvahhlllaadBb.bBbb..............',
        '...dddavaddd..bBbBbb.dhllad.......',
        '...............bbBbbdhlhlad.......',
        '.............ddb.bBadllvad........',
        '.............lhd.bBbdadd..........',
        '...............d.bBbb.............',
        '..............bbbbbBbb............',
        '............bbbb.....bbb..........'
      ]
    },
    amazonia: {
      x: 23, y: 28,
      colors: { d: '#245c49', s: '#287257', m: '#3d8967', g: '#59a365', h: '#8ab771', l: '#a5c47d' },
      rows: [
        '....................dd............',
        '..................dhhd............',
        '.................dhlmd............',
        '.......dd.......dhhmmd............',
        '.......dhhd....dhhgmmd............',
        '....dd.dhlgd..dghgmmsd....dd......',
        '....dggddhlgd.dhgmmsd...dhhd......',
        '.....dhgmdhlgdghgmsd..dhhhmd......',
        '..dd..dhgsdhlgdhmsd..dhhhmmd......',
        '.dhhgd.dhgsdhlghmd..dhhgmmsd......',
        '..dhhgmddhgsdhhmd..dhggmmsd..ddd..',
        '...dhhhgddhgsdhmddhggmmssd.dgghhd.',
        '....dmmhgddhmsdmdhggmsddd.dlhgmd..',
        '....ddmmhggdhmdhdgmmsd.ddhggmsd...',
        '.dgggdddmmhgdhdhmmsdd.dgggmsdd....',
        '..dgghhhgdmmgghmssd.dggmmssd......',
        '...ddmmhhgggghmsddgggmssdd........',
        '.....ddmmmmmhhmggmmmssdd..........',
        '.......ddsmmhhmmmmssdd............',
        '...........dssmmssdd..............',
        '..............dddd................'
      ]
    }
  };

  function paintPixels(ctx, rows, colors, x, y) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const color = colors[row[dx]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    });
  }

  const sceneryTiles = new Map();
  function sceneryTile(biome) {
    if (!sceneryTiles.has(biome)) {
      const tile = document.createElement('canvas');
      tile.width = width;
      tile.height = height;
      const { rows, colors, x, y } = scenery[biome];
      paintPixels(tile.getContext('2d'), rows, colors, x, y);
      sceneryTiles.set(biome, tile);
    }
    return sceneryTiles.get(biome);
  }

  const openWings = [
    '.dd...dd.', 'dhl...lhd', 'dhhldlhhd', '.dllBlld.', '..hdBdhd.', '.dhlBlhd.', '..dd.dd..'
  ];
  const foldedWings = [
    '.d..d.', '.h.dh.', '.lhhl.', '..lBl.', '..dBd.', '.dldd.', '..d...'
  ];
  const butterflies = [
    { x: 37, y: 39, dx: -22, dy: -33, delay: 0,   colors: { d: '#75513e', h: '#ffe392', l: '#e99c47', B: '#594038' } },
    { x: 44, y: 34, dx: 21,  dy: -31, delay: .16, colors: { d: '#2b5456', h: '#b9eee2', l: '#48bec9', B: '#26484b' } },
    { x: 50, y: 39, dx: 24,  dy: -21, delay: .32, colors: { d: '#84565f', h: '#ffe2bd', l: '#f39299', B: '#5e4348' } }
  ];
  function takeFlight(ctx, seconds, reducedMotion) {
    for (const insect of butterflies) {
      const t = (seconds - insect.delay) / 2;
      if (t < 0 || t >= 1) continue;
      const spread = Math.sin(t * Math.PI);
      const x = Math.round(insect.x + insect.dx * t + spread * Math.sin(t * 13) * 3);
      const y = Math.round(insect.y + insect.dy * Math.sin(t * Math.PI / 2) + spread * Math.sin(t * 20) * 2);
      const folded = !reducedMotion && Math.floor((seconds - insect.delay) * 8) % 2;
      const wings = folded ? foldedWings : openWings;
      ctx.globalAlpha = Math.min(1, (1 - t) * 8);
      paintPixels(ctx, wings, insect.colors, x - Math.floor(wings[0].length / 2), y - 2);
    }
    ctx.globalAlpha = 1;
  }

  function scent(ctx, seconds) {
    for (let i = 0; i < 3; i++) {
      const t = (seconds - i * .26) / 1.72;
      if (t < 0 || t >= 1) continue;
      const x = Math.round(47 + 26 * t);
      const y = Math.round(31 - 14 * t - 3 * Math.sin(t * 8 + i));
      ctx.globalAlpha = Math.min(1, t * 8, (1 - t) * 7);
      ctx.fillStyle = '#a67e54';
      ctx.fillRect(x - 3, y + 1, 3, 1);
      ctx.fillRect(x, y, 3, 1);
      ctx.fillStyle = '#ffde93';
      ctx.fillRect(x - 1, y, 2, 1);
      ctx.fillRect(x + 1, y - 1, 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  function clearLayer(canvas) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    return ctx;
  }

  function draw(canvas, biome) {
    clearLayer(canvas).drawImage(sceneryTile(biome), 0, 0);
  }

  function effects(canvas, biome, elapsedSeconds = null, reducedMotion = false) {
    const ctx = clearLayer(canvas);
    if (elapsedSeconds === null || elapsedSeconds >= 2.4) return;
    const time = reducedMotion ? 1.18 : elapsedSeconds;
    if (biome === 'amazonia') takeFlight(ctx, time, reducedMotion);
    if (biome === 'cerrado') scent(ctx, time);
  }

  window.QuintalDescobertas = Object.freeze({ draw, effects });
})();
