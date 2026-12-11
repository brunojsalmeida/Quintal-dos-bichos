/* Weather and fauna use logical map coordinates on the same transparent canvas. */
(() => {
  'use strict';

  const places = {
    pantanal: { atmosphere: breeze, birdTime: 16, birdGap: 3, birdY: .22, birdStart: .55,
      visit: { first: 4, duration: 5.5, interval: 23, travel: .19 } },
    cerrado:  { atmosphere: sand, birdTime: 21, birdGap: 4, birdY: .18, birdStart: .44,
      visit: { first: 5, duration: 2.3, interval: 18, travel: .095 } },
    amazonia: { atmosphere: fallingLeaves, birdTime: 12, birdGap: 4, birdY: .245, birdStart: .62,
      visit: { first: 5, duration: 4, interval: 25, travel: .16 } }
  };
  const turn = Math.PI * 2;
  const birdsByBiome = {
    pantanal: { row: 0, width: 45 }, cerrado: { row: 1, width: 39 }, amazonia: { row: 2, width: 40 }
  };
  const plumage = new Image(), riverLife = new Image();
  let waitingFrame;
  function repaintLoaded() {
    if (waitingFrame) draw(...waitingFrame);
  }
  plumage.onload = riverLife.onload = repaintLoaded;

  // A passage begins and ends beyond the edges, with quiet time before the next one.
  function passage(seconds, duration, gap, initial) {
    return ((seconds + duration * initial) % (duration + gap)) / duration;
  }

  function pixelLine(ctx, x1, y1, x2, y2) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      ctx.fillRect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t), 1, 1);
    }
  }

  function breeze(ctx, w, h, seconds) {
    const progress = passage(seconds, 9, 3, .43);
    if (progress >= 1) return;
    const x = -52 + (w + 104) * progress;
    const y = h * (.425 + .013 * Math.sin(progress * turn)) + 2 * Math.sin(seconds * 1.4);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha = .77 * Math.min(1, progress * 8, (1 - progress) * 8);
    ctx.fillStyle = '#418f90';

    // Build the streak out of single pixels. Its wave travels through the trail.
    const length = 19 + Math.round(5 * Math.sin(progress * Math.PI));
    const amplitude = 2;
    for (let dx = -length; dx <= 4; dx++) {
      const dy = Math.round(amplitude * Math.sin(dx / 8 - seconds * 2));
      ctx.fillRect(dx, dy, 1, 1);
    }
    const tip = Math.round(amplitude * Math.sin(.5 - seconds * 2));
    pixelLine(ctx, 4, tip, 8, tip - 1);
    pixelLine(ctx, 8, tip - 1, 11, tip - 4);
    pixelLine(ctx, 11, tip - 4, 10, tip - 6);
    pixelLine(ctx, 10, tip - 6, 7, tip - 6);
    pixelLine(ctx, 7, tip - 6, 6, tip - 4);
    ctx.fillStyle = '#daf4dc';
    pixelLine(ctx, -length - 6, 4, -length + 1, 4);
    pixelLine(ctx, -length + 2, 4, -length + 8, 5);

    const swell = Math.round(3 + 2 * Math.sin(progress * turn));
    ctx.fillRect(4, 5, swell + 3, 1);
    ctx.fillRect(13, 6, swell, 1);
    ctx.restore();
  }

  const sandColors = ['#f1c77e', '#995d38', '#cd894e', '#f7d898'];
  const sandGusts = [
    { height: .49, phase: .24 }, { height: .71, phase: .8 }, { height: .83, phase: .51 }
  ];

  function sand(ctx, w, h, seconds, stage, bankEdge) {
    ctx.save();
    for (const [gust, track] of sandGusts.entries()) {
      const progress = passage(seconds, 9 - gust, 2, track.phase);
      if (progress >= 1) continue;
      const x = w + 38 - (w + 76) * progress;
      const ground = h * track.height;
      const leftShore = w * bankEdge(track.height*100, false, stage, 'cerrado') / 100;
      const rightShore = w * bankEdge(track.height*100, true, stage, 'cerrado') / 100;
      ctx.globalAlpha = (.66 + gust * .11) * Math.min(1, progress * 12, (1 - progress) * 12);

      // Loose grains bounce at different rates as the little bank of sand spreads.
      for (let i = 0; i < 11; i++) {
        const bounce = Math.abs(Math.sin(seconds * (2.9 + i * .19) + i * 1.7));
        const spread = i * (2.3 + progress * 1.4) + (i * 7 % 5);
        const gx = Math.round(x + spread);
        if (gx > leftShore - 3 && gx < rightShore + 3) continue;
        const gy = Math.round(ground + (i * 5 % 7) - bounce * (2 + (i + gust) % 5));
        ctx.fillStyle = sandColors[(i + gust) % sandColors.length];
        ctx.fillRect(gx, gy, i % 4 === 0 ? 2 : 1, 1);
        if (i % 5 === 0) {
          ctx.fillStyle = '#aa7147';
          ctx.fillRect(gx, gy + 1, 1, 1);
        }
      }
    }
    ctx.restore();
  }

  const leaves = [
    { startX: .14, drift: .15, phase: .31, duration: 7.4, shade: '#47683b', face: '#a6b85f' },
    { startX: .85, drift: -.18, phase: .66, duration: 8.3, shade: '#795a35', face: '#d3a859' },
    { startX: .39, drift: .11, phase: .24, duration: 6.7, shade: '#406445', face: '#8eb66c' },
    { startX: .72, drift: -.14, phase: .87, duration: 9.1, shade: '#64743d', face: '#bac06b' }
  ];

  function fallingLeaves(ctx, w, h, seconds) {
    for (const leaf of leaves) {
      const fall = passage(seconds, leaf.duration, 1.4, leaf.phase);
      if (fall >= 1) continue;
      const sway = fall * turn * 1.8 + leaf.phase * turn;
      const x = Math.round(w * (leaf.startX + leaf.drift * fall) + Math.sin(sway) * Math.min(w * .055, 18));
      const y = Math.round(-6 + fall * (h * .90 + 6) + 2 * Math.sin(sway * 2));
      const tilt = Math.sin(sway);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(tilt < 0 ? -1 : 1, 1);
      ctx.globalAlpha = .94 * Math.min(1, fall * 12, (1 - fall) * 9);
      ctx.fillStyle = leaf.shade;
      // As the leaf turns, the broad blade narrows to its stem and edge.
      if (Math.abs(tilt) < .2) {
        pixelLine(ctx, -1, 4, 1, -3);
        ctx.fillStyle = leaf.face;
        ctx.fillRect(0, -2, 2, 3);
      } else {
        ctx.fillRect(-4, 3, 2, 1);
        ctx.fillRect(-3, 0, 5, 3);
        ctx.fillRect(-2, -2, 6, 4);
        ctx.fillRect(0, -3, 4, 3);
        ctx.fillRect(3, -4, 2, 2);
        ctx.fillStyle = leaf.face;
        ctx.fillRect(-2, 1, 3, 1);
        ctx.fillRect(0, -1, 2, 2);
        ctx.fillRect(2, -2, 2, 1);
      }
      ctx.restore();
    }
  }

  function wingPose(biome, seconds) {
    // The broad wings of the stork and caracara rest level between bouts of flapping.
    const cycle = biome === 'cerrado' ? 6.4 : biome === 'pantanal' ? 4.1 : 2.2;
    const beat = biome === 'cerrado' ? .86 : biome === 'pantanal' ? 1.04 : .52;
    const time = seconds % cycle;
    if (time >= beat * (biome === 'amazonia' ? 3 : 2)) return 1;
    return [0, 1, 2, 1][Math.floor((time % beat) * 4 / beat)];
  }

  function birds(ctx, biome, w, h, seconds) {
    const place = places[biome];
    const backwards = biome === 'cerrado';
    const progress = passage(seconds, place.birdTime, place.birdGap, place.birdStart);
    if (progress >= 1) return;
    const pair = biome === 'amazonia' && w >= 270;
    const margin = pair ? 58 : 22;
    const x = -margin + (w + 2 * margin) * (backwards ? 1 - progress : progress);
    const arc = biome === 'cerrado' ? .032 : .014;
    const flightY = h > w ? Math.max(.265, place.birdY) : place.birdY;
    const y = h * (flightY + arc * Math.sin(progress * turn + 1));
    const count = pair ? 2 : 1;
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(x - i * 35, y + i * 9 + Math.sin(seconds * 1.5 + i) * 1.5);
      if (backwards) ctx.scale(-1, 1);
      ctx.globalAlpha = i ? .83 : .94;
      const pose = wingPose(biome, seconds + i * .19);
      if (plumage.naturalWidth) {
        const bird = birdsByBiome[biome];
        const size = bird.width * (i ? .82 : 1);
        const height = size * 170 / 186;
        ctx.drawImage(plumage, pose * 186, bird.row * 170, 186, 170, -size / 2, -height / 2, size, height);
      } else {
        window.QuintalArt.skyBird(ctx, biome, pose);
      }
      ctx.restore();
    }
  }

  function aquaticVisitor(ctx, biome, w, h, seconds, still) {
    const visit = places[biome].visit;
    const elapsed = still ? visit.duration * .5 : seconds - visit.first;
    if (elapsed < 0) return;
    const progress = (elapsed % visit.interval) / visit.duration;
    if (progress >= 1) return;
    const direction = Math.floor(elapsed / visit.interval) % 2 ? -1 : 1;
    const x = w * (.5 + direction * (progress - .5) * visit.travel);
    const scale = Math.min(1.13, w / 245, h / 190);
    if (riverLife.naturalWidth) {
      window.QuintalFauna.desenhar(ctx, biome, x, h * .447, scale, progress, direction, riverLife);
    }
  }

  function draw(canvas, biome, seconds, still = false, stage = 0, scale = 1, canyon = false, bankEdge = window.QuintalArt.bankEdge) {
    if (!plumage.src) {
      plumage.src = 'assets/fauna/aves.png';
      riverLife.src = 'assets/fauna/rio.png';
    }
    waitingFrame = plumage.complete && riverLife.complete ? null : [canvas, biome, seconds, still, stage, scale, canyon, bankEdge];
    const ctx = canvas.getContext('2d');
    const width = canvas.width / scale, height = canvas.height / scale;
    if (!width || !height || !places[biome]) return;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (!canyon) {
      aquaticVisitor(ctx, biome, width, height, seconds, still);
      places[biome].atmosphere(ctx, width, height, seconds, stage, bankEdge);
    }
    birds(ctx, biome, width, height, seconds);
    ctx.restore();
  }

  window.QuintalAmbiente = Object.freeze({ draw });
})();
