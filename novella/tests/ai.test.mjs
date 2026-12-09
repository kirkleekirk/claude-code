// Tests for the built-in story builder (studio/ai): reading stories in many
// formats, recognising pictures, and staging everything into a script that
// compiles and passes the checker with no warnings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine, lint } from './helpers.mjs';

const NV = loadEngine();
const { detectFormat, parseStory, storyStats } = await import('../studio/ai/importers.js');
const { directStory, adaptScript } = await import('../studio/ai/director.js');
const { analyzePixels, classifyImage } = await import('../studio/ai/vision.js');
const { detectEmotion, fuzzyFind, terms, placeScore } = await import('../studio/ai/text.js');

const SAMPLES = {
  prose: `Chapter 1: The Café

The rain had not stopped all evening. Mika wiped the counter for the third time and looked at the door.

"Nobody's coming tonight," she sighed.

Pip floated over from the shelf. "Don't say that! Somebody always comes."

"You always say that."

"And I'm always right!" Pip laughed.

The door creaked open, and a stranger stepped inside.

"Welcome to the Starlight Café," Mika said, smiling. "What can I get you?"

Chapter 2: The Rooftop

Later that night, they climbed to the rooftop.

"Look," Pip whispered. "That's where I'm from."
`,
  screenplay: `Title: Starlight

INT. CAFÉ - NIGHT

Rain against the windows. MIKA wipes the counter.

MIKA
(sighing)
Nobody's coming tonight.

PIP
Don't say that! Somebody always comes.

CUT TO:

EXT. ROOFTOP - NIGHT

PIP (V.O.)
That's where I'm from.
`,
  chat: `# Episode 1

Mika: Hey, are you awake?
Leo: Barely. What's up?
Mika: Just come. Please!

Choice: Should Leo go?
- Go to the park -> Park
- Stay in bed
    Leo: Nope. Too tired.
    -> Ending

# Park
Leo: Okay, I'm here.

# Ending
THE END
`,
  twee: `:: StoryTitle
The Lost Key

:: StoryData
{"start": "Begin"}

:: Begin
You wake up in a dark room.
Mika: Finally, you're awake!
<<set $courage to 1>>
[[Open the door->Door]]
[[Go back to sleep|Sleep]]

:: Door
The door creaks. Light floods in.
[[Leave->End]]

:: Sleep
You sleep forever.

:: End
Mika: We made it.
`,
  ink: `VAR trust = 0
=== start ===
Mika: Do you trust me?
* [Yes]
    ~ trust = trust + 1
    Mika: Great!
    -> garden
* [No]
    Mika: Oh...
    -> END
=== garden ===
The garden is quiet.
-> END
`,
};

let seq = 0;
const img = (name, category, vision = {}) => ({ id: 'a' + ++seq, name, type: 'image', category, original: name + '.png', vision });
const aud = (name, category) => ({ id: 'a' + ++seq, name, type: 'audio', category, original: name + '.ogg' });
const ASSETS = () => [
  img('mika happy', 'sprite', { kind: 'sprite', character: 'mika', expression: 'happy', accent: '#e05a8a' }),
  img('mika sad', 'sprite', { kind: 'sprite', character: 'mika', expression: 'sad', accent: '#e05a8a' }),
  img('mika', 'sprite', { kind: 'sprite', character: 'mika', accent: '#e05a8a' }),
  img('img 2041', 'sprite', { kind: 'sprite', accent: '#5aa0e0' }),
  img('cafe night', 'background', { kind: 'background', tags: ['indoor', 'warm', 'dark', 'night'] }),
  img('rooftop', 'background', { kind: 'background', tags: ['outside', 'night', 'sky'] }),
  img('dsc 0001', 'background', { kind: 'background', tags: ['outside', 'day', 'nature', 'green'] }),
  aud('calm theme', 'music'),
  aud('door creak', 'sound'),
  aud('rain ambience', 'ambience'),
];

/** Compiles + lints a director result against the (renamed) assets. */
function check(res, assets) {
  const names = (type) => assets.filter((a) => a.type === type).map((a) => res.renames.get(a.id) || a.name);
  const characters = res.characters.map((c) => ({ id: c.id, name: c.name }));
  const program = NV.Script.compile([{ name: 'story', text: res.script }], { characters });
  const issues = program.issues.concat(lint(program, { images: names('image'), audio: names('audio'), video: names('video'), characters }));
  return { program, problems: issues.filter((i) => i.severity !== 'info') };
}

test('recognises story formats', () => {
  assert.equal(detectFormat(SAMPLES.screenplay).format, 'screenplay');
  assert.equal(detectFormat(SAMPLES.chat).format, 'chat');
  assert.equal(detectFormat(SAMPLES.twee).format, 'twee');
  assert.equal(detectFormat(SAMPLES.ink).format, 'ink');
  assert.equal(detectFormat(SAMPLES.prose).format, 'prose');
  assert.equal(detectFormat('label start:\n    e "Hi!"\n').format, 'renpy');
  assert.equal(detectFormat('label start\nscene park\nMika: Hi!\n').format, 'novella');
});

