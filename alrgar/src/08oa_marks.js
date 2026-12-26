// =====================================================================================
// MARKS — a letter in the world and on the map of the Ledger: "?" for somebody who needs help (yellow), A, J and G for the story (missions).
//   MARKS.list.push({ id, sign, at: () => a place or null, on: () => bool, far, goal, up })
//     far: from how many metres it can be seen (default 42)   goal: it is where he has to go, so it stays at the edge of the picture when he looks away
//     up: how far above the place it hangs (default 2.15)     map: false keeps it off the map
// =====================================================================================
const MARKS = { list: [], pool: [], _v: new THREE.Vector3() };
function marksHUD() {   // from updateHUD
  const W = innerWidth, H = innerHeight, v = MARKS._v, busy = TALK.L || TITLE.on || LEDG.on || LOOKC.on || BOOT.on || HERO.locked || HP.out || MENU.on; let n = 0;
  if (!busy) for (const m of MARKS.list) {
    if (n >= 6) break; if (m.on && !m.on()) continue; const q = m.at(); if (!q) continue; const d = Math.hypot(q.x - ME.x, q.z - ME.z), far = m.far ?? 42; if (!m.goal && d > far) continue;
    v.set(q.x, (q.y ?? 0) + (m.up ?? 2.15), q.z).project(camera); let x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H, edge = false; const back = v.z > 1, mx = 34, top = 96, low = IS_TOUCH ? H * 0.36 : 90;
    if (back || x < mx || x > W - mx || y < top || y > H - low) { if (!m.goal) continue; edge = true; if (back) { x = W - x; y = H - low; } const s = MARKS.side = { x: clamp(x, mx, W - mx), y: clamp(y, top, H - low) }; x = s.x; y = s.y; }
    let e = MARKS.pool[n]; if (!e) { e = MARKS.pool[n] = document.createElement('div'); e.className = 'mark'; e.append(document.createElement('b')); $('marks').append(e); } n++; const a = m.goal ? (d < 3.2 ? 0 : 1) : smooth(far, far * 0.82, d) * smooth(1.6, 2.6, d); if (e.sign !== m.sign) { e.sign = m.sign; e.firstChild.textContent = m.sign; }
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(edge ? 0.86 : clamp(1.12 - d * 0.006, 0.8, 1.06)).toFixed(2)})`; e.style.opacity = a.toFixed(2); if (!e.on) { e.on = true; e.style.display = 'grid'; }
  }
  for (let i = n; i < MARKS.pool.length; i++) { const e = MARKS.pool[i]; if (e.on) { e.on = false; e.style.display = 'none'; } }
}
const marksOnMap = () => MARKS.list.filter((m) => m.map !== false && (!m.on || m.on())).map((m) => { const q = m.at(); return q && [m.sign, q.x, q.z]; }).filter(Boolean);
