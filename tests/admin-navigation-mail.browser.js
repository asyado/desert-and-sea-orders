async page => {
 const base='http://localhost:8080/qa-customer-orders-preview/';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 const expected=['Заказы покупателей','Контент сайта','Редактировать на странице','Почта SMTP'];
 for(const width of [1366,1280,320]) {
  await page.setViewportSize({width,height:900});
  for(const section of ['customer-orders','contacts','order-mail']) {
   await page.goto(base+'admin/?section='+section);
   const nav=page.locator('.admin__workspace-nav');assert(await nav.locator('a').count()===4,'Missing primary sections');
   for(const label of expected)assert(await nav.getByRole('link',{name:label,exact:label!=='Заказы покупателей'}).isVisible(),'Hidden navigation '+label);
   const active=await nav.locator('[aria-current=page]').innerText();assert(active.includes(section==='contacts'?'Контент сайта':section==='order-mail'?'Почта SMTP':'Заказы покупателей'),'Wrong active section');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page overflow '+section+' at '+width);
   if(section==='contacts')assert(await page.locator('.admin__nav').getByRole('link',{name:'Редактировать на странице'}).count()===0,'Visual editor duplicated in content menu');
  }
  await page.screenshot({path:'tests/.runtime/admin-mail-'+width+'.png'});
 }
 const editor=page.locator('.admin__workspace-nav').getByRole('link',{name:'Редактировать на странице',exact:true});await editor.click();await page.locator('[data-visual-editor]').waitFor();await page.locator('[data-visual-exit]').click();
 await page.locator('.admin__workspace-nav').getByRole('link',{name:'Почта SMTP',exact:true}).click();
 const text=await page.locator('main').innerText();for(const label of ['Почта кофейни','Email на сайте:','Отправитель писем:','Уведомлять менеджера по email','В очереди:','Принято SMTP:','Mailpit собирает тестовые письма'])assert(text.includes(label),'Missing mail overview '+label);
 assert(await page.locator('#smtp-password').inputValue()==='','Password exposed');
 await page.locator('summary').filter({hasText:'Как подключить рабочую почту'}).click();assert((await page.locator('main').innerText()).includes('SMTP-сервер'),'Missing connection guidance');
 await page.locator('[data-smtp-test-open]').click();
 const recipient='navigation-smtp-'+Date.now()+'@example.test';await page.locator('#smtp-test').fill(recipient);await page.locator('form[action*="action=test"] [type=submit]').click();await page.locator('[data-flash]').waitFor();
 assert((await page.locator('[data-flash]').innerText()).includes('SMTP принял тестовое письмо'),'SMTP test failed');
 const mailbox=await (await page.request.get('http://localhost:8031/api/v1/messages?limit=100')).json();assert(mailbox.messages.some(message=>JSON.stringify(message.To).includes(recipient)&&message.Subject.includes('Проверка SMTP')),'SMTP test absent in Mailpit');
 return {headerSections:expected,widths:[1366,1280,320],activeLinks:true,visualEditor:true,mailOverview:true,secretHidden:true,localSmtpTest:true};
}
