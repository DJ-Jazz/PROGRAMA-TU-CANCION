import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, onSnapshot, doc, updateDoc, setDoc, writeBatch, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, EVENT_NAME } from "./config.js?v=10";
import { spEnabled, spConnected, spConnect, spDisconnect, spHandleRedirect, spQueue } from "./spotify.js?v=10";

const $ = id => document.getElementById(id);
$("ev").textContent = EVENT_NAME;
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let all = [], tab = "pending", seen = null, unsub = [], tick = null;
const guestUrl = new URL("./", location.href).href;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function ago(ts) {
  if (!ts) return "ahora";
  const m = Math.floor((Date.now() - ts.toMillis()) / 60000);
  return m < 1 ? "ahora" : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h ${m % 60} min`;
}

// ---------- Sesión ----------
$("login").addEventListener("submit", async e => {
  e.preventDefault(); $("lmsg").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("em").value.trim(), $("pw").value); $("pw").value = ""; }
  catch { $("lmsg").textContent = "Correo o contraseña incorrectos."; }
});
$("out").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, u => {
  unsub.forEach(f => f()); unsub = []; clearInterval(tick);
  const logged = !!u && !u.isAnonymous;
  $("login").hidden = logged; $("panel").hidden = !logged; $("topActs").hidden = !logged;
  if (!logged) return;
  seen = null;
  unsub.push(onSnapshot(query(collection(db, "requests"), orderBy("firstAt", "asc")), snap => {
    all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, err => {
    $("pmsg").className = "msg err";
    $("pmsg").textContent = err.code === "permission-denied" ? "Esta cuenta no tiene permiso de DJ. Revisa el UID en las reglas de Firestore." : "Sin conexión con la lista. Revisa el internet.";
  }));
  unsub.push(onSnapshot(doc(db, "settings", "main"), s => { $("openSw").checked = !s.exists() || s.data().open !== false; }, () => {}));
  tick = setInterval(render, 30000);
});

// ---------- Lista ----------
const ACTS = {
  pending:   [["played", "✓ Sonó"], ["later", "Más tarde"], ["discarded", "Descartar"]],
  later:     [["played", "✓ Sonó"], ["pending", "A pendientes"], ["discarded", "Descartar"]],
  played:    [["pending", "Volver a pendientes"]],
  discarded: [["pending", "Restaurar"]]
};

function render() {
  const counts = { pending: 0, later: 0, played: 0, discarded: 0 };
  all.forEach(r => counts[r.status] = (counts[r.status] || 0) + 1);
  Object.keys(counts).forEach(k => $("n-" + k).textContent = counts[k]);
  document.title = counts.pending ? `(${counts.pending}) Panel DJ` : "Panel DJ";

  const hideE = $("hideE").checked;
  let rows = all.filter(r => r.status === tab && !(hideE && r.explicit));
  if ($("sort").value === "votes") rows.sort((a, b) => b.count - a.count || (a.firstAt?.toMillis() || 0) - (b.firstAt?.toMillis() || 0));
  if (tab === "played") rows.reverse();

  const fresh = new Set();
  if (seen) all.forEach(r => { if (!seen.has(r.id)) fresh.add(r.id); });
  seen = new Set(all.map(r => r.id));

  const ul = $("list"); ul.replaceChildren();
  if (!rows.length) { ul.appendChild(el("li", "empty", tab === "pending" ? "Aún no hay pedidos. Muestra el QR a los invitados 🎶" : "Nada por aquí.")); return; }
  rows.forEach(r => {
    const li = el("li", "item req" + (fresh.has(r.id) ? " new" : ""));
    const img = el("img"); img.src = r.artwork || ""; img.alt = ""; img.loading = "lazy";
    const box = el("div");
    const tt = el("div", "t", r.title); if (r.explicit) tt.appendChild(el("span", "badge", "E"));
    const meta = el("div", "meta");
    meta.appendChild(el("span", "votes", `×${r.count}`));
    meta.append(`${r.genre ? r.genre + " · " : ""}${ago(r.firstAt)}`);
    box.append(tt, el("div", "a", r.artist), meta);
    if (r.names && r.names.length) box.appendChild(el("div", "notes", "💬 " + r.names.slice(-3).join(" · ")));
    const acts = el("div", "acts");
    const cp = el("button", "ghost", "Copiar"); cp.type = "button"; cp.dataset.copy = `${r.title} ${r.artist}`; acts.appendChild(cp);
    if (spEnabled() && (r.status === "pending" || r.status === "later")) {
      const sp = el("button", "spbtn" + (r.jam ? " done" : ""), r.jam ? "✓ En el Jam" : "Enviar al Jam");
      sp.type = "button"; sp.dataset.jam = r.id; acts.appendChild(sp);
    }
    ACTS[r.status].forEach(([st, label], i) => {
      const b = el("button", i ? "ghost" : null, label); b.type = "button"; b.dataset.id = r.id; b.dataset.st = st; acts.appendChild(b);
    });
    li.append(img, box, acts); ul.appendChild(li);
  });
}

$("list").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.copy) {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copiado ✓"; setTimeout(() => b.textContent = "Copiar", 1500); } catch {}
    return;
  }
  if (b.dataset.jam) { sendToJam(b); return; }
  if (b.dataset.id) {
    b.disabled = true;
    try { await updateDoc(doc(db, "requests", b.dataset.id), { status: b.dataset.st }); }
    catch { b.disabled = false; $("pmsg").className = "msg err"; $("pmsg").textContent = "No se pudo actualizar. Revisa la conexión."; }
  }
});

document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  tab = b.dataset.tab;
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-pressed", x === b));
  render();
}));
$("sort").addEventListener("change", render);
$("hideE").addEventListener("change", render);
$("openSw").addEventListener("change", e => setDoc(doc(db, "settings", "main"), { open: e.target.checked }, { merge: true }).catch(() => {}));

// ---------- Borrar todo ----------
$("clearBtn").addEventListener("click", () => { $("confirm").returnValue = ""; $("confirm").showModal(); });
$("confirm").addEventListener("close", async () => {
  if ($("confirm").returnValue !== "ok") return;
  const snap = await getDocs(collection(db, "requests"));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
  $("pmsg").className = "msg ok"; $("pmsg").textContent = "Lista borrada.";
});

// ---------- Spotify / Jam ----------
const say = (t, ok) => { $("pmsg").className = "msg " + (ok ? "ok" : "err"); $("pmsg").textContent = t; };
function spUI() {
  $("spBtn").hidden = !spEnabled();
  $("spBtn").textContent = spConnected() ? "Spotify ✓ (desconectar)" : "Conectar Spotify";
}
$("spBtn").addEventListener("click", () => {
  if (spConnected()) { spDisconnect(); spUI(); say("Spotify desconectado de este navegador.", true); }
  else spConnect();
});
spHandleRedirect().then(res => {
  spUI();
  if (res === "ok") say("Spotify conectado ✓ Abre Spotify, inicia tu Jam y pon a sonar algo antes de enviar canciones.", true);
  if (res === "error") say("No se pudo conectar Spotify. Intenta de nuevo.");
});

async function sendToJam(b) {
  if (!spConnected()) { say("Primero toca «Conectar Spotify» arriba."); return; }
  const r = all.find(x => x.id === b.dataset.jam); if (!r) return;
  b.disabled = true; const prev = b.textContent; b.textContent = "Enviando…";
  try {
    const t = await spQueue(r.title, r.artist);
    await updateDoc(doc(db, "requests", r.id), { jam: true }).catch(() => {});
    say(`✓ En el Jam: ${t.name} – ${t.artist}`, true);
  } catch (e) {
    b.disabled = false; b.textContent = prev;
    const msg = {
      login: "Tu sesión de Spotify venció. Toca «Conectar Spotify» de nuevo.",
      nodevice: "Spotify no está sonando. Abre Spotify, inicia el Jam y pon a sonar una canción; luego vuelve a enviar.",
      premium: "Spotify no permitió agregarla (se requiere Premium y que tu cuenta sea la anfitriona del Jam).",
      notfound: `No encontré «${r.title}» en Spotify. Búscala a mano con «Copiar».`
    }[e.code] || (e.code === "search"
      ? `Spotify rechazó la búsqueda (código ${e.status}). Mándale una captura de este mensaje a quien te ayuda con la app.`
      : "No se pudo enviar a Spotify. Revisa la conexión e intenta de nuevo.");
    say(msg + (e.diag ? ` [detalle: ${e.diag}]` : "")); spUI();
  }
}

// ---------- QR ----------
let qrMade = false;
$("qrBtn").addEventListener("click", () => {
  $("qr").hidden = false; $("qrurl").textContent = guestUrl;
  if (!qrMade && window.QRCode) { new window.QRCode($("qrbox"), { text: guestUrl, width: 420, height: 420, correctLevel: window.QRCode.CorrectLevel.M }); qrMade = true; }
});
$("qrClose").addEventListener("click", () => $("qr").hidden = true);
