// Evaluate an expression in the test page: node t_eval.js html "js expr returning JSON-able"
const { open } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  const r = await page.evaluate((src) => { const I = window.__int, T = window.__alrgar; return (new Function('I', 'T', src))(I, T); }, process.argv[3]);
  console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 0));
  if (errors.length) console.log('errors', errors);
  await browser.close();
})();
