// Generador de reels "Navidad dorada" (formato historia 1080x1920), hecho en el propio celular.
// Recibe hasta 10 fotos (data URL) y devuelve un video (MP4 si el navegador lo permite, si no WebM).
const W = 1080, H = 1920, FPS = 30;
const GOLD = "#ffc21a", CREAM = "#f5efe2", MUTE = "#a89f8c", BG = "#0a0a0a";
const INTRO = 1.6, FADE = 0.4, OUTRO = 2.0;
let PER = 2.2; // segundos por foto (se ajusta según cuántas fotos haya)
const FRAME = { x: 90, y: 400, w: 900, h: 1140, r: 28 };

export function reelSupported() {
  return !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
}
function pickType() {
  const types = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
}
const loadImg = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
}
// Foto "cubriendo" el marco, con zoom suave (Ken Burns)
function photo(ctx, img, k, dir) {
  const { x, y, w, h, r } = FRAME;
  const s = Math.max(w / img.width, h / img.height) * (1.02 + 0.08 * k);
  const dw = img.width * s, dh = img.height * s;
  const px = x + (w - dw) / 2 + dir * 18 * (k - 0.5), py = y + (h - dh) / 2;
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip(); ctx.drawImage(img, px, py, dw, dh); ctx.restore();
}

export async function makeReel(srcs, { title = "Fiesta de fin de año", subtitle = "", reelNo = 1, handle = "@dj_gemin_is", onProgress } = {}) {
  if (!reelSupported()) throw new Error("unsupported");
  try { await Promise.all([document.fonts.load("800 80px Archivo"), document.fonts.load("600 40px Archivo")]); } catch {}
  const imgs = await Promise.all(srcs.map(loadImg));
  PER = imgs.length <= 5 ? 2.4 : 1.7;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const total = INTRO + imgs.length * PER + OUTRO;

  // destellos dorados que caen
  const sparks = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 40 + Math.random() * 90, r: 2 + Math.random() * 5, p: Math.random() * 6 }));

  function frame(t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    // destellos
    for (const s of sparks) {
      const yy = (s.y + s.v * t) % H, a = 0.35 + 0.35 * Math.sin(t * 3 + s.p);
      ctx.fillStyle = `rgba(255,214,80,${a})`; ctx.beginPath(); ctx.arc(s.x, yy, s.r, 0, Math.PI * 2); ctx.fill();
    }
    // encabezado
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffd84a"; ctx.shadowColor = "rgba(255,210,60,.8)"; ctx.shadowBlur = 30; star(ctx, W / 2, 130, 44); ctx.shadowBlur = 0;
    // título del evento: se reduce el tamaño si no cabe en el ancho (máx. 2 líneas)
    const tt = title.toUpperCase().split("").join(String.fromCharCode(8202));
    let fs2 = 46; ctx.font = `800 ${fs2}px Archivo, 'Segoe UI', sans-serif`;
    while (ctx.measureText(tt).width > W - 120 && fs2 > 30) { fs2 -= 2; ctx.font = `800 ${fs2}px Archivo, 'Segoe UI', sans-serif`; }
    ctx.fillStyle = GOLD;
    if (ctx.measureText(tt).width <= W - 120) ctx.fillText(tt, W / 2, 250);
    else { const p = title.split(" - "), a = (p.length > 1 ? p[0] : title).toUpperCase().split("").join(String.fromCharCode(8202)), b = p.length > 1 ? p.slice(1).join(" - ").toUpperCase().split("").join(String.fromCharCode(8202)) : "";
      while (ctx.measureText(a).width > W - 120 && fs2 > 24) { fs2 -= 2; ctx.font = `800 ${fs2}px Archivo, 'Segoe UI', sans-serif`; }
      ctx.fillText(a, W / 2, b ? 228 : 250); if (b) ctx.fillText(b, W / 2, 228 + fs2 + 8); }
    if (subtitle) { ctx.fillStyle = CREAM; ctx.font = "600 44px Archivo, 'Segoe UI', sans-serif"; ctx.fillText(subtitle, W / 2, 322); }

    // marco dorado
    const { x, y, w, h, r } = FRAME;
    ctx.fillStyle = "#151412"; rr(ctx, x, y, w, h, r); ctx.fill();
    const tp = t - INTRO;
    if (tp < 0) {
      // intro: "Reel #N" dentro del marco
      const a = ease(t / 0.6);
      ctx.globalAlpha = a;
      ctx.fillStyle = CREAM; ctx.font = "800 120px Archivo, 'Segoe UI', sans-serif"; ctx.fillText("Reel", W / 2, y + h / 2 - 10);
      ctx.fillStyle = GOLD; ctx.fillText("#" + reelNo, W / 2, y + h / 2 + 120);
      ctx.globalAlpha = 1;
    } else if (tp < imgs.length * PER) {
      const i = Math.floor(tp / PER), k = (tp - i * PER) / PER;
      photo(ctx, imgs[i], k, i % 2 ? 1 : -1);
      const f = (tp - i * PER) / FADE;
      if (i > 0 && f < 1) { ctx.globalAlpha = 1 - ease(f); photo(ctx, imgs[i - 1], 1, (i - 1) % 2 ? 1 : -1); ctx.globalAlpha = 1; }
    } else {
      // cierre
      const a = ease((tp - imgs.length * PER) / 0.6);
      photo(ctx, imgs[imgs.length - 1], 1, (imgs.length - 1) % 2 ? 1 : -1);
      ctx.globalAlpha = a * 0.78; ctx.fillStyle = BG; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.globalAlpha = a;
      ctx.fillStyle = CREAM; ctx.font = "800 96px Archivo, 'Segoe UI', sans-serif"; ctx.fillText("¡Gracias", W / 2, y + h / 2 - 20);
      ctx.fillText("por venir!", W / 2, y + h / 2 + 90);
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = 10; ctx.strokeStyle = GOLD; rr(ctx, x, y, w, h, r); ctx.stroke();

    // pie
    ctx.font = "800 92px Archivo, 'Segoe UI', sans-serif";
    const a1 = "FELIZ AÑO ", a2 = "2027", w1 = ctx.measureText(a1).width, w2 = ctx.measureText(a2).width, sx = W / 2 - (w1 + w2) / 2;
    ctx.textAlign = "left"; ctx.shadowColor = "rgba(255,194,26,.55)"; ctx.shadowBlur = 24;
    ctx.fillStyle = CREAM; ctx.fillText(a1, sx, 1730); ctx.fillStyle = GOLD; ctx.fillText(a2, sx + w1, 1730);
    ctx.shadowBlur = 0; ctx.textAlign = "center";
  }

  frame(0);
  const type = pickType();
  const stream = cv.captureStream(FPS);
  const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6_000_000 } : { videoBitsPerSecond: 6_000_000 });
  const chunks = []; rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const done = new Promise(ok => rec.onstop = ok);
  rec.start(250);
  const t0 = performance.now();
  await new Promise(resolve => {
    // setInterval (y no requestAnimationFrame) para que siga dibujando aunque el navegador baje el ritmo
    const id = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      if (t >= total) { clearInterval(id); frame(total); resolve(); return; }
      frame(t); onProgress && onProgress(t / total);
    }, 1000 / FPS);
  });
  rec.stop(); await done;
  stream.getTracks().forEach(t => t.stop());
  const mime = (rec.mimeType || type || "video/webm").split(";")[0];
  return { blob: new Blob(chunks, { type: mime }), ext: mime.includes("mp4") ? "mp4" : "webm" };
}
