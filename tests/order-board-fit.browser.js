async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/admin/?section=customer-orders&status=all';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};const widths=[];
 for(const width of [1024,1280,1366,1440]) {
  await page.setViewportSize({width,height:900});await page.goto(base);
  assert(await page.locator('[data-order-board]').evaluate(node=>node.scrollWidth<=node.clientWidth+1),'Board overflows at '+width);
  const bounds=await page.locator('[data-board-column=cancelled]').boundingBox();assert(bounds.x+bounds.width<=width,'Last status outside viewport at '+width);
  const card=page.locator('[data-board-card][data-fulfillment=delivery]').last();const id=await card.getAttribute('data-board-card');const original=await card.getAttribute('data-status');
  async function waitStatus(status){await page.waitForFunction(({id,status})=>{const c=document.querySelector('[data-board-card="'+id+'"]');return c?.dataset.status===status&&!c.classList.contains('is-saving');},{id,status});}
  if(original!=='ready'){await card.locator('[data-order-move]').selectOption('ready');await waitStatus('ready');}
  const boardTop=await page.locator('[data-order-board]').evaluate(node=>node.getBoundingClientRect().top+scrollY);
  await card.dragTo(page.locator('[data-board-column=shipped] .order-board__heading'),{sourcePosition:{x:8,y:8}});await waitStatus('shipped');
  assert(Math.abs((await page.locator('[data-order-board]').evaluate(node=>node.getBoundingClientRect().top+scrollY))-boardTop)<2,'Board jumps after saving');
  assert(!await page.locator('[data-order-dialog]').isVisible(),'Courier drop asks for confirmation');
  const url=await card.locator('[data-order-open]').first().evaluate(node=>node.href);const saved=await page.request.get(url);assert((await saved.text()).includes('Передан курьеру'),'Courier status not persisted');
  await page.screenshot({path:'tests/.runtime/kanban-fit-'+width+'.png'});
  await card.locator('[data-order-move]').selectOption(original);await waitStatus(original);
  widths.push(width);
 }
 const pickup=page.locator('[data-board-card][data-fulfillment=pickup]').first();const before=await pickup.getAttribute('data-status');
 assert(await pickup.locator('[data-order-move] option[value=shipped]').count()===0,'Courier offered for pickup');
 await pickup.dragTo(page.locator('[data-board-column=shipped] .order-board__heading'),{sourcePosition:{x:8,y:8}});
 await page.waitForFunction(()=>document.querySelector('[data-board-feedback]').textContent.includes('Это самовывоз'));
 assert(await pickup.getAttribute('data-status')===before,'Pickup moved to courier');
 return {widths,allEightStatusesVisible:true,readyToCourierDrag:true,persisted:true,noConfirmation:true,pickupExplained:true};
}
