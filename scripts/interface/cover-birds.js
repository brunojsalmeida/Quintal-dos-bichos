/* Coordinates here follow the supplied 1672 × 941 cover painting. */
(() => {
  'use strict';

  const stork = {
    x:400, y:204, w:124, h:83,
    rear: 'M41 6 L45 11 47 15 52 19 55 23 59 24 64 30 68 34 69 36 67 42 64 48 68 52 65 52 58 47 52 45 45 44 42 42 40 36 38 30 37 25 39 19 39 12 Z',
    front: 'M65 50 L67 43 71 36 74 33 76 28 80 25 82 25 85 28 89 25 90 22 94 20 99 20 102 22 105 24 104 26 108 25 111 21 115 20 117 22 115 26 111 28 108 31 103 32 100 35 96 35 92 33 89 34 88 37 84 38 81 43 79 47 76 51 74 55 71 56 Z',
    body: 'M15 41 L18 40 25 41 36 41 39 42 44 43 46 45 53 44 60 46 66 50 72 54 77 55 81 57 83 58 86 57 90 59 93 62 98 64 102 67 105 68 103 70 99 70 95 67 91 65 87 62 85 64 81 63 78 66 74 66 72 68 57 68 54 65 50 64 46 61 42 58 41 54 39 50 36 49 31 48 26 48 22 50 17 52 14 54 12 53 13 51 20 47 24 46 17 45 14 44 Z'
  };
  const flock = [
    {x:1197,y:202,w:47,h:24,pivot:[25,17],shape:'M1 12 L6 8 11 5 16 5 20 7 23 12 26 13 27 8 30 5 35 4 37 2 41 2 44 4 44 7 41 7 38 6 34 7 31 10 30 13 28 15 32 15 36 17 36 19 32 20 27 19 20 19 20 17 22 15 21 13 17 10 12 9 8 10 4 13 3 14 Z'},
    {x:1245,y:175,w:51,h:24,pivot:[27,18],shape:'M2 12 L4 9 8 6 13 5 20 5 22 7 25 9 27 13 29 12 30 8 33 6 34 4 38 2 46 2 48 3 48 7 44 7 43 6 39 6 36 9 35 13 32 15 37 14 42 15 47 18 48 20 44 20 39 18 37 20 33 20 32 21 23 21 22 19 25 16 23 14 19 11 16 10 10 10 6 12 4 14 Z'},
    {x:1300,y:151,w:46,h:25,pivot:[23,19],shape:'M1 9 L4 6 7 5 13 5 15 7 18 9 20 11 22 16 24 16 24 12 26 9 29 7 31 5 35 4 38 3 42 4 43 5 42 8 39 7 36 8 32 10 29 13 28 17 30 17 32 17 37 21 37 23 33 23 29 21 25 21 24 22 18 22 17 20 20 18 19 15 17 13 14 11 13 9 8 9 4 10 2 11 Z'}
  ];

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  function cut(image, bird, path, padding = 0) {
    const canvas = surface(bird.w, bird.h);
    const c = canvas.getContext('2d');
    c.fill(path);
    if (padding) {
      c.lineWidth = padding * 2;
      c.lineJoin = 'round';
      c.stroke(path);
    }
    c.globalCompositeOperation = 'source-in';
    c.drawImage(image, bird.x, bird.y, bird.w, bird.h, 0, 0, bird.w, bird.h);
    return canvas;
  }
  // Reconstruct only the sky under the original silhouettes, sampling the sky
  // on both sides at the same altitude. No pixel read-back is needed on file://.
  function skyBehind(image, bird, shapes) {
    const canvas = surface(bird.w, bird.h);
    const layer = surface(bird.w, bird.h);
    const c = canvas.getContext('2d');
    const l = layer.getContext('2d');
    c.drawImage(image, bird.x + bird.w - 1, bird.y, 1, bird.h, 0, 0, bird.w, bird.h);
    l.drawImage(image, bird.x, bird.y, 1, bird.h, 0, 0, bird.w, bird.h);
    if (bird === stork) {
      // A cloud enters the lower left of this crop. Sample beyond its tip.
      l.drawImage(image, bird.x + 33, bird.y + 55, 1, bird.h - 55, 0, 55, bird.w, bird.h - 55);
    }
    l.globalCompositeOperation = 'destination-in';
    const fade = l.createLinearGradient(0,0,bird.w,0);
    fade.addColorStop(0,'#000');
    fade.addColorStop(1,'transparent');
    l.fillStyle = fade;
    l.fillRect(0,0,bird.w,bird.h);
    c.drawImage(layer,0,0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0,0,bird.w,bird.h);
    l.fillStyle = '#000';
    l.lineJoin = 'round';
    for (const [width,opacity] of [[13,.16],[10,.4],[7,.7],[4,1]]) {
      l.lineWidth = width;
      l.globalAlpha = opacity;
      for (const shape of shapes) l.stroke(shape);
    }
    for (const shape of shapes) l.fill(shape);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(layer,0,0);
    return canvas;
  }
  function wing(ctx, image, pivotX, pivotY, fold, tilt) {
    ctx.save();
    ctx.translate(pivotX,pivotY);
    ctx.rotate(tilt);
    ctx.scale(1 + fold * .05, 1 - fold);
    ctx.drawImage(image,-pivotX,-pivotY);
    ctx.restore();
  }

  // Move the perched bird's head a few native pixels while its claws stay
  // anchored to the branch. The boundary of every painted frame is stationary.
  function perchedFrames(image) {
    const x=176, y=69, w=82, h=77;
    const original = surface(w,h);
    original.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
    return [0,1,2,3].map(rise => {
      const canvas = surface(w,h);
      const c = canvas.getContext('2d');
      for (let col=0; col<w; col++) {
        const lift = Math.round(rise * Math.min(1,col/40,(w-1-col)/10));
        c.drawImage(original,col,0,1,10,col,0,1,10-lift);
        c.drawImage(original,col,10,1,37,col,10-lift,1,37);
        c.drawImage(original,col,47,1,h-47,col,47-lift,1,h-47+lift);
      }
      return canvas;
    });
  }

  function create(image) {
    const backPath = new Path2D(stork.rear);
    const bodyPath = new Path2D(stork.body);
    const wingPath = new Path2D(stork.front);
    const back = cut(image,stork,backPath,.6);
    const body = cut(image,stork,bodyPath,.6);
    const front = cut(image,stork,wingPath,.6);
    const clearStork = skyBehind(image,stork,[backPath,bodyPath,wingPath]);
    const silhouettes = flock.map(bird => {
      const path = new Path2D(bird.shape);
      return {bird, sprite:cut(image,bird,path,.6), sky:skyBehind(image,bird,[path])};
    });
    const perched = perchedFrames(image);
    return function draw(ctx,t) {
      if (t <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const bob = Math.round(1.5 - 1.5*Math.cos(t*1.68));
      if (bob) ctx.drawImage(perched[bob],176,69);
      ctx.drawImage(clearStork,stork.x,stork.y);
      ctx.save();
      ctx.translate(stork.x - Math.round(31*Math.sin(t*.31)), stork.y + Math.round(4*Math.sin(t*.65)));
      const beat = (1-Math.cos(t*5.8))/2;
      wing(ctx,back,69,51,beat*.46,-beat*.12);
      ctx.drawImage(body,0,0);
      wing(ctx,front,71,53,beat*.47,beat*.25);
      ctx.restore();
      for (const {bird,sky} of silhouettes) ctx.drawImage(sky,bird.x,bird.y);
      silhouettes.forEach(({bird,sprite},i) => {
        const flap = (1-Math.cos(t*(4.8+i*.41)+i*.85))/2;
        const dx = Math.round(17*Math.sin(t*.33+i*.14) - 17*Math.sin(i*.14));
        const dy = Math.round(3*Math.sin(t*.78+i) - 3*Math.sin(i));
        const [px,py] = bird.pivot;
        ctx.save();
        ctx.translate(bird.x+dx+px,bird.y+dy+py);
        ctx.rotate(.025*Math.sin(t*.9+i));
        ctx.scale(1+flap*.06,1-flap*.54);
        ctx.drawImage(sprite,-px,-py);
        ctx.restore();
      });
      ctx.restore();
    };
  }
  window.QuintalCoverBirds = Object.freeze({create});
})();
