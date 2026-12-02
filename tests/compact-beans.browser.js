async page => {
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://localhost:8080/');
 await page.waitForFunction(()=>document.querySelector('[data-cart-status]').textContent.includes('Цены актуальны'));
 const beans=page.locator('#home-coffee [data-product-card]');
 if(await beans.locator('.product-card__price,.product-card__note').count())throw new Error('Duplicate bean metadata');
 const reports=[];
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:1000});
  const card=beans.first();
  await card.scrollIntoViewIfNeeded();
  const packages=await card.locator('[data-package]').boundingBox();
  const grind=await card.locator('[data-grind]').boundingBox();
  if(Math.abs(packages.y-grind.y)>1)throw new Error('Options not on one row '+width);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('Page overflow '+width);
  await card.screenshot({path:'tests/.runtime/compact-beans-'+width+'.png'});
  reports.push({width,oneRow:true});
 }
 const card=beans.first();
 const select=card.locator('[data-package]');
 await select.selectOption('500');
 await card.locator('[data-grind]').selectOption('moka');
 const price=await select.locator('option:checked').getAttribute('data-price');
 const id=await card.getAttribute('data-product-card');
 await card.locator('[data-add-product]').click();
 await page.locator('[data-cart-open]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.cart__row').length>0);
 const row=page.locator('.cart__row').filter({has:page.getByRole('heading',{name:await card.locator('h3').textContent(),exact:true})}).first();
 if(!(await row.textContent()).includes('500 г') || !(await row.textContent()).includes('Для гейзерной кофеварки'))throw new Error('Wrong cart option');
 const expected=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'ILS',minimumFractionDigits:Number(price)%100?2:0,maximumFractionDigits:2}).format(Number(price)/100);
 if(!(await row.locator('.cart__sum').textContent()).includes(expected))throw new Error('Wrong selected price');
 await page.locator('[data-cart-close]').click();
 if(await select.inputValue()!=='500')throw new Error('Selection lost on refresh');
 const axeContext=await page.context().browser().newContext({bypassCSP:true,viewport:{width:320,height:900}});
 const axePage=await axeContext.newPage();await axePage.goto('http://localhost:8080/');
 await axePage.addScriptTag({path:__AXE_PATH__});
 const violations=await axePage.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>v.id));
 await axeContext.close();
 if(violations.length)throw new Error('Axe: '+violations.join(','));
 if(errors.length)throw new Error(errors.join('\n'));
 return {viewports:reports,cart:'500g + grind + correct price + preserved selection',accessibility:'0 violations',errors};
}