// Procedurally painted textures (no image assets needed).
import * as THREE from 'three';
import { mulberry32 } from './util.js';
import { WORLD } from './state.js';

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { srgb = true, repeat = null, mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  t.generateMipmaps = mips;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// Ground: one painted map covering the whole world + matching roughness map.
// World layout (top view, -z is "north" / up the screen):
//   roads along both axes (|coord| < 6), sidewalks 6..9,
//   NW cemetery grass, NE parking lot, SW gas station, SE military mud.
// ---------------------------------------------------------------------------
export function makeGroundTextures(size = 2048) {
  const R = mulberry32(1337);
  const [c, g] = canvas(size);
  const [rc, rg] = canvas(size / 2);
  const S = size / (WORLD * 2);            // pixels per world unit
  const P = (v) => (v + WORLD) * S;         // world coord -> pixel
  const rS = (size / 2) / (WORLD * 2);
  const RP = (v) => (v + WORLD) * rS;

  // roughness base: fairly rough
  rg.fillStyle = 'rgb(205,205,205)'; rg.fillRect(0, 0, size / 2, size / 2);

  // base: dark dirt / rubble everywhere
  g.fillStyle = '#25231f'; g.fillRect(0, 0, size, size);
  noiseSpeckle(g, size, R, 26000, ['#1c1b18', '#2e2b26', '#34302a', '#191816'], 1, 3);

  // ---- quadrant ground types ----
  const quad = (x0, z0, x1, z1, fill, speck) => {
    g.fillStyle = fill; g.fillRect(P(x0), P(z0), (x1 - x0) * S, (z1 - z0) * S);
    if (speck) noiseSpeckleRect(g, R, P(x0), P(z0), (x1 - x0) * S, (z1 - z0) * S, speck.n, speck.cols, speck.a, speck.b);
  };
  // NW: overgrown cemetery grass
  quad(-WORLD, -WORLD, -9, -9, '#1d2416', { n: 26000, cols: ['#283219', '#151b10', '#2f3a1d', '#20281a', '#3a3a22'], a: 1, b: 4 });
  // NE: parking lot asphalt
  quad(9, -WORLD, WORLD, -9, '#2b2b2d', { n: 22000, cols: ['#323235', '#242426', '#3a3a3c', '#1f1f21'], a: 1, b: 2 });
  // SW: gas station concrete
  quad(-WORLD, 9, -9, WORLD, '#3a3936', { n: 16000, cols: ['#43423e', '#33322f', '#4a4844', '#2c2b28'], a: 1, b: 3 });
  // SE: military mud
  quad(9, 9, WORLD, WORLD, '#2c2418', { n: 26000, cols: ['#352b1d', '#241d13', '#3d3222', '#1d170f'], a: 1, b: 5 });

  // concrete slab seams at the gas station
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  for (let v = 9; v < WORLD; v += 4) {
    g.beginPath(); g.moveTo(P(-WORLD), P(v)); g.lineTo(P(-9), P(v)); g.stroke();
    g.beginPath(); g.moveTo(P(-v), P(9)); g.lineTo(P(-v), P(WORLD)); g.stroke();
  }
  // parking lot stripes
  g.strokeStyle = 'rgba(215,215,200,.5)'; g.lineWidth = 0.14 * S;
  for (let x = 13; x < 40; x += 3) {
    g.beginPath(); g.moveTo(P(x), P(-34)); g.lineTo(P(x), P(-28)); g.stroke();
    g.beginPath(); g.moveTo(P(x), P(-20)); g.lineTo(P(x), P(-14)); g.stroke();
  }
  // tire tracks in the mud
  g.strokeStyle = 'rgba(20,14,8,.55)'; g.lineWidth = 0.35 * S;
  for (let k = 0; k < 6; k++) {
    let x = 12 + R() * 30, z = 10, a = R() * 0.6 - 0.3;
    g.beginPath(); g.moveTo(P(x), P(z));
    for (let i = 0; i < 20; i++) { a += (R() - 0.5) * 0.15; x += Math.sin(a) * 2.5; z += Math.cos(a) * 2.5; g.lineTo(P(x), P(z)); }
    g.stroke();
  }

  // ---- sidewalks ----
  g.fillStyle = '#46453f';
  g.fillRect(0, P(-9), size, 3 * S); g.fillRect(0, P(6), size, 3 * S);
  g.fillRect(P(-9), 0, 3 * S, size); g.fillRect(P(6), 0, 3 * S, size);
  noiseSpeckleRect(g, R, 0, P(-9), size, 3 * S, 9000, ['#4f4d47', '#3b3a35', '#55534c'], 1, 2);
  noiseSpeckleRect(g, R, 0, P(6), size, 3 * S, 9000, ['#4f4d47', '#3b3a35', '#55534c'], 1, 2);
  noiseSpeckleRect(g, R, P(-9), 0, 3 * S, size, 9000, ['#4f4d47', '#3b3a35', '#55534c'], 1, 2);
  noiseSpeckleRect(g, R, P(6), 0, 3 * S, size, 9000, ['#4f4d47', '#3b3a35', '#55534c'], 1, 2);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1;
  for (let v = -WORLD; v < WORLD; v += 1.5) {
    for (const s of [-9, 6]) {
      g.beginPath(); g.moveTo(P(v), P(s)); g.lineTo(P(v), P(s + 3)); g.stroke();
      g.beginPath(); g.moveTo(P(s), P(v)); g.lineTo(P(s + 3), P(v)); g.stroke();
    }
  }

  // ---- roads ----
  g.fillStyle = '#202022';
  g.fillRect(0, P(-6), size, 12 * S); g.fillRect(P(-6), 0, 12 * S, size);
  noiseSpeckleRect(g, R, 0, P(-6), size, 12 * S, 30000, ['#28282a', '#1a1a1b', '#2e2e30', '#161617'], 1, 2);
  noiseSpeckleRect(g, R, P(-6), 0, 12 * S, size, 30000, ['#28282a', '#1a1a1b', '#2e2e30', '#161617'], 1, 2);
  // curbs
  g.fillStyle = '#5a5850';
  for (const s of [-6.2, 5.95]) { g.fillRect(0, P(s), size, 0.25 * S); g.fillRect(P(s), 0, 0.25 * S, size); }
  // intersection re-fill (no curbs inside)
  g.fillStyle = '#1f1f21'; g.fillRect(P(-6), P(-6), 12 * S, 12 * S);
  noiseSpeckleRect(g, R, P(-6), P(-6), 12 * S, 12 * S, 6000, ['#28282a', '#1a1a1b', '#2e2e30'], 1, 2);
  // lane markings: faded double yellow + white dashes
  const dash = (x0, z0, x1, z1, col, w, on, off) => {
    g.strokeStyle = col; g.lineWidth = w * S; g.setLineDash([on * S, off * S]);
    g.beginPath(); g.moveTo(P(x0), P(z0)); g.lineTo(P(x1), P(z1)); g.stroke(); g.setLineDash([]);
  };
  for (const [a, b] of [[-WORLD, -8], [8, WORLD]]) {
    dash(a, -0.18, b, -0.18, 'rgba(214,170,50,.55)', 0.12, 9, 0.6);
    dash(a, 0.18, b, 0.18, 'rgba(214,170,50,.55)', 0.12, 9, 0.6);
    dash(-0.18, a, -0.18, b, 'rgba(214,170,50,.55)', 0.12, 9, 0.6);
    dash(0.18, a, 0.18, b, 'rgba(214,170,50,.55)', 0.12, 9, 0.6);
    dash(a, -3, b, -3, 'rgba(220,220,210,.35)', 0.12, 2, 2.5);
    dash(a, 3, b, 3, 'rgba(220,220,210,.35)', 0.12, 2, 2.5);
    dash(-3, a, -3, b, 'rgba(220,220,210,.35)', 0.12, 2, 2.5);
    dash(3, a, 3, b, 'rgba(220,220,210,.35)', 0.12, 2, 2.5);
  }
  // crosswalks
  g.fillStyle = 'rgba(225,225,215,.42)';
  for (let i = -5; i <= 5; i += 1.25) {
    g.fillRect(P(i), P(-8.6), 0.6 * S, 2.2 * S); g.fillRect(P(i), P(6.4), 0.6 * S, 2.2 * S);
    g.fillRect(P(-8.6), P(i), 2.2 * S, 0.6 * S); g.fillRect(P(6.4), P(i), 2.2 * S, 0.6 * S);
  }
  // manholes
  for (const [x, z] of [[-2.5, 14], [2.8, -22], [18, 2.2], [-27, -2.6], [31, -1.5]]) {
    g.fillStyle = '#121212'; g.beginPath(); g.arc(P(x), P(z), 0.55 * S, 0, 7); g.fill();
    g.strokeStyle = '#3a3a38'; g.lineWidth = 2; g.stroke();
    for (let k = -2; k <= 2; k++) { g.fillStyle = '#2a2a29'; g.fillRect(P(x) - 0.4 * S, P(z) + k * 0.18 * S, 0.8 * S, 0.06 * S); }
  }

  // ---- cracks everywhere ----
  for (let k = 0; k < 140; k++) {
    let x = (R() * 2 - 1) * WORLD, z = (R() * 2 - 1) * WORLD, a = R() * 6.28;
    g.strokeStyle = `rgba(0,0,0,${0.35 + R() * 0.35})`; g.lineWidth = 0.6 + R() * 1.4;
    g.beginPath(); g.moveTo(P(x), P(z));
    const n = 4 + (R() * 10) | 0;
    for (let i = 0; i < n; i++) {
      a += (R() - 0.5) * 1.2; const l = 0.3 + R() * 1.2;
      x += Math.cos(a) * l; z += Math.sin(a) * l; g.lineTo(P(x), P(z));
      if (R() < 0.2) { // branch
        const bx = x + Math.cos(a + 1) * 0.8, bz = z + Math.sin(a + 1) * 0.8;
        g.lineTo(P(bx), P(bz)); g.moveTo(P(x), P(z));
      }
    }
    g.stroke();
  }

  // ---- oil stains, scorch marks, dried blood ----
  const blot = (x, z, r, col, n = 9) => {
    for (let i = 0; i < n; i++) {
      const rr = r * (0.35 + R() * 0.65);
      const gx = P(x + (R() - 0.5) * r), gz = P(z + (R() - 0.5) * r);
      const gr = g.createRadialGradient(gx, gz, 0, gx, gz, rr * S);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(gx, gz, rr * S, 0, 7); g.fill();
    }
  };
  for (let k = 0; k < 40; k++) blot((R() * 2 - 1) * 42, (R() * 2 - 1) * 42, 1 + R() * 2.2, 'rgba(5,5,6,.5)');
  for (let k = 0; k < 14; k++) blot((R() * 2 - 1) * 40, (R() * 2 - 1) * 40, 1.2 + R() * 1.8, 'rgba(70,6,6,.55)', 12);
  for (let k = 0; k < 8; k++) blot((R() * 2 - 1) * 40, (R() * 2 - 1) * 40, 2 + R() * 2, 'rgba(0,0,0,.6)', 14);
  // drag marks of blood
  for (let k = 0; k < 7; k++) {
    let x = (R() * 2 - 1) * 35, z = (R() * 2 - 1) * 35; const a = R() * 6.28;
    g.strokeStyle = 'rgba(80,8,8,.45)'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      g.lineWidth = (0.15 + R() * 0.2) * S; g.beginPath(); g.moveTo(P(x + i * 0.2), P(z));
      g.lineTo(P(x + Math.cos(a) * 5 + i * 0.2), P(z + Math.sin(a) * 5)); g.stroke();
    }
  }

  // ---- puddles: darker in color, glossy in roughness ----
  for (let k = 0; k < 70; k++) {
    const onRoad = R() < 0.7;
    let x, z;
    if (onRoad) { if (R() < 0.5) { x = (R() * 2 - 1) * 55; z = (R() * 2 - 1) * 5; } else { x = (R() * 2 - 1) * 5; z = (R() * 2 - 1) * 55; } }
    else { x = (R() * 2 - 1) * 45; z = (R() * 2 - 1) * 45; }
    const r = 0.7 + R() * 2.4;
    const lobes = 3 + (R() * 4) | 0;
    for (let i = 0; i < lobes; i++) {
      const ox = x + (R() - 0.5) * r * 1.2, oz = z + (R() - 0.5) * r * 0.8, rr = r * (0.4 + R() * 0.5);
      g.fillStyle = 'rgba(8,10,12,.45)'; g.beginPath(); g.ellipse(P(ox), P(oz), rr * S, rr * 0.7 * S, R() * 3, 0, 7); g.fill();
      rg.fillStyle = 'rgb(28,28,28)'; rg.beginPath(); rg.ellipse(RP(ox), RP(oz), rr * rS * 0.95, rr * 0.66 * rS, 0, 0, 7); rg.fill();
    }
  }
  // grass is rough, roads a bit glossier from rain
  rg.fillStyle = 'rgba(150,150,150,.5)';
  rg.fillRect(0, RP(-6), size / 2, 12 * rS); rg.fillRect(RP(-6), 0, 12 * rS, size / 2);
  rg.fillStyle = 'rgba(245,245,245,.85)'; rg.fillRect(RP(-WORLD), RP(-WORLD), (WORLD - 9) * rS, (WORLD - 9) * rS);

  const map = tex(c);
  map.anisotropy = 8;
  const rough = tex(rc, { srgb: false });
  return { map, rough };
}

