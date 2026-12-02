async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/';
 const proof=__EMAIL_PROOF__;
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 for(const width of [1366,1280,320]) {
  await page.setViewportSize({width,height:900});await page.goto(base+'admin/?section=order-mail');
  const side=await page.locator('.mail-settings__sidebar').boundingBox(),connection=await page.locator('.mail-settings__connection').boundingBox();
  if(width>=1280){assert(side.x+side.width<connection.x,'Summary not left of SMTP');assert((await page.locator('.mail-settings__save').boundingBox()).y<850,'Save requires excessive scrolling');}
  assert(await page.locator('.mail-settings__advanced').getAttribute('open')===null,'Advanced settings expanded');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'SMTP page overflows');
  await page.screenshot({path:'tests/.runtime/mail-settings-compact-'+width+'.png',fullPage:width===320});
 }
 await page.setViewportSize({width:1366,height:900});await page.goto(base+'admin/?section=order-mail');
 const original=await page.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('[data-order-smtp]'))));
 await page.locator('[name=from_name]').fill('DESERT SEA QA');await page.locator('#smtp-client_enabled').uncheck();await page.locator('#smtp-manager-email').fill('manager-check@example.test');
 await page.locator('.mail-settings__save').click();await page.locator('[data-flash]').waitFor();
 assert(await page.locator('[name=from_name]').inputValue()==='DESERT SEA QA'&&!await page.locator('#smtp-client_enabled').isChecked()&&await page.locator('#smtp-manager-email').inputValue()==='manager-check@example.test','External form controls not saved');
 await page.locator('[name=from_name]').fill(original.from_name);await page.locator('#smtp-client_enabled').setChecked(original.client_enabled==='1');await page.locator('#smtp-manager-email').fill(original.manager_email);await page.locator('.mail-settings__save').click();await page.locator('[data-flash]').waitFor();
 const mailbox=await (await page.request.get('http://localhost:8031/api/v1/messages?limit=100')).json();
 const message=mailbox.messages.find(m=>m.Subject.includes(proof.number)&&JSON.stringify(m.To).includes(proof.recipient));assert(message,'Customer email absent in Mailpit');
 const details=await (await page.request.get('http://localhost:8031/api/v1/message/'+message.ID)).json();
 assert(details.HTML.includes('Спасибо за заказ')&&details.Text.includes(proof.number),'Missing HTML/text alternative');
 assert(!details.HTML.includes('0500000000'),'Customer phone in HTML email');
 const context=await page.context().browser().newContext({bypassCSP:true});const preview=await context.newPage();
 for(const width of [800,320]) {
  await preview.setViewportSize({width,height:1100});await preview.setContent(details.HTML);
  assert(await preview.locator('h1').innerText()==='Спасибо за заказ','Email title missing');
  assert(await preview.locator('.order-email__items tbody tr').count()===proof.itemCount,'Email item count');
  assert((await preview.locator('.order-email__total').innerText()).replace(/\s/g,' ').includes(proof.total.replace(/\s/g,' ')),'Email total mismatch');
  assert(await preview.locator('script,img,link').count()===0,'External assets in email');
  assert(await preview.locator('.order-email__header').evaluate(node=>getComputedStyle(node).backgroundColor)==='rgb(21, 93, 98)','Brand CSS not rendered');
  assert(await preview.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Email overflows');
  await preview.addScriptTag({path:__AXE_PATH__});const violations=await preview.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>v.id));
  assert(!violations.length,'Email accessibility '+violations.join(','));
  await preview.screenshot({path:'tests/.runtime/order-email-'+width+'.png',fullPage:true});
 }
 await context.close();return {twoColumnSmtp:true,compactSave:true,mobile:true,collapsedHelp:true,externalControlsPersist:true,mailpitHtmlAndText:true,receiptItemsAndTotal:true,noExternalAssets:true,emailAccessibility:true};
}
