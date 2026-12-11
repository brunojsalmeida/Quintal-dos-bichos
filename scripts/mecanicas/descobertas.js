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
  let butterflySheet;
  const groundArt = {
    pantanal: { file: 'poca-de-lama', width: 47, anchorX: .5, anchorY: .56 },
    cerrado: { file: 'lobeira', width: 50, anchorX: .44, anchorY: .99 },
    amazonia: { file: 'folhagem-da-mata', width: 38, anchorX: 100 / 240, anchorY: 156 / 160 }
  };
  let activeCanvas, activeBiome;
  function loadButterflies() {
    if (butterflySheet) return;
    butterflySheet = new Image();
    butterflySheet.src = 'assets/fauna/borboletas.png';
  }
  function takeFlight(ctx, seconds, reducedMotion) {
    for (const [i, insect] of butterflies.entries()) {
      const t = (seconds - insect.delay) / 2;
      if (t < 0 || t >= 1) continue;
      const spread = Math.sin(t * Math.PI);
      const x = Math.round(insect.x + insect.dx * t + spread * Math.sin(t * 13) * 3);
      const y = Math.round(insect.y + insect.dy * Math.sin(t * Math.PI / 2) + spread * Math.sin(t * 20) * 2);
      ctx.globalAlpha = Math.min(1, (1 - t) * 8);
      if (butterflySheet?.naturalWidth === 192) {
        const beat = reducedMotion ? 1 : .21 + .79 * Math.abs(Math.cos(t * (22 + i) + i));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(insect.dx < 0 ? -.46 : .42);
        ctx.scale(beat, 1);
        ctx.drawImage(butterflySheet, i * 64, 0, 64, 52, -6.5, -5, 13, 10);
        ctx.restore();
      } else {
        const folded = !reducedMotion && Math.floor((seconds - insect.delay) * 8) % 2;
        const wings = folded ? foldedWings : openWings;
        paintPixels(ctx, wings, insect.colors, x - Math.floor(wings[0].length / 2), y - 2);
      }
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

  function clearLayer(canvas, scale = 1) {
    if (canvas.width !== width * scale) canvas.width = width * scale;
    if (canvas.height !== height * scale) canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return ctx;
  }

  function draw(canvas, biome) {
    activeCanvas = canvas;
    activeBiome = biome;
    if (biome === 'amazonia') loadButterflies();
    const art = groundArt[biome];
    if (!art.image) {
      art.image = new Image();
      art.image.onload = () => { if (activeBiome === biome) draw(activeCanvas, biome); };
      art.image.src = 'assets/objetos/' + art.file + '.png';
    }
    if (art.image.naturalWidth) {
      const ctx = clearLayer(canvas, 4);
      const h = art.width * art.image.naturalHeight / art.image.naturalWidth;
      ctx.drawImage(art.image, 40 - art.width * art.anchorX, 48 - h * art.anchorY, art.width, h);
      return;
    }
    const ctx = clearLayer(canvas);
    if (scenery[biome]) ctx.drawImage(sceneryTile(biome), 0, 0);
  }

  function effects(canvas, biome, elapsedSeconds = null, reducedMotion = false) {
    const ctx = clearLayer(canvas, biome === 'amazonia' ? 4 : 1);
    if (elapsedSeconds === null || elapsedSeconds >= 2.4) return;
    const time = reducedMotion ? 1.18 : elapsedSeconds;
    if (biome === 'amazonia') takeFlight(ctx, time, reducedMotion);
    if (biome === 'cerrado') scent(ctx, time);
  }

  window.QuintalDescobertas = Object.freeze({ draw, effects });
})();
