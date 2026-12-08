/* Three neighbouring views for the title screen. The animals share their in-game sprites. */
(() => {
  'use strict';

  const width = 200;
  const height = 124;
  const places = {
    pantanal: {
      animal: 'capivara', crop: 0, grass: '#78a756', light: '#b7ce73',
      shade: '#507c4b', ink: '#305e4a', flower: '#ffe39a', bank: [96, 91, 87, 88, 94, 98]
    },
    cerrado: {
      animal: 'lobo', crop: 15, grass: '#daa768', light: '#f3cd85',
      shade: '#b98353', ink: '#835e43', flower: '#f18e83', bank: [98, 92, 88, 86, 89, 94]
    },
    amazonia: {
      animal: 'anta', crop: 168, grass: '#5e956d', light: '#99be83',
      shade: '#447b59', ink: '#2b614d', flower: '#f2aa75', bank: [94, 90, 86, 87, 91, 94]
    }
  };

  function patch(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // A short scanline fill keeps the small foreground plants and slopes on the pixel grid.
  function shape(ctx, points, color) {
    const ys = points.map(point => point[1]);
    ctx.fillStyle = color;
    for (let y = Math.max(0, Math.min(...ys)); y < Math.min(height, Math.max(...ys)); y++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 > y + .5) !== (y2 > y + .5)) {
          cuts.push(Math.round(x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1)));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) ctx.fillRect(cuts[i], y, cuts[i + 1] - cuts[i], 1);
    }
  }

  function shore(ctx, place) {
    // Every panel's shore meets the next at the same height.
    const contour = place.bank.map((y, i) => [i * 40, y]);
    const base = [[width, height], [0, height]];
    shape(ctx, [...contour.map(([x, y]) => [x, y - 2]), ...base], place.ink);
    shape(ctx, [...contour, ...base], place.light);
    shape(ctx, [...contour.map(([x, y], i) => [x, y + (i % 2 ? 2 : 4)]), ...base], place.grass);
    shape(ctx, [[0,114],[17,110],[33,109],[51,112],[67,111],[84,115],[106,117],
      [126,116],[139,112],[155,112],[168,109],[181,108],[200,110], ...base], place.shade);
    // Sparse, shallow strokes suggest blades and ridges without camouflaging the animal.
    const grassMarks = [[8,106,3],[14,107,2],[25,102,4],[36,108,2],[44,115,4],
      [49,114,2],[61,96,5],[74,109,3],[81,109,2],[93,117,4],[102,114,3],
      [120,107,3],[124,106,2],[136,116,5],[148,96,2],[154,105,5],[161,105,2],
      [172,113,4],[178,112,2],[189,103,3]];
    for (const [x, y, length] of grassMarks) {
      patch(ctx, x, y, length, 1, place.light);
    }
  }

  function reed(ctx, x, y, length, place, cattail) {
    shape(ctx, [[x-1,y],[x-8,y-12],[x-4,y-9],[x,y-4],[x+1,y-length],
      [x+3,y-length-1],[x+2,y-4],[x+8,y-12],[x+6,y-6],[x+2,y]], place.ink);
    patch(ctx, x + 1, y - length, 1, length - 2, place.light);
    if (cattail) {
      patch(ctx, x, y - length - 3, 3, 7, '#6b533d');
      patch(ctx, x, y - length - 3, 1, 4, '#b79055');
    }
  }

  function leaves(ctx, x, y, direction, place) {
    const blades = [
      [[0,0],[0,-9],[3,-20],[7,-27],[8,-20],[5,-9],[2,-1]],
      [[0,0],[3,-8],[11,-17],[20,-21],[16,-13],[8,-5]],
      [[2,0],[9,-6],[19,-10],[27,-9],[21,-5],[9,-1]]
    ];
    for (const blade of blades) {
      shape(ctx, blade.map(([bx, by]) => [x + direction * bx, y + by]), place.ink);
    }
    patch(ctx, x + direction * 4, y - 17, 1, 6, place.grass);
    patch(ctx, x + direction * 11 - 1, y - 13, 3, 1, place.grass);
    patch(ctx, x + direction * 18 - 2, y - 7, 5, 1, place.grass);
  }

  function frameHorizon(ctx, biomeId) {
    // Keep one characteristic silhouette inside the narrow central crop used on phones.
    if (biomeId === 'pantanal') {
      shape(ctx, [[58,64],[60,55],[60,48],[62,43],[64,43],[62,52],[62,58],[60,64]], '#64856b');
      shape(ctx, [[62,44],[55,40],[50,41],[55,38],[60,39],[58,35],[54,33],[59,34],
        [63,39],[65,33],[69,31],[66,35],[65,40],[72,36],[77,37],[73,38],
        [67,42],[72,41],[77,45],[73,43],[67,43],[67,48],[64,46],[62,44]], '#608f75');
    } else if (biomeId === 'cerrado') {
      shape(ctx, [[65,63],[66,56],[63,50],[63,46],[60,44],[62,43],[66,46],
        [67,51],[70,47],[71,42],[73,43],[72,49],[69,54],[69,63]], '#8b6347');
      shape(ctx, [[50,44],[54,42],[53,40],[58,38],[61,39],[63,36],[70,37],
        [73,34],[77,35],[78,37],[83,38],[85,41],[80,43],[73,42],[69,45],
        [63,45],[59,44],[54,46],[50,46]], '#a47c50');
      patch(ctx, 57, 40, 5, 1, '#d4a35e');
      patch(ctx, 73, 36, 5, 1, '#d4a35e');
    } else {
      shape(ctx, [[0,0],[97,0],[95,4],[89,4],[86,8],[78,8],[73,11],[66,10],
        [61,15],[54,14],[47,19],[39,19],[36,22],[24,21],[18,24],[11,23],[6,27],[0,26]], '#427c61');
      shape(ctx, [[0,0],[85,0],[81,3],[74,4],[68,7],[61,6],[58,10],[51,10],
        [47,13],[38,14],[34,16],[26,15],[18,20],[12,18],[5,22],[0,21]], '#285e49');
      shape(ctx, [[63,10],[65,9],[64,21],[66,23],[69,23],[65,25],[62,23]], '#427c61');
    }
  }

  function draw(canvas, friend, biomeId) {
    const place = places[biomeId];
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const landscape = document.createElement('canvas');
    window.QuintalArt.scene(landscape, biomeId);
    if (biomeId === 'amazonia') {
      // One visible sun, over the central savanna, anchors the panorama.
      landscape.getContext('2d').drawImage(landscape, 248, 15, 31, 32, 286, 15, 31, 32);
    }
    ctx.drawImage(landscape, place.crop, 0, 312, 196, 0, 0, width, height);
    frameHorizon(ctx, biomeId);
    shore(ctx, place);

    shape(ctx, [[70,99],[79,97],[119,97],[130,99],[123,102],[78,102]], place.shade);
    const sprite = document.createElement('canvas');
    window.QuintalArt.sprite(sprite, place.animal);
    friend.width = width;
    friend.height = height;
    const hero = friend.getContext('2d');
    hero.imageSmoothingEnabled = false;
    hero.drawImage(sprite, 55, 39, 90, 64);

    if (biomeId === 'amazonia') {
      leaves(ctx, 4, 118, 1, place);
      leaves(ctx, 196, 117, -1, place);
      for (const [x, y] of [[151,99],[157,101]]) {
        patch(ctx, x, y, 4, 3, place.flower);
        patch(ctx, x + 2, y - 1, 2, 1, place.ink);
      }
    } else {
      for (const [x, y, length] of [[5,121,22],[13,117,15],[27,120,9],
        [167,119,10],[177,116,16],[190,120,23],[198,119,13]]) {
        reed(ctx, x, y, length, place, biomeId === 'pantanal' && length > 18);
        if (biomeId === 'cerrado' && length > 12) {
          patch(ctx, x - 1, y - length - 2, 6, 3, place.flower);
          patch(ctx, x + 1, y - length - 3, 2, 2, '#ffe5a1');
        }
      }
    }
  }

  window.QuintalTitleArt = Object.freeze({ draw });
})();
