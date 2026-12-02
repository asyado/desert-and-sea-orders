async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 const count=async()=>{const r=await page.request.get(base+'admin/?section=customer-orders&action=counts');const j=await r.json();return Object.values(j.data).reduce((sum,n)=>sum+Number(n),0);};
 let step='opening';
 try {
 const before=await count();
 await page.goto(base);await page.evaluate(()=>localStorage.clear());await page.reload();await page.locator('[data-add-product]').first().click();await page.locator('[data-cart-open]').first().click();await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);await page.locator('[data-checkout-open]').click();
 await page.locator('#checkout-pickup').check();assert(await page.locator('[data-checkout-delivery]').isHidden(),'Pickup address hidden');
 await page.locator('[name=first_name]').fill('Retry');await page.locator('[name=phone]').fill('0501234567');
 let aborted=false;let posts=0;
 await page.route('**/orders',async route=>{
  if(route.request().method()!=='POST')return route.continue();
  posts++;
  if(!aborted){aborted=true;await route.fetch();return route.abort('failed');}
  return route.continue();
 });
 step='lost response';
 await page.locator('[data-checkout-submit]').click();await page.waitForFunction(()=>document.querySelector('[data-checkout-global]').textContent.includes('Связь прервалась'));
 assert(await page.locator('[name=first_name]').isDisabled(),'Freeze ambiguous attempt');
 assert(await page.evaluate(()=>JSON.parse(Object.values(localStorage)[0]).length>0),'Network keeps basket');
 await page.locator('[data-checkout-submit]').click();await page.locator('[data-checkout-success]').waitFor({state:'visible'});
 assert(posts===2,'Two attempts');assert(await count()===before+1,'Exactly one order after lost response');
 await page.unroute('**/orders');await page.locator('[data-checkout-close]').click();
 await page.locator('[data-add-product]').first().click();await page.locator('[data-cart-open]').first().click();await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);await page.locator('[data-checkout-open]').click();
 await page.locator('#checkout-pickup').check();await page.locator('[name=first_name]').fill('Price');await page.locator('[name=phone]').fill('0501234567');
 step='price conflict';
 let conflict=true;await page.route('**/orders',async route=>{if(route.request().method()==='POST'&&conflict){conflict=false;return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({success:false,errors:{_global:'Цена изменилась. Проверьте новый итог.'}})});}return route.continue();});
 await page.locator('[data-checkout-submit]').click();await page.waitForFunction(()=>document.querySelector('[data-checkout-global]').textContent.includes('Цена изменилась'));
 assert(await page.locator('[name=first_name]').inputValue()==='Price','Price conflict keeps form');assert(await count()===before+1,'Conflict creates nothing');
 await page.waitForFunction(()=>!document.querySelector('[data-checkout-submit]').disabled);await page.locator('[data-checkout-submit]').click();await page.locator('[data-checkout-success]').waitFor({state:'visible'});await page.unroute('**/orders');
 await page.locator('[data-checkout-close]').click();await page.locator('[data-add-product]').first().click();
 step='demo catalogue';
 await page.route('**/orders', async route => { const response = await route.fetch(); const result = await response.json(); result.data.allow_demo_products = false; await route.fulfill({response, json: result}); });

 await page.reload();await page.locator('[data-cart-open]').first().click();await page.waitForFunction(()=>document.querySelector('[data-checkout-terms]').textContent.includes('Уберите товары с демонстрационной'));
 assert(await page.locator('[data-checkout-open]').isDisabled(),'Demo blocked without local permission');await page.unrouteAll({behavior:'wait'});
 await page.reload();await page.locator('[data-cart-open]').first().click();await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);
 step='offline catalogue';
 await page.context().setOffline(true);await page.locator('[data-cart-refresh]').click();await page.waitForFunction(()=>document.querySelector('[data-cart-status]').textContent.includes('Не удалось обновить'));
 assert(await page.locator('[data-checkout-open]').isDisabled(),'Unchecked catalogue blocked');await page.context().setOffline(false);
 await page.locator('[data-cart-refresh]').click();await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);
 return {pickup:true,lostResponseIdempotent:true,priceConflict:true,demoBlocked:true,offlineCatalogBlocked:true};
 } catch(error) { throw new Error(step+': '+error.message); } finally { await page.context().setOffline(false); }
}