test('reads who says what in prose', () => {
  const s = parseStory(SAMPLES.prose);
  const says = [];
  const walk = (bs) => bs.forEach((b) => b.t === 'say' && says.push(b.who + ': ' + b.text));
  s.sections.forEach((sec) => walk(sec.beats));
  assert.deepEqual([...s.speakers.values()].map((x) => x.name), ['Mika', 'Pip']);
  assert.equal(says[0], "Mika: Nobody's coming tonight.", 'pronoun "she" resolves to Mika');
  assert.equal(says[1], "Pip: Don't say that! Somebody always comes.", 'action beat names the speaker');
  assert.equal(says[2], 'Mika: You always say that.', 'unattributed lines alternate');
  assert.equal(s.sections.length, 2);
  assert.equal(s.sections[1].beats[0].t, 'place');
  const st = storyStats(s);
  assert.equal(st.characters, 2);
  assert.ok(st.lines >= 6);
});

test('reads screenplay headings, parentheticals and transitions', () => {
  const s = parseStory(SAMPLES.screenplay);
  assert.equal(s.title, 'Starlight');
  const beats = s.sections[0].beats;
  const place = beats.find((b) => b.t === 'place');
  assert.equal(place.text.toLowerCase(), 'café');
  assert.equal(place.time, 'night');
  assert.equal(place.io, 'indoor');
  const sigh = beats.find((b) => b.t === 'say' && b.who === 'Mika');
  assert.equal(sigh.emotion, 'sad');
  assert.ok(beats.some((b) => b.t === 'cue' && b.kind === 'transition'));
});

test('reads Twine and ink branches', () => {
  const tw = parseStory(SAMPLES.twee);
  assert.equal(tw.title, 'The Lost Key');
  assert.deepEqual(tw.sections.map((x) => x.label), ['start', 'door', 'sleep', 'end_part']);
  const ch = tw.sections[0].beats.find((b) => b.t === 'choice');
  assert.deepEqual(ch.options.map((o) => o.label), ['door', 'sleep']);
  const ink = parseStory(SAMPLES.ink);
  const c2 = ink.sections[0].beats.find((b) => b.t === 'choice');
  assert.deepEqual(c2.options.map((o) => o.text), ['Yes', 'No']);
  assert.ok(c2.options[0].beats.some((b) => b.t === 'set' && /trust \+= 1/.test(b.src)));
});

for (const [name, text] of Object.entries(SAMPLES)) {
  test('builds a clean game from a ' + name + ' story', () => {
    const assets = ASSETS();
    const res = directStory(parseStory(text), assets);
    const { problems, program } = check(res, assets);
    assert.deepEqual(problems.map((p) => 'line ' + p.line + ': ' + p.message), [], res.script);
    assert.ok(program.labels.start != null, 'has a start label');
    assert.ok(res.report.length > 0, 'explains what it did');
  });
}

test('stages the prose story sensibly', () => {
  const assets = ASSETS();
  const res = directStory(parseStory(SAMPLES.prose), assets);
  const s = res.script;
  assert.match(s, /^scene cafe night with fade$/m);
  assert.match(s, /^weather rain$/m, 'rain in the first lines becomes weather');
  assert.match(s, /^ambience rain ambience fade=2$/m);
  assert.match(s, /^music calm theme fade=2$/m);
  assert.match(s, /^show mika sad at center with dissolve$/m, 'enters with the mood of her first line');
  assert.match(s, /^move mika to left 0\.5s$/m, 'makes room for a second character');
  assert.match(s, /^sound door creak\nThe door creaked open/m, 'sound effect right before the line that needs it');
  assert.doesNotMatch(s, /^sound door creak\nThe rain/m, 'no sound for a door that is only looked at');
  assert.match(s, /^Mika \(happy\): Welcome/m, 'face changes with the mood');
  assert.match(s, /^scene rooftop with dissolve$/m);
  // the unnamed picture is given to the character who has none, by colour
  assert.equal(res.renames.get('a4') || '', '');
  const pip = res.characters.find((c) => c.name === 'Pip');
  assert.ok(pip);
  assert.deepEqual(res.settings.title, { background: 'cafe night', music: 'calm theme' });
});

test('gives unnamed pictures to places by how they look', () => {
  const assets = ASSETS();
  const res = directStory(parseStory(SAMPLES.chat), assets);
  // "Park" gets the green outdoor photo, renamed after the place
  const park = assets.find((a) => a.name === 'dsc 0001');
  assert.equal(res.renames.get(park.id), 'park');
  assert.match(res.script, /^label park\nscene park with dissolve$/m);
  assert.ok(res.report.some((r) => r.kind === 'guess'));
});

