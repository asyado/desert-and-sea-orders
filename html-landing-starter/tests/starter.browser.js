// Optional browser smoke check. Open the starter root URL, then run this callback.
async page => {
 const base = page.url().replace(/index\.html$/, '').replace(/\/$/, '') + '/';
 const browser = page.context().browser();
 const reports = [];
 for (const width of [320,390,1440]) for (const dpr of [1,2]) {
  const context = await browser.newContext({viewport:{width,height:900},deviceScaleFactor:dpr,reducedMotion:'reduce'});
  const tab = await context.newPage();
  const errors=[];
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  for (const path of ['index.html','dist/index.html']) {
   await tab.goto(base+path);
   await tab.evaluate(()=>document.fonts.ready);
   const result=await tab.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,h1:document.querySelectorAll('h1').length,year:document.querySelector('[data-year]').textContent}));
   if(result.overflow>1||result.h1!==1||result.year!==String(new Date().getFullYear()))throw new Error(JSON.stringify(result));
   await tab.keyboard.press('Tab');
   if(!await tab.locator('.skip-link').evaluate(e=>e.matches(':focus-visible')&&e.getBoundingClientRect().top>=0))throw new Error('Skip-link focus');
   reports.push({width,dpr,path,...result});
  }
  if(errors.length)throw new Error(errors.join('\n'));
  if(width===1440&&dpr===1)await tab.screenshot({path:'.playwright-cli/starter-preview.png',fullPage:true});
  await context.close();
 }
 const context = await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
 const tab = await context.newPage(); await tab.goto(base+'dist/index.html');
 if(!await tab.locator('h1').isVisible())throw new Error('Content requires JS');
 await context.close();
 return {reports,noJavaScript:'visible'};
}
