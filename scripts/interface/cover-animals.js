/* The cover's own pixels are the sprites. All landmarks use the 1672 × 941 illustration. */
(() => {
  'use strict';

  // Each profile follows the back, shoulders and head. The last y in each
  // column is stationary, so breathing never lifts a paw off the ground.
  const animals = [
    {
      bounds: [210, 413, 306, 222], period: 3.65, phase: .05, rise: 3.8,
      profile: [
        [210,525,597,0],[231,507,603,.30],[261,481,607,.72],[310,470,610,.91],
        [355,472,608,1],[389,452,608,1],[404,432,579,.8],[425,447,553,.66],
        [451,431,546,.61],[478,467,535,.55],[502,481,525,.46],[516,486,519,0]
      ],
      blinkAt: [2.00, 6.71, 11.36], repeat: 15.7,
      eye: {
        box: [438,469,22,16], fur: [421,464,20,14],
        outline: [[439,473],[443,471],[444,469],[452,469],[454,472],[457,474],[457,477],
          [459,479],[458,482],[455,484],[443,484],[440,482],[440,479],[438,478]],
        crease: [[440,476],[443,478],[446,479],[452,479],[455,478],[457,477]],
        ink: '#593419'
      }
    },
    {
      bounds: [604, 305, 420, 289], period: 4.26, phase: .33, rise: 4.3,
      profile: [
        [604,504,531,0],[628,482,528,.14],[685,449,517,.36],[731,434,513,.59],
        [765,419,519,.80],[806,414,518,.92],[851,420,517,1],[882,408,534,1],
        [908,323,525,.76],[927,341,516,.66],[962,322,466,.58],
        [984,384,432,.53],[1006,394,419,.44],[1024,400,420,0]
      ],
      blinkAt: [3.18, 8.63, 13.87], repeat: 18.24,
      eye: {
        box: [942,380,27,14], fur: [923,377,18,12],
        outline: [[942,382],[957,380],[961,380],[964,384],[968,389],
          [966,391],[960,391],[955,393],[948,392],[943,389]],
        crease: [[943,383],[948,384],[953,385],[958,385],[962,386],[967,388]],
        ink: '#58280f'
      }
    },
    {
      bounds: [1138, 399, 340, 245], period: 4.83, phase: .67, rise: 4.1,
      profile: [
        [1138,545,580,0],[1155,539,577,.28],[1178,501,566,.49],
        [1198,421,549,.65],[1221,438,557,.70],[1254,422,578,.73],
        [1284,454,607,.89],[1322,461,609,1],[1370,464,606,.97],
        [1417,474,610,.79],[1448,492,605,.50],[1461,515,591,.27],[1478,532,587,0]
      ],
      blinkAt: [2.58, 8.00, 12.74], repeat: 17.32,
      eye: {
        box: [1214,482,22,17], fur: [1236,471,22,17],
        outline: [[1215,487],[1218,484],[1221,482],[1227,482],[1231,484],[1235,484],
          [1233,489],[1231,491],[1231,495],[1227,498],[1216,498],[1215,495]],
        crease: [[1215,493],[1219,493],[1223,492],[1228,490],[1232,487]],
        ink: '#503c36'
      }
    }
  ];

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  function drawEyelid(ctx, image, eye, halfOpen) {
    const [x,y,w,h] = eye.box;
    ctx.save();
    ctx.beginPath();
    eye.outline.forEach(([px,py], i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image, ...eye.fur, x,y,w,h);
    ctx.strokeStyle = eye.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    eye.crease.forEach(([px,py], i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
    ctx.stroke();
    if (halfOpen) {
      const slit = Math.max(4, Math.round(h * .46));
      ctx.drawImage(image, x,y,w,h, x, y+Math.round((h-slit)*.57), w,slit);
    }
    ctx.restore();
  }

  function animalRenderer(image, animal) {
    const [left,top,width,height] = animal.bounds;
    const poses = [0,1,2].map(lid => {
      const tile = surface(width,height);
      const c = tile.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.translate(-left,-top);
      c.drawImage(image, left,top,width,height, left,top,width,height);
      if (lid) drawEyelid(c,image,animal.eye,lid === 1);
      return tile;
    });

    const strips = [];
    let index = 1;
    for (let x = 0; x < width; x += 6) {
      const w = Math.min(6,width-x), middle = left+x+w/2;
      while (middle > animal.profile[index][0]) index++;
      const a = animal.profile[index-1], b = animal.profile[index];
      const ratio = (middle-a[0]) / (b[0]-a[0]);
      const value = i => a[i]+(b[i]-a[i])*ratio;
      strips.push({x,w, ridge: Math.round(value(1))-top, ground: Math.round(value(2))-top, gain: value(3)});
    }

    const frame = surface(width,height);
    const c = frame.getContext('2d');
    c.imageSmoothingEnabled = false;
    let lastLevel = -1, lastLid = -1;

    return function render(ctx, seconds) {
      if (seconds <= 0) return;
      const cycle = seconds % animal.repeat;
      const blink = animal.blinkAt.find(start => cycle >= start && cycle < start+.26);
      let lid = 0;
      if (blink !== undefined) {
        const age = cycle - blink;
        lid = age < .063 || age > .175 ? 1 : 2;
      }
      const phase = seconds/animal.period + animal.phase;
      const breath = (.5-.5*Math.cos(phase*2*Math.PI)) * Math.min(1,seconds);
      const level = Math.round(breath*8);
      if (level === 0 && lid === 0) return;
      if (level !== lastLevel || lid !== lastLid) {
        const pose = poses[lid];
        c.drawImage(pose,0,0);
        for (const {x,w,ridge,ground,gain} of strips) {
          const lift = Math.round(animal.rise*level/8*gain);
          if (!lift) continue;
          const above = Math.max(0, ridge-14);
          // Compress a narrow band outside the silhouette too, so its
          // original outline is replaced cleanly as the chest rises.
          c.drawImage(pose,x,above,w,ridge-above,x,above,w,ridge-above-lift);
          c.drawImage(pose,x,ridge,w,ground-ridge,x,ridge-lift,w,ground-ridge+lift);
        }
        lastLevel = level;
        lastLid = lid;
      }
      ctx.drawImage(frame,left,top);
    };
  }

  function create(image) {
    const renderers = animals.map(animal => animalRenderer(image,animal));
    return (ctx,seconds) => {
      for (const render of renderers) render(ctx,seconds);
    };
  }
  window.QuintalCoverAnimals = Object.freeze({create});
})();