// Whiteout's ground: deep snow with drifts and wind ripples, plowed roads with ruts and slush,
// a frozen lake (NW), trampled snow around the depot (NE) and the camp (SE), footprints, blood.
export function makeSnowGroundTextures(size = 2048) {
  const R = mulberry32(4242);
  const [c, g] = canvas(size);
  const [rc, rg] = canvas(size / 2);
  const S = size / (WORLD * 2), P = (v) => (v + WORLD) * S;
  const rS = (size / 2) / (WORLD * 2), RP = (v) => (v + WORLD) * rS;
  rg.fillStyle = 'rgb(228,228,228)'; rg.fillRect(0, 0, size / 2, size / 2);

  // ---- snow: soft drifts, sparkle speckle, wind ripples ----
  g.fillStyle = '#b3bfcc'; g.fillRect(0, 0, size, size);
  const soft = (x, z, r, col, sq = 0.4 + R() * 0.5, rot = R() * 3) => {
    g.save(); g.translate(P(x), P(z)); g.rotate(rot); g.scale(1, sq);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * S);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * S, 0, 7); g.fill(); g.restore();
  };
  for (let k = 0; k < 300; k++) soft((R() * 2 - 1) * WORLD, (R() * 2 - 1) * WORLD, 2 + R() * 7, R() < 0.5 ? 'rgba(236,243,250,.4)' : 'rgba(58,82,120,.28)');
  noiseSpeckle(g, size, R, 30000, ['#c2ccd7', '#a1aebd', '#d0d9e2', '#94a2b2'], 1, 3);
  for (let k = 0; k < 1100; k++) {
    const x = (R() * 2 - 1) * WORLD, z = (R() * 2 - 1) * WORLD, l = 1 + R() * 4, a = 0.25 + (R() - 0.5) * 0.35;
    g.strokeStyle = R() < 0.5 ? 'rgba(238,244,252,.3)' : 'rgba(74,92,120,.17)'; g.lineWidth = 0.6 + R();
    g.beginPath(); g.moveTo(P(x), P(z));
    g.quadraticCurveTo(P(x + Math.cos(a) * l * 0.5), P(z + Math.sin(a) * l * 0.5 + 0.25), P(x + Math.cos(a) * l), P(z + Math.sin(a) * l));
    g.stroke();
  }

  // ---- frozen lake: dark ice, white cracks, snow blown across it, a drift ring on the shore ----
  const LX = -26, LZ = -26, LA = 13, LB = 10.5;
  g.save(); g.translate(P(LX), P(LZ)); g.scale(1, LB / LA);
  { const gr = g.createRadialGradient(0, 0, 0, 0, 0, LA * S);
    gr.addColorStop(0, '#2a3d50'); gr.addColorStop(0.7, '#36506a'); gr.addColorStop(0.9, '#647b91'); gr.addColorStop(1, 'rgba(167,178,191,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, LA * S, 0, 7); g.fill(); }
  g.restore();
  const inLake = (x, z, k = 1) => ((x - LX) / (LA * k)) ** 2 + ((z - LZ) / (LB * k)) ** 2 < 1;
  for (let k = 0; k < 9000; k++) {
    const x = LX + (R() * 2 - 1) * LA, z = LZ + (R() * 2 - 1) * LB;
    if (!inLake(x, z, 0.92)) continue;
    g.fillStyle = R() < 0.5 ? 'rgba(20,32,46,.5)' : 'rgba(120,150,180,.25)'; g.fillRect(P(x), P(z), 1 + R() * 2, 1 + R() * 2);
  }
  for (let k = 0; k < 26; k++) { // blown snow streaks over the ice
    const x = LX + (R() * 2 - 1) * LA * 0.8, z = LZ + (R() * 2 - 1) * LB * 0.8;
    if (inLake(x, z, 0.85)) soft(x, z, 1 + R() * 2.5, 'rgba(200,214,228,.4)', 0.25, 0.3);
  }
  for (let k = 0; k < 34; k++) { // cracks
    let x = LX + (R() * 2 - 1) * LA * 0.7, z = LZ + (R() * 2 - 1) * LB * 0.7, a = R() * 6.28;
    if (!inLake(x, z, 0.8)) continue;
    g.strokeStyle = `rgba(215,232,248,${0.35 + R() * 0.35})`; g.lineWidth = 0.6 + R() * 1.2;
    g.beginPath(); g.moveTo(P(x), P(z));
    for (let i = 0, n = 5 + (R() * 9) | 0; i < n; i++) {
      a += (R() - 0.5) * 0.9; x += Math.cos(a) * (0.5 + R() * 1.4); z += Math.sin(a) * (0.5 + R() * 1.4);
      if (!inLake(x, z, 0.92)) break;
      g.lineTo(P(x), P(z));
    }
    g.stroke();
  }
  for (let k = 0; k < 70; k++) { // shore drifts
    const a = R() * 6.28, x = LX + Math.cos(a) * LA * (0.95 + R() * 0.12), z = LZ + Math.sin(a) * LB * (0.95 + R() * 0.12);
    soft(x, z, 1 + R() * 1.8, 'rgba(226,236,246,.45)', 0.5, a);
  }
  rg.save(); rg.translate(RP(LX), RP(LZ)); rg.scale(1, LB / LA);
  rg.fillStyle = 'rgb(52,52,52)'; rg.beginPath(); rg.arc(0, 0, LA * rS * 0.9, 0, 7); rg.fill(); rg.restore();

  // ---- trampled snow at the fuel depot (NE) and the army camp (SE) ----
  const trample = (x0, z0, x1, z1, n) => {
    for (let k = 0; k < n; k++) soft(x0 + R() * (x1 - x0), z0 + R() * (z1 - z0), 1 + R() * 3, R() < 0.6 ? 'rgba(96,104,114,.3)' : 'rgba(80,70,60,.22)');
  };
  trample(12, -40, 40, -12, 90); trample(12, 12, 38, 38, 110);
  g.strokeStyle = 'rgba(70,78,90,.45)'; g.lineWidth = 0.32 * S;
  for (let k = 0; k < 7; k++) { // tracks of the camp's vehicles
    let x = 10 + R() * 28, z = 9, a = R() * 0.6 - 0.3;
    for (const off of [0, 1.1]) {
      let xx = x + off, zz = z, aa = a; const r2 = mulberry32(k * 7 + 1);
      g.beginPath(); g.moveTo(P(xx), P(zz));
      for (let i = 0; i < 18; i++) { aa += (r2() - 0.5) * 0.15; xx += Math.sin(aa) * 2.4; zz += Math.cos(aa) * 2.4; g.lineTo(P(xx), P(zz)); }
      g.stroke();
    }
  }

  // ---- plowed roads: packed grey snow, slush in the wheel paths, berms of piled snow ----
  const roadCols = ['#6d7681', '#565f6a', '#7a838d', '#4e5761'];
  g.fillStyle = '#616a75';
  g.fillRect(0, P(-6), size, 12 * S); g.fillRect(P(-6), 0, 12 * S, size);
  noiseSpeckleRect(g, R, 0, P(-6), size, 12 * S, 26000, roadCols, 1, 2);
  noiseSpeckleRect(g, R, P(-6), 0, 12 * S, size, 26000, roadCols, 1, 2);
  // ruts: wobbly dark wheel paths with wet slush between
  for (const lane of [-3, 3]) for (const off of [-0.85, 0.85]) {
    for (const vert of [false, true]) {
      g.strokeStyle = 'rgba(52,58,66,.55)'; g.lineWidth = (0.45 + R() * 0.2) * S;
      g.beginPath();
      for (let v = -WORLD; v <= WORLD; v += 2) {
        const w = lane + off + Math.sin(v * 0.21 + lane) * 0.25;
        if (vert) { if (v === -WORLD) g.moveTo(P(w), P(v)); else g.lineTo(P(w), P(v)); }
        else { if (v === -WORLD) g.moveTo(P(v), P(w)); else g.lineTo(P(v), P(w)); }
      }
      g.stroke();
    }
  }
  for (let k = 0; k < 60; k++) { // dark slush puddles on the road
    const on = R() < 0.5, x = on ? (R() * 2 - 1) * 55 : (R() * 2 - 1) * 4.5, z = on ? (R() * 2 - 1) * 4.5 : (R() * 2 - 1) * 55;
    soft(x, z, 0.6 + R() * 1.6, 'rgba(40,46,54,.45)', 0.6);
    rg.fillStyle = 'rgba(70,70,70,.8)'; rg.beginPath(); rg.arc(RP(x), RP(z), (0.5 + R()) * rS, 0, 7); rg.fill();
  }
  // berms: bright piled snow just outside the road edges
  for (const s of [-1, 1]) {
    const e = s * 6;
    const gh = g.createLinearGradient(0, P(e), 0, P(e + s * 1.8));
    gh.addColorStop(0, 'rgba(236,242,250,.85)'); gh.addColorStop(1, 'rgba(236,242,250,0)');
    g.fillStyle = gh; g.fillRect(0, Math.min(P(e), P(e + s * 1.8)), size, 1.8 * S);
    const gv = g.createLinearGradient(P(e), 0, P(e + s * 1.8), 0);
    gv.addColorStop(0, 'rgba(236,242,250,.85)'); gv.addColorStop(1, 'rgba(236,242,250,0)');
    g.fillStyle = gv; g.fillRect(Math.min(P(e), P(e + s * 1.8)), 0, 1.8 * S, size);
  }
  // the intersection: churned, no berms
  g.fillStyle = '#5e6772'; g.fillRect(P(-6), P(-6), 12 * S, 12 * S);
  noiseSpeckleRect(g, R, P(-6), P(-6), 12 * S, 12 * S, 6000, roadCols, 1, 2);
  for (let k = 0; k < 10; k++) soft((R() * 2 - 1) * 5, (R() * 2 - 1) * 5, 1 + R() * 2, 'rgba(44,50,58,.4)');
  // old lane paint peeking through the slush
  g.fillStyle = 'rgba(200,160,50,.35)';
  for (let v = -40; v < 40; v += 4.5) {
    if (Math.abs(v) < 8 || R() < 0.45) continue;
    g.fillRect(P(v), P(-0.25), 1.6 * S, 0.12 * S); g.fillRect(P(-0.25), P(v), 0.12 * S, 1.6 * S);
  }
  // fresh powder blowing over everything
  noiseSpeckle(g, size, R, 14000, ['rgba(240,246,252,.5)', 'rgba(220,230,240,.4)'], 1, 2);
  rg.fillStyle = 'rgba(160,160,160,.6)';
  rg.fillRect(0, RP(-6), size / 2, 12 * rS); rg.fillRect(RP(-6), 0, 12 * rS, size / 2);

  // ---- footprints wandering through the snow ----
  for (let k = 0; k < 26; k++) {
    let x = (R() * 2 - 1) * 40, z = (R() * 2 - 1) * 40, a = R() * 6.28;
    for (let i = 0; i < 40; i++) {
      a += (R() - 0.5) * 0.35; x += Math.cos(a) * 0.55; z += Math.sin(a) * 0.55;
      const side = i % 2 ? 1 : -1, fx = x + Math.cos(a + 1.57) * 0.16 * side, fz = z + Math.sin(a + 1.57) * 0.16 * side;
      g.fillStyle = 'rgba(70,86,108,.45)'; g.beginPath(); g.ellipse(P(fx), P(fz), 0.13 * S, 0.07 * S, a, 0, 7); g.fill();
    }
  }
  // ---- blood: bright on snow ----
  for (let k = 0; k < 16; k++) {
    const x = (R() * 2 - 1) * 38, z = (R() * 2 - 1) * 38;
    for (let i = 0; i < 10; i++) soft(x + (R() - 0.5) * 2.5, z + (R() - 0.5) * 2.5, 0.4 + R() * 1.1, 'rgba(120,8,12,.55)', 0.7);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(110,6,10,.7)'; g.beginPath(); g.arc(P(x + (R() - 0.5) * 4), P(z + (R() - 0.5) * 4), (0.04 + R() * 0.1) * S, 0, 7); g.fill(); }
  }

  const map = tex(c);
  map.anisotropy = 8;
  const rough = tex(rc, { srgb: false });
  return { map, rough };
}

function noiseSpeckle(g, size, R, n, cols, a, b) { noiseSpeckleRect(g, R, 0, 0, size, size, n, cols, a, b); }

// Grain is drawn with repeating noise patterns (fast), plus a few coloured speckles.
let _grainTile = null;
function grainPattern(g, scale) {
  if (!_grainTile) {
    const [c, ng] = canvas(128);
    const img = ng.createImageData(128, 128);
    const R = mulberry32(77);
    for (let i = 0; i < 128 * 128; i++) {
      const v = R(), o = i * 4, light = v > 0.5 ? 255 : 0;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = light;
      img.data[o + 3] = Math.abs(v - 0.5) * 2 * 90;
    }
    ng.putImageData(img, 0, 0);
    _grainTile = c;
  }
  const p = g.createPattern(_grainTile, 'repeat');
  if (scale !== 1 && p.setTransform) p.setTransform(new DOMMatrix([scale, 0, 0, scale, 0, 0]));
  return p;
}
function noiseSpeckleRect(g, R, x, y, w, h, n, cols, a, b) {
  g.save();
  g.globalAlpha = 0.5; g.fillStyle = grainPattern(g, 1); g.fillRect(x, y, w, h);
  g.globalAlpha = 0.3; g.fillStyle = grainPattern(g, 3.3); g.fillRect(x, y, w, h);
  g.globalAlpha = 0.22; g.fillStyle = grainPattern(g, 9.1); g.fillRect(x, y, w, h);
  g.restore();
  const m = Math.min((n / 6) | 0, 3500);
  for (let i = 0; i < m; i++) {
    g.fillStyle = cols[(R() * cols.length) | 0];
    const s = a + R() * (b - a);
    g.globalAlpha = 0.25 + R() * 0.5;
    g.fillRect(x + R() * w, y + R() * h, s, s);
  }
  g.globalAlpha = 1;
}

// Tileable grain normal map for the ground (asphalt / grit).
export function makeGrainNormal(size = 256) {
  const R = mulberry32(42);
  const h = new Float32Array(size * size);
  // layered value noise (tileable by wrapping)
  const layer = (cell, amp) => {
    const n = size / cell, grid = [];
    for (let i = 0; i < n * n; i++) grid.push(R());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const v = (i, j) => grid[((j % n) * n + (i % n))];
      const a = v(x0, y0), b = v(x0 + 1, y0), c2 = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
      h[y * size + x] += amp * (a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy);
    }
  };
  layer(32, 0.6); layer(8, 0.3); layer(2, 0.25);
  for (let i = 0; i < 1400; i++) { // pebbles
    const px = (R() * size) | 0, py = (R() * size) | 0;
    h[py * size + px] += 0.9;
  }
  const [c, g] = canvas(size);
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = h[y * size + ((x - 1 + size) % size)], r = h[y * size + ((x + 1) % size)];
    const u = h[((y - 1 + size) % size) * size + x], d = h[((y + 1) % size) * size + x];
    let nx = (l - r) * 2.2, ny = (u - d) * 2.2, nz = 1;
    const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
    const o = (y * size + x) * 4;
    img.data[o] = (nx * 0.5 + 0.5) * 255; img.data[o + 1] = (ny * 0.5 + 0.5) * 255; img.data[o + 2] = (nz * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, { srgb: false, repeat: 1 });
}

