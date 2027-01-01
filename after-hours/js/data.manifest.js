/* After Hours: asset + cast manifest.
 * Plain script, loaded first. Everything hangs off window.AH.
 * A listed file that does not exist on disk is fine: art falls back to a styled
 * placeholder card, audio falls back to silence. */
window.AH = window.AH || {};

(function (AH) {
  'use strict';

  function art(id, kind, title) {
    return { id: id, file: 'assets/art/' + id + '.png', title: title, kind: kind };
  }

  function audio(id, loop, volume) {
    return { file: 'assets/audio/' + id + '.mp3', loop: loop, volume: volume };
  }

  AH.ART = {
    // Backgrounds
    bg_cafe: art('bg_cafe', 'bg', 'The Last Drop'),
    bg_backroom: art('bg_backroom', 'bg', 'The Backroom'),
    bg_rooftop: art('bg_rooftop', 'bg', 'The Roof'),
    bg_diner: art('bg_diner', 'bg', 'The All-Night Diner'),
    bg_apt: art('bg_apt', 'bg', 'Wren’s Apartment'),

    // Sprites
    wren_neutral: art('wren_neutral', 'sprite', 'Wren, deadpan'),
    wren_smile: art('wren_smile', 'sprite', 'Wren, amused'),
    wren_flustered: art('wren_flustered', 'sprite', 'Wren, regretting it'),
    roxy_neutral: art('roxy_neutral', 'sprite', 'Roxy, off-tour'),
    roxy_grin: art('roxy_grin', 'sprite', 'Roxy, on'),
    roxy_pout: art('roxy_pout', 'sprite', 'Roxy, mask slipping'),
    malo_neutral: art('malo_neutral', 'sprite', 'Malone, waiting'),
    malo_tilt: art('malo_tilt', 'sprite', 'Malone, curious'),
    malo_soft: art('malo_soft', 'sprite', 'Malone, glad'),

    // CGs
    cg_01: art('cg_01', 'cg', 'Closing Time'),
    cg_02: art('cg_02', 'cg', 'Rooftop Cigarette'),
    cg_03: art('cg_03', 'cg', 'Encore'),
    cg_04: art('cg_04', 'cg', 'Skull & Sugar'),
    cg_05: art('cg_05', 'cg', 'Opening the Door'),
    cg_06: art('cg_06', 'cg', 'The Ledger'),
    cg_07: art('cg_07', 'cg', 'Last Call'),
    cg_08: art('cg_08', 'cg', 'Signal Found'),
    cg_09: art('cg_09', 'cg', 'The Last Drop'),
    cg_10: art('cg_10', 'cg', 'After Hours')
  };

  AH.AUDIO = {
    // Music
    music_title: audio('music_title', true, 0.55),
    music_night: audio('music_night', true, 0.5),
    music_soft: audio('music_soft', true, 0.5),
    music_heat: audio('music_heat', true, 0.55),
    music_ending: audio('music_ending', true, 0.6),

    // SFX
    sfx_click: audio('sfx_click', false, 0.5),
    sfx_confirm: audio('sfx_confirm', false, 0.6),
    sfx_bell: audio('sfx_bell', false, 0.6),
    sfx_steam: audio('sfx_steam', false, 0.45),
    sfx_chime: audio('sfx_chime', false, 0.6),
    sfx_heart: audio('sfx_heart', false, 0.6),
    sfx_keytar: audio('sfx_keytar', false, 0.65),
    sfx_static: audio('sfx_static', false, 0.4)
  };

  AH.CHARACTERS = {
    wren: {
      name: 'Wren',
      role: 'Owner of The Last Drop',
      species: 'Raccoon · 29 · she/her',
      bio: 'Opened a café that runs from eight till three because she was going to be awake anyway. Soot-grey fur, a mask that reads like eyeliner, ink on her paws, and a brass ring near the tip of her tail. Knows how you take it by the end of your first shift.',
      likes: ['Black coffee, pinch of salt', 'Diner pancakes at 2am', 'Old crime paperbacks'],
      dislikes: ['Being pitied', 'Mornings', 'Anyone touching the till'],
      voiceNotes: 'Short, dry, deadpan. Deflects with a joke, then says one sincere thing a night and regrets it at once. Twists the tail-ring when nervous; wipes the same clean spot on the counter.'
    },
    roxy: {
      name: 'Roxy',
      role: 'Roxanne Wolf, off-tour rockstar',
      species: 'Wolf · late 20s · she/her',
      bio: 'Silver hair with a green streak, yellow eyes, star-pattern shoulder pads, and a keytar she wears like a second opinion. Plays the four-pallet corner stage as if it were sold out. Quietly certain that somebody is about to replace her.',
      likes: ['The back wall being able to hear', 'Eleven marshmallows (deny this)', 'Being looked at when the lights are off'],
      dislikes: ['The gap after the last chord', 'Set lists that never change', 'Waiting for a check'],
      voiceNotes: 'Loud, boastful, often third person; calls you newbie or coffee gremlin. Never stupid. Once a night the swagger slips into something painfully honest. “I am the best!” appears twice per run at most.'
    },
    malo: {
      name: 'Malone',
      role: 'The three o’clock regular',
      species: 'Unlisted · adult, ageless · he/him',
      bio: 'Very tall, black fur, a pale skull for a face and the saddest, politest eyes in the city. Arrives at 3:00:00, takes the corner booth, orders nothing. Turns up in photographs. Has been trying to tell somebody something for a long time.',
      likes: ['The corner booth', 'Sugar cubes, stacked', 'Being waved at'],
      dislikes: ['Being cropped out', 'Low lintels', 'Loud screaming, usually about him'],
      voiceNotes: 'Flat, soft, formal. One or two words at a time until Night 5, then one whole sentence. Speaks through napkin drawings and phone photos. Never a monster, never a creep.'
    }
  };

  AH.LOCATIONS = {
    cafe: { name: 'The Last Drop', bg: 'bg_cafe', desc: 'Eight till three, on a wet corner.' },
    backroom: { name: 'The Backroom', bg: 'bg_backroom', desc: 'Beans, boxes, one tired bulb.' },
    rooftop: { name: 'The Roof', bg: 'bg_rooftop', desc: 'Fine views of a laundromat.' },
    diner: { name: 'The All-Night Diner', bg: 'bg_diner', desc: 'Red vinyl and humming pie.' },
    apt: { name: 'Wren’s Apartment', bg: 'bg_apt', desc: 'One lamp, a wall of paperbacks.' }
  };
})(window.AH);
