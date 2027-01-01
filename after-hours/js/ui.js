/* After Hours: UI. Art + placeholders, audio, stage, dialogue, screens, modals.
 * Knows how to draw things; js/game.js decides what happens next. */
window.AH = window.AH || {};

(function (AH) {
  'use strict';

  const E = AH.engine;
  const $ = (id) => document.getElementById(id);

  /* ── DOM helper ────────────────────────────────────────────────────── */

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'html') node.innerHTML = value; // static markup built in this file only
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    });
    children.flat().forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      node.append(child);
    });
    return node;
  }

  const button = (label, onclick, attrs) => el('button', Object.assign({ type: 'button', onclick: onclick }, attrs), label);

  /* ── placeholder art (drawn as inline SVG when a PNG is missing) ───── */

  const C = { ink: '#0b0d17', panel: '#141826', amber: '#ffb35c', rose: '#ff4d7d', cream: '#f4efe6', ice: '#a9c7d9' };
  let svgCount = 0;

  // Deterministic, so a location looks the same every time it's drawn.
  function rng(seed) {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  const rect = (x, y, w, h, fill, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra || ''}/>`;
  const circle = (x, y, r, fill, extra) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra || ''}/>`;
  const oval = (x, y, rx, ry, fill, extra) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra || ''}/>`;
  const path = (d, fill, extra) => `<path d="${d}" fill="${fill}" ${extra || ''}/>`;
  const line = (d, stroke, width, extra) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra || ''}/>`;
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  function svg(viewBox, body, ratio) {
    const p = 'g' + ++svgCount;
    const glow = (id, colour) =>
      `<radialGradient id="${p}${id}"><stop offset="0" stop-color="${colour}" stop-opacity=".75"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;
    const defs =
      glow('amber', C.amber) + glow('rose', C.rose) + glow('ice', C.ice) +
      `<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`;
    return `<svg viewBox="${viewBox}" preserveAspectRatio="${ratio || 'xMidYMid slice'}" aria-hidden="true"><defs>${defs}</defs>${body(p)}</svg>`;
  }

  function cityLights(r, x, y, w, h, count) {
    const colours = [C.amber, C.rose, C.ice, '#ffd9a8'];
    return times(count, () => circle(x + r() * w, y + r() * h, 5 + r() * 20, colours[Math.floor(r() * 4)], `opacity="${(0.1 + r() * 0.32).toFixed(2)}"`));
  }

  function rainOn(r, x, y, w, h, count) {
    return times(count, () => {
      const rx = x + r() * w;
      const ry = y + r() * (h - 50);
      return line(`M${rx} ${ry}v${14 + r() * 36}`, '#cfe2ee', 1.4, `opacity="${(0.1 + r() * 0.25).toFixed(2)}"`);
    });
  }

  const pendant = (p, x, drop) =>
    circle(x, drop + 50, 190, `url(#${p}amber)`, 'opacity=".5"') +
    line(`M${x} 0V${drop}`, '#05060c', 4) +
    path(`M${x - 46} ${drop + 34}q46 -62 92 0z`, '#171b2b') +
    oval(x, drop + 35, 30, 8, '#ffe3bd');

  const SCENERY = {
    bg_cafe: (p) => {
      const r = rng(11);
      return (
        rect(0, 0, 1600, 900, '#15121f') +
        rect(0, 0, 1600, 900, '#2b1a22', 'opacity=".55"') +
        // window
        rect(470, 130, 660, 370, '#0d1630') + cityLights(r, 480, 190, 640, 300, 46) + rainOn(r, 475, 135, 650, 360, 70) +
        `<text x="800" y="262" text-anchor="middle" font-family="system-ui,sans-serif" font-size="62" font-weight="300" letter-spacing="9" fill="${C.rose}"><tspan opacity=".95">THE </tspan><tspan fill="#5a3344">L</tspan><tspan opacity=".95">AST DROP</tspan></text>` +
        oval(800, 244, 340, 70, `url(#${p}rose)`, 'opacity=".55"') +
        line('M470 130h660v370h-660zM690 130v370M910 130v370', '#05060c', 12, 'stroke-linejoin="round"') +
        // corner booth
        path('M60 430q0 -50 50 -50h220q46 0 46 50v230H60z', '#3a1826') + rect(40, 560, 380, 24, '#221019') + rect(210, 584, 26, 90, '#160a11') +
        rect(210, 520, 24, 40, C.ice, 'opacity=".45" rx="3"') +
        // shelves + machine
        rect(1220, 250, 330, 10, '#0a0b14') + rect(1220, 370, 330, 10, '#0a0b14') +
        times(9, (i) => rect(1234 + i * 34, 212 + (i % 3) * 6, 22, 38 - (i % 3) * 6, ['#5a3a2a', '#2e3a52', '#6b4a33'][i % 3], 'rx="4"')) +
        times(8, (i) => circle(1250 + i * 38, 357, 13, i % 2 ? '#d9cdb8' : '#8d7f6c', 'opacity=".55"')) +
        pendant(p, 560, 60) + pendant(p, 800, 30) + pendant(p, 1040, 60) +
        // counter
        rect(0, 640, 1600, 260, '#1a1019') + rect(0, 628, 1600, 20, '#6b4128') + rect(0, 628, 1600, 4, '#d08c4f', 'opacity=".7"') +
        times(16, (i) => rect(20 + i * 100, 672, 78, 200, '#241520', 'rx="6"')) +
        rect(1130, 500, 250, 128, '#2a2f42', 'rx="12"') + rect(1150, 520, 210, 30, '#4a5069', 'rx="6"') + circle(1180, 535, 7, C.amber) + circle(1206, 535, 7, C.rose) +
        rect(1196, 578, 24, 26, '#0c0e18') + rect(1290, 578, 24, 26, '#0c0e18') +
        times(3, (i) => path(`M${640 + i * 110} 598h48v16q0 14 -14 14h-20q-14 0 -14 -14z`, '#e9dfcd', 'opacity=".75"'))
      );
    },
    bg_backroom: (p) => {
      const r = rng(23);
      const sacks = ['#4d3a2b', '#5c4734', '#3f3126'];
      return (
        rect(0, 0, 1600, 900, '#12111b') + circle(800, 210, 620, `url(#${p}amber)`, 'opacity=".42"') +
        times(3, (row) =>
          times(9, (i) => {
            const w = 96 + r() * 50;
            const h = 74 + r() * 56;
            const x = 40 + i * 172;
            return row === 1 && i > 2 && i < 6
              ? times(13, (b) => rect(x + b * 12, 356 + r() * 16, 10, 74, ['#7c3040', '#2f4b5d', '#8a6a3c', '#45324f'][Math.floor(r() * 4)]))
              : rect(x, 220 + row * 210 - h, w, h, sacks[Math.floor(r() * 3)], `rx="${r() > 0.5 ? 26 : 3}"`);
          }) + rect(0, 220 + row * 210, 1600, 14, '#07080f')
        ) +
        line('M800 0V150', '#05060c', 4) + circle(800, 172, 24, '#ffe3bd') + circle(800, 172, 120, `url(#${p}amber)`) +
        // desk + ledger
        rect(500, 610, 600, 26, '#4a2f21') + rect(520, 636, 24, 264, '#2c1c15') + rect(1056, 636, 24, 264, '#2c1c15') +
        path('M690 608l20 -36h95l-10 36zM795 608l10 -36h95l20 36z', '#e7dcc4') + path('M684 612h242v8H684z', '#2f5a46') +
        line('M722 586h60M720 596h58M826 586h60M828 596h60', C.rose, 2.5) +
        line('M960 604l70 -18', C.amber, 5) +
        // Gerald
        line('M1260 330L1230 800', '#7a5a3a', 10) + path('M1180 790q50 -30 100 6l14 90h-130z', '#b9b2a2', 'opacity=".8"')
      );
    },
    bg_rooftop: (p) => {
      const r = rng(37);
      const layer = (base, height, fill, lit) =>
        times(17, (i) => {
          const w = 84 + r() * 46;
          const h = height * (0.45 + r() * 0.75);
          const x = i * 98 - 20;
          const windows = times(Math.floor(h / 30), (row) =>
            times(4, (col) => (r() < lit ? rect(x + 12 + col * 20, base - h + 14 + row * 28, 9, 13, r() > 0.25 ? '#ffd08f' : C.ice, `opacity="${(0.25 + r() * 0.5).toFixed(2)}"`) : ''))
          );
          return rect(x, base - h, w, h + 60, fill) + windows;
        });
      return (
        rect(0, 0, 1600, 900, '#0e1328') + rect(0, 330, 1600, 400, '#33203f', 'opacity=".5"') +
        circle(1010, 190, 230, `url(#${p}ice)`, 'opacity=".4"') + circle(1010, 190, 46, '#dfe7ea', 'opacity=".8"') +
        layer(600, 300, '#171c36', 0.16) + layer(690, 250, '#0e1122', 0.3) +
        oval(800, 600, 330, 130, `url(#${p}rose)`, 'opacity=".6"') + rect(600, 552, 400, 80, '#150f1e', 'rx="6"') +
        `<text x="800" y="606" text-anchor="middle" font-family="system-ui,sans-serif" font-size="42" font-weight="300" letter-spacing="7" fill="${C.rose}">LAUNDROMAT</text>` +
        rect(0, 690, 1600, 210, '#0a0b15') + rect(0, 680, 1600, 20, '#262a3d') + rect(0, 680, 1600, 4, C.rose, 'opacity=".35"') +
        // water tower
        path('M170 330h150v130H170zM160 330l85 -62 85 62z', '#07080f') + line('M185 460l-20 230M305 460l20 230M175 560h140', '#07080f', 9) +
        // chair + crate
        line('M560 786h96M572 786l-16 96M644 786l16 96M566 690l8 96M566 694h84l6 92', '#525a78', 9) +
        path('M730 796h130v86H730z', '#1d3a4a') + line('M736 818h118M736 840h118M736 862h118', '#356279', 7) +
        rainOn(r, 0, 0, 1600, 660, 90)
      );
    },
    bg_diner: (p) => {
      const r = rng(53);
      const strings = [C.rose, C.amber, C.ice, C.rose, '#b06bff'];
      return (
        rect(0, 0, 1600, 900, '#1b121c') + rect(0, 90, 1600, 22, '#3b4257') + rect(0, 96, 1600, 4, C.rose, 'opacity=".8"') +
        rect(360, 140, 880, 380, '#0b1228') +
        times(26, (i) => {
          const x = 380 + i * 33 + r() * 14;
          return line(`M${x} ${160 + r() * 40}q${r() * 16 - 8} 90 0 ${180 + r() * 130}`, strings[i % 5], 5 + r() * 5, `opacity="${(0.25 + r() * 0.45).toFixed(2)}" filter="url(#${p}blur)"`);
        }) +
        cityLights(r, 380, 240, 840, 260, 30) + rainOn(r, 370, 150, 860, 360, 80) +
        line('M360 140h880v380h-880zM800 140v380', '#4a5069', 14, 'stroke-linejoin="round"') +
        // clock
        circle(800, 70, 46, '#e9dfcd') + line('M800 70V40M800 70h22', '#1b121c', 5) + circle(800, 70, 46, 'none', `stroke="${C.rose}" stroke-width="6"`) +
        // booth
        path('M150 380q0 -40 40 -40h220q40 0 40 40v400H150z', '#8f1f36') + path('M1150 380q0 -40 40 -40h220q40 0 40 40v400h-300z', '#8f1f36') +
        times(4, (i) => line(`M${200 + i * 66} 356v380M${1200 + i * 66} 356v380`, '#5d1226', 6)) +
        rect(420, 590, 760, 26, '#dcd3c3') + rect(420, 604, 760, 12, '#8d95aa') + rect(776, 616, 48, 284, '#3b4257') +
        // pancakes, sugar
        times(4, (i) => oval(700, 582 - i * 13, 66 - i * 3, 11, i % 2 ? '#d99a4e' : '#b87530')) + rect(688, 524, 24, 12, '#ffe9a6', 'rx="3"') +
        times(4, (i) => rect(926 - (i > 2 ? -13 : 0), 568 - i * 22, 20, 20, '#fbf6ec', `transform="rotate(${i * 3 - 4} 936 578)"`)) +
        circle(560, 180, 200, `url(#${p}rose)`, 'opacity=".3"') + circle(1040, 180, 200, `url(#${p}amber)`, 'opacity=".3"')
      );
    },
    bg_apt: (p) => {
      const r = rng(71);
      const spines = ['#7c3040', '#2f4b5d', '#8a6a3c', '#45324f', '#3d5a4a', '#a0522d'];
      return (
        rect(0, 0, 1600, 900, '#17131c') + rect(0, 0, 1600, 900, '#3a2318', 'opacity=".35"') +
        // wall of paperbacks
        times(4, (row) =>
          times(34, (i) => {
            const h = 82 + r() * 34;
            const x = 40 + i * 17;
            return rect(x, 196 + row * 138 - h, 14, h, spines[Math.floor(r() * 6)]) + rect(x, 196 + row * 138 - h * 0.4, 14, 4, '#d8b98a', 'opacity=".75"');
          }) + rect(30, 196 + row * 138, 590, 13, '#0a0910')
        ) +
        // window
        rect(790, 130, 360, 330, '#101a36') + cityLights(r, 800, 210, 340, 240, 26) + rainOn(r, 795, 135, 350, 320, 36) +
        line('M790 130h360v330h-360zM970 130v330M790 290h360', '#3a2a24', 13, 'stroke-linejoin="round"') +
        // lamp
        circle(700, 400, 360, `url(#${p}amber)`, 'opacity=".75"') + line('M700 400V690', '#1a1210', 9) + path('M640 410l28 -84h64l28 84z', '#ffd9a0') +
        // table, two chairs
        rect(820, 610, 300, 18, '#6a4530') + line('M850 628v170M1090 628v170', '#3c271b', 13) +
        line('M770 520v280M770 660h74v140', '#4f3424', 13) + line('M1180 520v280M1180 660h-74v140', '#8a6a3c', 13) +
        path('M930 584h42v14q0 12 -12 12h-18q-12 0 -12 -12z', '#e9dfcd') +
        // plant
        path('M1330 660h110l-16 130h-78z', '#7a4330') + times(7, (i) => line(`M1385 660q${-70 + i * 23} -60 ${-104 + i * 35} -${130 + (i % 3) * 40}`, '#3f6b52', 11))
      );
    }
  };

  /* Character portraits: simple head-and-shoulders, used on sprite + CG cards. */
  const PORTRAIT = {
    wren: (mood) => {
      const lids = mood === 'smile' ? 12 : mood === 'flustered' ? 2 : 9;
      const look = mood === 'flustered' ? 7 : 0;
      const eye = (x) =>
        oval(x, 236, 19, 17, '#fff4df') + circle(x + look, 238, 12, C.amber) + circle(x + look, 238, 6, '#17130f') + circle(x + look + 4, 233, 3, '#fff') +
        rect(x - 24, 216, 48, lids, '#24252e');
      const mouth = { neutral: 'M182 312q18 4 36 0', smile: 'M178 308q24 20 46 -4', flustered: 'M184 314q8 -8 16 0t16 0' }[mood];
      return (
        // ringed tail
        line('M322 540q74 -64 40 -176', '#7b7f8c', 46) + line('M352 482l34 20M360 440l36 8M356 400l36 -6', '#2b2c35', 17) + oval(364, 372, 27, 10, 'none', `stroke="#d8a24a" stroke-width="7" transform="rotate(-10 364 372)"`) +
        // shirt + apron
        path('M52 560q6 -126 96 -146h104q90 20 96 146z', '#e6dccb') + path('M122 560l10 -112h136l10 112z', '#2d3348') + line('M140 450l22 -44M260 450l-22 -44', '#2d3348', 13) + rect(164, 490, 72, 46, '#3a4260', 'rx="5"') +
        path('M150 372h100v42q-50 40 -100 0z', '#6a6e7b') +
        // ears + head
        oval(106, 138, 42, 50, '#5f6370', 'transform="rotate(-24 106 138)"') + oval(294, 138, 42, 50, '#5f6370', 'transform="rotate(24 294 138)"') +
        oval(108, 144, 24, 31, '#cdbfae', 'transform="rotate(-24 108 144)"') + oval(292, 144, 24, 31, '#cdbfae', 'transform="rotate(24 292 144)"') +
        path('M200 124q92 0 118 88l34 50 -38 6 16 36 -40 -2q-32 76 -90 76t-90 -76l-40 2 16 -36 -38 -6 34 -50q26 -88 118 -88z', '#7b7f8c') +
        path('M128 190q34 -16 60 10M272 190q-34 -16 -60 10', 'none', 'stroke="#efe6d6" stroke-width="15" stroke-linecap="round"') +
        path('M194 228q-40 -34 -86 -10 -26 22 -36 54 46 10 78 -8 30 -12 44 -36zM206 228q40 -34 86 -10 26 22 36 54 -46 10 -78 -8 -30 -12 -44 -36z', '#24252e') +
        oval(200, 300, 52, 42, '#efe6d6') + path('M200 128l12 130h-24z', '#5f6370') +
        path('M180 276q20 -14 40 0 -4 20 -20 20t-20 -20z', '#17130f') + line(mouth, '#4a3a33', 5) + line('M200 296v14', '#4a3a33', 4) +
        eye(150) + eye(250) +
        (mood === 'flustered' ? oval(116, 292, 25, 13, C.rose, 'opacity=".6"') + oval(284, 292, 25, 13, C.rose, 'opacity=".6"') : '') +
        line('M292 116l58 -32', C.amber, 9) + line('M350 84l10 -6', '#3a2a24', 9)
      );
    },
    roxy: (mood) => {
      const drop = mood === 'pout' ? 20 : 0;
      const ear = (flip) =>
        `<g transform="${flip ? 'translate(400 0) scale(-1 1)' : ''}"><g transform="rotate(${-drop} 130 170)">` + path('M98 182L84 44q58 26 88 96z', '#7d8393') + path('M108 164L101 78q34 20 50 64z', '#3a3240') + '</g></g>';
      const eye = (x, tilt) =>
        `<g transform="rotate(${tilt} ${x} 232)">` + oval(x, 232, 25, 15, '#1a1420') + oval(x, 233, 20, 12, '#ffe14a') + oval(x, 233, 5, 11, '#1a1420') + circle(x + 6, 228, 3, '#fff') + rect(x - 27, 213, 54, mood === 'pout' ? 13 : 8, '#6a4a86') + '</g>';
      const mouth = {
        neutral: line('M172 322q28 12 56 0', '#8a4bb0', 8),
        grin: path('M152 308q48 16 96 -4 -6 42 -48 44 -40 0 -48 -40z', '#3a1626') + path('M160 312l9 16 9 -13M222 315l9 14 9 -17', '#fff') + line('M152 308q48 16 96 -4', '#8a4bb0', 8),
        pout: line('M176 330q24 -14 48 0', '#8a4bb0', 9)
      }[mood];
      const star = (x, y) => path(`M${x} ${y - 20}l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2z`, '#14121c');
      const pad = (x) => oval(x, 462, 70, 48, '#c9ccd8') + star(x - 22, 452) + star(x + 24, 470);
      return (
        // hair behind
        path('M200 70q134 -4 140 130 6 110 44 250 -62 -18 -84 -50 -50 40 -100 40t-100 -40q-22 32 -84 50 38 -140 44 -250 6 -134 140 -130z', '#c4cad8') +
        path('M300 130q38 60 32 150 0 70 36 148 -40 -18 -56 -50 -18 -120 -12 -248z', '#4fd07c') +
        path('M84 560q4 -110 76 -140h80q72 30 76 140z', '#b3202f') + line('M144 560V448M256 560V448', '#14121c', 9) +
        path('M152 360h96v66q-48 30 -96 0z', '#7d8393') + pad(84) + pad(316) +
        rect(148, 392, 104, 21, '#14121c', 'rx="8"') + times(5, (i) => path(`M${156 + i * 20} 394l8 -17 8 17z`, '#d9dce6')) +
        ear(false) + ear(true) +
        path('M200 112q86 0 104 92l20 48 -44 18q-20 92 -80 96 -60 -4 -80 -96l-44 -18 20 -48q18 -92 104 -92z', '#8d93a3') +
        path('M200 232q34 0 52 46 -4 76 -52 84 -48 -8 -52 -84 18 -46 52 -46z', '#dcdfe8') +
        path('M178 268q22 -14 44 0 -6 24 -22 24t-22 -24z', '#14121c') + mouth +
        eye(144, 9) + eye(256, -9) +
        path('M128 250l12 62 11 -58zM272 250l-12 62 -11 -58z', '#14121c') +
        // fringe
        path('M108 196q-2 -106 104 -112 82 6 84 92 -34 -42 -74 -46 -66 2 -114 66z', '#dde1ea') + path('M214 86q60 6 78 84 -24 -30 -52 -38 -8 -28 -26 -46z', '#4fd07c')
      );
    },
    malo: (mood) => {
      const tilt = mood === 'tilt' ? 13 : mood === 'soft' ? -4 : 0;
      const glint = mood === 'soft' ? 11 : 7;
      const socket = (x) => oval(x, 228, 31, 35, '#0a0b12') + circle(x, 232, glint + 11, '#dff1fb', 'opacity=".16"') + circle(x, 232, glint, '#eaf6fc') + line(`M${x - 24} ${194 + (x < 200 ? 8 : 0)}l46 ${x < 200 ? -8 : 8}`, '#a89f90', 5);
      const tuft = times(13, (i) => `L${18 + i * 30} ${i % 2 ? 452 - Math.sin((i / 12) * Math.PI) * 96 : 486 - Math.sin((i / 12) * Math.PI) * 120}`);
      return (
        path(`M0 560 ${tuft.replace(/,/g, '')} L400 560z`, '#12131c') + path('M150 360h100l20 120H130z', '#12131c') +
        `<g transform="rotate(${tilt} 200 300)">` +
        `<g transform="rotate(${mood === 'soft' ? -14 : 0} 120 150)">` + path('M84 190L64 50q60 24 88 88z', '#171822') + path('M94 160l-9 -74q32 18 46 52z', '#2c2d3b') + '</g>' +
        `<g transform="rotate(${mood === 'soft' ? 14 : 0} 280 150)">` + path('M316 190l20 -140q-60 24 -88 88z', '#171822') + path('M306 160l9 -74q-32 18 -46 52z', '#2c2d3b') + '</g>' +
        path('M200 92q104 0 128 104l26 66 -32 4 14 44 -38 -4 -2 46 -38 -20 -58 40 -58 -40 -38 20 -2 -46 -38 4 14 -44 -32 -4 26 -66q24 -104 128 -104z', '#171822') +
        // skull
        path('M200 128q84 2 92 84 2 46 -36 64l-10 78q-4 44 -46 46 -42 -2 -46 -46l-10 -78q-38 -18 -36 -64 8 -82 92 -84z', '#e9e2d2') +
        path('M200 128q84 2 92 84 2 46 -36 64l-10 78q-4 44 -46 46 26 -60 18 -130 -8 -90 -18 -142z', '#cbc3b1', 'opacity=".7"') +
        socket(156) + socket(244) +
        path('M200 318q16 8 14 24 -6 8 -14 2 -8 6 -14 -2 -2 -16 14 -24z', '#0a0b12') +
        line(mood === 'soft' ? 'M160 364q40 22 80 0' : 'M162 368q38 8 76 0', '#6d6557', 4) + times(6, (i) => line(`M${170 + i * 12} ${mood === 'soft' ? 366 : 366}v9`, '#6d6557', 3)) +
        line('M200 134q-8 20 2 42', '#b5ac99', 3) + '</g>'
      );
    }
  };

  const WHO_TINT = { wren: C.amber, roxy: C.rose, malo: C.ice };
  const portraitOf = (spriteId) => {
    const [who, mood] = spriteId.split('_');
    if (!PORTRAIT[who]) return null;
    return { who: who, svg: svg('0 0 400 560', () => PORTRAIT[who](mood), 'xMidYMax meet') };
  };

  // Which scenery + faces the placeholder CG cards borrow.
  const CG_LOOK = {
    cg_01: ['bg_cafe', 'wren_smile'],
    cg_02: ['bg_rooftop', 'wren_neutral'],
    cg_03: ['bg_cafe', 'roxy_grin'],
    cg_04: ['bg_diner', 'malo_soft'],
    cg_05: ['bg_apt', 'wren_smile'],
    cg_06: ['bg_backroom', 'wren_flustered'],
    cg_07: ['bg_cafe', 'roxy_neutral'],
    cg_08: ['bg_cafe', 'malo_tilt'],
    cg_09: ['bg_cafe', 'roxy_grin', 'wren_flustered', 'malo_soft'],
    cg_10: ['bg_apt', 'roxy_grin', 'wren_smile', 'malo_soft']
  };

  function placeholder(def) {
    const caption = el('div', { class: 'ph__cap' }, el('b', {}, def.title), el('code', {}, def.id));
    if (def.kind === 'bg' && SCENERY[def.id]) {
      return el('div', { class: 'ph ph--bg' }, el('div', { class: 'ph__scene', html: svg('0 0 1600 900', SCENERY[def.id]) }), caption);
    }
    if (def.kind === 'sprite') {
      const portrait = portraitOf(def.id);
      const card = el('div', { class: 'ph ph--sprite', style: portrait ? '--tint:' + WHO_TINT[portrait.who] : null });
      if (portrait) card.append(el('div', { class: 'ph__face', html: portrait.svg }));
      card.append(caption);
      return card;
    }
    const look = CG_LOOK[def.id] || [];
    const faces = look.slice(1).map((id) => el('div', { class: 'ph__face', html: portraitOf(id).svg }));
    return el(
      'div', { class: 'ph ph--cg' },
      look[0] ? el('div', { class: 'ph__scene', html: svg('0 0 1600 900', SCENERY[look[0]]) }) : null,
      el('div', { class: 'ph__frame' }, el('div', { class: 'ph__faces' }, faces), caption)
    );
  }

  /* ── art loading ───────────────────────────────────────────────────── */

  const artCache = {};

  // Resolves true if the PNG exists and decodes, false otherwise. Never rejects.
  function probe(id) {
    if (!artCache[id]) {
      artCache[id] = new Promise((resolve) => {
        const def = AH.ART[id];
        if (!def || !def.file) return resolve(false);
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = def.file;
      });
    }
    return artCache[id];
  }

  function art(id) {
    const def = AH.ART[id] || { id: id, title: id, kind: 'ui', file: '' };
    const node = el('div', { class: 'art art--' + def.kind, 'data-art': id });
    probe(id).then((ok) => {
      node.classList.add(ok ? 'is-image' : 'is-placeholder');
      node.append(ok ? el('img', { src: def.file, alt: def.title, draggable: 'false' }) : placeholder(def));
    });
    return node;
  }

  const preload = (ids) => ids.forEach((id) => id && probe(id));

  /* ── audio: missing or blocked files are simply silent ─────────────── */

  const audio = (function () {
    const dead = {};
    let unlocked = false;
    let wanted = null;
    let current = null; // { id, node, def }

    function make(id) {
      const def = AH.AUDIO[id];
      if (!def || dead[id]) return null;
      const node = new Audio();
      node.preload = 'auto';
      node.loop = !!def.loop;
      node.addEventListener('error', () => { dead[id] = true; });
      node.src = def.file;
      return { id: id, node: node, def: def };
    }

    function start(track) {
      const playing = track.node.play();
      if (playing && playing.catch) playing.catch(() => {});
    }

    function fadeOut(track) {
      const from = track.node.volume;
      let n = 10;
      const timer = setInterval(() => {
        n -= 1;
        track.node.volume = Math.max(0, (from * n) / 10);
        if (n <= 0) {
          clearInterval(timer);
          track.node.pause();
          track.node.removeAttribute('src');
        }
      }, 60);
    }

    function music(id) {
      wanted = id || null;
      if (!unlocked || (current && current.id === wanted)) return;
      if (current) fadeOut(current);
      current = null;
      if (!wanted || E.settings.music === 0) return;
      current = make(wanted);
      if (!current) return;
      current.node.volume = current.def.volume * E.settings.music;
      start(current);
    }

    return {
      music: music,
      sfx(id) {
        if (!id || !unlocked || E.settings.sfx === 0) return;
        const shot = make(id);
        if (!shot) return;
        shot.node.volume = shot.def.volume * E.settings.sfx;
        start(shot);
      },
      // Browsers only allow sound after a tap or key press.
      unlock() {
        if (unlocked) return;
        unlocked = true;
        music(wanted);
      },
      refreshVolume() {
        if (current && E.settings.music === 0) {
          fadeOut(current);
          current = null;
        } else if (current) current.node.volume = current.def.volume * E.settings.music;
        else music(wanted);
      }
    };
  })();

  /* ── motion ────────────────────────────────────────────────────────── */

  const osReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const reduced = () => (E.settings.reducedMotion === null ? osReduced.matches : E.settings.reducedMotion);
  const applyMotion = () => document.documentElement.classList.toggle('reduce-motion', reduced());
  if (osReduced.addEventListener) osReduced.addEventListener('change', applyMotion);

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function transition(midpoint) {
    const fade = $('fade');
    const ms = reduced() ? 0 : 320;
    fade.classList.add('is-on');
    await wait(ms);
    midpoint();
    await wait(ms ? 60 : 0);
    fade.classList.remove('is-on');
  }

  /* ── stage ─────────────────────────────────────────────────────────── */

  // Cross-fades whatever is in `host` to the art id (or to nothing).
  function swap(host, id) {
    if ((host.dataset.art || '') === (id || '')) return;
    host.dataset.art = id || '';
    Array.from(host.children).forEach((old) => {
      old.classList.add('is-leaving');
      setTimeout(() => old.remove(), reduced() ? 0 : 420);
    });
    if (id) host.append(el('div', { class: 'layer' }, art(id)));
  }

  const stage = {
    bg(id) {
      swap($('bg'), id);
      $('stage').dataset.bg = id || '';
    },
    sprite(id, speaking) {
      swap($('sprite'), id);
      $('sprite').classList.toggle('is-listening', !speaking);
    },
    cg(id, intensity) {
      swap($('cg'), id);
      $('stage').dataset.intensity = intensity || 0;
    },
    clear() {
      stage.sprite(null, true);
      stage.cg(null, 0);
    }
  };

  function fx(name) {
    const host = $('fx');
    if (!name || reduced()) return;
    const count = { heart: 9, steam: 7, flash: 1 }[name] || 0;
    const batch = el('div', { class: 'fx fx--' + name });
    for (let i = 0; i < count; i++) {
      batch.append(el('i', { style: `--x:${8 + Math.random() * 84}%;--d:${(Math.random() * 0.7).toFixed(2)}s;--s:${(0.7 + Math.random() * 0.9).toFixed(2)}` }));
    }
    host.append(batch);
    setTimeout(() => batch.remove(), name === 'flash' ? 700 : 3200);
  }

  /* ── HUD + location plate ──────────────────────────────────────────── */

  const signed = (n, money) => (n < 0 ? '−' : '+') + (money ? '$' : '') + Math.abs(n);

  function hud(state, deltas) {
    ['bond', 'heat'].forEach((key) => {
      const track = $('meter-' + key);
      track.firstElementChild.style.width = state.stats[key] + '%';
      track.setAttribute('aria-valuenow', state.stats[key]);
      $('value-' + key).textContent = state.stats[key];
    });
    $('value-tips').textContent = '$' + state.stats.tips;
    if (!deltas) return;
    ['bond', 'heat', 'tips'].forEach((key) => {
      if (!deltas[key]) return;
      const pop = el('span', { class: 'pop pop--' + key + (deltas[key] < 0 ? ' is-down' : '') }, signed(deltas[key], key === 'tips'));
      $('value-' + key).parentElement.append(pop);
      setTimeout(() => pop.remove(), 1700);
    });
  }

  function plate(locId, state, clock) {
    const loc = AH.LOCATIONS[locId];
    $('plate-name').textContent = loc.name;
    $('plate-sub').textContent = 'Night ' + state.night + (clock ? ' · ' + clock : '');
    $('plate').title = loc.desc;
  }

  /* ── screens ───────────────────────────────────────────────────────── */

  const SCREENS = ['title', 'shift', 'play', 'wrap', 'ending', 'gallery', 'endings'];
  let activeScreen = null;

  function show(name) {
    activeScreen = name;
    document.body.dataset.screen = name;
    SCREENS.forEach((s) => { $('screen-' + s).hidden = s !== name; });
    const inRun = ['shift', 'play', 'wrap'].includes(name);
    $('hud').hidden = !inRun;
    $('plate').hidden = !inRun;
    $('screen-' + name).scrollTop = 0;
  }

  function fill(name, ...children) {
    $('screen-' + name).replaceChildren(...children.filter(Boolean));
  }

  /* ── dialogue ──────────────────────────────────────────────────────── */

  const CHARS_PER_SECOND = { Slow: 26, Normal: 55, Fast: 130, Instant: Infinity };
  const NAMES = { wren: 'Wren', roxy: 'Roxy', malo: 'Malone', you: 'You', cameo: 'Customer' };
  let typing = null;

  function say(item, instant) {
    stopTyping();
    const name = item.who === 'narr' ? '' : item.name || NAMES[item.who] || '';
    const tag = $('nametag');
    tag.hidden = !name;
    tag.textContent = name;
    $('dialogue').dataset.who = item.who;
    $('line-live').textContent = (name ? name + ': ' : '') + item.text;
    $('next-mark').classList.remove('is-on');

    // The unrevealed half stays in the layout (invisible), so words never jump between lines.
    const shown = document.createTextNode('');
    const ghost = el('span', { class: 'ghost' }, item.text);
    $('line').replaceChildren(shown, ghost);

    const cps = CHARS_PER_SECOND[E.settings.textSpeed];
    const finish = () => {
      shown.data = item.text;
      ghost.textContent = '';
      $('next-mark').classList.add('is-on');
      typing = null;
    };
    if (instant || cps === Infinity) return finish();

    const began = performance.now();
    const run = { raf: 0, finish: finish };
    const tick = (now) => {
      const n = Math.floor(((now - began) / 1000) * cps);
      if (n >= item.text.length) return finish();
      shown.data = item.text.slice(0, Math.max(0, n));
      ghost.textContent = item.text.slice(Math.max(0, n));
      run.raf = requestAnimationFrame(tick);
    };
    typing = run;
    run.raf = requestAnimationFrame(tick);
  }

  function stopTyping() {
    if (typing) cancelAnimationFrame(typing.raf);
    typing = null;
  }

  function finishTyping() {
    if (!typing) return false;
    cancelAnimationFrame(typing.raf);
    typing.finish();
    return true;
  }

  /* ── numbered options (choices + shift beats share keys 1-9) ───────── */

  let options = [];
  let armed = true;

  // Brief delay so a player tapping through text can't hit a choice by accident.
  function armOptions(list) {
    options = list;
    armed = false;
    setTimeout(() => { armed = true; }, 260);
  }

  function activate(option) {
    if (!armed) return;
    if (!option.ok) {
      option.node.classList.remove('is-nudged');
      void option.node.offsetWidth;
      option.node.classList.add('is-nudged');
      return;
    }
    const pick = option.pick;
    options = [];
    audio.sfx('sfx_click');
    pick();
  }

  function pickNumber(n) {
    const option = options[n - 1];
    if (!option) return false;
    activate(option);
    return true;
  }

  function choices(entries, onPick) {
    const list = entries.map((entry, i) => {
      const cost = -(entry.choice.effects && entry.choice.effects.tips) || 0;
      const node = el(
        'button', { type: 'button', class: 'choice' + (entry.ok ? '' : ' is-locked'), 'aria-disabled': entry.ok ? null : 'true' },
        el('span', { class: 'choice__key', 'aria-hidden': 'true' }, String(i + 1)),
        el('span', { class: 'choice__body' },
          el('span', { class: 'choice__text' }, entry.choice.text),
          entry.ok ? null : el('span', { class: 'choice__hint' }, entry.hint)),
        cost > 0 ? el('span', { class: 'choice__cost' }, '−$' + cost) : null
      );
      const option = { node: node, ok: entry.ok, pick: () => { clearChoices(); onPick(entry); } };
      node.addEventListener('click', () => activate(option));
      return option;
    });
    $('choices').replaceChildren(...list.map((o) => o.node));
    $('next-mark').classList.remove('is-on');
    armOptions(list);
  }

  function clearChoices() {
    options = [];
    $('choices').replaceChildren();
  }

  /* ── title ─────────────────────────────────────────────────────────── */

  const PHASE_NAMES = { shift: 'on shift', beat: 'on shift', scene: 'after the rush', wrap: 'cashing out', ending: 'the end' };
  const describeSave = (s) => 'Night ' + s.night + ', ' + PHASE_NAMES[s.phase];

  function castCard(who, spriteId) {
    const c = AH.CHARACTERS[who];
    return el('button', { type: 'button', class: 'photo photo--' + who, 'aria-label': 'About ' + c.name, onclick: () => openCast(who, spriteId) }, art(spriteId), el('span', { class: 'photo__name' }, c.name));
  }

  function title(on) {
    const latest = E.latestSave();
    const hasSlot = E.loadSaves().slots.some(Boolean);
    const endings = E.getMeta().endings.length;
    fill('title',
      el('div', { class: 'title__main' },
        el('h1', { class: 'neon', 'aria-label': 'After Hours' },
          el('span', { class: 'neon__a', 'aria-hidden': 'true' }, 'After'),
          el('span', { class: 'neon__b', 'aria-hidden': 'true' }, 'Ho', el('i', {}, 'u'), 'rs')),
        el('p', { class: 'title__tag' }, 'The café closes at three. The night doesn’t.'),
        el('nav', { class: 'menu', 'aria-label': 'Main menu' },
          latest ? button(['Continue', el('small', {}, describeSave(latest))], on.resume, { class: 'menu__item is-primary' }) : null,
          button('New Game', on.newGame, { class: 'menu__item' + (latest ? '' : ' is-primary') }),
          hasSlot ? button('Load Game', () => openSaves(), { class: 'menu__item' }) : null,
          button('Settings', () => openSettings(), { class: 'menu__item' }),
          button('Gallery', on.gallery, { class: 'menu__item' }),
          button(['Endings', el('small', {}, endings + ' of ' + AH.ENDINGS.length)], on.endings, { class: 'menu__item' }))),
      el('div', { class: 'title__cast' }, castCard('roxy', 'roxy_grin'), castCard('wren', 'wren_smile'), castCard('malo', 'malo_tilt'))
    );
  }

  /* ── shift ─────────────────────────────────────────────────────────── */

  function shift(state, beats, onPick) {
    const night = AH.NIGHTS.find((n) => n.night === state.night);
    const list = beats.map((entry, i) => {
      const node = el(
        'button', { type: 'button', class: 'beat' + (entry.ok ? '' : ' is-locked'), 'aria-disabled': entry.ok ? null : 'true' },
        el('span', { class: 'beat__icon', 'aria-hidden': 'true' }, entry.beat.icon),
        el('span', { class: 'beat__body' },
          el('span', { class: 'beat__title' }, entry.beat.title),
          el('span', { class: 'beat__loc' }, entry.ok ? AH.LOCATIONS[entry.beat.loc].name + (entry.again ? ' · again' : '') : entry.hint)),
        el('span', { class: 'beat__key', 'aria-hidden': 'true' }, String(i + 1))
      );
      const option = { node: node, ok: entry.ok, pick: () => onPick(entry.beat) };
      node.addEventListener('click', () => activate(option));
      return option;
    });
    const left = state.energy === 1 ? 'Time for one more thing' : 'Time for ' + state.energy + ' things';
    fill('shift',
      el('div', { class: 'shift__panel' },
        el('header', { class: 'shift__head' },
          el('p', { class: 'eyebrow' }, 'Night ' + state.night + ' of ' + E.NIGHTS),
          el('h2', {}, night.title),
          el('p', {}, night.blurb),
          el('p', { class: 'energy' },
            Array.from({ length: E.ENERGY }, (_, i) => el('i', { class: i < state.energy ? 'is-full' : '', 'aria-hidden': 'true' })),
            el('span', {}, left + ' before closing'))),
        el('div', { class: 'beats', role: 'group', 'aria-label': 'What will you do?' }, list.map((o) => o.node)))
    );
    armOptions(list);
  }

  /* ── night wrap: a till receipt ────────────────────────────────────── */

  function wrap(state, onNext) {
    const d = (key) => state.stats[key] - state.nightStart[key];
    const row = (label, value, cls) => el('div', { class: 'receipt__row ' + (cls || '') }, el('span', {}, label), el('b', {}, value));
    const night = AH.NIGHTS.find((n) => n.night === state.night);
    const extras = state.nightFlags.filter((f) => AH.FLAGS[f]).map((f) => row(AH.FLAGS[f].receipt, '✓'));
    const last = state.night >= E.NIGHTS;
    const next = button(last ? 'See how it ends' : 'Go home. Sleep. Night ' + (state.night + 1), () => onNext(), { class: 'btn btn--primary' });
    fill('wrap',
      el('div', { class: 'wrap__inner' },
        el('article', { class: 'receipt' },
          el('h2', {}, 'The Last Drop'),
          el('p', { class: 'receipt__sub' }, 'Night ' + state.night + ' · ' + night.title),
          row('Bond', signed(d('bond')), 'is-bond'),
          row('Heat', signed(d('heat')), 'is-heat'),
          row('Tips', signed(d('tips'), true)),
          extras.length ? el('hr', {}) : null,
          extras,
          el('hr', {}),
          row('Bond total', state.stats.bond + ' / 100'),
          row('Heat total', state.stats.heat + ' / 100'),
          row('In your pocket', '$' + state.stats.tips),
          el('p', { class: 'receipt__foot' }, 'Saved 3:00:00 · Thank you, come again')),
        next));
    next.focus({ preventScroll: true });
  }

  /* ── endings ───────────────────────────────────────────────────────── */

  function tracker() {
    const seen = E.getMeta().endings;
    return el('div', { class: 'tracker' },
      AH.ENDINGS.map((e) => el('i', { class: seen.includes(e.id) ? 'is-seen' : '', title: seen.includes(e.id) ? e.title : 'Not seen yet' })),
      el('span', {}, AH.ENDINGS.filter((e) => seen.includes(e.id)).length + ' of ' + AH.ENDINGS.length + ' endings seen'));
  }

  function ending(def, isNew, on) {
    fill('ending',
      el('div', { class: 'ending__art' }, art(def.art)),
      el('article', { class: 'ending__text' },
        el('p', { class: 'eyebrow' }, isNew ? 'New ending' : 'Ending'),
        el('h2', {}, def.title),
        def.paragraphs.map((text) => el('p', {}, text)),
        tracker(),
        el('div', { class: 'btn-row' },
          button('Back to title', on.title, { class: 'btn btn--primary' }),
          button('Play again', on.newGame, { class: 'btn' }),
          button('Endings', on.endings, { class: 'btn' }),
          button('Gallery', on.gallery, { class: 'btn' })))
    );
  }

  function screenHead(text, sub, onBack) {
    return el('header', { class: 'screen__head' }, button('Back', onBack, { class: 'btn' }), el('div', {}, el('h2', {}, text), el('p', {}, sub)));
  }

  function endings(onBack) {
    const seen = E.getMeta().endings;
    fill('endings',
      screenHead('Endings', E.getMeta().endings.length + ' of ' + AH.ENDINGS.length + ' seen', onBack),
      el('div', { class: 'grid grid--endings' },
        AH.ENDINGS.map((e) => {
          const open = seen.includes(e.id);
          return el('article', { class: 'tile' + (open ? '' : ' is-locked') },
            el('div', { class: 'tile__art' }, art(e.art)),
            el('div', { class: 'tile__body' }, el('h3', {}, open ? e.title : 'Not seen yet'), el('p', {}, e.hint || '')));
        }))
    );
  }

  function gallery(onBack) {
    const open = E.getMeta().gallery;
    const cgs = Object.values(AH.ART).filter((a) => a.kind === 'cg');
    fill('gallery',
      screenHead('Gallery', cgs.filter((c) => open.includes(c.id)).length + ' of ' + cgs.length + ' found', onBack),
      el('div', { class: 'grid grid--gallery' },
        cgs.map((c) => {
          const got = open.includes(c.id);
          return el('button', { type: 'button', class: 'tile' + (got ? '' : ' is-locked'), disabled: !got, 'aria-label': c.title + (got ? '' : ' (locked)'), onclick: () => openViewer(c) },
            el('div', { class: 'tile__art' }, art(c.id)),
            el('div', { class: 'tile__body' }, el('h3', {}, c.title), got ? null : el('p', {}, 'Locked')));
        }))
    );
  }

  /* ── modals ────────────────────────────────────────────────────────── */

  const stack = [];
  const focusables = (root) => Array.from(root.querySelectorAll('button, input, textarea, [tabindex="0"]')).filter((n) => !n.disabled && n.offsetParent !== null);

  function openModal(heading, body, cls) {
    const opener = document.activeElement;
    const id = 'modal-title-' + stack.length;
    const panel = el('div', { class: 'modal__panel' },
      el('header', { class: 'modal__head' }, el('h2', { id: id }, heading), button('Close', () => closeTop(), { class: 'btn btn--small' })),
      el('div', { class: 'modal__body' }, body));
    const node = el('div', { class: 'modal ' + (cls || ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id }, panel);
    node.addEventListener('mousedown', (e) => { if (e.target === node) closeTop(); });
    node.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const list = focusables(node);
      const edge = e.shiftKey ? list[0] : list[list.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? list[list.length - 1] : list[0]).focus();
      }
    });
    stack.push({ node: node, opener: opener });
    $('modals').append(node);
    const first = node.querySelector('[data-autofocus]') || focusables(node)[0];
    if (first) first.focus();
    return node;
  }

  function closeTop() {
    const top = stack.pop();
    if (!top) return false;
    top.node.remove();
    if (!stack.length && activeScreen === 'play') $('dialogue').focus({ preventScroll: true });
    else if (top.opener && document.contains(top.opener)) top.opener.focus({ preventScroll: true });
    return true;
  }

  function closeAll() {
    while (stack.length) stack.pop().node.remove();
  }

  function confirm(heading, text, yesLabel, onYes, danger) {
    openModal(heading, [
      el('p', {}, text),
      el('div', { class: 'btn-row' },
        button('Cancel', () => closeTop(), { class: 'btn', 'data-autofocus': true }),
        button(yesLabel, () => { closeTop(); onYes(); }, { class: 'btn ' + (danger ? 'btn--danger' : 'btn--primary') }))
    ], 'modal--small');
  }

  function openCast(who, spriteId) {
    const c = AH.CHARACTERS[who];
    openModal(c.name, [
      el('div', { class: 'cast' },
        el('div', { class: 'cast__art' }, art(spriteId)),
        el('div', {},
          el('p', { class: 'eyebrow' }, c.role),
          el('p', { class: 'muted' }, c.species),
          el('p', {}, c.bio),
          el('p', {}, el('b', {}, 'Likes: '), c.likes.join(' · ')),
          el('p', {}, el('b', {}, 'Dislikes: '), c.dislikes.join(' · '))))
    ]);
  }

  const openViewer = (def) => openModal(def.title, el('div', { class: 'viewer' }, art(def.id)), 'modal--viewer');

  /* ── settings ──────────────────────────────────────────────────────── */

  let hooks = { inRun: () => false, toTitle() {}, load() {}, save() {}, reset() {}, imported() {}, settingChanged() {} };

  function set(key, value) {
    E.setSetting(key, value);
    if (key === 'reducedMotion') applyMotion();
    if (key === 'music') audio.refreshVolume();
    if (key === 'skipSeen') syncSkip();
    hooks.settingChanged(key);
  }

  function syncSkip() {
    $('btn-skip').setAttribute('aria-pressed', String(E.settings.skipSeen));
  }

  function segmented(key, label, values, onChange) {
    return el('fieldset', { class: 'field' },
      el('legend', {}, label),
      el('div', { class: 'seg' },
        values.map((value) =>
          el('label', {},
            el('input', { type: 'radio', name: 'set-' + key, value: value, checked: E.settings[key] === value, onchange: () => (onChange ? onChange(value) : set(key, value)) }),
            el('span', {}, value)))));
  }

  function toggle(label, checked, onChange) {
    return el('label', { class: 'field field--row' }, el('span', {}, label), el('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: checked, onchange: (e) => onChange(e.target.checked) }));
  }

  function slider(key, label) {
    const out = el('output', {}, Math.round(E.settings[key] * 100) + '%');
    const input = el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(E.settings[key] * 100) });
    input.addEventListener('input', () => {
      out.textContent = input.value + '%';
      set(key, Number(input.value) / 100);
    });
    if (key === 'sfx') input.addEventListener('change', () => audio.sfx('sfx_chime'));
    return el('label', { class: 'field field--row' }, el('span', {}, label), input, out);
  }

  function setContentLevel(value) {
    const redraw = () => {
      document.querySelectorAll('input[name="set-contentLevel"]').forEach((i) => { i.checked = i.value === E.settings.contentLevel; });
    };
    if (value !== 'Explicit') return set('contentLevel', value);
    redraw(); // stays on Suggestive until confirmed
    confirm('Adults only', 'Explicit is for players aged 18 or over. Turn it on?', 'I’m 18 or over', () => { set('contentLevel', 'Explicit'); redraw(); });
  }

  function openSettings() {
    const box = el('textarea', { rows: 4, spellcheck: 'false', 'aria-label': 'Save data as text', placeholder: 'Export puts your save here. To import, paste one and press Import.' });
    const note = el('p', { class: 'muted', role: 'status' });

    const doExport = () => {
      box.value = E.exportText();
      box.focus();
      box.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
      note.textContent = copied ? 'Copied. Paste it somewhere safe.' : 'Select the text above and copy it somewhere safe.';
    };

    const doImport = () => {
      if (!box.value.trim()) { note.textContent = 'Paste a save into the box first.'; return; }
      confirm('Import this save?', 'It replaces your autosave and all three slots. Endings and gallery are merged.', 'Import', () => {
        try {
          const found = E.importText(box.value);
          closeAll();
          toast(found === 1 ? 'Imported 1 save.' : 'Imported ' + found + ' saves.');
          hooks.imported();
        } catch (err) {
          note.textContent = err.message + ' Nothing was changed.';
        }
      });
    };

    openModal('Settings', [
      segmented('textSpeed', 'Text speed', ['Slow', 'Normal', 'Fast', 'Instant']),
      toggle('Skip text you’ve already seen', E.settings.skipSeen, (v) => set('skipSeen', v)),
      slider('music', 'Music'),
      slider('sfx', 'Sound effects'),
      toggle('Reduced motion', reduced(), (v) => set('reducedMotion', v)),
      segmented('contentLevel', 'Content level', ['Suggestive', 'Explicit'], setContentLevel),
      el('p', { class: 'muted' }, AH.ADULT ? 'Explicit adds the adult scenes to the main story.' : 'No adult layer is installed, so both levels play the same story.'),
      el('div', { class: 'btn-row' },
        button('Save or load', () => openSaves(), { class: 'btn' }),
        hooks.inRun() ? button('Quit to title', () => { closeAll(); hooks.toTitle(); }, { class: 'btn' }) : null),
      el('fieldset', { class: 'field' },
        el('legend', {}, 'Move your save'),
        box,
        el('div', { class: 'btn-row' }, button('Export', doExport, { class: 'btn' }), button('Import', doImport, { class: 'btn' })),
        note),
      el('div', { class: 'btn-row' },
        button('Reset progress', () => confirm('Reset progress?', 'This deletes every save, ending and gallery unlock on this device. Settings are kept. It can’t be undone.', 'Delete everything', () => { closeAll(); hooks.reset(); }, true), { class: 'btn btn--danger' }))
    ]);
  }

  function openSaves() {
    const list = el('div', { class: 'slots' });

    const draw = () => {
      const saves = E.loadSaves();
      const canSave = hooks.inRun();
      const when = (s) => new Date(s.savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const load = (name, state) => {
        const go = () => { closeAll(); hooks.load(state); };
        if (!canSave) return go();
        confirm('Load ' + name + '?', 'You’ll leave the night you’re in. Anything since your last manual save is replaced.', 'Load', go);
      };
      const slot = (name, state, index) =>
        el('div', { class: 'slot' },
          el('div', { class: 'slot__info' },
            el('b', {}, name),
            el('span', {}, state ? describeSave(state) + ' · ' + when(state) : 'Empty'),
            state ? el('span', {}, 'Bond ' + state.stats.bond + ' · Heat ' + state.stats.heat + ' · $' + state.stats.tips) : null),
          el('div', { class: 'btn-row' },
            index !== null && canSave ? button('Save', () => {
              const go = () => { hooks.save(index); draw(); };
              if (state) confirm('Overwrite ' + name + '?', 'The save in this slot will be replaced.', 'Overwrite', go);
              else go();
            }, { class: 'btn btn--small', 'aria-label': 'Save to ' + name }) : null,
            state ? button('Load', () => load(name, state), { class: 'btn btn--small', 'aria-label': 'Load ' + name }) : null,
            index !== null && state ? button('Delete', () => confirm('Delete ' + name + '?', 'This save can’t be recovered.', 'Delete', () => { E.deleteSlot(index); draw(); }, true), { class: 'btn btn--small', 'aria-label': 'Delete ' + name }) : null));
      list.replaceChildren(slot('Autosave', saves.auto, null), ...saves.slots.map((s, i) => slot('Slot ' + (i + 1), s, i)));
    };

    draw();
    openModal('Saves', [list, E.isPersistent() ? null : el('p', { class: 'muted' }, 'This browser is blocking storage, so saves last only until you close the tab. Use Export in Settings to keep one.')]);
  }

  /* ── toasts ────────────────────────────────────────────────────────── */

  function toast(text) {
    const node = el('div', { class: 'toast' }, text);
    $('toasts').append(node);
    setTimeout(() => node.classList.add('is-leaving'), 2600);
    setTimeout(() => node.remove(), 3100);
  }

  function init(h) {
    hooks = Object.assign(hooks, h);
    applyMotion();
    syncSkip();
    $('btn-menu').addEventListener('click', () => openSettings());
    $('btn-save').addEventListener('click', () => openSaves());
    $('btn-skip').addEventListener('click', () => set('skipSeen', !E.settings.skipSeen));
  }

  AH.ui = {
    init, el, button, show, screen: () => activeScreen, transition, stage, fx, hud, plate, audio, preload,
    say, finishTyping, stopTyping, choices, clearChoices, pickNumber,
    title, shift, wrap, ending, endings, gallery,
    openSettings, openSaves, closeTop, closeAll, confirm, toast, modalOpen: () => stack.length > 0
  };
})(window.AH);
