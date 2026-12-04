// Árbol de Navidad verde tradicional que gira, con luces amarillas, estrella y notas musicales que suben.
(() => {
  const stage = document.getElementById("treeStage");
  const cv = document.getElementById("tree");
  if (!stage || !cv) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Guirnalda en espiral de luces rojas + luces amarillas sueltas
  const lights = [];
  for (let i = 0; i < 120; i++) { const t = 0.08 + 0.9 * (i / 120); lights.push({ t, a: t * Math.PI * 2 * 5, red: true }); }
  for (let i = 0; i < 70; i++) lights.push({ t: 0.12 + 0.86 * Math.sqrt(Math.random()), a: Math.random() * Math.PI * 2, tw: Math.random() * 6 });

  let W = 0, H = 0;
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener("resize", size);

  const geo = () => {
    const top = H * 0.12, bottom = H * 0.86;
    const R = Math.min(W * 0.4, (bottom - top) * 0.45);
    return { top, bottom, R, cx: W / 2, h: bottom - top };
  };

  // Ramas: 4 pisos verdes superpuestos, con borde inferior ondulado
  const TIERS = [[0, 0.34], [0.2, 0.56], [0.4, 0.78], [0.6, 1]];
  function tier(g, a, b, rot) {
    const yT = g.top + a * g.h, yB = g.top + b * g.h;
    const wB = g.R * b * 1.06;
    const grd = ctx.createLinearGradient(g.cx - wB, 0, g.cx + wB, 0);
    // la luz se desplaza al girar para dar volumen
    const s = 0.5 + 0.18 * Math.sin(rot * 2);
    grd.addColorStop(0, "#0b3d1d");
    grd.addColorStop(Math.max(0.05, s - 0.25), "#14692f");
    grd.addColorStop(s, "#1f8a3e");
    grd.addColorStop(Math.min(0.95, s + 0.25), "#14692f");
    grd.addColorStop(1, "#0a3519");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(g.cx, yT);
    ctx.lineTo(g.cx + wB, yB);
    const scallops = 5, step = (2 * wB) / scallops;
    for (let i = 0; i < scallops; i++) {
      const x1 = g.cx + wB - step * i, x2 = x1 - step;
      ctx.quadraticCurveTo((x1 + x2) / 2, yB + g.h * 0.035, x2, yB);
    }
    ctx.closePath(); ctx.fill();
  }

  function star(x, y, r, glow) {
    ctx.save();
    ctx.shadowColor = "rgba(255,210,60,.95)"; ctx.shadowBlur = 20 * glow;
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  let rot = 0, last = performance.now();
  function draw(now) {
    const dt = Math.min(50, now - last); last = now;
    if (!still) rot += dt * 0.0011;
    ctx.clearRect(0, 0, W, H);
    const g = geo();
    // tronco
    ctx.fillStyle = "#5a3a1a";
    ctx.fillRect(g.cx - g.R * 0.12, g.bottom + g.h * 0.02, g.R * 0.24, g.h * 0.09);
    // ramas
    for (const [a, b] of TIERS) tier(g, a, b, rot);
    // luces amarillas (solo las del frente; las de atrás quedan tapadas por el árbol)
    const sc = W / 320;
    for (const l of lights) {
      const ang = l.a + rot, z = Math.cos(ang);
      if (z < -0.05) continue;
      const x = g.cx + Math.sin(ang) * l.t * g.R * 0.86;
      const y = g.top + l.t * g.h;
      const tw = l.tw != null ? 0.55 + 0.45 * Math.sin(now / 280 + l.tw) : 1;
      const a = Math.min(1, (z + 0.05) * 2.5) * tw;
      const r = (1.6 + 1.6 * z) * sc;
      const c = l.red ? "235,40,40" : "255,214,70";
      ctx.shadowColor = `rgba(${c},.95)`; ctx.shadowBlur = 10 * z;
      ctx.fillStyle = `rgba(${c},${a})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    star(g.cx, g.top - g.h * 0.02, W * 0.065, 0.7 + 0.3 * Math.sin(now / 400));
    if (!still) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // Notas musicales que suben desde la base del árbol
  if (still || !stage.animate) return;
  const GLYPHS = ["♪", "♫", "♬", "♩"];
  const COLORS = ["#ffc21a", "#fff4d6", "#ff5a4a", "#ffd84a"];
  function note() {
    if (document.hidden) return;
    const g = geo();
    const n = document.createElement("span");
    n.className = "note"; n.setAttribute("aria-hidden", "true");
    n.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    n.style.left = g.cx + (Math.random() * 2 - 1) * g.R * 1.15 + "px";
    n.style.top = g.bottom + "px";
    n.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    n.style.fontSize = (16 + Math.random() * 12) * (W / 320) + "px";
    stage.appendChild(n);
    const rise = -(g.h * (0.85 + Math.random() * 0.35));
    const sway = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 18);
    n.animate([
      { transform: "translate(-50%,-50%) translate(0,0) scale(.6)", opacity: 0 },
      { transform: `translate(-50%,-50%) translate(${sway}px,${rise * 0.25}px) scale(1)`, opacity: 1, offset: 0.2 },
      { transform: `translate(-50%,-50%) translate(${-sway}px,${rise * 0.6}px) scale(1)`, opacity: 0.9, offset: 0.6 },
      { transform: `translate(-50%,-50%) translate(${sway * 0.5}px,${rise}px) scale(1.1)`, opacity: 0 }
    ], { duration: 3600 + Math.random() * 1400, easing: "linear" }).onfinish = () => n.remove();
  }
  setInterval(note, 450);
})();
