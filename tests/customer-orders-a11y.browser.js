async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/';
 const context=await page.context().browser().newContext({bypassCSP:true,viewport:{width:320,height:900}});await context.addCookies(await page.context().cookies());
 const probe=await context.newPage();const reports=[];
 for(const path of ['', 'admin/?section=customer-orders', 'admin/?section=customer-orders&id=1','admin/?section=customer-orders&view=board','admin/?section=order-mail','order-terms']){
  await probe.goto(base+path);await probe.addScriptTag({path:__AXE_PATH__});
  const violations=await probe.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
  if(violations.length)throw new Error(path+' '+JSON.stringify(violations));
  if(await probe.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error(path+' overflow');
  reports.push(path||'/');
 }
 await probe.goto(base+'admin/?section=order-mail');await probe.locator('[data-smtp-test-open]').click();await probe.addScriptTag({path:__AXE_PATH__});
 const smtpDialogViolations=await probe.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));if(smtpDialogViolations.length)throw new Error('SMTP dialog '+JSON.stringify(smtpDialogViolations));reports.push('smtp-test-dialog');await probe.locator('[data-smtp-test-close]').click();
 await probe.goto(base+'admin/?section=customer-orders&view=board&status=all');await probe.locator('[data-order-open]').first().click();await probe.frameLocator('[data-order-frame]').locator('.customer-orders__total').waitFor();await probe.addScriptTag({path:__AXE_PATH__});
 const embedded=probe.frames().find(frame=>frame.url().includes('embedded=1'));await embedded.addScriptTag({path:__AXE_PATH__});
 const modalViolations=await probe.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
 if(modalViolations.length)throw new Error('order modal '+JSON.stringify(modalViolations));reports.push('kanban-modal');await probe.locator('[data-order-close]').click();
 await probe.goto(base);await probe.locator('[data-add-product]').first().click();await probe.locator('[data-cart-open]').first().click();await probe.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);await probe.locator('[data-checkout-open]').click();await probe.addScriptTag({path:__AXE_PATH__});
 const violations=await probe.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
 if(violations.length)throw new Error('checkout '+JSON.stringify(violations));
 await context.close();return {axeViolations:0,pages:reports,checkout:true};
}
