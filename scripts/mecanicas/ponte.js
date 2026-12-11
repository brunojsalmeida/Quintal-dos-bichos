(() => {
  'use strict';

  const names = { wood: 'Tábuas', stone: 'Pedra' };
  const firstBank = 32;
  const span = 36;

  function layout(stage) {
    return stage === 1 ? { columns: 6, supports: [1, 4] } : { columns: 4, supports: [] };
  }

  function restore(stage, saved) {
    const { columns, supports } = layout(stage);
    const piers = supports.filter(col => Array.isArray(saved?.piers) && saved.piers.includes(col));
    const requested = Number.isInteger(saved?.deck) && saved.deck >= 0 && saved.deck <= columns ? saved.deck : 0;
    let deck = 0;
    while (deck < requested && (!supports.includes(deck) || piers.includes(deck))) deck++;
    return { deck, piers };
  }

  // The inventory shows the top and sides of a block. In the world, the floor
  // tiles meet edge to edge and share one continuous beam under the boards.
  function blockArt(kind, inventory, col = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = inventory ? 32 : 48;
    canvas.height = inventory ? 28 : kind === 'wood' ? 17 : 32;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    if (inventory) {
      const stone = kind === 'stone';
      const ink = stone ? '#3c4d46' : '#593820';
      const top = stone ? '#c9cec0' : '#ffce79';
      const front = stone ? '#85978b' : '#c37e42';
      const side = stone ? '#64766b' : '#a25b34';
      // Stepped silhouettes stay on the same pixel grid as the animals.
      for (let x = 0; x < 28; x += 2) {
        const rise = Math.floor(Math.min(x, 26 - x) / 4);
        const y = 5 - rise;
        rect(x + 2, y, 2, 18 + rise * 2, ink);
        rect(x + 2, y + 1, 2, 2 + rise * 2, top);
        rect(x + 2, 8 + rise, 2, 13, x < 14 ? front : side);
      }
      if (stone) {
        rect(7,6,5,1,'#e5e7d8'); rect(16,4,5,1,'#a8b5a7');
        rect(6,13,6,1,'#6c7f72'); rect(8,15,2,2,'#a8b5a7');
        rect(20,15,4,2,'#75897b'); rect(24,11,2,2,'#485e53');
      } else {
        rect(9,5,6,1,'#b67b43'); rect(15,6,5,1,'#b67b43');
        for (const y of [12,17]) {
          rect(3,y,6,1,'#82502e'); rect(9,y+1,7,1,'#82502e');
          rect(16,y+2,7,1,'#74452c'); rect(23,y+1,6,1,'#74452c');
        }
        rect(5,14,6,1,'#e3a65a'); rect(19,18,5,1,'#c17a42');
      }
    } else if (kind === 'wood') {
      rect(0,0,48,15,'#563c29');
      for (let i=0; i<4; i++) {
        const x = i*12;
        const light = (i + col) % 3 === 0;
        rect(x,1,11,7,light ? '#eab574' : '#dc9e5c');
        rect(x + 1,2,8,1,'#f1c791');
        rect(x + 2 + (i%2)*3,5,3,1,'#bc8150');
        rect(x,8,11,3,light ? '#bc824f' : '#ad6d41');
        rect(x + 3,4,1,1,'#735941');
      }
      rect(0,12,48,3,'#875633'); rect(0,12,48,1,'#b47d47');
      rect(3,15,5,2,'#64432f'); rect(39,15,5,2,'#64432f');
    } else {
      const shades = ['#a0afa0', '#929e90', '#adbaaa', '#8a998e'];
      rect(3,0,42,32,'#4a5e52');
      for (let row=0; row<4; row++) {
        const split = row%2 ? 28 : 18;
        for (const [start, end] of [[4,split-1], [split+1,43]]) {
          const y = row*8, w = end-start;
          rect(start,y,w,7,shades[(row + (start > 4 ? 1 : 0) + col) % 4]);
          rect(start+1,y,w-2,1,'#c3cbbb');
          rect(end-2,y+2,2,5,'#778a7a');
          rect(start+2,y+5,4,1,'#879989');
        }
      }
    }
    return canvas;
  }

  function create({layer, tools, stage, saved, onChange, say}) {
    const { columns, supports } = layout(stage);
    const state = restore(stage, saved);
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const buttons = {};
    const sockets = [];
    let selected = null;
    let drag = null;
    let ignorePointerClick = false;

    const snapshot = () => ({ deck: state.deck, piers: [...state.piers] });
    const ready = () => state.deck === columns;
    const needsPier = col => supports.includes(col) && !state.piers.includes(col);
    const placed = (kind, col) => kind === 'wood' ? col < state.deck : state.piers.includes(col);
    const available = (kind, col) => kind === 'stone' ? needsPier(col) : col === state.deck && !needsPier(col);
    const remaining = kind => kind === 'wood' ? columns - state.deck : supports.length - state.piers.length;

    function makeSocket(kind, col) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'bridge-socket';
      button.dataset.bridgeKind = kind;
      button.dataset.column = col;
      button.style.left = (firstBank + col * span / columns) + '%';
      button.style.width = span / columns + '%';
      const face = document.createElement('span');
      face.className = 'bridge-block-face';
      face.append(blockArt(kind, false, col));
      button.append(face);
      layer.append(button);
      sockets.push(button);
    }
    layer.replaceChildren();
    tools.replaceChildren();
    layer.setAttribute('role', 'group');
    layer.setAttribute('aria-label', 'Encaixes da ponte');
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Blocos de construção');
    for (let col = 0; col < columns; col++) makeSocket('wood', col);
    for (const col of supports) makeSocket('stone', col);
    for (const kind of supports.length ? ['wood','stone'] : ['wood']) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'bridge-tool';
      button.dataset.bridgeTool = kind;
      const label = document.createElement('span');
      label.textContent = names[kind];
      const quantity = document.createElement('small');
      quantity.className = 'bridge-quantity';
      button.append(blockArt(kind, true), label, quantity);
      buttons[kind] = button;
      tools.append(button);
    }

    function render() {
      for (const [kind, button] of Object.entries(buttons)) {
        const left = remaining(kind);
        button.querySelector('small').textContent = '×' + left;
        button.setAttribute('aria-label', names[kind] + ', ' + left + (left === 1 ? ' bloco disponível' : ' blocos disponíveis'));
        button.setAttribute('aria-pressed', String(selected === kind));
        button.disabled = left === 0;
      }
      for (const button of sockets) {
        const kind = button.dataset.bridgeKind, col = Number(button.dataset.column);
        const filled = placed(kind, col), open = available(kind, col);
        button.dataset.state = filled ? 'placed' : open ? 'open' : 'later';
        button.disabled = filled;
        button.tabIndex = open ? 0 : -1;
        button.setAttribute('aria-disabled', String(!open));
        button.setAttribute('aria-label', (kind === 'wood' ? 'Piso' : 'Pilar de pedra') + ', coluna ' + (col + 1) +
          (filled ? ', construído' : open ? ', pronto para receber o bloco' :
            col === state.deck ? ', encaixe primeiro o pilar por baixo' : ', aguarde o encaixe anterior'));
      }
      tools.classList.toggle('bridge-kit-complete', ready());
    }

    function firstSocket(kind) {
      return sockets.find(b => b.dataset.bridgeKind === kind && available(kind, Number(b.dataset.column)));
    }
    function select(kind, keyboard) {
      if (!remaining(kind)) return;
      selected = kind;
      render();
      if (keyboard) {
        const next = firstSocket(kind);
        if (next) next.focus({preventScroll:true});
        else say('Coloque um bloco de pedra debaixo do próximo trecho de piso.');
      }
    }
    function place(button, keyboard) {
      if (!button || document.hidden || document.querySelector('dialog[open]')) return;
      const kind = button.dataset.bridgeKind, col = Number(button.dataset.column);
      if (placed(kind, col)) return;
      if (!selected || kind !== selected) {
        say(kind === 'wood' ? 'Escolha as tábuas para montar o piso.' : 'Este encaixe pede um bloco de pedra.');
        return;
      }
      if (!available(kind, col)) {
        say(col === state.deck && needsPier(col)
          ? 'Falta o pilar! Encaixe uma pedra embaixo deste trecho.'
          : 'Comece na margem esquerda e encaixe as tábuas junto ao piso já feito.');
        return;
      }
      if (kind === 'wood') state.deck++;
      else state.piers = [...state.piers, col].sort((a,b) => a-b);
      if (!remaining(selected)) selected = null;
      button.classList.add('bridge-block-new');
      render();
      if (ready()) say('Ponte pronta! Ande para a direita até a outra margem.');
      else if (needsPier(state.deck)) say('A próxima tábua precisa de um pilar. Encaixe a pedra por baixo.');
      else say(kind === 'stone' ? 'Pilar firme! Continue o piso com tábuas.' : 'Tábuas encaixadas! Continue junto ao piso.');
      if (keyboard && !ready()) {
        const next = selected && firstSocket(selected);
        (next || buttons[needsPier(state.deck) ? 'stone' : 'wood']).focus({preventScroll:true});
      }
      onChange(snapshot());
    }

    function dropTarget(x,y) {
      const target = document.elementFromPoint(x,y)?.closest('.bridge-socket');
      return target && layer.contains(target) ? target : null;
    }
    function endDrag() {
      if (!drag) return;
      const { source, id, ghost, target } = drag;
      drag = null;
      target?.classList.remove('bridge-hover');
      ghost?.remove();
      if (source.hasPointerCapture(id)) source.releasePointerCapture(id);
    }
    tools.addEventListener('pointerdown', event => {
      const source = event.target.closest('[data-bridge-tool]');
      if (!source || source.disabled || drag || event.button !== 0 || document.querySelector('dialog[open]')) return;
      ignorePointerClick = false;
      source.setPointerCapture(event.pointerId);
      drag = {source, id:event.pointerId, x:event.clientX, y:event.clientY};
    }, options);
    tools.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (document.querySelector('dialog[open]')) { endDrag(); return; }
      if (!drag.ghost) {
        if (Math.hypot(event.clientX-drag.x, event.clientY-drag.y) < 5) return;
        select(drag.source.dataset.bridgeTool, false);
        drag.ghost = blockArt(selected, true);
        drag.ghost.className = 'bridge-drag-block';
        document.body.append(drag.ghost);
      }
      const target = dropTarget(event.clientX,event.clientY);
      if (drag.target !== target) {
        drag.target?.classList.remove('bridge-hover');
        if (target?.dataset.state === 'open' && target.dataset.bridgeKind === selected) target.classList.add('bridge-hover');
        drag.target = target;
      }
      drag.ghost.style.left = event.clientX + 'px';
      drag.ghost.style.top = event.clientY + 'px';
    }, options);
    tools.addEventListener('pointerup', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const source = drag.source;
      const moved = Boolean(drag.ghost);
      endDrag();
      ignorePointerClick = true;
      if (moved) {
        place(dropTarget(event.clientX,event.clientY), false);
      } else if (source.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        select(source.dataset.bridgeTool, false);
      }
    }, options);
    for (const type of ['pointercancel','lostpointercapture']) {
      tools.addEventListener(type, event => { if (drag?.id === event.pointerId) endDrag(); }, options);
    }
    window.addEventListener('blur', endDrag, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) endDrag(); }, options);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') endDrag(); }, options);
    document.addEventListener('focusin', e => { if (e.target.closest('dialog')) endDrag(); }, options);
    tools.addEventListener('click', event => {
      const button = event.target.closest('[data-bridge-tool]');
      if (!button || (event.detail > 0 && ignorePointerClick)) return;
      select(button.dataset.bridgeTool, event.detail === 0);
    }, options);
    layer.addEventListener('click', event => place(event.target.closest('.bridge-socket'), event.detail === 0), options);
    render();
    return {
      snapshot,
      get ready() { return ready(); },
      get deckEnd() { return firstBank + span * state.deck / columns; },
      destroy() {
        listeners.abort();
        endDrag();
        layer.replaceChildren();
        tools.replaceChildren();
        tools.classList.remove('bridge-kit-complete');
      }
    };
  }
  window.QuintalPonte = Object.freeze({ create, restore });
})();
