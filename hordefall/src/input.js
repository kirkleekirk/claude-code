// Movement input: a floating virtual joystick (touch / mouse drag anywhere) plus WASD / arrows.
import { G } from './state.js';

export function createInput({ onAbility, onAbilityUp, onPause }) {
  const joy = document.getElementById('joy');
  const knob = joy.querySelector('.joy-knob');
  const R = 54, DEAD = 0.1;
  const I = { x: 0, z: 0, active: false, moved: 0 };
  let pid = null, ox = 0, oy = 0, jx = 0, jy = 0;
  const keys = new Set();

  function setKnob(dx, dy) { knob.style.transform = `translate(${dx}px,${dy}px)`; }

  function down(e) {
    if (G.mode !== 'play' || pid !== null) return;
    if (e.target.closest && e.target.closest('button, .screen')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pid = e.pointerId; ox = e.clientX; oy = e.clientY; jx = jy = 0;
    joy.style.left = ox + 'px'; joy.style.top = oy + 'px';
    joy.classList.remove('hidden'); setKnob(0, 0);
    try { e.target.setPointerCapture && e.target.setPointerCapture(pid); } catch (err) { /* ignore */ }
  }
  function move(e) {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { // drag the base along so direction changes stay responsive
      const k = (d - R) / d; ox += dx * k; oy += dy * k; dx = e.clientX - ox; dy = e.clientY - oy;
      joy.style.left = ox + 'px'; joy.style.top = oy + 'px';
    }
    jx = dx / R; jy = dy / R;
    setKnob(dx, dy);
  }
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; jx = jy = 0; joy.classList.add('hidden');
  }
  window.addEventListener('pointerdown', down, { passive: true });
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up, { passive: true });
  window.addEventListener('pointercancel', up, { passive: true });

  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  window.addEventListener('keydown', (e) => {
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ') { if (!e.repeat) onAbility(); e.preventDefault(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') onPause();
  });
  // the ability key works like the button: held abilities fire until it comes back up
  window.addEventListener('keyup', (e) => {
    if (MAP[e.code]) keys.delete(MAP[e.code]);
    else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ') onAbilityUp();
  });
  window.addEventListener('blur', () => { keys.clear(); onAbilityUp(); });

  I.reset = () => { pid = null; jx = jy = 0; keys.clear(); joy.classList.add('hidden'); I.x = I.z = 0; };
  I.update = (dt) => {
    let x = jx, z = jy;
    const m = Math.hypot(x, z);
    if (m < DEAD) { x = 0; z = 0; } else if (m > 1) { x /= m; z /= m; } else { const k = (m - DEAD) / (1 - DEAD) / m; x *= k; z *= k; }
    let kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), kz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); x = kx / l; z = kz / l; }
    I.x = x; I.z = z;
    I.active = x !== 0 || z !== 0;
    if (I.active) I.moved += dt;
  };
  return I;
}
