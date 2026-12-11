/* Canyon backdrops use the same native pixels and plant silhouettes as the river. */
(() => {
  'use strict';

  const { playSky, landscape } = window.QuintalArt;
  const { colors, prepare, rect, poly, ridge, noise, palm, tree, tuft, reed } = landscape;
  const landforms = {
    pantanal: { face: '#9e7150', sun: '#bd905f', shade: '#795b49', deep: '#594c40', seam: '#ab8056', root: '#72543b' },
    cerrado: { face: '#b27650', sun: '#d99a64', shade: '#935e46', deep: '#6e493e', seam: '#cd8d5c', root: '#72503a' },
    amazonia: { face: '#866c56', sun: '#a68765', shade: '#695748', deep: '#4a4c3e', seam: '#94795e', root: '#5b4a38' }
  };
  const bends = {
    pantanal: [
      [[48,36,2],[56,40,3],[63,45,5],[43,50,8],[39,57,14],[54,66,22],[52,83,29],[44,101,43]],
      [[66,36,2],[58,41,3],[39,44,5],[39,49,5],[60,55,8],[61,61,14],[44,72,19],[39,83,22],[57,101,41]]
    ],
    cerrado: [
      [[49,38,1],[56,42,1],[61,48,2],[49,54,2],[53,64,3],[42,75,4],[53,88,6],[44,101,7]],
      [[54,43,1],[55,49,2],[54,53,3],[46,62,3],[49,73,4],[55,87,5],[49,101,7]]
    ],
    amazonia: [
      [[57,35,2],[52,41,3],[42,46,6],[47,52,8],[59,62,12],[54,75,17],[38,89,20],[45,101,30]],
      [[36,35,2],[45,40,3],[60,45,4],[57,50,6],[41,55,8],[43,62,12],[58,74,18],[58,89,21],[48,101,29]]
    ]
  };

  // Short curves between the survey points round off the bends in the water.
  function riverCurve(points) {
    const curve = [];
    for (let i=0; i<points.length-1; i++) {
      const prev=points[Math.max(0,i-1)], a=points[i], b=points[i+1], next=points[Math.min(points.length-1,i+2)];
      for (let j=0; j<5; j++) {
        const t=j/5, k=t*t*(3-2*t);
        curve.push(a.map((v,n) => n===1 ? v+(b[n]-v)*t :
          v*(1-k)+b[n]*k+.5*t*(1-t)*((1-t)*(b[n]-prev[n])-t*(next[n]-v))));
      }
    }
    return [...curve, points[points.length-1]];
  }

  function draw(canvas, biome, stage, cssWidth, cssHeight) {
    if (!(cssWidth > 0 && cssHeight > 0)) return;
    const pixel = Math.max(1.5, cssWidth / 576, cssHeight / 400);
    const w = Math.max(1, Math.round(cssWidth / pixel)), h = Math.max(1, Math.round(cssHeight / pixel));
    const c = prepare(canvas, w, h), p = colors[biome], stone = landforms[biome];
    const x = pct => Math.round(w * pct / 100), y = pct => Math.round(h * pct / 100);
    const shape = (points, ink) => poly(c, points.map(([a,b]) => [x(a),y(b)]), ink);
    const scale = Math.max(.62, Math.min(1.55, w / 405, h / 200));
    const forest = biome === 'amazonia', dry = biome === 'cerrado';
    const seed = (forest ? 1907 : dry ? 503 : 1271) + stage * 103;
    const random = noise(seed);

    playSky(c, biome, w, h, stage ? 39 : 0);
    rect(c, 0, y(35), w, h, p.farLight);
    ridge(c, y(35), y(forest ? 8 : 4), seed + 7, p.hills, Math.max(7, x(5)), w, y(37));
    if (dry) {
      const peaks = stage
        ? [[-2,33],[7,29],[14,29],[18,23],[29,23],[33,30],[40,33],[58,35],[64,29],[72,27],[81,20],[87,20],[94,28],[102,29]]
        : [[-2,31],[5,31],[12,25],[15,24],[22,24],[26,30],[35,32],[47,33],[56,28],[61,28],[65,24],[78,24],[82,28],[93,30],[102,27]];
      shape([...peaks,[102,38],[-2,38]], p.hills);
      shape([[59,36],[67,31],[78,31],[80,28],[88,28],[93,33],[102,32],[102,39],[59,39]], p.ridge);
    }
    const distant = { ...p, leaf: p.far, leafDark: p.ridge, leafShade: p.ridge, leafLit: p.farLight, bark: p.ridge, barkLight: p.far };
    for (let px = -4; px < w + 6; px += Math.max(3, Math.round((forest ? 7 : 15) * scale * (.8 + random())))) {
      const py = y(35 + random() * 1.5);
      if (!dry && !forest) palm(c, px, py, (.15 + random() * .15) * scale, p, true);
      else {
        const height = (forest ? 10 + random() * 8 : 5 + random() * 5) * scale;
        tree(c, px, py, height, height * .6, distant, seed + px);
      }
    }

    // The far river bends at a different place on each crossing. Its banks spread
    // toward the bottom of the picture, well below the two playable ledges.
    const bend = riverCurve(bends[biome][stage]);
    const banks = (extra = 0) => [...bend.map(([a,b,r]) => [a-r-extra,b]),
      ...bend.slice().reverse().map(([a,b,r]) => [a+r+extra,b])];
    shape([[0,46],[15,42],[36,45],[54,42],[80,44],[100,41],[100,101],[0,101]], dry ? '#c29870' : forest ? '#709573' : '#8eaf79');
    shape(banks(dry ? 1.6 : .75), dry ? '#ae835d' : p.far);
    shape(banks(), dry ? '#8ba7a0' : p.water[1]);
    const groves = { ...distant, bark: p.far, leafDark: p.far, leafShade: p.far, leaf: p.farLight };
    for (let i = 1; i < bend.length; i++) {
      const [cx, cy, r] = bend[i], [ax, ay, ar] = bend[i-1];
      for (let j = 0; j < Math.round((cy-ay)*w/150); j++) {
        const t = random(), mid = ax + (cx-ax)*t, width = ar + (r-ar)*t;
        const sx = mid + (random() * 1.8 - .9) * width;
        rect(c, x(sx), y(ay+(cy-ay)*t), Math.max(1, Math.min(x(width)*.2, (1+random()*3)*scale)), 1, dry ? '#abc3b5' : p.ripple[i>4 ? 2 : 1]);
      }
      if (cy>67 || i%2===0) continue;
      for (const side of [-1,1]) {
        const px=x(cx+side*(r+3+random()*7)), py=y(cy);
        if (forest) {
          for (let n=0; n<3; n++) {
            const size=(3.5+random()*6+(cy-35)*.18)*scale;
            tree(c,px+n*2,py,size,size*.68,groves,seed+i*9+n);
          }
        } else if (dry) {
          tuft(c,px,py,'#ae825b',2*scale);
          rect(c,px+4,py+1,2,1,'#d0ad78');
        } else {
          const size=(1.5+(cy-35)*.09)*scale;
          tuft(c,px,py,p.far,size);
          tuft(c,px+3*scale,py,p.farLight,size);
        }
      }
    }
    if (dry && stage) {
      shape([[27,41],[35,39],[47,40],[53,42],[58,42],[65,40],[75,40],[73,46],[63,48],[56,48],[50,47],[40,48],[34,45]], '#ba8d68');
      shape([[28,41],[36,39],[47,40],[53,42],[58,42],[65,40],[75,40],[72,42],[61,43],[56,44],[51,44],[47,42],[34,42]], '#d0a773');
      shape([[54.6,43.7],[56,43.7],[55.6,46],[56.7,49.5],[54.1,49.7],[54.8,46.4]], '#a4c6bd');
      rect(c, x(55), y(44), Math.max(1,x(.45)), y(4.5), '#c5d8bc');
      rect(c, x(53.7), y(49.6), Math.max(2,x(3.5)), 1, '#b9cfb7');
    } else if (!dry && !forest) {
      const islandX = stage ? 68 : 29;
      shape([[islandX-12,46],[islandX-5,45.6],[islandX+2,44.6],[islandX+10,45.5],[islandX+8,46.1],[islandX-6,46.6]], '#d3c690');
      for (let i = 0; i < 4; i++) palm(c, x(islandX-1+i*1.4), y(45.4), (.13 + .11*random()) * scale, p, true);
    }

    // Paint a whole rock face in its jagged silhouette. Insets retreat into
    // shadow under the overhang; large facets break up the shallow soil bands.
    function cliff(right) {
      c.save();
      if (right) { c.translate(w,0); c.scale(-1,1); }
      const edge = stage
        ? [[32,60],[32,65],[30.2,65],[30.2,71],[27.8,72],[29,76],[27,80],[28.4,85],[32,86],[32,92],[34,95],[35,101]]
        : [[32,60],[32,64],[30.6,65],[30.6,70],[28.3,72],[28.3,79],[30.5,81],[30.5,86],[33.4,89],[33.4,94],[36.6,98],[37,101]];
      const wall = [[-1,60],[32,60],...edge.slice(1).map(([a,b],i) =>
        [a+(right ? 1.35*Math.sin(i*.65) : 0)+(dry ? 0 : Math.sin(i*.9)*.8), b]),[-1,101]];
      shape(wall, stone.face);
      c.save();
      c.beginPath();
      wall.forEach(([a,b], i) => i ? c.lineTo(x(a),y(b)) : c.moveTo(x(a),y(b)));
      c.closePath();
      c.clip();
      shape([[18,60],[27,60],[25,67],[24,67],[23,75],[20,77],[21,82],[17,84],[15,91],[13,91],[11,101],[0,101],[3,91],[4,84],[9,81],[9,73],[14,71]], stone.sun);
      shape([[31,60],[34,60],[41,101],[24,101],[24,96],[23,92],[25,88],[24,82],[26,80],[25.5,74],[28,72],[28,68],[30,67]], stone.shade);
      shape([[32,64],[34,64],[41,101],[31,101],[30,96],[32,91],[31,88],[28,85],[28,78],[29,77],[29,72],[31,69]], stone.deep);
      shape([[-2,80],[4,79],[7,78],[12,78],[15,76],[22,76],[22,77],[16,77.5],[13,79.5],[5,80],[0,82]], stone.seam);
      shape([[3,94],[9,94],[15,92],[17,89.7],[24,89],[27,87.5],[25,90],[19,91],[16,94],[9,95.1],[3,96]], stone.seam);
      for (let i=0; i<w*h/380; i++) {
        const px=random()*x(35), py=y(62+random()*39);
        rect(c,px,py,1+random()*4*scale,1,random()>.46 ? stone.seam : stone.shade);
      }
      if (dry) {
        for (const [a,b] of [[4,73],[16,86],[22,70],[9,95],[30,77]]) {
          shape([[a-4,b],[a,b-.4],[a+2,b-1.4],[a+4,b-1.4],[a+2,b-.4],[a,b+.9],[a-4,b+1.1]], stone.sun);
        }
      } else {
        // Exposed roots follow the eroded clay from the grass down the face.
        for (const [a, length] of (forest ? [[4,15],[13,12],[20,17],[27,10]] : [[4,8],[17,7],[26,11]])) {
          const b=62.6-a*.06+(right?.9:0);
          shape([[a-.65,b],[a+.4,b],[a+.25,b+2.7],[a-.6,b+5],[a-.25,b+6],[a-.55,b+length],[a-.9,b+length+.8],[a-1.1,b+6],[a-1.35,b+5]],stone.root);
          shape([[a-.65,b+4],[a-1.1,b+6],[a-2.5,b+7.2],[a-2.7,b+9],[a-2.8,b+7],[a-1.65,b+5.8]],stone.root);
        }
      }
      c.restore();

      const lip = [[-1,64],[6,63.4],[12,64],[18,62.5],[23,62.5],[25,61],[29,61],[30,60],[32,60]];
      shape([...lip,[32,62],[29.5,62],[27,63.4],[24,63.6],[21,65],[16,65.4],[13,66],[8,65.5],[4,66],[-1,66]], stone.deep);
      shape([[-1,49],[6,47],[13,48],[18,50],[20.5,51],[24,51.8],[26,54],[29.5,54.6],[30,56],[32,56.6],[32,60],...lip.slice(0,-1).reverse()],p.grass);
      shape([[-1,57],[5,55.8],[13,56.6],[18,56],[22,56.4],[25,57.5],[30.6,57.4],[32,58.2],[32,60],[27,60.3],[24,60.3],[17,59.4],[12,60],[6,59],[-1,60.2]],dry ? '#e9b572' : forest ? '#83ad72' : '#adbf68');
      for (let i=0; i<w/1.7; i++) {
        const a=random()*31, b=51+random()*11;
        if (b < 50 + a*.23 || b > 62.4 - a*.095) continue;
        const px=x(a), py=y(b);
        rect(c,px,py,Math.max(1,random()*3.6*scale),1,i%3 ? p.grassLit : p.mid);
      }
      const trees = right ? (stage ? [[5,49,1.3],[12,50,.68]] : [[3,49,1.4],[9.5,49.5,.67]]) :
        (stage ? [[1,48.5,1.5],[8,48.5,.74],[16,50.8,.50]] : [[3,48,1.43],[12,49.4,.64]]);
      for (const [a,b,s] of trees) {
        if (!dry && !forest) palm(c,x(a),y(b),s*scale,p);
        else {
          const height=(forest ? 52 : 35)*s*scale;
          const foliage = dry && stage && !right && a===8
            ? { ...p, leaf: '#c3858a', leafLit: '#e7a6a2', leafDark: '#ab7579', leafShade: '#895f62' } : p;
          tree(c,x(a),y(b),height,(forest ? .54 : .64)*height,foliage,seed+Math.round(a*10)+(right?300:0));
        }
      }
      if (forest && stage) {
        // Closely cropped overstory frames the second, shaded igarapé.
        tree(c,x(right ? 1 : -1.8),y(51),Math.min(y(55),x(46)),Math.min(y(17),x(17)),p,seed+(right ? 81 : 19));
      }
      for (const [a,b] of [[1.3,61],[7,52],[18.7,54.5],[22,55.4],[29.5,58.8]]) {
        if (!dry && !forest) reed(c,x(a),y(b),(3+random()*4)*scale,p,a<10);
        else tuft(c,x(a),y(b),p.mid,(2+random()*2)*scale);
      }
      c.restore();
    }
    cliff(false);
    cliff(true);

    if (stage === 1) foundations(canvas, biome);
  }

  function foundations(canvas, biome, painting, vertical = false) {
      const c = canvas.getContext('2d'), stone = landforms[biome];
      const shape = (points, ink) => poly(c, points.map(([x,y]) =>
        [Math.round(canvas.width*x/100), Math.round(canvas.height*y/100)]), ink);
      // The masonry grid ends at y76. Each flat stone top meets it exactly.
      for (const center of [41,59]) {
        const a = center;
        if (painting) {
          const iw = painting.naturalWidth, ih = painting.naturalHeight;
          const first = a === 41;
          c.save();
          // Work in local percentages. The second crossing mirrors the valley,
          // so each pillar borrows from the facing wall on that side.
          c.scale(canvas.width / 100, canvas.height / 100);
          c.translate(a, 76);
          c.beginPath();
          const outline = [[-3.3,0],[3.3,0],[3.55,1.6],[3.27,3.1],[2.68,4.2],
            [2.58,7.3],[2.29,8.1],[2.87,10.6],[3.62,11.9],[3.87,14.1],
            [4.56,15.4],[4.39,16.9],[6.53,21.3],[7,25],[-7,25],
            [-6.36,21.4],[-4.71,18],[-4.85,16.1],[-4.38,13.6],[-3.32,11.4],
            [-2.88,9.1],[-3.11,6.2],[-2.93,5.1],[-3.73,3.7],[-3.65,1.5]];
          for (const [i,[dx,dy]] of outline.entries()) {
            const x = first ? dx : -dx;
            if (i === 0) c.moveTo(x,dy);
            else c.lineTo(x,dy);
          }
          c.closePath();
          c.clip();
          // The top slice includes the real grassy rim and its overhang.
          // Below it the rock keeps its original grain and vertical scale.
          c.save();
          c.scale(-1,1);
          if (vertical) {
            // Sample solid rock below the narrower portrait ledges, away from the valley.
            const aspect = canvas.height / canvas.width;
            c.drawImage(painting, first ? 656 : 128, 1035, 104, Math.min(ih - 1035, 180 * aspect), -7, .8, 14, 24.2);
            c.drawImage(painting, first ? 588 : 243, 956, 57, 24 * aspect, -3.81, 0, 7.62, 3.25);
          } else {
            c.drawImage(painting, (first ? .701 : .171)*iw, .652*ih, .123*iw, .304*ih, -7, .8, 14, 24.2);
            c.drawImage(painting, (first ? .684 : .228)*iw, .581*ih, .081*iw, .060*ih, -3.81, 0, 7.62, 3.25);
          }
          c.restore();
          const shadow = c.createLinearGradient(-4,0,4,0);
          shadow.addColorStop(0,'rgba(39,25,32,.31)');
          shadow.addColorStop(.45,'rgba(39,25,32,.04)');
          shadow.addColorStop(.75,'rgba(39,25,32,0)');
          c.fillStyle = shadow;
          c.fillRect(-7,0,14,25);
          c.restore();
          continue;
        }
        shape([[a-3.3,76],[a+3.3,76],[a+3.3,79],[a+2.5,80],[a+2.5,85],[a+3.3,88],[a+4.2,89],[a+4.2,93],[a+6.5,97],[a+6.9,101],[a-7,101],[a-6.4,97],[a-4.8,94],[a-4.8,89],[a-3.1,86],[a-3,81],[a-3.8,80]],stone.shade);
        shape([[a-3.3,76],[a+1.8,76],[a+1,79],[a+.2,80],[a,85],[a-1.8,88],[a-2.1,93],[a-4,95],[a-4,100],[a-6,101],[a-6.4,97],[a-4.8,94],[a-4.8,89],[a-3.1,86],[a-3,81],[a-3.8,80]],stone.face);
        shape([[a-3.3,76],[a+3.3,76],[a+3,77.3],[a+.8,77.3],[a+.4,77.8],[a-3.5,77.8]],stone.sun);
        shape([[a-4.7,90],[a-1.7,89.3],[a,88.4],[a+2.6,88.5],[a+.1,89.5],[a-1.4,90.3],[a-4.8,91]],stone.seam);
      }
  }
  window.QuintalPonteCenario = Object.freeze({draw, foundations});
})();
