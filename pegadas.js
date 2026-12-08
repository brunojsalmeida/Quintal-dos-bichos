(() => {
  'use strict';

  function create(layer) {
    const stamp = document.createElement('canvas');
    stamp.width = 9;
    stamp.height = 11;
    const ctx = stamp.getContext('2d');
    // Three long toes and a heel make the wet hind print readable at walking scale.
    ctx.fillStyle = '#654b36';
    ctx.fillRect(1, 3, 2, 4);
    ctx.fillRect(4, 1, 2, 5);
    ctx.fillRect(7, 3, 2, 4);
    ctx.fillRect(2, 7, 5, 2);
    ctx.fillRect(3, 9, 3, 1);
    ctx.fillStyle = '#ad8054';
    ctx.fillRect(4, 6, 2, 2);

    const prints = [];
    let muddySteps = 0;
    let distance = 0;
    let side = 1;
    function step(x, y, dx, dy, width, height, body) {
      if (!muddySteps) return;
      const length = Math.hypot(dx, dy);
      if (!length) return;
      distance += length;
      if (muddySteps < 9 && distance < body * .19) return;
      distance = 0;
      const print = stamp.cloneNode();
      print.className = 'mud-print';
      print.getContext('2d').drawImage(stamp, 0, 0);
      const offset = side * body * .065;
      print.style.left = (x - (dy / length) * offset * 100 / width) + '%';
      print.style.top = (y + ((dx / length) * offset + body * .045) * 100 / height) + '%';
      print.style.width = Math.max(7, body * .13) + 'px';
      print.style.rotate = (Math.atan2(dy, dx) + Math.PI / 2) + 'rad';
      const opacity = .42 + .055 * muddySteps;
      print.style.opacity = opacity;
      layer.append(print);
      prints.push({ print, opacity, age: 0 });
      side *= -1;
      muddySteps--;
    }
    function tick(seconds) {
      for (let i = prints.length - 1; i >= 0; i--) {
        const mark = prints[i];
        mark.age += seconds;
        if (mark.age >= 5) {
          mark.print.remove();
          prints.splice(i, 1);
        } else if (mark.age > 3) {
          mark.print.style.opacity = mark.opacity * (5 - mark.age) / 2;
        }
      }
    }
    return {
      get active() { return prints.length > 0; },
      muddy() { muddySteps = 9; distance = 0; },
      step, tick,
      reset() {
        layer.replaceChildren();
        prints.length = 0;
        muddySteps = 0;
        distance = 0;
        side = 1;
      }
    };
  }

  window.QuintalPegadas = Object.freeze({ create });
})();
