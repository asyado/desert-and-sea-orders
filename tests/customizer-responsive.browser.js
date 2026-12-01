async page => {
 await page.bringToFront();
 const checks=[]; const check=(ok,label)=>{if(!ok)throw new Error(label);checks.push(label);};
 await page.goto('http://127.0.0.1:8765/customizer.html');
 await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const edit=async(id,value)=>{await page.evaluate(({id,value})=>{const el=[...document.querySelectorAll('[data-input="'+id+'"]')].at(-1);el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},{id,value});await tick();};
 await page.evaluate(()=>document.querySelector('[data-action="reset-all"]').click());await tick();
 await page.evaluate(async()=>{const images=[...document.querySelector('[data-frame]').contentDocument.images];for(const img of images)img.loading='eager';await Promise.all(images.map(img=>img.decode()));});
 const measurements=[];
 for(const width of [320,390,768,1147,1440]) {
  await page.locator('[data-viewport]').selectOption(String(width));await tick();
  const measure=()=>page.evaluate(()=>{const f=document.querySelector('[data-frame]');const d=f.contentDocument;const label=d.querySelector('.hero__visual-label').getBoundingClientRect();const image=d.querySelector('.hero__frame').getBoundingClientRect();const map=d.querySelector('.location-map__illustration');const m=map.getBoundingClientRect();return {width:f.contentWindow.innerWidth,overflow:d.documentElement.scrollWidth-f.contentWindow.innerWidth,clearance:image.top-label.bottom,mapRatio:m.width/m.height,naturalRatio:map.naturalWidth/map.naturalHeight,grid:getComputedStyle(d.querySelector('.hero__grid')).gridTemplateColumns};});
  let m=await measure();check(m.width===width,'real iframe viewport '+width);check(m.overflow<=1,'baseline no overflow '+width);check(m.clearance>=0,'baseline label above photo '+width);check(Math.abs(m.mapRatio-m.naturalRatio)<0.01,'map proportion '+width);
  await edit('label-angle',20);await edit('label-size',1.5);m=await measure();measurements.push(m);
  check(m.overflow<=1,'large rotated label no overflow '+width);check(m.clearance>=0,'large rotated label above photo '+width);
  await edit('label-angle',-20);m=await measure();check(m.clearance>=0,'negative rotated label above photo '+width);check(m.overflow<=1,'negative rotated label no overflow '+width);
  await page.evaluate(()=>document.querySelector('[data-action="reset-all"]').click());await tick();
 }
 await page.locator('[data-viewport]').selectOption('320');await tick();
 for(const id of ['gutter','section','columns','card-gap']) await edit(id,1.8);
 await edit('density',1.2);await tick();
 check(await page.evaluate(()=>{const f=document.querySelector('[data-frame]');return f.contentDocument.documentElement.scrollWidth<=f.contentWindow.innerWidth+1;}),'maximum layout spacing safe at 320');
 await page.evaluate(()=>document.querySelector('[data-action="reset-all"]').click());await tick();
 // Hover states, including color inheritance on hover.
 await page.locator('[data-viewport]').selectOption('1147');await tick();
 for(const [id,selector,prop] of [['button-hover','.hero .button--primary','backgroundColor'],['button-hover-color','.hero .button--primary','color'],['light-button-hover','.button--light','backgroundColor'],['light-button-hover-color','.button--light','color']]) {
  await edit(id,'#dd55aa');await page.frameLocator('[data-frame]').locator(selector).first().hover();
  await page.waitForTimeout(220);
  check(await page.evaluate(({selector,prop})=>getComputedStyle(document.querySelector('[data-frame]').contentDocument.querySelector(selector))[prop],{selector,prop})==='rgb(221, 85, 170)','hover control '+id);
 }
 await page.evaluate(()=>document.querySelector('[data-action="reset-all"]').click());await tick();
 // Responsive panel: inert background, focus trap, Escape, no outer overflow.
 await page.setViewportSize({width:320,height:800});await tick();
 await page.evaluate(()=>{const open=document.querySelector('[data-action="open"]');if(open.getAttribute('aria-expanded')!=='true')open.click();});await tick();
 check(await page.locator('[data-panel]').getAttribute('aria-modal')==='true','mobile panel modal');
 check(await page.evaluate(()=>document.querySelector('[data-toolbar]').inert && document.querySelector('[data-preview]').inert),'mobile background inert');
 await page.locator('[data-action="close"]').focus();await page.keyboard.press('Shift+Tab');
 check(await page.evaluate(()=>document.querySelector('[data-panel]').contains(document.activeElement)),'mobile Tab trapped');
 await page.keyboard.press('Escape');await tick();
 check(await page.locator('[data-panel]').isHidden(),'Escape closes mobile panel');
 check(await page.evaluate(()=>document.activeElement.matches('[data-action="open"]')),'mobile focus restored');
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Customizer fits 320');
 await page.setViewportSize({width:1440,height:1000});await tick();
 await page.locator('[data-action="open"]').click();
 return {passed:checks.length,measurements};
}

