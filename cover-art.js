/* A single illustrated riverbank for the cover. The playable animals share this pixel grid. */
(() => {
  'use strict';

  const animals = [
    { kind: 'lobo', x: .50, y: .61, size: 1.04, breath: 2.3, blink: 4.2, offset: 1.1 },
    { kind: 'capivara', x: .21, y: .695, size: .91, breath: 2.9, blink: 5.1, offset: 3.2 },
    { kind: 'anta', x: .79, y: .701, size: .98, breath: 3.4, blink: 5.7, offset: .6, mirror: true }
  ];
  const flights = [
    { biome: 'pantanal', altitude: .31, duration: 22, start: .14, beat: .93 },
    { biome: 'cerrado', altitude: .075, duration: 29, start: .29, beat: .76, leftwards: true },
    { biome: 'amazonia', altitude: .23, duration: 18, start: .89, beat: .5 }
  ];

  function draw(canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const pixel = Math.max(2, bounds.width / 640, bounds.height / 400);
    const w = Math.round(bounds.width / pixel);
    const h = Math.round(bounds.height / pixel);
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const unit = Math.min(w / 375, h / 215);
    let seed = 1253;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function rect(x, y, width, height, color) {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
    }
    // Horizontal runs give curves, branches and sloping banks the same crisp edges as the sprites.
    function polygon(points, color) {
      c.fillStyle = color;
      const rows = points.map(p => p[1]);
      const bottom = Math.min(h, Math.ceil(Math.max(...rows)));
      for (let y = Math.max(0, Math.floor(Math.min(...rows))); y < bottom; y++) {
        const cuts = [];
        for (let i = 0; i < points.length; i++) {
          const a = points[i], b = points[(i + 1) % points.length];
          if ((a[1] > y + .5) !== (b[1] > y + .5)) {
            cuts.push(Math.round(a[0] + (b[0] - a[0]) * (y + .5 - a[1]) / (b[1] - a[1])));
          }
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) c.fillRect(cuts[i], y, cuts[i + 1] - cuts[i], 1);
      }
    }
    function landscape(points, color) { polygon(points.map(([x, y]) => [x*w, y*h]), color); }
    function ellipse(x, y, rx, ry, color) {
      c.fillStyle = color;
      for (let row = Math.max(0, Math.floor(y-ry)); row < Math.min(h, y+ry); row++) {
        const d = (row+.5-y) / ry;
        const span = Math.sqrt(Math.max(0, 1-d*d)) * rx;
        c.fillRect(Math.round(x-span), row, Math.round(x+span)-Math.round(x-span), 1);
      }
    }
    function motif(x, y, scale) {
      return (points, color) => polygon(points.map(([px, py]) => [x + px*scale, y + py*scale]), color);
    }
    function palm(x, y, size) {
      const mark = motif(x,y,size);
      mark([[-1,0],[2,0],[3,-14],[1,-27],[1,-34],[-1,-35],[-1,-25],[0,-15]], '#546650');
      mark([[1,-1],[3,-2],[3,-14],[1,-28],[0,-25],[1,-15]], '#b69e66');
      for (const direction of [-1,1]) {
        for (const [reach, tip, arch] of [[21,-25,-41],[16,-19,-37],[12,-37,-45]]) {
          const upper = [reach*.67*direction,arch+2];
          const lower = [reach*.63*direction,arch+6];
          const end = [reach*direction,tip];
          mark([[0,-33],[reach*.35*direction,arch],upper,end,lower,[reach*.45*direction,arch+5]], '#446f5a');
        }
      }
      mark([[-2,-33],[-4,-38],[-1,-35],[2,-36],[4,-34],[1,-30]], '#b58b50');
    }
    function crown(x,y,scale,width,base,mid,light) {
      for (const [dx,dy,rx,ry] of [[0,0,1,.39],[-.62,.01,.58,.29],[.65,-.04,.54,.3],[-.22,-.22,.56,.4],[.30,-.18,.54,.28]]) {
        ellipse(x+dx*width*scale, y+dy*width*scale, rx*width*scale, ry*width*scale,base);
      }
      for (const [dx,dy,rx,ry] of [[-.55,-.13,.51,.20],[-.27,-.31,.53,.26],[.12,-.28,.49,.15],[.65,-.15,.39,.16]]) {
        ellipse(x+dx*width*scale,y+dy*width*scale,rx*width*scale,ry*width*scale,mid);
      }
      for (let i=0;i<8;i++) rect(x+(random()-.55)*width*scale, y-(.16+random()*.22)*width*scale, scale*(2+random()*3),scale,light);
    }
    function savannaTree(x,y,s) {
      const mark = motif(x,y,s);
      mark([[-3,1],[3,0],[2,-10],[7,-15],[9,-21],[15,-23],[15,-25],[7,-24],[4,-17],
        [0,-14],[-4,-18],[-5,-24],[-11,-28],[-12,-26],[-8,-21],[-8,-15],[-3,-10]], '#775f44');
      crown(x-9*s,y-26*s,s,8,'#7f8753','#a1a261','#c2b775');
      crown(x+11*s,y-24*s,s,10,'#7f8753','#a1a261','#c2b775');
    }
    function leaves(x,y,s,direction) {
      const mark = motif(x,y,s);
      for (const [dx,dy,bend] of [[-6,-28,4],[14,-34,7],[26,-17,6],[30,-4,5]]) {
        const tip = dx*direction;
        mark([[0,1],[tip*.27-bend*direction,dy*.46],[tip*.7-bend*direction,dy*.84],[tip,dy],
          [tip*.79+bend*direction,dy*.48],[tip*.45,dy*.25]], '#245649');
        mark([[0,1],[tip*.54,dy*.48],[tip,dy],[tip*.65,dy*.45]], '#528064');
      }
    }

    const clouds = [[.17,.22,.78],[.87,.17,.7],[.07,.34,.42],[.63,.32,.55]];
    const sun = .052*Math.min(w,h*1.3);
    function drawSky(seconds) {
      rect(0,0,w,h*.51,'#f9dda4');
      for (const [y,color] of [[.15,'#fbe4af'],[.27,'#fce9b9'],[.36,'#fff0c4']]) rect(0,y*h,w,h*(.51-y)+1,color);
      const sunlight = Math.sin(seconds * Math.PI / 18);
      const sunY = Math.round(.29*h - 2*unit*sunlight);
      c.save();
      c.globalAlpha = .27 + .07*sunlight;
      ellipse(.76*w,sunY,sun+2*unit,sun+2*unit,'#fff8d2');
      c.restore();
      ellipse(.76*w,sunY,sun,sun,'#fff8d2');
      for (const [start,y,scale] of clouds) {
        const s = scale*unit, margin = Math.ceil(24*s);
        const x = Math.round((start*w + margin + seconds*(.8+scale)*unit) % (w+2*margin) - margin);
        const mark = motif(x,y*h,s);
        mark([[-21,2],[-21,0],[-14,0],[-14,-3],[-9,-3],[-9,-6],[-3,-6],[-3,-10],[4,-10],[4,-7],
          [9,-7],[9,-4],[14,-4],[14,-1],[22,-1],[22,2]], '#ffefca');
        rect(x-16*s,y*h+2*s,30*s,s,'#efcf9b');
      }
    }
    // Cache the mountains and both banks with transparency above the skyline.
    landscape([[0,.45],[.09,.42],[.14,.425],[.22,.389],[.33,.421],[.42,.389],[.51,.41],[.60,.39],[.77,.432],[.90,.38],[1,.42],[1,.52],[0,.52]],'#b4c3a1');
    landscape([[.25,.49],[.33,.43],[.376,.42],[.392,.38],[.407,.377],[.418,.344],[.49,.344],[.492,.365],[.514,.365],[.534,.41],[.56,.421],
      [.578,.394],[.619,.39],[.63,.41],[.69,.43],[.75,.478],[.75,.52],[.25,.52]], '#d5a16f');
    landscape([[.376,.43],[.392,.383],[.419,.376],[.426,.35],[.487,.35],[.481,.367],[.45,.37],[.443,.389],[.415,.391],[.401,.427]], '#ebbb81');
    landscape([[.455,.414],[.473,.383],[.493,.368],[.511,.372],[.532,.415],[.563,.427],[.543,.432]], '#bd895f');
    rect(0,h*.49,w,h*.51,'#72afa2');
    landscape([[0,.471],[.13,.448],[.26,.46],[.37,.428],[.48,.424],[.55,.443],[.7,.45],[.85,.44],[1,.455],
      [1,.51],[.85,.495],[.63,.509],[.51,.485],[.37,.486],[.29,.494],[.1,.484],[0,.499]], '#8eab79');
    savannaTree(.335*w,.483*h,unit*.93);
    savannaTree(.62*w,.48*h,unit*.63);
    palm(.065*w,.50*h,unit*1.12);
    palm(.165*w,.486*h,unit*.68);
    // Forest layers build from misty silhouettes into a taller canopy along the right edge.
    for (let i=0;i<17;i++) {
      const x=.655+i*.025;
      const y=.475-(x-.655)*.19+Math.sin(i*1.6)*.014;
      rect(x*w,y*h,2*unit,(.49-y)*h,'#60876b');
      crown(x*w,y*h,unit,5+10*(x-.65),'#739d7c','#82a584','#a4b790');
    }
    const jungle = motif(.972*w,.501*h,unit);
    jungle([[-9,0],[8,0],[4,-12],[4,-32],[12,-43],[9,-45],[0,-35],[-6,-43],[-8,-42],[-3,-30],[-4,-10]], '#526f4f');
    crown(.972*w,.501*h-42*unit,unit,33,'#47785c','#5c8b68','#8da978');
    for (let i=0;i<75;i++) {
      const x=random()*w, y=(.516+random()*.465)*h;
      rect(x,y,(2+random()*10)*unit,1,i%4?'#95c1ab':'#c1d4b8');
    }
    // A continuous island unites the three habitats, with ochre earth at the savanna end.
    const island = [[-.08,.66],[.06,.613],[.154,.589],[.255,.604],[.34,.594],[.437,.553],[.55,.55],[.646,.569],
      [.729,.612],[.836,.579],[.934,.585],[1.08,.535],[1.08,.766],[.90,.771],[.78,.793],[.665,.757],[.55,.762],
      [.417,.744],[.335,.768],[.237,.735],[.159,.746],[.086,.714],[-.08,.761]];
    landscape(island.map(([x,y])=>[x,y+.019]),'#50877a');
    landscape(island.map(([x,y])=>[x,y+.009]),'#a88a5d');
    landscape(island,'#9eb168');
    landscape([[.239,.616],[.338,.595],[.439,.553],[.55,.55],[.646,.569],[.707,.605],[.67,.634],[.695,.655],[.626,.691],
      [.609,.722],[.514,.743],[.443,.738],[.40,.717],[.351,.709],[.356,.684],[.296,.672]],'#d8ad71');
    landscape([[.427,.568],[.522,.555],[.589,.561],[.625,.572],[.545,.577],[.501,.588],[.405,.596]],'#e8c082');
    for (let i=0;i<155;i++) {
      const x=random(), y=.62+random()*.093;
      rect(x*w,y*h,(1+random()*2.4)*unit,unit*.62,x>.38&&x<.64?'#c99c64':i%3?'#8da460':'#c7ce81');
    }
    // A few tall reeds and flowering tufts frame the cast, leaving their silhouettes open.
    for (const [x,y,s] of [[.035,.69,.72],[.08,.70,.44],[.34,.717,.35],[.694,.698,.40],[.945,.70,.58],[.97,.682,.8]]) {
      const mark=motif(x*w,y*h,s*unit);
      mark([[0,0],[-8,-9],[-4,-8],[-1,-4],[-2,-17],[0,-18],[1,-6],[8,-14],[7,-8],[3,0]],'#4b7954');
      rect(x*w-2*s*unit,y*h-18*s*unit,2*s*unit,4*s*unit,x<.12?'#97734a':'#f7ca82');
    }
    for (const [x,y,s] of [[.08,.776,1],[.12,.792,.55],[.89,.822,1.2],[.936,.802,.75]]) {
      ellipse(x*w,y*h,5*s*unit,1.6*s*unit,'#618f70');
      rect(x*w-3*s*unit,y*h-2*s*unit,4*s*unit,s*unit,'#97ad71');
    }
    // Lupi stands a little higher, with the tapir turned toward her two companions.
    const size=Math.min(w*.315,h*.37);
    const cast = animals.map(animal => {
      const poses = [false, true].map(closed => {
        const tile = document.createElement('canvas');
        window.QuintalArt.sprite(tile, animal.kind, -1, 'side', closed);
        return tile;
      });
      const width = Math.round(size * animal.size);
      const height = Math.round(width * poses[0].height / poses[0].width);
      ellipse(animal.x*w, animal.y*h, width*.34, height*.058, animal.kind === 'lobo' ? '#b48b5d' : '#7c935a');
      return { ...animal, poses, width, height };
    });
    // The near bank frames the bottom corners around the central start button.
    landscape([[0,.825],[.06,.843],[.13,.892],[.22,.915],[.30,.952],[.39,.979],[.52,.979],[.63,.966],
      [.71,.927],[.8,.919],[.91,.837],[1,.797],[1,1],[0,1]],'#64916b');
    landscape([[0,.861],[.1,.904],[.19,.937],[.27,.938],[.35,.978],[.43,.991],[.57,.994],
      [.67,.973],[.77,.943],[.88,.901],[1,.857],[1,1],[0,1]],'#426f59');
    leaves(.016*w,.979*h,unit*1.64,1);
    leaves(.984*w,.963*h,unit*1.82,-1);

    const scenery = document.createElement('canvas');
    scenery.width = w;
    scenery.height = h;
    scenery.getContext('2d').drawImage(canvas, 0, 0);

    function renderFrame(seconds) {
      drawSky(seconds);
      c.drawImage(scenery, 0, 0);
      const birdScale = Math.max(.4, Math.min(.92, unit * .73));
      const margin = Math.ceil(18 * birdScale);
      for (const bird of flights) {
        const progress = (seconds / bird.duration + bird.start) % 1;
        const x = (bird.leftwards ? 1-progress : progress) * (w+2*margin) - margin;
        const y = h * (bird.altitude + .023 * Math.sin(progress * 2 * Math.PI));
        // Two wingbeats followed by a glide; each species has its own cadence.
        const beat = (seconds / bird.beat + bird.start * 4) % 4;
        const wing = beat < 2 ? [0,1,2,1][Math.floor(beat * 4) % 4] : 1;
        c.save();
        c.translate(Math.round(x), Math.round(y));
        c.scale(bird.leftwards ? -birdScale : birdScale, birdScale);
        window.QuintalArt.skyBird(c, bird.biome, wing);
        c.restore();
      }
      for (const animal of cast) {
        const closed = (seconds + animal.offset) % animal.blink < .18;
        const inhale = .5 - .5 * Math.cos((seconds + animal.offset) * 2 * Math.PI / animal.breath);
        const height = animal.height + Math.round(inhale * Math.max(1, animal.height * .025));
        c.save();
        c.translate(Math.round(animal.x*w), Math.round(animal.y*h));
        if (animal.mirror) c.scale(-1, 1);
        c.drawImage(animal.poses[closed ? 1 : 0], -Math.round(animal.width/2), -Math.round(height*.88), animal.width, height);
        c.restore();
      }
    }
    renderFrame(0);
    return renderFrame;
  }
  window.QuintalCoverArt = Object.freeze({ draw });
})();