test('crowded scenes swap the quietest character out', () => {
  let n = 0;
  const pic = (name, vision) => ({ id: 'p' + ++n, name, type: 'image', category: 'sprite', vision });
  const assets = ['ann', 'bob', 'cat', 'dan'].map((c) => pic(c, { character: c })).concat([{ id: 'bg', name: 'classroom', type: 'image', category: 'background', vision: { tags: ['indoor'] } }]);
  const res = directStory(parseStory('INT. CLASSROOM - DAY\n\nANN\nHi.\n\nBOB\nHey.\n\nCAT\nYo.\n\nDAN\nSorry.\n'), assets);
  assert.match(res.script, /^hide ann with dissolve\nshow dan neutral at left with dissolve$/m);
  assert.deepEqual(check(res, assets).problems, []);
});

test('works with no pictures at all', () => {
  const res = directStory(parseStory('Ann: Hi!\nBob: Hello.\n'), []);
  assert.match(res.script, /^scene gradient #[0-9a-f]{6} #[0-9a-f]{6} with fade$/m);
  assert.deepEqual(check(res, []).problems, []);
});

test('keeps tricky text intact', () => {
  const text = 'Ann: Pick -> wisely [or not] {now}\nBob: # not a comment\nBob: "Quoted" first\nShow me the way: the sign said [STOP].\n';
  const res = directStory(parseStory(text), []);
  const { program, problems } = check(res, []);
  assert.deepEqual(problems, []);
  const says = program.code.filter((c) => c.op === 'say').map((c) => NV.Markup.plain(NV.Markup.interpolate(c.text, { get: () => undefined, vars: {} })));
  assert.deepEqual(says, ['Pick -> wisely [or not] {now}', '# not a comment', '"Quoted" first', 'Show me the way: the sign said [STOP].']);
});

test('connects files to the names an existing Ren\'Py script uses', () => {
  const assets = [
    { id: 'x1', name: 'eileen happy 01', type: 'image', category: 'other', original: 'Eileen_Happy_01.png' },
    { id: 'x2', name: 'dsc 0001', type: 'image', category: 'background', vision: { kind: 'background', tags: ['outside', 'day', 'nature', 'green'] } },
    { id: 'x3', name: 'theme', type: 'audio', category: 'music' },
  ];
  const script = 'define e = Character("Eileen")\nlabel start:\n    scene bg park\n    show eileen happy\n    play music "audio/theme.ogg" fadein 1.0\n    e "Hi!"\n    play sound "knock.ogg"\n';
  const res = adaptScript(script, assets);
  assert.equal(res.renames.get('x1'), 'eileen happy');
  assert.equal(res.renames.get('x2'), 'bg park');
  assert.equal(assets[0].category, 'sprite');
  assert.deepEqual(res.missing.map((m) => m.name), ['knock']);
  assert.ok(res.report.some((r) => r.kind === 'tip' && /knock/.test(r.text)));
});

test('recognises character cut-outs and backgrounds from pixels', () => {
  // a 60x100 picture: transparent edges with an opaque figure in the middle
  const w = 60, h = 100;
  const cut = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inside = x > 15 && x < 45 && y > 8;
      cut.set(inside ? [230, 120, 150, 255] : [0, 0, 0, 0], i);
    }
  const f1 = analyzePixels({ data: cut, w, h, srcW: 600, srcH: 1000 });
  assert.equal(classifyImage(f1, 'IMG_0001.png').kind, 'sprite');
  assert.equal(classifyImage(f1, 'mika_happy.png', { speakers: ['Mika'] }).character, 'mika');
  assert.equal(classifyImage(f1, 'mika_happy.png', { speakers: ['Mika'] }).expression, 'happy');
  // a wide, fully opaque blue-sky picture
  const W = 96, H = 54;
  const sky = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) sky.set(y < H * 0.6 ? [120, 180, 250, 255] : [70, 150, 60, 255], (y * W + x) * 4);
  const f2 = analyzePixels({ data: sky, w: W, h: H, srcW: 1920, srcH: 1080 });
  const c2 = classifyImage(f2, 'DSC_1234.jpg');
  assert.equal(c2.kind, 'background');
  assert.ok(c2.tags.includes('sky') || c2.tags.includes('outside'), JSON.stringify(c2.tags));
});

test('text helpers', () => {
  assert.equal(detectEmotion('Stop it!', 'she snapped angrily'), 'angry');
  assert.equal(fuzzyFind('mikka', [{ n: 'Mika' }, { n: 'Leo' }], (x) => x.n).item.n, 'Mika');
  assert.ok(placeScore(terms('the coffee shop'), terms('cafe')) > 0.5, 'synonyms fold together');
});
