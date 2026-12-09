// Unit tests for the engine's language layer: expressions, text markup, the
// script compiler and the linter. Run with `npm test`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine, compile, lint, readText } from './helpers.mjs';

const NV = loadEngine();
const E = NV.Expr;
const ev = (src, vars = {}) => E.evaluate(E.parse(src), { vars });

// A tiny interpreter for compiled control flow (labels, jumps, conditions,
// choices). It lets the tests check that every jump target the compiler
// writes lands in the right place, without needing a browser.
function run(program, { picks = [], vars = {}, label = null, max = 2000 } = {}) {
  const said = [];
  const scope = { vars: Object.assign({}, vars) };
  for (const d of program.defaults) if (!(d.path[0] in scope.vars)) scope.vars[d.path[0]] = E.evaluate(d.expr, scope);
  const stack = [];
  let pc = label ? program.labels[label] : program.start;
  for (let steps = 0; steps < max; steps++) {
    const ins = program.code[pc];
    if (!ins) return { said, vars: scope.vars, ended: 'fell off' };
    pc++;
    switch (ins.op) {
      case 'say':
        said.push((ins.speaker ? ins.speaker + ': ' : '') + ins.text);
        break;
      case 'set': {
        const old = scope.vars[ins.path[0]];
        scope.vars[ins.path[0]] = E.combine(old, ins.aop || '=', E.evaluate(ins.expr, scope));
        break;
      }
      case 'jf':
        if (!NV.util.truthy(E.evaluate(ins.cond, scope))) pc = ins.target;
        break;
      case 'goto':
        pc = ins.target;
        break;
      case 'jump':
        pc = program.labels[ins.label];
        break;
      case 'call':
        stack.push(pc);
        pc = program.labels[ins.label];
        break;
      case 'return':
        if (!stack.length) return { said, vars: scope.vars, ended: 'return' };
        pc = stack.pop();
        break;
      case 'end':
        return { said, vars: scope.vars, ended: 'end' };
      case 'choice': {
        const want = picks.shift();
        const open = ins.options.filter((o) => !o.cond || NV.util.truthy(E.evaluate(o.cond, scope)));
        const opt = open.find((o) => o.text === want) || open[0];
        if (ins.prompt) said.push(ins.prompt);
        said.push('> ' + opt.text);
        if (opt.label) {
          stack.push(ins.end);
          pc = program.labels[opt.label];
        } else pc = opt.target;
        break;
      }
      default:
        break;
    }
  }
  throw new Error('script did not finish (infinite loop?)');
}

// ------------------------------------------------------------ expressions

test('expressions follow normal maths rules', () => {
  assert.equal(ev('1 + 2 * 3'), 7);
  assert.equal(ev('(1 + 2) * 3'), 9);
  assert.equal(ev('2 ** 3'), 8);
  assert.equal(ev('7 % 3'), 1);
  assert.equal(ev('10 / 4'), 2.5);
  assert.equal(ev('-x + 1', { x: 5 }), -4);
});

test('expressions: text, comparisons and logic are beginner-friendly', () => {
  assert.equal(ev('"a" + 1'), 'a1');
  assert.equal(ev('"5" == 5'), true, 'numbers typed as text still compare equal');
  assert.equal(ev('x = 5', { x: 5 }), true, 'a single = compares inside conditions');
  assert.equal(ev('3 > 2 and 1 < 0'), false);
  assert.equal(ev('not true'), false);
  assert.equal(ev('name or "nobody"', { name: '' }), 'nobody');
  assert.equal(ev('x in [1, 5]', { x: 5 }), true);
  assert.equal(ev('a.b', { a: { b: 42 } }), 42);
  assert.equal(ev('missing'), null, 'unknown variables are empty, not errors');
});

test('expressions: built-in functions', () => {
  assert.equal(ev('max(1, 9, 3)'), 9);
  assert.equal(ev('min(4, 2)'), 2);
  assert.equal(ev('len("hello")'), 5);
  assert.equal(ev('upper("hi")'), 'HI');
  assert.equal(ev('round(2.6)'), 3);
  assert.equal(ev('clamp(15, 0, 10)'), 10);
  for (let i = 0; i < 20; i++) {
    const r = ev('randint(1, 3)');
    assert.ok(r >= 1 && r <= 3 && Number.isInteger(r));
  }
});

