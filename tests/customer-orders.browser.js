async page => {

 const credentials = __CREDENTIALS__;
 const base='http://localhost:8080/qa-customer-orders-preview/';
 await page.context().clearCookies();
 const failures=[]; page.on('pageerror',error=>failures.push(error.message));
 await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(()=>document.querySelector('[data-add-product]')&&!document.querySelector('[data-add-product]').disabled);
 await page.locator('[data-add-product]').first().click(); await page.locator('[data-cart-open]').first().click();
 await page.locator('[data-checkout-open]').waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);
 await page.locator('[data-checkout-open]').click();
 if (!(await page.locator('[data-checkout-terms]').textContent()).includes('Локальный тест')) throw new Error('Missing local demo notice');
 await page.locator('[name=first_name]').fill('Browser');await page.locator('[name=phone]').fill('0501234567');await page.locator('[name=street]').fill('Test');await page.locator('[name=house]').fill('1');
 await page.setViewportSize({width:320,height:760});
 if(await page.evaluate(()=>document.querySelector('dialog').scrollWidth>document.querySelector('dialog').clientWidth+2))throw new Error('Mobile overflow');
 await page.screenshot({path:'tests/.runtime/orders-checkout-320.png'});
 await page.locator('[data-checkout-back]').click(); await page.locator('[data-checkout-open]').click();
 if (!(await page.locator('[data-checkout-terms]').textContent()).includes('Локальный тест')) throw new Error('Missing local demo notice');if(await page.locator('[name=first_name]').inputValue()!=='Browser')throw new Error('Lost form');
 await page.locator('[data-checkout-submit]').click();
 await page.locator('[data-checkout-success]').waitFor({state:'visible'});const number=(await page.locator('[data-checkout-success-title]').innerText()).match(/DS-\d{6}-[A-F0-9]{8}/)[0];
 if(await page.evaluate(()=>Object.values(localStorage).some(value=>value.includes('Browser')||value.includes('0501234567'))))throw new Error('PII local storage');
 await page.goto(base+'admin/');await page.locator('[name=username]').fill(credentials.username);await page.locator('[name=password]').fill(credentials.password);await page.locator('button[type=submit]').click();
 await page.goto(base+'admin/?section=customer-orders');
 await page.goto(await page.locator('[data-board-card]').filter({hasText:number}).locator('.order-board__link').evaluate(node=>node.href));
 if(!await page.locator('body').innerText().then(text=>text.includes('Browser')) )throw new Error('Order not in admin');
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'tests/.runtime/orders-admin.png'});
 if(failures.length)throw new Error(failures.join('; '));
 return {checkout:number,mobile:true,admin:true,consoleErrors:failures};
}
