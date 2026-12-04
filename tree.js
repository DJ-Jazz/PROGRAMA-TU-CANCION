// Árbol de Navidad de luces que gira en 3D y suelta notas musicales.
(() => {
  const stage = document.getElementById("treeStage");
  const cv = document.getElementById("tree");
  if (!stage || !cv) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Luces del árbol: dos espirales (dorada y roja) + luces sueltas
  const lights = [];
  const N = 170;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    lights.push({ t, a: t * Math.PI * 2 * 7, c: "gold", s: 1 });
    lights.push({ t, a: t * Math.PI * 2 * 7 + Math.PI, c: i % 9 === 0 ? "white" : "red", s: 0.9 });
  }
  for (let i = 0; i < 90; i++) {
    lights.push({ t: Math.sqrt(Math.random()), a: Math.random() * Math.PI * 2, c: ["green", "green", "gold", "white"][i % 4], s: 0.7, tw: Math.random() * 6 });
  }
  const COL = { gold: [255, 194, 26], red: [255, 70, 60], green: [70, 210, 120], white: [255, 248, 225] };

  let W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener("resize", size);

  // Coordenadas del árbol en pantalla
  const geo = () => {
    const top = H * 0.14, bottom = H * 0.9;
    const R = Math.min(W * 0.36, (bottom - top) * 0.42);
    return { top, bottom, R, cx: W / 2 };
  };
  function project(l, rot) {
    const g = geo();
    const ang = l.a + rot;
    const r = l.t * g.R;
    const x = g.cx + Math.sin(ang) * r;
    const z = Math.cos(ang); // 1 = al frente, -1 = atrás
    const y = g.top + l.t * (g.bottom - g.top);
    return { x, y, z };
  }

  function star(x, y, r, glow) {
    ctx.save();
    ctx.shadowColor = "rgba(255,210,60,.9)"; ctx.shadowBlur = 18 * glow;
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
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
    ctx.fillStyle = "#3a2a14";
    ctx.fillRect(g.cx - W * 0.025, g.bottom + 2, W * 0.05, H * 0.06);
    // luces ordenadas de atrás hacia adelante
    const pts = lights.map(l => ({ l, p: project(l, rot) })).sort((a, b) => a.p.z - b.p.z);
    for (const { l, p } of pts) {
      const depth = (p.z + 1) / 2; // 0 atrás, 1 adelante
      const tw = l.tw != null ? 0.6 + 0.4 * Math.sin(now / 300 + l.tw) : 1;
      const [r, gg, b] = COL[l.c];
      const rad = (1.2 + 2.3 * depth) * l.s * (W / 320);
      ctx.fillStyle = `rgba(${r},${gg},${b},${(0.18 + 0.82 * depth) * tw})`;
      if (depth > 0.75) { ctx.shadowColor = `rgba(${r},${gg},${b},.8)`; ctx.shadowBlur = 8; } else ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    star(g.cx, g.top - H * 0.035, W * 0.06, 0.7 + 0.3 * Math.sin(now / 400));
    if (!still) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // Notas musicales que salen del árbol
  if (still || !stage.animate) return;
  const GLYPHS = ["♪", "♫", "♬", "♩"];
  const COLORS = ["#ffc21a", "#fff4d6", "#ff5a4a", "#ffd84a"];
  function note() {
    if (document.hidden) return;
    const g = geo();
    const t = 0.15 + Math.random() * 0.75;
    const side = Math.random() < 0.5 ? -1 : 1;
    const x0 = g.cx + side * t * g.R * (0.4 + Math.random() * 0.6);
    const y0 = g.top + t * (g.bottom - g.top);
    const n = document.createElement("span");
    n.className = "note"; n.setAttribute("aria-hidden", "true");
    n.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    n.style.left = x0 + "px"; n.style.top = y0 + "px";
    n.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    n.style.fontSize = (16 + Math.random() * 14) * (W / 320) + "px";
    stage.appendChild(n);
    const dx = side * (40 + Math.random() * 70), dy = -(70 + Math.random() * 90), spin = side * (15 + Math.random() * 30);
    n.animate([
      { transform: "translate(-50%,-50%) scale(.4) rotate(0deg)", opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.3}px), calc(-50% + ${dy * 0.3}px)) scale(1) rotate(${spin * 0.4}deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.1) rotate(${spin}deg)`, opacity: 0 }
    ], { duration: 2600 + Math.random() * 1200, easing: "ease-out" }).onfinish = () => n.remove();
  }
  setInterval(note, 420);
})();