test('expressions: mistakes give plain-language errors', () => {
  assert.throws(() => E.parse('1 +'), /missing at the end/);
  assert.throws(() => E.parse('(1'), /missing its "\)"/);
  assert.throws(() => E.parse('"open'), /closing quote/);
});

test('expressions: assignments and analysis helpers', () => {
  assert.deepEqual(E.parseAssignment('score += 2'), { path: ['score'], op: '+=', expr: { t: 'lit', v: 2 } });
  assert.deepEqual(E.parseAssignment('player.hp = 10').path, ['player', 'hp']);
  assert.equal(E.combine(5, '+=', 2), 7);
  assert.equal(E.combine('ab', '+=', 'c'), 'abc');
  assert.equal(E.combine(3, '*=', 4), 12);
  assert.deepEqual([...E.variablesOf(E.parse('a + b.c * max(d, 1)'))].sort(), ['a', 'b', 'd']);
  assert.equal(E.hasLooseEquals(E.parse('x = 5')), true);
  assert.equal(E.hasLooseEquals(E.parse('x == 5')), false);
});

// ------------------------------------------------------------ markup

test('markup: style tags, waits and paragraph breaks', () => {
  const t = NV.Markup.parse('Hi {b}there{/b}{w=0.5}!{p}Next');
  assert.deepEqual(
    t.map((x) => x.type),
    ['text', 'text', 'wait', 'text', 'wait', 'br', 'text'],
  );
  assert.equal(t[1].style.b, true);
  assert.equal(t[2].time, 0.5);
  assert.equal(NV.Markup.plain('{b}x{/b}{w} y'), 'x y');
});

test('markup: markdown shortcuts and unknown tags', () => {
  assert.equal(NV.Markup.markdownToTags('**bold** and *it*'), '{b}bold{/b} and {i}it{/i}');
  assert.deepEqual(NV.Markup.problems('{b}ok{/b} {nope}x{/nope}'), ['nope', 'nope']);
  assert.deepEqual(NV.Markup.problems('{color=#f00}red{/color} {shake}!{/shake}'), []);
});

test('markup: [variables] are filled in', () => {
  const vars = { name: 'Robin', n: 3 };
  const out = NV.Markup.interpolate('Hi [name], you have [n + 1] cookies.', (src) => E.evaluate(E.parse(src), { vars }));
  assert.equal(out, 'Hi Robin, you have 4 cookies.');
  assert.equal(NV.Markup.interpolate('No vars here', () => 'x'), 'No vars here');
});

// ------------------------------------------------------------ compiler

test('compiler: dialogue in Novella and Ren\'Py styles', () => {
  const p = compile(`define e = Character("Eileen", color="#c8ffc8")
label start:
    e "Hello from Ren'Py style!"
    e happy "With an expression."
    "Narration in quotes: with a colon."
    Mika: Hi there!
    Old Man: Back in my day...
    It was 10:30 and the train left.
    Outside, the snow keeps falling: the stars look lonely.
`);
  const says = p.code.filter((c) => c.op === 'say').map((c) => [c.speaker, c.attrs, c.text]);
  assert.deepEqual(says, [
    ['e', '', "Hello from Ren'Py style!"],
    ['e', 'happy', 'With an expression.'],
    [null, '', 'Narration in quotes: with a colon.'],
    ['Mika', '', 'Hi there!'],
    ['Old Man', '', 'Back in my day...'],
    [null, '', 'It was 10:30 and the train left.'],
    [null, '', 'Outside, the snow keeps falling: the stars look lonely.'],
  ]);
  assert.deepEqual(p.characters.map((c) => [c.id, c.name, c.color]), [['e', 'Eileen', '#c8ffc8']]);
});

test('compiler: if / elif / else pick exactly one branch', () => {
  const src = `default x = 0
label start
if x == 1:
    one
elif x = 2:
    two
else:
    many
done
`;
  const p = compile(src);
  assert.deepEqual(run(p, { vars: { x: 1 } }).said, ['one', 'done']);
  assert.deepEqual(run(p, { vars: { x: 2 } }).said, ['two', 'done']);
  assert.deepEqual(run(p, { vars: { x: 7 } }).said, ['many', 'done']);
});

