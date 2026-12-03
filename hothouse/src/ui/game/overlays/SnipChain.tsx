import { useRef, useState } from 'preact/hooks';
import { defineStrings } from '@/core/i18n';
import type { SnipGrade } from '@/sim';
import type { SnipPlantResult } from '../../api';
import { ActionHint } from '../../components/Glyph';
import { useFocusScope, useSound, useTick, useUi } from '../../core/context';
import { Icon } from '../../icons/Icon';
import type { LayerEntry } from '../../runtime';
import { nextCombo, SnipRun } from './logic';

export const tSnip = defineStrings('ui.game.snip', {
  title: 'Harvest',
  plant: 'Plant {i} of {n}',
  snip: 'Snip',
  hold: 'Hold to harvest at Good',
  back: 'Stop',
  combo: '×{n} streak',
  perfect: 'Perfect!',
  good: 'Good',
  ok: 'OK',
  miss: 'Missed',
  auto: 'Auto-harvest',
});

const GRADE_COLOR: Readonly<Record<SnipGrade, string>> = { perfect: '#B8F54A', good: '#17E0C8', ok: '#FFD166', miss: '#FF6B5E' };
/** Seconds of holding before hold-to-harvest takes over. */
const HOLD_TO_HARVEST = 0.5;
/** Stem art: points run from y 250 (lowest) to y 70 (highest). */
const Y_LOW = 250;
const Y_HIGH = 70;

