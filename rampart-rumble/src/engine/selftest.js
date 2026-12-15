/* Rampart Rumble — self-tests. Game modules register checks with RR.SelfTest.add();
   the debug menu and tools/check.js run them. A check throws (or returns a string)
   to fail; returning nothing / true passes. Checks must leave the game state untouched. */
'use strict';

RR.SelfTest = (function () {
  const tests = [];
  function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
  return {
    assert,
    add(name, fn) { tests.push({ name, fn }); },
    get count() { return tests.length; },
    run() {
      const results = [];
      for (const t of tests) {
        let ok = true, msg = '';
        try { const r = t.fn(assert); if (typeof r === 'string') { ok = false; msg = r; } }
        catch (e) { ok = false; msg = e.message; }
        results.push({ name: t.name, ok, msg });
      }
      return { results, passed: results.filter(r => r.ok).length };
    },
  };
})();
