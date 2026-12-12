# Field Journal: a "Field sightings" page for the cryptids that never fight back
# (Sasquatch, Owlman, Alrgar Annie, the 3:15 Freight). Photographing one logs it with the best
# shot quality so far; unseen ones show a cryptic hint about where and when to look.
EDITS = [
    ("""      if (best.kind === "ent") logEvidence(best.e, "photo");""",
     """      if (best.kind === "ent") logEvidence(best.e, "photo");
      if (best.kind === "ent" && best.e.def && best.e.def.passive) {
        G.bestiary = G.bestiary || {};
        const sk = "seen:" + (best.e.type === "train" ? "ghosttrain" : best.e.type);
        if (!(G.bestiary[sk] > 0)) emit("toast", { t: `📓 New field sighting: ${best.e.def.name}`, c: "para" });
        G.bestiary[sk] = Math.max(G.bestiary[sk] || 0, Math.round(best.q * 100) / 100);
      }"""),
    ("""    <h2>Notes</h2>${Object.entries(ENTITIES).filter(([k]) => !["amos", "ghosttrain"].includes(k))""",
     """    <h2>Field sightings</h2><p class="mini">Things that don't fight back. Get them on film: Rex pays best for a clear shot.</p>${CRYPTID_HINTS.map(([k, hint]) => {
        const q = (G.bestiary || {})["seen:" + k], d = ENTITIES[k];
        return `<div class="lead">${q ? `📷 <b>${esc(d.name)}</b>: best shot ${q > 0.75 ? "Front-page" : q > 0.5 ? "Clear" : q > 0.25 ? "Decent" : "Blurry"}` : `<b>???</b> ${esc(hint)}`}</div>`;
      }).join("")}
    <h2>Notes</h2>${Object.entries(ENTITIES).filter(([k]) => !["amos", "ghosttrain"].includes(k) && (!ENTITIES[k].passive || (G.bestiary || {})["seen:" + k]))"""),
    ("""  function openJournal(tab = "case") {""",
     """  var CRYPTID_HINTS = [
    ["squatch", "Wet-carpet smell in the deep woods out past Jessup Farm, around dawn and dusk."],
    ["owlman", "Something big perches on Devil's Lookout after ten at night."],
    ["annie", "Ripples on the river at dawn and dusk. Ike swears she's real."],
    ["ghosttrain", "The depot signal turns green a little after three in the morning."]
  ];
  function openJournal(tab = "case") {"""),
]
