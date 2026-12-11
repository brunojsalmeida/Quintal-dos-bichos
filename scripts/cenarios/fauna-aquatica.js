/* Os visitantes são pintados em tamanho de tela e recortados na linha da água. */
(() => {
  'use strict';

  const especies = {
    pantanal: { coluna: 0, largura: 67, apoio: 58, agua: '#deefc5', raiz: 113, batidas: 3, cursoX: 11, cursoY: 9 },
    cerrado: { coluna: 1, largura: 26, apoio: 59, agua: '#ffe3ac', raiz: 90, batidas: 3.5, cursoX: 18, cursoY: 17 },
    amazonia: { coluna: 2, largura: 58, apoio: 85, agua: '#cef4cf', raiz: 143, batidas: 1.1, cursoX: 4, cursoY: 21 }
  };
  const quadro = { largura: 224, altura: 116 };

  function onda(c, x, y, fase, raio) {
    if (fase <= 0 || fase >= 1) return;
    c.save();
    c.globalAlpha *= Math.min(1, fase * 8, (1 - fase) * 3) * .9;
    const rx = 2 + raio * fase, ry = .7 + 2.5 * fase;
    c.lineWidth = .55;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, .12, 1.18);
    c.stroke();
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 1.75, 3.48);
    c.stroke();
    c.restore();
  }

  function gotas(c, x, y, fase, largura, altura) {
    if (fase <= 0 || fase >= 1) return;
    c.save();
    c.globalAlpha *= Math.sin(Math.PI * fase);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const px = x + (2*t-1) * (1 + fase*largura);
      const py = y - altura * Math.sin(Math.PI * fase) * (.6 + .4*Math.sin(t*3.6));
      c.fillRect(px, py, .6, i % 2 ? 1.15 : .65);
    }
    c.restore();
  }

  // As faixas da cauda acompanham uma onda desde a sua raiz. Cabeça e
  // peito usam um único recorte fixo; assim os olhos não escorregam no corpo.
  function corpo(ctx, atlas, especie, progresso) {
    const { largura, altura } = quadro;
    const coluna = especie.coluna * largura;
    const tamanho = especie.largura / largura;
    const fase = progresso * especie.batidas * Math.PI * 2;
    ctx.translate(-especie.largura / 2, -especie.apoio * tamanho);
    ctx.scale(tamanho, tamanho);
    const ponta = Math.sin(fase - 2.8);
    let x = 0, desvioX = especie.cursoX * ponta * ponta, desvioY = especie.cursoY * ponta;
    const faixas = 10;
    for (let i = 0; i < faixas; i++) {
      const pesoSeguinte = 1 - (i + 1) / faixas;
      const ondaSeguinte = Math.sin(fase - pesoSeguinte * 2.8);
      const ganho = pesoSeguinte * pesoSeguinte;
      const proximoX = especie.cursoX * ganho * ondaSeguinte * ondaSeguinte;
      const proximoY = especie.cursoY * ganho * ondaSeguinte;
      const fim = Math.round(especie.raiz * (i + 1) / faixas);
      const passo = fim - x;
      ctx.save();
      ctx.translate(x + desvioX, desvioY);
      ctx.transform(1 + (proximoX - desvioX) / passo, (proximoY - desvioY) / passo, 0, 1, 0, 0);
      // A sobreposição de um pixel fecha a junção das faixas inclinadas.
      ctx.drawImage(atlas, coluna + x, 0, passo + 1, altura, 0, 0, passo + 1, altura);
      ctx.restore();
      x = fim;
      desvioX = proximoX;
      desvioY = proximoY;
    }
    ctx.drawImage(atlas, coluna + x, 0, largura - x, altura, x, 0, largura - x, altura);
  }

  function desenhar(ctx, bioma, x, y, escala, progresso, direcao, atlas) {
    const especie = especies[bioma];
    if (!especie || progresso <= 0 || progresso >= 1 || escala <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direcao * escala, escala);
    ctx.strokeStyle = ctx.fillStyle = especie.agua;
    onda(ctx, 0, 1, progresso / .35, 18);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-50, -50, 100, 50);
    ctx.clip();
    const arco = Math.sin(Math.PI * progresso);
    if (bioma === 'cerrado') {
      const salto = Math.max(0, Math.min(1, (progresso - .17) / .62));
      ctx.translate(0, 12 - 28 * Math.sin(Math.PI * salto));
      ctx.rotate((salto - .5) * 1.65);
      ctx.scale(1 - .035 * Math.sin(salto * 3 * Math.PI), 1);
    } else if (bioma === 'amazonia') {
      ctx.translate(0, 19 - 16 * arco);
      ctx.rotate((progresso - .5) * .94);
    } else {
      const altura = Math.min(1, progresso / .29, (1 - progresso) / .29);
      ctx.translate(0, 12 * (1 - altura) + .28 * Math.sin(progresso * 20));
      ctx.rotate(.013 * Math.sin(progresso * 11));
    }
    corpo(ctx, atlas, especie, progresso);
    ctx.restore();

    const entrada = bioma === 'cerrado' ? .65 : .72;
    onda(ctx, bioma === 'cerrado' ? 4 : 1, 1, (progresso - entrada) / (1 - entrada), bioma === 'cerrado' ? 16 : 22);
    if (bioma === 'pantanal') {
      onda(ctx, -17, 0, (progresso - .17) / .62, 16);
      onda(ctx, 17, .6, (progresso - .32) / .53, 7);
    } else if (bioma === 'amazonia') {
      onda(ctx, -15, 1, (progresso - .22) / .62, 14);
      gotas(ctx, 13, -10, (progresso - .37) / .17, 3.6, 6.5);
    } else {
      onda(ctx, -7, 1, (progresso - .22) / .48, 11);
      gotas(ctx, 4, 0, (progresso - .64) / .23, 8, 5);
    }
    ctx.restore();
  }

  window.QuintalFauna = Object.freeze({ desenhar });
})();
