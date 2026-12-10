// Inline SVG icon set (24x24, currentColor).
const S = (body, stroke = false) =>
  `<svg viewBox="0 0 24 24" ${stroke ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"'} aria-hidden="true">${body}</svg>`;

export const ICONS = {
  bullet: S('<path d="M12 1.5c2.2 2 3.3 5.1 3.3 8.3V18H8.7V9.8c0-3.2 1.1-6.3 3.3-8.3z"/><rect x="8" y="19" width="8" height="3.5" rx="1"/>'),
  heart: S('<path d="M12 21.3S3 15.6 3 9.2A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 9 2.8c0 6.4-9 12.1-9 12.1z"/>'),
  shield: S('<path d="M12 1.8l8.2 3.1v6.4c0 5.2-3.5 9.4-8.2 11-4.7-1.6-8.2-5.8-8.2-11V4.9z"/>'),
  bolt: S('<path d="M13.6 1.5L3.8 13.6h6.4l-1.5 8.9 10-12.4h-6.6z"/>'),
  flame: S('<path d="M12 1.5c.6 3.7 6.6 6.2 6.6 12.6A6.6 6.6 0 0 1 5.4 14c0-3.1 1.8-5.1 3.1-6.2.1 2.2 1 3.4 2.3 3.6-.1-3.4.3-6.8 1.2-9.9z"/>'),
  clock: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', true),
  boot: S('<path d="M7 2h5v9.2l6.3 2.6c1.6.7 2.4 1.8 2.4 3.4V20H3.5v-3.3l2-1.3z"/><rect x="3.5" y="20.5" width="17.2" height="2" rx=".8"/>'),
  crosshair: S('<circle cx="12" cy="12" r="8"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>', true),
  skull: S('<path fill-rule="evenodd" d="M12 1.8a8.7 8.7 0 0 0-8.7 8.7c0 3.2 1.6 5.2 3.2 6.3v3.6c0 .9.7 1.6 1.6 1.6h7.8c.9 0 1.6-.7 1.6-1.6v-3.6c1.6-1.1 3.2-3.1 3.2-6.3A8.7 8.7 0 0 0 12 1.8zM8.4 9.6a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zm7.2 0a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM12 14.4l-1.4 2.4h2.8z"/>'),
  magnet: S('<path d="M5 3v8a7 7 0 0 0 14 0V3"/><path d="M5 7h4M15 7h4"/><path d="M9 3v8a3 3 0 0 0 6 0V3"/>', true),
  star: S('<path d="M12 1.8l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.4 3.6 1.5-7.1-5.4-4.9 7.2-.8z"/>'),
  burst: S('<path d="M12 1l2.2 6.2 6-2.6-2.6 6 6.2 2.2-6.2 2.3 2.6 5.9-6-2.6L12 24.6l-2.2-6.2-6 2.6 2.6-5.9L.2 12.8l6.2-2.2-2.6-6 6 2.6z" transform="scale(.92) translate(1 0)"/>'),
  plus: S('<path d="M9 2.5h6v6.5h6.5v6H15v6.5H9V15H2.5V9H9z"/>'),
  drop: S('<path d="M12 1.8S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13.2-7-13.2z"/>'),
  multishot: S('<path d="M12 21V6M12 6l-3 3M12 6l3 3M5 20L9 8M9 8l-3.4 1.6M9 8l1.2 3.6M19 20L15 8M15 8l3.4 1.6M15 8l-1.2 3.6"/>', true),
  pierce: S('<circle cx="12" cy="12" r="4.5"/><path d="M2 12h20M18 8l4 4-4 4"/>', true),
  drone: S('<rect x="8.5" y="9.5" width="7" height="5" rx="1.5"/><path d="M8.5 10.5L5 7M15.5 10.5L19 7M8.5 13.5L5 17M15.5 13.5L19 17" stroke="currentColor" stroke-width="1.8"/><ellipse cx="5" cy="6.5" rx="3.6" ry="1.2"/><ellipse cx="19" cy="6.5" rx="3.6" ry="1.2"/><ellipse cx="5" cy="17.5" rx="3.6" ry="1.2"/><ellipse cx="19" cy="17.5" rx="3.6" ry="1.2"/>'),
  saw: S('<path fill-rule="evenodd" d="M12 .8l2 3.2 3.5-1.4.2 3.8 3.7.9-1.7 3.4L22.5 13l-3.4 1.7.9 3.7-3.8.2-1.4 3.5-3.2-2-3.2 2-1.4-3.5-3.8-.2.9-3.7L1.5 13l2.8-2.3L2.6 7.3l3.7-.9.2-3.8L10 4zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>'),
  mine: S('<path d="M3 18a9 6 0 0 1 18 0z"/><rect x="2" y="18" width="20" height="3" rx="1.2"/><circle cx="12" cy="11.5" r="2" /><path d="M12 9.5V5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="4" r="1.6"/>'),
  radiation: S('<circle cx="12" cy="12" r="2.2"/><path d="M12 9.2L7.2 1.9A11 11 0 0 0 1.5 12h8.7a2 2 0 0 1 1.8-2.8zM12 9.2l4.8-7.3A11 11 0 0 1 22.5 12h-8.7A2 2 0 0 0 12 9.2zM10.6 14.4l-4.8 7.3a11 11 0 0 0 12.4 0l-4.8-7.3a2.8 2.8 0 0 1-2.8 0z"/>'),
  rocket: S('<path d="M12 1.2c3.4 2.5 5 6.4 5 10.6l-1.8 3.2H8.8L7 11.8c0-4.2 1.6-8.1 5-10.6z"/><path d="M7.3 12.5L4 16.2v3.3l4.2-2.3M16.7 12.5l3.3 3.7v3.3l-4.2-2.3"/><path d="M10 16.2h4l-.6 3.4-1.4 3.2-1.4-3.2z" opacity=".75"/><circle cx="12" cy="8" r="1.7" fill="#000" opacity=".5"/>'),
  vortex: S('<g transform="translate(0 .9)"><path d="M10.25 12 A1.75 1.75 0 0 1 13.75 12 A3.50 3.50 0 0 1 6.75 12 A5.25 5.25 0 0 1 17.25 12 A7.00 7.00 0 0 1 3.25 12 A8.75 8.75 0 0 1 20.75 12"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></g>', true),
  orb: S('<circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".55"/><circle cx="9.9" cy="9.9" r="1.7" fill="#000" opacity=".35"/>'),
  cleaver: S('<g transform="rotate(-22 12 12)"><path fill-rule="evenodd" d="M1.5 5h13v12.5H5A3.5 3.5 0 0 1 1.5 14zM4.8 7a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/><rect x="14.5" y="5.6" width="2" height="4.4" rx=".5"/><rect x="16" y="6.1" width="7" height="3.4" rx="1.5"/></g>'),
  flak: S('<path d="M12.0 1.4L13.6 7.7L17.8 5.1L16.0 9.7L22.4 10.2L16.5 12.8L19.8 16.5L15.0 15.5L15.6 22.0L12.0 16.6L8.9 20.5L9.0 15.5L2.8 17.3L7.5 12.8L3.1 10.4L8.0 9.7L5.2 3.9L10.4 7.7z"/><circle cx="12" cy="12" r="2.6" fill="#000" opacity=".45"/>'),
  prism: S('<path fill-rule="evenodd" d="M9 3l7.4 14.8H1.6zM9 8.2l-3.4 6.8h6.8z"/><path d="M1 11.6l5.2-.8M13.8 10.4l8.8-3.8M14.8 12.6h8M15.8 14.8l6.8 3.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  molotov: S('<path d="M10 7h4v2.5c2 1.2 3 3.2 3 5.5v6.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 21.5V15c0-2.3 1-4.3 3-5.5z"/><path d="M12 .8c.4 1.6 2.3 2.4 2.3 4.2a2.3 2.3 0 0 1-4.6 0c0-1 .6-1.7 1.1-2.2 0 .8.4 1.2.8 1.3 0-1.1.1-2.2.4-3.3z"/>'),
  grenade: S('<ellipse cx="11" cy="14.5" rx="6.5" ry="7.5"/><rect x="8.5" y="4.6" width="5" height="3" rx=".8"/><path d="M13.5 5.5c2.5-.6 4.6.3 5.5 2.6" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="19.2" cy="9" r="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/>'),
  dash: S('<path d="M13 4l8 8-8 8M3 12h17M5 7h6M5 17h6"/>', true),
  turret: S('<rect x="7" y="7" width="9" height="6" rx="1.5"/><path d="M16 9.2h6.5v1.8H16z"/><path d="M11.5 13v3M11.5 16l-6 6M11.5 16l6 6M11.5 16v6" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="1" fill="#000" opacity=".5"/>'),
  airstrike: S('<path d="M12 1.5l1.6 6.3 8.4 4.2v2.2l-8.2-2.3-.6 5.6 2.6 2v1.8L12 20.4l-3.8.9v-1.8l2.6-2-.6-5.6L2 14.2V12l8.4-4.2z"/>'),
  snow: S('<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>', true),
  dice: S('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.6" fill="#000"/><circle cx="16" cy="8" r="1.6" fill="#000"/><circle cx="12" cy="12" r="1.6" fill="#000"/><circle cx="8" cy="16" r="1.6" fill="#000"/><circle cx="16" cy="16" r="1.6" fill="#000"/>'),
  scrap: S('<path fill-rule="evenodd" d="M10.3 1.5h3.4l.6 2.8 2 .8 2.4-1.6 2.4 2.4-1.6 2.4.8 2 2.8.6v3.4l-2.8.6-.8 2 1.6 2.4-2.4 2.4-2.4-1.6-2 .8-.6 2.8h-3.4l-.6-2.8-2-.8-2.4 1.6-2.4-2.4 1.6-2.4-.8-2-2.8-.6v-3.4l2.8-.6.8-2-1.6-2.4 2.4-2.4 2.4 1.6 2-.8zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"/>'),
  deck: S('<rect x="8.5" y="2" width="12" height="16.5" rx="2" opacity=".5"/><rect x="3.5" y="5.5" width="12" height="16.5" rx="2"/>'),
  shop: S('<path d="M4.5 8h15l-1.3 13.5H5.8z"/><path d="M8.8 10V6.2a3.2 3.2 0 0 1 6.4 0V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  tree: S('<circle cx="12" cy="4.5" r="2.6"/><circle cx="12" cy="12.5" r="2.6"/><circle cx="5" cy="19.5" r="2.6"/><circle cx="19" cy="19.5" r="2.6"/><path d="M12 7v3M10.1 14.3l-3.2 3.3M13.9 14.3l3.2 3.3" stroke="currentColor" stroke-width="2"/>'),
  beam: S('<rect x="10" y="1" width="4" height="14" rx="1.2"/><path d="M12 13.5l3.4 3 4-1.3-1.8 3.5 3.4 2.3H3l3.4-2.3-1.8-3.5 4 1.3z"/>'),
  link: S('<path d="M10.2 13.8a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7l-1.4 1.4"/><path d="M13.8 10.2a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.4-1.4"/>', true),
  crate: S('<path d="M12 2.5l8.5 4.2v10.6L12 21.5l-8.5-4.2V6.7z"/><path d="M3.5 6.7L12 11l8.5-4.3M12 11v10.5M7.7 4.6l8.6 4.3"/>', true),
  spikes: S('<path d="M1.5 21.5l3-9.5 3 9.5 4.5-19 4.5 19 3-9.5 3 9.5z"/>'),
  help: S('<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.3a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.5"/><path d="M12 17.4v.1"/>', true),
  up: S('<path d="M12 2.5l8.5 9.5H15v9.5H9V12H3.5z"/>'),
  check: S('<path d="M4 12.5l5 5L20 6.5"/>', true),
  sliders: S('<path d="M3 6h10M18 6h3M3 12h3M11 12h10M3 18h12M20 18h1"/><circle cx="15.5" cy="6" r="2.3"/><circle cx="8.5" cy="12" r="2.3"/><circle cx="17.5" cy="18" r="2.3"/>', true),
  lock: S('<rect x="4.5" y="10.5" width="15" height="11" rx="2"/><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" fill="none" stroke="currentColor" stroke-width="2.2"/>'),
  pause: S('<rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/>'),
  gear: S('<path fill-rule="evenodd" d="M10.4 1.5h3.2l.5 2.6a8 8 0 0 1 2.1 1.2l2.5-.9 1.6 2.8-2 1.7a8 8 0 0 1 0 2.4l2 1.7-1.6 2.8-2.5-.9a8 8 0 0 1-2.1 1.2l-.5 2.6h-3.2l-.5-2.6a8 8 0 0 1-2.1-1.2l-2.5.9-1.6-2.8 2-1.7a8 8 0 0 1 0-2.4l-2-1.7 1.6-2.8 2.5.9a8 8 0 0 1 2.1-1.2zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" transform="translate(0 .4)"/>'),
};

export const icon = (name) => ICONS[name] || ICONS.star;

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
}
