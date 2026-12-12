# Gameplay bugs: start car pointed off the road, the world never reset on New Game / Load (creatures,
# fires, graves, Doc, the open Hollow gate, missing townsfolk all carried over), endless pickpocketing of
# the same person, fractional cash from the payphone, NPCs walking through the depot, the Hand always
# forced to the square, things standing on the river bed, invisible payphones, a motel with no Room 9.
EDITS = [
# ---------- start: the rustbucket faces down Highway 22 in the eastbound lane (was 18 degrees off, on the shoulder)
(r'''    const car = spawnOwned(rec, -330, 27.5, Math.PI / 2 + 0.16);
    teleport(-330, 27.5, Math.PI / 2);''',
 r'''    const car = spawnOwned(rec, -330, 25.9, Math.atan2(80, 13));
    teleport(-330, 25.9, Math.atan2(80, 13));'''),
# ---------- full world reset
(r'''  function newGame() {
    resetState();''',
 r'''  // remove everything a previous session left alive in the world so New Game / Load start clean
  function resetWorld() {
    for (const e of PA.ents) {
      G.scene.remove(e.root);
      if (e.traces) G.scene.remove(e.traces);
      e.dead = true;
    }
    PA.ents = [];
    for (const p of PA.pickups) G.scene.remove(p.mesh);
    PA.pickups = [];
    for (const r of PA.rings) G.scene.remove(r.mesh);
    PA.rings = [];
    for (const f of PA.flares) G.scene.remove(f.mesh);
    PA.flares = [];
    for (const p of PA.projs) G.scene.remove(p.mesh);
    PA.projs = [];
    for (const b of PA.bursts) G.scene.remove(b.s);
    PA.bursts = [];
    Object.assign(PA, { trainRan: -1, squatchDay: -1, owlDay: -1, marshWispsNight: -1, shadowT: 8 });
    teardownRitual();
    for (const f of Q.fires || []) G.scene.remove(f.group);
    for (const o of [Q.grave, Q.uvPrints]) if (o) G.scene.remove(o);
    for (const h of [Q.kayleighFig, Q.doc]) if (h) G.scene.remove(h.root);
    Q = { lodge: [], fire: null, kayleighFig: null, uvPrints: null, ritualNight: -1, bossSpawned: false, dialogueHooks: [] };
    BOSS.e = null;
    BOSS.phase = 0;
    BOSS.stunT = 0;
    DIG.active = null;
    DIG.t = 0;
    if (W.rootsWall) W.rootsWall.visible = true;
    if (W.rootsBox && !W.boxes.includes(W.rootsBox)) W.boxes.push(W.rootsBox);
    for (const c of NP.list) {
      Object.assign(c, { opinion: 0, missing: false, shifted: false, forceLoc: null, pickedDay: null, errand: null, crime: null, couch: false, hidden: false, downT: 0, fleeT: 0, callT: 0, talkT: 0, say: null, sayT: 0, state: "inside", path: null, dest: null, seenCrimes: {}, zoneSeen: {}, lastChat: -1, lastRead: -1, lastFlirt: -1, lastIntim: -1, lastBribe: -1 });
      c.knows = /* @__PURE__ */ new Set([...c.def.rumors || [], ...c.def.secret ? [c.def.secret] : []]);
      c.setVisible(false);
    }
    Object.assign(PO, { reyesAlly: false, recognized: {}, wadeBlind: -1, troopers: 0, bustT: 0, bustUnit: null, factN: 0 });
    for (const u of PO.units) if (u.downT > 0) u.downT = 0.01;
    clearHeat(false);
    if (V.player) {
      V.player.remove();
      V.player = null;
    }
  }
  function newGame() {
    resetState();
    resetWorld();'''),
(r'''    if (!d) return false;
    resetState();
    for (const k in d) if (!["v", "player", "npcs", "police", "pa"].includes(k)) G[k] = d[k];''',
 r'''    if (!d) return false;
    resetState();
    resetWorld();
    for (const k in d) if (!["v", "player", "npcs", "police", "pa"].includes(k)) G[k] = d[k];'''),
(r'''  var Q = { lodge: [], fire: null, kayleighFig: null, uvPrints: null, ritualNight: -1, bossSpawned: false, dialogueHooks: [] };''',
 r'''  var Q = { lodge: [], fire: null, kayleighFig: null, uvPrints: null, ritualNight: -1, bossSpawned: false, dialogueHooks: [] };
  var PAYPHONES = [[-111.3, 31.15, 0], [-91, 66.85, Math.PI], [-190, -130.85, 0]];'''),
# ---------- pickpocketing: one lift per person per day
(r'''  function pickpocket(c) {
    let p = 0.55''',
 r'''  function pickpocket(c) {
    if (c.pickedDay === G.day) {
      emit("toast", { t: `${c.name}'s pockets are empty. You already cleaned them out today.`, c: "info" });
      return false;
    }
    let p = 0.55'''),
(r'''      if (crouch && behind && c.state !== "down") out.push({ x: c.x, z: c.z, r: 2.2, npc: c, label: `Pickpocket ${c.name}`, kind: "pickpocket", prio: 2 });''',
 r'''      if (crouch && behind && c.state !== "down") out.push({ x: c.x, z: c.z, r: 2.2, npc: c, label: c.pickedDay === G.day ? `${c.name} (pockets already picked)` : `Pickpocket ${c.name}`, kind: "pickpocket", prio: 2 });'''),
# ---------- payphone tip: whole dollars (50 cents left the wallet at $159.50 forever)
(r'''tag: cd > G.day * 1440 + G.time ? "Dispatch is suspicious — wait a few hours" : "50¢ · pulls cops there", disabled: cd > G.day * 1440 + G.time || G.cash < 1, act: () => {
      G.cash -= 0.5;''',
 r'''tag: cd > G.day * 1440 + G.time ? "Dispatch is suspicious — wait a few hours" : "$1 · pulls cops there", disabled: cd > G.day * 1440 + G.time || G.cash < 1, act: () => {
      G.cash -= 1;'''),
(r'''      for (const [x, z] of [[-112, 32], [-40, 66], [-190, -128]]) if (dist2(px, pz, x, z) < 9) out.push({ x, z, r: 2.4, label: "Use the payphone", kind: "payphone", prio: 1 });''',
 r'''      for (const [x, z, ry] of PAYPHONES) {
        const ix = x + Math.sin(ry) * 0.8, iz = z + Math.cos(ry) * 0.8;
        if (dist2(px, pz, ix, iz) < 9) out.push({ x: ix, z: iz, r: 2.4, label: "Use the payphone", kind: "payphone", prio: 1 });
      }'''),
# ---------- the Hand picks a new haunt once every third hour (it re-rolled every frame and always landed on the square)
(r'''      if (c && !c.missing && Math.floor(h2) % 3 === 0 && c.forceLoc !== "square" && c.state !== "talk") c.forceLoc = pick(["square", "platform"]);''',
 r'''      const hk = G.day * 24 + Math.floor(h2);
      if (c && !c.missing && Math.floor(h2) % 3 === 0 && Q.shiftPick !== hk && c.state !== "talk") {
        Q.shiftPick = hk;
        c.forceLoc = pick(["square", "platform"]);
      }'''),
# ---------- footpath around the depot's east end to the platform (Ike walked through the building)
(r'''    let prev = -1;
    const first = nodeAt(W.campLoop[0][0], W.campLoop[0][1]);''',
 r'''    {
      const ids = [[-185, -125], [-184.2, -130], [-184.2, -148], [-196, -147.6], [-205, -147.6], [-214, -147.6]].map(([x, z]) => nodeAt(x, z));
      for (let i = 1; i < ids.length; i++) N[ids[i]].trail = true;
      for (let i = 0; i < ids.length - 1; i++) link(ids[i], ids[i + 1]);
    }
    let prev = -1;
    const first = nodeAt(W.campLoop[0][0], W.campLoop[0][1]);'''),
# ---------- things that stand in the river wade in it instead of walking along the bottom
(r'''  function inRiverWater(x, z) {
    return riverDist(x, z) < RIVER_HW + 4 && groundY(x, z) < WATER_Y - 0.05;
  }''',
 r'''  function inRiverWater(x, z) {
    return riverDist(x, z) < RIVER_HW + 4 && groundY(x, z) < WATER_Y - 0.05;
  }
  function standY(x, z) {
    const g = groundY(x, z);
    return g < WATER_Y - 1 && riverDist(x, z) < RIVER_HW + 4 ? WATER_Y - 1 : g;
  }'''),
(r'''        e.y = groundY(e.x, e.z) + 0.25 + Math.sin(e.t * 2) * 0.15;''',
 r'''        e.y = standY(e.x, e.z) + 0.25 + Math.sin(e.t * 2) * 0.15;'''),
(r'''          e.y = groundY(e.x, e.z) + 1.5 + Math.sin(e.t * 1.7) * 0.4;''',
 r'''          e.y = Math.max(groundY(e.x, e.z), WATER_Y) + 1.5 + Math.sin(e.t * 1.7) * 0.4;'''),
(r'''        const r = collideCircle(e.x, e.z, 0.4, { noWater: e.type !== "shifter" });
        e.x = r.x;
        e.z = r.z;
        e.y = groundY(e.x, e.z);''',
 r'''        const r = collideCircle(e.x, e.z, 0.4, { noWater: e.type !== "shifter" });
        e.x = r.x;
        e.z = r.z;
        e.y = standY(e.x, e.z);'''),
(r'''    u.y = groundY(u.x, u.z);
    OBSTACLES.push(u);''',
 r'''    u.y = standY(u.x, u.z);
    OBSTACLES.push(u);'''),
(r'''      c.y = groundY(c.x, c.z);
      OBSTACLES.push(c);
      if (doPerc && !far && pp) perceive(c);''',
 r'''      c.y = standY(c.x, c.z);
      OBSTACLES.push(c);
      if (doPerc && !far && pp) perceive(c);'''),
# ---------- the Lucky Pine has nine rooms; Room 9 (Doc's old room, yours) actually exists now
(r'''          for (let i = 0; i < 8; i++) {
            const dx = x - w / 2 + 9 + i * 6;''',
 r'''          for (let i = 0; i < 9; i++) {
            const dx = x - w / 2 + 9 + i * 5.5;'''),
(r'''            if (i + 1 === 9 - 1) W.room9 = { x: dx, z: z - d / 2 - 2.2 };''',
 r'''            if (i + 1 === 9) W.room9 = { x: dx, z: z - d / 2 - 2.2 };'''),
# ---------- payphones you can see
(r'''  function buildLandmarks(scene2, b) {
    for (const br of BRIDGES) buildBridge(scene2, b, br);''',
 r'''  function buildPayphone(b, x, z, ry) {
    const fx = Math.sin(ry), fz = Math.cos(ry), sx = Math.cos(ry), sz = -Math.sin(ry), y = groundY(x, z);
    const at = (o, s = 0) => [x + fx * o + sx * s, z + fz * o + sz * s];
    let [px, pz] = at(0);
    b.box(0.74, 1.2, 0.08, 10133416, px, y + 0.9, pz, ry);
    [px, pz] = at(0.15);
    b.box(0.46, 0.72, 0.22, 2771594, px, y + 1.02, pz, ry);
    [px, pz] = at(0.28);
    b.box(0.26, 0.22, 0.04, 13158600, px, y + 1.36, pz, ry);
    b.box(0.22, 0.08, 0.06, 1315860, px, y + 1.12, pz, ry);
    [px, pz] = at(0.2, -0.31);
    b.box(0.09, 0.44, 0.1, 1315860, px, y + 1.05, pz, ry);
    [px, pz] = at(0.2);
    b.box(0.86, 0.1, 0.44, 10133416, px, y + 2.1, pz, ry);
    const s = makeSign("PHONE", 0.17, { color: "#e8f0ff", bg: "#1d3f8a", size: 40, font: "Arial", lit: true });
    [px, pz] = at(0.43);
    s.position.set(px, y + 2.02, pz);
    s.rotation.y = ry;
    signs.push(s);
    addBox(x - 0.45, z - 0.45, x + 0.45, z + 0.45, 2.2, null);
  }
  function buildLandmarks(scene2, b) {
    for (const br of BRIDGES) buildBridge(scene2, b, br);
    for (const [x, z, ry] of PAYPHONES) buildPayphone(b, x, z, ry);'''),
]
