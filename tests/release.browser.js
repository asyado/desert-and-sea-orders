async page => {
 const tab = await page.context().newPage();
 const errors = [];
 tab.on('pageerror', error => errors.push(error.message));
 tab.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
 const reports = [];
 for (const width of [390, 1440]) {
  await tab.setViewportSize({width, height: 1000});
  await tab.goto('http://127.0.0.1:8765/dist/index.html');
  await tab.emulateMedia({reducedMotion:'reduce'});
  await tab.evaluate(() => document.fonts.ready);
  for (const image of await tab.locator('img').all()) { await image.scrollIntoViewIfNeeded(); await image.evaluate(i => i.decode()); }
  const result = await tab.evaluate(() => ({
   overflow: document.documentElement.scrollWidth - innerWidth,
   css: [...document.querySelectorAll('link[rel="stylesheet"]')].map(i => i.getAttribute('href')),
   js: [...document.scripts].map(i => i.getAttribute('src')),
   runner: document.querySelector('[data-ribbon-track]').classList.contains('is-running'),
   images: document.images.length
  }));
  if (result.overflow > 1 || !result.runner || result.images !== 12 || result.css.length !== 2 || !result.css.some(u => /^assets\/build\/main.css\?v=[a-f0-9]{12}$/.test(u)) || !result.js.every(u => /^assets\/build\/main.js\?v=[a-f0-9]{12}$/.test(u))) throw new Error(JSON.stringify(result));
  reports.push({width,...result});
 }
 await tab.close();
 if (errors.length) throw new Error(errors.join('\n'));
 return {reports,errors};
}
