(() => {
  'use strict';

  function startGame() {
    const art = window.QuintalArt;
    const get = (id) => document.getElementById(id);
    const pieces = {
      tronco: { name: 'Tronco', sound: 'Rrrrum!', motion: 'roll', warning: 'O tronco está tombando!', supportSeconds: 5 },
      pedra: { name: 'Pedra', sound: 'Poc!', motion: 'hop', warning: 'A pedra vai ceder!', supportSeconds: 7 },
      folhas: { name: 'Folhagem', sound: 'Fru-fru!', motion: 'rustle', warning: 'As folhas estão cedendo!', supportSeconds: 3 }
    };
    const biomes = {
      pantanal: {
        name: 'Pantanal', of: 'do Pantanal', kind: 'capivara', animal: 'Cacá',
        stamp: 'oval com ondas',
        landmark: 'uma poça de barro', discovery: 'Cacá pisou no barro! Olhe as pegadas!',
        copy: 'Ploc! Cacá ouviu um coquinho cair do outro lado do rio. Monte a primeira passagem para ela!',
        crossing: 'Cacá quer descobrir de onde veio o barulhinho. Pule até a outra margem!',
        landmarks: ['A travessia de Cacá', 'A curva do rio', 'À sombra da bocaiuveira'],
        materials: ['tronco','folhas','pedra'], food: 'Bocaiúva madura',
        feast: 'Cacá encontrou uma bocaiúva que caiu da palmeira. Nhac! Que polpa gostosa!'
      },
      cerrado: {
        name: 'Cerrado', of: 'do Cerrado', kind: 'lobo', animal: 'Lupi',
        stamp: 'em forma de losango com capim',
        landmark: 'uma lobeira de flores roxas', discovery: 'Lupi ergueu as orelhas e farejou a lobeira!',
        copy: 'Lupi pegou o cheiro de um fruto maduro da lobeira. Vem da outra margem do lago!',
        crossing: 'Lupi esticou as pernas. Ajude o lobo-guará a seguir o cheiro da fruta!',
        landmarks: ['Os pulos de Lupi', 'A trilha entre as pedras', 'O pé de lobeira'],
        materials: ['pedra','tronco','folhas'], food: 'Fruto da lobeira',
        feast: 'Lupi farejou o chão e encontrou um fruto maduro da lobeira. Que lanche!'
      },
      amazonia: {
        name: 'Amazônia', of: 'da Amazônia', kind: 'anta', animal: 'Tuca',
        stamp: 'quadrado com uma copa de árvore',
        landmark: 'uma folhagem larga', discovery: 'Tuca tocou nas folhas. Lá vão três borboletas!',
        copy: 'Tuca esticou o focinho. Tem cheiro de goiaba do outro lado do igarapé! Invente um caminho para ela passar.',
        crossing: 'O cheiro de fruta vem da outra margem. Ajude Tuca a atravessar o igarapé!',
        landmarks: ['O passeio de Tuca', 'A volta do igarapé', 'A goiabeira da mata'],
        materials: ['folhas','pedra','tronco'], food: 'Goiaba madura',
        feast: 'Tuca seguiu o cheiro até uma goiaba madura. Por dentro, a polpa é cor-de-rosa!'
      }
    };
    const biomeIds = Object.keys(biomes);
    // Numbers in the pattern index this animal's materials. An unmarked space accepts any piece.
    const stages = [
      { positions: [16,32,50,68,84], pattern: [null,null,null], hint: 'Arraste as peças da caixa até os três números.' },
      { positions: [14,29,43,57,71,86], pattern: [null,0,null,1], hint: 'Dois espaços têm pistas. Arraste para eles a peça do desenho.' },
      { positions: [10,22,36,50,64,78,90], pattern: [0,1,2,1,0], hint: 'Siga os cinco desenhos para chegar ao lanche!' }
    ];
    const toolButtons = [...document.querySelectorAll('#toolset [data-tool]')];
    for (const hint of document.querySelectorAll('[data-support-times]')) {
      hint.textContent = `A pedra aguenta ${pieces.pedra.supportSeconds} segundos, o tronco ${pieces.tronco.supportSeconds} e a folhagem ${pieces.folhas.supportSeconds}.`;
    }
    let slotButtons = [];
    const postcards = [...document.querySelectorAll('[data-postcard]')];
    const coverScreen = get('cover-screen');
    const coverArt = get('cover-art');
    let coverRenderer = null;
    let coverTimer = 0;
    let coverSeconds = 0;
    const titleScreen = get('title-screen');
    const gameScreen = get('game-screen');
    const actor = get('actor');
    const animalCanvas = get('animal');
    const characters = window.QuintalBichos.create(refreshPaintedAnimals);
    const strideLengths = { capivara: .65, lobo: .95, anta: .78 };
    const framesPerCycle = 8;
    let stridePhase = 0;
    let currentPose = -1;
    let eyesClosed = false;
    let nextBlinkChange = 0;
    let facing = 'side';
    let drawnFacing = 'side';
    const board = get('board');
    const bridgeNames = {
      pantanal: ['O barranco da vazante', 'A ponte sobre o corixo'],
      cerrado: ['A grota vermelha', 'O vão das chapadas'],
      amazonia: ['O barranco do igarapé', 'A ponte da mata alta']
    };
    let bridge = null;
    let shelter = null;
    const clearingArt = get('clearing-art');
    const weatherCanvas = get('clearing-weather');
    const storms = {
      pantanal: { change: 'Começou uma chuva de verão. As poças estão crescendo!', safe: 'A chuva faz poças lá fora. Aqui dentro, Cacá descansa de barriga cheia.' },
      cerrado: { change: 'O vento levantou poeira no campo!', safe: 'A poeira passa lá fora. Lupi está abrigado do vento, de barriga cheia.' },
      amazonia: { change: 'Chegou uma pancada de chuva na mata!', safe: 'A chuva tamborila no teto. Tuca está sequinha, de barriga cheia.' }
    };
    const inClearing = () => board.hasAttribute('data-clearing');
    const bankSpot = get('bank-discovery');
    const bankEffects = get('bank-effects');
    const mudTrail = window.QuintalPegadas.create(get('mud-trail'));
    let spotX = 0, spotY = 0;
    let insideSpot = false;
    let discoverySeconds = null;
    const stageGoal = get('stage-goal');
    const jumpButton = get('jump');
    const supportTime = get('support-time');
    const tutorial = get('tutorial-dialog');
    const dragTutorial = get('drag-tutorial');
    let routeStops = [];
    let positions = stages[0].positions;
    const crossingY = 60;
    const jumpDuration = 480;
    const feedingDuration = 1800;
    const feedingFrames = 27;
    const reducedFeedingDuration = 500;
    const directions = {
      left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 }
    };
    const walkButtons = new Map(Object.entries(directions).map(([name, vector]) => [get('walk-' + name), vector]));
    const touchControls = window.matchMedia('(pointer: coarse) and (hover: none)');
    function syncTouchControls() {
      const focused = document.activeElement;
      document.documentElement.toggleAttribute('data-touch-controls', touchControls.matches);
      if (!touchControls.matches && (walkButtons.has(focused) || focused === jumpButton)) {
        get('mission-title').focus({ preventScroll: true });
      }
    }
    syncTouchControls();
    touchControls.addEventListener('change', syncTouchControls);
    function focusMovement(control) {
      (touchControls.matches ? control : get('mission-title')).focus({ preventScroll: true });
    }
    const lowerControls = [...document.querySelector('.stage-controls').children];
    const walkKeys = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
      arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' };
    const walkInputs = new Map();
    let actorX = positions[0];
    let actorY = crossingY;
    let walkFrame = 0;
    let previousFrame = 0;
    const status = get('direction');
    const stageHint = get('stage-hint');
    const soundButton = get('sound');
    const music = get('biome-music');
    music.volume = .38;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const storageKey = 'quintal-dos-bichos-jogo-v1';
    const freshStage = (stage) => ({ stage, path: stages[stage].pattern.map(() => null), history: [], cleared: false, tutorialSeen: false, bridge: null, ending: null });
    const gardens = Object.fromEntries(biomeIds.map((id) => [id, { ...freshStage(0), earned: false, fed: false }]));
    let current = 'pantanal';
    let keyboardTool = null;
    let trip = null;
    let crossingClock = null;
    let clockFrame = 0;
    let sound = true;
    let audio;
    let volume;
    const garden = () => gardens[current];
    const biome = () => biomes[current];
    const stage = () => stages[garden().stage];
    const lastStage = () => garden().stage === stages.length - 1;
    const earnedCount = () => biomeIds.filter((id) => gardens[id].earned).length;
    function requiredPiece(index, id = current, level = garden().stage) {
      const clue = stages[level].pattern[index];
      return clue == null ? null : biomes[id].materials[clue];
    }

    function restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (!saved || !saved.gardens) return;
        for (const id of biomeIds) {
          const item = saved.gardens[id];
          if (!item) continue;
          const level = Number.isInteger(item.stage) && stages[item.stage] ? item.stage : 0;
          const validPath = (path) => Array.isArray(path) && path.length === stages[level].pattern.length &&
            path.every((piece, index) => piece === null || (Object.hasOwn(pieces, piece) &&
              (!requiredPiece(index, id, level) || requiredPiece(index, id, level) === piece)));
          gardens[id].earned = item.earned === true;
          gardens[id].fed = item.fed === true;
          if (!validPath(item.path)) continue;
          Object.assign(gardens[id], { stage: level, path: item.path, cleared: item.cleared === true && item.path.every(Boolean), tutorialSeen: item.tutorialSeen === true });
          if (level < stages.length - 1 && item.path.every(Boolean) &&
              (gardens[id].cleared || (item.bridge && typeof item.bridge === 'object' && !Array.isArray(item.bridge)))) {
            // Older saves can end at the far bank before the next stage has started.
            gardens[id].bridge = window.QuintalPonte.restore(level, item.bridge);
            gardens[id].cleared = false;
          }
          if (level === stages.length - 1 && item.path.every(Boolean)) {
            const state = gardens[id];
            const ending = item.ending;
            if (ending && ['field', 'eating', 'shelter', 'safe'].includes(ending.phase)) {
              const blocks = window.QuintalAbrigo.restore(ending).blocks;
              const complete = ending.phase === 'safe' && window.QuintalAbrigo.complete({ blocks });
              const phase = ending.phase === 'safe' && !complete ? 'shelter' : ending.phase;
              state.ending = { phase, blocks: ['shelter', 'safe'].includes(phase) ? blocks : [] };
              state.cleared = complete;
            } else if (state.cleared) {
              // An adventure completed before the shelter update resumes after its meal.
              state.ending = { phase: 'shelter', blocks: [] };
              state.cleared = false;
            }
          }
          if (Array.isArray(item.history)) gardens[id].history = item.history.filter(validPath).slice(-24);
        }
        if (biomeIds.includes(saved.current)) current = saved.current;
      } catch {
        // The same game is available when browser storage is disabled.
      }
    }
    function save() {
      try { localStorage.setItem(storageKey, JSON.stringify({ current, gardens })); }
      catch { /* All play remains available for the current session. */ }
    }
    function say(message) {
      status.textContent = message;
    }
    function startHint() {
      const path = garden().path;
      if (path.every(Boolean)) return 'Caminho pronto! Ande com ' + biome().animal + ' para a direita até a beira.';
      return stage().hint;
    }

    // Short synthesized sounds accompany actions that also have visible and spoken feedback.
    function note(frequency, length, delay = 0, wave = 'sine', endFrequency = frequency) {
      if (!sound || !audio || audio.state !== 'running' || document.hidden) return;
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator();
      const level = audio.createGain();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + length);
      level.gain.setValueAtTime(0.001, start);
      level.gain.exponentialRampToValueAtTime(0.14, start + 0.014);
      level.gain.exponentialRampToValueAtTime(0.001, start + length);
      oscillator.connect(level);
      level.connect(volume);
      oscillator.onended = () => { oscillator.disconnect(); level.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + length);
    }
    function pieceSound(type) {
      if (type === 'tronco') note(160, 0.18, 0, 'triangle', 92);
      if (type === 'pedra') { note(460, 0.085); note(670, 0.095, 0.11); }
      if (type === 'folhas') { note(760, 0.075, 0, 'triangle', 430); note(625, 0.08, 0.09, 'triangle', 340); }
    }
    function drawSound() {
      soundButton.setAttribute('aria-pressed', String(sound));
      soundButton.title = sound ? 'Desligar música e efeitos' : 'Ligar música e efeitos';
    }
    function syncMusic() {
      if (!sound || gameScreen.hidden || document.hidden || document.querySelector('dialog[open]:not(#drag-tutorial)')) {
        music.pause();
        return;
      }
      const src = 'assets/audio/' + current + '.mp3';
      if (music.getAttribute('src') !== src || music.error) music.src = src;
      if (!music.paused) return;
      music.play().catch(error => {
        // Pausing or switching tracks can interrupt an in-flight play request.
        if (error.name !== 'AbortError' && sound && !gameScreen.hidden && music.getAttribute('src') === src) {
          say('A música não pôde tocar. Use o botão Som para tentar de novo.');
        }
      });
    }
    function toggleSound() {
      sound = !sound;
      drawSound();
      // Start playback inside the button gesture, before awaiting the effects context.
      syncMusic();
      if (!sound) {
        if (volume) volume.gain.setTargetAtTime(0, audio.currentTime, 0.01);
        return;
      }
      enableEffects().then(() => note(440, 0.12));
    }
    async function enableEffects() {
      try {
        if (!audio) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) return;
          audio = new Audio();
          volume = audio.createGain();
          volume.connect(audio.destination);
        }
        await audio.resume();
        if (sound) volume.gain.setTargetAtTime(0.6, audio.currentTime, 0.01);
      } catch {
        if (sound) say('Os efeitos sonoros estão indisponíveis. As reações dos bichos também aparecem por escrito.');
      }
    }

    function drawCollection() {
      get('stamp-count').textContent = earnedCount() + ' de 3';
      for (const card of postcards) {
        const id = card.dataset.postcard;
        const earned = gardens[id].earned;
        card.querySelector('.postcard-state').textContent = earned ? 'Carimbo conquistado' :
          gardens[id].ending?.phase === 'shelter' ? 'Falta chegar ao abrigo' : 'A descobrir';
        card.classList.toggle('earned', earned);
        const stamp = card.querySelector('.biome-stamp');
        stamp.removeAttribute('aria-hidden');
        stamp.setAttribute('role','img');
        stamp.setAttribute('aria-label','Carimbo ' + biomes[id].stamp);
        art.stamp(stamp, id, earned);
      }
    }
    function buildBoard() {
      positions = stage().positions;
      const count = stage().pattern.length;
      board.style.setProperty('--slot-count', count);
      board.style.setProperty('--slot-gap', (positions[2] - positions[1]) + '%');
      board.dataset.slotCount = String(count);
      stageGoal.hidden = true;
      slotButtons = stage().pattern.map((_, index) => {
        const button = get('slot-template').content.firstElementChild.cloneNode(true);
        button.dataset.slot = String(index);
        button.style.left = positions[index + 1] + '%';
        button.querySelector('.slot-num').textContent = index + 1;
        const required = requiredPiece(index);
        if (required) art.piece(button.querySelector('.slot-requirement canvas'), required);
        return button;
      });
      get('slots').replaceChildren(...slotButtons);
      routeStops = positions.slice(1).map((_, index) => {
        const stop = document.createElement('li');
        const icon = document.createElement(index === count ? 'span' : 'canvas');
        if (index === count) icon.textContent = '→';
        icon.setAttribute('aria-hidden','true');
        stop.append(icon);
        return stop;
      });
      document.querySelector('.route-strip').replaceChildren(...routeStops);
    }
    // Points on the local 520 × 292 maps. Two segments correspond to each stage.
    const mapRoutes = {
      pantanal: [[204,218], [201,189], [222,163], [247,147], [236,115], [256,91], [264,62]],
      cerrado: [[201,211], [212,192], [226,164], [260,150], [274,115], [272,91], [303,51]],
      amazonia: [[95,170], [126,151], [162,129], [202,136], [239,150], [271,124], [311,103]]
    };
    function drawMap() {
      const state = garden();
      const data = biome();
      const route = mapRoutes[current];
      const bounds = board.getBoundingClientRect();
      const body = actor.getBoundingClientRect();
      const x = (body.left + body.width / 2 - bounds.left) * 100 / bounds.width;
      const endX = 100 - actor.offsetWidth * 50 / bounds.width;
      const startX = bridge ? 16 : positions[0];
      const traveled = Math.max(0, Math.min(1, (x - startX) / (endX - startX)));
      // In the first two stages the second half of the map segment follows the bridge.
      const progress = state.ending || state.cleared ? 1 : lastStage() ? traveled : ((bridge ? 1 : 0) + traveled) / 2;
      const start = state.stage * 2;
      const segment = start + (progress < .5 ? 0 : 1);
      const fraction = progress * 2 - (segment - start);
      const [ax, ay] = route[segment];
      const [bx, by] = route[segment + 1];
      const here = [ax + (bx - ax) * fraction, ay + (by - ay) * fraction];
      const marker = get('map-animal');
      characters.pose(marker, data.kind);
      marker.style.left = here[0] / 520 * 100 + '%';
      marker.style.top = here[1] / 292 * 100 + '%';
      get('map-region').src = 'assets/mapas/' + current + '.svg';
      const ctx = get('map-trail').getContext('2d');
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, 520, 292);
      ctx.lineJoin = ctx.lineCap = 'round';
      function line(points, color, width, dash = []) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (const point of points.slice(1)) ctx.lineTo(...point);
        ctx.stroke();
      }
      line(route, '#fff4d8', 6);
      line(route, '#495847', 2.5, [2, 5]);
      line([...route.slice(0, segment + 1), here], '#314f3a', 3);
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < stages.length; i++) {
        const [x, y] = route[i * 2];
        ctx.fillStyle = i === state.stage ? '#ffce58' : '#fff4d8';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#304638';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#22382e';
        ctx.fillText(String(i + 1), x, y + 1);
      }
      const location = get('stage-count').textContent + ' · ' + get('mission-title').textContent;
      const step = trip?.step || 0;
      const position = inClearing() ? (state.cleared ? 'está em segurança no abrigo.' : 'está na clareira.') :
        bridge ? (bridge.ready ? 'está atravessando a ponte.' : 'está construindo a ponte.') : trip?.flight ? 'está no meio de um pulo.' : step === 0 ? 'está na margem de partida.' :
        step > slotButtons.length ? 'está na margem de chegada.' : 'está na travessia, junto à peça ' + step + '.';
      get('map-heading').textContent = 'Meu percurso · ' + data.name;
      get('map-location').textContent = location;
      get('map-position').textContent = data.animal + ' ' + position;
      get('map-sheet').setAttribute('aria-label', 'Mapa do bioma ' + data.name + ' com três fases. ' + location + '. ' + data.animal + ' ' + position);
    }
    function setKeyboardTool(id) {
      if (keyboardTool === id) return;
      keyboardTool = id;
      for (const button of toolButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.tool === id));
      }
    }
    function drawPieces() {
      for (const button of slotButtons) {
        const index = Number(button.dataset.slot);
        const type = garden().path[index];
        const canvas = button.querySelector('.placed-piece');
        const required = requiredPiece(index);
        button.querySelector('.slot-requirement').hidden = !required || Boolean(type);
        button.classList.toggle('filled', Boolean(type));
        if (canvas) {
          canvas.hidden = !type;
          if (type) art.piece(canvas, type);
        }
        const condition = type ? pieces[type].name : 'vazio';
        const clue = required ? ' Pede ' + pieces[required].name.toLowerCase() + '.' : ' Aceita qualquer peça.';
        button.setAttribute('aria-label', 'Espaço ' + (index + 1) + ', ' + condition + '.' + clue);
      }
      get('undo').setAttribute('aria-disabled', String(garden().history.length === 0));
      drawProgress();
    }
    function drawProgress() {
      const playing = Boolean(trip);
      const count = playing ? trip.step : garden().path.filter(Boolean).length;
      const total = playing ? positions.length - 1 : slotButtons.length;
      get('progress-label').textContent = count + ' / ' + total + (playing ? ' saltos' : ' peças');
    }
    const sky = get('sky');
    const skyContext = sky.getContext('2d');
    const scenery = window.QuintalCenarios.create(drawLandscape);
    const ambience = get('ambience');
    let ambienceScale = 1;
    let ambienceSeconds = 0;
    let ambienceTimer = 0;
    let lastAmbienceTick = 0;
    function paintAmbience() {
      const seconds = motion.matches ? 0 : ambienceSeconds;
      if (inClearing() && ['shelter', 'sheltered', 'won'].includes(board.dataset.phase)) {
        window.QuintalClima.draw(weatherCanvas, current, seconds, motion.matches);
        return;
      }
      if (!bridge && !inClearing()) {
        if (board.hasAttribute('data-illustrated')) scenery.paintSky(skyContext, seconds);
        else art.playSky(skyContext, current, sky.width, sky.height, seconds);
      }
      window.QuintalAmbiente.draw(ambience, current, seconds, motion.matches, garden().stage, ambienceScale, Boolean(bridge) || inClearing(), scenery.bankEdge);
    }
    function tickAmbience() {
      const now = performance.now();
      const seconds = Math.min(now - lastAmbienceTick, 150) / 1000;
      lastAmbienceTick = now;
      if (!motion.matches) {
        ambienceSeconds += seconds;
        paintAmbience();
        tickIdle(now);
      }
      if (mudTrail.active) mudTrail.tick(seconds);
      if (discoverySeconds !== null) tickDiscovery(seconds);
      if (motion.matches && discoverySeconds === null && !mudTrail.active) syncAmbience();
    }
    function syncAmbience() {
      const active = !gameScreen.hidden && !document.hidden && !document.querySelector('dialog[open]') &&
        (!motion.matches || discoverySeconds !== null || mudTrail.active);
      if (active && !ambienceTimer) {
        lastAmbienceTick = performance.now();
        ambienceTimer = window.setInterval(tickAmbience, 50);
      } else if (!active && ambienceTimer) {
        clearInterval(ambienceTimer);
        ambienceTimer = 0;
        stopIdle();
      }
    }
    function drawLandscape() {
      if (gameScreen.hidden || board.dataset.phase === 'fall' || !board.clientWidth || !board.clientHeight) return;
      const scene = get('scene'), width = board.clientWidth, height = board.clientHeight;
      const illustrated = inClearing() || scenery.draw(scene, current, garden().stage, Boolean(bridge), width, height);
      board.toggleAttribute('data-illustrated', illustrated);
      if (inClearing()) {
        const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / width, 1000 / height);
        weatherCanvas.width = Math.max(1, Math.round(width * scale));
        weatherCanvas.height = Math.max(1, Math.round(height * scale));
      } else if (bridge) {
        if (!illustrated) window.QuintalPonteCenario.draw(scene, current, garden().stage, width, height);
        updateControlVisibility();
      } else {
        if (!illustrated) art.playScene(scene, current, width, height, garden().stage, false);
        sky.width = scene.width;
        sky.height = illustrated ? Math.ceil(scene.height * .35) : scene.height;
        placeDiscovery();
      }
      // Weather, birds and aquatic visitors retain their original sprite scale.
      const pixel = Math.max(1.5, width / 576, height / 400);
      ambienceScale = Math.min(3, Math.max(1, Math.ceil(pixel * (window.devicePixelRatio || 1))));
      ambience.width = Math.max(1, Math.round(width / pixel)) * ambienceScale;
      ambience.height = Math.max(1, Math.round(height / pixel)) * ambienceScale;
      paintAmbience();
      syncAmbience();
      keepActorInBounds();
    }
    const sceneObserver = new ResizeObserver(drawLandscape);
    sceneObserver.observe(board);
    function setBiomeText() {
      stopIdle();
      const data = biome();
      get('biome-name').textContent = data.name;
      get('biome-chip').src = 'assets/selecao/' + current + '-insignia.png';
      const level = garden().stage;
      get('mission-title').textContent = data.landmarks[level];
      get('mission-copy').textContent = level === 0 ? data.copy : stage().hint;
      const landscape = {
        pantanal: 'Cacá está na margem de um rio do Pantanal. Um tuiuiú sobrevoa a água. De vez em quando, um jacaré-do-pantanal põe os olhos para fora.',
        cerrado: 'Lupi está na margem de um lago no Cerrado. Grãos de areia passam pela terra e um carcará plana no céu. Às vezes, um lambari salta no lago.',
        amazonia: 'Tuca está na beira de um igarapé da Amazônia. Folhas caem das copas enquanto uma arara-canindé sobrevoa a mata. Um boto-cor-de-rosa vem à superfície para respirar.'
      };
      const bank = level === 1 ? 'de chegada' : 'de partida';
      get('landscape-description').textContent = landscape[current] + ' Na margem ' + bank + ' há ' + data.landmark + ' para explorar. O caminho passa por ' + slotButtons.length + ' espaços até a outra margem.' +
        (lastStage() ? ' Depois da margem direita há uma clareira com o lanche.' : ' Na ponta direita começa a construção da ponte.');
      if (lastStage()) clearingArt.src = 'assets/cenarios/' + current + '-clareira.webp';
      get('mission-number').textContent = (level + 1) + ' de ' + stages.length;
      get('stage-count').textContent = 'Fase ' + get('mission-number').textContent;
      board.dataset.stage = level + 1;
      get('board').dataset.biome = current;
      stridePhase = 0;
      currentPose = -1;
      facing = 'side';
      drawnFacing = 'side';
      characters.pose(animalCanvas, data.kind);
    }
    function clearReaction() {
      actor.classList.remove('roll', 'hop', 'rustle', 'airborne');
      for (const slot of slotButtons) slot.classList.remove('respond-roll', 'respond-hop', 'respond-rustle');
      get('reaction').hidden = true;
    }
    function moveActor(x, y = crossingY) {
      actorX = x;
      actorY = y;
      actor.style.left = x + '%';
      actor.style.top = y + '%';
      bankSpot.classList.toggle('in-front', current !== 'pantanal' && y <= spotY);
      shelter?.updateDepth(y);
      updateControlVisibility();
    }
    function updateControlVisibility() {
      if (gameScreen.hidden) return;
      const animal = actor.getBoundingClientRect();
      for (const control of lowerControls) {
        const box = control.getBoundingClientRect();
        const overlaps = animal.left < box.right && animal.right > box.left &&
          animal.top < box.bottom && animal.bottom > box.top;
        control.classList.toggle('overlaps-animal', overlaps);
      }
    }
    function paintDiscoveryEffects() {
      window.QuintalDescobertas.effects(bankEffects, current, discoverySeconds, motion.matches);
    }
    function placeDiscovery() {
      const width = board.clientWidth;
      const body = actor.offsetWidth;
      const right = garden().stage === 1;
      // The inventory sits above the walk pad in portrait; keep the starting-bank find above it.
      const portrait = board.clientHeight > width;
      const hasPlant = current !== 'pantanal';
      if (hasPlant) spotY = portrait || right ? 65 : 78;
      else if (portrait) spotY = crossingY;
      else if (right) spotY = 50;
      else if (board.clientHeight < 420) spotY = garden().stage === 2 ? 54 : 52;
      else spotY = 73;
      const edge = scenery.bankEdge(spotY, right, garden().stage, current) * width / 100;
      const landWidth = right ? width - edge : edge;
      const artWidth = hasPlant ? Math.min(body, landWidth * .85) : Math.min(body * 1.35, landWidth * 1.55);
      if (hasPlant) {
        // The plants grow along the outer edge of the meadow, away from the jump lane.
        const inset = Math.min(body * .48, landWidth * .32);
        spotX = (right ? width - inset : inset) * 100 / width;
      } else {
        // Put the wet center halfway between the two limits of Cacá's walking area.
        const outerLimit = right ? width - body * .5 : body * .5;
        const riverLimit = edge + (right ? 1 : -1) * body * .275;
        spotX = (outerLimit + riverLimit) * 50 / width;
      }
      bankSpot.classList.toggle('in-front', hasPlant && actorY <= spotY);
      board.style.setProperty('--spot-width', artWidth + 'px');
      board.style.setProperty('--spot-x', spotX + '%');
      board.style.setProperty('--spot-y', spotY + '%');
      window.QuintalDescobertas.draw(bankSpot, current);
      paintDiscoveryEffects();
    }
    function endDiscoveryPose() {
      if (!actor.dataset.discovery) return;
      delete actor.dataset.discovery;
      animalCanvas.style.transform = '';
      currentPose = -2;
      showPose(-1);
    }
    function tickDiscovery(seconds) {
      discoverySeconds += seconds;
      if (actor.dataset.discovery) {
        const sniff = current === 'cerrado';
        const progress = discoverySeconds / (sniff ? 1.15 : .48);
        if (progress >= 1) {
          endDiscoveryPose();
          checkBank(heldDirection().x);
          resumeWalking();
        } else if (sniff) {
          characters.sniff(animalCanvas, motion.matches ? .45 : progress);
        } else {
          const reach = motion.matches ? .7 : Math.sin(Math.PI * progress);
          animalCanvas.style.transform = 'translate(' + (5 * reach) + '%, ' + (2 * reach) + '%) rotate(' + (3 * reach) + 'deg)';
        }
      }
      if (discoverySeconds >= 2.4) discoverySeconds = null;
      if (!motion.matches || seconds === 0 || discoverySeconds === null) paintDiscoveryEffects();
    }
    function exploreBank(dx, dy) {
      const right = garden().stage === 1;
      if (!onBank() || right !== (board.dataset.phase === 'exit')) return;
      const width = board.clientWidth, height = board.clientHeight, body = actor.offsetWidth;
      const mud = current === 'pantanal';
      const faceLeft = !mud && !right;
      const distanceX = (actorX - spotX) * width / 100 + (mud ? 0 : body * .32 * (faceLeft ? -1 : 1));
      const distanceY = (actorY - spotY) * height / 100;
      const radiusX = bankSpot.offsetWidth * .26;
      const radiusY = Math.max(9, Math.min(height * .043, body * .18));
      const distance = Math.hypot(distanceX / radiusX, distanceY / radiusY);
      if (distance > 1.45) insideSpot = false;
      const approaching = mud || !dx || (faceLeft ? dx < 0 : dx > 0);
      if (!insideSpot && distance <= 1 && approaching && discoverySeconds === null) {
        insideSpot = true;
        discoverySeconds = 0;
        if (mud) {
          mudTrail.muddy();
        } else {
          stopIdle();
          facing = 'side';
          actor.classList.toggle('facing-left', faceLeft);
          if (trip) drawRoute();
          showPose(-1);
          actor.dataset.discovery = current === 'cerrado' ? 'sniff' : 'nudge';
        }
        tickDiscovery(0);
        say(biome().discovery);
        syncAmbience();
      }
      if (mud) {
        mudTrail.step(actorX, actorY, dx, dy, width, height, body);
        if (mudTrail.active && !ambienceTimer) syncAmbience();
      }
    }
    function canWalk(allowDuringDiscovery = false) {
      return !gameScreen.hidden && !document.hidden && !document.querySelector('dialog[open]') &&
        (allowDuringDiscovery || !actor.dataset.discovery) && !actor.classList.contains('airborne') &&
        ['build', 'play', 'exit', 'bridge', 'field', 'shelter'].includes(board.dataset.phase);
    }
    function onBank() {
      if (inClearing()) return true;
      if (bridge) return false;
      const step = trip?.step || 0;
      return step === 0 || step === positions.length - 1;
    }
    function updateWalkPad() {
      for (const [button, direction] of walkButtons) {
        if (direction.y) button.setAttribute('aria-disabled', String(!onBank()));
      }
    }
    function openBridge() {
      const state = garden();
      scenery.preload(current, false);
      const layer = get('bridge-grid');
      const tools = get('bridge-tools');
      layer.hidden = false;
      tools.hidden = false;
      board.dataset.phase = 'bridge';
      board.setAttribute('aria-describedby', 'landscape-description');
      document.querySelector('.build-controls').hidden = true;
      bridge = window.QuintalPonte.create({
        stage: state.stage, saved: state.bridge, layer, tools, say,
        onChange(snapshot) {
          state.bridge = snapshot;
          save();
          stageHint.textContent = '';
          note(165, .1, 0, 'triangle', 95);
          if (bridge.ready) focusMovement(get('walk-right'));
          resumeWalking();
        }
      });
      state.bridge = bridge.snapshot();
      const number = state.stage + 1;
      const hint = bridge.ready ? 'Ponte pronta! Ande para a direita até o outro lado.' :
        number === 1 ? 'Um precipício! Arraste as tábuas até o encaixe junto à beira esquerda.' :
        'Olhe as duas bases de rocha! Encaixe os pilares de pedra e ligue as margens com tábuas.';
      get('mission-title').textContent = bridgeNames[current][state.stage];
      get('stage-count').textContent = 'Fase ' + number + ' → ' + (number + 1);
      get('mission-number').textContent = number + ' concluída · Ponte ' + number + ' de 2';
      get('mission-copy').textContent = hint;
      get('landscape-description').textContent = biome().animal + ' está diante de um precipício. ' + hint +
        ' Escolha um bloco e um encaixe. Ande com as setas para atravessar.';
      stageHint.textContent = hint;
      moveActor(16);
      updateWalkPad();
    }
    function walkBounds(y) {
      const width = board.clientWidth;
      const halfBody = actor.offsetWidth * 50 / width;
      if (inClearing()) return [halfBody, 100 - halfBody];
      if (bridge) return [halfBody, bridge.ready ? 100 - halfBody : bridge.deckEnd - halfBody * .45];
      const step = trip?.step || 0;
      // Keep the paws on grass, allowing the head or tail to extend over the edge.
      if (step === 0 || step === positions.length - 1) {
        const right = step !== 0;
        const pawMargin = halfBody * (current === 'amazonia' ? .40 : .55);
        const edge = scenery.bankEdge(y, right, garden().stage, current) + (right ? pawMargin : -pawMargin);
        let outer = right ? 100 - halfBody : halfBody;
        if (current !== 'pantanal' && (garden().stage === 1) === right && spotX) {
          // Only the small patch of soil around the stem is occupied.
          const depth = (y - spotY) * board.clientHeight / 100 / (actor.offsetWidth * .10);
          if (Math.abs(depth) < 1) {
            const span = halfBody * .56 * Math.sqrt(1 - depth * depth);
            // On narrow banks keep at least half of the walking strip open beside the plant.
            const middle = (outer + edge) / 2;
            outer = right ? Math.min(outer, Math.max(middle, spotX - span))
                          : Math.max(outer, Math.min(middle, spotX + span));
          }
        }
        return right ? [edge, outer] : [outer, edge];
      }

      const platform = slotButtons[step - 1].querySelector('.placed-piece');
      const drawnWidth = Math.min(platform.clientWidth, platform.clientHeight * platform.width / platform.height);
      const platformWidth = drawnWidth * 100 / width;
      const room = Math.max(platformWidth * .18, platformWidth * .44 - halfBody * .3);
      return [positions[step] - room, positions[step] + room];
    }
    function lowestFootPosition() {
      return 100 - (actor.offsetHeight * .14 + 2) * 100 / board.clientHeight;
    }
    function rootFloor(x) {
      const bodyRadius = actor.offsetWidth * 45 / board.clientWidth;
      const clearance = (actor.offsetHeight * .84 + 4) * 100 / board.clientHeight;
      return scenery.rootFloor(x, bodyRadius, clearance, inClearing() ? clearingArt : null);
    }
    function keepPawsOnGrass(x, y) {
      if (current === 'amazonia' && onBank()) {
        const floor = rootFloor(x);
        if (y < floor) {
          y = floor;
          const [left, right] = walkBounds(y);
          x = Math.max(left, Math.min(right, x));
        }
      }
      return [x, y];
    }
    function heldDirection() {
      let x = 0, y = 0;
      for (const dir of walkInputs.values()) {
        if (dir.x) x = dir.x;
        if (dir.y) y = dir.y;
      }
      return { x, y };
    }
    function showPose(frame, blink = false) {
      if (actor.dataset.discovery || actor.classList.contains('airborne') || ['eating', 'sheltered', 'won'].includes(board.dataset.phase)) return;
      if (frame === currentPose && facing === drawnFacing && blink === eyesClosed) return;
      currentPose = frame;
      drawnFacing = facing;
      eyesClosed = blink;
      characters.pose(animalCanvas, biome().kind, frame, facing, blink);
    }
    function drawJournalAnimals() {
      for (const canvas of document.querySelectorAll('canvas[data-avatar]')) characters.pose(canvas, canvas.dataset.avatar);
    }
    function refreshPaintedAnimals() {
      if (gameScreen.hidden) return;
      const kind = biome().kind;
      // An image can finish loading during a jump, a pause, or after switching animals.
      // Redraw the current state without advancing its clock.
      if (board.dataset.phase === 'eating') {
        characters.feeding(animalCanvas, current, crossingClock?.feedingProgress ?? 1);
      } else if (board.dataset.phase === 'won' || board.dataset.phase === 'sheltered') {
        characters.pose(animalCanvas, kind, -1, 'side', true);
      } else if (actor.classList.contains('airborne')) characters.jump(animalCanvas, kind);
      else if (actor.dataset.discovery === 'sniff') characters.sniff(animalCanvas, motion.matches ? .45 : discoverySeconds / 1.15);
      else characters.pose(animalCanvas, kind, currentPose, facing, eyesClosed);
      if (tutorial.open) drawDemoAnimal();
      if (get('journal-dialog').open) drawJournalAnimals();
      if (get('map-dialog').open) characters.pose(get('map-animal'), kind);
      if (get('food-dialog').open) drawRewardMeal();
    }
    function tickIdle(now) {
      if (actor.dataset.discovery || currentPose >= 0 || actor.classList.contains('airborne') || ['fall', 'eating', 'sheltered', 'won'].includes(board.dataset.phase)) return;
      if (nextBlinkChange && now < nextBlinkChange) return;
      actor.classList.add('resting');
      const blink = nextBlinkChange !== 0 && !eyesClosed && facing !== 'back';
      showPose(-1, blink);
      nextBlinkChange = now + (blink ? 140 : 2500 + Math.random() * 2600);
    }
    function stopIdle() {
      if (!nextBlinkChange) return;
      nextBlinkChange = 0;
      actor.classList.remove('resting');
      if (eyesClosed) showPose(-1);
    }
    function takeStride(direction, seconds) {
      const dy = onBank() ? direction.y : 0;
      const speed = Math.max(140, Math.min(430, actor.offsetWidth * 2.2));
      const distance = speed * seconds / (direction.x && dy ? Math.SQRT2 : 1);
      const [left, right] = walkBounds(actorY);
      const target = actorX + direction.x * distance * 100 / board.clientWidth;
      let x = Math.max(left, Math.min(right, target));
      if (bridge && !bridge.ready && direction.x > 0 && target >= right) {
        const prompt = 'O piso acaba aqui. Encaixe outro bloco para continuar!';
        if (status.textContent !== prompt) say(prompt);
      }
      let y = actorY;
      if (dy) {
        let nextY = Math.min(lowestFootPosition(), actorY + dy * distance * 100 / board.clientHeight);
        if (inClearing()) nextY = Math.max(current === 'amazonia' ? 49 : 46, nextY);
        const [near, far] = walkBounds(nextY);
        if (current === 'amazonia' && !inClearing() && !direction.x && near <= far) {
          // Follow a bend in the bank when a short sideways step keeps both feet on land.
          const alongBank = Math.max(near, Math.min(far, x));
          if (Math.abs(alongBank - x) * board.clientWidth / 100 <= distance && nextY >= rootFloor(alongBank)) x = alongBank;
        }
        if (x >= near && x <= far) y = nextY;
        else {
          // Land on the contour even when a vertical stride would step past a sloping bank.
          let outside = nextY;
          for (let i = 0; i < 9; i++) {
            const middle = (y + outside) / 2;
            const [minX, maxX] = walkBounds(middle);
            if (x >= minX && x <= maxX) y = middle;
            else outside = middle;
          }
        }
      }
      [x,y] = keepPawsOnGrass(x, y);
      if (shelter) [x,y] = shelter.limitStride(actorX, actorY, x, y);
      const previousFacing = jumpDirection();
      const dx = (x - actorX) * board.clientWidth / 100;
      const deltaY = (y - actorY) * board.clientHeight / 100;
      poseForStride(direction, dx, deltaY);
      if (trip && previousFacing !== jumpDirection()) drawRoute();
      if (!dx && !deltaY) {
        // The nose may already touch the foliage when the feet reach the waterline.
        if (current !== 'pantanal' && !inClearing() && direction.x) exploreBank(direction.x, 0);
        checkBank(direction.x);
        return false;
      }
      if (stageHint.hasChildNodes()) stageHint.textContent = '';
      moveActor(x, y);
      if (!bridge && !inClearing()) exploreBank(dx, deltaY);
      checkBank(direction.x);
      return true;
    }
    function poseForStride(direction, dx, dy) {
      if (direction.x) {
        facing = 'side';
        actor.classList.toggle('facing-left', direction.x < 0);
      } else if (dy) {
        facing = dy < 0 ? 'back' : 'front';
        actor.classList.remove('facing-left');
      }
      if (!dx && !dy) {
        showPose(-1);
        return;
      }
      stopIdle();
      if (motion.matches) {
        showPose(-1);
      } else {
        // Use actual travel so a partial step at the shore advances only part of the cycle.
        const traveled = Math.hypot(dx, dy);
        const stride = actor.offsetWidth * strideLengths[biome().kind];
        stridePhase = (stridePhase + traveled / stride) % 1;
        showPose(Math.floor(stridePhase * framesPerCycle));
      }
    }
    function pauseWalking() {
      cancelAnimationFrame(walkFrame);
      walkFrame = 0;
      showPose(-1);
    }
    function stopWalking() {
      walkInputs.clear();
      pauseWalking();
    }
    function walkTick(now) {
      walkFrame = 0;
      if (!canWalk() || !walkInputs.size) { pauseWalking(); return; }
      const elapsed = Math.max(1, Math.min(now - previousFrame, 50));
      const moved = takeStride(heldDirection(), elapsed / 1000);
      previousFrame = now;
      if (moved && walkInputs.size) walkFrame = requestAnimationFrame(walkTick);
    }
    function resumeWalking() {
      if (walkFrame || !walkInputs.size || !canWalk()) return;
      previousFrame = performance.now();
      walkFrame = requestAnimationFrame(walkTick);
    }
    function holdWalk(source, direction) {
      if (!canWalk(true) || (direction.y && !onBank()) || walkInputs.has(source)) return;
      walkInputs.set(source, direction);
      // A held arrow resumes when the animal finishes sniffing or touching the leaves.
      if (actor.dataset.discovery) return;
      // A short press moves one small step even if it ends before the next frame.
      takeStride(heldDirection(), .055);
      resumeWalking();
    }
    function releaseWalk(source) {
      if (!walkInputs.delete(source)) return;
      if (walkInputs.size) resumeWalking();
      else pauseWalking();
    }
    function cancelTrip() {
      if (inClearing()) {
        shelter?.destroy();
        shelter = null;
        board.removeAttribute('data-clearing');
        get('shelter-grid').hidden = true;
        get('shelter-tools').hidden = true;
        stageGoal.hidden = true;
        board.setAttribute('aria-label', 'Cenário da travessia');
      }
      if (bridge) {
        bridge.destroy();
        bridge = null;
        get('bridge-grid').hidden = true;
        get('bridge-tools').hidden = true;
      }
      clearCrossingClock();
      endDiscoveryPose();
      discoverySeconds = null;
      insideSpot = false;
      mudTrail.reset();
      paintDiscoveryEffects();
      drag.cancelar();
      setKeyboardTool(null);
      facing = 'side';
      stopWalking();
      actor.classList.remove('facing-left');
      clearFlight();
      trip = null;
      updateWalkPad();
      clearReaction();
      moveActor(positions[0]);
      board.dataset.phase = 'build';
      get('mission-copy').textContent = garden().stage === 0 ? biome().copy : stage().hint;
      board.setAttribute('aria-describedby', 'landscape-description board-guide');
      get('mode-label').textContent = 'Montagem';
      document.querySelector('.build-controls').hidden = false;
      document.querySelector('.trip-controls').hidden = true;
      get('edit-path').hidden = true;
      jumpButton.hidden = true;
      jumpButton.removeAttribute('aria-disabled');
      for (const button of slotButtons) {
        button.disabled = false;
        button.classList.remove('next', 'landed');
      }
    }
    function clearPlaySelection() {
      if (gameScreen.hidden || document.querySelector('dialog[open]')) return;
      const selection = window.getSelection();
      if (selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(gameScreen)) {
        selection.removeAllRanges();
      }
    }
    document.addEventListener('selectionchange', clearPlaySelection);
    function enterStage(id) {
      clearPlaySelection();
      current = id;
      buildBoard();
      cancelTrip();
      ambienceSeconds = 0;
      lastAmbienceTick = performance.now();
      setBiomeText();
      drawPieces();
      drawCollection();
      status.textContent = '';
      if (garden().bridge) openBridge();
      else if (garden().ending) openClearing();
      else stageHint.textContent = 'Fase ' + (garden().stage + 1) + '. ' + startHint();
      drawLandscape();
      get('mission-title').focus({ preventScroll: true });
      save();
      checkCrossing();
      syncMusic();
    }
    function startAdventure(id) {
      enterStage(id);
      if (sound) enableEffects();
      if (garden().stage === 0 && !bridge) showDragTutorial();
    }
    function syncCoverMotion() {
      const visible = !coverScreen.hidden && !document.hidden;
      if (!visible || motion.matches || !coverRenderer) {
        clearInterval(coverTimer);
        coverTimer = 0;
        if (visible && motion.matches && coverRenderer) coverRenderer.frame(0);
        return;
      }
      if (coverTimer) return;
      let previous = performance.now();
      coverTimer = window.setInterval(() => {
        const now = performance.now();
        coverSeconds += (now - previous) / 1000;
        previous = now;
        coverRenderer.frame(coverSeconds);
      }, 1000 / 15);
    }
    function openCover() {
      cancelTrip();
      gameScreen.hidden = true;
      syncAmbience();
      syncMusic();
      titleScreen.hidden = true;
      coverScreen.hidden = false;
      syncCoverMotion();
      get('cover-start').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    function openSelection() {
      coverScreen.hidden = true;
      syncCoverMotion();
      coverSeconds = 0;
      titleScreen.hidden = false;
      const choice = titleScreen.querySelector('input[value="' + current + '"]');
      choice.checked = true;
      updatePlayLabel();
      choice.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    function updatePlayLabel() {
      const id = titleScreen.querySelector('.title-choice:checked').value;
      const state = gardens[id];
      if (!titleScreen.hidden) {
        if (state.ending && !state.cleared) clearingArt.src = 'assets/cenarios/' + id + '-clareira.webp';
        else scenery.preload(id, Boolean(state.bridge));
        characters.preload(biomes[id].kind);
      }
      let label = 'Jogar';
      if (state.bridge) label = 'Continuar · Ponte ' + (state.stage + 1);
      else if (state.cleared && state.stage === stages.length - 1) label = 'Jogar de novo';
      else if (state.ending) label = state.ending.phase === 'shelter' ? 'Continuar · Abrigo' : 'Continuar · Clareira';
      else if (state.stage || state.cleared) label = 'Continuar · Fase ' + (state.stage + (state.cleared ? 2 : 1));
      get('title-play-label').textContent = label;
    }
    function playSelectedBiome() {
      if (titleScreen.hidden) return;
      const choice = titleScreen.querySelector('.title-choice:checked');
      const state = gardens[choice.value];
      if (state.cleared) Object.assign(state, freshStage((state.stage + 1) % stages.length));
      else if (state.stage === 0 && !state.bridge) {
        state.path.fill(null);
        state.history = [];
      }
      titleScreen.hidden = true;
      gameScreen.hidden = false;
      startAdventure(choice.value);
      window.scrollTo(0, 0);
    }
    function chooseTool(id) {
      setKeyboardTool(id);
      const next = garden().path.findIndex((item, index) => !item && (!requiredPiece(index) || requiredPiece(index) === id));
      slotButtons[next < 0 ? 0 : next].focus();
      say(pieces[id].name + ' na mão. Escolha um número e confirme com Enter.');
    }
    function placePiece(index, type = keyboardTool) {
      if (board.dataset.phase !== 'build' || gameScreen.hidden) return;
      if (!type) {
        get('toolset').focus();
        say('Primeiro, use Tab para encontrar uma peça e Enter para pegá-la.');
        return;
      }
      const state = garden();
      const required = requiredPiece(index);
      if (required && type !== required) {
        const clue = slotButtons[index].querySelector('.slot-requirement');
        if (!motion.matches && !clue.hidden) {
          clue.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' },
            { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], {duration: 230});
        }
        say('Olhe a pista do espaço ' + (index + 1) + '. Ele pede ' + pieces[required].name.toLowerCase() + '.');
        return;
      }
      if (state.path[index] === type) {
        say('O espaço ' + (index + 1) + ' já tem ' + pieces[type].name.toLowerCase() + '.');
        return;
      }
      state.history.push([...state.path]);
      if (state.history.length > 24) state.history.shift();
      state.path[index] = type;
      save();
      drawPieces();
      pieceSound(type);
      const left = state.path.filter((part) => !part).length;
      const next = left === 0 ? startHint() : left === 1 ? 'Falta um espaço.' : 'Faltam ' + left + ' espaços.';
      say(pieces[type].name + ' no espaço ' + (index + 1) + '. ' + next);
      if (!left) checkCrossing();
    }
    function undo() {
      const state = garden();
      if (!state.history.length) { say('Coloque uma peça no caminho para poder desfazer.'); return; }
      const previous = state.history.pop();
      const index = previous.findIndex((item, pos) => item !== state.path[pos]);
      state.path = previous;
      save();
      drawPieces();
      const item = previous[index];
      say('Desfeito. O espaço ' + (index + 1) + (item ? ' voltou a ter ' + pieces[item].name.toLowerCase() : ' ficou vazio') + '.');
      checkCrossing();
    }

    function checkBank(horizontal) {
      if (inClearing()) {
        checkClearing();
        return;
      }
      if (bridge) {
        if (bridge.ready && (walkBounds(actorY)[1] - actorX) * board.clientWidth / 100 <= 2) {
          Object.assign(garden(), freshStage(garden().stage + 1));
          enterStage(current);
        }
        return;
      }
      if (board.dataset.phase !== 'exit') {
        checkCrossing();
        return;
      }
      const rightLimit = 100 - actor.offsetWidth * 50 / board.clientWidth;
      if (horizontal <= 0 || (rightLimit - actorX) * board.clientWidth / 100 > 2) return;
      if (lastStage()) garden().ending = { phase: 'field', blocks: [] };
      else garden().bridge = { deck: 0, piers: [] };
      enterStage(current);
    }
    function clearingHint(message) {
      stageHint.textContent = '';
      get('mission-copy').textContent = message;
      say(message);
    }
    function openClearing() {
      board.setAttribute('data-clearing', '');
      board.dataset.phase = 'field';
      board.setAttribute('aria-label', 'Clareira de ' + biome().animal);
      board.setAttribute('aria-describedby', 'landscape-description stage-hint');
      get('stage-count').textContent = 'Desafio final';
      get('mission-number').textContent = '3 concluída · Clareira';
      get('mission-title').textContent = 'A clareira de ' + biome().animal;
      get('landscape-description').textContent = biome().food + ' no centro de um campo aberto. Use as quatro setas para passear pela clareira.';
      document.querySelector('.build-controls').hidden = true;
      art.food(stageGoal.querySelector('.goal-food'), current);
      stageGoal.hidden = false;
      const fruitY = 50 + stageGoal.offsetHeight * 50 / board.clientHeight;
      const startX = current === 'amazonia' && rootFloor(15) > fruitY ? 32 : 15;
      moveActor(startX, fruitY);
      updateWalkPad();
      if (garden().ending.phase === 'shelter') {
        moveActor(48, fruitY);
        openShelter();
      } else if (garden().ending.phase === 'eating') {
        moveActor(50 - actor.offsetWidth * 29 / board.clientWidth, fruitY);
        collectFruit();
      } else {
        clearingHint(biome().food + '! Leve ' + biome().animal + ' até a fruta no meio da clareira.');
      }
    }
    function checkClearing() {
      if (board.dataset.phase === 'shelter' && shelter?.contains(actorX, actorY)) {
        takeShelter();
      } else if (board.dataset.phase === 'field') {
        const dx = (actorX - 50) * board.clientWidth / 100;
        const dy = (actorY - 50) * board.clientHeight / 100 - stageGoal.offsetHeight / 2;
        if (Math.abs(dx) > actor.offsetWidth * .31 + stageGoal.offsetWidth * .25 ||
            Math.abs(dy) > Math.max(stageGoal.offsetHeight * .55, actor.offsetHeight * .23)) return;
        moveActor(50 - actor.offsetWidth * 29 / board.clientWidth, 50 + stageGoal.offsetHeight * 50 / board.clientHeight);
        collectFruit();
      }
    }
    function collectFruit() {
      stopWalking();
      stopIdle();
      clearReaction();
      actor.classList.remove('facing-left');
      board.dataset.phase = 'eating';
      jumpButton.hidden = true;
      stageGoal.hidden = true;
      garden().ending.phase = 'eating';
      save();
      stageHint.textContent = '';
      get('mode-label').textContent = 'Lanche!';
      get('reaction').textContent = 'Nhac!';
      get('reaction').hidden = false;
      const message = biome().feast;
      get('mission-copy').textContent = message;
      get('trip-hint').textContent = message;
      if (document.activeElement.closest('.stage-controls')) get('mission-title').focus({ preventScroll: true });
      say(message);
      startFeedingClock();
    }
    function startFeedingClock() {
      // Give the last bite time to land before the weather changes.
      const duration = motion.matches ? reducedFeedingDuration : feedingDuration + 280;
      startCrossingClock(duration);
      drawFeeding(crossingClock, duration);
    }
    function drawFeeding(clock, remaining) {
      const reduced = clock.duration === reducedFeedingDuration;
      const frame = Math.floor((clock.duration - remaining) / feedingDuration * feedingFrames);
      const progress = reduced ? .62 : Math.min(1, frame / feedingFrames);
      if (progress === clock.feedingProgress) return;
      const bites = characters.feeding(animalCanvas, current, progress);
      if (!reduced && bites > (clock.bites ?? 0)) {
        note(215, .08, 0, 'triangle', 108);
      }
      clock.bites = bites;
      clock.feedingProgress = progress;
    }
    function openShelter() {
      clearCrossingClock();
      stopWalking();
      clearReaction();
      board.dataset.phase = 'shelter';
      stageGoal.hidden = true;
      garden().fed = true;
      const ending = garden().ending;
      ending.phase = 'shelter';
      const layer = get('shelter-grid'), tools = get('shelter-tools');
      layer.hidden = false;
      tools.hidden = false;
      const homeward = 'Abrigo pronto! Leve ' + biome().animal + ' até a frente e entre pela abertura.';
      shelter = window.QuintalAbrigo.create({
        layer, tools, biome: current, saved: ending, say,
        onChange(snapshot) {
          ending.blocks = snapshot.blocks;
          save();
          stageHint.textContent = '';
          note(175, .09, 0, 'triangle', 110);
          if (shelter.ready) {
            clearingHint(homeward);
            focusMovement(get('walk-right'));
            checkClearing();
          }
        }
      });
      shelter.updateDepth(actorY);
      ambienceSeconds = 0;
      currentPose = -2;
      facing = 'side';
      showPose(-1);
      get('mission-title').textContent = 'Um abrigo para ' + biome().animal;
      get('landscape-description').textContent = storms[current].change + ' O local para construir está à direita da clareira.';
      const hint = shelter.ready ? homeward : storms[current].change + ' Encaixe as bases, os apoios e o telhado para proteger ' + biome().animal + '.';
      clearingHint(hint);
      drawCollection();
      paintAmbience();
      syncAmbience();
      save();
    }
    function takeShelter() {
      stopWalking();
      stopIdle();
      clearReaction();
      board.dataset.phase = 'sheltered';
      moveActor(73, 66);
      actor.classList.remove('facing-left');
      characters.pose(animalCanvas, biome().kind, -1, 'side', true);
      garden().ending.phase = 'safe';
      Object.assign(garden(), { fed: true, earned: true, cleared: true });
      save();
      drawCollection();
      clearingHint(storms[current].safe);
      startCrossingClock(motion.matches ? 600 : 1550);
    }
    function drawRewardMeal() {
      const picture = get('food-dialog').querySelector('.reward-picture');
      const pose = document.createElement('canvas');
      const width = 140, height = 100;
      picture.width = (feedingFrames + 1) * width;
      picture.height = height;
      const ctx = picture.getContext('2d');
      for (let frame = 0; frame <= feedingFrames; frame++) {
        characters.feeding(pose, current, frame / feedingFrames);
        ctx.drawImage(pose, frame * width, 0, width, height);
      }
      picture.style.setProperty('--meal-steps', feedingFrames);
      // Keep a mid-bite pose visible after playback and with reduced motion.
      picture.style.setProperty('--bite-position', Math.round(feedingFrames / 4) / feedingFrames * 100 + '%');
    }
    function showFoodReward() {
      clearCrossingClock();
      board.dataset.phase = 'won';
      note(392, 0.14); note(523, 0.18, 0.15);
      get('food-heading').textContent = biome().animal + ' está em segurança!';
      get('food-copy').textContent = storms[current].safe + ' Você ganhou o carimbo ' + biome().of + '!';
      drawRewardMeal();
      openDialog('food-dialog');
      get('reward-home').focus();
    }
    function drawDemoAnimal() {
      characters.pose(tutorial.querySelector('.demo-standing'), biome().kind);
      characters.jump(tutorial.querySelector('.demo-bound'), biome().kind);
    }
    function checkCrossing() {
      if (board.dataset.phase !== 'build' || !canWalk() || !garden().path.every(Boolean) || !board.clientWidth) return;
      const shore = walkBounds(actorY)[1];
      if ((shore - actorX) * board.clientWidth / 100 > 2) return;
      startTrip();
      if (garden().stage !== 0 || garden().tutorialSeen) return;
      garden().tutorialSeen = true;
      save();
      tutorial.querySelector('.tutorial-landscape').src = window.QuintalCenarios.url(current);
      drawDemoAnimal();
      art.piece(tutorial.querySelector('.demo-piece'), garden().path[0]);
      openDialog('tutorial-dialog');
      get('start-trip').focus();
    }
    function destination(step) {
      const type = garden().path[step];
      return type ? pieces[type].name.toLowerCase() : 'outra margem';
    }
    function jumpDirection() {
      if (facing !== 'side') return 0;
      return actor.classList.contains('facing-left') ? -1 : 1;
    }
    function drawRoute() {
      const step = trip.step;
      const direction = jumpDirection();
      const target = direction ? step + direction : -1;
      jumpButton.setAttribute('aria-disabled', String(target < 0 || target >= positions.length));
      updateWalkPad();
      routeStops.forEach((stop, index) => {
        const next = index + 1 === target;
        const done = index < step;
        stop.classList.toggle('current', next);
        stop.classList.toggle('done', done);
        if (next) stop.setAttribute('aria-current', 'step');
        else stop.removeAttribute('aria-current');
        stop.setAttribute('aria-label', 'Salto ' + (index + 1) + ', ' + destination(index) + (next ? ', próximo' : done ? ', concluído' : ''));
        const button = slotButtons[index];
        if (button) {
          button.disabled = !next;
          button.classList.toggle('next', next);
          button.classList.toggle('landed', done);
          button.setAttribute('aria-label', (next ? 'Pular para ' : '') + 'peça ' + (index + 1) + ', ' + destination(index));
        }
      });
      drawProgress();
    }
    function startTrip() {
      clearReaction();
      if (!lastStage()) scenery.preload(current, true);
      facing = 'side';
      stopWalking();
      actor.classList.remove('facing-left');
      trip = { step: 0, target: 0, flight: null, supportLeft: garden().path.map(type => pieces[type].supportSeconds * 1000) };
      board.dataset.phase = 'play';
      get('mission-copy').textContent = biome().crossing;
      board.setAttribute('aria-describedby', 'route-caption trip-hint');
      get('mode-label').textContent = 'Travessia';
      document.querySelector('.build-controls').hidden = true;
      document.querySelector('.trip-controls').hidden = false;
      get('edit-path').hidden = false;
      jumpButton.hidden = false;
      get('trip-heading').textContent = 'Rota de ' + biome().animal;
      get('route-caption').textContent = garden().path.length + ' peças e um salto até a outra margem.';
      get('trip-hint').textContent = 'Vire o focinho para onde quer ir e pule nessa direção.';
      garden().path.forEach((type, index) => {
        art.piece(routeStops[index].querySelector('canvas'), type);
      });
      drawRoute();
      focusMovement(jumpButton);
      updateControlVisibility();
      say('Pule até a primeira peça!');
    }
    function clearFlight() {
      if (trip && trip.flight) {
        trip.flight.onfinish = null;
        trip.flight.cancel();
        trip.flight = null;
      }
      get('animal').style.animationPlayState = '';
    }
    function clearCrossingClock() {
      cancelAnimationFrame(clockFrame);
      clockFrame = 0;
      const slot = crossingClock?.slot;
      if (slot) {
        slot.classList.remove('support-timed', 'support-warning');
        slot.style.removeProperty('--support-left');
      }
      crossingClock = null;
      supportTime.hidden = true;
      board.removeAttribute('data-clock-paused');
    }
    function startCrossingClock(duration, slot = null, remaining = duration) {
      crossingClock = { slot, duration, remaining, deadline: null };
      if (slot) {
        slot.classList.add('support-timed');
        slot.style.setProperty('--support-left', String(remaining / duration));
        supportTime.textContent = Math.ceil(remaining / 1000) + ' s';
        supportTime.hidden = false;
      }
      syncCrossingClock();
    }
    function syncCrossingClock() {
      const clock = crossingClock;
      if (!clock) return;
      const paused = document.hidden || !!document.querySelector('dialog[open]');
      board.toggleAttribute('data-clock-paused', paused);
      if (paused && clock.deadline !== null) {
        clock.remaining = Math.max(0, clock.deadline - performance.now());
        clock.deadline = null;
        cancelAnimationFrame(clockFrame);
        clockFrame = 0;
      } else if (!paused && clock.deadline === null) {
        clock.deadline = performance.now() + clock.remaining;
        clockFrame = requestAnimationFrame(tickCrossingClock);
      }
    }
    function tickCrossingClock() {
      const clock = crossingClock;
      if (!clock || clock.deadline === null) return;
      const remaining = clock.deadline - performance.now();
      if (remaining <= 0) {
        if (board.dataset.phase === 'eating') openShelter();
        else if (board.dataset.phase === 'sheltered') showFoodReward();
        else if (clock.slot) fallFromPiece();
        else {
          enterStage(current);
          say(biome().animal + ' escorregou! Monte um novo caminho na fase 1.');
        }
        return;
      }
      if (board.dataset.phase === 'eating') drawFeeding(clock, remaining);
      if (clock.slot) {
        clock.slot.style.setProperty('--support-left', (remaining / clock.duration).toFixed(3));
        const label = Math.ceil(remaining / 1000) + ' s';
        if (supportTime.textContent !== label) supportTime.textContent = label;
        if (remaining <= 1800 && !clock.slot.classList.contains('support-warning')) {
          clock.slot.classList.add('support-warning');
          get('reaction').textContent = 'Pule!';
          const type = garden().path[Number(clock.slot.dataset.slot)];
          say(pieces[type].warning + ' Pule agora!');
        }
      }
      clockFrame = requestAnimationFrame(tickCrossingClock);
    }
    function fallFromPiece() {
      const slot = crossingClock.slot;
      clearCrossingClock();
      board.dataset.phase = 'fall';
      stopWalking();
      stopIdle();
      clearReaction();
      slot.classList.add('support-gone');
      jumpButton.hidden = true;
      get('edit-path').hidden = true;
      for (const button of slotButtons) {
        button.disabled = true;
        button.classList.remove('next');
      }
      get('reaction').textContent = 'Tchibum!';
      get('reaction').hidden = false;
      say(biome().animal + ' escorregou!');
      note(280, .24, 0, 'sine', 105);
      // Save the restart now, even if the page closes during the fall.
      Object.assign(garden(), freshStage(0), { tutorialSeen: true });
      save();
      startCrossingClock(720);
    }
    function land() {
      clearFlight();
      actor.classList.remove('airborne');
      currentPose = -2;
      showPose(-1);
      jumpButton.removeAttribute('aria-disabled');
      trip.step = trip.target;
      const type = garden().path[trip.step - 1];
      drawRoute();
      if (trip.step === 0) {
        focusMovement(jumpButton);
        say('De volta à margem de partida! Pule quando quiser atravessar.');
      } else if (!type) {
        board.dataset.phase = 'exit';
        get('edit-path').hidden = true;
        get('mode-label').textContent = 'Margem direita';
        const hint = lastStage() ? 'Você atravessou! Siga até o fim da margem direita para entrar na clareira.' : 'Você atravessou! Siga à direita para descobrir o que vem depois.';
        get('trip-hint').textContent = hint;
        get('mission-copy').textContent = hint;
        focusMovement(get('walk-right'));
        say(hint);
      } else {
        const piece = pieces[type];
        slotButtons[trip.step - 1].classList.add('respond-' + piece.motion);
        actor.classList.add(piece.motion);
        get('reaction').textContent = piece.sound;
        get('reaction').hidden = false;
        pieceSound(type);
        const remaining = trip.supportLeft[trip.step - 1];
        say(piece.sound + ' ' + piece.name + '! Pule em até ' + Math.ceil(remaining / 1000) + ' s.');
        startCrossingClock(piece.supportSeconds * 1000, slotButtons[trip.step - 1], remaining);
      }
      resumeWalking();
    }
    function jump() {
      if (!['play', 'exit'].includes(board.dataset.phase) || trip.flight || document.hidden || document.querySelector('dialog[open]')) return;
      const direction = jumpDirection();
      const target = trip.step + direction;
      if (!direction || target < 0 || target >= positions.length) return;
      endDiscoveryPose();
      if (crossingClock?.slot) {
        const remaining = crossingClock.deadline === null ? crossingClock.remaining : crossingClock.deadline - performance.now();
        if (remaining <= 0) {
          fallFromPiece();
          return;
        }
        trip.supportLeft[trip.step - 1] = remaining;
      }
      clearCrossingClock();
      if (board.dataset.phase === 'exit') {
        board.dataset.phase = 'play';
        jumpButton.hidden = false;
        get('edit-path').hidden = false;
        get('mode-label').textContent = 'Travessia';
        get('mission-copy').textContent = biome().crossing;
        get('trip-hint').textContent = 'Vire o focinho para onde quer ir e pule.';
      }
      stopIdle();
      facing = 'side';
      pauseWalking();
      clearReaction();
      actor.classList.add('airborne');
      characters.jump(animalCanvas, biome().kind);
      jumpButton.setAttribute('aria-disabled', 'true');
      stageHint.textContent = '';
      const start = { left: actorX + '%', top: actorY + '%' };
      trip.target = target;
      const bankLanding = target === 0 || target === positions.length - 1;
      const landingY = bankLanding && current === 'amazonia' ? Math.max(crossingY, rootFloor(positions[target])) : crossingY;
      moveActor(positions[target], landingY);
      note(270, 0.12, 0, 'sine', 490);
      if (motion.matches) {
        land();
        return;
      }
      trip.flight = actor.animate([start, { left: actorX + '%', top: actorY + '%' }], {
        duration: jumpDuration, easing: 'ease-in-out'
      });
      trip.flight.onfinish = syncFlight;
    }
    function syncFlight() {
      const flight = trip && trip.flight;
      if (!flight) return;
      if (document.hidden || document.querySelector('dialog[open]')) {
        flight.pause();
        get('animal').style.animationPlayState = 'paused';
      } else if (motion.matches || flight.playState === 'finished' || flight.currentTime >= jumpDuration) {
        land();
      } else if (flight.playState === 'paused') {
        get('animal').style.animationPlayState = '';
        flight.play();
      }
    }
    function syncSceneActivity() {
      syncFlight();
      syncCrossingClock();
      syncAmbience();
      checkCrossing();
      syncMusic();
    }
    const dialogChanges = new MutationObserver(syncSceneActivity);
    for (const dialog of document.querySelectorAll('dialog')) {
      dialogChanges.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    }
    document.addEventListener('visibilitychange', syncSceneActivity);
    document.addEventListener('visibilitychange', syncCoverMotion);

    function openDialog(id) {
      stopWalking();
      drag.cancelar();
      const dialog = get(id);
      if (id === 'journal-dialog') drawJournalAnimals();
      dialog.showModal();
    }
    function showDragTutorial() {
      for (const canvas of dragTutorial.querySelectorAll('[data-drag-piece]')) {
        art.piece(canvas, biome().materials[0]);
      }
      openDialog('drag-tutorial');
      get('try-drag').focus({ preventScroll: true });
    }
    get('review-drag').addEventListener('click', showDragTutorial);
    dragTutorial.addEventListener('close', () => {
      if (!gameScreen.hidden && board.dataset.phase === 'build' && !document.querySelector('dialog[open]') &&
          !document.activeElement.closest('.stage-controls, #slots')) {
        get('toolset').focus({ preventScroll: true });
      }
    });
    for (const dialog of document.querySelectorAll('dialog')) {
      for (const close of dialog.querySelectorAll('[data-close]')) close.addEventListener('click', () => dialog.close());
    }
    function closeMenus() {
      for (const dialog of [...document.querySelectorAll('dialog[open]')].reverse()) dialog.close();
    }
    function openPause() {
      openDialog('pause-dialog');
      get('resume').focus();
    }
    get('pause').addEventListener('click', openPause);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.repeat && !gameScreen.hidden && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        openPause();
      }
    });
    function openMap() {
      drawMap();
      openDialog('map-dialog');
    }
    get('map-shortcut').addEventListener('click', openMap);
    get('map').addEventListener('click', openMap);
    for (const id of ['journal', 'help']) {
      get(id).addEventListener('click', () => openDialog(id + '-dialog'));
    }
    get('cover-start').addEventListener('click', openSelection);
    get('title-play').addEventListener('click', playSelectedBiome);
    titleScreen.querySelector('.title-selection').addEventListener('change', updatePlayLabel);
    const fullscreenButton = get('fullscreen');
    fullscreenButton.hidden = !document.fullscreenEnabled;
    let enteredFullscreen = false;
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) enteredFullscreen = false;
      fullscreenButton.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia';
    });
    fullscreenButton.addEventListener('click', async () => {
      const notice = get('screen-notice');
      notice.hidden = true;
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else {
          await document.documentElement.requestFullscreen();
          enteredFullscreen = true;
        }
        closeMenus();
        get('mission-title').focus({ preventScroll: true });
      } catch {
        notice.hidden = false;
        notice.textContent = 'O navegador não liberou a tela cheia. Você pode continuar jogando aqui.';
      }
    });
    function returnHome() {
      closeMenus();
      openCover();
      if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    get('home-button').addEventListener('click', returnHome);
    get('reward-home').addEventListener('click', returnHome);
    get('reward-close').addEventListener('click', returnHome);
    get('food-dialog').addEventListener('cancel', (event) => {
      event.preventDefault();
      returnHome();
    });
    get('again').addEventListener('click', () => {
      closeMenus();
      Object.assign(garden(), freshStage(0));
      startAdventure(current);
    });
    const drag = window.QuintalArraste.iniciar({
      toolset: get('toolset'), slots: get('slots'),
      podeMontar: () => !gameScreen.hidden && board.dataset.phase === 'build' && !document.querySelector('dialog[open]'),
      aoPegar: () => setKeyboardTool(null), colocar: placePiece
    });
    for (const button of toolButtons) {
      const type = button.dataset.tool;
      const piece = pieces[type];
      button.title = piece.name + ' · ' + piece.supportSeconds + ' segundos para pular';
      button.setAttribute('aria-label', button.title);
      art.piece(button.querySelector('canvas'), type);
      button.addEventListener('click', (event) => { if (event.detail === 0) chooseTool(button.dataset.tool); });
    }
    for (const card of postcards) art.scene(card.querySelector('.panorama'), card.dataset.postcard);
    const brandPaw = document.createElement('canvas');
    art.stamp(brandPaw, 'quintal');
    const pawImage = brandPaw.toDataURL();
    get('game-icon').href = pawImage;
    document.documentElement.style.setProperty('--paw-print', 'url("' + pawImage + '")');
    get('slots').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-slot]');
      if (!button || button.disabled) return;
      if (board.dataset.phase === 'play' || board.dataset.phase === 'exit') {
        focusMovement(jumpButton);
        if (Number(button.dataset.slot) + 1 === trip.step + jumpDirection()) jump();
      } else if (board.dataset.phase === 'build' && event.detail === 0) placePiece(Number(button.dataset.slot));
    });
    soundButton.addEventListener('click', toggleSound);
    get('start-trip').addEventListener('click', () => {
      tutorial.close();
      focusMovement(jumpButton);
      jump();
    });
    jumpButton.addEventListener('click', () => jump());
    board.addEventListener('click', (event) => {
      if (board.dataset.phase !== 'play' || event.target.closest('button')) return;
      const bounds = board.getBoundingClientRect();
      const y = (event.clientY - bounds.top) * 100 / bounds.height;
      const x = (event.clientX - bounds.left) * 100 / bounds.width;
      if (trip.step === slotButtons.length && jumpDirection() === 1 && x > scenery.bankEdge(y, true, garden().stage, current)) jump();
      if (trip.step === 1 && jumpDirection() === -1 && x < scenery.bankEdge(y, false, garden().stage, current)) jump();
    });
    get('edit-path').addEventListener('click', () => {
      closeMenus();
      cancelTrip();
      drawPieces();
      get('toolset').focus();
      say('Troque as peças que quiser. Para pular, volte até a beira.');
    });
    for (const [button, direction] of walkButtons) {
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || !canWalk(true) || button.getAttribute('aria-disabled') === 'true') return;
        event.preventDefault();
        button.focus({ preventScroll: true });
        button.setPointerCapture(event.pointerId);
        holdWalk(event.pointerId, direction);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(type, (event) => releaseWalk(event.pointerId));
      }
      button.addEventListener('click', (event) => {
        if (event.detail === 0 && canWalk()) {
          takeStride(direction, .09);
          if (!walkInputs.size) showPose(-1);
        }
      });
    }
    let handledJumpSpace = false;
    document.addEventListener('keydown', (event) => {
      if (event.key === ' ' && !event.repeat) handledJumpSpace = false;
      if (gameScreen.hidden || document.querySelector('dialog[open]')) return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const control = event.target.closest?.('button, a, input, textarea, select, [contenteditable="true"]');
      if (control?.matches('input, textarea, select, [contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if (Object.hasOwn(walkKeys, key)) {
        event.preventDefault();
        if (!event.repeat && canWalk(true)) {
          if (!touchControls.matches && control) focusMovement(jumpButton);
          holdWalk(key, directions[walkKeys[key]]);
        }
        return;
      }
      if (!['play', 'exit'].includes(board.dataset.phase)) return;
      if (event.repeat && event.key === 'Enter' && (control === jumpButton || control?.matches('.slot.next'))) event.preventDefault();
      if (event.key === ' ' && (!control || walkButtons.has(control) || control === jumpButton || control?.matches('.slot.next'))) {
        event.preventDefault();
        handledJumpSpace = true;
        if (!event.repeat) jump();
      }
    });
    document.addEventListener('keyup', (event) => {
      if (event.key === ' ' && handledJumpSpace) {
        event.preventDefault();
        handledJumpSpace = false;
      }
      releaseWalk(event.key.toLowerCase());
    });
    window.addEventListener('blur', stopWalking);
    window.addEventListener('pagehide', () => { stopWalking(); music.pause(); });
    window.addEventListener('pageshow', syncMusic);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopWalking(); });
    function keepActorInBounds() {
      if (gameScreen.hidden || board.dataset.phase === 'fall' || actor.classList.contains('airborne') || !board.clientWidth || !board.clientHeight) return;
      let y = Math.min(actorY, lowestFootPosition());
      let [left, right] = walkBounds(y);
      // A very narrow strip at the top of a bank may no longer fit the sprite after rotation.
      if (left > right) {
        y = crossingY;
        [left, right] = walkBounds(y);
      }
      const [x, depth] = keepPawsOnGrass(Math.max(left, Math.min(right, actorX)), y);
      moveActor(x, depth);
      checkCrossing();
    }
    get('undo').addEventListener('click', undo);
    function updateMotionPreference() {
      if (board.dataset.phase === 'eating' && motion.matches) {
        clearCrossingClock();
        startFeedingClock();
      }
      if (motion.matches) showPose(-1);
      syncCoverMotion();
      syncSceneActivity();
      if (!gameScreen.hidden) {
        paintAmbience();
        if (discoverySeconds !== null) tickDiscovery(0);
        else paintDiscoveryEffects();
      }
    }
    if (motion.addEventListener) motion.addEventListener('change', updateMotionPreference);
    else if (motion.addListener) motion.addListener(updateMotionPreference);
    restore();
    const coverImage = get('cover-reference');
    const coverHeading = get('cover-heading');
    const coverLogo = coverHeading.querySelector('img');
    function prepareCover() {
      if (coverScreen.hidden || !coverImage.naturalWidth || !coverArt.clientWidth || !coverArt.clientHeight) return;
      coverRenderer ??= window.QuintalCoverArt.create(coverArt, coverImage, get('cover-start'), coverHeading);
      coverRenderer.resize();
      coverRenderer.frame(motion.matches ? 0 : coverSeconds);
      if (coverLogo.naturalWidth) coverScreen.classList.add('cover-ready');
      syncCoverMotion();
    }
    coverLogo.addEventListener('load', prepareCover, { once: true });
    coverImage.addEventListener('load', prepareCover, { once: true });
    const coverObserver = new ResizeObserver(prepareCover);
    coverObserver.observe(coverArt);
    if (coverImage.complete) prepareCover();
    titleScreen.querySelector('.title-choice[value="' + current + '"]').checked = true;
    window.QuintalTitleArt.bindGreetings(titleScreen, motion);
    updatePlayLabel();
    drawSound();
    art.fruitReady.then(refreshPaintedAnimals);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startGame, { once: true });
  else startGame();
})();
