// run_js.py test/radio.js : listens to both stations for a whole day without a sound card and prints the running order (hour, what).
// Looks for: anything twice in a row, songs too close together, lines out of their hours, lines that never come, ids that do not exist.
(() => {
  const out = [], keep = { hour: STATE.hour, rain: STATE.rain, run: STATE.clockRun, fog: STATE.fogExtra }, all = new Set(Object.keys(RADIO_LINES)), heard = new Map(), bad = []; STATE.clockRun = true;
  const len = (it) => it.k === 'song' ? songNotes(it.key).sec : it.k === 'talk' ? it.ids.reduce((a, id) => a + lineLen(id) + 0.4, 0) : it.sec;
  for (const n of [1, 2]) {
    let t = 0; const perHour = HOUR_SEC * 4, st = { n, cur: null, live: [], said: new Map(), step: 0, song: null, part: '', heard: false, off: -1 }, songs = [], last = []; let line = '';   // 120 s per game hour here: long enough to hear the order of things
    while (t < perHour * 24 * 3) { const h = STATE.hour = (17 + t / perHour) % 24; STATE.rain = h > 12 && h < 20 ? 0.6 : h > 20 ? 1 : 0; STATE.fogExtra = h < 6 ? 0.5 : 0; const it = NEXT[n](st); st.cur = it; if (it.k === 'song') { st.song = it.key; st.coming = null; if (songs.at(-1)?.[0] === it.key) bad.push(`${n}: ${it.key} twice running at ${h.toFixed(1)}`); songs.push([it.key, t]); } else if (it.k === 'jingle' || it.k === 'talk') songAhead(st);
      const name = it.k === 'song' ? '♪' + it.key : it.k === 'talk' ? it.ids.join('+') : it.k; if (it.k === 'talk') { if (!it.ids.length) bad.push(`empty talk at ${h.toFixed(1)}`); for (const id of it.ids) { if (!all.has(id)) bad.push('no such line ' + id); if (last.includes(id) && it.ids.length < 3) bad.push(`${id} again after ${last.length - last.lastIndexOf(id)} things at ${h.toFixed(1)}`); heard.set(id, (heard.get(id) || 0) + 1); last.push(id); if (last.length > 6) last.shift(); } }
      if (t < perHour * 24 && it.k !== 'air') line += `${h.toFixed(1)} ${name} | `; const d = len(it); if (!(d > 0)) { bad.push('no length: ' + name); break; } t += d; }
    out.push(`station ${n}: ${line}`);
  }
  Object.assign(STATE, { hour: keep.hour, rain: keep.rain, clockRun: keep.run, fogExtra: keep.fog }); const never = [...all].filter((k) => !heard.has(k)); return JSON.stringify({ never, bad: bad.slice(0, 40), most: [...heard].sort((a, b) => b[1] - a[1]).slice(0, 12).map((q) => q.join(' ')) }) + '\n' + out.join('\n');
})()
