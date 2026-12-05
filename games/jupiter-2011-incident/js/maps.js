/* THE JUPITER 2011 INCIDENT — level layouts.
   Built with a tiny DSL so rooms/doors/lights are named and easy to tweak. */
(function () {
  'use strict';
  const JI = window.JI;

  class MB {
    constructor(w, h, base) {
      this.w = w;
      this.h = h;
      this.wall = new Array(w * h).fill(base.wall || null);
      this.floor = new Array(w * h).fill(base.floor || null); // null = void (abyss)
      this.ceil = new Array(w * h).fill(base.ceil || null); // null = open sky
      this.doors = [];
      this.lights = [];
      this.marks = {};
      this.regions = {};
      this.uses = {}; // "x,y" -> label (wall interactions, resolved by story)
    }
    i(x, y) {
      return y * this.w + x;
    }
    carve(x1, y1, x2, y2, floor, ceil = undefined) {
      for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++) {
          const k = this.i(x, y);
          this.wall[k] = null;
          if (floor !== undefined) this.floor[k] = floor;
          if (ceil !== undefined) this.ceil[k] = ceil;
        }
      return this;
    }
    walls(x1, y1, x2, y2, tex) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.wall[this.i(x, y)] = tex;
      return this;
    }
    set(x, y, tex) {
      this.wall[this.i(x, y)] = tex;
      return this;
    }
    // set wall texture only where a wall already exists (re-skin a boundary)
    skin(x1, y1, x2, y2, tex) {
      for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++) if (this.wall[this.i(x, y)]) this.wall[this.i(x, y)] = tex;
      return this;
    }
    floorAt(x1, y1, x2, y2, f) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.floor[this.i(x, y)] = f;
      return this;
    }
    ceilAt(x1, y1, x2, y2, c) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.ceil[this.i(x, y)] = c;
      return this;
    }
    door(x, y, tex, opts = {}) {
      this.wall[this.i(x, y)] = null;
      this.doors.push(Object.assign({ x, y, tex, id: opts.id || x + ',' + y }, opts));
      return this;
    }
    light(x, y, col, radius = 5, group = 'base', intensity = 1) {
      this.lights.push({ x, y, col, radius, group, intensity });
      return this;
    }
    mark(name, x, y, a = 0) {
      this.marks[name] = { x, y, a };
      return this;
    }
    region(name, x1, y1, x2, y2) {
      this.regions[name] = [x1, y1, x2, y2];
      return this;
    }
    use(x, y, label) {
      this.uses[x + ',' + y] = label;
      return this;
    }
    done(extra) {
      return Object.assign(
        {
          w: this.w,
          h: this.h,
          wall: this.wall,
          floor: this.floor,
          ceil: this.ceil,
          doors: this.doors,
          lights: this.lights,
          marks: this.marks,
          regions: this.regions,
          uses: this.uses,
        },
        extra
      );
    }
  }

  const deg = (d) => (d * Math.PI) / 180;
  // angle convention: 0 = east (+x), 90deg = south (+y)
  const EAST = 0, SOUTH = deg(90), WEST = deg(180), NORTH = deg(270);

  // ---------------------------------------------------------------
  // THE KEYSTONE (ship interior) — chapters 1 and 4
  // ---------------------------------------------------------------
  function ship(dark) {
    const m = new MB(36, 16, { wall: 'hull', floor: 'fShip', ceil: dark ? 'cShipDark' : 'cShip' });
    // engine room (aft / west)
    m.carve(1, 1, 5, 14, 'fShip');
    m.skin(0, 1, 0, 14, 'engine');
    for (const [x, y] of [[2, 2], [4, 2], [2, 4], [4, 4], [2, 11], [4, 11], [2, 13], [4, 13]]) m.set(x, y, 'engine');
    m.door(6, 7, 'door', { id: 'engine' });
    m.set(6, 8, 'signEngine');
    // central spine corridor
    m.carve(7, 7, 30, 8, 'fShip');
    // north side: lab, airlock, emergency locker, storage
    m.carve(7, 1, 13, 5, 'fShip');
    m.skin(7, 0, 13, 0, 'lab');
    m.set(8, 3, 'lab').set(12, 3, 'lab');
    m.door(10, 6, 'door', { id: 'lab' });
    m.set(9, 6, 'signLab');
    m.carve(15, 1, 17, 5, 'fCargo');
    m.set(16, 0, 'hatch');
    m.door(16, 6, 'doorAirlock', { id: 'airlock' });
    m.set(15, 6, 'hullB').set(17, 6, 'hullB');
    m.carve(19, 2, 22, 5, 'fShip');
    m.door(20, 6, 'doorLocker', { id: 'locker', locked: true });
    m.carve(24, 1, 29, 5, 'fCargo');
    m.set(25, 2, 'crates').set(28, 4, 'crates');
    m.door(26, 6, 'door', { id: 'storage' });
    // south side: bunks, mess, cargo (the back room)
    m.carve(7, 10, 12, 14, 'fCarpet');
    m.skin(7, 15, 12, 15, 'bunk');
    m.skin(6, 10, 6, 14, 'bunk');
    m.door(9, 9, 'door', { id: 'bunks' });
    m.set(10, 9, 'signBunks');
    m.carve(14, 10, 21, 14, 'fTile');
    m.skin(14, 15, 21, 15, 'galley');
    m.door(17, 9, 'door', { id: 'mess' });
    m.set(16, 9, 'signMess');
    m.carve(23, 10, 29, 14, 'fCargo');
    m.skin(23, 15, 29, 15, 'crates');
    m.set(24, 11, 'crates').set(28, 12, 'crates');
    m.door(26, 9, 'doorNoEntry', { id: 'cargo' });
    m.set(25, 9, 'signCargo');
    // bridge (fore / east)
    m.carve(31, 2, 34, 13, 'fBridge');
    m.carve(30, 7, 30, 8, 'fBridge');
    m.skin(31, 1, 34, 1, 'console');
    m.skin(31, 14, 34, 14, 'console');
    m.skin(35, 2, 35, 13, 'window');
    m.set(30, 6, 'signBridge').set(30, 9, 'signBridge');

    m.use(16, 0, 'hatch');

    m.mark('bunk', 8.6, 12.2, NORTH)
      .mark('speed', 18.5, 12.6)
      .mark('treadmill', 19.6, 13.4)
      .mark('mateo', 10.5, 2.4)
      .mark('joe', 27.4, 13.2)
      .mark('joeCrate', 27.4, 13.6)
      .mark('kreek', 33.2, 7.5)
      .mark('bridgeCase', 32.4, 7.5)
      .mark('bridgeSpeed', 32.6, 5.2)
      .mark('bridgeMateo', 32.6, 10.0)
      .mark('bridgeJoe', 31.6, 11.6)
      .mark('airlockIn', 16, 3.2, SOUTH)
      .mark('locker', 20.5, 3.4)
      .mark('headset', 33.6, 8.2)
      .mark('puddings', 25.4, 13.4)
      .mark('notebook', 27.9, 13.9)
      .mark('storageSnack', 27.0, 2.2)
      .mark('engineSnack', 3.0, 7.5)
      .mark('labSnack', 12.4, 1.6)
      .mark('messSnack', 15.0, 13.6)
      .mark('bunkSnack', 11.5, 13.6);

    m.region('bunks', 7, 10, 12, 14)
      .region('mess', 14, 10, 21, 14)
      .region('lab', 7, 1, 13, 5)
      .region('cargo', 23, 10, 29, 14)
      .region('bridge', 31, 2, 34, 13)
      .region('bridgeDoor', 28, 7, 31, 8)
      .region('spineEast', 22, 7, 29, 8)
      .region('spineWest', 7, 7, 14, 8)
      .region('airlock', 15, 1, 17, 5)
      .region('lockerRoom', 19, 2, 22, 5);

    if (!dark) {
      for (let x = 8; x <= 29; x += 4) m.light(x + 0.5, 7.5, [0.5, 0.56, 0.62], 4.5);
      m.light(9.5, 12, [0.62, 0.55, 0.42], 5);
      m.light(17.5, 12, [0.7, 0.66, 0.58], 6);
      m.light(10, 3, [0.45, 0.66, 0.78], 5.5);
      m.light(16, 3, [0.35, 0.6, 0.38], 4);
      m.light(20.5, 3.5, [0.65, 0.18, 0.12], 3.5);
      m.light(26.5, 3, [0.42, 0.42, 0.46], 4.5);
      m.light(26, 12, [0.4, 0.36, 0.3], 5);
      m.light(3, 7.5, [0.85, 0.45, 0.18], 7);
      m.light(33, 7.5, [0.32, 0.5, 0.78], 6.5);
      m.light(34.5, 7.5, [0.55, 0.42, 0.3], 5);
      for (const L of m.lights) L.intensity = 1.45;
      return m.done({ name: 'ship', sky: 'space', ambient: [0.3, 0.31, 0.34], fog: [0, 0, 0], fogDensity: 0.03 });
    }
    // dark: red emergency strobes + a dying light or two
    for (const [x, y] of [[8.5, 7.5], [15.5, 7.5], [22.5, 7.5], [29.5, 7.5], [17.5, 12], [26, 12], [33, 4], [33, 11], [16, 3], [20.5, 3.5], [10, 3], [3, 7.5], [9.5, 12]])
      m.light(x, y, [0.75, 0.08, 0.05], 4.5, 'alarm');
    m.light(26, 12.5, [0.25, 0.5, 0.55], 3, 'flicker');
    m.light(34.5, 7.5, [0.5, 0.36, 0.22], 4.5);
    m.light(3, 7.5, [0.6, 0.3, 0.1], 5, 'flicker');
    return m.done({ name: 'shipDark', sky: 'atmos', ambient: [0.035, 0.03, 0.032], fog: [0, 0, 0], fogDensity: 0.09 });
  }

  // ---------------------------------------------------------------
  // THE KEYRING — WEST (chapter 2: Mateo)
  // ---------------------------------------------------------------
  function keyringWest() {
    const m = new MB(46, 24, {});
    // crash platform + the Keystone wreck
    m.carve(30, 9, 44, 20, 'fPlate');
    m.walls(36, 12, 42, 17, 'exterior');
    m.set(36, 14, 'exteriorHatch');
    m.use(36, 14, 'shipHatch');
    // the Teeth: long corridor west
    m.carve(14, 14, 29, 15, 'fGrate');
    for (let x = 14; x <= 29; x++) {
      if (x % 5 !== 2) m.set(x, 13, 'tooth');
      if (x % 6 !== 4) m.set(x, 16, 'tooth');
    }
    // junction
    m.carve(10, 12, 13, 17, 'fPlate');
    m.carve(12, 16, 13, 19, 'fPlate'); // little overlook
    // the Lock chamber (covered)
    m.walls(1, 11, 9, 18, 'ironFlat');
    m.carve(2, 12, 8, 17, 'fPlate', 'cIron');
    m.carve(9, 14, 9, 15, 'fPlate', 'cIron');
    m.set(1, 14, 'keyhole').set(1, 15, 'keyhole');
    m.use(1, 14, 'keyhole');
    m.use(1, 15, 'keyhole');
    // North Walk (gated)
    m.carve(11, 3, 12, 11, 'fGrate');
    for (let y = 5; y <= 10; y++) {
      if (y !== 8) m.set(10, y, 'tooth');
      if (y !== 6) m.set(13, y, 'tooth');
    }
    m.walls(11, 11, 12, 11, 'gate'); // closes behind Mateo (opened by story)
    // the Nest (covered, hive walls)
    m.walls(2, 1, 10, 8, 'hive');
    m.carve(3, 2, 9, 7, 'fKeys', 'cIron');
    m.carve(10, 4, 10, 5, 'fKeys', 'cIron');
    // High Walk east (gated until the key is taken)
    m.carve(11, 2, 33, 3, 'fGrate');
    m.walls(13, 2, 13, 3, 'gate');
    for (let x = 15; x <= 31; x++) {
      if (x % 4 === 1) m.set(x, 1, 'tooth');
      if (x % 5 === 3 && x < 31) m.set(x, 4, 'tooth');
    }
    m.carve(32, 2, 33, 10, 'fGrate');
    for (let y = 4; y <= 8; y++) if (y % 2) m.set(34, y, 'tooth');

    m.mark('start', 33.5, 14.5, WEST)
      .mark('mateoStart', 33.5, 15.6)
      .mark('junction', 11.5, 14.5)
      .mark('mateoGate', 11.5, 10.5)
      .mark('mateoGone', 11.5, 7)
      .mark('lock', 3.5, 14.5)
      .mark('lockStand', 5.5, 14.5, WEST)
      .mark('helmet', 11.5, 6.4)
      .mark('kiesScare', 11.5, 2.6)
      .mark('kiesScareClose', 11.5, 4.2)
      .mark('nestDoor', 10.5, 4.5)
      .mark('pile', 5.5, 4.5)
      .mark('keyOnPile', 5.5, 4.4)
      .mark('nestKies1', 4.0, 3.0)
      .mark('nestKies2', 4.5, 6.6)
      .mark('nestKies3', 7.8, 6.6)
      .mark('walkKies', 24.5, 2.5)
      .mark('lair1', 2.5, 16.5)
      .mark('lair2', 4.0, 2.5)
      .mark('battery1', 12.6, 18.6)
      .mark('battery2', 8.0, 12.6)
      .mark('battery3', 20.5, 2.5)
      .mark('battery4', 32.6, 9.4)
      .mark('snack1', 2.6, 17.3)
      .mark('snack2', 27.8, 14.4)
      .mark('snack3', 9.4, 2.4)
      .mark('hatch', 35.2, 14.5);
    m.region('teethEnd', 13, 13, 16, 16)
      .region('junction', 10, 12, 13, 17)
      .region('lockIn', 2, 12, 6, 17)
      .region('northWalk', 11, 5, 12, 8)
      .region('helmet', 11, 6, 12, 7)
      .region('northTop', 11, 2, 12, 4)
      .region('nest', 3, 2, 9, 7)
      .region('highWalk', 14, 2, 31, 3)
      .region('platform', 30, 9, 35, 20)
      .region('hatch', 34, 13, 35, 16);

    for (const x of [17, 23, 29]) m.light(x, 2.5, [0.85, 0.66, 0.38], 3.8);
    m.light(32.5, 6, [0.85, 0.66, 0.38], 3.8);
    m.light(35.5, 14.5, [0.4, 0.75, 0.45], 3); // hatch status light
    m.light(2.2, 14.5, [0.2, 0.7, 0.75], 5); // keyhole glow
    m.light(6, 4.5, [0.12, 0.45, 0.5], 4.5); // nest
    m.light(38, 10, [0.7, 0.45, 0.3], 6); // wreck fire glow
    return m.done({
      name: 'west',
      sky: 'atmos',
      ambient: [0.16, 0.12, 0.09],
      fog: [0.3, 0.19, 0.12],
      fogDensity: 0.075,
      lamps: [[17, 2.5], [23, 2.5], [29, 2.5], [32.5, 6]],
    });
  }

  // ---------------------------------------------------------------
  // THE KEYRING — EAST (chapter 3: Speed + KreekCraft's mayday)
  // ---------------------------------------------------------------
  function keyringEast() {
    const m = new MB(46, 26, {});
    // crash platform with the wreck on the west side
    m.carve(1, 8, 13, 19, 'fPlate');
    m.walls(2, 11, 7, 16, 'exterior');
    m.set(7, 13, 'exteriorHatch');
    m.use(7, 13, 'shipHatch');
    // the Bit: zig-zag walkway
    m.carve(14, 13, 17, 14, 'fGrate');
    m.carve(16, 5, 17, 12, 'fGrate');
    m.carve(18, 5, 27, 6, 'fGrate');
    m.carve(26, 7, 27, 17, 'fGrate');
    m.carve(28, 16, 31, 17, 'fGrate');
    for (const [x, y] of [[15, 12], [15, 10], [18, 9], [18, 11], [19, 7], [21, 4], [23, 7], [24, 4], [25, 8], [28, 9], [28, 12], [25, 14], [29, 18], [30, 15]])
      m.set(x, y, 'tooth');
    // a side ledge with supplies
    m.carve(20, 9, 23, 11, 'fPlate');
    m.carve(24, 10, 25, 10, 'fGrate');
    // the Bow: round platform
    const cx = 38, cy = 14, r = 6.4;
    for (let y = 0; y < 26; y++)
      for (let x = 30; x < 46; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r) m.carve(x, y, x, y, 'fPlate');
    m.set(40, 11, 'tooth').set(36, 17, 'tooth').set(41, 16, 'tooth');
    m.set(38, 14, 'keyhole');

    m.mark('start', 10.5, 13.5, EAST)
      .mark('speed', 36.2, 13.6)
      .mark('speedLook', 43, 14)
      .mark('speedRun1', 30.5, 16.5)
      .mark('speedRun2', 26.5, 16.5)
      .mark('speedRun3', 26.5, 8.5)
      .mark('speedGone', 26.5, 6.2)
      .mark('radio', 26.5, 7.8)
      .mark('fuel', 27.4, 7.3)
      .mark('kies1', 18.5, 5.5)
      .mark('kies2', 16.5, 9.0)
      .mark('kies3', 22.0, 10.4)
      .mark('kies4', 14.6, 13.6)
      .mark('lair1', 43.0, 14.5)
      .mark('lair2', 22.5, 9.5)
      .mark('battery1', 22.8, 10.6)
      .mark('battery2', 16.5, 7.2)
      .mark('battery3', 31.0, 16.6)
      .mark('snack1', 20.6, 9.4)
      .mark('snack2', 43.2, 14.6)
      .mark('snack3', 12.6, 18.4)
      .mark('hatch', 8.2, 13.5);
    m.region('bow', 32, 9, 44, 19)
      .region('bowEdge', 30, 15, 33, 18)
      .region('cornerReturn', 26, 11, 27, 16)
      .region('radio', 26, 7, 27, 9)
      .region('mayday', 12, 8, 15, 19)
      .region('hatch', 7, 12, 9, 15);
    m.light(38.5, 14.5, [0.2, 0.7, 0.75], 4);
    m.light(22, 10, [0.85, 0.66, 0.38], 3.5);
    m.light(5, 9.5, [0.7, 0.45, 0.3], 6);
    m.light(8.3, 13.5, [0.4, 0.75, 0.45], 3);
    return m.done({
      name: 'east',
      sky: 'storm',
      ambient: [0.13, 0.1, 0.09],
      fog: [0.24, 0.16, 0.12],
      fogDensity: 0.07,
      storm: true,
      lamps: [[22, 10]],
    });
  }

  // ---------------------------------------------------------------
  // THE LANDING PAD (chapter 5: I GOT A GUN!)
  // ---------------------------------------------------------------
  function landingPad() {
    const m = new MB(40, 42, {});
    // crash platform + wreck (south)
    m.carve(12, 29, 27, 34, 'fPlate');
    m.walls(15, 35, 24, 40, 'exterior');
    m.carve(12, 35, 14, 37, 'fPlate');
    m.carve(25, 35, 27, 37, 'fPlate');
    m.set(19, 35, 'exteriorHatch');
    // the shaft north
    m.carve(18, 13, 21, 28, 'fGrate');
    for (let y = 13; y <= 28; y++) {
      if (y % 4 !== 1) m.set(17, y, 'tooth');
      if (y % 4 !== 3) m.set(22, y, 'tooth');
    }
    // arena halfway up
    m.carve(11, 18, 28, 24, 'fPlate');
    for (const [x, y] of [[14, 20], [25, 20], [14, 23], [25, 22], [19, 21]]) m.set(x, y, 'tooth');
    m.carve(17, 18, 22, 24, 'fPlate');
    m.set(19, 21, 'keyhole');
    // side alcoves with ammo
    m.carve(8, 20, 10, 22, 'fPlate', 'cIron');
    m.walls(7, 19, 7, 23, 'ironFlat').walls(8, 19, 10, 19, 'ironFlat').walls(8, 23, 10, 23, 'ironFlat');
    m.carve(29, 20, 31, 22, 'fPlate', 'cIron');
    m.walls(32, 19, 32, 23, 'ironFlat').walls(29, 19, 31, 19, 'ironFlat').walls(29, 23, 31, 23, 'ironFlat');
    // the landing pad (north)
    const cx = 20, cy = 7, r = 7.2;
    for (let y = 0; y < 16; y++)
      for (let x = 10; x < 31; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r) m.carve(x, y, x, y, 'fPlate');
    m.carve(18, 12, 21, 14, 'fGrate');
    for (const [x, y] of [[14, 6], [26, 6], [15, 10], [25, 10]]) m.set(x, y, 'tooth');

    m.mark('start', 19.5, 33.2, NORTH)
      .mark('arenaIn', 19.5, 26.5)
      .mark('shaftTop', 19.5, 15.0)
      .mark('padIn', 19.5, 12.2, NORTH)
      .mark('ship', 20.0, 3.6)
      .mark('joe', 20.0, 5.4)
      .mark('keyDrop', 20.0, 8.4)
      .mark('stand', 20.0, 11.0, NORTH);
    const k = [
      [12.5, 18.8], [27, 18.8], [12.6, 23.8], [27.4, 23.6], [19.5, 18.4], [20.5, 23.6],
      [19, 14.2], [20.6, 16.5], [13.5, 6.5], [26.4, 7.5], [16, 3], [24, 3], [14.2, 10.2], [24.6, 11.0],
    ];
    k.forEach((p, i) => m.mark('k' + i, p[0], p[1]));
    m.mark('ammo1', 9, 21).mark('ammo2', 30, 21).mark('ammo3', 19.5, 16.2).mark('ammo4', 12.5, 31.5).mark('ammo5', 26.6, 31.5);
    m.mark('snack1', 9.2, 20.2).mark('snack2', 30.6, 22.2).mark('snack3', 26.8, 36.4);
    m.region('arena', 11, 18, 28, 24)
      .region('shaftNorth', 18, 13, 21, 17)
      .region('pad', 13, 1, 27, 12);
    m.light(9, 21, [0.85, 0.66, 0.38], 3);
    m.light(30, 21, [0.85, 0.66, 0.38], 3);
    m.light(19.5, 21.5, [0.2, 0.7, 0.75], 4);
    m.light(20, 4.5, [0.25, 0.75, 0.8], 8);
    m.light(19.5, 33.5, [0.7, 0.45, 0.3], 6);
    return m.done({
      name: 'pad',
      sky: 'atmos',
      ambient: [0.2, 0.14, 0.11],
      fog: [0.3, 0.19, 0.12],
      fogDensity: 0.06,
    });
  }

  // ---------------------------------------------------------------
  // POST-CREDITS: the lunch hall aboard the Kies ship
  // ---------------------------------------------------------------
  function hall() {
    const m = new MB(16, 9, { wall: 'cafeteria', floor: 'fPlate', ceil: 'cIron' });
    m.carve(1, 2, 14, 6, 'fPlate', 'cIron');
    m.mark('start', 1.6, 4.0, EAST).mark('stop', 9.4, 4.0);
    m.light(12, 4, [0.25, 0.75, 0.8], 7, 'base', 1.3);
    m.light(6, 4, [0.2, 0.45, 0.5], 5);
    m.light(11.6, 4, [0.75, 0.62, 0.42], 2.6); // a warm lamp over the table
    return m.done({ name: 'hall', sky: 'hall', ambient: [0.15, 0.17, 0.19], fog: [0.01, 0.02, 0.03], fogDensity: 0.06 });
  }

  JI.maps = { ship: () => ship(false), shipDark: () => ship(true), west: keyringWest, east: keyringEast, pad: landingPad, hall };
  JI.ANG = { EAST, SOUTH, WEST, NORTH };
})();
