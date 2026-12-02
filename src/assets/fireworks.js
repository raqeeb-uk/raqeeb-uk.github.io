// Fireworks on the home page: every time it opens, rockets launch from the bottom across the whole width, climb and
// burst into glowing sparks that fall and fade. About 6 seconds, then the canvas removes itself. Never blocks clicks
// (pointer-events: none). Devices set to Reduce Motion (common on iPhones) get a calm version: no rockets streaking up,
// fewer bursts that bloom in place, slower sparks and no white flash. No libraries.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'fireworks'; cv.setAttribute('aria-hidden', 'true');
  Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '80' });
  document.body.append(cv);
  const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);

  const W = innerWidth, H = innerHeight, phone = W < 640;
  // bright colours that show on both the light and the dark theme; each burst uses one or two of them
  const COLOURS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#0ea5e9', '#6366f1', '#d946ef', '#ec4899'];
  const pick = () => COLOURS[(Math.random() * COLOURS.length) | 0];
  const rockets = [], sparks = [];
  const N = calm ? (phone ? 6 : 9) : phone ? 11 : 18;
  for (let i = 0; i < N; i++) {
    const x = W * (.08 + .84 * ((i + Math.random() * .8) / N)); // spread across the full width
    const top = H * (.12 + Math.random() * .3);                 // where it bursts
    rockets.push({ x, y: H + 10, tx: x + (Math.random() - .5) * W * .08, top, vy: -(Math.sqrt(2 * .16 * (H - top)) + 1.5),
      at: i < 3 ? i * 120 : Math.random() * 3000 + 300, c1: pick(), c2: pick(), big: Math.random() < .3, trail: [] });
  }
  rockets.sort((a, b) => a.at - b.at);

  function burst(r) {
    const n = (phone ? 60 : 100) + (r.big ? 50 : 0), base = (phone ? 4.6 : 6.2) * (r.big ? 1.3 : 1) * (calm ? .45 : 1);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * .2, sp = base * (.55 + Math.random() * .6);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: Math.random() < .55 ? r.c1 : r.c2,
        life: 1, decay: .008 + Math.random() * .010, size: 2.2 + Math.random() * 2.2, twinkle: Math.random() < .3 });
    }
    // a quick white flash at the centre
    if (!calm) sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, c: '#ffffff', life: 1, decay: .09, size: phone ? 22 : 34, flash: true });
  }

  const start = performance.now(), LIFE = 5800;
  function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    const fade = t > LIFE - 700 ? Math.max(0, (LIFE - t) / 700) : 1;
    ctx.globalCompositeOperation = 'source-over';
    for (const r of rockets) {
      if (r.done || t < r.at) continue;
      if (calm) { r.y = r.top; r.done = true; burst(r); continue; }
      r.trail.push([r.x, r.y]); if (r.trail.length > 8) r.trail.shift();
      r.vy += .16; r.y += r.vy; r.x += (r.tx - r.x) * .02;
      ctx.globalAlpha = fade; ctx.strokeStyle = r.c1; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); r.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineTo(r.x, r.y); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 7); ctx.fill();
      if (r.vy >= -1 || r.y <= r.top) { r.done = true; burst(r); }
    }
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.vx *= .975; s.vy = s.vy * .975 + (calm ? .02 : .055); s.x += s.vx; s.y += s.vy; s.life -= s.decay;
      const a = Math.max(0, s.life) * fade * (s.twinkle ? .55 + .45 * Math.sin(t / 40 + s.x) : 1);
      ctx.globalAlpha = s.flash ? a * .7 : a;
      ctx.shadowColor = s.c; ctx.shadowBlur = s.flash ? 40 : 14;
      ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, s.flash ? s.size * (1.4 - s.life) : s.size, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    if (t < LIFE) requestAnimationFrame(frame); else { removeEventListener('resize', size); cv.remove(); }
  }
  // start once the page has painted, so it never delays the content
  requestAnimationFrame(() => requestAnimationFrame(frame));
})();
