import { useMemo } from 'preact/hooks';
import { LOGO_ICONS, LOGO_PALETTES, LOGO_SHAPES, LOGO_TYPES } from '@/content/brand';
import type { BrandLogo } from '@/sim';
import { ICON_PATHS } from '../icons/paths';
import { contentIcon } from './content';

/**
 * The player's brand mark: shape × icon × palette × type, drawn as one SVG so it reads the same on
 * the phone, product cards and the editor's live preview.
 */

let seq = 0;

function shapePath(id: string): string {
  switch (id) {
    case 'shield':
      return 'M60 6L108 20V58C108 88 86 106 60 114 34 106 12 88 12 58V20Z';
    case 'diamond':
      return 'M60 4L116 60 60 116 4 60Z';
    case 'sunburst': {
      const pts: string[] = [];
      for (let i = 0; i < 32; i++) {
        const r = i % 2 === 0 ? 58 : 49;
        const a = (i / 32) * Math.PI * 2 - Math.PI / 2;
        pts.push(`${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`);
      }
      return `M${pts.join('L')}Z`;
    }
    case 'stamp':
    case 'ticket':
      return 'M10 14a4 4 0 0 1 4-4h92a4 4 0 0 1 4 4v92a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4Z';
    case 'oval':
      return 'M2 60a58 40 0 1 0 116 0 58 40 0 1 0-116 0Z';
    case 'arch':
      return 'M14 112V58a46 46 0 0 1 92 0v54Z';
    default:
      return 'M4 60a56 56 0 1 0 112 0 56 56 0 1 0-112 0Z';
  }
}

function innerPath(id: string): string {
  switch (id) {
    case 'shield':
      return 'M60 15L100 27V58C100 83 82 98 60 105 38 98 20 83 20 58V27Z';
    case 'diamond':
      return 'M60 15L105 60 60 105 15 60Z';
    case 'sunburst':
      return 'M18 60a42 42 0 1 0 84 0 42 42 0 1 0-84 0Z';
    case 'stamp':
    case 'ticket':
      return 'M18 22a4 4 0 0 1 4-4h76a4 4 0 0 1 4 4v76a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4Z';
    case 'oval':
      return 'M10 60a50 33 0 1 0 100 0 50 33 0 1 0-100 0Z';
    case 'arch':
      return 'M22 104V58a38 38 0 0 1 76 0v46Z';
    default:
      return 'M10 60a50 50 0 1 0 100 0 50 50 0 1 0-100 0Z';
  }
}

/** Holes punched out of the shape: perforations for the stamp, notches for the ticket. */
function cutouts(id: string): Array<[number, number, number]> {
  if (id === 'ticket') return [[10, 60, 10], [110, 60, 10]];
  if (id !== 'stamp') return [];
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i <= 10; i++) {
    const t = 10 + i * 10;
    out.push([t, 10, 3.2], [t, 110, 3.2], [10, t, 3.2], [110, t, 3.2]);
  }
  return out;
}

export interface LogoProps {
  logo: BrandLogo;
  name?: string;
  size?: string;
  /** Draw the brand name under the icon (off for tiny badges). */
  showName?: boolean;
  class?: string;
}

export function Logo({ logo, name, size = '4rem', showName = true, class: cls }: LogoProps) {
  const id = useMemo(() => `hh-logo-${++seq}`, []);
  const shape = LOGO_SHAPES[logo.shape] ?? LOGO_SHAPES[0]!;
  const [bg, fg, accent] = (LOGO_PALETTES[logo.palette] ?? LOGO_PALETTES[0]!).colors;
  const type = LOGO_TYPES[logo.type] ?? LOGO_TYPES[0]!;
  const icon = contentIcon(LOGO_ICONS[logo.icon], 'leaf');
  const holes = cutouts(shape.id);
  const label = showName && name ? (type.uppercase ? name.toUpperCase() : name) : '';
  const fontSize = label ? Math.min(type.uppercase ? 15 : 19, 92 / Math.max(1, label.length * (type.uppercase ? 0.62 : 0.48))) : 0;
  const iconSize = label ? 46 : 62;
  const iconY = label ? 46 - iconSize / 2 : 60 - iconSize / 2;
  return (
    <svg class={`hh-logo${cls ? ` ${cls}` : ''}`} viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={name ?? shape.name}>
      {holes.length > 0 && (
        <defs>
          <mask id={id}>
            <rect x="0" y="0" width="120" height="120" fill="#fff" />
            {holes.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" />)}
          </mask>
        </defs>
      )}
      <g mask={holes.length ? `url(#${id})` : undefined}>
        <path d={shapePath(shape.id)} fill={bg} />
        <path d={innerPath(shape.id)} fill="none" stroke={accent} stroke-width="3" />
      </g>
      <g
        transform={`translate(${60 - iconSize / 2} ${iconY}) scale(${iconSize / 24})`}
        fill="none"
        stroke={fg}
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        style={{ color: fg }}
        dangerouslySetInnerHTML={{ __html: ICON_PATHS[icon] }}
      />
      {label && (
        <text
          x="60"
          y={shape.id === 'diamond' ? 86 : 91}
          text-anchor="middle"
          dominant-baseline="middle"
          fill={fg}
          font-family={`'${type.font}', 'Fraunces', serif`}
          font-size={fontSize.toFixed(1)}
          letter-spacing={type.uppercase ? '0.06em' : '0'}
        >
          {label}
        </text>
      )}
    </svg>
  );
}
