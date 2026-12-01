async page => {
 await page.bringToFront();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.evaluate(()=>{for(const image of document.images)image.loading='eager';});
 if(await page.locator('.drink-menu__description').filter({hasText:'Стандарт / большой.'}).count()!==2)throw new Error('Macchiato labels incorrect');
 if(await page.locator('.cafe__note, .beans__pack').count())throw new Error('Removed content remains');
 if(await page.getByText('Расписание в Google Maps').count())throw new Error('Schedule link remains');
 const measurements=[];
 for(const width of [320,390,768,1147,1440,1920]) {
  await page.setViewportSize({width,height:1000});await page.evaluate(async()=>document.fonts.ready);
  for(const id of ['menu','home-coffee','homeware','machines','contacts']) await page.locator('#'+id).scrollIntoViewIfNeeded();
  await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())));
  const result=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,findUsWidth:Math.round(document.querySelector('.site-header .button').getBoundingClientRect().width),logoBg:getComputedStyle(document.querySelector('.logo')).backgroundColor,menuGap:Math.round(document.querySelector('.cafe__menus').getBoundingClientRect().top-document.querySelector('.cafe__intro').getBoundingClientRect().bottom),headerHeight:Math.round(document.querySelector('.site-header').getBoundingClientRect().height),footerHeight:Math.round(document.querySelector('.site-footer').getBoundingClientRect().height),beansAlign:Math.round(document.querySelector('.beans__advice').getBoundingClientRect().top-document.querySelector('.beans h2').getBoundingClientRect().top),mapRight:document.querySelector('.location-map').getBoundingClientRect().left>document.querySelector('.contacts__info').getBoundingClientRect().left,mapWidth:Math.round(document.querySelector('.location-map__illustration').getBoundingClientRect().width),mapHeight:Math.round(document.querySelector('.location-map__illustration').getBoundingClientRect().height),homeware:Math.round(document.querySelector('.homeware').getBoundingClientRect().height),machines:Math.round(document.querySelector('.machines').getBoundingClientRect().height),contacts:Math.round(document.querySelector('.contacts').getBoundingClientRect().height)}));
  if(result.headerHeight>120 || result.footerHeight>100 || (width>960&&Math.abs(result.beansAlign)>1) || (width>736&&!result.mapRight) || result.findUsWidth<44 || result.logoBg!=='rgba(0, 0, 0, 0)' || result.menuGap>26 || result.overflow>1 || (width>=1147&&result.mapWidth<500))throw new Error(JSON.stringify(result));measurements.push(result);
 }
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setViewportSize({width:1440,height:1000});
 if(await page.locator('[data-ribbon-pause]').count() || await page.locator('.coffee-ribbon__group').count())throw new Error('Retired ribbon UI remains');
 if(await page.locator('.coffee-ribbon__runner').count()!==1)throw new Error('Expected one runner');
 await page.locator('.coffee-ribbon').scrollIntoViewIfNeeded();await page.waitForTimeout(250);
 const before=await page.locator('[data-ribbon-track]').evaluate(el=>getComputedStyle(el).transform);
 await page.waitForTimeout(250);
 const after=await page.locator('[data-ribbon-track]').evaluate(el=>getComputedStyle(el).transform);
 if(before===after)throw new Error('Runner does not travel');
 await page.locator('.coffee-ribbon').hover();
 const playback=await page.locator('[data-ribbon-track]').evaluate(el=>getComputedStyle(el).animationPlayState);
 if(playback!=='running')throw new Error('Hover stopped runner');
 for(const selector of ['.homeware .button','.machines .button']) {
  const button=page.locator(selector);await button.hover();await page.waitForTimeout(450);
  const state=await button.evaluate(el=>({arrow:getComputedStyle(el.querySelector('span')).transform,bg:getComputedStyle(el).backgroundColor}));
  if(state.arrow==='none')throw new Error('Button hover absent: '+selector);
  await button.focus();if(!await button.evaluate(el=>el.matches(':focus-visible')))throw new Error('Focus invisible');
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 const reduced=await page.locator('[data-ribbon-track]').evaluate(el=>getComputedStyle(el).animationName);
 const leg=await page.locator('.coffee-ribbon__runner-leg').first().evaluate(el=>getComputedStyle(el).animationName);
 if(reduced!=='none'||leg!=='none')throw new Error('Reduced motion failed');
 await page.goto('http://127.0.0.1:8765/customizer.html');await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length===95);
 const frame=page.frameLocator('[data-frame]');await frame.locator('.coffee-ribbon__runner').waitFor();
 await page.locator('[data-viewport]').selectOption('320');
 if(await frame.locator('h1').count()!==1)throw new Error('Iframe broken');
 await page.goto('http://127.0.0.1:8765/index.html');
 if(errors.length)throw new Error(errors.join(';'));
 return {measurements,runner:'travels continuously; hover does not stop',reduced,pageErrors:errors,customizer:'95 controls; updated landing in iframe'};
}
