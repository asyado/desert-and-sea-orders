async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/admin/?section=order-mail';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 for(const width of [1366,320]){
  await page.setViewportSize({width,height:900});await page.goto(base);
  const opener=page.locator('[data-smtp-test-open]');await opener.scrollIntoViewIfNeeded();const before=await page.evaluate(()=>scrollY);
  await opener.click();const dialog=page.locator('[data-smtp-test-dialog]');await dialog.waitFor({state:'visible'});
  assert(await page.locator('#smtp-test').inputValue()!=='','Default test recipient missing');
  assert(await page.locator('#smtp-test').evaluate(node=>node===document.activeElement),'Recipient not focused');
  const box=await dialog.boundingBox();assert(box.x>=0&&box.x+box.width<=width+1,'Dialog outside viewport');
  await page.locator('#smtp-test').fill('');await page.locator('[data-smtp-test-submit]').click();assert(await page.locator('#smtp-test').evaluate(node=>node.validity.valueMissing),'Empty recipient not rejected');
  await page.locator('[data-smtp-test-close]').click();assert(!await dialog.isVisible(),'Close fails');
  assert(await opener.evaluate(node=>node===document.activeElement),'Opener focus not restored');
  assert(Math.abs(before-await page.evaluate(()=>scrollY))<2,'Closing dialog jumps page');
  await opener.focus();await page.keyboard.press('Enter');await dialog.waitFor({state:'visible'});await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await opener.click();await page.screenshot({path:'tests/.runtime/smtp-test-dialog-'+width+'.png'});await page.locator('[data-smtp-test-close]').click();
 }
 await page.goto(base);await page.locator('#smtp-enabled').uncheck();await page.locator('.mail-settings__save').click();await page.locator('[data-flash]').waitFor();
 await page.locator('[data-smtp-test-open]').click();await page.locator('#smtp-test').fill('dialog-error@example.test');
 const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('action=test'));
 await page.locator('[data-smtp-test-submit]').click();assert((await response).status()===422,'Expected SMTP error response');await page.locator('[data-smtp-test-dialog]').waitFor({state:'visible'});
 assert(await page.locator('#smtp-test').inputValue()==='dialog-error@example.test','Recipient lost on error');
 assert((await page.locator('#smtp-test-error').innerText()).length>0,'Error missing in dialog');
 assert(!await page.locator('[data-smtp-test-submit]').isDisabled(),'Submit stuck disabled');
 await page.locator('[data-smtp-test-close]').click();await page.locator('#smtp-enabled').check();await page.locator('.mail-settings__save').click();await page.locator('[data-flash]').waitFor();
 return {visibleButton:true,widths:[1366,320],defaultRecipient:true,validation:true,keyboard:true,focusRestored:true,errorDialog:true,recipientPreserved:true};
}
