/* After Hours: beats, scenes, endings.
 *
 * ENDINGS (highest priority whose cond passes, resolved after Night 5)
 *   ending_after_hours  100  bond>=70 + heat>=70 + party_set                -> cg_10
 *   ending_signal        90  malo_trust + saw_signal + three_am_truth       -> cg_08
 *   ending_last_call     60  heat>=60 + roxy_route                          -> cg_07
 *   ending_opening       50  bond>=60 + wren_route                          -> cg_05
 *   ending_regular        0  (no cond)                                      -> cg_01
 *
 * SCENE -> ESCALATION (cg / intensity, shown from the line after the anchor)
 *   s_n1_closing  -> cg_01 / 1  after l_n1_009
 *   s_n2_rooftop  -> cg_02 / 1  after l_n2_009
 *   s_n3_diner    -> cg_04 / 1  after l_n3_010
 *   s_n4_ledger   -> cg_06 / 2  after l_n4_010
 *   s_n5_party    -> cg_09 / 3  after l_n5_010
 *   cg_03 "Encore" is shown by l_n5_052 (N5 scene, "Get up on the stage with Roxy").
 *
 * FLAG SETTERS (choice numbers are 1-based, in on-screen order)
 *   wren_route         b_n1_prep 2 · b_n1_restock 2 · b_n2_stock 1 · s_n2_rooftop 1,2
 *                      b_n3_roof 1,2 · s_n3_diner 2,4 · b_n4_books 2 · s_n4_ledger 2,4
 *                      b_n5_prep 1,2 · s_n5_party 3
 *   roxy_route         b_n2_soundcheck 1,2,3 · s_n2_rooftop 3 · b_n4_offer 1,2,3,4 · s_n4_ledger 3
 *   malo_trust         b_n3_booth 1,2 (sit with him) · b_n4_boxes 1,3 (take his napkin)
 *   saw_signal         s_n3_diner 1 (the diner-window reflection)
 *   three_am_truth     s_n5_party 2 (hidden; needs malo_trust + saw_signal)
 *   party_set          s_n5_party 1 (all hands; needs wren_route + roxy_route + malo_trust)
 *   signed_pick        b_n2_soundcheck 2 · b_n3_fuse 2
 *   learned_her_drink  b_n1_prep 1,2
 *   saw_the_ledger     s_n4_ledger 2,3,4
 *   kissed_once        b_n3_roof 2 · b_n4_offer 3 · s_n4_ledger 4 · b_n5_prep 3
 *
 * TIPS GATES (cond.minTips, paid with a negative effects.tips)
 *   s_n3_diner 2  $18 (the check)     b_n5_prep 2  $24 (a new L for the sign)
 *
 * LINE IDS  l_n<night>_<block><seq>
 *   block 0 = main scene, 1-4 = that night's beats in array order.
 *   seq 01-19 = lines, 21+/31+/41+/51+ = responses to choice 1/2/3/4,
 *   61+ = shorter opening used when the counter beat is picked twice in one night.
 *
 * OPTIONAL EXTRAS on top of the core contract (all safe to omit)
 *   beat.repeatLines · beat/scene/line.clock (time on the location plate)
 *   choice.hidden (not drawn while locked)
 *   choice.hint (overrides the auto requirement text) · cond.minTips
 *   ending.hint · AH.NIGHTS · AH.FLAGS
 */
window.AH = window.AH || {};

