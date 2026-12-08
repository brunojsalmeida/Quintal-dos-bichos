/* Visitantes à flor d'água. A origem de cada aparição é a superfície do rio. */
(() => {
  'use strict';

  function tela(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  // A silhueta vai para um sprite em pixels inteiros antes de ganhar escala.
  function forma(ctx, cor, pontos) {
    ctx.fillStyle = cor;
    const ys = pontos.map(p => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const cortes = [];
      for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
        const [x1, y1] = pontos[j], [x2, y2] = pontos[i];
        const linha = y + .5;
        if ((y1 > linha) !== (y2 > linha)) cortes.push(x1 + (linha-y1)*(x2-x1)/(y2-y1));
      }
      cortes.sort((a,b) => a-b);
      for (let i = 0; i < cortes.length; i += 2) {
        const esq = Math.round(cortes[i]);
        ctx.fillRect(esq, y, Math.round(cortes[i+1])-esq, 1);
      }
    }
  }

  function jacare(c) {
    forma(c,'#384d38',[[1,13],[7,12],[10,10],[12,10],[13,8],[16,9],[18,7],[21,9],
      [24,7],[27,9],[31,9],[33,6],[36,6],[37,3],[40,3],[42,6],[43,8],
      [48,8],[52,7],[55,7],[56,10],[54,12],[46,13],[41,14],[27,14],[10,15],[1,15]]);
    forma(c,'#758341',[[4,13],[12,11],[14,9],[17,11],[19,9],[22,11],[25,9],
      [28,10],[32,10],[34,7],[37,7],[38,4],[40,4],[41,7],[43,9],[49,9],
      [54,8],[55,10],[51,11],[40,12],[33,11],[26,12],[14,13]]);
    forma(c,'#a4a259',[[7,12],[12,10],[14,10],[12,12],[9,13]]);
    forma(c,'#a6a45f',[[32,10],[35,7],[37,7],[34,10],[38,9],[39,10],[35,11]]);
    forma(c,'#a6a45f',[[42,9],[49,9],[53,8],[53,9],[47,10],[43,10]]);
    c.fillStyle = '#d8bc6e'; c.fillRect(38,5,3,2);
    c.fillStyle = '#354134'; c.fillRect(40,5,1,2); c.fillRect(53,8,1,1);
    c.fillStyle = '#596b3f'; c.fillRect(19,10,2,1); c.fillRect(23,11,2,1);
  }

  function lambari(c) {
    forma(c,'#565e43',[[1,3],[5,4],[8,7],[11,4],[14,3],[15,1],[18,2],[19,4],
      [22,5],[25,7],[26,9],[23,11],[20,12],[17,14],[14,14],[14,12],[10,11],
      [8,10],[5,12],[1,14],[3,9]]);
    forma(c,'#d7a559',[[2,4],[5,5],[8,8],[8,9],[3,12],[5,9]]);
    forma(c,'#82988b',[[8,8],[12,5],[16,4],[20,5],[24,7],[25,9],[21,11],[15,12],[10,10]]);
    forma(c,'#dadcc0',[[10,8],[15,6],[21,6],[23,7],[24,9],[20,11],[16,12],[12,10]]);
    forma(c,'#f3e3b5',[[13,8],[16,7],[21,7],[20,8],[16,9],[13,9]]);
    c.fillStyle = '#667366'; c.fillRect(9,8,2,2); c.fillRect(15,8,2,2);
    c.fillStyle = '#354a46'; c.fillRect(22,7,2,2);
    c.fillStyle = '#f9edd6'; c.fillRect(22,7,1,1);
  }

  function boto(c) {
    forma(c,'#744f58',[[1,18],[5,17],[9,14],[12,11],[13,8],[18,8],[22,6],[27,5],
      [32,5],[35,4],[38,5],[40,7],[41,9],[44,11],[50,12],[52,13],[51,15],
      [45,15],[39,14],[35,16],[29,17],[25,19],[21,21],[20,21],[21,17],
      [16,16],[11,16],[6,19],[2,20]]);
    forma(c,'#ce9290',[[4,18],[10,14],[14,10],[15,9],[18,9],[24,7],[29,6],[34,6],
      [36,5],[38,6],[40,10],[44,12],[50,13],[51,14],[45,14],[39,13],[33,15],
      [25,16],[20,15],[13,15],[10,16]]);
    forma(c,'#e4aba0',[[11,14],[16,10],[19,10],[23,8],[30,7],[34,7],[37,6],
      [38,7],[38,8],[33,8],[29,8],[25,9],[21,11],[17,11]]);
    forma(c,'#b97a7f',[[6,17],[11,14],[16,13],[22,13],[28,12],[32,11],[35,11],
      [32,14],[26,16],[20,15],[14,15],[10,16]]);
    forma(c,'#a96c75',[[24,14],[28,13],[25,16],[21,19],[22,16]]);
    c.fillStyle = '#694f57'; c.fillRect(34,10,2,2); c.fillRect(40,12,3,1);
    c.fillStyle = '#ffe1c6'; c.fillRect(35,10,1,1);
    c.fillStyle = '#986c73'; c.fillRect(29,6,2,1);
  }

  const especies = {
    pantanal: { pintar: jacare, origem: [29,13], agua: '#c4e5bc' },
    cerrado: { pintar: lambari, origem: [13,8], agua: '#d5e8ca' },
    amazonia: { pintar: boto, origem: [26,16], agua: '#c0ddba' }
  };
  const sprites = new Map();
  let quadro;

  function onda(c, x, y, fase, raio) {
    if (fase <= 0 || fase >= 1) return;
    const r = Math.round(2 + raio*fase);
    const largura = Math.max(2, Math.round(r*.45));
    c.save();
    c.globalAlpha *= Math.min(1, fase*8, (1-fase)*4);
    c.fillRect(x-r,y,largura,1);
    c.fillRect(x-r+largura,y+1,largura,1);
    c.fillRect(x+r-largura,y,largura,1);
    c.fillRect(x+r-2*largura,y+1,largura,1);
    c.restore();
  }

  function desenhar(ctx, bioma, x, y, escala, progresso, direcao = 1) {
    const especie = especies[bioma];
    if (!especie || progresso <= 0 || progresso >= 1 || escala <= 0) return;
    if (!sprites.has(bioma)) {
      const sprite = tela(58,24);
      especie.pintar(sprite.getContext('2d'));
      sprites.set(bioma,sprite);
    }
    if (!quadro) quadro = tela(76,38);
    const c = quadro.getContext('2d');
    c.clearRect(0,0,quadro.width,quadro.height);
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(38,29);
    c.fillStyle = especie.agua;
    onda(c,0,1,progresso/.35,17);

    // Debaixo da lâmina d'água a silhueta desaparece primeiro pelo ventre.
    c.save();
    c.beginPath(); c.rect(-38,-29,76,30); c.clip();
    const arco = Math.sin(Math.PI*progresso);
    if (bioma === 'cerrado') {
      const salto = Math.max(0,Math.min(1,(progresso-.20)/.58));
      c.translate(0,Math.round(12-25*Math.sin(Math.PI*salto)));
      c.rotate((salto-.5)*1.35);
    } else if (bioma === 'amazonia') {
      c.translate(0,Math.round(15-16*arco));
      c.rotate((progresso-.50)*.92);
    } else {
      const altura = Math.min(1,progresso/.28,(1-progresso)/.30);
      c.translate(0,Math.round(12-12*altura));
    }
    c.drawImage(sprites.get(bioma),-especie.origem[0],-especie.origem[1]);
    c.restore();

    const pico = bioma === 'cerrado' ? .65 : .72;
    onda(c,bioma === 'cerrado' ? 4 : 1,2,(progresso-pico)/(1-pico),bioma === 'cerrado' ? 13 : 22);
    if (bioma === 'pantanal') {
      onda(c,-16,0,(progresso-.18)/.62,13);
    } else if (bioma === 'amazonia' && progresso > .36 && progresso < .53) {
      // A brief breath over the blowhole, while the melon and beak clear the water.
      const sopro = (progresso-.36)/.17;
      c.globalAlpha *= Math.sin(Math.PI*sopro)*.8;
      const altura = Math.round(5*sopro);
      c.fillRect(2-Math.round(3*sopro),-10-altura,2,1);
      c.fillRect(5+Math.round(2*sopro),-10-altura,1,2);
    } else if (bioma === 'cerrado' && progresso > .63 && progresso < .82) {
      const gota = (progresso-.63)/.19;
      const altura = Math.round(4*Math.sin(Math.PI*gota));
      c.fillRect(5+Math.round(5*gota),-altura,1,2);
      c.fillRect(-3-Math.round(4*gota),1-altura,2,1);
    }
    c.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(direcao < 0 ? -1 : 1,1);
    ctx.drawImage(quadro,-Math.round(38*escala),-Math.round(29*escala),
      Math.max(1,Math.round(76*escala)),Math.max(1,Math.round(38*escala)));
    ctx.restore();
  }

  window.QuintalFauna = Object.freeze({ desenhar });
})();
