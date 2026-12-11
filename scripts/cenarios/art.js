/* Original pixel artwork for Quintal dos Bichos. Draw at native resolution;
   the interface scales the transparent objects and the painted backdrop. */
(function () {
  'use strict';

  const colors = {
    pantanal: {
      treeForm: 'spreading',
      sky: '#f5e5ad', skyLight: '#f5eac1', skyBase: '#e1ebc9', sun: '#fff4d8',
      hills: '#89beb0', ridge: '#68ac96', far: '#619b85', farLight: '#85b687',
      water: ['#a4d9c5', '#7accc0', '#68bdb4', '#50aaa5', '#419b96'],
      ripple: ['#b6e4cd', '#99d6c2', '#72c8b7', '#58b5a9'],
      grass: '#82ae50', grassLit: '#b9ce65', grassGold: '#dfd579',
      mid: '#579544', grassDark: '#32724c', edge: '#245f4d',
      soil: '#85654a', soilDark: '#625543', soilLit: '#b78b59',
      leaf: '#44915c', leafDark: '#286b52', leafShade: '#1f5748', leafLit: '#69a957',
      bark: '#6d644c', barkLight: '#9b865b', flower: '#ffd366'
    },
    cerrado: {
      treeForm: 'forked',
      sky: '#f2ce91', skyLight: '#f8d9a0', skyBase: '#f6e5b6', sun: '#fff4d8',
      hills: '#daa470', ridge: '#c68c61', far: '#ac825d', farLight: '#d7ac71',
      water: ['#b7d1bd', '#94bfb7', '#77aeb0', '#619da2', '#528d96'],
      ripple: ['#d4dfc5', '#b1d0c3', '#92c1bb', '#75adae'],
      grass: '#d6a45f', grassLit: '#f1c478', grassGold: '#f5d68b',
      mid: '#bf9254', grassDark: '#906e43', edge: '#754d38',
      soil: '#d68a52', soilDark: '#84573f', soilLit: '#e5a86a',
      leaf: '#b58b51', leafDark: '#926f47', leafShade: '#765d43', leafLit: '#d1a564',
      bark: '#735443', barkLight: '#a57755', flower: '#fb9f9c'
    },
    amazonia: {
      treeForm: 'buttressed',
      sky: '#b7d4ad', skyLight: '#c5dfb3', skyBase: '#d7eac1', sun: '#fff4d8',
      hills: '#8ab7a0', ridge: '#70a78e', far: '#588f78', farLight: '#79ac82',
      water: ['#9ac3a1', '#83b294', '#68a987', '#519777', '#3b8469'],
      ripple: ['#b8d9ab', '#a1c79f', '#86bd96', '#64a983'],
      grass: '#5b9a62', grassLit: '#93bd78', grassGold: '#b6d190',
      mid: '#51914c', grassDark: '#28744e', edge: '#245b47',
      soil: '#82614d', soilDark: '#634e43', soilLit: '#a98058',
      leaf: '#469773', leafDark: '#2c7558', leafShade: '#205843', leafLit: '#70aa6a',
      bark: '#685b48', barkLight: '#978363', flower: '#fbad8b'
    }
  };

  function prepare(canvas, w, h) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }
  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  // Scanline fill keeps each illustrated edge on the same pixel lattice.
  function poly(ctx, points, color) {
    const ys = points.map(p => p[1]);
    const end = Math.ceil(Math.max(...ys));
    ctx.fillStyle = color;
    for (let y = Math.floor(Math.min(...ys)); y < end; y++) {
      const cuts = [];
      const line = y + 0.5;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[j], b = points[i];
        if ((a[1] > line) !== (b[1] > line)) {
          cuts.push(a[0] + (line - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      cuts.sort((a,b) => a-b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const start = Math.round(cuts[i]);
        ctx.fillRect(start, y, Math.round(cuts[i + 1]) - start, 1);
      }
    }
  }
  function disc(ctx, x, y, rx, ry, c) {
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.3)) ** 2)));
      rect(ctx, x-half, y+dy, 2*half+1, 1, c);
    }
  }
  function noise(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
  function place(ctx, x, y, s, draw) {
    ctx.save(); ctx.translate(x,y); ctx.scale(s,s); draw(); ctx.restore();
  }
  function cloud(ctx, x, y, s, wide) {
    place(ctx,x,y,s,() => {
      const width = wide ? 42 : 28;
      rect(ctx,1,8,width-3,3,'#c0dccc');
      rect(ctx,0,6,width,3,'#e3edcf');
      rect(ctx,3,4,width-8,4,'#fff6d8');
      rect(ctx,7,2,9,5,'#fff6d8');
      rect(ctx,10,0,6,5,'#fff6d8');
      rect(ctx,15,2,7,6,'#fff6d8');
      rect(ctx,22,4,4,3,'#fff6d8');
      if (wide) { rect(ctx,23,2,8,6,'#fff6d8'); rect(ctx,27,1,3,5,'#fff6d8'); }
      rect(ctx,4,9,13,1,'#d3e7cc');
    });
  }
  function ridge(ctx, base, range, seed, ink, step, width=480, bottom=114) {
    const r = noise(seed), pts = [[-20,base]];
    for (let x = -20; x < width+30; x += step) {
      const y = Math.round(base - r()*range);
      pts.push([x,y],[x+Math.round(step*0.27),y]);
    }
    pts.push([width+30,bottom],[-20,bottom]); poly(ctx,pts,ink);
  }
  function tuft(ctx,x,y,c,h=4) {
    poly(ctx,[[x-3,y-h+1],[x,y-1],[x+1,y-h-1],[x+2,y-1],[x+5,y-h],[x+2,y+1],[x,y+1]],c);
  }
  const palmTiles = new Map();
  function palm(ctx,x,y,size,p,far=false) {
    const key = far ? p.far : p.bark;
    let tile = palmTiles.get(key);
    if (!tile) {
      tile = document.createElement('canvas');
      const ink = prepare(tile,52,52);
      ink.translate(25,50);
      paintPalm(ink,p,far);
      palmTiles.set(key,tile);
    }
    const left = Math.round(x-25*size), top = Math.round(y-50*size);
    ctx.drawImage(tile,left,top,Math.max(1,Math.round(52*size)),Math.max(1,Math.round(52*size)));
  }
  function paintPalm(ctx,p,far) {
      const dark=far?p.far:p.leafShade, mid=far?p.far:p.leafDark, light=far?p.farLight:p.leafLit;
      poly(ctx,[[-3,0],[2,0],[2,-10],[0,-20],[-1,-32],[-3,-32],[-3,-17],[-2,-10]],far?p.far:p.bark);
      if(!far) {
        rect(ctx,-1,-16,1,8,p.barkLight); rect(ctx,-2,-26,1,6,p.barkLight);
        rect(ctx,-2,-7,2,1,p.soilDark); rect(ctx,-3,-22,1,2,p.soilDark);
      }
      const leaves = [
        [[-1,-30],[-9,-38],[-17,-39],[-23,-35],[-15,-36],[-10,-33],[-4,-30]],
        [[-1,-31],[-4,-41],[-9,-46],[-15,-47],[-10,-43],[-8,-38],[-5,-36]],
        [[-3,-31],[-3,-43],[1,-49],[3,-48],[0,-39],[1,-32]],
        [[-2,-32],[5,-42],[13,-45],[18,-44],[10,-41],[6,-37],[2,-32]],
        [[-2,-31],[6,-36],[16,-36],[22,-32],[25,-28],[16,-32],[12,-32],[11,-31],[7,-33]],
        [[-1,-31],[7,-30],[12,-26],[16,-18],[11,-22],[9,-26],[6,-26],[2,-30]],
        [[-1,-31],[-10,-30],[-17,-26],[-21,-20],[-20,-27],[-16,-31],[-9,-33]],
        [[-2,-31],[-9,-26],[-11,-18],[-14,-15],[-13,-23],[-11,-28],[-7,-31]]
      ];
      leaves.forEach((shape,i)=>poly(ctx,shape,i===2||i===3||i===0?mid:dark));
      poly(ctx,[[-2,-32],[7,-41],[14,-43],[9,-40],[2,-33]],light);
      poly(ctx,[[-3,-32],[-13,-37],[-19,-37],[-14,-38],[-9,-37]],light);
      rect(ctx,-4,-32,4,2,mid);
  }
  function crown(ctx,x,y,w,h,p,random) {
    // Overlapping sprays of leaves, lit from the upper left.
    const lobes = [[-.63,.07,.43,.63],[-.32,-.21,.5,.76],[.12,-.39,.53,.78],
      [.53,-.15,.46,.64],[.71,.11,.38,.52],[.24,.21,.58,.66],[-.27,.23,.49,.54]];
    const clusters = lobes.map(([dx,dy,rx,ry]) => [
      Math.round(x+(dx+(random()-.5)*.10)*w), Math.round(y+(dy+(random()-.5)*.14)*h),
      Math.max(1,Math.round(rx*w)), Math.max(1,Math.round(ry*h))
    ]);
    for (const [cx,cy,rx,ry] of clusters) disc(ctx,cx,cy,rx,ry,p.leafShade);
    for (const [cx,cy,rx,ry] of clusters) {
      disc(ctx,cx,cy-1,rx,Math.max(1,ry-1),p.leafDark);
    }
    for (const [cx,cy,rx,ry] of clusters.slice(0,5)) {
      const mark = (pts,color) => poly(ctx,pts.map(([a,b])=>[cx+a*rx,cy+b*ry]),color);
      mark([[-.94,-.12],[-.77,-.60],[-.4,-.9],[.12,-.96],[.58,-.74],[.81,-.37],
        [.61,-.42],[.65,-.13],[.33,-.18],[.15,.15],[-.14,.10],[-.38,.32],[-.64,.22],[-.8,.38]],p.leaf);
      if (rx < 4) continue;
      mark([[-.78,-.40],[-.59,-.70],[-.33,-.79],[-.20,-.71],[-.42,-.43],[-.54,-.45],[-.70,-.22]],p.leafLit);
      if (rx > 7) mark([[.03,-.65],[.21,-.73],[.38,-.58],[.20,-.52],[.03,-.47]],p.leafLit);
    }
    if (w >= 12) {
      // Small pairs of leaves break up the shaded face of each larger crown.
      for (const [cx,cy,rx,ry] of clusters.slice(4)) {
        const lx = Math.round(cx + (random()-.5)*rx);
        const ly = Math.round(cy + ry*.18);
        const size = Math.max(1,Math.round(w/15));
        poly(ctx,[[lx,ly],[lx-2*size,ly-size],[lx-size,ly+size],[lx,ly+size]],p.leaf);
        poly(ctx,[[lx+size,ly],[lx+3*size,ly-size],[lx+2*size,ly+size],[lx,ly+2*size]],p.leaf);
      }
    }
  }
  function tree(ctx,x,y,h,w,p,seed) {
    const random = noise(seed);
    // Paint directly on the backdrop grid, including at fractional scene scales.
    const wood = (pts,color) => poly(ctx,pts.map(([a,b])=>[x+a*w,y-b*h]),color);
    if (p.treeForm === 'forked') {
      wood([[-.26,0],[-.11,.09],[-.17,.27],[-.08,.39],[-.34,.49],[-.46,.65],
        [-.67,.68],[-.70,.75],[-.41,.71],[-.28,.56],[-.04,.50],[.12,.63],[.09,.80],
        [.19,.83],[.23,.68],[.52,.75],[.58,.86],[.66,.84],[.59,.68],[.23,.58],
        [.12,.43],[.01,.33],[-.01,.24],[.05,.08],[.18,.01],[.05,.02],[-.04,0]],p.bark);
      wood([[-.20,.02],[-.09,.10],[-.13,.27],[-.02,.40],[.13,.56],[.06,.42],[-.07,.27],[-.04,.09]],p.barkLight);
      crown(ctx,x-w*.49,y-h*.68,w*.53,h*.16,p,random);
      crown(ctx,x+w*.51,y-h*.81,w*.50,h*.16,p,random);
      crown(ctx,x+w*.05,y-h*.87,w*.52,h*.18,p,random);
      return;
    }
    const tall = p.treeForm === 'buttressed';
    const buttress = tall ? .36 : .21;
    wood([[-buttress,0],[-.12,.12],[-.10,.40],[-.16,.52],[-.44,.61],[-.57,.77],
      [-.48,.76],[-.35,.65],[-.08,.58],[-.13,.83],[-.05,.88],[.02,.63],
      [.29,.71],[.45,.84],[.52,.81],[.36,.66],[.13,.56],[.08,.44],[.09,.16],
      [.18,.07],[buttress,.01],[.12,.04],[.07,.01],[-.02,.05],[-.10,.02]],p.bark);
    wood([[-buttress*.78,.015],[-.09,.14],[-.07,.41],[-.13,.53],[-.33,.60],
      [-.10,.55],[-.02,.48],[.004,.28],[-.02,.17],[-.01,.08]],p.barkLight);
    crown(ctx,x+w*.48,y-h*.77,w*.51,h*.17,p,random);
    crown(ctx,x-w*.51,y-h*(tall ? .69 : .75),w*.55,h*.18,p,random);
    crown(ctx,x-w*.03,y-h*.89,w*.68,h*(tall ? .21 : .23),p,random);
  }
  function banks(ctx,right,p,seed,drop) {
    const r=noise(seed);
    ctx.save();
    if(right){ctx.translate(480,0);ctx.scale(-1,1);}
    // Follow the near bank down into the corner. The edge leaves the channel clear.
    const edge=[[0,101],[35,103],[58,106],[67,110],[83,111],[93,116],[107,118],[115,122],[125,125],[124,129],[131,131],[129,135],[132,138],[127,141],[133,143],[129,147],[136,149],[137,152],[129,155],[120,155],[116,159],[122,162],[109,164],[116,169],[104,171],[111,174],[103,177],[113,182],[116,186],[126,188],[132,192],[135,196],[143,200],[0,200]];
    poly(ctx,edge.map(([x,y])=>[x+2,y+drop+2]),p.edge);
    poly(ctx,edge.map(([x,y])=>[x+1,y+drop]),p.soil);
    poly(ctx,edge,p.grass);
    poly(ctx,[[0,101],[37,103],[72,110],[88,114],[97,117],[72,115],[42,110],[18,111],[0,108]],p.grassLit);
    poly(ctx,[[0,111],[32,110],[46,113],[59,113],[67,116],[46,116],[38,114],[0,116]],p.mid);
    poly(ctx,[[0,141],[19,137],[38,137],[54,134],[91,134],[105,132],[128,132],[127,133],[103,135],[61,136],[44,139],[24,139],[9,142],[0,143]],p.grassLit);
    const rim=[[124,130],[124,134],[128,138],[125,141],[130,144],[129,147],[135,151],[128,154],[120,157],[117,159],[120,162],[110,165],[113,169],[104,172],[107,174],[105,177],[112,182],[115,185],[124,189],[131,193],[135,198]];
    rim.forEach(([x,y],i)=>{
      rect(ctx,x-3-Math.floor(r()*6),y-1,3+Math.floor(r()*7),1,p.grassLit);
      if(i%2===0)rect(ctx,x+1,y+2,3,1,p.soilLit);
    });
    for(let i=0;i<390;i++){
      const y=106+r()*96;
      const max=y<122?(y-97)*4.1+22:(y<145?117:(y<185?100:108));
      const x=r()*max;
      const c=[p.grassLit,p.mid,p.grassGold,p.grassDark][Math.floor(r()*4)];
      rect(ctx,x,y,1+Math.floor(r()*4),1,c);
      if(i%9===0)tuft(ctx,Math.round(x),Math.round(y),c,2+Math.floor(r()*3));
    }
    // Dark, closer grass frames the low corners without masking the play surface.
    poly(ctx,[[0,167],[15,170],[24,177],[47,181],[60,188],[76,191],[86,198],[107,200],[0,200]],p.mid);
    poly(ctx,[[0,179],[17,179],[32,188],[51,189],[62,196],[77,200],[0,200]],p.grassDark);
    for(let i=0;i<95;i++){
      const x=r()*99,y=170+r()*31;
      if(y>169+x*.33)tuft(ctx,Math.round(x),Math.round(y),[p.mid,p.grass,p.grassLit,p.grassDark][i%4],3+Math.round(r()*7));
    }
    for(let i=0;i<24;i++){
      const x=8+Math.floor(r()*81), y=153+Math.floor(r()*41);
      rect(ctx,x,y-3,1,4,p.grassDark);rect(ctx,x+1,y-2,2,1,p.mid);
      rect(ctx,x-1,y-5,3,2,p.flower);rect(ctx,x,y-6,1,2,p.grassGold);
    }
    ctx.restore();
  }
  function lily(ctx,x,y,size,color,flower) {
    disc(ctx,x,y+1,size,Math.max(1,Math.round(size*.31)),'#3a8e7f');
    disc(ctx,x,y,size,Math.max(1,Math.round(size*.29)),color);
    rect(ctx,x-size+2,y-1,Math.max(1,size-1),1,'#aacb72');
    rect(ctx,x,y+1,Math.max(2,size/2),1,'#4fa69a');
    if(flower){rect(ctx,x-1,y-4,3,3,'#f4b1aa');rect(ctx,x,y-5,1,3,'#fff0c3');}
  }
  function reed(ctx,x,y,h,p,cat) {
    poly(ctx,[[x,y],[x-5,y-h*.51],[x-3,y-h*.42],[x,y-3],[x+1,y-h],[x+2,y-h],[x+2,y-4],[x+6,y-h*.64],[x+4,y-2]],p.grassDark);
    rect(ctx,x+1,y-h,1,Math.round(h*.7),p.grassLit);
    if(cat){rect(ctx,x,y-h-3,2,5,p.soilDark);rect(ctx,x,y-h-4,1,2,p.soilLit);}
  }
  function scene(canvas,id) {
    const p=colors[id]||colors.pantanal, ctx=prepare(canvas,480,200);
    const cerrado=id==='cerrado', forest=id==='amazonia';
    const rand=noise(cerrado?1143:forest?7753:5321);
    rect(ctx,0,0,480,95,p.sky);
    rect(ctx,0,53,480,33,p.skyLight); rect(ctx,0,73,480,21,p.skyBase);
    const sx=cerrado?119:forest?301:327, sy=cerrado?35:31;
    disc(ctx,sx,sy,13,13,p.sun);
    cloud(ctx,43,22,1.25,true); cloud(ctx,197,10,1,true); cloud(ctx,282,39,.7,false); cloud(ctx,408,21,1.1,true);
    cloud(ctx,131,41,.65,true);
    ridge(ctx,77,22,forest?52:24,p.hills,26);
    ridge(ctx,84,16,forest?35:97,p.ridge,20);
    ridge(ctx,90,9,908,p.farLight,15);
    for(let i=0;i<55;i++){
      const x=Math.floor(rand()*495),y=82+Math.round(rand()*5);
      disc(ctx,x,y,3+Math.floor(rand()*6),2+Math.floor(rand()*4),p.farLight);
    }
    if(forest)for(let i=0;i<23;i++)tree(ctx,i*23+rand()*9,87,13+rand()*9,8+rand()*7,{...p,leaf:p.far,leafShade:p.far,leafDark:p.far,leafLit:p.farLight,bark:p.far,barkLight:p.far},i);
    else if(!cerrado)[[13,.38],[47,.24],[110,.43],[119,.29],[169,.22],[303,.25],[363,.31],[392,.46],[471,.39]].forEach(([x,s])=>palm(ctx,x,87,s,p,true));
    poly(ctx,[[0,86],[55,85],[82,87],[110,87],[147,89],[205,88],[265,87],[330,88],[382,85],[430,84],[480,85],[480,95],[0,95]],p.far);
    rect(ctx,0,91,480,109,p.water[0]);
    [104,118,139,169].forEach((y,i)=>rect(ctx,0,y,480,200-y,p.water[i+1]));
    for(let i=0;i<460;i++){
      const y=Math.floor(92+rand()*107), x=Math.floor(rand()*480);
      const w=1+Math.floor(rand()*(5+(y-92)*.10));
      const idx=y<115?0:y<140?1:y<171?2:3;
      rect(ctx,x,y,w,1,p.ripple[idx]);
      if(i%11===0) rect(ctx,x+w+2,y-1,2,1,p.ripple[idx]);
    }
    // Narrow sand banks along the distant shoreline and tiny groups of reeds.
    [[-9,95,100],[124,93,59],[255,97,42],[360,92,79],[425,99,42]].forEach(([x,y,w])=>{
      poly(ctx,[[x,y+2],[x+5,y],[x+w*.4,y-1],[x+w*.54,y-2],[x+w-4,y],[x+w,y+1],[x+w-12,y+2]],cerrado?p.grassGold:p.farLight);
      rect(ctx,x+7,y+2,w*.54,1,cerrado?p.soilLit:p.ripple[0]);
      for(let j=0;j<3;j++)tuft(ctx,x+Math.round(w*.25)+j*4,y,p.far,2);
    });
    if(forest) {
      // A narrowing upstream bend distinguishes this igarapé from the open floodplain.
      const banksInDistance = [
        [[0,89],[176,88],[208,92],[217,95],[194,97],[199,99],[177,101],[159,105],[111,108],[77,114],[0,118]],
        [[480,88],[295,88],[279,92],[293,95],[288,97],[322,100],[337,104],[366,107],[397,112],[480,117]]
      ];
      for(const bank of banksInDistance) {
        poly(ctx,bank.map(([x,y])=>[x,y+2]),p.far);
        poly(ctx,bank,p.farLight);
      }
    }
    // Bird silhouettes are deliberately tiny and separate from the playable animals.
    [[162,33],[170,30],[355,51]].forEach(([x,y])=>{
      rect(ctx,x-3,y-1,2,1,p.far);rect(ctx,x-1,y,2,1,p.far);rect(ctx,x+1,y-1,2,1,p.far);
    });
    const drop = cerrado ? 4 : 2;
    banks(ctx,false,p,685,drop); banks(ctx,true,p,942,drop);
    if(!cerrado){
      [[143,167,6],[148,175,4],[182,191,10],[195,186,5],[311,182,8],[327,177,4],[349,161,5],[330,116,4],[153,112,4]].forEach(([x,y,s],i)=>lily(ctx,x,y,s,i%2?p.grass:p.mid,i===2||i===4));
      [[119,150,8],[124,154,6],[112,168,9],[135,192,15],[129,196,13],[350,177,10],[343,189,11],[357,159,9],[366,157,11]].forEach(([x,y,h],i)=>reed(ctx,x,y,h,p,i%3===0));
    }
    if(forest) {
      tree(ctx,19,118,103,42,p,7); tree(ctx,464,119,105,45,p,89);
      tree(ctx,53,111,51,24,p,91); palm(ctx,420,109,.78,p);
      // Low overhanging branches frame the igarapé above the path.
      for (const [x,y,w,h] of [[0,8,50,25],[53,-4,44,30],[99,-7,42,23],[379,-8,47,22],[424,-3,48,27],[477,7,44,26]]) {
        crown(ctx,x,y,w,h,p,rand);
      }
      for(const [x,start,h] of [[3,35,25],[17,30,21],[33,34,19],[449,32,30],[474,25,31]]){
        rect(ctx,x,start,1,h,p.leafDark);poly(ctx,[[x,start+h],[x+1,start+h-3],[x+5,start+h-5],[x+4,start+h-2]],p.leafLit);
      }
    } else if(cerrado) {
      tree(ctx,23,117,60,36,p,81); tree(ctx,464,120,57,33,p,551);
      tree(ctx,418,109,39,24,p,752);
    } else {
      palm(ctx,21,117,1.72,p); palm(ctx,51,109,.85,p);
      tree(ctx,460,118,76,38,p,534); palm(ctx,414,106,.71,p);
      tree(ctx,-5,110,46,20,p,358);
    }
    // Silhouette clusters at the bottom edge anchor the frame.
    for (const [x,y,h] of [[5,194,13],[14,199,15],[31,198,9],[455,197,13],[470,190,12],[478,195,18]]) reed(ctx,x,y,h,p,!cerrado);
  }

  // The playable backdrop shares the postcard's colors and plants. Its horizon,
  // banks and landing places are composed in screen space; individual plants
  // and brush marks are drawn on a square pixel grid in either orientation.
  const leftRim = [
    [0,.407],[.057,.414],[.11,.429],[.16,.449],[.183,.468],
    [.202,.487],[.215,.513],[.237,.527],[.247,.551],[.26,.568],
    [.254,.582],[.268,.599],[.262,.612],[.276,.633],[.267,.651],
    [.277,.665],[.255,.683],[.236,.695],[.247,.716],[.219,.731],
    [.232,.754],[.213,.768],[.23,.79],[.221,.812],[.247,.848],
    [.253,.869],[.275,.888],[.293,.916],[.29,.932],[.317,.956],
    [.324,.977],[.344,1.01]
  ];
  // Sandy headlands give Lupi room to explore on either side of the crossing.
  const cerradoRim = [
    [0,.377],[.072,.387],[.137,.402],[.195,.411],[.217,.429],[.253,.444],
    [.268,.462],[.261,.481],[.28,.493],[.278,.514],[.266,.535],
    ...leftRim.filter(([,y]) => y >= .551 && y <= .665),
    [.291,.682],[.309,.69],[.315,.704],[.344,.716],[.348,.739],
    [.366,.751],[.357,.769],[.371,.787],[.347,.806],[.329,.827],
    [.334,.846],[.315,.869],[.325,.891],[.349,.912],[.359,.938],
    [.388,.956],[.399,.98],[.415,1.01]
  ];
  function shorelines(left) {
    return { left, right: left.map(([x,y], i) => [x + .006 * Math.sin(i), y]) };
  }
  const commonBanks = shorelines(leftRim);
  const cerradoBanks = shorelines(cerradoRim);
  const bankScales = [1, .89, .65];

  // Both coordinates are percentages of the playfield, measured from its top left.
  function bankEdge(y, right = false, stageIndex = 0, biome) {
    const banks = biome === 'cerrado' ? cerradoBanks : commonBanks;
    const rim = right ? banks.right : banks.left;
    const depth = Math.min(y / 100, 1);
    if (depth <= rim[0][1]) return right ? 100 : 0;
    const end = rim.findIndex((point) => point[1] >= depth);
    const [x1,y1] = rim[end - 1], [x2,y2] = rim[end];
    const x = (x1 + (x2 - x1) * (depth - y1) / (y2 - y1)) * bankScales[stageIndex];
    return 100 * (right ? 1 - x : x);
  }

  function plantX(w, x, y, rootRadius, id, stageIndex) {
    const scale = bankScales[stageIndex];
    if (scale === 1) return Math.round(w*x);
    const right = x > .5;
    const shore = w * bankEdge(100*y, right, stageIndex, id) / 100;
    const fromSide = w*scale*(right ? 1-x : x);
    return Math.round(right ? Math.max(w-fromSide,shore+rootRadius) : Math.min(fromSide,shore-rootRadius));
  }

  const nearTrees = [[.018,.492,1.55],[.10,.462,.72],[.91,.45,.78],[.983,.505,1.4]];
  const highCrowns = [[0,.016,38],[.12,-.035,31],[.24,-.045,26],[.83,-.044,32],[.985,.016,46]];

  function playBank(ctx, sceneWidth, height, p, right, cerrado, bankScale) {
    const random = noise(right ? 942 : 685);
    const width = sceneWidth * bankScale;
    const banks = cerrado ? cerradoBanks : commonBanks;
    const rim = (right ? banks.right : banks.left).map(([x,y]) => [Math.round(width*x),Math.round(height*y)]);
    const land = [[-3,rim[0][1]], ...rim, [-3,height+5]];
    const lip = cerrado ? Math.max(2, Math.round(height*.014)) : 2;
    ctx.save();
    if (right) { ctx.translate(sceneWidth,0); ctx.scale(-1,1); }
    poly(ctx,land.map(([x,y])=>[x+3,y+lip+1]),p.edge);
    poly(ctx,land.map(([x,y])=>[x+2,y+lip]),p.soil);
    poly(ctx,land,p.grass);

    // Work from the shoreline inwards to keep all the bank texture on land.
    for (let i=1; i<rim.length; i++) {
      const [x1,y1]=rim[i-1], [x2,y2]=rim[i];
      for (let y=y1; y<Math.min(y2,height); y++) {
        const edge = x1 + (x2-x1) * (y-y1) / (y2-y1);
        const count = Math.floor(Math.max(0,edge) / 24 + random());
        for (let n=0; n<count; n++) {
          const x = Math.floor(random()*Math.max(0,edge-5));
          const tone = [p.grassLit,p.grassGold,p.mid,p.grassDark][Math.floor(random()*4)];
          rect(ctx,x,y,1+Math.floor(random()*4),1,tone);
          if (random()<.1) tuft(ctx,x,y,tone,2+Math.floor(random()*3));
        }
        if (random()<.24 && edge>8) rect(ctx,edge-5,y,4,1,p.grassLit);
        if (cerrado && random()<.3) rect(ctx,edge,y+lip*.6,2,1,p.soilLit);
      }
    }
    poly(ctx,[[0,height*.80],[width*.04,height*.825],[width*.071,height*.88],
      [width*.13,height*.902],[width*.16,height*.95],[width*.24,height],[0,height]],p.mid);
    poly(ctx,[[0,height*.86],[width*.026,height*.883],[width*.066,height*.925],
      [width*.12,height*.951],[width*.145,height*.98],[width*.19,height],[0,height]],p.grassDark);
    for (let i=0; i<Math.round(width*.24); i++) {
      const x=random()*width*.195;
      const y=height*(.79+random()*.22);
      if (y>height*(.78+x/width*.85)) {
        tuft(ctx,Math.round(x),Math.round(y),[p.mid,p.grass,p.grassLit][i%3],3+Math.round(random()*6));
      }
    }
    for (let i=0; i<Math.round(width*.037); i++) {
      const x = width*(.02+random()*.17), y = height*(.695+random()*.29);
      rect(ctx,x,y-4,1,4,p.grassDark); rect(ctx,x+1,y-3,2,1,p.mid);
      rect(ctx,x-1,y-6,3,2,p.flower); rect(ctx,x,y-7,1,2,p.grassGold);
    }
    ctx.restore();
  }
  const skyClouds = [
    { x: .075, y: .34, size: .9, speed: 2.1, wide: true },
    { x: .36, y: .20, size: .85, speed: 1.25, wide: true },
    { x: .56, y: .57, size: .55, speed: 1.6, wide: false },
    { x: .845, y: .30, size: .76, speed: 2.4, wide: true }
  ];
  function playSky(ctx, id, w, h, seconds) {
    const p = colors[id] || colors.pantanal;
    const horizon = Math.round(h*.355);
    const scale = Math.min(1.45,Math.max(.72,Math.sqrt(w*h/96000)));
    rect(ctx,0,0,w,horizon+2,p.sky);
    rect(ctx,0,horizon*.65,w,horizon*.36+2,p.skyLight);
    rect(ctx,0,horizon*.85,w,horizon*.16+2,p.skyBase);
    const sunX = w*(id==='cerrado' ? .32 : id==='amazonia' ? .65 : .69) + 2*scale*Math.sin(seconds*.09);
    const portrait = h > w;
    const sunY = horizon*(portrait ? .65 : .46) - 2*scale*Math.sin(seconds*.07);
    const radius = Math.max(7,Math.round(Math.min(16*scale,h*.072)));
    ctx.save();
    ctx.globalAlpha = .16 + .05*Math.sin(seconds*.34);
    disc(ctx,sunX,sunY,radius+2,radius+2,p.sun);
    ctx.restore();
    disc(ctx,sunX,sunY,radius,radius,p.sun);
    for (const layer of skyClouds) {
      const size = layer.size*scale;
      const width = Math.ceil((layer.wide ? 42 : 28)*size) + 2;
      const x = (w*layer.x + width + seconds*layer.speed*scale) % (w+width) - width;
      const altitude = portrait ? .48 + layer.y*.52 : layer.y;
      cloud(ctx,Math.round(x),Math.round(horizon*altitude),size,layer.wide);
    }
  }
  function playScene(canvas, id, cssWidth, cssHeight, stageIndex = 0, includeSky = true) {
    if (!(cssWidth>0 && cssHeight>0)) return;
    const pixelSize = Math.max(1.5,cssWidth/576,cssHeight/400);
    const w = Math.max(1,Math.round(cssWidth/pixelSize)), h = Math.max(1,Math.round(cssHeight/pixelSize));
    const ctx = prepare(canvas,w,h), p = colors[id] || colors.pantanal;
    const cerrado = id==='cerrado', forest = id==='amazonia';
    const random = noise(cerrado ? 1143 : forest ? 7753 : 5321);
    const horizon = Math.round(h*.355);
    const scale = Math.min(1.45,Math.max(.72,Math.sqrt(w*h/96000)));
    const bankScale = bankScales[stageIndex];

    if (includeSky) playSky(ctx,id,w,h,0);
    for (const [offset,range,seed,color,step] of [
      [12,22,forest?52:24,p.hills,29], [6,14,forest?35:97,p.ridge,19], [2,8,908,p.farLight,14]
    ]) ridge(ctx,horizon-offset*scale,range*scale,seed,color,Math.max(9,Math.round(step*scale)),w,horizon+2);
    const distant = {...p,leaf:p.far,leafShade:p.far,leafDark:p.far,leafLit:p.farLight,bark:p.far,barkLight:p.far};
    for (let x=-6; x<w+8; x+=Math.round((15+random()*12)*scale)) {
      const y = horizon-1+Math.floor(random()*3);
      if (forest) tree(ctx,x,y,(12+random()*8)*scale,(8+random()*4)*scale,distant,Math.round(x));
      else if (cerrado) tree(ctx,x,y,(6+random()*5)*scale,(4+random()*3)*scale,distant,Math.round(x));
      else palm(ctx,x,y,(.18+random()*.2)*scale,p,true);
    }
    rect(ctx,0,horizon,w,h-horizon,p.water[0]);
    for (const [i,t] of [.075,.19,.40,.68].entries()) {
      const y = horizon+(h-horizon)*t;
      rect(ctx,0,y,w,h-y+1,p.water[i+1]);
    }
    const marks=Math.round(w*(h-horizon)/105);
    for (let i=0; i<marks; i++) {
      const depth=random(), y=horizon+depth*(h-horizon), x=random()*w;
      const width=1+random()*(3+depth*9)*scale;
      rect(ctx,x,y,width,1,p.ripple[Math.min(3,Math.floor(depth*4))]);
    }
    for (const [x,y,width] of [[-.02,.025,.16],[.25,.009,.095],[.56,.04,.085],[.78,.016,.14]]) {
      const xx=x*w, yy=horizon+y*h, span=width*w;
      poly(ctx,[[xx,yy],[xx+span*.25,yy-2],[xx+span*.65,yy-3],[xx+span,yy],[xx+span*.8,yy+1],[xx,yy+1]],p.farLight);
      tuft(ctx,Math.round(xx+span*.4),Math.round(yy-1),p.far,2);
    }
    if (forest) {
      const bend=[[0,.35],[.34,.354],[.41,.37],[.424,.385],[.38,.395],[.39,.403],[.30,.414],[.14,.442],[0,.47]];
      for (const side of [0,1]) {
        const bank=bend.map(([x,y])=>[w*(side ? 1-x*.9 : x),h*y]);
        poly(ctx,bank.map(([x,y])=>[x,y+2]),p.far); poly(ctx,bank,p.farLight);
      }
    }
    playBank(ctx,w,h,p,false,cerrado,bankScale); playBank(ctx,w,h,p,true,cerrado,bankScale);
    if (!cerrado) {
      for (const [x,y,size] of [[.305,.74,5],[.328,.78,3],[.39,.87,8],[.419,.91,4],[.69,.71,4],[.658,.85,7],[.61,.92,4]]) {
        lily(ctx,w*x,h*y,Math.max(2,Math.round(size*scale)),p.mid,size>6);
      }
    }
    for (const [x,y,size] of nearTrees) {
      const s = size*scale, px = plantX(w,x,y,7*s,id,stageIndex), py = Math.round(h*y);
      if (forest || cerrado || x>.98) tree(ctx,px,py,(forest?65:cerrado?38:55)*s,(forest?28:cerrado?24:23)*s,p,Math.round(x*1000));
      else palm(ctx,px,py,s,p);
    }
    if (forest) {
      for (const [x,y,size] of highCrowns) {
        crown(ctx,Math.round(w*x),Math.round(h*y),size*scale,21*scale,p,random);
      }
    }
  }

  // Heel position and lift over one short step. A planted foot travels back
  // relative to the moving body, then folds and swings forward.
  const capybaraStep = [[3,0],[1,0],[-1,0],[-3,0],[-4,1],[-2,3],[1,4],[3,2]];
  function capybaraLeg(c, root, phase, hind, far) {
    const [reach,lift] = capybaraStep[phase];
    const heel = root + reach;
    const floor = (far ? 36 : 38) - lift;
    const knee = root + Math.round(reach * .4) + (hind ? -1 : 1);
    const bend = 32 - Math.round(lift * .5);
    const ink = '#583e31', shade = far ? '#795138' : '#95603f';
    poly(c,[[root-3,25],[root+4,25],[root+3,29],[knee+2,bend],[heel+1,floor-3],
      [heel+4,floor-2],[heel+4,floor],[heel-2,floor],[heel-3,floor-2],
      [knee-2,bend],[root-3,29]],ink);
    poly(c,[[root-2,26],[root+2,26],[knee+1,bend],[heel,floor-3],
      [heel+2,floor-2],[heel-1,floor-2],[knee-1,bend]],shade);
    if (!far) rect(c,heel-1,floor-2,3,1,'#b37a4e');
  }
  function animalEye(c, x, y, width, height, ink, shine, closed) {
    if (closed) {
      rect(c,x,y+height-1,width+1,1,ink);
      return;
    }
    rect(c,x,y,width,height,ink);
    rect(c,x+Math.floor((width-1)/2),y,1,1,shine);
  }
  function capybaraDepth(c, frame, back, eyesClosed) {
    const ink='#583e31', shade='#95603f', base='#b37a4e', warm='#c8965b', sun='#d7a766';
    // In depth the supporting paw recedes under the body; the swinging paw
    // lifts clear of the soil and comes back down slightly to the outside.
    function leg(x, phase, far) {
      const [reach,lift] = frame < 0 ? [0,0] : capybaraStep[(frame+phase)%8];
      const bottom = (far ? 35 : 37) + Math.round((back ? -reach : reach)*.36) - lift;
      const toe = x + (lift>1 ? Math.sign(x-28) : 0);
      const width = far ? 2 : 3;
      poly(c,[[x-width,25],[x+width,25],[x+width,30],[toe+2,bottom-3],
        [toe+width,bottom-1],[toe+width,bottom],[toe-width,bottom],
        [toe-width,bottom-2],[toe-2,bottom-3],[x-width,31]],ink);
      poly(c,[[x-width+1,27],[x+1,27],[toe+1,bottom-3],[toe+width-1,bottom-2],
        [toe-width+1,bottom-2],[x-1,30]],far ? '#795138' : shade);
      if (!far) rect(c,toe-1,bottom-2,2,1,base);
    }
    leg(22,back ? 6 : 0,true); leg(33,back ? 2 : 4,true);
    leg(17,back ? 0 : 6,false); leg(38,back ? 4 : 2,false);

    c.save();
    const phase = frame < 0 ? 0 : frame % 8;
    c.translate(phase===2 || phase===3 ? 1 : phase===6 || phase===7 ? -1 : 0, phase%4===2 ? -1 : 0);
    // Small, rounded ears sit high on both views of the blunt head.
    poly(c,[[15,10],[15,6],[17,4],[20,4],[22,7],[28,6],[33,7],
      [35,4],[38,4],[40,6],[40,10],[38,13],[17,13]],ink);
    poly(c,[[17,8],[17,6],[20,6],[21,9],[33,9],[36,6],[38,6],
      [38,9],[36,12],[19,12]],back ? warm : base);
    if (back) {
      poly(c,[[16,12],[20,9],[26,7],[32,8],[37,10],[39,14],[40,18],
        [35,20],[19,19],[15,16]],ink);
      poly(c,[[17,13],[20,11],[25,9],[32,10],[36,11],[38,16],[22,17],[17,16]],base);
      rect(c,23,10,5,1,sun);
    }
    // Broad hindquarters taper toward the shoulders; from the front the
    // cheeks and muzzle overlap the chest.
    poly(c,[[11,24],[11,19],[14,14],[19,11],[25,10],[32,10],[37,12],
      [41,15],[44,21],[44,25],[42,29],[38,32],[32,33],[22,33],[16,31],[13,29]],ink);
    poly(c,[[13,23],[13,19],[16,15],[21,13],[27,12],[32,12],[37,14],
      [40,17],[42,21],[42,25],[39,29],[34,31],[24,31],[18,29],[15,27]],base);
    poly(c,[[13,23],[16,25],[19,27],[23,28],[27,29],[33,29],[38,27],
      [42,23],[41,27],[38,30],[32,32],[23,31],[17,29],[14,27]],shade);
    if (back) {
      poly(c,[[15,19],[18,15],[22,14],[28,13],[33,14],[36,16],[31,16],
        [26,15],[22,16],[18,18],[16,21]],warm);
      rect(c,20,15,3,1,sun); rect(c,25,14,3,1,sun);
      for (const [x,y] of [[16,23],[20,20],[23,23],[26,19],[31,22],[35,20],[37,25]]) {
        rect(c,x,y,2,1,warm);
      }
      rect(c,18,25,2,1,shade); rect(c,32,26,2,1,shade);
    } else {
      poly(c,[[15,13],[17,10],[21,8],[26,7],[31,7],[35,8],[38,10],[40,14],
        [40,19],[39,22],[37,24],[34,26],[26,26],[21,24],[17,21],[15,18]],ink);
      poly(c,[[17,13],[19,10],[24,9],[29,9],[34,10],[37,11],[38,15],
        [38,20],[35,23],[28,24],[22,22],[18,19],[17,16]],warm);
      poly(c,[[17,15],[20,16],[23,18],[26,19],[26,23],[22,22],[18,19]],base);
      // Flat-topped nose with two wide-set nostrils and a short lower lip.
      poly(c,[[22,18],[25,16],[32,16],[37,17],[39,19],[39,22],[36,25],
        [27,25],[23,23]],shade);
      poly(c,[[24,19],[26,17],[32,17],[36,18],[37,20],[37,22],[34,23],
        [28,23],[25,22]],'#c68d59');
      animalEye(c,19,13,3,2,ink,'#fff5cc',eyesClosed);
      animalEye(c,34,13,3,2,ink,'#fff5cc',eyesClosed);
      rect(c,25,18,3,2,ink); rect(c,34,18,2,2,ink);
      rect(c,29,22,5,1,ink); rect(c,25,10,3,1,sun);
      rect(c,18,7,2,2,shade); rect(c,36,7,2,2,shade);
      rect(c,16,24,3,1,warm); rect(c,19,26,2,1,warm);
    }
    c.restore();
  }
  function capybara(c, frame = -1, eyesClosed = false) {
    const ink='#583e31', shadow='#95603f', base='#b37a4e', warm='#c8965b', sun='#d7a766', belly='#c68d59';
    const walking = frame >= 0;
    if (walking) {
      capybaraLeg(c,20,(frame+4)%8,true,true);
      capybaraLeg(c,37,(frame+2)%8,false,true);
      capybaraLeg(c,13,frame%8,true,false);
      capybaraLeg(c,32,(frame+6)%8,false,false);
      c.save();
      c.translate(0,frame%4 === 2 ? -1 : 0);
    } else {
      poly(c,[[15,25],[23,26],[21,34],[24,34],[25,36],[17,36]],ink);
      poly(c,[[33,25],[40,25],[39,33],[42,34],[42,36],[36,36]],ink);
    }
    const underside = walking ? [[30,30],[24,31],[18,30],[10,30]] :
      [[35,35],[38,36],[38,38],[31,38],[29,36],[29,30],[24,31],[18,30],[16,35],[18,36],[18,38],[11,38],[9,36],[10,30]];
    const bellyFur = walking ? [[31,28],[25,29],[17,28],[12,29]] :
      [[33,35],[35,36],[32,36],[31,34],[31,28],[25,29],[17,28],[14,34],[15,36],[12,36],[12,29]];
    poly(c,[[4,19],[6,15],[10,12],[15,11],[23,11],[29,12],[32,10],[32,7],[34,4],[38,4],[40,7],[42,7],[43,5],[46,6],[47,10],[48,12],[51,13],[52,16],[54,17],[54,22],[52,25],[48,26],[43,26],[40,28],[36,29],...underside,[7,28],[4,24]],ink);
    poly(c,[[6,19],[9,15],[15,13],[23,13],[29,14],[34,11],[35,7],[37,6],[39,9],[43,9],[44,7],[45,8],[45,11],[47,14],[50,15],[50,18],[53,18],[52,23],[48,24],[43,24],[38,27],[34,28],...bellyFur,[8,26],[6,23]],base);
    poly(c,[[7,18],[12,15],[17,14],[24,14],[28,16],[23,17],[18,16],[14,17],[11,17],[8,20]],warm);
    const haunch = walking ? [[14,29]] : [[14,33],[14,35],[12,35]];
    const shoulder = walking ? [] : [[32,34],[31,33]];
    poly(c,[[7,22],[10,23],[12,26],[17,27],[22,27],[24,28],[18,29],...haunch,[12,28],[9,26]],shadow);
    poly(c,[[23,26],[28,26],[31,24],[34,23],[39,23],[43,21],[48,21],[48,24],[42,24],[38,27],[33,28],...shoulder,[31,28],[25,29]],shadow);
    poly(c,[[32,16],[34,11],[38,10],[41,11],[45,10],[47,15],[48,17],[43,18],[41,21],[38,21],[38,18],[35,17]],warm);
    poly(c,[[42,18],[47,16],[50,17],[51,19],[52,21],[50,23],[46,24],[42,23],[40,22]],belly);
    rect(c,34,7,2,4,ink);rect(c,36,6,2,2,warm);rect(c,44,8,1,2,ink);
    animalEye(c,43,13,3,3,ink,'#fff5cc',eyesClosed);
    rect(c,50,17,3,2,ink);rect(c,49,21,3,1,ink);rect(c,47,22,2,1,shadow);
    rect(c,40,18,3,1,'#d79269');
    [[13,14,4],[18,14,2],[35,12,3],[38,11,2]].forEach(([x,y,w])=>rect(c,x,y,w,1,sun));
    [[11,20],[14,19],[17,22],[21,19],[26,21],[27,18],[10,22],[22,24]].forEach(([x,y],i)=>rect(c,x,y,i%3===0?2:1,1,i%2?warm:shadow));
    if (walking) c.restore();
  }
  // Knee, hock and paw positions for a full stride. X is measured from the hip or shoulder.
  const wolfHindStride = [
    [5,26,1,32,6,38], [4,27,-1,33,3,38], [2,27,-4,32,0,38], [0,27,-7,32,-4,38],
    [-2,26,-8,32,-8,37], [0,25,-7,30,-5,34], [4,25,-3,29,0,33], [6,25,0,30,6,35]
  ];
  const wolfForeStride = [
    [0,25,5,32,8,38], [-1,26,3,33,5,38], [-2,26,0,33,1,38], [-3,26,-3,33,-3,38],
    [-4,26,-5,32,-7,37], [-5,25,-2,31,-6,33], [-3,24,3,28,0,32], [-1,24,5,29,7,34]
  ];
  function wolfLeg(c, x, y, pose, far, fur, shin) {
    const [knee,ky,hock,hy,paw,py]=pose;
    const lift=far?2:0;
    const k=x+knee, h=x+hock, p=x+paw;
    const sole=py-lift, ankle=hy-lift;
    poly(c,[[x-2,y],[x+3,y],[k+2,ky],[h+1,ankle],[p+1,sole-2],
      [p+3,sole-1],[p+3,sole],[p-1,sole],[p-2,sole-2],[h-2,ankle],
      [k-2,ky+1],[x-2,y+3]], far?'#4c403b':'#443c36');
    poly(c,[[x-2,y],[x+2,y],[k+2,ky-1],[k,ky+2],[k-2,ky+1],[x-2,y+3]],fur);
    if (!far) {
      poly(c,[[k,ky+2],[k+1,ky+1],[h+1,ankle],[p,sole-2],[h-1,ankle]],shin);
    }
  }
  function manedWolf(c, frame = -1, eyesClosed = false, sniff = 0) {
    const ink='#47392f', black='#45413b', blackLight='#655447', deep='#9d5339', coat='#c97446', hi='#e59a5a', ivory='#f3dcab';
    function headPoint(x, y) {
      if (!sniff || x < 36 || y > 23) return [x, y];
      const ear = Math.max(0, 1 - y / 10);
      const muzzle = Math.max(0, (x - 40) / 15) * Math.min(1, Math.max(0, (y - 7) / 7));
      return [x + Math.round(ear * sniff * 2), y - Math.round(sniff * (ear + muzzle * 5))];
    }
    function headShape(points, color) {
      poly(c, sniff ? points.map(([x,y]) => headPoint(x,y)) : points, color);
    }
    const walking=frame>=0;
    const tail=walking?[0,-1,-1,0,1,1,0,0][frame]:0;
    poly(c,[[16,15],[12,16],[9,18+tail],[4,19+tail],[1,16+tail],[1,21+tail],[5,24+tail],[11,24],[16,21],[18,18]],ink);
    poly(c,[[16,17],[13,19],[9,22+tail],[5,22+tail],[3,20+tail],[7,20+tail],[12,18]],coat);
    poly(c,[[2,18+tail],[6,20+tail],[8,20+tail],[6,22+tail],[4,22+tail],[2,21+tail]],ivory);
    if (walking) {
      wolfLeg(c,21,21,wolfHindStride[(frame+4)%8],true,deep,blackLight);
      wolfLeg(c,36,20,wolfForeStride[(frame+7)%8],true,deep,blackLight);
      wolfLeg(c,16,20,wolfHindStride[frame],false,coat,blackLight);
      wolfLeg(c,34,20,wolfForeStride[(frame+3)%8],false,coat,blackLight);
    } else {
      poly(c,[[19,22],[25,24],[23,28],[20,34],[21,36],[17,36],[17,34],[20,27]],black);
      poly(c,[[34,22],[38,21],[38,32],[41,33],[41,35],[36,35],[35,30]],black);
    }
    const outline=walking?[[36,24],[33,25],[29,24],[23,24],[19,23],[16,25],[12,24]]:
      [[36,26],[34,31],[34,36],[37,37],[37,39],[31,39],[30,37],[31,28],[31,25],[25,24],[20,24],[17,27],[14,31],[13,36],[15,37],[15,39],[10,39],[9,37],[11,31],[13,26],[12,24]];
    const belly=walking?[[35,22],[33,24],[28,23],[20,22],[16,24],[13,23]]:
      [[35,22],[33,27],[32,23],[26,23],[20,22],[17,24],[14,28],[13,26]];
    headShape([[11,21],[13,16],[17,13],[24,12],[28,12],[30,10],[31,12],[33,8],[34,10],[36,6],[36,3],[38,1],[42,7],[45,7],[46,2],[48,1],[50,4],[50,11],[49,13],[51,15],[55,16],[55,19],[52,21],[46,21],[41,18],[38,21],...outline],ink);
    headShape([[13,20],[16,16],[21,14],[27,14],[31,15],[35,12],[39,10],[42,9],[47,10],[48,12],[47,14],[50,16],[53,17],[53,19],[49,20],[46,19],[42,17],[38,18],...belly],coat);
    poly(c,[[13,21],[16,19],[18,18],[17,21],[20,22],...(walking?[[17,24],[13,23]]:[[18,25],[15,27],[13,30],[12,29]])],deep);
    poly(c,[[18,16],[22,14],[28,14],[29,16],[25,16],[21,17]],hi);
    poly(c,[[31,13],[32,10],[33,12],[35,8],[35,11],[37,8],[40,8],[41,10],[38,13],[35,15],[30,16],[27,16]],black);
    headShape([[37,4],[38,3],[41,8],[39,10],[38,8]],coat);
    headShape([[46,9],[47,4],[48,3],[49,5],[49,9],[48,11]],coat);
    rect(c,...headPoint(38,5),1,3,ivory);rect(c,...headPoint(48,5),1,4,ivory);
    headShape([[42,15],[47,14],[50,16],[52,17],[54,18],[52,20],[47,19],[44,18]],ivory);
    animalEye(c,...headPoint(46,12),2,2,ink,'#fff8dc',eyesClosed);
    rect(c,...headPoint(52,16),3,2,ink);
    if (!walking) {
      poly(c,[[13,28],[15,26],[15,29],[13,33],[12,36],[14,37],[11,37],[11,33]],blackLight);
      rect(c,32,29,1,6,blackLight);
    }
    rect(c,22,20,6,1,hi);
  }
  function wolfDepth(c, frame, back, eyesClosed) {
    const ink='#47392f', stocking='#45413b', glint='#655447', rust='#9d5339';
    const coat='#c97446', light='#e59a5a', cream='#f3dcab';
    const walking=frame>=0;
    const weight=walking?[0,-1,-1,0,0,1,1,0][frame]:0;
    const rise=walking && frame%4===2 ? -1 : 0;
    function leg(x, side, phase, far) {
      const step=(frame+phase)%8;
      const lift=walking?[0,0,1,2,4,6,4,2][step]:0;
      const spread=walking?[1,1,0,0,-1,-1,0,1][step]:0;
      const knee=x+side*(back&&!far?2:1);
      const paw=x+side*spread;
      const sole=(far?35:39)-lift;
      const joint=28-Math.floor(lift/2);
      const ankle=sole-3;
      poly(c,[[x-2,20],[x+3,20],[knee+2,joint],[paw+1,ankle],[paw+2,sole-2],
        [paw+2,sole],[paw-2,sole],[paw-2,sole-2],[paw-1,ankle],[knee-2,joint]],ink);
      poly(c,[[x-1,21],[x+2,21],[knee+1,joint-1],[knee,joint+1],[knee-1,joint]],far?rust:coat);
      poly(c,[[knee-1,joint],[knee+1,joint-1],[paw+1,ankle],[paw+1,sole-1],
        [paw-1,sole-1],[paw,ankle]],far?ink:stocking);
      if (!far) rect(c,paw-1,sole-2,2,1,glint);
    }
    leg(25,-1,3,true);
    leg(30,1,7,true);
    leg(22,-1,0,false);
    leg(33,1,4,false);
    c.save();
    c.translate(weight,rise);
    if (back) {
      // Ears, nape and dorsal mane are seen beyond the nearer, rounded haunches.
      poly(c,[[19,2],[21,1],[26,6],[30,6],[34,1],[37,1],[37,8],[35,11],
        [35,15],[32,18],[23,17],[21,13],[20,9]],ink);
      poly(c,[[21,3],[25,7],[27,8],[30,7],[34,4],[35,3],[35,8],[33,11],
        [33,14],[23,14],[22,9]],coat);
      poly(c,[[21,3],[23,5],[24,8],[22,7]],rust);
      poly(c,[[31,8],[35,3],[35,6],[33,9]],light);
      poly(c,[[25,10],[28,9],[30,11],[33,13],[35,16],[37,20],[37,24],
        [35,27],[32,28],[29,26],[25,27],[22,28],[19,26],[18,23],[19,18],[22,14]],ink);
      poly(c,[[23,14],[27,11],[30,12],[34,16],[36,20],[35,24],[33,26],
        [29,24],[26,25],[22,26],[20,24],[20,20]],coat);
      poly(c,[[20,20],[23,17],[26,17],[24,19],[22,20],[21,23],[20,24]],light);
      poly(c,[[31,15],[34,17],[35,21],[34,24],[32,26],[30,24],[32,22]],rust);
      poly(c,[[25,9],[27,8],[28,9],[30,9],[31,12],[30,12],[31,15],[29,15],
        [30,18],[28,17],[27,19],[26,16],[25,16],[26,13],[24,13]],stocking);
      rect(c,27,10,1,4,glint);
      const tip=walking?[0,1,2,2,1,0,-1,-1][frame]:0;
      poly(c,[[27,20],[30,19],[32,22],[32,24],[34+tip,27],[36+tip,28],
        [35+tip,30],[32+tip,31],[29+tip,29],[27,26],[26,23]],ink);
      poly(c,[[27,21],[30,21],[31,23],[31,25],[33+tip,27],[32+tip,29],[29+tip,27],[28,25]],rust);
      poly(c,[[29,21],[30,21],[30,24],[32+tip,26],[31+tip,27],[29,25]],coat);
      poly(c,[[31+tip,26],[33+tip,27],[35+tip,28],[33+tip,30],[30+tip,28]],cream);
    } else {
      poly(c,[[31,16],[35,16],[38,18],[39,22],[42,24],[41,26],[38,26],[35,24],[32,21]],ink);
      poly(c,[[34,17],[37,19],[38,23],[40,24],[38,25],[35,22]],coat);
      rect(c,38,23,2,2,cream);
      poly(c,[[19,18],[21,13],[25,11],[31,12],[35,15],[37,19],[36,23],
        [34,27],[30,26],[28,28],[25,27],[21,27],[19,24]],ink);
      poly(c,[[21,18],[24,14],[30,13],[34,16],[35,19],[34,24],[32,26],
        [30,25],[27,26],[23,25],[21,26],[20,22]],coat);
      poly(c,[[21,16],[24,14],[27,16],[25,19],[23,20],[22,23],[21,21]],light);
      poly(c,[[31,15],[34,16],[35,21],[33,25],[31,24],[32,20]],rust);
      poly(c,[[25,16],[30,17],[31,19],[29,19],[29,21],[27,23],[26,20],[24,20]],cream);
      // An elongated muzzle below the cheek fur keeps the front silhouette canine.
      poly(c,[[17,2],[19,1],[22,3],[25,7],[30,7],[33,3],[36,1],[38,2],
        [38,7],[36,11],[35,12],[37,15],[34,15],[35,17],[32,17],
        [30,20],[28,22],[25,21],[24,19],[23,17],[20,17],[21,15],[18,15],[20,12],[18,9]],ink);
      poly(c,[[19,3],[22,5],[25,9],[30,9],[34,5],[36,3],[36,7],[34,10],
        [33,12],[35,14],[32,14],[33,16],[30,16],[28,20],[26,19],
        [24,16],[21,16],[23,14],[20,14],[22,12],[21,9],[19,7]],coat);
      poly(c,[[19,3],[22,6],[23,9],[21,8],[20,7]],cream);
      poly(c,[[32,9],[34,6],[36,4],[35,8],[33,10]],cream);
      poly(c,[[24,9],[28,8],[30,10],[28,11],[27,15],[26,13]],light);
      poly(c,[[21,14],[24,14],[26,16],[29,16],[31,14],[34,14],[32,16],
        [30,17],[28,20],[26,19],[25,17],[23,16]],cream);
      animalEye(c,23,12,2,2,ink,cream,eyesClosed);
      animalEye(c,30,12,2,2,ink,cream,eyesClosed);
      rect(c,26,16,4,2,ink); rect(c,27,18,2,1,ink);
    }
    c.restore();
  }
  // Heel travel, toe lift, hock offset and fore knee offset for one footfall.
  const tapirFootfall = [
    [5,0,1,3], [2,0,-1,2], [-1,0,-3,0], [-4,0,-5,-1],
    [-6,1,-6,-2], [-4,4,-6,0], [0,5,-4,3], [4,3,-1,5]
  ];
  function tapir(c, frame = -1, eyesClosed = false) {
    const ink='#423d3c', dark='#62585b', base='#827579', light='#a49491', sun='#bcaaa0', pink='#cc9f93';
    const walking = frame >= 0;
    function leg(root, offset, hind, far) {
      const [step, lift, hock, knee] = tapirFootfall[(frame + offset) % 8];
      const joint = root + (hind ? hock : knee);
      const ankle = root + step;
      const sole = (far ? 36 : 38) - lift;
      const bend = (far ? 30 : 32) - Math.round(lift / 2);
      const width = far ? 2 : 3;
      poly(c,[[root-4,24],[root+4,24],[joint+width,bend],[ankle+2,sole-3],
        [ankle+4,sole-2],[ankle+4,sole],[ankle-width,sole],[ankle-3,sole-2],[joint-width,bend+1]],ink);
      poly(c,[[root-3,25],[root+2,25],[joint+width-1,bend],[ankle+1,sole-3],
        [ankle+2,sole-2],[ankle-1,sole-2],[joint-1,bend]],far ? dark : base);
      if (!far) rect(c,ankle-1,sole-2,2,1,light);
    }
    if (walking) {
      leg(17,4,true,true);
      leg(35,2,false,true);
      leg(12,0,true,false);
      leg(31,6,false,false);
      c.save();
      if (frame % 4 === 2) c.translate(0,-1);
    } else {
      poly(c,[[12,26],[18,25],[19,33],[22,34],[21,36],[15,36]],dark);
      poly(c,[[32,25],[38,24],[37,32],[39,34],[39,36],[34,36]],dark);
    }
    const outline = walking ? [[34,28],[28,30],[22,31],[16,30],[8,29]]
      : [[34,28],[34,34],[37,35],[37,38],[29,38],[28,35],[28,30],[22,31],[17,30],[16,34],[18,35],[18,38],[10,38],[8,35],[8,29]];
    const belly = walking ? [[32,28],[24,29],[17,28],[10,28]]
      : [[32,28],[32,35],[34,36],[30,36],[30,28],[24,29],[17,28],[14,31],[14,34],[16,36],[11,36],[10,34],[10,28]];
    poly(c,[[3,24],[3,19],[5,15],[9,12],[15,10],[20,10],[25,11],[29,11],[31,9],[33,8],[34,4],[36,2],[39,3],[41,7],[43,7],[44,4],[47,3],[48,6],[47,10],[48,13],[50,16],[51,20],[53,24],[55,24],[55,28],[51,30],[47,28],[45,23],[42,22],[39,24],[36,26],...outline,[5,28],[4,26],[2,27],[1,26]],ink);
    poly(c,[[5,21],[6,17],[9,14],[16,12],[22,12],[28,14],[32,11],[36,10],[36,6],[38,4],[40,9],[44,9],[45,6],[47,5],[45,11],[46,14],[48,17],[50,22],[51,25],[54,26],[52,28],[49,26],[46,21],[42,20],[38,23],[35,26],...belly,[7,26],[5,25]],base);
    poly(c,[[7,18],[11,15],[17,13],[21,13],[25,14],[25,16],[16,15],[10,18],[8,21]],light);
    poly(c,[[30,14],[33,10],[35,10],[36,9],[38,9],[40,10],[36,11],[33,14],[31,18],[28,19]],dark);
    const underside = walking ? [[31,28],[22,30],[16,28],[11,28]]
      : [[31,28],[31,34],[30,35],[29,28],[22,30],[16,28],[13,32],[13,35],[11,35],[11,28]];
    poly(c,[[8,24],[13,26],[19,26],[23,27],[30,25],[35,24],[38,20],[42,20],[39,23],[34,27],...underside],dark);
    poly(c,[[38,12],[42,10],[44,11],[46,15],[48,18],[49,22],[52,26],[51,27],[48,24],[45,19],[41,18]],light);
    rect(c,36,5,2,3,pink);rect(c,37,4,2,1,'#f1dec1');rect(c,45,6,1,3,pink);
    animalEye(c,43,14,3,2,ink,'#fff5cf',eyesClosed);
    rect(c,52,25,2,2,ink);
    [[12,15,3],[16,14,4],[40,11,3],[47,19,1]].forEach(([x,y,w])=>rect(c,x,y,w,1,sun));
    [[10,21],[17,19],[21,23],[24,19],[26,22]].forEach(([x,y])=>rect(c,x,y,2,1,'#90817f'));
    if (walking) c.restore();
  }
  function tapirDepth(c, frame = -1, back = false, eyesClosed = false) {
    const ink='#423d3c', dark='#62585b', base='#827579', light='#a49491', sun='#bcaaa0', pink='#cc9f93';
    const walking = frame >= 0;
    const sway = walking ? [0,1,1,0,0,-1,-1,0][frame] : 0;

    function foot(root, side, offset, near) {
      const phase = walking ? (frame + offset) % 8 : 0;
      const travel = back ? [1,1,0,0,2,5,6,4] : [0,0,1,1,3,6,5,2];
      const sole = (near ? 38 : 35) - (walking ? travel[phase] : 0);
      const swing = walking && phase > 3;
      const knee = root + (swing ? side : 0);
      const heel = knee + (swing && phase < 7 ? side : 0);
      const ankleWidth = near ? 3 : 2;
      poly(c,[[root-3,25],[root+3,25],[knee+2,30],[heel+ankleWidth,sole-2],
        [heel+ankleWidth,sole],[heel-ankleWidth,sole],[heel-ankleWidth,sole-2],[knee-2,30]],ink);
      poly(c,[[root-2,25],[root+2,25],[knee+1,30],[heel+1,sole-2],
        [heel-1,sole-2],[knee-1,30]],near ? base : dark);
      if (near) rect(c,heel-2,sole-2,2,1,light);
    }
    foot(17,-1,back ? 6 : 4,false);
    foot(38,1,back ? 2 : 0,false);
    foot(20,-1,back ? 4 : 6,true);
    foot(34,1,back ? 0 : 2,true);

    c.save();
    c.translate(sway, walking && frame % 4 === 2 ? -1 : 0);
    // The ears and nape rise above the haunches in the rear view.
    poly(c,[[19,12],[16,9],[16,5],[18,3],[21,4],[24,8],[29,7],[33,8],
      [36,4],[39,3],[41,5],[40,9],[37,12],[36,16],[21,17]],ink);
    poly(c,[[18,6],[19,5],[21,6],[23,10],[20,10],[18,8]],back ? base : pink);
    poly(c,[[35,9],[37,6],[39,5],[39,8],[37,10]],back ? base : pink);
    rect(c,18,4,2,1,'#f1dec1'); rect(c,37,4,2,1,'#f1dec1');
    poly(c,[[22,11],[25,8],[30,8],[34,10],[36,14],[34,17],[22,16]],base);
    if (back) {
      poly(c,[[24,13],[26,10],[29,9],[32,10],[29,10],[27,13]],dark);
      poly(c,[[12,20],[14,16],[19,12],[23,11],[29,11],[34,12],[38,14],[42,19],
        [43,23],[42,27],[39,30],[34,32],[30,31],[27,32],[23,32],[19,31],[15,29],[12,26]],ink);
      poly(c,[[14,20],[16,17],[20,14],[24,13],[30,13],[34,14],[38,16],[40,19],
        [41,23],[39,27],[36,29],[32,30],[28,29],[25,30],[20,29],[16,27],[14,25]],base);
      poly(c,[[15,20],[17,17],[21,14],[25,13],[28,13],[25,15],[21,16],[18,19],[16,23]],light);
      poly(c,[[14,24],[16,26],[20,27],[24,27],[26,25],[27,27],[25,30],[21,30],[16,28]],dark);
      poly(c,[[30,28],[34,28],[38,26],[40,22],[41,21],[41,25],[38,29],[33,30],[30,30]],dark);
      // A short tail rests against the rounded rump.
      poly(c,[[28,20],[31,20],[32,23],[31,26],[29,28],[27,27],[28,24]],dark);
      poly(c,[[29,20],[30,20],[30,24],[29,25]],light);
      rect(c,19,17,3,1,sun); rect(c,19,23,2,1,'#90817f'); rect(c,35,20,2,1,'#90817f');
    } else {
      poly(c,[[12,20],[14,16],[19,12],[25,10],[32,10],[37,13],[41,18],[42,23],
        [41,27],[38,30],[32,32],[23,32],[17,30],[13,27],[12,24]],ink);
      poly(c,[[14,20],[16,17],[20,14],[26,12],[32,12],[36,15],[39,19],[40,24],
        [38,27],[34,29],[30,30],[23,30],[18,28],[15,26]],base);
      poly(c,[[14,22],[16,17],[20,14],[22,14],[19,17],[17,20],[16,24]],light);
      poly(c,[[15,24],[18,27],[23,27],[23,23],[31,24],[37,22],[39,20],[39,25],
        [36,28],[31,30],[23,30],[18,28]],dark);
      // The cheeks taper into a flexible snout, turned just enough to show its length.
      poly(c,[[18,12],[20,9],[24,7],[30,7],[35,9],[38,12],[38,17],[36,20],
        [35,22],[36,24],[39,26],[39,28],[37,30],[34,29],[30,26],[28,23],
        [24,22],[21,20],[19,17]],ink);
      poly(c,[[20,12],[22,10],[25,9],[30,9],[34,10],[36,13],[36,17],[34,20],
        [33,22],[34,25],[37,27],[37,28],[34,27],[31,24],[29,21],[25,20],[22,18]],base);
      poly(c,[[22,12],[24,10],[29,9],[31,10],[27,11],[26,13],[24,14]],light);
      poly(c,[[27,17],[29,15],[32,15],[33,17],[32,20],[33,23],[35,25],[34,26],
        [31,23],[30,20]],light);
      poly(c,[[21,16],[23,17],[26,18],[28,21],[25,20],[22,19]],dark);
      animalEye(c,22,14,3,2,ink,'#fff5cf',eyesClosed);
      animalEye(c,33,13,3,2,ink,'#fff5cf',eyesClosed);
      rect(c,36,26,2,1,ink); rect(c,24,10,3,1,sun);
    }
    c.restore();
  }
  function sprite(canvas,kind,frame = -1,view = 'side',eyesClosed = false) {
    const ctx=prepare(canvas,56,40);
    const blink = frame < 0 && eyesClosed;
    if (view === 'front' || view === 'back') {
      const back = view === 'back';
      if (kind === 'lobo') wolfDepth(ctx,frame,back,blink);
      else if (kind === 'anta') tapirDepth(ctx,frame,back,blink);
      else capybaraDepth(ctx,frame,back,blink);
      return;
    }
    if(kind==='lobo')manedWolf(ctx,frame,blink);
    else if(kind==='anta')tapir(ctx,frame,blink);
    else capybara(ctx,frame,blink);
  }
  function sniff(canvas, progress) {
    const p = Math.max(0, Math.min(1, progress));
    const alert = Math.min(1, p / .22, (1 - p) / .2);
    const inhale = .72 + .28 * Math.cos((p - .45) * Math.PI * 8);
    const ctx = canvas.width === 56 && canvas.height === 40 ? canvas.getContext('2d') : prepare(canvas, 56, 40);
    ctx.clearRect(0, 0, 56, 40);
    manedWolf(ctx, -1, false, alert * inhale);
  }
  function log(c) {
    const ink='#60432f', shade='#855135', wood='#a86c40', lit='#cf9559', light='#f1bd77';
    poly(c,[[3,12],[25,4],[30,3],[34,4],[37,7],[38,11],[36,15],[32,16],[11,23],[7,23],[4,21],[2,18]],ink);
    poly(c,[[4,13],[26,6],[31,4],[34,6],[35,9],[32,14],[10,21],[6,21],[4,19]],wood);
    poly(c,[[8,18],[32,10],[35,8],[35,13],[33,15],[10,22],[7,21]],shade);
    poly(c,[[5,13],[25,6],[31,5],[28,7],[12,13],[10,15]],lit);
    poly(c,[[26,7],[29,4],[32,4],[35,6],[36,9],[36,12],[33,15],[30,15],[27,13],[26,10]],ink);
    poly(c,[[28,7],[30,5],[33,5],[35,8],[35,11],[33,14],[30,14],[28,12]],light);
    poly(c,[[29,8],[31,6],[33,7],[34,9],[34,11],[32,13],[30,12],[29,10]],lit);
    rect(c,31,8,2,1,wood);rect(c,32,9,1,2,wood);rect(c,30,10,2,1,wood);
    poly(c,[[7,16],[13,13],[14,13],[13,15],[8,17]],shade);
    poly(c,[[16,14],[25,10],[25,12],[19,14],[17,15]],lit);
    poly(c,[[14,13],[15,9],[15,7],[17,7],[19,10],[18,12]],ink);
    rect(c,16,8,1,3,lit);
  }
  function stone(c) {
    const ink='#495752', shade='#788987', base='#a3aaa1',hi='#cdd0b9',shine='#e2dec4';
    poly(c,[[2,18],[4,14],[7,12],[9,8],[13,6],[23,5],[26,7],[29,7],[32,11],[36,15],[37,18],[34,21],[22,22],[9,22],[3,21]],ink);
    poly(c,[[4,18],[6,15],[9,13],[11,9],[15,7],[22,7],[25,8],[28,9],[31,12],[35,16],[35,18],[32,20],[22,20],[10,21],[5,20]],base);
    poly(c,[[8,15],[12,9],[16,8],[21,8],[18,10],[16,12],[11,13]],hi);
    poly(c,[[16,13],[18,10],[23,8],[26,9],[29,11],[27,12],[22,11],[19,13]],hi);
    poly(c,[[6,18],[12,17],[15,18],[20,17],[23,14],[25,15],[29,15],[31,13],[34,16],[34,18],[31,19],[22,20],[8,20]],shade);
    rect(c,13,9,4,1,shine);rect(c,10,11,3,1,shine);rect(c,24,12,2,1,base);
    rect(c,17,14,2,1,shade);rect(c,26,17,3,1,'#8e9991');
  }
  function leaves(c) {
    const ink='#395944', dark='#467049', mid='#65954f', lit='#a5b95c';
    poly(c,[[3,20],[11,16],[21,12],[33,5],[36,6],[35,9],[25,14],[10,22],[4,23]],'#6a5037');
    poly(c,[[5,21],[18,15],[32,8],[34,7],[33,9],[20,16],[8,22]],'#c39059');
    const blades=[
      [[[9,18],[6,17],[4,13],[4,7],[9,8],[13,11],[13,14]],[[6,9],[10,12],[11,15],[8,14]]],
      [[[13,16],[12,12],[14,7],[18,3],[20,3],[21,8],[19,13]],[[15,12],[16,7],[19,4],[18,9]]],
      [[[19,14],[20,9],[24,5],[30,3],[29,8],[27,11],[23,14]],[[22,11],[24,7],[28,5],[25,9]]],
      [[[22,13],[27,11],[32,11],[37,14],[34,17],[29,17],[24,16]],[[27,13],[31,12],[35,14],[31,14]]],
      [[[13,17],[17,15],[22,15],[27,18],[23,21],[18,21],[14,20]],[[16,17],[21,16],[24,18],[20,18]]],
      [[[7,20],[11,19],[15,20],[17,23],[13,24],[9,23]],[[9,21],[12,20],[15,22]]]
    ];
    for(const [blade,vein] of blades){
      poly(c,blade,ink);
      const b=blade.map(([x,y])=>[x,y-1]);
      poly(c,b,mid);poly(c,vein,lit);
    }
    rect(c,17,13,2,2,dark);rect(c,16,15,3,2,'#d6ad68');rect(c,17,17,2,1,'#8e663f');
  }
  function objectSheet(file, keys, width, height) {
    const image = new Image();
    const waiting = new Map();
    const ready = new Promise(resolve => {
      image.onload = () => {
        for (const repaint of waiting.values()) repaint();
        waiting.clear();
        resolve();
      };
      image.onerror = () => { waiting.clear(); resolve(); };
    });
    image.src = 'assets/objetos/' + file;
    return {
      ready,
      draw(canvas, key, repaint) {
        const i = keys.indexOf(key);
        if (i < 0) return false;
        // The PNG header can expose the dimensions before drawImage can paint any pixels.
        if (!image.complete) {
          waiting.set(canvas, repaint);
          return false;
        }
        if (image.naturalWidth !== width * keys.length || image.naturalHeight !== height) return false;
        waiting.delete(canvas);
        const ctx = prepare(canvas, width, height);
        ctx.drawImage(image, i * width, 0, width, height, 0, 0, width, height);
        return true;
      }
    };
  }
  const pieceSheet = objectSheet('pecas.png', ['tronco', 'pedra', 'folhas'], 240, 156);
  const fruitSheet = objectSheet('frutas.png', ['pantanal', 'cerrado', 'amazonia'], 200, 160);

  function piece(canvas,type) {
    canvas.dataset.material = type;
    if (pieceSheet.draw(canvas, type, () => piece(canvas, type))) return;
    const ctx=prepare(canvas,40,26);
    if(type==='pedra')stone(ctx);
    else if(type==='folhas')leaves(ctx);
    else log(ctx);
  }

  function bocaiuva(c) {
    const outline='#534f37', shadow='#918143', rind='#c4ac59', pulp='#edb448';
    // A whole palm fruit behind a half with its golden pulp and dark stone exposed.
    disc(c,15,15,10,11,outline);
    disc(c,15,15,9,10,shadow);
    disc(c,14,14,8,9,rind);
    poly(c,[[7,14],[8,10],[10,8],[14,7],[14,9],[11,10],[9,14]],'#e0c773');
    poly(c,[[12,6],[14,5],[15,3],[18,2],[19,3],[17,5],[17,7],[14,8]],outline);
    rect(c,17,3,2,1,'#aa8756');
    rect(c,9,17,1,1,shadow);
    disc(c,25,21,10,9,outline);
    disc(c,25,21,9,8,shadow);
    disc(c,25,20,8,7,pulp);
    poly(c,[[18,20],[19,17],[22,15],[26,14],[29,15],[28,16],[24,16],[21,17],[20,20]],'#ffdb72');
    disc(c,25,21,4,4,'#bb813d');
    disc(c,25,20,3,3,'#785236');
    rect(c,24,18,2,1,'#997147');
    rect(c,28,24,2,1,'#f9cb62');
  }
  function wolfApple(c) {
    const ink='#45523d', shadow='#788749', skin='#acb763', light='#cbd07c';
    disc(c,20,18,13,12,ink);
    disc(c,20,18,12,11,shadow);
    disc(c,19,17,11,10,skin);
    poly(c,[[9,17],[10,13],[13,10],[17,9],[16,12],[13,14],[12,18],[10,20]],light);
    poly(c,[[22,8],[26,10],[29,13],[30,17],[28,15],[26,12],[24,11]],'#97a45a');
    for (const [x,y] of [[13,19],[15,21],[19,25],[23,23],[25,15],[27,20]])
      rect(c,x,y,1,1,shadow);
    rect(c,10,16,2,1,'#e6e1a1'); rect(c,12,13,2,1,'#e6e1a1');
    // Persistent star-shaped calyx and woody stem of the lobeira.
    poly(c,[[19,7],[21,4],[25,2],[27,2],[26,4],[23,5],[22,8],[26,8],
      [29,11],[24,10],[23,12],[23,15],[20,11],[18,12],[15,14],[16,10],
      [12,10],[14,8],[17,7]],ink);
    poly(c,[[16,8],[20,8],[22,6],[22,9],[25,9],[22,10],[22,12],
      [20,10],[17,12],[18,9],[15,10]],'#84916b');
    rect(c,23,4,2,1,'#a98962');
  }
  function pinkGuava(c) {
    const outline='#46583f', rind='#94b557', pith='#f4d591', pulp='#ee8b79';
    // A leaf and stem rise behind the cut fruit.
    poly(c,[[19,9],[19,6],[22,3],[27,2],[33,2],[31,6],[27,9],[22,9],[20,11]],outline);
    poly(c,[[21,7],[24,4],[30,3],[28,6],[25,7]],'#77a158');
    rect(c,24,5,3,1,'#b2c56d');
    poly(c,[[6,13],[9,9],[14,7],[19,7],[22,9],[25,10],[30,11],[33,14],
      [35,18],[35,23],[32,26],[28,28],[24,30],[17,30],[12,28],[8,25],[5,21],[5,16]],outline);
    poly(c,[[7,14],[10,10],[14,9],[19,9],[23,11],[29,12],[32,15],[34,19],
      [33,23],[30,26],[24,28],[18,29],[12,26],[8,23],[6,20]],rind);
    poly(c,[[8,14],[11,11],[14,10],[19,10],[23,12],[28,13],[31,16],[32,20],
      [31,23],[27,25],[22,27],[17,27],[13,25],[9,22],[7,19]],pith);
    poly(c,[[9,15],[12,12],[16,11],[19,12],[22,13],[28,14],[30,17],[30,21],
      [27,23],[23,24],[19,26],[15,24],[11,22],[9,19]],pulp);
    poly(c,[[13,17],[16,15],[20,15],[24,17],[27,18],[26,21],[22,23],
      [18,23],[15,21],[14,20]],'#d46864');
    for (const [x,y] of [[15,17],[18,16],[22,17],[25,19],[21,21],[18,20],[15,19]])
      rect(c,x,y,1,1,'#ffdfa3');
    rect(c,12,13,3,1,'#fdb4a1'); rect(c,10,15,2,1,'#fdb4a1');
  }
  function food(canvas, biome, bites = 0) {
    if (!fruitSheet.draw(canvas, biome, () => food(canvas, biome, bites))) {
      const c = prepare(canvas, 40, 32);
      if (biome === 'pantanal') bocaiuva(c);
      else if (biome === 'cerrado') wolfApple(c);
      else if (biome === 'amazonia') pinkGuava(c);
    }
    if (bites) revealPulp(canvas, biome, bites);
  }

  const feedingPoses = {
    pantanal: { animal: 'capivara', mouthX: 49, mouthY: 22, dip: 6, lip: '#c68d59', ink: '#583e31', pulp: '#ffdb72' },
    cerrado:  { animal: 'lobo',     mouthX: 50, mouthY: 20, dip: 9, lip: '#f3dcab', ink: '#47392f', pulp: '#e7d398' },
    amazonia: { animal: 'anta',     mouthX: 46, mouthY: 24, dip: 5, lip: '#a49491', ink: '#423d3c', pulp: '#fda08e' }
  };
  const biteTimes = Object.freeze([.22, .48, .74]);
  const feedingTiles = new Map();

  function revealPulp(canvas, biome, bites) {
    const c = canvas.getContext('2d');
    c.save();
    c.scale(canvas.width / 40, canvas.height / 32);
    c.beginPath();
    c.moveTo(-2, bites === 1 ? 15 : 22);
    if (bites === 1) {
      c.quadraticCurveTo(7, 19, 10, 13);
      c.quadraticCurveTo(15, 15, 16, 9);
      c.quadraticCurveTo(21, 10, 21, 3);
      c.lineTo(22, -2);
    } else {
      c.quadraticCurveTo(8, 25, 12, 20);
      c.quadraticCurveTo(18, 24, 21, 18);
      c.quadraticCurveTo(28, 21, 30, 14);
      c.quadraticCurveTo(36, 15, 41, 8);
      c.lineTo(42, -2);
    }
    c.lineTo(-2, -2);
    c.closePath();
    c.globalCompositeOperation = 'destination-out';
    c.fill();
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = feedingPoses[biome].pulp;
    c.lineWidth = 2.4;
    c.stroke();
    c.restore();
  }

  function bittenFruit(biome, bites) {
    const tile = document.createElement('canvas');
    food(tile, biome, bites);
    return tile;
  }

  function feeding(canvas, biome, progress) {
    const pose = feedingPoses[biome];
    let tiles = feedingTiles.get(biome);
    if (!tiles) {
      const faces = [false, true].map(closed => {
        const tile = document.createElement('canvas');
        sprite(tile, pose.animal, -1, 'side', closed);
        return tile;
      });
      tiles = { faces, fruits: [0, 1, 2].map(bites => bittenFruit(biome, bites)) };
      feedingTiles.set(biome, tiles);
    }
    const p = Math.max(0, Math.min(1, progress));
    const bites = biteTimes.filter(time => p >= time).length;
    const chew = Math.max(0, ...biteTimes.map(time =>
      1 - Math.abs(p - time) / (p < time ? .16 : .10)));
    const swallow = Math.max(0, 1 - Math.abs(p - .89) / .075);
    const dip = Math.round(pose.dip * chew + 2 * swallow);
    const eyesClosed = chew > .73 || p > .86;
    const face = tiles.faces[Number(eyesClosed)];
    const c = canvas.width === 56 && canvas.height === 40 ? canvas.getContext('2d') : prepare(canvas,56,40);
    c.clearRect(0,0,56,40);
    c.imageSmoothingEnabled = false;
    c.drawImage(face,0,0,30,40,0,0,30,40);
    // Bend at the shoulders, keeping the paws fixed and the snout on whole pixels.
    for (let x = 30; x < 56; x++) {
      const offset = Math.round(dip * Math.min(1, (x - 30) / (pose.mouthX - 30)));
      const split = x < 42 ? 25 : 40;
      c.drawImage(face,x,0,1,split,x,offset,1,split);
      if (split < 40) c.drawImage(face,x,split,1,40-split,x,split,1,40-split);
    }
    const mouthY = pose.mouthY + dip;
    if (chew > .25) {
      rect(c,pose.mouthX - 2,mouthY,5,1,pose.ink);
      rect(c,pose.mouthX - 1,mouthY + 1,4,1,pose.lip);
    }
    if (bites < 3) {
      const fruitY = bites ? mouthY - (bites === 1 ? 6 : 10) : 23;
      c.drawImage(tiles.fruits[bites],pose.mouthX - 15,Math.min(24,fruitY),22,17);
    }
    if (bites) {
      const crumbs = (p - biteTimes[bites - 1]) / .105;
      if (crumbs < 1) {
        const arc = Math.round(3 * Math.sin(Math.PI * crumbs));
        rect(c,pose.mouthX + 2 + 3 * crumbs,mouthY + 2 - arc,2,1,pose.pulp);
        rect(c,pose.mouthX + 1 - 4 * crumbs,mouthY + 3 + 4 * crumbs,1,1,pose.pulp);
      }
    }
    return bites;
  }

  function stamp(canvas, biomeId, earned = true) {
    const ctx = prepare(canvas, 32, 32);
    const ink = earned ? '#22382e' : '#737768';
    const paper = '#fff4d8';

    if (biomeId === 'quintal') {
      // A three-toed print with a split heel, drawn on the same grid as the seals.
      for (const [x,y] of [[6,11],[16,7],[26,12]]) {
        rect(ctx,x-2,y-4,4,8,ink);
        rect(ctx,x-4,y-2,8,4,ink);
      }
      poly(ctx,[[4,23],[7,20],[11,20],[13,17],[18,17],[20,20],[24,20],
        [28,24],[28,27],[25,30],[21,30],[17,26],[14,26],[11,30],[7,30],[4,27]],ink);
      return;
    }

    const rim = earned ? 3 : 2;
    if (biomeId === 'pantanal') {
      disc(ctx,15,16,15,12,ink);
      disc(ctx,15,16,15-rim,12-rim,earned ? '#68bdb4' : paper);
      for (const y of [12,18]) {
        for (const x of [5,12,19]) {
          rect(ctx,x,y+2,3,2,ink);
          rect(ctx,x+2,y,4,2,ink);
          rect(ctx,x+5,y+2,2,2,ink);
        }
      }
    } else if (biomeId === 'cerrado') {
      poly(ctx,[[16,0],[32,16],[16,32],[0,16]],ink);
      poly(ctx,[[16,rim],[32-rim,16],[16,32-rim],[rim,16]],earned ? '#d68a52' : paper);
      poly(ctx,[[8,15],[11,16],[14,20],[13,13],[14,8],[16,10],[16,16],
        [17,19],[20,12],[24,10],[22,14],[19,21],[18,23],[13,23],[11,19]],ink);
    } else if (biomeId === 'amazonia') {
      rect(ctx,1,4,30,24,ink);
      rect(ctx,4,1,24,30,ink);
      const fill = earned ? '#469773' : paper;
      rect(ctx,1+rim,4+rim,30-2*rim,24-2*rim,fill);
      rect(ctx,4+rim,1+rim,24-2*rim,30-2*rim,fill);
      poly(ctx,[[5,20],[5,17],[8,17],[8,13],[11,13],[11,10],[14,10],[14,7],
        [19,7],[19,10],[23,10],[23,13],[25,13],[25,16],[27,16],[27,20]],ink);
      rect(ctx,14,19,4,5,ink);
      rect(ctx,12,24,8,2,ink);
      rect(ctx,11,14,4,2,fill);
    }
  }
  // The feather tips stay on the same pixel grid as the landscape. Each row is
  // one complete wing in its raised, gliding or lowered position.
  const flightWings = {
    pantanal: {
      far: '#a2af9f', near: '#e6e9d6', marking: '#fff9df',
      shapes: [
        [[2,0],[1,-4],[-4,-9],[-6,-10],[-5,-7],[-9,-9],[-8,-6],[-12,-7],[-9,-3],[-12,-4],[-7,0],[-2,2]],
        [[2,-1],[-4,-4],[-12,-5],[-11,-3],[-14,-3],[-12,-1],[-8,0],[-4,1],[1,1]],
        [[2,-1],[0,3],[-1,8],[-3,9],[-3,6],[-6,9],[-5,5],[-9,7],[-7,3],[-10,4],[-6,0],[-2,-2]]
      ]
    },
    cerrado: {
      far: '#87715c', near: '#514741', marking: '#e4d5b1',
      shapes: [
        [[2,0],[1,-4],[-2,-7],[-7,-10],[-7,-8],[-10,-9],[-9,-6],[-12,-7],[-10,-4],[-5,-1],[-1,2]],
        [[2,-1],[-2,-3],[-10,-4],[-14,-3],[-12,-2],[-14,-1],[-10,0],[-3,1],[1,1]],
        [[2,-1],[1,4],[-3,8],[-6,10],[-5,7],[-9,9],[-7,5],[-11,7],[-8,2],[-3,-1]]
      ]
    },
    amazonia: {
      far: '#377f8b', near: '#26739a', marking: '#5fa9ae',
      shapes: [
        [[2,0],[2,-3],[-1,-6],[-9,-10],[-7,-7],[-12,-9],[-9,-5],[-12,-6],[-7,-2],[-2,1]],
        [[2,-1],[-1,-4],[-6,-5],[-14,-5],[-11,-3],[-15,-3],[-10,-1],[-4,0],[1,1]],
        [[2,-2],[2,1],[0,5],[-5,9],[-7,10],[-5,6],[-10,9],[-7,4],[-3,0]]
      ]
    }
  };
  function paintSkyBird(c, biome, wing) {
    const feather = flightWings[biome];
    const shape = feather.shapes[wing];
    c.save();
    c.translate(3,-1);
    poly(c,shape,feather.far);
    c.restore();
    if (biome === 'pantanal') {
      // Tuiuiú in flight: trailing legs, a stretched black neck and a red collar.
      rect(c,-15,2,11,1,'#5b6054'); rect(c,-13,3,7,1,'#767968');
      poly(c,[[-10,1],[-5,-2],[0,-2],[5,-1],[7,0],[4,2],[-2,3],[-7,2]],'#a4b0a5');
      poly(c,[[-9,0],[-5,-2],[1,-3],[6,-1],[3,1],[-4,2]],'#f7f3d8');
      poly(c,[[3,-2],[7,-2],[9,-4],[11,-4],[12,-3],[16,-4],[16,-3],[11,-1],[8,-1],[6,0],[3,0]],'#424d49');
      rect(c,3,-2,2,3,'#b95547');
    } else if (biome === 'cerrado') {
      // Carcará: broad tail with a dark end band, pale nape and orange face.
      poly(c,[[-14,2],[-8,-1],[-3,-1],[0,0],[-6,3],[-13,4]],'#544c45');
      poly(c,[[-10,1],[-6,0],[-2,0],[-6,2],[-10,3]],'#c5b596');
      poly(c,[[-8,0],[-4,-2],[2,-3],[7,-2],[7,0],[3,2],[-4,2]],'#79624e');
      poly(c,[[1,-3],[4,-5],[8,-5],[10,-4],[9,-1],[6,0],[3,-1]],'#e0cb9c');
      rect(c,5,-5,5,1,'#49443d'); rect(c,8,-4,3,2,'#ce834e');
      rect(c,10,-3,3,1,'#69655a'); rect(c,12,-2,1,1,'#69655a');
      rect(c,8,-4,1,1,'#49443d');
    } else {
      // Arara-canindé: a tapered blue tail, golden breast and hooked bill.
      poly(c,[[-16,6],[-10,2],[-3,-1],[2,-2],[-1,2],[-9,5]],'#285d76');
      poly(c,[[-15,5],[-7,1],[-3,0],[-6,2]],'#5799a5');
      poly(c,[[-5,0],[-1,-2],[3,-4],[7,-4],[8,-1],[4,2],[-1,3]],'#e9b34e');
      poly(c,[[0,-2],[2,-5],[5,-6],[8,-5],[8,-3],[5,-3],[4,-1]],'#387e71');
      rect(c,5,-4,3,2,'#e6e3c5'); rect(c,6,-4,1,1,'#454f46');
      poly(c,[[8,-5],[10,-4],[11,-2],[10,1],[9,1],[9,-1],[7,-2]],'#444d47');
    }
    poly(c,shape,feather.near);
    const markings = [
      [[0,-1],[-2,-4],[-8,-8],[-5,-4],[-2,-2]],
      [[0,0],[-3,-2],[-11,-3],[-8,-2],[-3,-1]],
      [[0,0],[-2,3],[-6,7],[-5,4],[-3,1]]
    ];
    // The carcará shows a short pale window in the flight feathers.
    if (biome === 'cerrado') {
      const patches = [[[-8,-7],[-6,-6],[-4,-3],[-7,-5]],
        [[-10,-3],[-6,-2],[-5,-1],[-9,-2]], [[-7,6],[-4,3],[-3,4],[-6,7]]];
      poly(c,patches[wing],feather.marking);
    } else poly(c,markings[wing],feather.marking);
  }
  const skyBirdTiles = new Map();
  function skyBird(ctx, biome, wing = 1) {
    const key = biome + wing;
    let tile = skyBirdTiles.get(key);
    if (!tile) {
      tile = document.createElement('canvas');
      const c = prepare(tile,34,24);
      c.translate(17,12);
      paintSkyBird(c,biome,wing);
      skyBirdTiles.set(key,tile);
    }
    ctx.drawImage(tile,-17,-12);
  }
  const landscape = Object.freeze({colors, prepare, rect, poly, noise, ridge, tuft, palm, tree, reed, lily});
  window.QuintalArt = Object.freeze({scene,playScene,playSky,landscape,bankEdge,sprite,sniff,piece,stamp,skyBird,food,feeding,biteTimes,bittenFruit,fruitReady: fruitSheet.ready});
})();
