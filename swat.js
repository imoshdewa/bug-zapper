// The playable scene at the top of the start page: bugs fly at the visitor, who swats them with the game's racket.
(() => {
  const hero = document.querySelector('.hero'), canvas = hero.querySelector('canvas'), hint = hero.querySelector('.try');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Head centre and radii as parts of the racket picture's width and height.
  const HEAD = { x: 0.5, y: 0.348, rx: 0.4, ry: 0.278 }, RATIO = 922 / 520;
  const KINDS = [{ src: 'mosquito', size: 1, seconds: 4.4 }, { src: 'mosquito', size: 1, seconds: 4.4 }, { src: 'fruit_fly', size: 0.56, seconds: 3.7 }];
  const SWAT_SPEED = 500; // Pixels a second. Slower movement only carries the racket.
  let W = 0, H = 0, small = false, bugs = [], fallen = [], sparks = [], bolts = [], zapped = 0, spawnIn = 0.2, shown = true, last = 0, frame = 0;
  let racket = null, demo = true, ready = false;
  const pointer = { x: 0, y: 0, on: false, tap: false };
  const pictures = {};

  const load = name => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(pictures[name] = i); i.onerror = fail; i.src = `img/${name}.webp`; });
  const burnt = picture => {
    const c = document.createElement('canvas'); [c.width, c.height] = [picture.width, picture.height];
    const g = c.getContext('2d'); g.drawImage(picture, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,10,9,.82)'; g.fillRect(0, 0, c.width, c.height);
    return c;
  };
  const random = (a, b) => a + Math.random() * (b - a);
  const racketWidth = () => small ? Math.min(210, W * 0.5) : Math.min(330, H * 0.37, W * 0.27);
  const bugWidth = () => small ? 120 : 190;
  const rest = () => small ? { x: W * 0.62, y: H * 0.7 } : W < 1000 ? { x: W * 0.7, y: H * 0.58 } : { x: W * 0.64, y: H * 0.42 };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    [W, H] = [hero.clientWidth, hero.clientHeight]; small = W <= 760;
    [canvas.width, canvas.height] = [Math.round(W * dpr), Math.round(H * dpr)];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!racket || !pointer.on) racket = { ...rest(), tilt: 0.16, speed: 0 };
    if (still.matches) drawStill();
  }

  function spawn() {
    const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
    // They come out of the house and end up in front of the visitor, clear of the words.
    const from = small ? { x: W * random(0.3, 0.7), y: H * random(0.5, 0.6) } : { x: W * random(0.48, 0.76), y: H * random(0.34, 0.66) };
    const to = small ? { x: W * random(0.08, 0.92), y: H * random(0.56, 0.9) } : { x: W * random(0.4, 0.95), y: H * random(W < 1000 ? 0.44 : 0.14, 0.86) };
    bugs.push({ kind, from, to, age: 0, phase: random(0, 7), sway: random(14, 38), x: from.x, y: from.y, w: 0, alpha: 0 });
  }

  function zap(bug) {
    bugs.splice(bugs.indexOf(bug), 1);
    fallen.push({ picture: pictures[bug.kind.src].burnt, x: bug.x, y: bug.y, w: bug.w, vx: random(-90, 90), vy: random(-260, -120), turn: 0, spin: random(-7, 7), left: 0.75 });
    for (let i = 0; i < 16; i++) { const a = random(0, 6.3), v = random(60, 330); sparks.push({ x: bug.x, y: bug.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, left: random(0.25, 0.6), blue: i % 2 }); }
    const points = [];
    for (let i = 0; i <= 7; i++) { const t = i / 7, bend = i && i < 7 ? 16 : 0; points.push([racket.x + (bug.x - racket.x) * t + random(-bend, bend), racket.y + (bug.y - racket.y) * t + random(-bend, bend)]); }
    bolts.push({ points, left: 0.13 });
    if (!pointer.on) return; // The demonstration swing does not count.
    zapped++;
    hint.textContent = zapped === 1 ? '1 bug zapped' : `${zapped} bugs zapped`;
  }

  function step(dt, now) {
    if ((spawnIn -= dt) <= 0) { if (bugs.length < (small ? 4 : 6)) spawn(); spawnIn = random(0.55, 1.15); }
    for (const bug of [...bugs]) {
      bug.age += dt / bug.kind.seconds;
      const t = Math.min(bug.age, 1), near = t * t;
      bug.x = bug.from.x + (bug.to.x - bug.from.x) * near + Math.sin(now * 1.7 + bug.phase) * bug.sway * (0.3 + near);
      bug.y = bug.from.y + (bug.to.y - bug.from.y) * near + Math.cos(now * 2.3 + bug.phase) * bug.sway * 0.6 * (0.3 + near);
      const past = Math.max(0, bug.age - 1) / 0.16; // Missed: it flies past the visitor.
      bug.w = bugWidth() * bug.kind.size * (0.1 + 0.9 * near) * (1 + past * 0.7);
      bug.alpha = Math.min(1, bug.age * 6) * (1 - Math.min(1, past));
      if (past >= 1) bugs.splice(bugs.indexOf(bug), 1);
    }

    // One demonstration swing, until the visitor takes over.
    let goal = pointer.on ? pointer : rest();
    if (!pointer.on && demo) { const prey = bugs.find(bug => bug.age > 0.72 && bug.age < 1); if (prey) goal = prey; }
    const before = { x: racket.x, y: racket.y }, follow = 1 - Math.exp(-dt * (pointer.on ? 38 : 9));
    racket.x += (goal.x - racket.x) * follow; racket.y += (goal.y - racket.y) * follow;
    const vx = (racket.x - before.x) / dt; racket.speed = Math.hypot(vx, (racket.y - before.y) / dt);
    const lean = 0.16 + Math.max(-0.5, Math.min(0.5, vx / 2600)) + (pointer.on ? 0 : Math.sin(now * 1.1) * 0.03);
    racket.tilt += (lean - racket.tilt) * (1 - Math.exp(-dt * 12));

    if (pointer.on ? pointer.tap || racket.speed > SWAT_SPEED : demo && goal.age) {
      const w = racketWidth(), rx = w * HEAD.rx, ry = w * RATIO * HEAD.ry;
      for (const bug of [...bugs]) {
        if (!pointer.on && !demo) break;
        if (bug.age < 0.3 || bug.age > 1.1) continue;
        // Check the whole path of this frame, so a fast swipe cannot jump over a bug.
        for (let i = 0; i <= 5; i++) {
          const x = before.x + (racket.x - before.x) * i / 5, y = before.y + (racket.y - before.y) * i / 5;
          if (((bug.x - x) / (rx + bug.w * 0.2)) ** 2 + ((bug.y - y) / (ry + bug.w * 0.2)) ** 2 < (pointer.on ? 1 : 0.3)) { zap(bug); if (!pointer.on) demo = false; break; }
        }
      }
      pointer.tap = false;
    }

    for (const f of fallen) { f.left -= dt; f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.turn += f.spin * dt; }
    for (const s of sparks) { s.left -= dt; s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    for (const b of bolts) b.left -= dt;
    [fallen, sparks, bolts] = [fallen, sparks, bolts].map(list => list.filter(item => item.left > 0));
  }

  function drawPicture(picture, x, y, w, turn, alpha, squeeze = 1) {
    const h = w * picture.height / picture.width;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(turn); ctx.scale(squeeze, 1); ctx.drawImage(picture, -w / 2, -h / 2, w, h); ctx.restore();
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    for (const bug of [...bugs].sort((a, b) => a.w - b.w)) drawPicture(pictures[bug.kind.src], bug.x, bug.y, bug.w, Math.sin(now * 2 + bug.phase) * 0.12, bug.alpha, 0.93 + Math.sin(now * 46 + bug.phase) * 0.07);
    for (const f of fallen) drawPicture(f.picture, f.x, f.y, f.w, f.turn, Math.min(1, f.left * 3));
    const w = racketWidth(), h = w * RATIO;
    ctx.save(); ctx.translate(racket.x, racket.y); ctx.rotate(racket.tilt); ctx.drawImage(pictures.racket, -w * HEAD.x, -h * HEAD.y, w, h); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    for (const b of bolts) for (const [width, colour] of [[9, 'rgba(90,170,255,.28)'], [2.5, 'rgba(235,248,255,.95)']]) {
      ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.beginPath(); b.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    for (const s of sparks) { ctx.globalAlpha = Math.min(1, s.left * 3); ctx.fillStyle = s.blue ? '#9fdcff' : '#ffd27a'; ctx.beginPath(); ctx.arc(s.x, s.y, 2.4, 0, 6.3); ctx.fill(); }
    ctx.restore();
  }

  // For visitors who asked their device for less motion: the same scene as a picture.
  function drawStill() {
    if (!pictures.racket) return;
    bugs = (small ? [[0.24, 0.62, 0.8], [0.84, 0.88, 0.5]] : [[0.5, 0.3, 0.8], [0.82, 0.22, 0.45], [0.8, 0.68, 1]]).map(([x, y, s]) => ({ kind: KINDS[0], x: W * x, y: H * y, w: bugWidth() * s, alpha: 1, phase: 0 }));
    racket = { ...rest(), tilt: 0.16, speed: 0 };
    draw(0);
  }

  function tick(time) {
    const dt = Math.min(0.04, Math.max(0.001, (time - last) / 1000)); last = time;
    step(dt, time / 1000); draw(time / 1000);
    frame = requestAnimationFrame(tick);
  }
  function run() {
    if (!ready) return; // The pictures are still loading.
    cancelAnimationFrame(frame); frame = 0;
    hint.hidden = still.matches; hero.classList.toggle('live', !still.matches && matchMedia('(hover: hover) and (pointer: fine)').matches);
    if (still.matches) { fallen = []; sparks = []; bolts = []; drawStill(); }
    else if (shown && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function aim(event, tap) {
    if (still.matches) return;
    const box = hero.getBoundingClientRect(), touch = event.pointerType !== 'mouse';
    pointer.x = event.clientX - box.left; pointer.y = event.clientY - box.top - (touch ? 46 : 0); // Above the finger, as in the game.
    pointer.on = true; demo = false; if (tap) pointer.tap = true;
  }
  hero.addEventListener('pointerdown', event => aim(event, true));
  hero.addEventListener('pointermove', event => aim(event, false));
  for (const name of ['pointerleave', 'pointercancel']) hero.addEventListener(name, () => { pointer.on = false; });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  new IntersectionObserver(([entry]) => { shown = entry.isIntersecting; run(); }).observe(hero);

  Promise.all(['racket', 'mosquito', 'fruit_fly'].map(load)).then(() => {
    for (const name of ['mosquito', 'fruit_fly']) pictures[name].burnt = burnt(pictures[name]);
    ready = true; resize(); run();
  }).catch(() => {}); // Without the pictures the page still works, only without the swatting.
})();
