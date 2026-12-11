(() => {
  'use strict';

  function iniciar({ toolset, slots, podeMontar, colocar, aoPegar }) {
    let arraste = null;
    let ignorarClique = false;

    function encontrarEspaco(x, y) {
      const alvo = document.elementFromPoint(x, y)?.closest('[data-slot]');
      if (!alvo || !slots.contains(alvo) || alvo.disabled || alvo.getAttribute('aria-disabled') === 'true') return null;
      return alvo;
    }

    function mover(x, y) {
      const alvo = encontrarEspaco(x, y);
      if (alvo !== arraste.alvo) {
        arraste.alvo?.classList.remove('drag-over');
        alvo?.classList.add('drag-over');
        arraste.alvo = alvo;
      }
      arraste.fantasma.style.left = x + 'px';
      arraste.fantasma.style.top = y + 'px';
    }

    function cancelar() {
      if (!arraste) return;
      const { origem, ponteiro, fantasma, alvo } = arraste;
      arraste = null;
      ignorarClique = true;
      alvo?.classList.remove('drag-over');
      origem.classList.remove('dragging');
      fantasma.remove();
      if (origem.hasPointerCapture(ponteiro)) origem.releasePointerCapture(ponteiro);
    }

    function podeArrastar() {
      return podeMontar() && !document.querySelector('dialog[open]');
    }

    document.addEventListener('pointerdown', () => { ignorarClique = false; }, true);
    toolset.addEventListener('pointerdown', (event) => {
      const origem = event.target.closest('[data-tool]');
      if (!origem || !toolset.contains(origem) || origem.disabled || origem.getAttribute('aria-disabled') === 'true' ||
          arraste || event.button !== 0 || !podeArrastar()) return;
      const arte = origem.querySelector('canvas');
      if (!arte) return;

      event.preventDefault();
      aoPegar();
      origem.setPointerCapture(event.pointerId);
      const fantasma = document.createElement('div');
      fantasma.className = 'piece-drag-ghost';
      fantasma.setAttribute('aria-hidden', 'true');
      const copia = document.createElement('canvas');
      copia.width = arte.width;
      copia.height = arte.height;
      copia.getContext('2d').drawImage(arte, 0, 0);
      fantasma.append(copia);
      document.body.append(fantasma);

      arraste = { origem, fantasma, ponteiro: event.pointerId, alvo: null };
      origem.classList.add('dragging');
      mover(event.clientX, event.clientY);
    });

    document.addEventListener('pointermove', (event) => {
      if (event.pointerId !== arraste?.ponteiro) return;
      if (!podeArrastar()) { cancelar(); return; }
      mover(event.clientX, event.clientY);
    });

    document.addEventListener('pointerup', (event) => {
      if (event.pointerId !== arraste?.ponteiro) return;
      const alvo = podeArrastar() && encontrarEspaco(event.clientX, event.clientY);
      const tipo = arraste.origem.dataset.tool;
      cancelar();
      if (alvo) colocar(Number(alvo.dataset.slot), tipo);
    });

    for (const tipo of ['pointercancel', 'lostpointercapture']) {
      document.addEventListener(tipo, (event) => {
        if (event.pointerId === arraste?.ponteiro) cancelar();
      });
    }
    // A release can also generate a native click. Keyboard and assistive clicks use detail 0.
    for (const area of [toolset, slots]) {
      area.addEventListener('click', (event) => {
        if (event.detail === 0 || (!podeMontar() && !ignorarClique)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, true);
    }

    window.addEventListener('blur', cancelar);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelar(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') cancelar(); });
    const observarDialogos = new MutationObserver(() => {
      if (arraste && !podeArrastar()) cancelar();
    });
    for (const dialogo of document.querySelectorAll('dialog')) {
      observarDialogos.observe(dialogo, { attributes: true, attributeFilter: ['open'] });
    }
    return { cancelar };
  }

  window.QuintalArraste = Object.freeze({ iniciar });
})();