(function (AH) {
  'use strict';

  AH.NIGHTS = [
    { night: 1, title: 'Trial Shift', blurb: 'Rain on the glass, and a name tag that says TRAINEE in somebody else’s handwriting.' },
    { night: 2, title: 'Soundcheck', blurb: 'There’s an amp on the corner stage that wasn’t there yesterday. It looks expensive and unapologetic.' },
    { night: 3, title: 'Weak Current', blurb: 'Every light in the place is humming a slightly different note.' },
    { night: 4, title: 'Red Ink', blurb: 'Wren says the books are fine. Nobody asked about the books.' },
    { night: 5, title: 'One Year Open', blurb: 'Streamers, cake, and most of the block invited by accident.' }
  ];

  // label = requirement hints + dev panel; receipt = line printed on the night wrap.
  AH.FLAGS = {
    wren_route: { label: 'Wren letting you in', receipt: '1 × owner, thawing' },
    roxy_route: { label: 'Roxy counting you as crew', receipt: '1 × wolf, interested' },
    malo_trust: { label: 'Malone’s trust', receipt: '1 × corner booth, shared' },
    saw_signal: { label: 'The face in the window', receipt: '1 × reflection, waved at' },
    three_am_truth: { label: 'What he’s been trying to say', receipt: '1 × sentence, complete' },
    party_set: { label: 'Everyone in the picture', receipt: '1 × photograph, group' },
    signed_pick: { label: 'Roxy’s autograph', receipt: '1 × apron, signed' },
    learned_her_drink: { label: 'How Wren takes her coffee', receipt: '1 × black coffee, pinch of salt' },
    saw_the_ledger: { label: 'The truth about the books', receipt: '1 × ledger, opened' },
    kissed_once: { label: 'A kiss', receipt: '1 × kiss, unscheduled' }
  };

  AH.BEATS = [
    /* ───────────── NIGHT 1 ───────────── */
    {
      id: 'b_n1_counter', night: 1, loc: 'cafe', title: 'Work the counter', icon: '☕', once: false,
      lines: [
        { id: 'l_n1_101', who: 'narr', sfx: 'sfx_bell', text: 'The bell over the door has one note, and it’s tired. A courier drips onto the mat, helmet still on, reading the menu like a legal document.' },
        { id: 'l_n1_102', who: 'cameo', name: 'Courier', text: 'What’ve you got that’ll keep me awake, but not, like, thinking?' },
        { id: 'l_n1_103', who: 'you', text: 'Coffee or a bad decision. We only sell one of them.' },
        { id: 'l_n1_104', who: 'wren', sprite: 'wren_neutral', text: 'Depends on the night.' },
        { id: 'l_n1_105', who: 'narr', sprite: 'wren_smile', text: 'She doesn’t look up from the till. There’s ink on two of her knuckles, and she’s smiling at the quarters.' }
      ],
      repeatLines: [
        { id: 'l_n1_161', who: 'narr', sfx: 'sfx_bell', text: 'The bell again. Same tired note, different wet coat, this one counting out change with the focus of a surgeon.' },
        { id: 'l_n1_162', who: 'cameo', name: 'Wet Coat', text: 'Whatever’s hot. Surprise me, but gently.' }
      ],
      choices: [
        {
          text: 'Upsell the day-old pie.', effects: { tips: 10, heat: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_121', who: 'narr', text: 'You call it “aged.” They buy two slices and tip like someone who respects a con.' }
          ]
        },
        {
          text: 'Steer them to the table by the radiator.', effects: { tips: 7, bond: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_131', who: 'narr', text: 'They thaw in stages: gloves, hood, smile. There’s seven dollars under the saucer when they go.' },
            { id: 'l_n1_132', who: 'wren', sprite: 'wren_smile', text: 'That table wobbles. You put a napkin under it. A year, and I never thought of a napkin.' }
          ]
        },
        {
          text: 'Juggle the cups. Wren’s watching.', effects: { tips: 12, heat: 3 }, setFlags: [], cond: { minHeat: 4 },
          responseLines: [
            { id: 'l_n1_141', who: 'narr', text: 'Three cups, four seconds, no casualties. The customer applauds.' },
            { id: 'l_n1_142', who: 'wren', sprite: 'wren_flustered', text: 'Those are eight dollars each. The cups. I’m talking about the cups.' }
          ]
        }
      ]
    },
    {
      id: 'b_n1_prep', night: 1, loc: 'cafe', title: 'Prep with Wren', icon: '🫘', once: true,
      lines: [
        { id: 'l_n1_201', who: 'narr', sprite: 'wren_neutral', text: 'Wren teaches the way other people defuse things: sleeves up, voice low, no wasted movement. Her ringed tail keeps time behind her.' },
        { id: 'l_n1_202', who: 'wren', sfx: 'sfx_steam', fx: 'steam', text: 'Grind, tamp, pull. If it screams, you burned it. If you scream, I saw nothing.' },
        { id: 'l_n1_203', who: 'narr', sprite: 'wren_neutral', text: 'She pours herself one, black. Then she reaches past the sugar for the salt and drops in a pinch, like she’s paying off a witness.' },
        { id: 'l_n1_204', who: 'you', sprite: 'wren_neutral', text: 'Did you just salt your coffee?' },
        { id: 'l_n1_205', who: 'wren', sprite: 'wren_smile', text: 'Takes the bitterness out. Doesn’t work on people. I’ve checked.' }
      ],
      choices: [
        {
          text: 'Ask to taste it.', effects: { bond: 5, heat: 2 }, setFlags: ['learned_her_drink'],
          responseLines: [
            { id: 'l_n1_221', who: 'narr', sprite: 'wren_neutral', text: 'She hesitates, then turns the mug so you get the clean side. It’s dark and smooth and a little like the sea.' },
            { id: 'l_n1_222', who: 'wren', sprite: 'wren_flustered', text: 'Tell no one. I have a reputation for being bitter all the way through.' }
          ]
        },
        {
          text: 'Write it on your wrist: black, pinch of salt.', effects: { bond: 6 }, setFlags: ['learned_her_drink', 'wren_route'],
          responseLines: [
            { id: 'l_n1_231', who: 'wren', sprite: 'wren_flustered', text: 'There’s a notepad. There’s a notepad right there.' },
            { id: 'l_n1_232', who: 'narr', sprite: 'wren_flustered', text: 'She wipes the same clean spot on the counter four times.' }
          ]
        },
        {
          text: 'Steady her paw on the tamper.', effects: { heat: 4, bond: 2 }, setFlags: [], cond: { minHeat: 4 },
          responseLines: [
            { id: 'l_n1_241', who: 'narr', sprite: 'wren_flustered', text: 'Her ears go up before the rest of her catches on. For a second, nobody tamps anything.' },
            { id: 'l_n1_242', who: 'wren', sprite: 'wren_flustered', text: 'That’s. That’s a very thorough tamp.' }
          ]
        }
      ]
    },
    {
      id: 'b_n1_restock', night: 1, loc: 'backroom', title: 'Restock the backroom', icon: '📦', once: true,
      lines: [
        { id: 'l_n1_301', who: 'narr', text: 'The backroom is a hallway that gave up. Beans to the ceiling, a mop with a name tag that says GERALD, and a shelf of crime paperbacks gone soft with steam.' },
        { id: 'l_n1_302', who: 'narr', text: 'You pull one down. Somebody has wound a rubber band around the last chapter. You try another. Same again. All of them.' },
        { id: 'l_n1_303', who: 'wren', sprite: 'wren_neutral', text: 'You found the library.' },
        { id: 'l_n1_304', who: 'you', sprite: 'wren_neutral', text: 'You don’t read the endings?' },
        { id: 'l_n1_305', who: 'wren', sprite: 'wren_smile', text: 'If I stop there, nobody did it.' }
      ],
      choices: [
        {
          text: '“So everyone’s innocent till page two hundred.”', effects: { bond: 4, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_321', who: 'wren', sprite: 'wren_smile', text: 'Two hundred and ten. After that I get nervous for them.' }
          ]
        },
        {
          text: 'Ask to borrow one. Swear no spoilers.', effects: { bond: 6 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n1_331', who: 'narr', sprite: 'wren_neutral', text: 'She picks it for you: runs a claw along the spines, rejects three, hands over the fourth with both paws.' },
            { id: 'l_n1_332', who: 'wren', sprite: 'wren_smile', text: 'The butler’s sad. That’s not a clue. That’s just butlers.' }
          ]
        },
        {
          text: 'Salute Gerald. Haul beans.', effects: { bond: 2, heat: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_341', who: 'narr', text: 'Eleven sacks, one mop, no witnesses. When you come out there’s a sandwich on the counter and a napkin with your name on it. She’s spelled it right.' }
          ]
        }
      ]
    },
    {
      id: 'b_n1_break', night: 1, loc: 'cafe', title: 'Take your break', icon: '🌧️', once: true,
      lines: [
        { id: 'l_n1_401', who: 'narr', text: 'You take your ten under the awning. A cab pulls up, and what gets out of it is mostly shoulder pads.' },
        { id: 'l_n1_402', who: 'narr', sprite: 'roxy_neutral', text: 'Grey fur, silver hair with a slash of green, yellow eyes bright enough to read by. There’s a keytar case on her back like a second opinion.' },
        { id: 'l_n1_403', who: 'roxy', sprite: 'roxy_grin', text: 'Don’t scream. Roxanne Wolf is off-tour. She’s just a regular, stunning person getting a coffee.' },
        { id: 'l_n1_404', who: 'you', sprite: 'roxy_grin', text: 'I wasn’t going to scream.' },
        { id: 'l_n1_405', who: 'roxy', sprite: 'roxy_neutral', text: '…A small gasp would’ve been fine.' },
        { id: 'l_n1_406', who: 'roxy', sprite: 'roxy_pout', text: 'You didn’t even ask for a picture. People always ask for a picture. It’s how I check I’m still here.' }
      ],
      choices: [
        {
          text: 'Gasp. Late, but with feeling.', effects: { heat: 6, bond: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_421', who: 'roxy', sprite: 'roxy_grin', text: 'Weak start. Breathy middle. Strong finish. Do it again when I’ve got an audience, newbie.' }
          ]
        },
        {
          text: '“I’d rather get your order right.”', effects: { heat: 4, bond: 3 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_431', who: 'narr', sprite: 'roxy_neutral', text: 'Her ears do something complicated.' },
            { id: 'l_n1_432', who: 'roxy', sprite: 'roxy_grin', text: 'Triple shot. Eleven marshmallows. And if anyone asks about the marshmallows, gremlin, I’ll deny them one by one.' }
          ]
        },
        {
          text: 'Take the picture. Get her good side.', effects: { heat: 4, bond: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_441', who: 'narr', sprite: 'roxy_neutral', fx: 'flash', sfx: 'sfx_click', text: '“They’re all good sides,” she says, but she studies the photo for a long time. Behind her, in the dark glass, there’s a tall pale smudge you don’t remember framing.' }
          ]
        }
      ]
    },

    /* ───────────── NIGHT 2 ───────────── */
    {
      id: 'b_n2_counter', night: 2, loc: 'cafe', title: 'Work the counter', icon: '☕', once: false,
      lines: [
        { id: 'l_n2_101', who: 'narr', sfx: 'sfx_bell', text: 'Friday. Two grad students are sharing one cocoa and a grudge. A man in a wet tuxedo takes the stool nearest the wall.' },
        { id: 'l_n2_102', who: 'cameo', name: 'Wet Tuxedo', text: 'Is there a drink for when you’ve told the truth at a wedding?' },
        { id: 'l_n2_103', who: 'you', text: 'How much truth?' },
        { id: 'l_n2_104', who: 'cameo', name: 'Wet Tuxedo', text: 'There was a slideshow.' }
      ],
      repeatLines: [
        { id: 'l_n2_161', who: 'narr', sfx: 'sfx_bell', text: 'The crowd turns over. Same rain, new shoes: somebody with a cello case and, on closer inspection, no cello.' },
        { id: 'l_n2_162', who: 'cameo', name: 'Cello Case', text: 'Something warm. And I’m not taking questions.' }
      ],
      choices: [
        {
          text: 'Serve it in a champagne flute. Say nothing.', effects: { tips: 10, bond: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_121', who: 'narr', sprite: 'wren_smile', text: 'You set it down like evidence. A ten lands beside it. From the till, Wren gives you one slow nod, the kind people get in films before somebody rides off.' }
          ]
        },
        {
          text: '“First one’s free if I get details.”', effects: { tips: 8, bond: 1, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_131', who: 'narr', text: 'It takes forty minutes and involves a goat. By the end the whole counter’s listening, and the whole counter tips.' }
          ]
        },
        {
          text: 'Flirt the tip jar full.', effects: { tips: 14, heat: 4 }, setFlags: [], cond: { minHeat: 11 },
          responseLines: [
            { id: 'l_n2_141', who: 'narr', sprite: 'wren_neutral', text: 'You don’t say anything indecent. You just ask people how their night’s going and then wait for the answer.' },
            { id: 'l_n2_142', who: 'wren', sprite: 'wren_flustered', text: 'That jar’s never had a twenty in it. I’m choosing not to ask what you did with your eyebrows.' }
          ]
        }
      ]
    },
    {
      id: 'b_n2_soundcheck', night: 2, loc: 'cafe', title: 'Soundcheck with Roxy', icon: '🎹', once: true,
      lines: [
        { id: 'l_n2_201', who: 'narr', sprite: 'roxy_neutral', text: 'The corner stage is four pallets and a rug. Roxy stands on it like it owes her a stadium.' },
        { id: 'l_n2_202', who: 'roxy', sprite: 'roxy_grin', sfx: 'sfx_keytar', text: 'Check one, check two, check how good I look. Back wall, newbie. Tell me if it reaches.' },
        { id: 'l_n2_203', who: 'narr', sprite: 'roxy_grin', text: 'It reaches. It reaches the street. A pigeon reconsiders its evening.' },
        { id: 'l_n2_204', who: 'roxy', sprite: 'roxy_grin', text: 'I am the best!' },
        { id: 'l_n2_205', who: 'narr', sprite: 'roxy_neutral', text: 'The last chord hums out. The room’s empty, so nothing comes back. Her ears go down an inch at a time.' },
        { id: 'l_n2_206', who: 'roxy', sprite: 'roxy_pout', text: 'That’s the bit nobody warns you about. You finish, and there’s this gap, and then you find out. Every single night, you find out.' }
      ],
      choices: [
        {
          text: 'Clap. Alone. Commit to it.', effects: { heat: 6, bond: 2 }, setFlags: ['roxy_route'],
          responseLines: [
            { id: 'l_n2_221', who: 'narr', sprite: 'roxy_neutral', text: 'One pair of hands in an empty room sounds ridiculous. You don’t stop till she laughs.' },
            { id: 'l_n2_222', who: 'roxy', sprite: 'roxy_grin', text: 'Pathetic turnout. Incredible crowd.' }
          ]
        },
        {
          text: '“Sign my apron before you’re expensive.”', effects: { heat: 6, bond: 1 }, setFlags: ['signed_pick', 'roxy_route'],
          responseLines: [
            { id: 'l_n2_231', who: 'narr', sprite: 'roxy_grin', text: 'She uncaps the marker with her teeth, hooks one green claw in your apron string to hold you still, and signs across the pocket. Slowly. It’s a long name.' },
            { id: 'l_n2_232', who: 'roxy', sprite: 'roxy_grin', text: 'There’s a pick in the pocket too. Don’t wash either of them.' }
          ]
        },
        {
          text: '“It reached before you plugged in.”', effects: { heat: 7, bond: 2 }, setFlags: ['roxy_route'], cond: { minHeat: 11 },
          responseLines: [
            { id: 'l_n2_241', who: 'narr', sprite: 'roxy_pout', text: 'For once she hasn’t got a line ready. She adjusts a cable that’s already plugged in.' },
            { id: 'l_n2_242', who: 'roxy', sprite: 'roxy_pout', text: 'You can’t just say things like that to a professional.' }
          ]
        }
      ]
    },
    {
      id: 'b_n2_stock', night: 2, loc: 'backroom', title: 'Stock up with Wren', icon: '🪜', once: true,
      lines: [
        { id: 'l_n2_301', who: 'narr', sprite: 'wren_neutral', text: 'Delivery night. Forty boxes, one hand truck, and Wren at the top of a ladder with a clipboard in her teeth.' },
        { id: 'l_n2_302', who: 'wren', text: 'Mmf.' },
        { id: 'l_n2_303', who: 'narr', sprite: 'wren_neutral', text: 'She takes the clipboard out.' },
        { id: 'l_n2_304', who: 'wren', text: 'I said, if I fall, tell them it was murder.' },
        { id: 'l_n2_305', who: 'you', sprite: 'wren_neutral', text: 'Who did it?' },
        { id: 'l_n2_306', who: 'wren', sprite: 'wren_smile', text: 'You. You’re new, you’re charming, and you had access to the ladder.' }
      ],
      choices: [
        {
          text: 'Hold the ladder. Enjoy your villain era.', effects: { bond: 6, heat: 2 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n2_321', who: 'narr', sprite: 'wren_smile', text: 'Her tail curls around the rail an inch above your hand. The brass ring ticks against the metal like a small clock.' },
            { id: 'l_n2_322', who: 'wren', sprite: 'wren_flustered', text: 'Quit looking innocent. It’s distracting.' }
          ]
        },
        {
          text: '“What’s my motive?”', effects: { bond: 6, heat: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_331', who: 'wren', sprite: 'wren_neutral', text: 'Inheritance. You’d get nine hundred cup lids and a mop called Gerald.' },
            { id: 'l_n2_332', who: 'you', sprite: 'wren_neutral', text: 'I’d do it for Gerald.' },
            { id: 'l_n2_333', who: 'narr', sprite: 'wren_smile', text: 'She laughs, one short surprised bark, and hides the rest of it behind the clipboard.' }
          ]
        },
        {
          text: 'Catch her when it wobbles.', effects: { bond: 4, heat: 6 }, setFlags: [], cond: { minBond: 13 },
          responseLines: [
            { id: 'l_n2_341', who: 'narr', sprite: 'wren_flustered', text: 'It’s four rungs. It’s barely a fall. She lands with both paws on your shoulders and leaves two perfect ink prints there.' },
            { id: 'l_n2_342', who: 'wren', sprite: 'wren_flustered', text: 'That’s going to be evidence.' }
          ]
        }
      ]
    },
    {
      id: 'b_n2_break', night: 2, loc: 'cafe', title: 'Break in the corner booth', icon: '🖊️', once: true,
      lines: [
        { id: 'l_n2_401', who: 'narr', text: 'The corner booth’s free till three, so you take your ten in it. There’s already a napkin on the table, squared to the edge.' },
        { id: 'l_n2_402', who: 'narr', text: 'It’s a drawing. Ballpoint, very careful: the lamps, the counter, a small figure at the espresso machine. You. He’s even put in the pen behind your ear.' },
        { id: 'l_n2_403', who: 'narr', sprite: 'roxy_neutral', text: 'Roxy leans over the seat back to see. For once, she lowers her voice.' },
        { id: 'l_n2_404', who: 'roxy', sprite: 'roxy_pout', text: 'He drew me once, back in the spring. I was sitting right there, in full gear. He left out the keytar.' },
        { id: 'l_n2_405', who: 'roxy', sprite: 'roxy_pout', text: 'You know nobody ever leaves out the keytar?' }
      ],
      choices: [
        {
          text: 'Tuck the napkin behind your phone case.', effects: { bond: 3, heat: 3 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_421', who: 'narr', text: 'It goes where people keep things they mean to look at again. Overhead, one lamp buzzes twice and then burns steady.' }
          ]
        },
        {
          text: 'Draw him something back.', effects: { bond: 4, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_431', who: 'narr', text: 'You’re no artist. It’s a glass of water with a smile. You leave it squared to the edge. By closing it’s gone, and the table’s been wiped for you.' }
          ]
        },
        {
          text: '“What did you look like without it?”', effects: { heat: 5, bond: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n2_441', who: 'roxy', sprite: 'roxy_pout', text: 'Tired.' },
            { id: 'l_n2_442', who: 'narr', sprite: 'roxy_neutral', text: 'She shoulders her case. “I kept it,” she adds, mostly to the door.' }
          ]
        }
      ]
    },

    /* ───────────── NIGHT 3 ───────────── */
    {
      id: 'b_n3_counter', night: 3, loc: 'cafe', title: 'Work the counter', icon: '☕', once: false,
      lines: [
        { id: 'l_n3_101', who: 'narr', sfx: 'sfx_static', text: 'The lights dip every time the grinder runs. A woman in scrubs orders four coffees, holds up three fingers, and doesn’t notice.' },
        { id: 'l_n3_102', who: 'cameo', name: 'Night Nurse', text: 'Is it me, or is it flickering in here?' },
        { id: 'l_n3_103', who: 'you', text: 'It’s ambience. We start charging for it Monday.' },
        { id: 'l_n3_104', who: 'wren', sprite: 'wren_neutral', text: 'It’s the fuse box. It’s sulking. Nobody make eye contact with it.' }
      ],
      repeatLines: [
        { id: 'l_n3_161', who: 'narr', sfx: 'sfx_static', text: 'Another dip, another dozen people pretending it’s normal. A bus driver sets his cap on the counter.' },
        { id: 'l_n3_162', who: 'cameo', name: 'Bus Driver', text: 'Something hot. I’ve got nine minutes and a whole bus that hates me.' }
      ],
      choices: [
        {
          text: 'Pour the decaf they need, not the one they ordered.', effects: { tips: 8, bond: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n3_121', who: 'narr', text: 'They work it out at the door. “Rude,” they say, and come all the way back to put eight dollars in the jar.' }
          ]
        },
        {
          text: 'Sell the flicker as Candlelight Hour.', effects: { tips: 13, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n3_131', who: 'narr', text: 'You put tea lights in the good saucers. Two couples stay for thirds. One of them wasn’t a couple when they came in.' }
          ]
        },
        {
          text: 'Work the rush one-handed and winking.', effects: { tips: 17, heat: 4 }, setFlags: [], cond: { minHeat: 24 },
          responseLines: [
            { id: 'l_n3_141', who: 'narr', text: 'Somewhere between the third latte and the fifth, you notice you’re good at this. So does the jar.' }
          ]
        }
      ]
    },
    {
      id: 'b_n3_booth', night: 3, loc: 'cafe', title: 'The corner booth', icon: '💧', once: true,
      lines: [
        { id: 'l_n3_201', who: 'narr', text: 'It’s hours till three, and the corner booth is occupied. Wren checks the clock, then her watch, then the clock. He’s never early.' },
        { id: 'l_n3_202', who: 'narr', sprite: 'malo_neutral', text: 'You bring the glass of water. Up close he’s enormous, folded into the seat like a letter. The skull isn’t a mask. The eyes in it are dark, and sad, and very polite.' },
        { id: 'l_n3_203', who: 'you', sprite: 'malo_neutral', text: 'Have you got a name?' },
        { id: 'l_n3_204', who: 'malo', sprite: 'malo_tilt', name: 'The Corner Booth', text: 'Malone.' },
        { id: 'l_n3_205', who: 'narr', sprite: 'malo_neutral', text: 'It’s a voice that’s been kept in a drawer. He seems to need a moment after it. Then he slides the sugar bowl two inches toward you. It’s the only thing on the table he has to offer.' }
      ],
      choices: [
        {
          text: 'Sit down. Say nothing. Stay.', effects: { bond: 4, heat: 4 }, setFlags: ['malo_trust'],
          responseLines: [
            { id: 'l_n3_221', who: 'narr', sprite: 'malo_soft', text: 'Ten minutes. The rain does the talking. By the time you get up he’s built a small, perfect tower of sugar cubes, and left the top one for you.' },
            { id: 'l_n3_222', who: 'malo', sprite: 'malo_soft', text: 'Thank you.' }
          ]
        },
        {
          text: 'Hold up your phone. “Together, this time?”', effects: { bond: 4, heat: 6 }, setFlags: ['malo_trust'], cond: { minHeat: 18 },
          responseLines: [
            { id: 'l_n3_231', who: 'narr', sprite: 'malo_tilt', fx: 'flash', sfx: 'sfx_click', text: 'He ducks, still too tall, and ducks again. In the picture there’s you, and a blur, and one enormous thumb, up.' },
            { id: 'l_n3_232', who: 'malo', sprite: 'malo_soft', text: 'Good one?' },
            { id: 'l_n3_233', who: 'you', sprite: 'malo_soft', text: 'Best one yet.' }
          ]
        },
        {
          text: 'Leave the water and a cookie. Give him room.', effects: { bond: 3, heat: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n3_241', who: 'narr', text: 'Next time you pass, the booth’s empty and the cookie’s gone. In its place there’s a drawing of the cookie. He’s labeled it EXCELLENT.' }
          ]
        }
      ]
    },
    {
      id: 'b_n3_fuse', night: 3, loc: 'backroom', title: 'Blown fuse with Roxy', icon: '🔌', once: true,
      lines: [
        { id: 'l_n3_301', who: 'narr', sfx: 'sfx_static', fx: 'flash', text: 'Roxy hits the big note. The building disagrees. Every light goes out at once, and somewhere in the dark a wolf says a very bad word.' },
        { id: 'l_n3_302', who: 'narr', sprite: 'roxy_neutral', text: 'You find the fuse box by phone light. She finds you by walking into you.' },
        { id: 'l_n3_303', who: 'roxy', sprite: 'roxy_grin', text: 'If anyone asks, that was the finale.' },
        { id: 'l_n3_304', who: 'roxy', sprite: 'roxy_pout', text: 'You know what a crowd does when the lights go? Two seconds, then the phones come out, and they’ve all found something brighter to look at. I’ve timed it.' },
        { id: 'l_n3_305', who: 'narr', sprite: 'roxy_pout', text: 'The beam’s shaking a little. You’ve seen those hands play sixteenth notes.' }
      ],
      choices: [
        {
          text: 'Leave it dark. “I’m still looking.”', effects: { heat: 8, bond: 3 }, setFlags: [], cond: { minHeat: 22 },
          responseLines: [
            { id: 'l_n3_321', who: 'narr', sprite: 'roxy_pout', text: 'You can hear her breathing. You can hear her not having a comeback.' },
            { id: 'l_n3_322', who: 'roxy', sprite: 'roxy_pout', text: 'Okay. Fix the stupid lights, gremlin, before I write a ballad.' }
          ]
        },
        {
          text: 'Dare her to sign your apron blind.', effects: { heat: 6, bond: 1 }, setFlags: ['signed_pick'], cond: { notFlags: ['signed_pick'] }, hint: 'Your apron’s already signed',
          responseLines: [
            { id: 'l_n3_331', who: 'narr', sprite: 'roxy_grin', text: 'She does it by feel, one hand on your shoulder to find the place. When the lights come back it reads ROXANNE WOLF, upside down, with a heart dotting an i she doesn’t have.' },
            { id: 'l_n3_332', who: 'roxy', sprite: 'roxy_pout', text: 'That’s a smudge.' }
          ]
        },
        {
          text: 'Fix the fuse. Give her a countdown.', effects: { heat: 6, bond: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n3_341', who: 'narr', sprite: 'roxy_grin', text: '“Three, two—” The lights slam on, and she’s already posed, keytar up, grinning, like she was carved there. The whole café screams.' },
            { id: 'l_n3_342', who: 'roxy', sprite: 'roxy_grin', text: 'THAT’S a finale.' }
          ]
        }
      ]
    },
    {
      id: 'b_n3_roof', night: 3, loc: 'rooftop', title: 'Roof check with Wren', icon: '🌃', once: true,
      lines: [
        { id: 'l_n3_401', who: 'narr', sprite: 'wren_neutral', text: 'Wren says she’s going to look at the wiring. The wiring’s in the basement. You find her on the roof.' },
        { id: 'l_n3_402', who: 'wren', text: 'Some of it comes up here. Emotionally.' },
        { id: 'l_n3_403', who: 'narr', sprite: 'wren_neutral', text: 'She’s got a paperback open on her knee, the last chapter still banded shut. The wind keeps trying to read ahead.' },
        { id: 'l_n3_404', who: 'wren', sprite: 'wren_neutral', text: 'You ever like something so much you just stand next to it, waiting for it to go wrong?' }
      ],
      choices: [
        {
          text: '“What if it doesn’t?”', effects: { bond: 7, heat: 1 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n3_421', who: 'wren', sprite: 'wren_flustered', text: 'Then I’ve wasted a lot of really good worrying.' },
            { id: 'l_n3_422', who: 'narr', sprite: 'wren_smile', text: 'But she moves over on the milk crate. There’s room tonight. There wasn’t before; one of you has learned how to sit.' }
          ]
        },
        {
          text: 'Kiss her before the wind gets to the end.', effects: { bond: 6, heat: 7 }, setFlags: ['kissed_once', 'wren_route'], cond: { minBond: 26 },
          responseLines: [
            { id: 'l_n3_431', who: 'narr', sprite: 'wren_flustered', fx: 'heart', sfx: 'sfx_heart', text: 'She tastes of salt and coffee. The paperback slides off her knee, and neither of you goes after it.' },
            { id: 'l_n3_432', who: 'wren', sprite: 'wren_flustered', text: 'That was going to be my idea. I had it down for Thursday.' }
          ]
        },
        {
          text: 'Hold the page flat for her.', effects: { bond: 4, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n3_441', who: 'narr', sprite: 'wren_smile', text: 'You read the same paragraph together four times. Afterward neither of you could say what happens in it.' }
          ]
        }
      ]
    },

    /* ───────────── NIGHT 4 ───────────── */
    {
      id: 'b_n4_counter', night: 4, loc: 'cafe', title: 'Work the counter', icon: '☕', once: false,
      lines: [
        { id: 'l_n4_101', who: 'narr', sfx: 'sfx_bell', text: 'A man in a very dry coat orders an espresso and measures the room with his eyes. Door. Windows. Ceiling. He sets a business card on the counter, face down.' },
        { id: 'l_n4_102', who: 'cameo', name: 'Dry Coat', text: 'Lovely bones, this building. Shame to waste them on coffee.' },
        { id: 'l_n4_103', who: 'wren', sprite: 'wren_neutral', text: 'Two dollars fifty.' },
        { id: 'l_n4_104', who: 'narr', sprite: 'wren_neutral', text: 'She says it like a door closing. He goes. The card stays.' }
      ],
      repeatLines: [
        { id: 'l_n4_161', who: 'narr', sfx: 'sfx_bell', text: 'Second wave. Everyone’s heard a rumor, and nobody wants to be the one who says it.' },
        { id: 'l_n4_162', who: 'cameo', name: 'Stool Three', text: 'You’re not closing, are you? I only just worked out which stool is the good one.' }
      ],
      choices: [
        {
          text: 'Trash the card. Pour till the jar’s full.', effects: { tips: 14, bond: 3 }, setFlags: [],
          responseLines: [
            { id: 'l_n4_121', who: 'narr', text: 'You pour, you wipe, you remember names. It isn’t a fortune. It’s the loudest small change you’ve ever heard.' }
          ]
        },
        {
          text: 'Charge the next expensive coat double.', effects: { tips: 18, heat: 3 }, setFlags: [],
          responseLines: [
            { id: 'l_n4_131', who: 'narr', text: '“Building surcharge,” you explain. They pay it. Nobody in a coat like that ever admits to not knowing about a surcharge.' }
          ]
        },
        {
          text: '“We’re not for sale.” Say it so it carries.', effects: { tips: 10, bond: 7 }, setFlags: [], cond: { minBond: 32 },
          responseLines: [
            { id: 'l_n4_141', who: 'narr', sprite: 'wren_neutral', text: 'The counter goes quiet. Then somebody says “Damn right,” and a five goes in the jar, and then another.' },
            { id: 'l_n4_142', who: 'wren', sprite: 'wren_flustered', text: 'You said “we.”' }
          ]
        }
      ]
    },
    {
      id: 'b_n4_books', night: 4, loc: 'backroom', title: 'The books with Wren', icon: '📒', once: true,
      lines: [
        { id: 'l_n4_201', who: 'narr', sprite: 'wren_neutral', text: 'Wren’s behind the bean sacks with a green ledger and two pencils, one in use, one being chewed.' },
        { id: 'l_n4_202', who: 'wren', text: 'It’s fine. It’s just math that’s been in an accident.' },
        { id: 'l_n4_203', who: 'narr', sprite: 'wren_neutral', text: 'She shuts it as you get close. Not fast. Just completely.' },
        { id: 'l_n4_204', who: 'you', sprite: 'wren_neutral', text: 'Want a hand?' },
        { id: 'l_n4_205', who: 'wren', sprite: 'wren_neutral', text: 'I want a meteor. But sure. Read me the receipts.' }
      ],
      choices: [
        {
          text: 'Read them as a hard-boiled detective.', effects: { bond: 7, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n4_221', who: 'you', sprite: 'wren_neutral', text: 'It was a Tuesday. The milk had been delivered. So had the bad news.' },
            { id: 'l_n4_222', who: 'narr', sprite: 'wren_smile', text: 'She laughs till she has to put the pencil down. When she picks it up again, she’s sitting closer.' }
          ]
        },
        {
          text: 'Bring her a coffee. Salt. Say nothing.', effects: { bond: 8, heat: 2 }, setFlags: ['wren_route'], cond: { flags: ['learned_her_drink'] },
          responseLines: [
            { id: 'l_n4_231', who: 'narr', sprite: 'wren_neutral', text: 'She drinks half of it with her eyes closed.' },
            { id: 'l_n4_232', who: 'wren', sprite: 'wren_flustered', text: 'If you’re kind to me right now I’ll have to fire you. Finish the receipts. Stay there. Don’t be kind.' }
          ]
        },
        {
          text: 'Turn her chair around. “Five minutes. Not the café. You.”', effects: { heat: 7, bond: 4 }, setFlags: [], cond: { minHeat: 30 },
          responseLines: [
            { id: 'l_n4_241', who: 'narr', sprite: 'wren_flustered', text: 'You’re close enough to see where the dark of the mask goes soft at the edges. She tries to think of something clever. You watch it not arrive.' },
            { id: 'l_n4_242', who: 'wren', sprite: 'wren_flustered', text: 'Four minutes fifty.' }
          ]
        }
      ]
    },
    {
      id: 'b_n4_offer', night: 4, loc: 'cafe', title: 'Roxy’s offer', icon: '🎫', once: true,
      lines: [
        { id: 'l_n4_301', who: 'narr', sprite: 'roxy_neutral', text: 'Roxy’s got her bandmate on speaker at the edge of the stage. She’s polishing a keytar that’s already spotless.' },
        { id: 'l_n4_302', who: 'cameo', name: 'Dez (on the phone)', sprite: 'roxy_neutral', text: 'She’s only filling in, Rox. Till you’re back. And hey, she got the bridge first try!' },
        { id: 'l_n4_303', who: 'roxy', sprite: 'roxy_grin', text: 'Great! Great. Love that for her.' },
        { id: 'l_n4_304', who: 'narr', sprite: 'roxy_neutral', text: 'She hangs up very gently, as if the phone’s asleep.' },
        { id: 'l_n4_305', who: 'roxy', sprite: 'roxy_pout', text: 'They didn’t even change the set list.' },
        { id: 'l_n4_306', who: 'roxy', sprite: 'roxy_neutral', text: 'So. Roxanne Wolf goes back out Monday and takes her spot. She needs a tech. Somebody who’ll stand at the back wall and tell her the truth. Come with me, newbie.' }
      ],
      choices: [
        {
          text: '“Ask me again when you’re not running.”', effects: { bond: 4, heat: 5 }, setFlags: ['roxy_route'],
          responseLines: [
            { id: 'l_n4_321', who: 'roxy', sprite: 'roxy_pout', text: 'I don’t run. I exit. With lighting.' },
            { id: 'l_n4_322', who: 'narr', sprite: 'roxy_neutral', text: 'But she sits down next to you on the edge of the stage, and it’s a long while before she gets up.' }
          ]
        },
        {
          text: '“She knows the parts. She isn’t you.”', effects: { heat: 7, bond: 2 }, setFlags: ['roxy_route'],
          responseLines: [
            { id: 'l_n4_331', who: 'narr', sprite: 'roxy_pout', text: 'Those yellow headlights go over you, hunting for the catch. There isn’t one. It takes her a while to stop looking.' },
            { id: 'l_n4_332', who: 'roxy', sprite: 'roxy_neutral', text: 'Say it again. Slower. For the recording.' }
          ]
        },
        {
          text: 'Kiss her mid-boast.', effects: { heat: 9, bond: 2 }, setFlags: ['kissed_once', 'roxy_route'], cond: { minHeat: 35 },
          responseLines: [
            { id: 'l_n4_341', who: 'narr', sprite: 'roxy_grin', fx: 'heart', sfx: 'sfx_keytar', text: 'You get purple lipstick and half a syllable. The keytar, caught between you, plays one enormous wrong note.' },
            { id: 'l_n4_342', who: 'roxy', sprite: 'roxy_grin', text: 'Leave it in. Leave it in the song.' }
          ]
        },
        {
          text: 'Show her the apron. “You’ve already got a crew.”', effects: { heat: 7, bond: 4 }, setFlags: ['roxy_route'], cond: { flags: ['signed_pick'] },
          responseLines: [
            { id: 'l_n4_351', who: 'narr', sprite: 'roxy_pout', text: 'She puts one green claw on the signature. Hers. It’s faded a little. It’s been through some shifts.' },
            { id: 'l_n4_352', who: 'roxy', sprite: 'roxy_pout', text: 'You kept wearing it. Like, to work.' }
          ]
        }
      ]
    },
    {
      id: 'b_n4_boxes', night: 4, loc: 'apt', title: 'Boxes up to the apartment', icon: '🗃️', once: true,
      lines: [
        { id: 'l_n4_401', who: 'narr', sprite: 'malo_neutral', text: 'Wren wants the storeroom cleared and won’t say why. You take one box up the back stairs. Malone, who isn’t due for hours, takes five, ducking under the lintel like a very careful wardrobe.' },
        { id: 'l_n4_402', who: 'narr', sprite: 'malo_neutral', text: 'Her apartment: one lamp, one plant, a whole wall of paperbacks with rubber bands on. A table. One chair.' },
        { id: 'l_n4_403', who: 'narr', sprite: 'malo_tilt', text: 'Malone looks at the one chair for some time. Then he goes downstairs, comes back with a second, and sets it across from the first without a sound.' },
        { id: 'l_n4_404', who: 'malo', sprite: 'malo_soft', text: 'There.' },
        { id: 'l_n4_405', who: 'narr', sprite: 'malo_neutral', text: 'He holds out a napkin. The big claw isn’t quite steady.' }
      ],
      choices: [
        {
          text: 'Take the napkin.', effects: { bond: 4, heat: 4 }, setFlags: ['malo_trust'],
          responseLines: [
            { id: 'l_n4_421', who: 'narr', sprite: 'malo_soft', text: 'It’s the café, drawn as a tree. The roots go down under the counter, under the stage, all the way beneath the street. A small ringed tail is holding up one corner of the roof.' },
            { id: 'l_n4_422', who: 'malo', sprite: 'malo_soft', text: 'Not alone.' }
          ]
        },
        {
          text: 'Ask him what the boxes are really for.', effects: { bond: 4, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n4_431', who: 'narr', sprite: 'malo_tilt', text: 'He thinks. Then he shows you a photo on his phone: a man in a dry coat, measuring the front door with a tape. It’s from last week.' },
            { id: 'l_n4_432', who: 'malo', sprite: 'malo_neutral', text: 'Worried.' }
          ]
        },
        {
          text: 'Take the napkin. Then take the hand.', effects: { bond: 5, heat: 7 }, setFlags: ['malo_trust'], cond: { minHeat: 29 },
          responseLines: [
            { id: 'l_n4_441', who: 'narr', sprite: 'malo_soft', text: 'It’s the café, drawn as a tree, with roots all the way down beneath the street. His hand’s the size of a dinner plate. He holds yours as if it’s the thing made of paper.' },
            { id: 'l_n4_442', who: 'malo', sprite: 'malo_soft', text: 'Warm.' }
          ]
        }
      ]
    },

    /* ───────────── NIGHT 5 ───────────── */
    {
      id: 'b_n5_counter', night: 5, loc: 'cafe', title: 'Work the counter', icon: '☕', once: false,
      lines: [
        { id: 'l_n5_101', who: 'narr', sfx: 'sfx_bell', text: 'They’re lined up outside by eight. Somebody’s brought back a mug they stole in April, washed.' },
        { id: 'l_n5_102', who: 'cameo', name: 'Woman from Across the Street', text: 'I’ve been looking at that light out my window for a year. I thought I’d better come and find out who it is.' },
        { id: 'l_n5_103', who: 'you', text: 'It’s a raccoon.' },
        { id: 'l_n5_104', who: 'cameo', name: 'Woman from Across the Street', text: 'Well, good for her.' }
      ],
      repeatLines: [
        { id: 'l_n5_161', who: 'narr', sfx: 'sfx_bell', text: 'The line hasn’t gotten any shorter. It’s just gotten friendlier. A courier in a wet helmet salutes you.' },
        { id: 'l_n5_162', who: 'cameo', name: 'Courier', text: 'I brought the whole depot. They all thought I made this place up.' }
      ],
      choices: [
        {
          text: 'Give up the good chair. Make introductions.', effects: { tips: 12, bond: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n5_121', who: 'narr', text: 'By nine there’s a card game going around the good chair. By ten there’s a waiting list to lose at it.' }
          ]
        },
        {
          text: 'Put out a second jar. Label it RENT.', effects: { tips: 24, bond: 2, heat: 2 }, setFlags: [], cond: { flags: ['saw_the_ledger'] },
          responseLines: [
            { id: 'l_n5_131', who: 'narr', text: 'It’s full in an hour. Somebody puts in a bus pass. Somebody puts in a button, with an apology.' }
          ]
        },
        {
          text: 'Work the line like it’s your stage.', effects: { tips: 18, heat: 6 }, setFlags: [], cond: { minHeat: 40 },
          responseLines: [
            { id: 'l_n5_141', who: 'narr', text: 'You got the walk from Roxy and the timing from Wren. Nobody gets out of there with exact change.' }
          ]
        }
      ]
    },
    {
      id: 'b_n5_prep', night: 5, loc: 'cafe', title: 'Party prep with Wren', icon: '🎂', once: true,
      lines: [
        { id: 'l_n5_201', who: 'narr', sprite: 'wren_neutral', text: 'Wren’s on a stool with tape between her teeth. The banner says HAPPY ANNIVERARY.' },
        { id: 'l_n5_202', who: 'you', sprite: 'wren_neutral', text: 'There’s an S missing.' },
        { id: 'l_n5_203', who: 'wren', text: 'There’s an L missing from the window. I’m being consistent.' },
        { id: 'l_n5_204', who: 'narr', sprite: 'wren_neutral', text: 'She steps back to look at it all: streamers, cake, forty chairs set out in hope. She twists the ring on her tail.' },
        { id: 'l_n5_205', who: 'wren', sprite: 'wren_neutral', text: 'What if it’s just us?' }
      ],
      choices: [
        {
          text: '“Then there’s more cake.”', effects: { bond: 6, heat: 2 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n5_221', who: 'wren', sprite: 'wren_smile', text: 'I’d be okay with that. Write down that I said so. Then eat the paper.' }
          ]
        },
        {
          text: 'Buy the sign a new L.', effects: { bond: 9, heat: 3, tips: -24 }, setFlags: ['wren_route'], cond: { minTips: 24 },
          responseLines: [
            { id: 'l_n5_231', who: 'narr', sprite: 'wren_neutral', fx: 'flash', text: 'It goes up crooked and it goes up bright. THE LAST DROP, all of it, pink on the wet street.' },
            { id: 'l_n5_232', who: 'wren', sprite: 'wren_flustered', text: 'I’ve had since March to think of something to say when that came back on. I’ve got nothing. Get off the ladder. Come here.' }
          ]
        },
        {
          text: 'Take the tape out of her teeth. Kiss her there.', effects: { heat: 8, bond: 5 }, setFlags: ['kissed_once'], cond: { minHeat: 42, minBond: 32 },
          responseLines: [
            { id: 'l_n5_241', who: 'narr', sprite: 'wren_flustered', fx: 'heart', sfx: 'sfx_heart', text: 'It’s the quietest the café’s been all night. Somewhere above you, a streamer gives up and falls on both your heads.' },
            { id: 'l_n5_242', who: 'wren', sprite: 'wren_flustered', text: 'Structurally, that was. Yes. Good. Where was I.' }
          ]
        }
      ]
    },
    {
      id: 'b_n5_soundcheck', night: 5, loc: 'cafe', title: 'Last soundcheck with Roxy', icon: '🎹', once: true,
      lines: [
        { id: 'l_n5_301', who: 'narr', sprite: 'roxy_neutral', text: 'Roxy’s in full stage gear: star-print shoulders, spikes, fresh black streaks down her cheeks. She’s been ready for an hour. She’s still behind the amp.' },
        { id: 'l_n5_302', who: 'roxy', sprite: 'roxy_grin', text: 'Roxanne Wolf isn’t hiding. Roxanne Wolf is building anticipation.' },
        { id: 'l_n5_303', who: 'you', sprite: 'roxy_grin', text: 'In whom?' },
        { id: 'l_n5_304', who: 'roxy', sprite: 'roxy_neutral', text: 'I called the band. Told them to keep the fill-in.' },
        { id: 'l_n5_305', who: 'roxy', sprite: 'roxy_pout', text: 'And I wrote a new one. I’m not even the best thing in it. It’s the best thing I’ve ever written. Do not repeat that.' }
      ],
      choices: [
        {
          text: '“Play it to me first. Back wall.”', effects: { heat: 7, bond: 3 }, setFlags: [],
          responseLines: [
            { id: 'l_n5_321', who: 'narr', sprite: 'roxy_pout', text: 'She plays it half turned away with the volume nearly off. It’s about a light left on in a window. You don’t say anything after. It’s the right thing to say.' }
          ]
        },
        {
          text: 'Tip her chin up. Fix the smudged streak.', effects: { heat: 9, bond: 2 }, setFlags: [], cond: { minHeat: 38 },
          responseLines: [
            { id: 'l_n5_331', who: 'narr', sprite: 'roxy_pout', text: 'She holds perfectly still, which you suspect she’s never done for anyone. Your thumb comes away black. Her eyes don’t come away at all.' },
            { id: 'l_n5_332', who: 'roxy', sprite: 'roxy_pout', text: 'If you make me cry, you’re redoing both sides.' }
          ]
        },
        {
          text: '“So who’s the best thing in it?”', effects: { heat: 6, bond: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n5_341', who: 'roxy', sprite: 'roxy_grin', text: 'Some gremlin in an apron. You wouldn’t know them.' },
            { id: 'l_n5_342', who: 'narr', sprite: 'roxy_grin', text: 'She shoves you toward the counter before you can answer.' }
          ]
        }
      ]
    },
    {
      id: 'b_n5_lights', night: 5, loc: 'cafe', title: 'Hang the lights with Malone', icon: '💡', once: true,
      lines: [
        { id: 'l_n5_401', who: 'narr', sprite: 'malo_neutral', text: 'Malone doesn’t need the ladder. He hangs the string lights with two claws, holding each bulb to his ear first, as if it might have something to say.' },
        { id: 'l_n5_402', who: 'narr', sprite: 'malo_neutral', text: 'He’s been early all week. You’ve started putting the water out at eight.' },
        { id: 'l_n5_403', who: 'malo', sprite: 'malo_tilt', text: 'Party.' },
        { id: 'l_n5_404', who: 'you', sprite: 'malo_tilt', text: 'That’s right. You’re staying for it?' },
        { id: 'l_n5_405', who: 'malo', sprite: 'malo_soft', text: 'Invited?' }
      ],
      choices: [
        {
          text: 'Write him a place card. Put it in the middle.', effects: { bond: 5, heat: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n5_421', who: 'narr', sprite: 'malo_soft', text: 'MALONE, in your best capitals. He reads it for a long time. He takes a photo of it. Then he puts the phone away, which you’ve never seen him do.' }
          ]
        },
        {
          text: '“Always. We were just late telling you.”', effects: { bond: 7, heat: 5 }, setFlags: [], cond: { minBond: 37 },
          responseLines: [
            { id: 'l_n5_431', who: 'narr', sprite: 'malo_soft', fx: 'flash', text: 'Every bulb on the string comes on at once. He hasn’t plugged it in yet.' },
            { id: 'l_n5_432', who: 'malo', sprite: 'malo_soft', text: 'Oh.' }
          ]
        },
        {
          text: 'Hold the string. Hum something.', effects: { bond: 4, heat: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n5_441', who: 'narr', sprite: 'malo_soft', text: 'He hums back, half a note under. The glasses on the shelf pick it up. For a minute the whole room is one low, contented thing.' }
          ]
        }
      ]
    }
  ];

  AH.SCENES = [
    /* ───────────── NIGHT 1 ───────────── */
    {
      id: 's_n1_closing', night: 1, priority: 10, loc: 'cafe', bg: 'bg_cafe', music: 'music_night', clock: '2:48 AM',
      lines: [
        { id: 'l_n1_001', who: 'narr', text: '2:48 AM. The rain has outlasted the customers. Chairs up, lights down, and the neon in the window buzzing THE AST DROP, because the L quit in March.' },
        { id: 'l_n1_002', who: 'narr', sprite: 'wren_neutral', text: 'Wren counts the till the way other people pray. Nobody else touches the till. You learned that at 8:05.' },
        { id: 'l_n1_003', who: 'wren', text: 'You didn’t cry, break anything, or unionize. That’s a strong first night.' },
        { id: 'l_n1_004', who: 'you', sprite: 'wren_neutral', text: 'The night’s young.' },
        { id: 'l_n1_005', who: 'wren', sprite: 'wren_smile', text: 'The night’s got twelve minutes. Then I lock that door and we both stop being professional.' },
        { id: 'l_n1_006', who: 'narr', sprite: 'wren_neutral', text: 'She slides a cup down the counter. It stops exactly at your hand. You hadn’t ordered. It’s exactly how you take it.' },
        { id: 'l_n1_007', who: 'wren', sprite: 'wren_neutral', text: 'Most people quit before I learn their order. I had yours by nine. I kept hoping you’d ask for another one, so I could get it right again.' },
        { id: 'l_n1_008', who: 'narr', sprite: 'wren_flustered', text: 'It hangs there. She looks as surprised as you are.' },
        { id: 'l_n1_009', who: 'wren', sprite: 'wren_flustered', text: 'That was the bleach talking. We use a lot of bleach.' },
        { id: 'l_n1_010', who: 'narr', text: 'She kills the big lights. What’s left is neon, and rain, and the two of you with your elbows on the same yard of counter, a good deal closer than the counter requires.' },
        { id: 'l_n1_011', who: 'wren', text: 'You’ve got foam. On your. There.' },
        { id: 'l_n1_012', who: 'narr', text: 'She reaches, thinks better of it, and serves you a napkin like it’s a subpoena.' },
        { id: 'l_n1_013', who: 'narr', cg: null, clock: '3:00:00 AM', sfx: 'sfx_chime', text: 'The clock ticks over. 3:00:00. The bell gives its one tired note. The door is locked.' },
        { id: 'l_n1_014', who: 'narr', sprite: 'malo_neutral', text: 'In the corner booth there’s a glass of water you didn’t pour, and somebody very tall sitting politely behind it. Black fur. A long pale face that takes you a moment, because it’s bone.' },
        { id: 'l_n1_015', who: 'wren', sprite: 'wren_neutral', text: 'That’s the three o’clock. Never orders. Never late. Don’t stare, he’s shy.' },
        { id: 'l_n1_016', who: 'narr', sprite: 'malo_tilt', sfx: 'sfx_click', fx: 'flash', text: 'In your pocket, your phone goes off: a camera shutter. There’s a new photo on it. It’s you, an hour ago, laughing at something Wren said. You’ve never liked a picture of yourself before.' },
        { id: 'l_n1_017', who: 'narr', sprite: 'malo_soft', text: 'When you look up, he raises one hand. Carefully. Like he’s practiced.' },
        { id: 'l_n1_018', who: 'wren', sprite: 'wren_neutral', text: 'So that’s everybody. You coming back tomorrow, or should I start hoping about somebody else?' }
      ],
      choices: [
        {
          text: 'Slide her cup back: black, pinch of salt.', effects: { bond: 8, heat: 3 }, setFlags: [], cond: { flags: ['learned_her_drink'] },
          responseLines: [
            { id: 'l_n1_021', who: 'narr', sprite: 'wren_flustered', text: 'She looks at the cup, then at you, then at the cup, building a case.' },
            { id: 'l_n1_022', who: 'wren', sprite: 'wren_flustered', text: 'Eight o’clock. Don’t be late. Don’t be early, either. I’ll think it means something.' }
          ]
        },
        {
          text: '“Do I get foam privileges?”', effects: { heat: 7, bond: 2 }, setFlags: [], cond: { minHeat: 6 },
          responseLines: [
            { id: 'l_n1_031', who: 'wren', sprite: 'wren_flustered', text: 'You get a key and a mop.' },
            { id: 'l_n1_032', who: 'narr', sprite: 'wren_flustered', text: 'But she’s still holding the napkin, and she’s the one looking at your mouth.' }
          ]
        },
        {
          text: 'Wave back at the corner booth.', effects: { bond: 4, heat: 4 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_041', who: 'narr', sprite: 'malo_soft', text: 'His hand stays up a second too long, as if nobody’s ever told him what comes after.' },
            { id: 'l_n1_042', who: 'wren', sprite: 'wren_neutral', text: 'He’s been coming in a year. I don’t think anyone’s waved.' }
          ]
        },
        {
          text: '“Wouldn’t miss it.”', effects: { bond: 6, heat: 1 }, setFlags: [],
          responseLines: [
            { id: 'l_n1_051', who: 'wren', sprite: 'wren_smile', text: 'Good. Wear shoes you hate.' }
          ]
        }
      ],
      escalation: { afterLine: 'l_n1_009', cg: 'cg_01', intensity: 1 }
    },

    /* ───────────── NIGHT 2 ───────────── */
    {
      id: 's_n2_rooftop', night: 2, priority: 10, loc: 'rooftop', bg: 'bg_rooftop', music: 'music_soft', clock: '2:40 AM',
      lines: [
        { id: 'l_n2_001', who: 'narr', text: '2:40 AM, and dead downstairs, so Wren props the door with Gerald the mop and takes you up. The roof has one folding chair, one milk crate, and the best view in the city of a laundromat.' },
        { id: 'l_n2_002', who: 'narr', sprite: 'wren_neutral', text: 'She gives you the chair. There’s a cigarette between her fingers. She doesn’t light it.' },
        { id: 'l_n2_003', who: 'you', sprite: 'wren_neutral', text: 'Need a match?' },
        { id: 'l_n2_004', who: 'wren', sprite: 'wren_smile', text: 'I quit. I just hold one so it knows who won.' },
        { id: 'l_n2_005', who: 'narr', sprite: 'wren_neutral', text: 'The rain’s down to a rumor. Below you the neon turns the puddles pink, then amber, then pink.' },
        { id: 'l_n2_006', who: 'you', sprite: 'wren_neutral', text: 'Why three? Nobody stays open till three.' },
        { id: 'l_n2_007', who: 'wren', sprite: 'wren_neutral', text: 'I don’t sleep much. Upstairs it gets quiet, and the quiet’s got a list. Down there it at least has to wait in line behind a customer.' },
        { id: 'l_n2_008', who: 'narr', sprite: 'wren_flustered', text: 'She hears herself say it. Her tail-ring goes round once, twice.' },
        { id: 'l_n2_009', who: 'wren', sprite: 'wren_flustered', text: 'Don’t look at me like that. That was the cigarette. It’s unlit, it’s got nothing better to do.' },
        { id: 'l_n2_010', who: 'narr', text: 'You move to the milk crate. It isn’t big enough, which neither of you mentions. Her shoulder’s warm through two coats. She holds the cigarette out to you, and for a while you take turns not smoking it.' },
        { id: 'l_n2_011', who: 'wren', text: 'This is the most romantic thing I’ve ever done with a carcinogen.' },
        { id: 'l_n2_012', who: 'narr', cg: null, sprite: 'roxy_neutral', sfx: 'sfx_keytar', text: 'From the street, a chord. Roxy’s under the lamppost with her case open on the curb, waiting for a cab, playing to the laundromat.' },
        { id: 'l_n2_013', who: 'roxy', sprite: 'roxy_grin', text: 'HEY! Newbie! Is that roof exclusive, or can anybody get ignored up there?' },
        { id: 'l_n2_014', who: 'narr', clock: '3:00:00 AM', sprite: 'malo_soft', sfx: 'sfx_click', fx: 'flash', text: '3:00:00. Your phone clicks. A new photo, taken from across the street: two of you up here, one of you down there, all three looking at each other. It’s lovely. There’s a thumb in it. The thumb has a claw.' },
        { id: 'l_n2_015', who: 'wren', sprite: 'wren_smile', text: 'He’s getting better at framing.' }
      ],
      choices: [
        {
          text: 'Put your coat around Wren.', effects: { bond: 7, heat: 3 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n2_021', who: 'narr', sprite: 'wren_flustered', text: 'She’s already wearing a coat. She puts yours on over it and looks like two detectives.' },
            { id: 'l_n2_022', who: 'wren', sprite: 'wren_flustered', text: 'You’re not getting this back. That’s not flirting. That’s theft.' }
          ]
        },
        {
          text: '“What’s on the quiet’s list?”', effects: { bond: 10, heat: 2 }, setFlags: ['wren_route'], cond: { minBond: 18 },
          responseLines: [
            { id: 'l_n2_031', who: 'wren', sprite: 'wren_neutral', text: 'Rent. My mother. Whether I locked the back door. Whether you’re coming in tomorrow.' },
            { id: 'l_n2_032', who: 'wren', sprite: 'wren_flustered', text: 'In that order. Obviously.' }
          ]
        },
        {
          text: 'Lean over the edge: “PLAY SOMETHING LOUDER!”', effects: { heat: 9, bond: 2 }, setFlags: ['roxy_route'],
          responseLines: [
            { id: 'l_n2_041', who: 'roxy', sprite: 'roxy_grin', text: 'FINALLY, some taste!' },
            { id: 'l_n2_042', who: 'narr', sprite: 'roxy_grin', text: 'She plays till the cab comes, and then she makes the cab wait. Four windows light up. Three of them clap. She counts.' }
          ]
        },
        {
          text: 'Pass the cigarette back. Let your fingers stay.', effects: { heat: 8, bond: 4 }, setFlags: [], cond: { minHeat: 18 },
          responseLines: [
            { id: 'l_n2_051', who: 'narr', sprite: 'wren_flustered', text: 'It’s nothing. It’s a handover. It takes eleven seconds.' },
            { id: 'l_n2_052', who: 'wren', sprite: 'wren_flustered', text: 'I quit, you know. I was doing so well.' }
          ]
        }
      ],
      escalation: { afterLine: 'l_n2_009', cg: 'cg_02', intensity: 1 }
    },

    /* ───────────── NIGHT 3 ───────────── */
    {
      id: 's_n3_diner', night: 3, priority: 10, loc: 'diner', bg: 'bg_diner', music: 'music_soft', clock: '2:04 AM',
      lines: [
        { id: 'l_n3_001', who: 'narr', text: 'The fuse box dies for good at one-thirty, so Wren flips the sign. By 2:04 AM you’re in the all-night diner across the avenue: red vinyl, humming pie case, neon running down the wet window in long strings.' },
        { id: 'l_n3_002', who: 'narr', sprite: 'roxy_neutral', text: 'Roxy has invited herself. She’s got one whole side of the booth, with the keytar case buckled in beside her.' },
        { id: 'l_n3_003', who: 'roxy', sprite: 'roxy_grin', text: 'Roxanne Wolf does not wait for a check.' },
        { id: 'l_n3_004', who: 'wren', sprite: 'wren_neutral', text: 'Roxanne Wolf ordered three sides of bacon. The check’s going to need a running start.' },
        { id: 'l_n3_005', who: 'narr', sprite: 'wren_neutral', sfx: 'sfx_bell', text: 'The pancakes land. Wren cuts hers into exact sixths, then stops, and slides the good one, the middle one with the butter, onto your plate.' },
        { id: 'l_n3_006', who: 'wren', sprite: 'wren_neutral', text: 'I always ask for the big booth. They always ask if I’m waiting for somebody. I started saying yes. It was easier.' },
        { id: 'l_n3_007', who: 'wren', sprite: 'wren_flustered', text: 'Eat your pancake. It’s getting sentimental.' },
        { id: 'l_n3_008', who: 'roxy', sprite: 'roxy_pout', text: 'I eat standing up. On tour. You sit down, somebody’s in your spot when you get back.' },
        { id: 'l_n3_009', who: 'roxy', sprite: 'roxy_neutral', text: 'What? It’s logistics.' },
        { id: 'l_n3_010', who: 'narr', clock: '2:58 AM', sfx: 'sfx_static', text: 'It’s nearly three when the lights dip, the whole block this time. The window goes black, and there’s your table reflected in it. You. Wren. Roxy. And a fourth.' },
        { id: 'l_n3_011', who: 'narr', text: 'In the glass he’s right beside you, knees up against the table, stacking sugar cubes with enormous care. In the booth the seat’s empty. The sugar’s going up all the same, one cube at a time.' },
        { id: 'l_n3_012', who: 'malo', text: 'Sweet.' },
        { id: 'l_n3_013', who: 'narr', clock: '3:00:00 AM', sfx: 'sfx_chime', text: 'It’s not clear he means the sugar. The clock over the pie case turns 3:00:00. He looks out of the window at you, and waits to find out whether you can see him.' }
      ],
      choices: [
        {
          text: 'Meet his eyes in the glass. “I see you.”', effects: { bond: 6, heat: 6 }, setFlags: ['saw_signal'],
          responseLines: [
            { id: 'l_n3_021', who: 'narr', text: 'Nothing moves in the booth. In the window, very slowly, he leans until his shoulder would be touching yours. Your sleeve goes warm.' },
            { id: 'l_n3_022', who: 'malo', text: 'Found.' }
          ]
        },
        {
          text: 'Pick up the whole check. Bacon and all.', effects: { bond: 9, heat: 4, tips: -18 }, setFlags: ['wren_route'], cond: { minTips: 18 },
          responseLines: [
            { id: 'l_n3_031', who: 'wren', cg: null, sprite: 'wren_flustered', text: 'You can’t. That’s my. I had a whole face ready for the check.' },
            { id: 'l_n3_032', who: 'narr', sprite: 'wren_smile', text: 'She folds the receipt into her paperback, right up against the rubber band.' }
          ]
        },
        {
          text: 'Steal Roxy’s last bacon. Hold eye contact.', effects: { heat: 10, bond: 2 }, setFlags: [], cond: { minHeat: 26 },
          responseLines: [
            { id: 'l_n3_041', who: 'narr', cg: null, sprite: 'roxy_grin', text: 'She leans across the table till you could count her eyelashes, and takes it back. With her teeth. Off your fork.' },
            { id: 'l_n3_042', who: 'wren', sprite: 'wren_neutral', text: 'I’m right here. I’m eating a pancake.' }
          ]
        },
        {
          text: '“Next time they ask, say we’re here.”', effects: { bond: 8, heat: 2 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n3_051', who: 'narr', cg: null, sprite: 'wren_neutral', text: 'Wren looks at you for a long moment. Then she flags down the waitress. “They came,” she says. That’s all.' },
            { id: 'l_n3_052', who: 'narr', sprite: 'wren_flustered', text: 'The waitress tops up your cup like she’s been waiting a year to do it.' }
          ]
        }
      ],
      escalation: { afterLine: 'l_n3_010', cg: 'cg_04', intensity: 1 }
    },

    /* ───────────── NIGHT 4 ───────────── */
    {
      id: 's_n4_ledger', night: 4, priority: 10, loc: 'backroom', bg: 'bg_backroom', music: 'music_heat', clock: '2:31 AM',
      lines: [
        { id: 'l_n4_001', who: 'narr', text: '2:31 AM. You go in back for filters. The green ledger’s lying open on the desk, and it turns out red ink is an actual thing people use.' },
        { id: 'l_n4_002', who: 'narr', text: 'Rent. Power. Three final notices, filed by date, because of course they are. On top, a letter on very thick paper: an offer for the building. The line at the bottom is still blank. The pen’s right beside it.' },
        { id: 'l_n4_003', who: 'wren', sprite: 'wren_neutral', text: 'You weren’t supposed to skip to the end.' },
        { id: 'l_n4_004', who: 'narr', sprite: 'wren_neutral', text: 'She’s in the doorway with her sleeves rolled up. She reaches for a joke. You watch her miss.' },
        { id: 'l_n4_005', who: 'wren', sprite: 'wren_neutral', text: 'He wants an answer by Monday. Luxury something. They’d keep the sign. For character.' },
        { id: 'l_n4_006', who: 'you', sprite: 'wren_neutral', text: 'Who else knows?' },
        { id: 'l_n4_007', who: 'wren', sprite: 'wren_neutral', text: 'The mop. I told the mop. That’s where I’m at.' },
        { id: 'l_n4_008', who: 'narr', sprite: 'wren_neutral', text: 'She sits down on a sack of beans and turns the ring on her tail until it clicks.' },
        { id: 'l_n4_009', who: 'wren', sprite: 'wren_neutral', text: 'I’m not scared of losing it. I’m scared I’d be relieved. And then what was the year for?' },
        { id: 'l_n4_010', who: 'wren', sprite: 'wren_flustered', text: 'Okay. That’s plenty of that. Somebody say something about coffee.' },
        { id: 'l_n4_011', who: 'narr', text: 'Nobody does. You sit down beside her. It’s a one-person sack. Her head finds your shoulder like it had the address, and all the breath goes out of her at once.' },
        { id: 'l_n4_012', who: 'narr', text: 'Her paw’s around your wrist, warm and inky. You can feel your own pulse going against her thumb. So can she. She doesn’t let go.' },
        { id: 'l_n4_013', who: 'wren', text: 'You should go home.' },
        { id: 'l_n4_014', who: 'narr', text: 'Her grip disagrees. For a long, warm, extremely quiet minute, so do you.' },
        { id: 'l_n4_015', who: 'narr', cg: null, clock: '3:00:00 AM', sprite: 'malo_soft', sfx: 'sfx_chime', text: '3:00:00. A napkin slides under the door. It’s a drawing: one small table, four chairs. He’s pressed so hard the pen’s gone through.' },
        { id: 'l_n4_016', who: 'roxy', sprite: 'roxy_pout', text: 'I’m not listening! I’m just standing near a door! …How much is it? I’ve got a watch. It’s a really stupid watch.' }
      ],
      choices: [
        {
          text: 'Close the ledger. “I didn’t see a thing.”', effects: { bond: 4, heat: 2 }, setFlags: [],
          responseLines: [
            { id: 'l_n4_021', who: 'narr', sprite: 'wren_neutral', text: 'She nods. It’s what she wanted. It’s the loneliest favor you’ve ever done anyone.' }
          ]
        },
        {
          text: 'Pick up the second pencil. “Show me.”', effects: { bond: 9, heat: 3 }, setFlags: ['saw_the_ledger', 'wren_route'],
          responseLines: [
            { id: 'l_n4_031', who: 'wren', sprite: 'wren_flustered', text: 'It’s really boring.' },
            { id: 'l_n4_032', who: 'you', sprite: 'wren_flustered', text: 'I’m really stubborn.' },
            { id: 'l_n4_033', who: 'narr', sprite: 'wren_smile', text: 'You’re both still there at five. It’s still bad. But there’s a page in it now with two sets of handwriting.' }
          ]
        },
        {
          text: 'Open the door. “Roxy. How loud can you play tomorrow?”', effects: { heat: 9, bond: 4 }, setFlags: ['saw_the_ledger', 'roxy_route'],
          responseLines: [
            { id: 'l_n4_041', who: 'roxy', sprite: 'roxy_grin', text: 'Gremlin. Sweetheart. Which neighborhood do you want to hear it?' },
            { id: 'l_n4_042', who: 'wren', sprite: 'wren_flustered', text: 'I’m putting the mop in charge of all of you.' }
          ]
        },
        {
          text: 'Kiss the ink off her knuckles.', effects: { heat: 10, bond: 7 }, setFlags: ['saw_the_ledger', 'kissed_once', 'wren_route'], cond: { minHeat: 34, minBond: 29 },
          responseLines: [
            { id: 'l_n4_051', who: 'narr', sprite: 'wren_flustered', fx: 'heart', sfx: 'sfx_heart', text: 'One knuckle at a time. It doesn’t come off. You’re thorough anyway.' },
            { id: 'l_n4_052', who: 'wren', sprite: 'wren_flustered', text: 'That’s permanent ink.' },
            { id: 'l_n4_053', who: 'wren', sprite: 'wren_flustered', text: '…You missed one.' }
          ]
        }
      ],
      escalation: { afterLine: 'l_n4_010', cg: 'cg_06', intensity: 2 }
    },

    /* ───────────── NIGHT 5 ───────────── */
    {
      id: 's_n5_party', night: 5, priority: 10, loc: 'cafe', bg: 'bg_cafe', music: 'music_heat', clock: '2:41 AM',
      lines: [
        { id: 'l_n5_001', who: 'narr', text: '2:41 AM. It isn’t just you. It’s wall to wall: wet coats, borrowed chairs, somebody’s grandmother taking a cellist for everything he’s got at cards.' },
        { id: 'l_n5_002', who: 'narr', sprite: 'roxy_grin', sfx: 'sfx_keytar', text: 'Roxy hits the stage like it called her a name. Four pallets and a rug. It reaches the back wall. It reaches the laundromat.' },
        { id: 'l_n5_003', who: 'roxy', sprite: 'roxy_grin', text: 'ONE YEAR of the worst-lit stage in this city! I am the best! And you’re all still here, so you’re not bad either!' },
        { id: 'l_n5_004', who: 'narr', sprite: 'roxy_pout', text: 'Between songs she finds you in the crowd, and her face does something with no swagger in it at all. She isn’t counting the room. It’s the first night you’ve seen her not count.' },
        { id: 'l_n5_005', who: 'narr', sprite: 'wren_neutral', text: 'Wren’s beside you behind the counter, wiping a spot that’s been clean for a year.' },
        { id: 'l_n5_006', who: 'wren', sprite: 'wren_neutral', text: 'I opened a room so I wouldn’t have to be alone in one.' },
        { id: 'l_n5_007', who: 'wren', sprite: 'wren_smile', text: 'It worked. I’d like that on the record.' },
        { id: 'l_n5_008', who: 'wren', sprite: 'wren_flustered', text: 'Strike that from the record.' },
        { id: 'l_n5_009', who: 'narr', sprite: 'wren_smile', text: 'There’s a letter on thick paper in the till, under the twenties. She takes it out, folds it twice, and levels the wobbly table with it.' },
        { id: 'l_n5_010', who: 'narr', sprite: 'wren_smile', text: 'Then somebody turns the lamps down, and Roxy slides into the slow one.' },
        { id: 'l_n5_011', who: 'narr', text: 'Wren’s hand finds yours under the counter and stays. Roxy looks at you over the keys like a dare. The whole room’s gone gold and pink and breathing, and you’re in the exact middle of it, and nobody wants to go home.' },
        { id: 'l_n5_012', who: 'wren', text: 'Stay after.' },
        { id: 'l_n5_013', who: 'narr', text: 'She says it low, just to you. Across the room Roxy says it too, just to you. Unfortunately, Roxy’s microphone is on.' },
        { id: 'l_n5_014', who: 'narr', cg: null, clock: '3:00:00 AM', sprite: 'malo_soft', sfx: 'sfx_chime', text: '3:00:00. The bell doesn’t ring. He’s already here: the corner booth, the glass of water, a napkin held out in both hands.' },
        { id: 'l_n5_015', who: 'narr', sprite: 'malo_soft', text: 'He’s drawn tonight. Wren, Roxy, you, every face in the room. In the drawing, the corner booth is empty. He’s left himself out.' },
        { id: 'l_n5_016', who: 'narr', sprite: 'malo_soft', text: 'It’s closing time, technically. Nobody moves. It seems to be up to you.' }
      ],
      choices: [
        {
          text: '“Wren. Roxy. Malone. Everybody in the picture. Now.”', effects: { bond: 9, heat: 9 }, setFlags: ['party_set'],
          cond: { flags: ['wren_route', 'roxy_route', 'malo_trust'] },
          responseLines: [
            { id: 'l_n5_021', who: 'narr', sprite: 'wren_flustered', text: 'It takes some arranging. Wren won’t look at the camera, Roxy won’t look at anything else, and Malone has to kneel. You prop the phone on the till. Nobody touches the till. Wren lets you.' },
            { id: 'l_n5_022', who: 'roxy', sprite: 'roxy_grin', text: 'Everybody say ROYALTIES!' },
            { id: 'l_n5_023', who: 'narr', sprite: 'malo_soft', fx: 'flash', sfx: 'sfx_click', text: 'Click. For once, all four of you are in it.' }
          ]
        },
        {
          text: 'Give Malone the pen. “You forgot someone.”', effects: { bond: 6, heat: 6 }, setFlags: ['three_am_truth'], hidden: true,
          cond: { flags: ['malo_trust', 'saw_signal'] },
          responseLines: [
            { id: 'l_n5_031', who: 'narr', sprite: 'malo_tilt', sfx: 'sfx_static', text: 'He looks at the pen. All over the room, face down on tables, every phone lights up at once. The music stops. He clears a throat he may not have.' },
            { id: 'l_n5_032', who: 'malo', sprite: 'malo_soft', text: 'I never meant to frighten anyone; I only kept stepping into the picture because I hoped that, one night, somebody would look at it and be glad I was there.' },
            { id: 'l_n5_033', who: 'narr', sprite: 'roxy_pout', text: 'Nobody says a word. Roxy’s black streaks are running for real. Wren pours a second glass of water, carries it to the corner booth, and sits down across from him.' },
            { id: 'l_n5_034', who: 'narr', sprite: 'malo_soft', text: 'So he draws himself in, very small. You take the pen back and make him bigger.' }
          ]
        },
        {
          text: 'Turn the sign yourself. Stay behind with Wren.', effects: { bond: 10, heat: 4 }, setFlags: ['wren_route'],
          responseLines: [
            { id: 'l_n5_041', who: 'narr', sprite: 'wren_neutral', text: 'You flip it to CLOSED. Wren watches you do it, and something in her shoulders finally clocks out.' },
            { id: 'l_n5_042', who: 'wren', sprite: 'wren_flustered', text: 'I own two chairs now. Upstairs. I’m told that’s how it starts.' }
          ]
        },
        {
          text: 'Get up on the stage with Roxy.', effects: { heat: 11, bond: 2 }, setFlags: [], cond: { minHeat: 40 },
          responseLines: [
            { id: 'l_n5_051', who: 'roxy', sprite: 'roxy_grin', sfx: 'sfx_keytar', text: 'Ladies! Gentlemen! Gremlins! My CREW!' },
            { id: 'l_n5_052', who: 'narr', cg: 'cg_03', fx: 'heart', text: 'She hooks an arm around your neck and plays the whole encore one-handed. By the end there’s purple lipstick on your cheek, and the crowd is being unbearable about it.' }
          ]
        }
      ],
      escalation: { afterLine: 'l_n5_010', cg: 'cg_09', intensity: 3 }
    }
  ];

  AH.ENDINGS = [
    {
      id: 'ending_after_hours', title: 'After Hours', priority: 100, art: 'cg_10',
      cond: { minBond: 70, minHeat: 70, flags: ['party_set'] },
      hint: 'Everybody in the picture, and nobody pretending otherwise.',
      paragraphs: [
        'The photo goes up behind the till, next to the health certificate. Wren’s looking at her shoes. Roxy’s looking at the lens. Malone is mostly a tall smudge with a thumb up. You’re in the middle, laughing at something nobody can remember.',
        'The building doesn’t get sold. There’s a rent jar, and a set every Thursday, and a line around the corner for the wolf who turned down a tour to play four pallets and a rug. Wren does the books on Sundays with the door open. Some nights there’s one of them at the counter when you come in, and some nights there’s all three, and nobody ever asks you to pick. It was always a booth for four.',
        'You flip the sign yourself. Upstairs somebody’s burning pancakes, somebody’s arguing about the salt, and somebody very tall is standing on the landing, holding the door. The café closes at three. You take the stairs two at a time.'
      ]
    },
    {
      id: 'ending_signal', title: 'Signal Found', priority: 90, art: 'cg_08',
      cond: { flags: ['malo_trust', 'saw_signal', 'three_am_truth'] },
      hint: 'Someone at 3:00:00 has been trying to tell you something.',
      paragraphs: [
        'In the morning you look for the app on your phone, and there isn’t one. There are only the pictures: two hundred and six of them, going back a year. The café. The rain. Wren asleep on a ledger. And in every one, right at the edge, a tall shape trying to get into frame.',
        'Then the newer ones. You at the counter. You, waving. A diner window with four people in it. They get closer and they get brighter, and in the last one he isn’t at the edge at all. He’s beside you, ears up, holding an empty glass like a trophy. He drank it. It took him a year.',
        'At 3:00:00 the bell rings its one note. He uses the door now, ducking under the lintel, shaking off the rain. “Good evening,” says Malone. He’s been practicing. He has a whole sentence ready every night. Tonight’s is: “May I walk you home?” You take the big careful hand. Behind you both a shutter clicks, and for once it’s Wren’s.'
      ]
    },
    {
      id: 'ending_last_call', title: 'Last Call', priority: 60, art: 'cg_07',
      cond: { minHeat: 60, flags: ['roxy_route'] },
      hint: 'Stand at the back wall. Tell her if it reaches.',
      paragraphs: [
        'Roxanne Wolf plays The Last Drop every Thursday. The posters say ONE NIGHT ONLY. They’ve said it for eleven weeks.',
        'The band called again. Then they called with a number. She put them on speaker so you could hear her say no, and then she rang back and said it a second time, because she’d enjoyed it. The fill-in sent flowers. Roxy sent back four pages of notes on the bridge. They were good notes. They were kind. She’s told nobody but you.',
        'Last call. The room’s empty, and she’s still sitting on the edge of the stage with her boots off, purple nails tapping the pallet. “Well?” she says. “Did it reach?” You’re at the back wall, where you always stand. You tell her it did. She doesn’t check the room. She just holds out a hand, green claws and all, and grins like a lit match. “Encore,” says Roxanne Wolf. “Private show. Get the door, gremlin.”'
      ]
    },
    {
      id: 'ending_opening', title: 'Opening the Door', priority: 50, art: 'cg_05',
      cond: { minBond: 60, flags: ['wren_route'] },
      hint: 'She never reads the last chapter. Be there when she does.',
      paragraphs: [
        'The last customer goes home. The corner booth’s just a booth again, and a glass. Wren locks up, tests the door, and for once doesn’t test it twice. Then she holds the other one open, the one to the stairs, and doesn’t make a joke about it.',
        'Her apartment’s one lamp and a wall of paperbacks. She takes down the softest one, rolls the rubber band off the last chapter and onto her own wrist, and reads it to you out loud, badly, doing all the voices, her feet in your lap. It wasn’t the butler. It was nobody you’d have guessed. She’s quiet for a while after. “Huh,” says Wren. “They were okay.”',
        'She still doesn’t sleep much. But around five, with the rain letting up, you feel her stop counting. In the morning, which she hates, there’s a key beside your cup. Black coffee, pinch of salt. “We open at eight,” she says. “That’s a whole day I don’t know what to do with.” She turns the ring on her tail, once. “I was hoping you’d have notes.”'
      ]
    },
    {
      id: 'ending_regular', title: 'Regular', priority: 0, art: 'cg_01',
      cond: {},
      hint: 'There’s always a cup with your name on it.',
      paragraphs: [
        'You stack the chairs. You get a slice of cake in a napkin for the walk home. ANNIVERARY, it says, or most of it.',
        'Nothing’s exactly settled. The letter’s still holding up the wobbly table, the rent’s still the rent, and Roxy still says every show’s her last. But there’s a hook by the back door that people have started leaving empty, and after a week or so you work out it’s for your coat.',
        'Some people get the big love story. You get a cup poured before you’ve got your scarf off, a rude chord from the corner stage, and one careful wave at 3:00:00. “The usual?” says Wren. It might be the nicest thing anyone’s ever called you. And there’s always tomorrow. The door opens at eight.'
      ]
    }
  ];
})(window.AH);
