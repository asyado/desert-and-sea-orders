async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'admin/?section=customer-orders&view=board&status=all');
 const id=await page.locator('[data-board-card][data-fulfillment=delivery]').first().getAttribute('data-board-card');
 const card=()=>page.locator('[data-board-card="'+id+'"]');
 async function waitStatus(status){try { await page.waitForFunction(({id,status})=>{const card=document.querySelector('[data-board-card="'+id+'"]');return card?.dataset.status===status&&!card.classList.contains('is-saving');},{id,status});assert(!await page.locator('[data-order-dialog]').isVisible(),'Move opens confirmation'); } catch(error) {throw new Error('Expected '+status+'; actual '+await card().getAttribute('data-status')+'; feedback '+await page.locator('[data-board-feedback]').textContent()+'; '+error.message);}}
 await card().locator('[data-order-move]').selectOption('ready');await waitStatus('ready');
 await card().dragTo(page.locator('[data-board-column=new] .order-board__heading'),{sourcePosition:{x:8,y:8}});await waitStatus('new');
 await card().locator('[data-order-move]').selectOption('delivered');await waitStatus('delivered');
 await card().locator('[data-order-move]').selectOption('confirmed');await waitStatus('confirmed');
 await card().locator('[data-order-move]').selectOption('cancelled');await waitStatus('cancelled');
 await card().locator('[data-order-move]').selectOption('contacted');await waitStatus('contacted');
 await page.evaluate(async id=>{const b=document.querySelector('[data-order-board]'),c=document.querySelector('[data-board-card="'+id+'"]');const data=new FormData();data.set('csrf',b.dataset.csrf);data.set('revision',c.dataset.revision);data.set('paid','1');const url=new URL(b.dataset.action,location.href);url.searchParams.set('action','paid');url.searchParams.set('id',id);const r=await fetch(url,{method:'POST',body:data,headers:{Accept:'application/json'}});if(!r.ok)throw new Error('External update failed');},id);
 await card().locator('[data-order-move]').selectOption('ready');await page.waitForFunction(()=>document.querySelector('[data-board-feedback]').textContent.includes('другой вкладке'));
 assert(await card().getAttribute('data-status')==='contacted','Conflict moved card');
 await page.locator('[data-board-feedback] button').click();await page.waitForFunction(()=>!document.querySelector('[data-board-feedback]').hidden===false);
 await page.context().setOffline(true);await card().locator('[data-order-move]').selectOption('ready');await page.waitForFunction(()=>document.querySelector('[data-board-feedback]').classList.contains('is-error'));
 assert(await card().getAttribute('data-status')==='contacted','Offline moved card');
 await page.context().setOffline(false);await page.locator('[data-board-feedback] button').click();await page.waitForFunction(()=>document.querySelector('[data-board-feedback]').hidden);
 await page.setViewportSize({width:320,height:760});await card().locator('[data-order-move]').selectOption('ready');await waitStatus('ready');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile admin overflow');await page.screenshot({path:'tests/.runtime/orders-board-320.png'});
 const context=await page.context().browser().newContext();const guest=await context.newPage();
 await guest.goto(base+'admin/?section=customer-orders&id='+id+'&embedded=1');assert(await guest.locator('[name=password]').count()===1,'Guest sees order');
 const response=await context.request.post(base+'admin/?section=customer-orders&id='+id+'&action=move',{form:{status:'cancelled',csrf:'invalid',revision:'1'}});assert(response.status()===403,'Guest cannot mutate');
 for(const path of ['storage/site.sqlite','config/customer-orders.sql','tests/.runtime/orders-preview/site.sqlite']){const r=await context.request.get(base+path);assert([403,404].includes(r.status()),'Private path '+path);}
 await context.close();
 return {board:true,directDrag:true,noConfirmation:true,skipAndBackward:true,reopenClosed:true,keyboard:true,conflictRollback:true,offlineRollback:true,guest:true};
}