test('compiler: while loops and $ / set statements', () => {
  const p = compile(`default n = 0
label start
while n < 3:
    $ n += 1
    Tick [n]
set n *= 10
end
`);
  const r = run(p);
  assert.deepEqual(r.said, ['Tick [n]', 'Tick [n]', 'Tick [n]']);
  assert.equal(r.vars.n, 30);
  assert.equal(r.ended, 'end');
});

test('compiler: menus jump to the right option and continue after', () => {
  const p = compile(`default tries = 0
label start
menu:
    "Where to?"
    "Go home":
        Home it is.
    "Stay out" if tries < 3:
        $ tries += 1
        One more song.
After the choice.
`);
  assert.deepEqual(run(p, { picks: ['Go home'] }).said, ['Where to?', '> Go home', 'Home it is.', 'After the choice.']);
  const r = run(p, { picks: ['Stay out'] });
  assert.deepEqual(r.said, ['Where to?', '> Stay out', 'One more song.', 'After the choice.']);
  assert.equal(r.vars.tries, 1);
});

test('compiler: choices that call labels come back afterwards', () => {
  const p = compile(`label start
choice:
    Order tea -> tea
    Leave
Back at the counter.
end

label tea
One tea, please.
return
`);
  assert.deepEqual(run(p, { picks: ['Order tea'] }).said, ['> Order tea', 'One tea, please.', 'Back at the counter.']);
});

test('compiler: call / return across files', () => {
  const p = compile({
    start: 'label start\ncall greet\nBye.\nend\n',
    helpers: 'label greet\nHello!\nreturn\n',
  });
  assert.deepEqual(run(p).said, ['Hello!', 'Bye.']);
});

test('compiler: scene, show and transitions', () => {
  const p = compile('label start\nscene bg park with dissolve\nshow eileen happy at left\nshow text "THE END" at center size=120\n');
  const scene = p.code.find((c) => c.op === 'scene');
  assert.equal(scene.bg.name, 'bg park');
  assert.equal(scene.trans.name, 'dissolve');
  const [img, txt] = p.code.filter((c) => c.op === 'show');
  assert.equal(img.tag, 'eileen');
  assert.equal(img.attrs, 'happy');
  assert.equal(img.props.x, 'left');
  assert.equal(txt.kind, 'text');
  assert.equal(txt.text, 'THE END');
  assert.equal(txt.props.size, '120');
});

// ------------------------------------------------------------ linter

test('linter: catches common mistakes with friendly suggestions', () => {
  const p = compile(`label start
show eileen happy
Hi [player_name].
if money >= :
    bad
jump hom
call missing_label
set x == 5
label home
`);
  const issues = lint(p, { images: ['eileen happy'] });
  const find = (re) => issues.find((i) => re.test(i.message));
  assert.equal(find(/no label called "hom"/).suggest, 'home');
  assert.ok(find(/no label called "missing_label"/));
  assert.ok(find(/condition has a problem/));
  assert.ok(find(/single = to set/));
  assert.equal(find(/player_name/).severity, 'warning');
  assert.ok(!issues.some((i) => /eileen/.test(i.message)), 'known images are not reported');
});

test('linter: missing pictures are reported', () => {
  const p = compile('label start\nscene bg nowhere\nshow mika happy\n');
  const issues = lint(p, { images: ['mika happy'] });
  assert.ok(issues.some((i) => /bg nowhere/.test(i.message)));
  assert.ok(!issues.some((i) => /mika/.test(i.message)));
});

// ------------------------------------------------------------ the tutorial project

test('the tutorial project compiles and lints cleanly', () => {
  const project = JSON.parse(readText('templates/demo/project.json'));
  const files = Object.fromEntries(project.scripts.map((s) => [s.name, readText('templates/demo/' + s.file)]));
  const p = compile(files, { characters: project.characters });
  const names = (type) => project.assets.filter((a) => a.type === type).map((a) => a.name);
  const issues = lint(p, { images: names('image'), audio: names('audio'), video: names('video'), html: names('html'), characters: project.characters });
  const serious = issues.filter((i) => i.severity !== 'info');
  assert.deepEqual(serious, [], serious.map((i) => i.line + ': ' + i.message).join('\n'));
  for (const l of ['start', 'order_drink', 'rooftop']) assert.ok(l in p.labels, 'label ' + l);
  assert.ok(p.code.length > 50);
});