// Soft round sprite (used for glows, sparks, fire).
export function makeGlowTexture(size = 64) {
  const [c, g] = canvas(size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,.75)');
  gr.addColorStop(0.6, 'rgba(255,255,255,.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

// Puffy smoke sprite.
export function makeSmokeTexture(size = 128) {
  const R = mulberry32(7);
  const [c, g] = canvas(size);
  for (let i = 0; i < 26; i++) {
    const x = size / 2 + (R() - 0.5) * size * 0.4, y = size / 2 + (R() - 0.5) * size * 0.4, r = size * (0.12 + R() * 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return tex(c, { srgb: false });
}

// Hard-ish round droplet (blood, debris).
export function makeDropTexture(size = 32) {
  const [c, g] = canvas(size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

// 2x2 atlas: three blood splats + one scorch mark. Alpha carries the shape.
export function makeDecalAtlas(size = 512) {
  const R = mulberry32(99);
  const [c, g] = canvas(size);
  const h = size / 2;
  const splat = (ox, oy, col, drops) => {
    g.save(); g.translate(ox + h / 2, oy + h / 2);
    g.fillStyle = col;
    for (let i = 0; i < 7; i++) { // main pool lobes
      const a = R() * 6.28, d = R() * h * 0.12, r = h * (0.1 + R() * 0.12);
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, 7); g.fill();
    }
    for (let i = 0; i < drops; i++) { // spatter
      const a = R() * 6.28, d = h * (0.15 + R() * 0.3), r = h * (0.01 + R() * 0.035);
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, 7); g.fill();
      if (R() < 0.5) { // streak
        g.beginPath(); g.ellipse(Math.cos(a) * d * 0.8, Math.sin(a) * d * 0.8, r * 3, r * 0.6, a, 0, 7); g.fill();
      }
    }
    g.restore();
  };
  splat(0, 0, 'rgba(255,255,255,0.95)', 26);
  splat(h, 0, 'rgba(255,255,255,0.95)', 40);
  splat(0, h, 'rgba(255,255,255,0.95)', 18);
  // scorch
  g.save(); g.translate(h + h / 2, h + h / 2);
  for (let i = 0; i < 30; i++) {
    const a = R() * 6.28, d = R() * h * 0.2, r = h * (0.08 + R() * 0.15);
    const gr = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r);
    gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, 7); g.fill();
  }
  g.restore();
  return tex(c, { srgb: false });
}

// Tracer streak: bright head fading to the tail along +x.
export function makeTracerTexture() {
  const [c, g] = canvas(128, 16);
  const gr = g.createLinearGradient(0, 0, 128, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 16);
  const v = g.createLinearGradient(0, 0, 0, 16);
  v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, 128, 16);
  return tex(c, { srgb: false, mips: false });
}

// Ring for shockwaves / telegraphs.
export function makeRingTexture(size = 256) {
  const [c, g] = canvas(size);
  const gr = g.createRadialGradient(size / 2, size / 2, size * 0.30, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.72, 'rgba(255,255,255,.35)');
  gr.addColorStop(0.9, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

// Filled disc with soft edge (telegraph area, light pools).
export function makeDiscTexture(size = 256, inner = 0.0) {
  const [c, g] = canvas(size);
  const gr = g.createRadialGradient(size / 2, size / 2, size * inner * 0.5, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

// Accretion disc for a singularity: three spiral arms that fade toward the rim, a bright inner ring.
export function makeSwirlTexture(size = 256) {
  const [c, g] = canvas(size);
  const h = size / 2;
  g.translate(h, h);
  for (let arm = 0; arm < 3; arm++) {
    for (let i = 0; i < 120; i++) {
      const k = i / 120, r = size * (0.11 + 0.36 * k), a = arm * (Math.PI * 2 / 3) + k * 4.4;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, w = size * (0.035 + 0.05 * (1 - k)), al = 0.06 + 0.42 * (1 - k);
      const gr = g.createRadialGradient(x, y, 0, x, y, w);
      gr.addColorStop(0, `rgba(255,255,255,${al.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, w, 0, Math.PI * 2); g.fill();
    }
  }
  const ring = g.createRadialGradient(0, 0, size * 0.07, 0, 0, size * 0.2);
  ring.addColorStop(0, 'rgba(255,255,255,0)'); ring.addColorStop(0.45, 'rgba(255,255,255,.85)'); ring.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = ring; g.fillRect(-h, -h, size, size);
  return tex(c, { srgb: false });
}

// Building facade with window grid; emissive twin marks a few lit windows.
export function makeFacadeTextures(seed, base = '#3a3632', frost = false) {
  const R = mulberry32(seed);
  const [c, g] = canvas(256);
  const [ec, eg] = canvas(256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  noiseSpeckleRect(g, R, 0, 0, 256, 256, 3500, ['rgba(0,0,0,.4)', 'rgba(255,255,255,.08)', 'rgba(40,30,20,.5)'], 1, 3);
  // floor lines
  g.fillStyle = 'rgba(0,0,0,.35)';
  for (let y = 0; y < 256; y += 64) g.fillRect(0, y + 60, 256, 4);
  eg.fillStyle = '#000'; eg.fillRect(0, 0, 256, 256);
  for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
    const x = fx * 64 + 14, y = fy * 64 + 14;
    const lit = R() < 0.14, broken = R() < 0.25;
    g.fillStyle = '#0b0d10'; g.fillRect(x - 2, y - 2, 40, 40);
    g.fillStyle = broken ? '#050505' : '#141a20'; g.fillRect(x, y, 36, 36);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + 17, y, 2, 36); g.fillRect(x, y + 17, 36, 2);
    if (lit) {
      const warm = R() < 0.7;
      eg.fillStyle = warm ? '#ffb15a' : '#9fc4ff'; eg.fillRect(x, y, 36, 36);
      eg.fillStyle = 'rgba(0,0,0,.6)'; eg.fillRect(x + 17, y, 2, 36); eg.fillRect(x, y + 17, 36, 2);
      g.fillStyle = warm ? '#a8743c' : '#6d86a8'; g.fillRect(x, y, 36, 36);
    }
    if (R() < 0.2) { g.fillStyle = 'rgba(70,50,30,.9)'; g.fillRect(x, y + 20 + R() * 10, 36, 16); } // boarded
    if (frost) { // snow on the sill, frost creeping up the glass
      g.fillStyle = 'rgba(226,234,244,.95)'; g.fillRect(x - 3, y + 36, 42, 4);
      const gr = g.createLinearGradient(0, y + 36, 0, y + 22); gr.addColorStop(0, 'rgba(200,220,240,.35)'); gr.addColorStop(1, 'rgba(200,220,240,0)');
      g.fillStyle = gr; g.fillRect(x, y + 22, 36, 14);
    }
  }
  if (frost) { g.fillStyle = 'rgba(226,234,244,.8)'; for (let y = 0; y < 256; y += 64) g.fillRect(0, y + 58, 256, 2); }
  // grime streaks
  for (let i = 0; i < 25; i++) {
    const x = R() * 256; const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(0,0,0,.0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = gr; g.fillRect(x, R() * 128, 2 + R() * 5, 256);
  }
  const map = tex(c); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const emap = tex(ec); emap.wrapS = emap.wrapT = THREE.RepeatWrapping;
  return { map, emap };
}

// Wooden crate face.
export function makeCrateTexture() {
  const R = mulberry32(5);
  const [c, g] = canvas(128);
  g.fillStyle = '#5a4126'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4f3920' : '#634a2c'; g.fillRect(0, i * 16, 128, 15); }
  noiseSpeckleRect(g, R, 0, 0, 128, 128, 1500, ['rgba(0,0,0,.3)', 'rgba(255,220,160,.08)'], 1, 2);
  g.strokeStyle = '#2b1d0e'; g.lineWidth = 10; g.strokeRect(5, 5, 118, 118);
  g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.stroke();
  return tex(c);
}

// Fog wisp texture (very soft noise blob).
export function makeWispTexture(size = 128) {
  const R = mulberry32(3);
  const [c, g] = canvas(size);
  for (let i = 0; i < 40; i++) {
    const x = size / 2 + (R() - 0.5) * size * 0.6, y = size / 2 + (R() - 0.5) * size * 0.35, r = size * (0.08 + R() * 0.18);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return tex(c, { srgb: false });
}
