// Motion for mihanstack (Scenarios section): your app sends payment/SMS requests to local mock gateways (Zarinpal, Zibal, Kavenegar, SMS.ir) and their callbacks come back as success or failure; hover a gateway to read its scenario, click to switch the nearest one to "failed" for a while.
(() => {
  const sec = document.querySelector('#scenarios'); // the hero already has its own skyline canvas (fx.js) and #how its own packet walk, so this lives in Scenarios
  if (!sec) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  sec.style.position = 'relative';
  sec.style.isolation = 'isolate';
  sec.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, cs = null, rtl = false;
  const color = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  const X = f => (rtl ? 1 - f : f) * w;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = sec.clientWidth; h = sec.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame();
  }

  // --- subject-specific state and drawing ---
  const SV = [
    { name: 'Zarinpal', ok: 'Status=OK', no: 'Status=NOK' }, { name: 'Zibal', ok: 'result=100', no: 'wrong_amount' },
    { name: 'Kavenegar', ok: 'delivered', no: 'insufficient credit' }, { name: 'SMS.ir', ok: 'delivered', no: 'timeout' }
  ].map(s => ({ ...s, fail: 0, flash: 0 }));
  const msgs = [];
  let tick = 0, last = null;
  const app = () => ({ x: X(0.66), y: 92 });
  const svc = i => ({ x: X(0.9), y: 38 + i * 36 });
  const near = () => SV.reduce((b, _, i) => Math.abs(svc(i).y - pointer.y) < Math.abs(svc(b).y - pointer.y) ? i : b, 0);

  function step() {
    if (tick++ % 45 === 0) msgs.push({ i: tick / 45 % 4 | 0, p: 0, back: false });
    if (tick % 700 === 0) SV[Math.random() * 4 | 0].fail = 220; // now and then a gateway misbehaves on its own
    for (let k = msgs.length - 1; k >= 0; k--) {
      const m = msgs[k];
      m.p += 0.012;
      if (m.p < 1) continue;
      msgs.splice(k, 1);
      if (!m.back) { SV[m.i].flash = 20; msgs.push({ i: m.i, p: 0, back: true, ok: !SV[m.i].fail }); }
      else last = { s: SV[m.i], ok: m.ok, t: 90 };
    }
    for (const s of SV) { if (s.fail) s.fail--; if (s.flash) s.flash--; }
    if (last && last.t) last.t--;
  }

  function draw() {
    const fg = color('--fg', '#e8eefc'), mut = color('--mut', '#8b9bbd'), ok = color('--ok', '#3ee08f'), bad = color('--bad', '#ff6b6b'), acc = color('--saf', '#ffb547');
    const a = app(), hot = pointer.inside ? near() : -1;
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'; ctx.textAlign = 'center'; ctx.direction = 'ltr'; ctx.lineWidth = 1.2;
    SV.forEach((s, i) => {
      const p = svc(i);
      ctx.globalAlpha = 0.14; ctx.strokeStyle = mut; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.globalAlpha = (i === hot ? 0.45 : 0.24) + s.flash / 80; ctx.fillStyle = s.fail ? bad : acc;
      ctx.fillRect(p.x - 7, p.y - 7, 14, 14);
      ctx.globalAlpha = i === hot ? 0.6 : 0.3; ctx.fillStyle = fg;
      ctx.textAlign = rtl ? 'left' : 'right';
      ctx.fillText(i === hot ? s.name + ' · scenario=' + (s.fail ? 'failed' : 'success') : s.name, p.x + (rtl ? 12 : -12), p.y - 9);
    });
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.28; ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(a.x, a.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.32; ctx.fillStyle = fg; ctx.fillText('your app', a.x, a.y + 26);
    for (const m of msgs) {
      const p = svc(m.i), q = m.back ? 1 - m.p : m.p;
      ctx.globalAlpha = m.back ? 0.5 : 0.25; ctx.fillStyle = m.back ? (m.ok ? ok : bad) : mut;
      ctx.beginPath(); ctx.arc(a.x + (p.x - a.x) * q, a.y + (p.y - a.y) * q, m.back ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
    if (last && last.t) {
      ctx.globalAlpha = 0.5 * Math.min(1, last.t / 30); ctx.fillStyle = last.ok ? ok : bad;
      ctx.fillText((last.ok ? '✓ ' : '✖ ') + last.s.name + ' callback: ' + (last.ok ? last.s.ok : last.s.no), Math.min(Math.max(a.x, 130), w - 130), a.y + 40);
    }
  }

  function frame() {
    cs = getComputedStyle(document.documentElement); rtl = getComputedStyle(sec).direction === 'rtl';
    ctx.clearRect(0, 0, w, h); draw(); ctx.globalAlpha = 1;
  }
  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    step(); frame();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const at = e => { const r = sec.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };

  sec.addEventListener('pointermove', e => { at(e); pointer.inside = true; });
  sec.addEventListener('pointerleave', () => { pointer.inside = false; });
  sec.addEventListener('pointerdown', e => {
    at(e); SV[near()].fail = 360;
    if (reduced.matches) { for (let i = 0; i < 180; i++) step(); frame(); }
  });
  new ResizeObserver(resize).observe(sec);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(sec);
  new MutationObserver(() => { if (reduced.matches) frame(); }).observe(document.documentElement, { attributes: true }); // theme / language (dir) toggles
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { frame(); start(); });
  SV[2].fail = 400; // warm up with one failing gateway so the first (or reduced-motion) frame shows both outcomes
  for (let i = 0; i < 300; i++) step();
  resize(); start();
})();
