/* Painted poses share a 192 × 128 cell. The feet meet the bank at (96, 110). */
(() => {
  'use strict';

  const tileWidth = 192, tileHeight = 128;
  const rows = { side: 0, front: 1, back: 2 };
  const animals = { pantanal: 'capivara', cerrado: 'lobo', amazonia: 'anta' };
  const actionRows = { capivara: 0, lobo: 1, anta: 2 };
  const mouths = {
    pantanal: { low: [153, 105], lifted: [157, 57], pulp: '#ffdb72' },
    cerrado:  { low: [152, 101], lifted: [159, 40], pulp: '#e7d398' },
    amazonia: { low: [154, 106], lifted: [159, 61], pulp: '#fda08e' }
  };

  function prepare(canvas) {
    // Match the original 7:5 playfield sprite box and its vertical foot anchor.
    if (canvas.width !== 196) canvas.width = 196;
    if (canvas.height !== 140) canvas.height = 140;
    const ctx = canvas.getContext('2d');
    ctx.resetTransform();
    ctx.clearRect(0, 0, 196, 140);
    const scale = 1.12;
    ctx.setTransform(scale, 0, 0, scale, 98 - 96 * scale, 120 - 110 * scale);
    ctx.imageSmoothingEnabled = true;
    return ctx;
  }

  function tile(ctx, image, column, row, bob = 0) {
    ctx.drawImage(image, column * tileWidth, row * tileHeight, tileWidth, tileHeight,
      0, bob, tileWidth, tileHeight * (1 - bob / 110));
  }

  function create(repaint) {
    const art = window.QuintalArt;
    const images = new Map();
    const fruits = new Map();

    function load(name, columns) {
      if (!images.has(name)) {
        const image = new Image();
        images.set(name, image);
        image.onload = repaint;
        image.src = 'assets/bichos/' + name + '.png';
      }
      const image = images.get(name);
      return image.naturalWidth === columns * tileWidth &&
        image.naturalHeight === 3 * tileHeight ? image : null;
    }

    function preload(kind) {
      load(kind + '-jogo', 6);
      load('gestos', 3);
    }

    function pose(canvas, kind, frame = -1, view = 'side', blink = false) {
      const image = load(kind + '-jogo', 6);
      if (!image) return art.sprite(canvas, kind, frame, view, blink);
      const resting = frame < 0;
      const column = resting ? Number(blink) : 2 + Math.floor(frame / 2);
      // Four drawn key poses, with a weight shift on each half step. Keep the
      // supporting foot planted while the body rises on the passing poses.
      const bob = !resting && frame % 2 ? (column % 2 ? -1.4 : 1.4) : 0;
      tile(prepare(canvas), image, column, rows[view], bob);
    }

    function jump(canvas, kind) {
      const image = load('gestos', 3);
      if (!image) return pose(canvas, kind, 2);
      tile(prepare(canvas), image, 0, actionRows[kind]);
    }

    function sniff(canvas, progress) {
      const image = load('lobo-jogo', 6);
      if (!image) return art.sniff(canvas, progress);
      const ctx = prepare(canvas);
      const lift = Math.sin(Math.PI * progress) * (3.8 + 1.2 * Math.cos(progress * Math.PI * 8));
      const chest = 77;
      for (let x = 0; x < tileWidth; x += 2) {
        const dy = lift * Math.max(0, Math.min(1, (x - 97) / 47));
        ctx.drawImage(image, x, 0, 2, chest, x, -dy, 2, chest + dy);
      }
      ctx.drawImage(image, 0, chest, tileWidth, tileHeight - chest,
        0, chest, tileWidth, tileHeight - chest);
    }

    function feeding(canvas, biome, progress) {
      const actions = load('gestos', 3);
      const kind = animals[biome];
      const standing = load(kind + '-jogo', 6);
      if (!actions || !standing) return art.feeding(canvas, biome, progress);
      const ctx = prepare(canvas);
      const p = Math.max(0, Math.min(1, progress));
      const bites = art.biteTimes.filter(time => p >= time).length;
      const sinceBite = bites ? p - art.biteTimes[bites - 1] : Infinity;
      const untilBite = bites < art.biteTimes.length ? art.biteTimes[bites] - p : Infinity;
      const lowered = untilBite < .135 || sinceBite < .035;
      const mouth = mouths[biome];
      const [mx, my] = lowered ? mouth.low : mouth.lifted;
      if (p < .085) tile(ctx, standing, 0, 0);
      else tile(ctx, actions, lowered ? 1 : 2, actionRows[kind],
        lowered ? Math.sin(Math.min(1, untilBite / .135) * Math.PI) : -Math.sin(p * Math.PI * 18));

      if (bites < 3) {
        if (!fruits.has(biome)) fruits.set(biome, [0, 1, 2].map(n => art.bittenFruit(biome, n)));
        // First the fruit lies on the ground. After a bite the animal lifts it
        // against its muzzle, showing the newly exposed pulp.
        const top = bites ? my - (bites === 2 ? 18 : 10) : 87;
        const left = mx - (bites ? 9 : 7);
        ctx.drawImage(fruits.get(biome)[bites], left, top, 33, 26);
      }
      if (sinceBite < .10) {
        const t = sinceBite / .10;
        ctx.fillStyle = mouth.pulp;
        ctx.fillRect(mx + 4 + t * 9, my - 3 - 6 * Math.sin(Math.PI * t), 3, 2);
        ctx.fillRect(mx + 1 - t * 6, my + t * 4, 2, 2);
      }
      return bites;
    }
    return { preload, pose, jump, sniff, feeding };
  }

  window.QuintalBichos = Object.freeze({ create });
})();
