/* Weather for the final clearing. All motion follows the game's pausable clock. */
(() => {
  'use strict';

  const turn = Math.PI * 2;
  // Lay out the same drops and dust grains on every visit. Redrawing a paused
  // frame (or resizing the playfield) never advances a particle.
  let seed = 7241;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const particles = Array.from({ length: 142 }, () => ({
    x: random(), y: random(), depth: random(), pace: random(), phase: random()
  }));
  const puddles = [
    [.12, .65, .055], [.29, .87, .074], [.43, .73, .039],
    [.58, .94, .080], [.81, .77, .053], [.91, .60, .028]
  ];
  const fractional = value => value - Math.floor(value);

  function tint(ctx, w, h, top, middle, bottom) {
    const haze = ctx.createLinearGradient(0, 0, 0, h);
    haze.addColorStop(0, top);
    haze.addColorStop(.55, middle);
    haze.addColorStop(1, bottom);
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h);
  }

  function pools(ctx, w, h, seconds) {
    const growth = .26 + .74 * (1 - Math.exp(-seconds / 7));
    for (const [i, [u, v, size]] of puddles.entries()) {
      const x = u * w, y = v * h;
      const rx = Math.max(6, w * size) * growth;
      const ry = Math.max(1.3, rx * .15);
      ctx.beginPath();
      for (let j = 0; j < 26; j++) {
        const a = turn * j / 26;
        const edge = 1 + .13 * Math.sin(3 * a + i) + .12 * Math.cos(5 * a - i);
        const px = Math.round(x + rx * Math.cos(a) * edge);
        const py = Math.round(y + ry * Math.sin(a) * edge);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(43,95,110,.53)';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(182,224,222,.58)';
      ctx.fillRect(x - rx * .84, y - ry * .49, rx * .86, .8);
      ctx.fillRect(x + rx * .24, y + ry * .39, rx * .43, 1);
      const ripple = fractional(seconds * .75 + i * .372);
      ctx.strokeStyle = 'rgba(209,241,232,' + (.74 * Math.sin(ripple * Math.PI)) + ')';
      ctx.lineWidth = .8;
      ctx.beginPath();
      ctx.ellipse(x + rx * .11, y, 1 + rx * .62 * ripple, .3 + ry * .76 * ripple, 0, .18, 5.98);
      ctx.stroke();
      ctx.restore();
    }
  }

  function rain(ctx, w, h, seconds, heavy) {
    const count = Math.min(particles.length, Math.max(40, Math.ceil(w * h / (heavy ? 1630 : 3120))));
    const slant = heavy ? .12 : .30;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const fall = fractional(p.y + seconds * (.40 + .32 * p.pace) * (heavy ? 1.17 : 1));
      const length = (heavy ? 6.5 : 3.6) + p.depth * (heavy ? 7.5 : 4.1);
      const y = -length + (h + 2 * length) * fall;
      const x = fractional(p.x - fall * h / w * slant) * w;
      ctx.strokeStyle = 'rgba(216,239,239,' + (.28 + .44 * p.depth) + ')';
      ctx.lineWidth = (heavy ? .72 : .58) + .46 * p.depth;
      ctx.beginPath();
      ctx.moveTo(x + slant * length, y - length);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (heavy && p.depth > .67) {
        ctx.fillStyle = '#d9ebda';
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
  }

  function downpour(ctx, w, h, seconds) {
    // A distant curtain hangs in front of the canopy. It tapers out before
    // reaching the building site, while the larger drops cross the clearing.
    ctx.save();
    ctx.scale(w, h);
    const curtain = ctx.createLinearGradient(0, 0, 0, .65);
    curtain.addColorStop(0, 'rgba(184,213,203,.20)');
    curtain.addColorStop(.68, 'rgba(180,210,201,.09)');
    curtain.addColorStop(1, 'rgba(180,210,201,0)');
    ctx.fillStyle = curtain;
    for (let i = 0; i < 7; i++) {
      const x = i * .19 - .07 + .016 * Math.sin(seconds * .2 + i * 2);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + .083, 0);
      ctx.lineTo(x + .012, .65);
      ctx.lineTo(x - .068, .59);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    rain(ctx, w, h, seconds, true);
    for (let i = 0; i < 19; i++) {
      const p = particles[i], splash = fractional(seconds * (.81 + .28 * p.pace) + p.phase);
      if (splash > .52) continue;
      const t = splash / .52;
      const x = p.x * w, y = (.57 + .41 * p.y) * h;
      const radius = 1 + 3 * p.depth;
      ctx.fillStyle = 'rgba(219,239,216,' + (.70 * (1 - t)) + ')';
      ctx.fillRect(x - t * radius, y - Math.sin(t * Math.PI) * radius, 1, 1);
      ctx.fillRect(x + t * radius, y - Math.sin(t * Math.PI) * radius * .78, 1, 1);
    }
  }

  const earthColors = ['#c38851', '#deb47b', '#f2cb8c', '#af7945'];
  // Keep the dust close to the ground. The warm puffs travel with the loose grains.
  const dustPuff = document.createElement('canvas');
  dustPuff.width = 48;
  dustPuff.height = 16;
  const puff = dustPuff.getContext('2d');
  for (const [x, y, radius] of [[10,11,6],[18,9,8],[26,7,7],[31,11,5],[39,12,4]]) {
    const cloud = puff.createRadialGradient(x,y,0,x,y,radius);
    cloud.addColorStop(0, 'rgba(255,218,157,.78)');
    cloud.addColorStop(.56, 'rgba(226,173,105,.48)');
    cloud.addColorStop(1, 'rgba(192,130,72,0)');
    puff.fillStyle = cloud;
    puff.fillRect(x-radius, y-radius, radius*2, radius*2);
  }
  function dust(ctx, w, h, seconds) {
    const intensity = ctx.globalAlpha;
    const ground = [.57, .75, .88];
    for (const [i, lane] of ground.entries()) {
      const cycle = fractional(seconds / (4.4 + i * .8) + .28 + i * .31);
      const head = (1.28 - 1.68 * cycle) * w;
      const pulse = Math.sin(Math.PI * cycle);
      const width = w * (.11 + .12 * pulse);
      const height = h * (.033 + .028 * pulse);
      ctx.globalAlpha = intensity * pulse * .77;
      ctx.drawImage(dustPuff, head - width * .42, lane * h - height * .74, width, height);
      for (let j = 0; j < 28; j++) {
        const p = particles[i * 28 + j];
        const spread = .07 + .24 * pulse;
        const x = head + (p.x - .5) * w * spread;
        const bounce = Math.abs(Math.sin(seconds * (2 + p.pace * 4) + turn * p.phase));
        const y = h * (lane + (p.y - .5) * .043 - bounce * (.008 + .038 * p.depth) * pulse);
        ctx.fillStyle = earthColors[j % earthColors.length];
        ctx.globalAlpha = intensity * pulse * (.38 + .45 * p.depth);
        ctx.fillRect(Math.round(x), Math.round(y), 1 + 2.2 * p.depth, .7 + .8 * p.depth);
      }
    }
    ctx.globalAlpha = intensity;
  }

  function draw(canvas, biome, seconds, reducedMotion = false) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width, height = canvas.height;
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    const time = reducedMotion ? 7.35 : Math.max(0, seconds);
    if (width && height && time > 0) {
      const pixel = Math.max(1, width / 780, height / 420);
      const w = width / pixel, h = height / pixel;
      ctx.scale(pixel, pixel);
      const fade = Math.min(1, time / 1.8);
      ctx.globalAlpha = fade;
      if (biome === 'cerrado') {
        tint(ctx, w, h, 'rgba(161,100,53,.13)', 'rgba(223,173,99,.21)', 'rgba(223,165,87,.13)');
        dust(ctx, w, h, reducedMotion ? 4.98 : time);
      } else if (biome === 'pantanal') {
        tint(ctx, w, h, 'rgba(49,72,105,.34)', 'rgba(85,113,129,.14)', 'rgba(65,101,108,.11)');
        pools(ctx, w, h, time);
        rain(ctx, w, h, time, false);
      } else if (biome === 'amazonia') {
        tint(ctx, w, h, 'rgba(25,58,74,.41)', 'rgba(52,86,91,.20)', 'rgba(42,78,72,.14)');
        downpour(ctx, w, h, time);
      }
    }
    ctx.restore();
  }

  window.QuintalClima = Object.freeze({ draw });
})();
