(() => {
  'use strict';

  const originalWidth = 1672, originalHeight = 941;
  const startButton = { x: 836, y: 728, w: 358, h: 96 };
  const title = { top: 36, width: 560 };

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  // In narrow windows, keep the whole group in view and bring the sky and
  // foreground closer. Change framing only above and below the animals.
  function portraitLayout(w, h) {
    const bands = [];
    const groupScale = w / 1390;
    const closeSkyScale = w / 762, closePondScale = w / 640;
    const ridgeTop = 267, ridgeBottom = 317, bankTop = 636, bankBottom = 679;
    // Each transition spends half its height at each scale on average.
    const openHeight = originalHeight * groupScale;
    const skyHeight = (ridgeTop + ridgeBottom) / 2;
    const pondHeight = originalHeight - (bankTop + bankBottom) / 2;
    // Take up the extra height in the foreground first. On tablets the sun,
    // hills and animals then share a single undistorted view of the bank.
    const extraHeight = Math.max(0, h - openHeight);
    const pondExtra = Math.min(extraHeight, pondHeight * (closePondScale - groupScale));
    const pondScale = groupScale + pondExtra / pondHeight;
    const skyScale = Math.min(closeSkyScale, groupScale + (extraHeight - pondExtra) / skyHeight);
    let height = 0;
    function band(top, bottom, scale) {
      const viewWidth = w / scale;
      const size = (bottom - top) * scale;
      bands.push([(originalWidth - viewWidth) / 2, top, viewWidth, bottom - top, 0, height, w, size]);
      height += size;
    }
    function transition(top, bottom, first, last) {
      for (let y = top; y < bottom; y += 2) {
        const end = Math.min(y + 2, bottom);
        const t = ((y + end) / 2 - top) / (bottom - top);
        band(y, end, first + (last - first) * t * t * (3 - 2 * t));
      }
    }
    band(0, ridgeTop, skyScale);
    transition(ridgeTop, ridgeBottom, skyScale, groupScale);
    band(ridgeBottom, bankTop, groupScale);
    transition(bankTop, bankBottom, groupScale, pondScale);
    const buttonTop = height;
    band(bankBottom, originalHeight, pondScale);

    const margin = (h - height) * .47;
    for (const slice of bands) slice[5] += margin;
    const foliage = [];
    function detail(sx, sy, sw, sh, destY, destH, align) {
      if (destH < 1) return;
      const scale = Math.max(w / sw, destH / sh);
      const cropW = w / scale, cropH = destH / scale;
      foliage.push([sx + (sw - cropW) * align, sy + (sh - cropH) * .5,
        cropW, cropH, 0, destY, w, destH]);
    }
    detail(0, 0, 465, 203, 0, margin, .33);
    detail(1080, 717, 592, 224, margin + height, h - margin - height, .15);
    return { slices: [...foliage, ...bands], seams: foliage.length ? [margin, margin + height] : [],
      titleTop: margin + title.top * skyScale, titleWidth: title.width * skyScale,
      button: [w / 2, margin + buttonTop + (startButton.y - bankBottom) * pondScale, startButton.w * pondScale, startButton.h * pondScale] };
  }

  function create(canvas, image, button, heading) {
    const ctx = canvas.getContext('2d');
    const overlay = surface(originalWidth, originalHeight);
    const moving = overlay.getContext('2d');
    const animals = window.QuintalCoverAnimals.create(image);
    const birds = window.QuintalCoverBirds.create(image);
    let background = null, plan = null;

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      // The art has a native pixel grid. Higher resolutions only need the
      // browser's final scale, including on very large retina displays.
      const density = Math.min(window.devicePixelRatio || 1, 2, originalWidth / w);
      canvas.width = Math.max(1, Math.round(w * density));
      canvas.height = Math.max(1, Math.round(h * density));
      const portrait = window.matchMedia('(max-aspect-ratio: 1390/941)').matches;
      plan = portrait ? portraitLayout(canvas.width, canvas.height) : null;
      let target;
      if (plan) {
        background = surface(canvas.width, canvas.height);
        const base = background.getContext('2d');
        base.imageSmoothingEnabled = true;
        for (const slice of plan.slices) {
          // Snap adjoining strips to the same backing-store pixel boundary.
          const end = Math.round(slice[5] + slice[7]);
          slice[5] = Math.round(slice[5]);
          slice[7] = end - slice[5];
          if (slice[7] > 0) base.drawImage(image, ...slice);
        }
        // Thin ink and gold borders frame the close-ups like illustrated panels.
        const line = Math.max(1, Math.round(density));
        for (const y of plan.seams) {
          base.fillStyle = '#263d31';
          base.fillRect(0, Math.round(y) - 2 * line, canvas.width, 4 * line);
          base.fillStyle = '#d4aa60';
          base.fillRect(0, Math.round(y) - line, canvas.width, line);
        }
        target = plan.button;
      } else {
        background = null;
        target = [startButton.x / originalWidth * canvas.width, startButton.y / originalHeight * canvas.height,
          startButton.w / originalWidth * canvas.width, startButton.h / originalHeight * canvas.height];
      }
      button.style.left = target[0] / canvas.width * 100 + '%';
      button.style.top = target[1] / canvas.height * 100 + '%';
      button.style.width = target[2] / canvas.width * 100 + '%';
      button.style.height = target[3] / canvas.height * 100 + '%';
      // Scale the lettering uniformly, even where the portrait scenery changes framing.
      heading.style.width = (plan ? plan.titleWidth / canvas.width : title.width / originalWidth) * 100 + '%';
      heading.style.top = (plan ? plan.titleTop / canvas.height : title.top / originalHeight) * 100 + '%';
    }

    function frame(seconds) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // In landscape the original PNG is already visible in the img element.
      if (background) ctx.drawImage(background, 0, 0);
      if (seconds <= 0) return;
      moving.clearRect(0, 0, originalWidth, originalHeight);
      animals(moving, seconds);
      birds(moving, seconds);
      if (plan) {
        for (const slice of plan.slices) {
          if (slice[7] > 0 && slice[1] < 638) ctx.drawImage(overlay, ...slice);
        }
      } else ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
    }
    return { resize, frame };
  }

  window.QuintalCoverArt = Object.freeze({ create });
})();
