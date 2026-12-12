# Content in the spirit of the pitch (paranormal outlaw, Supernatural x Gravity Falls x GTA):
# - payphones ring at night: Doc on a line that shouldn't work, Lodge threats, tips, crank calls
# - Rex's "Midnight Frequencies" on the car radio at night, reacting to what you've done
# - Alrgar Annie: a river cryptid below the Mill Dam, photograph her before she dives
# - five new night jobs at the places this pass rebuilt (dam, water tower, payphone, motel, depot)
# - Room 9 finally holds something of Doc's; Kayleigh's rescue is rewarded; the 3:15 can be photographed
EDITS = [
# ---------- the ghost train had no creature entry (type "train" vs "ghosttrain"): photos of it were worthless
(r'''      this.def = ENTITIES[type] || {};''',
 r'''      this.def = ENTITIES[type === "train" ? "ghosttrain" : type] || {};'''),
# ---------- Annie: creature entry, model, behaviour, spawning
(r'''    amos: { name: "Amos Kettle", ev: ["emf", "voice"],''',
 r'''    annie: { name: "Alrgar Annie", ev: ["visible"], weak: [], hp: 9999, passive: true, layer: "visible", photo: 550, color: 2771530, size: 1.7, desc: "Something long lives in the river below the Mill Dam. Surfaces at dusk and dawn, dives the moment you get close. Ike calls her Annie." },
    amos: { name: "Amos Kettle", ev: ["emf", "voice"],'''),
(r'''    if (kind === "train") {''',
 r'''    if (kind === "annie") {
      const a = new Builder();
      const col = 2771530;
      for (let i = 0; i < 3; i++) a.add(new THREE.SphereGeometry(0.85 - i * 0.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), col, 0, 0, -2.4 - i * 2.3, 0, 0, 0, 1, 0.75, 1.7);
      a.add(new THREE.ConeGeometry(0.45, 2.4, 8).rotateX(-Math.PI / 2), col, 0, 0.05, -9.4, 0, 0, 0, 1, 0.35, 1);
      a.add(new THREE.CylinderGeometry(0.3, 0.52, 3.2, 8), col, 0, 1.25, 0.55, 0.45, 0, 0);
      a.add(new THREE.SphereGeometry(0.5, 8, 6), col, 0, 2.72, 1.45, 0, 0, 0, 0.9, 0.72, 1.55);
      for (const s of [-1, 1]) a.add(new THREE.ConeGeometry(0.08, 0.5, 5), 1710618, s * 0.22, 3.1, 1.2, -0.5, 0, s * 0.3);
      g.add(a.mesh());
      const eyes = new Builder();
      eyes.boxC(0.12, 0.07, 0.04, 16766032, -0.24, 2.84, 2.05);
      eyes.boxC(0.12, 0.07, 0.04, 16766032, 0.24, 2.84, 2.05);
      g.add(eyes.mesh(MAT.glow));
      return { root: g };
    }
    if (kind === "train") {'''),
(r'''      } else if (type === "train") {''',
 r'''      } else if (type === "annie") {
        m = buildCreature("annie");
        this.height = 3;
      } else if (type === "train") {'''),
(r'''      case "antlered":
        updateBoss(e, dt, p);
        break;''',
 r'''      case "annie": {
        e.life -= dt;
        if (!e.dove && (e.life <= 0 || dP < 20)) {
          e.dove = true;
          sfx.splash();
          burst(e.x, WATER_Y + 0.4, e.z, 13160660, 18);
          if (dP < 45) emit("toast", { t: "A long dark back rolls under the water. Gone.", c: "para" });
        }
        if (!e.dove) e.s += e.dir * 2.2 * dt;
        const r = riverAt(e.s);
        e.x = r.x - r.dz * e.lat;
        e.z = r.z + r.dx * e.lat;
        e.yaw = Math.atan2(r.dx * e.dir, r.dz * e.dir);
        e.sink = e.dove ? e.sink + dt * 1.5 : Math.max(0, e.sink - dt * 1.1);
        e.y = WATER_Y - 0.12 + Math.sin(e.t * 1.3) * 0.12 - e.sink;
        if (e.dove && e.sink > 3.6) e.remove();
        break;
      }
      case "antlered":
        updateBoss(e, dt, p);
        break;'''),
(r'''    if (h2 >= 22 || h2 < 4) {
      if (PA.owlDay !== G.day && dist(p.x, p.z, LOOKOUT.x, LOOKOUT.z) < 90) {''',
 r'''    if ((h2 >= 5 && h2 < 7 || h2 >= 19 && h2 < 21.5) && PA.annieDay !== G.day && riverDist(p.x, p.z) < 70) {
      PA.annieDay = G.day;
      if (G.flags.annieTip || chance(0.35)) {
        G.flags.annieTip = false;
        const s0 = riverS(p.x, p.z) + (chance(0.5) ? 1 : -1) * rand(38, 58), r = riverAt(s0);
        const an = spawnEnt("annie", r.x, r.z);
        Object.assign(an, { s: s0, dir: chance(0.5) ? 1 : -1, lat: rand(-4, 4), life: 80, sink: 2.6, dove: false });
        an.y = WATER_Y - 2.6;
        sfx.splash();
      }
    }
    if (h2 >= 22 || h2 < 4) {
      if (PA.owlDay !== G.day && dist(p.x, p.z, LOOKOUT.x, LOOKOUT.z) < 90) {'''),
(r'''  function riverDist(x, z) {
    return polyDist(x, z, RIVER);
  }''',
 r'''  function riverDist(x, z) {
    return polyDist(x, z, RIVER);
  }
  var RIVER_S = null;
  function riverAt(s) {
    if (!RIVER_S) {
      RIVER_S = [0];
      for (let i = 1; i < RIVER.length; i++) RIVER_S.push(RIVER_S[i - 1] + Math.hypot(RIVER[i][0] - RIVER[i - 1][0], RIVER[i][1] - RIVER[i - 1][1]));
    }
    s = Math.min(Math.max(s, 0), RIVER_S[RIVER_S.length - 1] - 0.01);
    let i = 0;
    while (i < RIVER.length - 2 && RIVER_S[i + 1] < s) i++;
    const a = RIVER[i], b = RIVER[i + 1], L = RIVER_S[i + 1] - RIVER_S[i], t = (s - RIVER_S[i]) / L;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L };
  }
  function riverS(x, z) {
    riverAt(0);
    let best = 0, bd = 1e9;
    for (let i = 0; i < RIVER.length - 1; i++) {
      const c = segClosest(x, z, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]);
      if (c.d < bd) {
        bd = c.d;
        best = RIVER_S[i] + c.t * (RIVER_S[i + 1] - RIVER_S[i]);
      }
    }
    return best;
  }'''),
(r'''    Object.assign(PA, { trainRan: -1, squatchDay: -1, owlDay: -1, marshWispsNight: -1, shadowT: 8 });''',
 r'''    Object.assign(PA, { trainRan: -1, squatchDay: -1, owlDay: -1, annieDay: -1, marshWispsNight: -1, shadowT: 8 });'''),
# ---------- rumours about the new things
(r'''    ghost_train: { case: 0, t:''',
 r'''    annie: { case: 0, t: "Something long and dark surfaces in the river below the Mill Dam at dusk. Ike calls her Annie and won't say more." },
    payphones: { case: 0, t: "The payphones in Alrgar ring at night when nobody has called them. Doc Pell used to answer." },
    ghost_train: { case: 0, t:'''),
(r'''      rumors: ["ghost_train", "drowned_man", "signal_green", "mill_lock"],''',
 r'''      rumors: ["ghost_train", "drowned_man", "signal_green", "mill_lock", "annie"],'''),
(r'''      rumors: ["ghost_train", "marsh_lights", "school_graves", "bodie_marsh"],''',
 r'''      rumors: ["ghost_train", "marsh_lights", "school_graves", "bodie_marsh", "payphones"],'''),
(r'''        rumors: shuffle(["jefferson", "ghost_train", "mill_lights", "marsh_lights", "squatch_woods", "owlman", "drowned_man", "school_graves"]).slice(0, 2),''',
 r'''        rumors: shuffle(["jefferson", "ghost_train", "mill_lights", "marsh_lights", "squatch_woods", "owlman", "drowned_man", "school_graves", "annie", "payphones"]).slice(0, 2),'''),
# ---------- five new night jobs
(r'''    { id: "locker", title: "Stall Five",''',
 r'''    { id: "spillway", title: "The Spillway Walker", client: "gus", loc: [-66, 150], ent: "revenant", n: 1, pay: 240, minCase: 1, text: '"Every night a man in a 1950s work shirt walks out along the Mill Dam and never reaches the other side. The Historical Society would very much like him to finish his walk. Somewhere else."' },
    { id: "longdistance", title: "Long Distance", client: "bodie", loc: [-111, 36], ent: "poltergeist", n: 1, pay: 140, minCase: 0, text: `"Dude. The payphone at the Gas 'n' Gulp rings at, like, 3 AM, and when you pick up it's YOU. Talking. From tomorrow. Make it stop. Or ask it for lottery numbers. Either way."` },
    { id: "singing", title: "The Singing Tower", client: "mayor", loc: [240, -88], ent: "banshee", n: 1, pay: 220, minCase: 0, text: '"The water tower SINGS at night. A woman\'s voice. The whole town hears it. It is terrible for property values and worse for my nerves. Discretion is expected."' },
    { id: "room4", title: "Room 4", client: "lorna", loc: [-67.5, 62], ent: "poltergeist", n: 1, pay: 160, minCase: 0, text: '"Room 4 won\'t stay rented, sugar. The TV turns itself to channel 4, the ice bucket fills up with somebody\'s hair, and the Gideon Bible is open to Lamentations. Every. Time."' },
    { id: "deadair", title: "Dead Air", client: "rex", loc: [-205, -150], ent: "gremlin", n: 3, pay: 180, minCase: 0, text: '"Something is chewing through my transmitter cable. Midnight Frequencies has been off the air two nights running. My listeners NEED me. Both of them. Little green giggly things. Make them un-giggle."' },
    { id: "locker", title: "Stall Five",'''),
# ---------- a phone that rings
(r'''    click: () => tone(880, 0.05, "square", 0.05),''',
 r'''    click: () => tone(880, 0.05, "square", 0.05),
    ring: (v = 0.06) => {
      for (let i = 0; i < 12; i++) tone(i % 2 ? 480 : 440, 0.045, "triangle", v, 0, i * 0.085);
    },'''),
(r'''    s.position.set(px, y + 2.02, pz);
    s.rotation.y = ry;
    signs.push(s);''',
 r'''    s.position.set(px, y + 2.02, pz);
    s.rotation.y = ry;
    signs.push(s);
    (W.phoneSigns || (W.phoneSigns = [])).push(s);'''),
(r'''      for (const [x, z, ry] of PAYPHONES) {
        const ix = x + Math.sin(ry) * 0.8, iz = z + Math.cos(ry) * 0.8;
        if (dist2(px, pz, ix, iz) < 9) out.push({ x: ix, z: iz, r: 2.4, label: "Use the payphone", kind: "payphone", prio: 1 });
      }''',
 r'''      PAYPHONES.forEach(([x, z, ry], i) => {
        const ix = x + Math.sin(ry) * 0.8, iz = z + Math.cos(ry) * 0.8;
        if (dist2(px, pz, ix, iz) >= 9) return;
        if (Q.ring && Q.ring.i === i) out.push({ x: ix, z: iz, r: 2.4, label: "Answer the ringing payphone", kind: "phonecall", act: () => answerPhone(i), prio: 3 });
        else out.push({ x: ix, z: iz, r: 2.4, label: "Use the payphone", kind: "payphone", prio: 1 });
      });'''),
(r'''  var PAYPHONES = [[-111.3, 31.15, 0], [-91, 66.85, Math.PI], [-190, -130.85, 0]];''',
 r'''  var PAYPHONES = [[-111.3, 31.15, 0], [-91, 66.85, Math.PI], [-190, -130.85, 0]];
  // ---- night calls: once a night a payphone near you may ring
  function updatePhones(dt) {
    const p = G.playerPos, h2 = G.time / 60;
    if (Q.ring) {
      Q.ring.t -= dt;
      Q.ring.beat -= dt;
      const [x, z] = PAYPHONES[Q.ring.i], d = dist(p.x, p.z, x, z);
      if (Q.ring.beat <= 0) {
        Q.ring.beat = 3;
        if (d < 70) sfx.ring(0.015 + 0.07 * clamp(1 - d / 70, 0, 1));
      }
      const s = (W.phoneSigns || [])[Q.ring.i];
      if (s) s.visible = Q.ring.beat > 2;
      if (Q.ring.t <= 0 || d > 100) {
        if (s) s.visible = true;
        Q.ring = null;
      }
      return;
    }
    if (!(h2 >= 21.5 || h2 < 4.5) || G.flags.phoneNight === nightId() || G.heatState === "pursuit") return;
    if (G.inCar && V.active && Math.abs(V.active.speed) > 9) return;
    for (let i = 0; i < PAYPHONES.length; i++) {
      const d = dist(p.x, p.z, PAYPHONES[i][0], PAYPHONES[i][1]);
      if (d < 40 && d > 5) {
        G.flags.phoneNight = nightId();
        if (chance(0.75)) {
          Q.ring = { i, t: 35, beat: 0 };
          emit("toast", { t: "☎ Somewhere close, a payphone is ringing.", c: "para" });
        }
        return;
      }
    }
  }
  var DOC_CALLS = {
    0: ["Static. Then a voice you'd know anywhere.", `"Kid? ...You came. Course you came. Check under the mattress in Room 9. And kid — the night shift at the mill never clocked out."`, "Click. When you hang up, the coin return spits out a 1952 nickel."],
    1: ["Static, like frying bacon. Then Doc, far away:", `"He's under the wheel, kid. Salt, then fluid, then fire. In that order, or he gets mean. Meaner."`, "The line goes dead. The receiver is warm, like someone was just holding it."],
    2: ["A hiss of marsh frogs. Then Doc, whispering:", `"Don't follow the lights. Follow the footprints. Lights lie. Feet don't. And kid... ask Hank who he said yes to."`, "Click."],
    3: ["Breathing. Then Doc, tired:", `"Somebody you bought coffee from isn't somebody anymore. Take their picture. The eyes give it away on film. Silver does the rest."`, "Click."],
    4: ["Doc, laughing like it hurts:", `"My journal's in a box on shelf thirty-three. Harlan never could resist a joke. Then the Lookout, on the Long Night. Stay out of the firelight."`, "Click."],
    5: ["Something is breathing on the line. It isn't Doc. Then it is.", `"Fire, kid. Not salt. FIRE. Throw it at its feet. When the heart glows... you'll know what to do. I didn't."`, "The receiver drips with sap."]
  };
  function answerPhone(i) {
    Q.ring = null;
    const s = (W.phoneSigns || [])[i];
    if (s) s.visible = true;
    sfx.click();
    G.flags.calls = (G.flags.calls || 0) + 1;
    const cn = caseNum();
    let lines, title = "Payphone";
    if (cn < 6 && !G.flags["docCall" + cn]) {
      G.flags["docCall" + cn] = G.day;
      lines = DOC_CALLS[cn];
      title = "Payphone · a familiar voice";
      G.sanity = Math.min(100, G.sanity + 6);
    } else if (cn >= 6 && !G.flags.docCallEnd) {
      G.flags.docCallEnd = G.day;
      lines = { burn: ["Static that smells like woodsmoke.", "Somebody laughing — big, warm, and a little on fire. Then nothing at all.", "You stand there a long time."], take: ["Silence. Then a voice that isn't quite Doc's:", `"Kid... what did you do?"`, "The receiver frosts over in your hand."], free: ["Wind on a high ridge. A train whistle, very far away.", `"The view's nice up here, kid. Bring salt next time. Old habits."`, "Click."] }[G.flags.ending] || ["Just the dial tone. It sounds relieved."];
    } else {
      const missing = CIPHERS.filter((c) => !G.ciphers[c.id]);
      const pool = [
        () => ["A woman's voice, very calm:", `"Is your refrigerator running?"`, `"...Then you'd better go catch it. It's headed for the marsh."`, "Click."],
        () => ["Heavy breathing. Then, clearly, a cow.", "Then more breathing. Then the cow again, closer."],
        () => ["A man's voice, polite:", `"Is this the Pie Hole? I'd like to order the pie that screams."`, `"...Oh. Wrong number. Sorry. Don't eat the cherry."`],
        () => ["A train whistle, getting louder and louder, though the tracks are a mile away.", "Then the line is just a dial tone again. Your watch says 3:15. It's not 3:15."],
        () => {
          G.flags.annieTip = true;
          PA.annieDay = -1;
          return ["Ike Tolliver, mumbling:", `"Can't sleep. If you want to see somethin' long in the river, try the Mill Dam at dusk. Don't tell nobody I called. I don't use phones."`];
        },
        () => {
          PA.squatchDay = -1;
          return ["Earl Jessup, shouting over a TV:", `"Saw the big fella again! Whisperin' Woods, near dawn. Smelled like a wet carpet that's done somethin' wrong. You still owe me twenty dollars."`];
        },
        () => ["Rex Hollister, on air:", `"You're on Midnight Frequencies, caller! What have you seen tonight? ...Hello? Is this the drifter? Bring me pictures. GOOD ones. The Squatch pays my rent."`]
      ];
      if (missing.length) pool.push(() => {
        const c = missing[Math.floor(Math.random() * missing.length)];
        G.waypoint = { x: c.at[0], z: c.at[1] };
        return ["A child's voice, reading slowly:", `"...${c.where}. There are letters there. Backwards letters. Doc wants you to read them."`, "Click. (Marked on your map.)"];
      });
      if (cn >= 3 || G.notoriety >= 40) pool.push(() => {
        G.sanity = Math.max(0, G.sanity - 6);
        return ["Breathing. Then a voice like a man smiling:", `"Room 9 has a lovely view of the river, drifter. Sleep tight. We'll keep the light on."`, "Somewhere behind the voice, a lot of people are humming the same note."];
      });
      lines = pick(pool)();
    }
    emit("dialogueScene", { who: null, title, lines });
  }
  // ---- Rex's late show on the car radio
  var RADIO_SHOW = [
    "Rex here, broadcasting from the old depot at 1330 on your AM dial. If you can hear this, you're either awake or dead. Either way, stay tuned.",
    "Caller from Pine Street says her cat came home with a wedding ring in its mouth. Ma'am, that is not a cat problem. That is a you problem.",
    "Reminder: the 3:15 freight does not stop in Alrgar. Do not wave at it. It waves back.",
    "Tonight's forecast: fog, with a forty percent chance of something in the fog.",
    "The Sheriff's office reminds you there are no cougars in Alrgar County. There are, however, a whole lot of cougar attacks.",
    "Mount Jefferson: still ten thousand four hundred and ninety-seven feet. The maps: still wrong. Rex: still right.",
    "If you see lights over Blackwell Marsh, do NOT follow them. If you already followed them, call in. We'd love to hear from you. Assuming you can.",
    "Earl Jessup called. The Squatch was in his corn again. He says it was very polite about it.",
    "This one goes out to whoever keeps carving DOC WAS HERE into every payphone in town. We see you. We appreciate you.",
    "Ike Tolliver says something big lives under the Mill Dam. Ike also says his truck is haunted. Ike's truck is, in fact, haunted.",
    "A message from St. Agnes: bingo is Thursday, confession is Saturday, and the basement door stays SHUT.",
    "To the gentleman in the antler mask buying black candles at Opal's: your lodge called. It wants its weird back.",
    "The Owlman was spotted on Devil's Lookout again. Folks, it is just a very large owl. A very large owl that is also a man.",
    "The Lucky Pine's VACANCY sign has never once worked right. The sign knows something. Ask the sign."
  ];
  function radioLine() {
    const dyn = [];
    const st = G.story.step;
    if (["c2_missing", "c2_marsh", "c2_shrine", "c2_kayleigh"].includes(st) && !G.flags.kayleighWoke) dyn.push("Kayleigh Dunn is still missing. If you've seen her, call the Sheriff. Then call me. Call me first, actually.");
    if (G.flags.kayleighWoke && !G.flags.ending) dyn.push("Kayleigh Dunn is home safe. Word is a drifter pulled her out of the marsh. Drifter, if you're listening: my phone lines are open.");
    if (G.stats.banished >= 3) dyn.push(`Scanner tally says something in this town has made ${G.stats.banished} things go away for good. That's ${G.stats.banished} more than the Sheriff.`);
    if (G.heat > 0 || G.notoriety >= 40) dyn.push(`Deputies are looking for a drifter in a beat-up car. Description: "shifty." That narrows it down to everybody.`);
    if (G.flags.lodgePhoto) dyn.push("I've seen photographs, people. Robes. Antlers. FACES. I'm not saying whose. I'm saying think about it before you vote.");
    if (G.flags.calls) dyn.push("Somebody tell the phone company the payphones are ringing again. Somebody tell the phone company we don't HAVE a phone company.");
    if (G.rainAmt > 0.3) dyn.push("It's raining. In Oregon. Film at eleven.");
    if (G.flags.ending) dyn.push({ burn: "The mill's shut, the Lodge is gone and the town is broke. First time in a hundred and thirty-nine years Alrgar pays its own way. Feels good, folks.", take: "The new keeper of Alrgar sends their regards. Business is booming. Nobody asks why. Nobody ever does.", free: "Two shapes on the ridge again tonight. One of them waved. I waved back. This is Rex Hollister, and I have never been happier." }[G.flags.ending]);
    return dyn.length && chance(0.55) ? pick(dyn) : pick(RADIO_SHOW);
  }
  function updateRadioShow(dt) {
    const h2 = G.time / 60;
    if (!G.inCar || !V.active || !(h2 >= 20 || h2 < 5)) return;
    Q.radioT = (Q.radioT ?? 25) - dt;
    if (Q.radioT > 0) return;
    Q.radioT = rand(75, 130);
    if (G.contracts.some((k) => k.tpl === "deadair" && k.status === "active")) toast("📻 KALR 1330 · ...ssshhhkkk... (Midnight Frequencies is off the air. Something keeps chewing the cable.)", "radio", 6);
    else toast("📻 Midnight Frequencies: " + radioLine(), "radio", 9);
  }'''),
(r'''    const step2 = G.story.step;
    updateContracts();''',
 r'''    const step2 = G.story.step;
    updateContracts();
    updatePhones(dt);
    updateRadioShow(dt);'''),
# ---------- Room 9 holds something of Doc's
(r'''    if (lodging.kind === "car" && chance(0.3)) {''',
 r'''    if (lodging.kind === "motel" && !G.flags.room9Found) {
      G.flags.room9Found = G.day;
      G.inv.film = (G.inv.film || 0) + 3;
      events.push("Under the mattress in Room 9: three packs of film and a Polaroid of a dead tree in a ring of boulders. On the back, in Doc's scrawl: 1894 · 1927 · 1960 · 1993 · 2026. The last one is circled until the pen tore through.");
    }
    if (lodging.kind === "car" && chance(0.3)) {'''),
# ---------- Kayleigh's rescue is worth something to somebody
(r'''    deed("saved_kayleigh", "Day " + G.day + ": the drifter brought Kayleigh Dunn home from Blackwell Marsh.", 4, ["marge", "bodie", "wanda", "hank", "lorna"]);
    G.cash += 0;''',
 r'''    deed("saved_kayleigh", "Day " + G.day + ": the drifter brought Kayleigh Dunn home from Blackwell Marsh.", 4, ["marge", "bodie", "wanda", "hank", "lorna"]);
    G.cash += 120;
    emit("money", 120);
    (G.messages || (G.messages = [])).push({ from: "Marge Pruitt", t: "You brought that girl home. Pie's on me for life, and the tip jar's yours. Don't you dare argue. (+$120)", day: G.day, time: G.time });
    setTimeout(() => emit("toast", { t: `📨 Marge Pruitt: "You brought that girl home. The tip jar's yours." (+$120)`, c: "money", dur: 6 }), 2500);'''),
]