/** The harvest flourish: a blade climbs the stem; snip as it crosses each kink. */
export function SnipChain({ entry }: { entry: Extract<LayerEntry, { kind: 'snipChain' }> }) {
  const { ui, deps } = useUi();
  const play = useSound();
  const spec = entry.spec;
  const timing = deps.settings.get('game.timing');
  const easy = timing === 'easy';
  const ref = useRef<HTMLDivElement>(null);
  const runs = useRef(spec.plants.map((p) => new SnipRun(Math.max(1, Math.min(6, p.beats)), easy)));
  const finished = useRef<SnipPlantResult[]>([]);
  const combo = useRef(spec.combo ?? 0);
  const method = useRef<'snip' | 'hold' | 'auto'>(timing === 'auto' ? 'auto' : 'snip');
  const t = useRef(0);
  const holdT = useRef(0);
  const pointer = useRef({ down: false, pressed: false });
  const [index, setIndex] = useState(0);
  const [, setFrame] = useState(0);
  const [pop, setPop] = useState<{ grade: SnipGrade; point: number; id: number } | null>(null);
  const closed = useRef(false);

  const finish = (cancelled: boolean) => {
    if (closed.current) return;
    closed.current = true;
    ui.resolveLayer(entry.id, { cancelled, plants: finished.current, combo: combo.current, method: method.current });
  };
  useFocusScope(ref, { name: 'snip', context: 'minigame' });

  const feedback = (grade: SnipGrade, point: number) => {
    combo.current = nextCombo(combo.current, grade);
    play(grade === 'perfect' ? 'perfect' : grade === 'good' ? 'confirm' : grade === 'ok' ? 'tab' : 'error');
    setPop({ grade, point, id: Date.now() + point });
  };

  const advance = () => {
    const run = runs.current[index]!;
    finished.current.push({ id: spec.plants[index]!.id, grades: run.result() });
    if (index + 1 >= runs.current.length) finish(false);
    else {
      t.current = 0;
      setPop(null);
      setIndex(index + 1);
    }
  };

  useTick((dt) => {
    if (closed.current) return;
    const input = deps.input;
    const run = runs.current[index];
    if (!run) return;
    if (input.pressed('mgCancel')) {
      play('back');
      finish(true);
      return;
    }
    t.current += dt;
    const pressed = input.pressed('mgPrimary') || pointer.current.pressed;
    const down = input.down('mgPrimary') || pointer.current.down;
    pointer.current.pressed = false;

    if (method.current === 'auto') {
      if (t.current > 0.7) {
        run.fill('good');
        combo.current += run.targets.length;
        play('holdDone');
        advance();
      }
      setFrame((f) => f + 1);
      return;
    }
    // Holding before the first snip lands harvests everything left at Good.
    holdT.current = down ? holdT.current + dt : 0;
    if (holdT.current >= HOLD_TO_HARVEST && run.grades.every((g) => g === null)) {
      method.current = 'hold';
      play('holdDone');
      for (let i = index; i < runs.current.length; i++) {
        runs.current[i]!.fill('good');
        finished.current.push({ id: spec.plants[i]!.id, grades: runs.current[i]!.result() });
      }
      finish(false);
      return;
    }
    if (pressed) {
      const point = run.next;
      const g = run.press(t.current);
      if (g) feedback(g, point);
    }
    for (const i of run.tick(t.current)) feedback('miss', i);
    if (run.done && t.current >= run.duration) advance();
    setFrame((f) => f + 1);
  });

  const plant = spec.plants[index];
  const run = runs.current[index];
  if (!plant || !run) return null;
  const n = run.targets.length;
  const yOf = (i: number) => (n === 1 ? (Y_LOW + Y_HIGH) / 2 : Y_LOW - (i * (Y_LOW - Y_HIGH)) / (n - 1));
  // The blade reaches point i exactly at its target time.
  const first = run.targets[0]!;
  const gap = n > 1 ? run.targets[1]! - first : 0.5;
  const pxPerSec = n > 1 ? (Y_LOW - Y_HIGH) / (n - 1) / gap : 160;
  const bladeY = Math.max(Y_HIGH - 30, Math.min(300, Y_LOW - (t.current - first) * pxPerSec));
  const hold = Math.min(1, holdT.current / HOLD_TO_HARVEST);
  return (
    <div
      class="hh-overlay hh-snip hh-interactive"
      onPointerDown={(e) => {
        e.preventDefault();
        pointer.current = { down: true, pressed: true };
      }}
      onPointerUp={() => {
        pointer.current.down = false;
      }}
      onPointerLeave={() => {
        pointer.current.down = false;
      }}
    >
      <div ref={ref} class="hh-snip-panel hh-glass" role="dialog" aria-modal="true" aria-label={tSnip('title')}>
        <header class="hh-snip-head">
          <span class="hh-snip-name">
            <strong>{plant.name}</strong>
            {spec.plants.length > 1 && <span class="hh-small">{tSnip('plant', { i: index + 1, n: spec.plants.length })}</span>}
          </span>
          {combo.current > 1 && <span class="hh-snip-combo" key={combo.current}>{tSnip('combo', { n: combo.current })}</span>}
        </header>
        <svg class="hh-snip-stem" viewBox="0 0 120 300" aria-hidden="true">
          <path d="M60 300C58 250 64 210 58 170S62 100 60 40" fill="none" stroke="#3E8E4A" stroke-width="7" stroke-linecap="round" />
          <path d="M59 220c-18-6-30-2-40 8 14 4 28 2 40-8zM61 150c18-7 31-3 41 7-15 5-29 3-41-7zM60 95c-14-5-24-2-32 6 11 4 22 2 32-6z" fill="#4FA85C" />
          <circle cx="60" cy="34" r="17" fill={plant.color} />
          <circle cx="60" cy="34" r="7" fill="#FFD166" />
          {run.targets.map((_, i) => {
            const g = run.grades[i];
            return (
              <g key={i} class={`hh-snip-point${g ? ` is-${g}` : ''}${i === run.next ? ' is-next' : ''}`}>
                <circle cx="60" cy={yOf(i)} r={i === run.next ? 11 : 9} fill={g ? GRADE_COLOR[g] : 'rgba(255,244,227,0.15)'} stroke={g ? '#140B33' : '#FFF4E3'} stroke-width="2.5" />
              </g>
            );
          })}
          <g transform={`translate(0 ${bladeY})`} class="hh-snip-blade">
            <line x1="14" y1="0" x2="106" y2="0" stroke="#FFF4E3" stroke-width="2.5" stroke-dasharray="6 5" />
            <circle cx="60" cy="0" r="15" fill="none" stroke="#FFF4E3" stroke-width="2.5" />
          </g>
          {pop && (
            <text key={pop.id} class={`hh-snip-pop is-${pop.grade}`} x="96" y={yOf(pop.point) + 5} text-anchor="start" fill={GRADE_COLOR[pop.grade]}>
              {tSnip(pop.grade)}
            </text>
          )}
        </svg>
        {hold > 0.05 && run.grades.every((g) => g === null) && (
          <div class="hh-snip-hold" style={{ '--p': hold } as never}><Icon name="scissors" /> {tSnip('hold')}</div>
        )}
        <footer class="hh-snip-foot">
          {method.current === 'auto' ? (
            <span class="hh-small">{tSnip('auto')}</span>
          ) : (
            <>
              <ActionHint action="mgPrimary" size="sm">{tSnip('snip')}</ActionHint>
              <span class="hh-small">{tSnip('hold')}</span>
              <ActionHint action="mgCancel" size="sm">{tSnip('back')}</ActionHint>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
