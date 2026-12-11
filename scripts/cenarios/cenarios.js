/* The camera and the walkable banks share the coordinates of the river painting. */
(() => {
  'use strict';

  const paintings = {
    pantanal: { ext: 'webp', focus: .56, clouds: [[.43,.025,.18,.10]], sun: [.64,.12], morning: true },
    cerrado: { ext: 'jpg', focus: .59, clouds: [[.17,.015,.21,.105],[.755,.005,.105,.09]], sun: [.674,.176] },
    amazonia: { ext: 'webp', focus: .57, clouds: [[.452,.018,.12,.10]], sun: [.639,.132] }
  };

  // Deck endpoints in pixels, just inside the ledges of each portrait painting.
  const verticalCanyons = {
    cerrado: { left: 306, right: 583, deck: 968 },
    amazonia: { left: 311, right: 576, deck: 967 }
  };

  function url(biome, canyon = false, vertical = false) {
    if (canyon && vertical && verticalCanyons[biome]) return 'assets/cenarios/' + biome + '-precipicio-vertical.webp';
    if (!canyon && vertical) return 'assets/cenarios/' + biome + '-rio-vertical.webp';
    return 'assets/cenarios/' + biome + (canyon ? '-precipicio.' : '-rio.') + paintings[biome].ext;
  }

  // [depth, left shore, right shore] in the unmodified Cerrado painting.
  const cerradoShore = [
    [.37,0,1],[.377,.041,.953],[.385,.063,.904],[.395,.118,.864],[.405,.147,.824],
    [.42,.177,.796],[.435,.204,.773],[.45,.232,.749],[.465,.252,.732],[.48,.262,.729],
    [.495,.266,.714],[.512,.275,.742],[.525,.254,.764],[.54,.242,.763],[.56,.225,.755],
    [.585,.245,.741],[.60,.263,.742],[.615,.268,.767],[.63,.277,.796],[.645,.285,.81],
    [.665,.26,.782],[.675,.271,.769],[.69,.28,.727],[.705,.308,.706],[.72,.31,.681],
    [.755,.335,.663],[.765,.318,.667],[.78,.303,.688],[.8,.267,.714],[.83,.25,.743],
    [.85,.278,.731],[.87,.315,.706],[.89,.32,.689],[.91,.325,.662],[.93,.342,.655],
    [.95,.36,.639],[.97,.374,.626],[1,.385,.614]
  ];
  const verticalPaintings = {
    pantanal: {
      sun: [.64,.12], morning: true, clouds: [[.09,.10,.28,.03],[.25,.19,.30,.036]],
      shore: [
        [.44,0,1],[.465,.043,.958],[.48,.085,.951],[.50,.149,.872],[.52,.126,.877],
        [.55,.231,.756],[.58,.272,.712],[.60,.279,.707],[.62,.226,.763],[.64,.185,.815],
        [.67,.133,.832],[.70,.134,.844],[.72,.17,.810],[.74,.141,.845],[.77,.179,.820],
        [.80,.216,.755],[.84,.262,.714],[.88,.283,.698],[.90,.310,.687],[.92,.333,.654],
        [.96,.368,.620],[1,.401,.586]
      ]
    },
    cerrado: {
      sun: [.727,.206], clouds: [[.20,.011,.27,.056],[.69,.04,.15,.027]],
      shore: [
        [.36,0,1],[.38,.214,.925],[.40,.286,.76],[.42,.249,.710],[.45,.251,.755],
        [.47,.227,.745],[.50,.277,.70],[.52,.286,.75],[.55,.233,.762],[.56,.227,.763],
        [.60,.269,.712],[.63,.289,.698],[.65,.242,.740],[.68,.207,.767],[.70,.218,.759],
        [.73,.251,.725],[.77,.211,.744],[.80,.238,.705],[.85,.294,.678],[.90,.327,.631],
        [.95,.353,.613],[1,.372,.576]
      ]
    },
    amazonia: {
      sun: [.675,.195], clouds: [[.37,.145,.16,.05]],
      shore: [
        [.373,0,1],[.38,.18,.863],[.40,.221,.795],[.43,.269,.736],[.45,.262,.719],
        [.48,.219,.745],[.50,.218,.770],[.53,.265,.734],[.55,.271,.726],[.58,.215,.770],
        [.60,.198,.764],[.61,.19,.767],[.63,.21,.776],[.67,.239,.772],[.70,.207,.79],
        [.73,.193,.801],[.76,.243,.770],[.80,.260,.734],[.83,.274,.709],[.86,.254,.723],
        [.90,.287,.685],[.93,.317,.652],[.96,.31,.658],[1,.345,.63]
      ]
    }
  };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // Separate silhouettes in painting coordinates. Paws stop at exposed roots;
  // only the upright trunk needs clearance for the height of the animal.
  const amazonTrees = {
    river: [
      { roots: [[.086,.516],[.098,.53],[.122,.533],[.159,.551],[.171,.533],[.189,.532]],
        trunk: [[.105,.408],[.111,.462],[.128,.476],[.14,.452],[.147,.409]] },
      { roots: [[.822,.522],[.841,.532],[.865,.543],[.887,.535],[.916,.535],[.941,.525],[.969,.521]],
        trunk: [[.910,.406],[.921,.457],[.937,.48],[.949,.452],[.956,.407]] }
    ],
    portrait: [
      { roots: [[.052,.422],[.09,.424],[.126,.425],[.177,.433],[.20,.423],[.222,.422]],
        trunk: [[.065,.354],[.078,.391],[.105,.4],[.12,.385],[.137,.35]] },
      { roots: [[.762,.423],[.791,.433],[.822,.427],[.862,.432],[.915,.424],[.97,.423]],
        trunk: [[.894,.353],[.903,.39],[.936,.40],[.954,.387],[.968,.351]] }
    ],
    clearing: [
      { roots: [[0,.53],[.065,.525],[.122,.513],[.165,.517],[.19,.498],[.214,.486]],
        trunk: [[0,.478],[.036,.48],[.065,.471],[.093,.445],[.116,.414]] }
    ]
  };

  function floorUnderPaws(profile, left, right) {
    let depth=-Infinity;
    for (let i=1; i<profile.length; i++) {
      const [x1,y1]=profile[i-1], [x2,y2]=profile[i];
      if (x1>right || x2<left) continue;
      const slope=(y2-y1)/(x2-x1);
      depth=Math.max(depth, y1+(Math.max(x1,left)-x1)*slope, y1+(Math.min(x2,right)-x1)*slope);
    }
    return depth;
  }

  function sourceEdge(biome, shore, depth, right) {
    if (!shore) return window.QuintalArt.bankEdge(depth * 100, right, 0, biome) / 100;
    const column = right ? 2 : 1;
    if (depth <= shore[0][0]) return shore[0][column];
    for (let i = 1; i < shore.length; i++) {
      const a = shore[i - 1], b = shore[i];
      if (depth <= b[0]) return a[column] + (b[column] - a[column]) * (depth - a[0]) / (b[0] - a[0]);
    }
    return shore[shore.length - 1][column];
  }

  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function paintDistance(ctx, img, camera, focus) {
    const width = camera * img.naturalWidth;
    ctx.drawImage(img, (img.naturalWidth - width) * focus, 0, width, img.naturalHeight,
      0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  function riverView(img, biome, stage, vertical, aspect) {
    const portrait = vertical && verticalPaintings[biome];
    const shore = portrait ? portrait.shore : biome === 'cerrado' ? cerradoShore : null;
    const crossing = .60;
    const left = sourceEdge(biome, shore, crossing, false);
    const right = sourceEdge(biome, shore, crossing, true);
    const water = right - left;
    const targetLeft = window.QuintalArt.bankEdge(60, false, stage, biome) / 100;
    const targetRight = window.QuintalArt.bankEdge(60, true, stage, biome) / 100;
    const imageAspect = img.naturalWidth / img.naturalHeight;
    // Keep enough ground for the starting animal even on intermediate aspect ratios.
    const minBank = [.22, .19, .15][stage];
    const width = Math.min(1, water / (targetRight - targetLeft),
      Math.max(aspect / imageAspect, water / (1 - 2 * minBank)));
    const height = Math.min(1, width * imageAspect / aspect);
    const x = clamp((left + right - width * (targetLeft + targetRight)) / 2, 0, 1 - width);
    const y = clamp(crossing - .60 * height, 0, 1 - height);
    return {x, y, width, height, shore, biome, stage, vertical};
  }

  function paintVerticalCanyon(ctx, img, {left, right, deck}) {
    const {width:w, height:h} = ctx.canvas;
    // Keep one scale and align the ledges with the bridge grid at 32% and 68%.
    const width = (right - left) / .36;
    const height = width * h / w;
    const x = left - .32 * width;
    const y = deck - .60 * height;
    ctx.drawImage(img, x, y, width, height, 0, 0, w, h);
    // On extra-tall screens, reflect the edges behind the controls so the
    // canopy keeps the same proportions as the rest of the painting.
    const above = Math.ceil(-y * h / height);
    const below = Math.ceil((y + height - img.naturalHeight) * h / height);
    if (above <= 0 && below <= 0) return;
    ctx.save();
    ctx.scale(1, -1);
    if (above > 0) ctx.drawImage(img, x, 0, width, -y, 0, -above, w, above);
    if (below > 0) {
      const strip = y + height - img.naturalHeight;
      ctx.drawImage(img, x, img.naturalHeight - strip, width, strip, 0, -h, w, below);
    }
    ctx.restore();
  }

  function paintCanyon(ctx, img, stage, portrait, focus) {
    const {width:w, height:h} = ctx.canvas;
    ctx.save();
    if (stage === 1) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    if (portrait) {
      paintVerticalCanyon(ctx, img, portrait);
      ctx.restore();
      return;
    }
    const camera = clamp((w/h) / (img.naturalWidth/img.naturalHeight * .84), .26, 1);
    paintDistance(ctx, img, camera, focus);
    if (camera < 1) {
      // Blend into the full span in the distant valley, before the bridge deck.
      for (let y = Math.floor(h * .35); y < h; y++) {
        ctx.globalAlpha = smooth(((y + .5) / h - .35) / .12);
        ctx.drawImage(img, 0, y * img.naturalHeight / h, img.naturalWidth,
          img.naturalHeight / h, 0, y, w, 1);
      }
    }
    ctx.restore();
  }

  function skyPatch(source, x, y, w, h) {
    const tile = document.createElement('canvas');
    tile.width = w; tile.height = h;
    const ctx = tile.getContext('2d');
    ctx.drawImage(source, x, y, w, h, 0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    for (const fade of [ctx.createLinearGradient(0,0,w,0), ctx.createLinearGradient(0,0,0,h)]) {
      fade.addColorStop(0, 'transparent'); fade.addColorStop(.20, '#000');
      fade.addColorStop(.80, '#000'); fade.addColorStop(1, 'transparent');
      ctx.fillStyle = fade; ctx.fillRect(0,0,w,h);
    }
    return tile;
  }

  function prepareSky(scene, p, view) {
    const w = scene.width, h = scene.height;
    const projectX = x => (x - view.x) * w / view.width;
    const projectY = y => (y - view.y) * h / view.height;
    const patches = [];
    function patch(x, y, width, height, sun) {
      const x1 = Math.max(0, Math.floor(projectX(x)));
      const x2 = Math.min(w, Math.ceil(projectX(x + width)));
      const y1 = Math.max(0, Math.floor(projectY(y)));
      const ph = Math.min(h, Math.ceil(projectY(y + height))) - y1;
      if (x2 - x1 < 2 || ph < 2) return;
      patches.push({tile:skyPatch(scene, x1, y1, x2 - x1, ph), x:x1, y:y1, sun});
    }
    for (const [x,y,cw,ch] of p.clouds) patch(x,y,cw,ch,false);
    const [sx,sy] = p.sun || [-1,-1];
    if (p.sun && !p.morning) patch(sx-.046,sy-.073,.092,.146,true);
    return {patches, sunX:projectX(sx), sunY:projectY(sy), morning:p.morning};
  }

  function create(redraw) {
    const images = new Map();
    let activeUrl, registration, sky, view;
    function verticalArt(biome, canyon, width, height) {
      return width < height * 1.15 && !!(canyon ? verticalCanyons[biome] : verticalPaintings[biome]);
    }
    function preload(biome, canyon, vertical = verticalArt(biome, canyon, innerWidth, innerHeight)) {
      const src = url(biome, canyon, vertical);
      if (!images.has(src)) {
        const image = new Image();
        image.onload = () => { if (src === activeUrl) redraw(); };
        images.set(src, image);
        image.src = src;
      }
      return images.get(src);
    }
    function draw(canvas, biome, stage, canyon, cssWidth, cssHeight) {
      const vertical = verticalArt(biome, canyon, cssWidth, cssHeight);
      activeUrl = url(biome, canyon, vertical);
      const image = preload(biome, canyon, vertical);
      if (!image.complete || !image.naturalWidth) { registration = null; sky = null; view = null; return false; }
      const density = Math.min(devicePixelRatio || 1, 2, 1840/cssWidth, 1200/cssHeight);
      const w = Math.max(1, Math.round(cssWidth * density)), h = Math.max(1, Math.round(cssHeight * density));
      const key = [activeUrl, stage, w, h].join('/');
      if (registration === key) return true;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      if (canyon) {
        view = null;
        paintCanyon(ctx, image, stage, vertical && verticalCanyons[biome], paintings[biome].focus);
        if (stage === 1) window.QuintalPonteCenario.foundations(canvas, biome, image, vertical);
        sky = null;
      } else {
        view = riverView(image, biome, stage, vertical, w/h);
        const iw = image.naturalWidth, ih = image.naturalHeight;
        ctx.drawImage(image, view.x * iw, view.y * ih, view.width * iw, view.height * ih, 0, 0, w, h);
        sky = prepareSky(canvas, vertical ? verticalPaintings[biome] : paintings[biome], view);
      }
      registration = key;
      return true;
    }
    function bankEdge(y, right, stage, biome) {
      if (!view || view.biome !== biome || view.stage !== stage) return window.QuintalArt.bankEdge(y, right, stage, biome);
      const depth = view.y + y / 100 * view.height;
      const shore = sourceEdge(biome, view.shore, depth, right);
      return 100 * clamp((shore - view.x) / view.width, 0, 1);
    }
    function rootFloor(x, bodyRadius, clearance, clearing) {
      let camera=view;
      if (clearing) {
        if (!clearing.clientHeight) return 49;
        // Match the clearing's object-fit: cover and 50% 51% object-position.
        const imageAspect=clearing.naturalWidth ? clearing.naturalWidth/clearing.naturalHeight : 1824/862;
        const ratio=(clearing.clientWidth/clearing.clientHeight)/imageAspect;
        const width=Math.min(1,ratio), height=Math.min(1,1/ratio);
        camera={width,height,x:(1-width)*.5,y:(1-height)*.51};
      } else if (!view || view.biome!=='amazonia') return 0;
      const trees = clearing ? amazonTrees.clearing : camera.vertical ? amazonTrees.portrait : amazonTrees.river;
      const center = camera.x + x * camera.width / 100;
      const radius = bodyRadius * camera.width / 100;
      let limit = 0;
      for (const tree of trees) {
        const roots = floorUnderPaws(tree.roots, center - radius * .5, center + radius * .5);
        const trunk = floorUnderPaws(tree.trunk, center - radius, center + radius);
        limit = Math.max(limit, (roots - camera.y) * 100 / camera.height + clearance * .06,
          (trunk - camera.y) * 100 / camera.height + clearance);
      }
      return limit;
    }
    function paintSky(ctx, seconds) {
      if (!sky) return;
      const w = ctx.canvas.width, h = ctx.canvas.height;
      ctx.clearRect(0, 0, w, h);
      // Move samples of the painted sky itself. Foliage and ground stay still.
      for (const [i,p] of sky.patches.entries()) {
        const dx = p.sun ? 2 * Math.sin(seconds * .12) : p.tile.width * .058 * Math.sin(seconds * .095 + i);
        const dy = p.sun ? -2 * Math.sin(seconds * .09) : 0;
        ctx.drawImage(p.tile, Math.round(p.x + dx), Math.round(p.y + dy));
      }
      if (sky.morning) {
        const x = Math.round(sky.sunX + 2*Math.sin(seconds*.12));
        const y = Math.round(sky.sunY - 2*Math.sin(seconds*.09));
        const radius = Math.max(5, Math.min(w*.023, h*.103));
        const glow = ctx.createRadialGradient(x,y,radius*.7,x,y,radius*1.8);
        glow.addColorStop(0,'rgba(255,243,184,.68)'); glow.addColorStop(1,'rgba(255,235,171,0)');
        ctx.fillStyle = glow; ctx.fillRect(x-radius*2,y-radius*2,radius*4,radius*4);
        ctx.fillStyle = '#fff2c6';
        const step = Math.max(1,Math.round(radius/14));
        for (let dy=-radius; dy<radius; dy+=step) {
          const half = Math.round(Math.sqrt(Math.max(0,radius*radius-(dy+step/2)**2)) / step)*step;
          ctx.fillRect(x-half,Math.round(y+dy),half*2,step);
        }
      }
    }
    return {draw, paintSky, preload, bankEdge, rootFloor};
  }
  window.QuintalCenarios = Object.freeze({create, url});
})();
