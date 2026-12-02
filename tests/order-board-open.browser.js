async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/admin/?section=customer-orders&status=all';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 const failures=[];page.on('pageerror',error=>failures.push(error.message));
 const checks=[];
 for(const width of [1440,320]) {
  await page.setViewportSize({width,height:900});
  for(const target of ['.order-board__number','.order-board__avatar','.order-board__meta','card-space']) {
   await page.goto(base);const card=page.locator('[data-board-card]').last();
   const id=await card.getAttribute('data-board-card');
   await card.scrollIntoViewIfNeeded();
   if(width===320)assert(await page.evaluate(()=>scrollY>100),'Vertical return position not exercised');
   const before=await page.evaluate(()=>({y:scrollY,x:document.querySelector('[data-order-board]').scrollLeft}));
   if(target==='card-space')await card.click({position:{x:3,y:3}});else await card.locator(target).click();
   await page.locator('[data-order-dialog]').waitFor({state:'visible'});
   const order=page.frameLocator('[data-order-frame]');await order.locator('.customer-orders__total').waitFor();
   assert(page.url()===base,'Board navigation instead of modal');
   assert(await order.locator('[data-customer-order-edit]').count()===1,'Embedded order details absent');
   await page.locator('[data-order-close]').click();await page.locator('[data-order-dialog]').waitFor({state:'hidden'});
   await page.waitForFunction(id=>document.activeElement?.closest('[data-board-card]')?.dataset.boardCard===id,id);
   const after=await page.evaluate(()=>({y:scrollY,x:document.querySelector('[data-order-board]').scrollLeft}));
   assert(Math.abs(before.y-after.y)<2 && Math.abs(before.x-after.x)<2,'Board scroll lost');
   assert(await card.locator('[data-order-open]').first().evaluate(node=>node===document.activeElement),'Focus not restored');
  }
  await page.goto(base);const card=page.locator('[data-board-card]').first();
  await card.locator('.order-board__open').focus();await page.keyboard.press('Enter');await page.frameLocator('[data-order-frame]').locator('.customer-orders__total').waitFor();
  await page.screenshot({path:'tests/.runtime/kanban-modal-'+width+'.png'});
  await page.locator('[data-order-close]').click();
  const phone=card.locator('.order-board__phone');await phone.evaluate(node=>node.addEventListener('click',event=>event.preventDefault(),{once:true}));await phone.click();assert(!await page.locator('[data-order-dialog]').isVisible(),'Phone opens order');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow');
  await page.screenshot({path:'tests/.runtime/kanban-board-'+width+'.png'});
  checks.push(width);
 }
 await page.setViewportSize({width:1440,height:1000});await page.goto(base);
 const card=page.locator('[data-board-card]').first();const url=await card.locator('[data-order-open]').first().evaluate(node=>node.href);
 const full=await page.request.get(url);const embedded=await page.request.get(url+'&embedded=1');
 assert(full.headers()['x-frame-options']==='DENY' && embedded.headers()['x-frame-options']==='SAMEORIGIN','Frame policy widened incorrectly');
 await card.locator('[data-order-open]').first().click();const order=page.frameLocator('[data-order-frame]');
 await order.locator('#order-paid').waitFor();await order.locator('#order-paid').check();
 await order.locator('form[action*="action=paid"] [type=submit]').click();await order.locator('[data-flash]').waitFor();
 await page.locator('[data-order-close]').click();
 await page.waitForFunction(()=>document.querySelector('[data-board-card]')?.textContent.includes('Оплачено'));
 assert(!await page.locator('[data-order-dialog]').isVisible(),'Modal remains open');
 await card.locator('[data-order-open]').first().click();await order.locator('#order-paid').waitFor();await order.locator('#order-paid').uncheck();
 await page.locator('[data-order-close]').click();assert(await page.locator('[data-order-discard]').isVisible(),'Unsaved changes lost silently');
 await page.locator('[data-order-keep]').click();await order.locator('body').press('Escape');assert(await page.locator('[data-order-discard]').isVisible(),'Escape bypasses unsaved changes');
 await page.locator('[data-order-leave]').click();await page.locator('[data-order-dialog]').waitFor({state:'hidden'});
 assert(!failures.length,failures.join('; '));
 return {modal:true,scrollRestored:true,focusRestored:true,keyboardLink:true,phoneAction:true,embeddedEdit:true,unsavedChanges:true,framePolicy:true,widths:checks,consoleErrors:failures};
}
