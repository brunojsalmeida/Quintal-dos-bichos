(() => {
  'use strict';

  // Building coordinates are in a 300 × 200 drawing. Each target covers the
  // material being placed. The clear space between the posts is the entrance.
  const parts = [
    { id: 'base-left', kind: 'base', side: 0, label: 'Base esquerda', rect: [18, 158, 115, 33] },
    { id: 'base-right', kind: 'base', side: 1, label: 'Base direita', rect: [134, 158, 116, 33] },
    { id: 'frame-left', kind: 'frame', side: 0, label: 'Apoio esquerdo', rect: [28, 85, 42, 73], needs: ['base-left'] },
    { id: 'frame-right', kind: 'frame', side: 1, label: 'Apoio direito', rect: [223, 85, 42, 73], needs: ['base-right'] },
    ...['left', 'middle', 'right'].map((position, i) => ({
      id: 'roof-' + position, kind: 'roof', side: i,
      label: ['Teto à esquerda', 'Meio do teto', 'Teto à direita'][i],
      rect: [15 + 80 * i, 36, 78, 44], needs: ['frame-left', 'frame-right']
    }))
  ];
  const themes = {
    pantanal: { base: 'Estrado', frame: 'Esteios', roof: 'Palha', wood: ['#503421','#87502d','#b87940','#dfaa66'], cover: ['#504427','#817337','#b4a456','#e5cf73'] },
    cerrado: { base: 'Lajes', frame: 'Troncos', roof: 'Capim seco', wood: ['#493027','#83472a','#b76d3b','#e7a661'], cover: ['#58391f','#98612c','#c79243','#f3c86c'] },
    amazonia: { base: 'Estrado', frame: 'Esteios', roof: 'Folhas', wood: ['#3c3229','#6d4d34','#9d7046','#c99b5b'], cover: ['#173a30','#28583b','#47834a','#86ae5a'] }
  };

  function canPlace(part, placed) {
    return !placed.has(part.id) && (!part.needs || part.needs.every(id => placed.has(id)));
  }

  function restore(saved) {
    const placed = new Set();
    if (Array.isArray(saved?.blocks)) {
      for (const part of parts) {
        if (saved.blocks.includes(part.id) && canPlace(part, placed)) placed.add(part.id);
      }
    }
    return { blocks: [...placed] };
  }

  function complete(saved) { return restore(saved).blocks.length === parts.length; }

  function polygon(c, points, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
  }
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function line(c, points, color, width = 1) {
    c.beginPath();
    points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'bevel';
    c.stroke();
  }

  function grain(x, y) {
    let n = Math.imul((x + 41) ^ Math.imul(y + 17, 733), 374761393);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function drawBase(c, biome, side) {
    const t = themes[biome], stone = biome === 'cerrado';
    const [ink, shade, wood, light] = stone ? ['#503e35','#90604b','#c8956b','#eac193'] : t.wood;
    const x = 16 + side * 117;
    polygon(c, [[x,174],[x+117,174],[x+147,150],[x+147,160],[x+117,187],[x,187]], ink);
    polygon(c, [[x+2,174],[x+116,174],[x+116,183],[x+2,183]], shade);
    polygon(c, [[x+118,174],[x+145,152],[x+145,158],[x+118,181]], wood);
    polygon(c, [[x,174],[x+29,150],[x+146,150],[x+117,174]], wood);
    for (let row=0; row<4; row++) {
      const y=152+row*6, left=x+26-row*7.5;
      line(c, [[left,y],[left+116,y]], light);
      line(c, [[left-5,y+4],[left+110,y+4]], shade);
      if (stone) {
        for (let j=0; j<2; j++) {
          const split = left+18+j*48+(row%2)*16;
          line(c, [[split,y],[split-4,y+3],[split-3,y+4]], shade, 1.5);
        }
      } else {
        for (let j=0; j<3; j++) {
          const p=left+7+j*32+Math.floor(grain(j,row+side*6)*9);
          rect(c,p,y+2,5+j*3,1,row%2?shade:light);
        }
      }
    }
    rect(c,x+3,176,111,1,wood);
    if (!stone) {
      for (const p of [x+8,x+94]) {
        rect(c,p,182,11,8,ink); rect(c,p+2,184,6,5,wood);
        rect(c,p+3,177,2,2,ink);
      }
    } else {
      for (const p of [x+26,x+65,x+99]) line(c,[[p,175],[p-2,179],[p,183]],ink,2);
    }
  }

  function drawFrame(c, biome, side) {
    const [ink, shade, wood, light] = themes[biome].wood;
    const x=side?228:31, y=79, rear=x+24;
    // A pair of posts, cross-braced on the side. The front stays open.
    polygon(c, [[rear,63],[rear+9,59],[rear+9,157],[rear+6,160],[rear,160]], ink);
    rect(c,rear+2,65,5,92,shade);
    polygon(c, [[x+5,101],[rear+3,70],[rear+5,76],[x+6,113]], shade);
    polygon(c, [[x+6,151],[rear+5,101],[rear+7,104],[x+7,163]], ink);
    polygon(c, [[x+7,151],[rear+5,103],[rear+5,111],[x+7,159]], wood);
    for (let i=0;i<4;i++) {
      const top=126+i*9;
      polygon(c,[[x+6,top],[rear+4,top-16],[rear+4,top-12],[x+6,top+4]],i%2?shade:wood);
      line(c,[[x+6,top],[rear+3,top-16]],light);
    }
    polygon(c,[[x,y],[x+11,y-3],[x+12,173],[x+8,177],[x,176]],ink);
    rect(c,x+2,y+2,6,93,wood);
    rect(c,x+3,y+5,2,84,light);
    rect(c,x+8,y+3,2,90,shade);
    for(let n=0;n<10;n++){
      const py=y+10+n*8;
      rect(c,x+2+Math.floor(grain(n,side)*5),py,1,2+n%3,shade);
    }
    for(const py of [y+10,y+13,157,160]){
      rect(c,x-1,py,13,2,ink); rect(c,x,py,10,1,'#d1ae73');
    }
  }

  // Each side frame carries half of the windbreak at the rear. The staggered
  // slats give the animal a shaded backdrop while the front stays clear.
  function drawBackScreen(c, biome, side) {
    const [ink,shade,wood]=themes[biome].wood;
    const x=56+side*102, top=biome==='cerrado'?89:103;
    for (let j=0;j<4;j++) {
      const u=x+2+j*31;
      rect(c,u,top-3,4,154-top,ink);
      rect(c,u+1,top-3,1,154-top,shade);
    }
    for (let y=top; y<149; y+=6) {
      polygon(c,[[x,y+1],[x+50,y],[x+103,y],[x+103,y+4],[x+47,y+5],[x,y+5]],shade);
      line(c,[[x+1,y+2],[x+54,y+1],[x+101,y+1]],wood);
      for (let j=0;j<4;j++) {
        const u=x+2+j*31;
        rect(c,u,y+1,2,3,ink);
        rect(c,u+5+Math.floor(grain(j+side*6,y)*11),y+3,5,1,ink);
      }
    }
  }

  function drawRoof(c, biome, side) {
    const x=12+side*80, p=themes[biome].cover, w=80;
    const roof=[[x,81],[x+34,32],[x+45,29],[x+w+45,29],[x+w+10,80],[x+w,87],[x,87]];
    polygon(c,roof,p[0]);
    polygon(c,[[x+2,80],[x+36,33],[x+w+36,33],[x+w+1,80]],p[2]);
    c.save();
    c.beginPath();
    c.moveTo(x+1,81); c.lineTo(x+36,32); c.lineTo(x+w+40,32); c.lineTo(x+w+2,85); c.closePath(); c.clip();
    if (biome === 'amazonia') {
      // Layered broad leaves have a central vein and alternating sunlit folds.
      for(let row=0;row<3;row++) {
        for(let j=-1;j<5;j++){
          const px=x+32+j*23-row*11+(row%2)*9, py=30+row*16;
          const fill=(row+j+side)%3===0?p[2]:'#56884c';
          polygon(c,[[px,py],[px+15,py-2],[px+22,py+3],[px+16,py+16],[px+7,py+21],[px-2,py+19],[px-4,py+13]],p[1]);
          polygon(c,[[px+2,py],[px+15,py-1],[px+19,py+2],[px+11,py+13],[px-1,py+17],[px-2,py+10]],fill);
          line(c,[[px+18,py],[px+11,py+8],[px+1,py+16]],p[3]);
          line(c,[[px+4,py+5],[px+9,py+9]],p[3]);
          line(c,[[px+15,py+8],[px+9,py+11]],p[1]);
        }
      }
    } else {
      for(let row=0;row<4;row++){
        const py=32+row*13;
        for(let j=-4;j<99;j+=3){
          const px=x+34-row*9+j, random=grain(j+side*81,row);
          const len=9+Math.floor(random*12);
          line(c,[[px,py],[px-3,py+6],[px-7,py+len]],p[random>.65?3:random>.3?2:1],random>.7?2:1);
        }
        line(c,[[x+25-row*9,py+12],[x+w+26-row*9,py+12]],p[1],1);
      }
    }
    c.restore();
    polygon(c,[[x+32,36],[x+36,30],[x+w+46,28],[x+w+42,34]],p[0]);
    line(c,[[x+37,31],[x+w+43,30]],p[3],2);
    for(let j=0;j<w;j+=4){
      const d=Math.floor(grain(j,side+8)*4);
      rect(c,x+j,79,4,4+d,p[d%3]); rect(c,x+j+1,79,2,3+d,p[Math.min(3,1+d)]);
    }
    polygon(c,[[x+2,85],[x+w,85],[x+w,89],[x+2,89]],themes[biome].wood[0]);
    rect(c,x+4,85,w-5,2,themes[biome].wood[2]);
  }

  function paintBuilding(canvas, foreground, biome, placed) {
    const ctx=canvas.getContext('2d');
    const front=foreground.getContext('2d');
    ctx.clearRect(0,0,300,200);
    front.clearRect(0,0,300,200);
    polygon(ctx,[[7,179],[44,148],[284,149],[288,162],[254,194],[24,194]],'rgba(26,32,22,.24)');
    if (placed.size < parts.length) {
      ctx.save();
      ctx.setLineDash([5,4]);
      line(ctx,[[32,171],[32,82],[13,82],[48,30],[287,30],[253,82],[239,82],[239,171]],'rgba(255,241,192,.74)',2);
      line(ctx,[[18,177],[47,152],[278,152],[249,177],[18,177]],'#dec698',2);
      ctx.restore();
    }
    const built=parts.filter(part=>placed.has(part.id));
    for (const part of built) if (part.kind==='base') drawBase(ctx,biome,part.side);
    for (const part of built) if (part.kind==='frame') drawBackScreen(ctx,biome,part.side);
    for (const part of built) if (part.kind==='frame') drawFrame(front,biome,part.side);
    if (placed.has('frame-left') && placed.has('frame-right')) {
      const wood=themes[biome].wood;
      polygon(ctx,[[53,66],[261,66],[265,59],[61,59]],wood[1]);
      line(ctx,[[61,60],[263,60]],wood[3],2);
    }
    if (placed.has('roof-middle')) {
      polygon(ctx,[[37,171],[62,154],[259,154],[234,172]],'rgba(39,34,21,.25)');
    }
    for (const part of built) if (part.kind==='roof') drawRoof(front,biome,part.side);
  }

  function toolArt(biome, kind) {
    const tile=document.createElement('canvas');
    tile.width=54; tile.height=40; tile.setAttribute('aria-hidden','true');
    const ctx=tile.getContext('2d'), t=themes[biome];
    if (kind==='frame') {
      for (const [x,y] of [[22,1],[10,5]]) {
        polygon(ctx,[[x,y+21],[x+17,y+2],[x+23,y+4],[x+25,y+11],[x+8,y+32],[x+2,y+30]],t.wood[0]);
        polygon(ctx,[[x+2,y+21],[x+17,y+4],[x+20,y+6],[x+6,y+25]],t.wood[2]);
        polygon(ctx,[[x+7,y+24],[x+21,y+6],[x+23,y+11],[x+8,y+29]],t.wood[1]);
        polygon(ctx,[[x+1,y+22],[x+6,y+23],[x+8,y+28],[x+4,y+29],[x+1,y+26]],t.wood[3]);
      }
    } else if (kind==='base') {
      ctx.setTransform(.32,0,0,.6,-4.1,-83);
      drawBase(ctx,biome,0);
    } else {
      ctx.setTransform(.38,0,0,.48,-3.1,-8.6);
      drawRoof(ctx,biome,0);
    }
    return tile;
  }

  function create({layer, tools, biome, saved, onChange, say}) {
    const placed=new Set(restore(saved).blocks);
    const sockets=new Map(), materials=new Map();
    const controller=new AbortController(), options={signal:controller.signal};
    const frame=document.createElement('div'), canvas=document.createElement('canvas');
    const foreground=document.createElement('canvas');
    let selected=null, drag=null, suppressClick=false;
    const snapshot=()=>({blocks:parts.filter(p=>placed.has(p.id)).map(p=>p.id)});
    const ready=()=>placed.size===parts.length;
    frame.className='shelter-frame'; canvas.className='shelter-painting';
    foreground.className='shelter-frame shelter-foreground';
    for (const surface of [canvas,foreground]) {
      surface.width=300; surface.height=200; surface.setAttribute('aria-hidden','true');
    }
    frame.append(canvas); layer.replaceChildren(frame,foreground); tools.replaceChildren();
    layer.setAttribute('role','group'); layer.setAttribute('aria-label','Encaixes do abrigo');
    tools.setAttribute('role','group'); tools.setAttribute('aria-label','Materiais do abrigo');
    for (const part of parts) {
      const button=document.createElement('button');
      button.type='button'; button.className='shelter-socket'; button.dataset.shelterSlot=part.id;
      const [x,y,w,h]=part.rect;
      button.style.left=(x+w/2)/3+'%'; button.style.top=(y+h/2)/2+'%';
      button.style.width=w/3+'%'; button.style.height=h/2+'%';
      const mark=document.createElement('span'); mark.setAttribute('aria-hidden','true');
      mark.className='shelter-slot-mark'; mark.append(toolArt(biome,part.kind)); button.append(mark);
      sockets.set(part.id,button); frame.append(button);
    }
    for (const kind of ['base','frame','roof']) {
      const button=document.createElement('button'), label=document.createElement('span'), count=document.createElement('small');
      button.type='button'; button.className='shelter-tool'; button.dataset.shelterTool=kind;
      label.textContent=themes[biome][kind]; button.append(toolArt(biome,kind),label,count);
      materials.set(kind,button); tools.append(button);
    }

    function render() {
      paintBuilding(canvas,foreground,biome,placed);
      for (const part of parts) {
        const button=sockets.get(part.id), open=canPlace(part,placed);
        button.dataset.state=placed.has(part.id)?'placed':open?'open':'later';
        button.disabled=!open; button.tabIndex=open?0:-1;
        button.setAttribute('aria-label',part.label+' · '+themes[biome][part.kind]+(open?', pronto para encaixar':placed.has(part.id)?', construído':', aguardando apoio'));
      }
      for (const [kind,button] of materials) {
        const n=parts.filter(p=>p.kind===kind&&!placed.has(p.id)).length;
        button.querySelector('small').textContent='×'+n;
        button.disabled=!n;
        button.setAttribute('aria-pressed',String(kind===selected));
        button.setAttribute('aria-label',themes[biome][kind]+', '+n+(n===1?' peça disponível':' peças disponíveis'));
      }
      tools.classList.toggle('shelter-kit-complete',ready());
    }

    function choose(kind,keyboard) {
      selected=kind; render();
      if (keyboard) {
        const next=parts.find(p=>p.kind===kind&&canPlace(p,placed));
        if (next) sockets.get(next.id).focus({preventScroll:true});
        else say(kind==='roof'?'Firme os dois apoios antes de colocar o teto.':'Monte primeiro a base desse lado.');
      }
    }
    function place(button, keyboard) {
      if (!button || document.hidden || document.querySelector('dialog[open]')) return;
      const part=parts.find(p=>p.id===button.dataset.shelterSlot);
      if (!part || !canPlace(part,placed)) return;
      if (selected!==part.kind) {
        say('Esse encaixe pede '+themes[biome][part.kind].toLocaleLowerCase('pt-BR')+'.');
        return;
      }
      placed.add(part.id);
      const next=parts.find(p=>p.kind===selected&&canPlace(p,placed)) || parts.find(p=>canPlace(p,placed));
      if (!next || next.kind!==part.kind) selected=null;
      render();
      if (!next) say('Abrigo pronto! Leve o bicho para debaixo do teto.');
      else if (next.kind!==part.kind) say({
        base:'Encaixe a base do outro lado.',
        frame:'Agora encaixe os apoios nas bases.',
        roof:'Os apoios estão firmes! Cubra o abrigo até o teto ficar inteiro.'
      }[next.kind]);
      else say(part.label+' no lugar!');
      if (keyboard && next) (selected ? sockets.get(next.id) : materials.get(next.kind)).focus({preventScroll:true});
      onChange(snapshot());
    }

    function cancelDrag() {
      if (!drag) return;
      const {source,id,ghost,target}=drag;
      drag=null; target?.classList.remove('shelter-hover'); ghost?.remove();
      if (source.hasPointerCapture(id)) source.releasePointerCapture(id);
    }
    function hit(x,y) {
      const button=document.elementFromPoint(x,y)?.closest('[data-shelter-slot]');
      return button && layer.contains(button) && !button.disabled ? button : null;
    }
    tools.addEventListener('pointerdown',e=>{
      const source=e.target.closest('[data-shelter-tool]');
      if (!source || source.disabled || e.button!==0 || drag || document.querySelector('dialog[open]')) return;
      suppressClick=false;
      source.setPointerCapture(e.pointerId);
      drag={source,id:e.pointerId,x:e.clientX,y:e.clientY};
    },options);
    tools.addEventListener('pointermove',e=>{
      if (!drag || e.pointerId!==drag.id) return;
      if (document.querySelector('dialog[open]')) { cancelDrag(); return; }
      if (!drag.ghost) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        choose(drag.source.dataset.shelterTool,false);
        drag.ghost=toolArt(biome,selected);
        drag.ghost.className='shelter-drag-block'; document.body.append(drag.ghost);
      }
      drag.target?.classList.remove('shelter-hover');
      drag.target=hit(e.clientX,e.clientY);
      drag.target?.classList.add('shelter-hover');
      drag.ghost.style.left=e.clientX+'px'; drag.ghost.style.top=e.clientY+'px';
    },options);
    tools.addEventListener('pointerup',e=>{
      if (!drag || e.pointerId!==drag.id) return;
      const {source,ghost}=drag;
      cancelDrag(); suppressClick=true;
      if (ghost) place(hit(e.clientX,e.clientY),false);
      else if (source.contains(document.elementFromPoint(e.clientX,e.clientY))) choose(source.dataset.shelterTool,false);
    },options);
    for (const type of ['pointercancel','lostpointercapture']) {
      tools.addEventListener(type,e=>{ if (drag?.id===e.pointerId) cancelDrag(); },options);
    }
    window.addEventListener('blur',cancelDrag,options);
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) cancelDrag(); },options);
    document.addEventListener('keydown',e=>{ if (e.key==='Escape') cancelDrag(); },options);
    document.addEventListener('focusin',e=>{ if (e.target.closest('dialog')) cancelDrag(); },options);
    tools.addEventListener('click',e=>{
      const button=e.target.closest('[data-shelter-tool]');
      if (button && !(e.detail && suppressClick)) choose(button.dataset.shelterTool,e.detail===0);
    },options);
    layer.addEventListener('click',e=>place(e.target.closest('[data-shelter-slot]'),e.detail===0),options);
    // Work in the same 300 × 200 perspective drawing as the floor and posts.
    function geometry() {
      const field=layer.getBoundingClientRect(), house=frame.getBoundingClientRect();
      return {
        left:(house.left-field.left)*100/field.width, top:(house.top-field.top)*100/field.height,
        xScale:field.width*3/house.width, yScale:field.height*2/house.height
      };
    }
    function hitsWall(x,y) {
      if (y<148 || y>179) return false;
      // The back posts are offset right by 24 pixels in the drawing.
      const u=x-Math.max(0,Math.min(24,176-y));
      return (placed.has('frame-left') && ((u>=26 && u<=48) || (y<=156 && u>=32 && u<=140))) ||
        (placed.has('frame-right') && ((u>=222 && u<=244) || (y<=156 && u>=140 && u<=239)));
    }
    render();
    return {
      get ready() { return ready(); }, snapshot,
      limitStride(fromX,fromY,toX,toY) {
        if (!placed.has('frame-left') && !placed.has('frame-right')) return [toX,toY];
        const g=geometry();
        let x=(fromX-g.left)*g.xScale, y=(fromY-g.top)*g.yScale;
        const dx=(toX-fromX)*g.xScale, dy=(toY-fromY)*g.yScale;
        // A short touch can travel farther than a wall is thick. Sample the
        // whole stride, sliding along a wall when walking diagonally against it.
        const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/3));
        for (let i=0;i<steps;i++) {
          const nextX=x+dx/steps, nextY=y+dy/steps;
          // If a post was just built around the feet, let the animal step out.
          if (hitsWall(x,y) || !hitsWall(nextX,y)) x=nextX;
          if (hitsWall(x,y) || !hitsWall(x,nextY)) y=nextY;
        }
        return [g.left+x/g.xScale,g.top+y/g.yScale];
      },
      updateDepth(y) {
        const g=geometry(), foot=(y-g.top)*g.yScale;
        layer.dataset.depth=foot<=151?'behind':foot<=179?'inside':'front';
      },
      contains(x,y) {
        if (!ready()) return false;
        const g=geometry(), px=(x-g.left)*g.xScale, py=(y-g.top)*g.yScale;
        return px>=105 && px<=204 && py>=157 && py<=181;
      },
      destroy() {
        controller.abort(); cancelDrag();
        delete layer.dataset.depth;
        layer.replaceChildren(); tools.replaceChildren(); tools.classList.remove('shelter-kit-complete');
      }
    };
  }
  window.QuintalAbrigo=Object.freeze({create,restore,complete});
})();
