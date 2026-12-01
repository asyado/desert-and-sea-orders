async page=>{
 const browser=page.context().browser();const reports=[];
 for(const width of [390,1440])for(const dpr of [1,2]){
  const context=await browser.newContext({viewport:{width,height:1000},deviceScaleFactor:dpr,reducedMotion:'reduce'});const tab=await context.newPage();await tab.goto('http://127.0.0.1:8765/index.html');
  const response=await tab.request.get('http://127.0.0.1:8765/assets/images/responsive/manifest.json');const families=JSON.parse((await response.text()).replace(/^\uFEFF/,''));
  await tab.evaluate(()=>document.fonts.ready);
  for(const image of await tab.locator('img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(i=>i.decode());}
  const images=await tab.evaluate(families=>[...document.images].map(i=>{const path=decodeURIComponent(new URL(i.currentSrc).pathname).slice(1);const family=families.find(f=>f.variants.some(v=>v.src===path));const candidate=family?.variants.find(v=>v.src===path);return{alt:i.alt,cssWidth:i.getBoundingClientRect().width,currentSrc:path,pixels:candidate?.width,max:family?.width,srcset:i.getAttribute('srcset'),sizes:i.getAttribute('sizes')};}),families);
  for(const i of images){if(!i.srcset||!i.sizes||!i.pixels)throw new Error('Missing responsive metadata: '+i.alt);if(i.pixels<Math.min(i.max,Math.floor(i.cssWidth*dpr*.8)))throw new Error('Undersized choice: '+JSON.stringify(i));}
  const overflow=await tab.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(overflow>1)throw new Error('Overflow');reports.push({width,dpr,images:images.map(({srcset,sizes,...rest})=>rest)});
  if(dpr===2){await tab.evaluate(()=>scrollTo(0,0));await tab.screenshot({path:'.playwright-cli/retina-'+width+'.png',fullPage:true});}
  await context.close();
 }
 for(const width of [390,1440]){const one=reports.find(r=>r.width===width&&r.dpr===1),two=reports.find(r=>r.width===width&&r.dpr===2);if(!two.images.some((i,n)=>i.pixels>one.images[n].pixels))throw new Error('DPR 2 did not select larger resources');}
 return reports;
}
