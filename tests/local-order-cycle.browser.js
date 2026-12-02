async page => {
 const state=__SESSION__;
 const base='http://localhost:8080/';
 const mailpit='http://localhost:8031/';
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 const failures=[];page.on('pageerror',error=>failures.push(error.message));
 await page.context().addCookies([state.cookie]);
 const configResponse=await page.request.get(base+'orders');assert(configResponse.ok(),'Checkout config HTTP');const config=(await configResponse.json()).data;
 assert(config.enabled&&config.allow_demo_products===true,'Local demo mode required');
 const catalogResponse=await page.request.get(base+'catalog.json');const catalog=(await catalogResponse.json()).data;
 const beans=catalog.find(item=>item.category==='beans'&&item.available&&item.demo);
 const home=catalog.find(item=>item.category==='homeware'&&item.available&&item.demo);
 assert(beans&&home,'Need available demo beans and homeware');
 const beanOffer=beans.offers.find(offer=>offer.weight===500)||beans.offers[0];const homeOffer=home.offers[0];
 const normalize=value=>value.replace(/\s/g,' ');
 const money=value=>(value/100).toLocaleString('ru-RU',{minimumFractionDigits:value%100?2:0,maximumFractionDigits:2})+' ₪';
 const report={site:base,marker:state.marker,orders:[],consoleErrors:failures};
 const labels={contacted:'Связались с клиентом',confirmed:'Подтверждён',preparing:'В сборке',ready:'Готов к выдаче / отправке',shipped:'Передан курьеру',delivered:'Доставлен'};
 async function submitAndCheck(form,expectedStatus=303){
  const responsePromise=page.waitForResponse(response=>response.request().method()==='POST'&&response.url().includes('/admin/'));
  await form.locator('[type=submit]').click();const response=await responsePromise;
  assert(response.status()===expectedStatus,'Admin POST '+response.url()+' returned '+response.status());
  await page.waitForLoadState('networkidle');
  if(expectedStatus===303)assert(await page.locator('[data-form-error]').count()===0,'Admin error after save');
 }
 async function changeStatus(status){
  await page.locator('#next-status').selectOption(status);
  await submitAndCheck(page.locator('form[action*="action=status"]'));
  assert((await page.locator('main > p').filter({hasText:'Все заказы'}).innerText()).includes(status==='delivered' ? (await page.locator('body').innerText()).includes('Самовывоз из кофейни') ? 'Выдан' : 'Доставлен' : status==='ready' ? 'Готов' : labels[status]),'Status did not become '+status);
 }
 for(const fulfillment of ['delivery','pickup']){
  const email='cycle-'+state.marker+'-'+fulfillment+'@example.test';
  await page.goto(base);await page.evaluate(()=>{const dialog=document.querySelector('[data-cart]');localStorage.removeItem('desert-sea-cart-v1:'+new URL(dialog.dataset.catalogUrl,location.href).pathname);});await page.reload();
  await page.waitForFunction(()=>document.querySelector('[data-cart-status]').textContent.includes('Цены актуальны'));
  const beanButton=page.locator('[data-add-product="'+beans.id+'"]');const beanCard=beanButton.locator('xpath=ancestor::*[@data-product-card][1]');
  await beanCard.locator('[data-package]').selectOption(String(beanOffer.weight));await beanCard.locator('[data-grind]').selectOption('espresso');await beanButton.click();
  await page.locator('[data-add-product="'+home.id+'"]').click();
  await page.locator('[data-cart-open]').first().click();await page.waitForFunction(()=>!document.querySelector('[data-checkout-open]').disabled);
  assert((await page.locator('[data-checkout-terms]').innerText()).includes('Локальный тест'),'Missing local demo notice');
  await page.locator('[data-checkout-open]').click();
  await page.locator('#checkout-'+fulfillment).check();
  const paymentMethod=fulfillment==='delivery'?'card':'cash';const paymentLabel=fulfillment==='delivery'?'Карта':'Наличные';await page.locator('#checkout-payment').selectOption(paymentMethod);
  await page.locator('[data-checkout-details] > summary').click();
  await page.locator('#checkout-first-name').fill('ТЕСТ');await page.locator('#checkout-last-name').fill(fulfillment+' '+state.marker);
  await page.locator('#checkout-phone').fill('0500000000');await page.locator('#checkout-email').fill(email);
  await page.locator('#checkout-note').fill('Локальный автотест '+state.marker+'. Не выполнять реальную доставку или выдачу.');
  if(fulfillment==='delivery'){await page.locator('#checkout-street').fill('ТЕСТ. НЕ ДОСТАВЛЯТЬ');await page.locator('#checkout-house').fill('1');}
  else assert(await page.locator('[data-checkout-delivery]').isHidden(),'Pickup asks for address');
  const subtotal=beanOffer.price+homeOffer.price;const fee=fulfillment==='delivery'&&subtotal<config.threshold?config.rate:0;
  const requestPromise=page.waitForRequest(request=>request.method()==='POST'&&request.url()===base+'orders');
  await page.locator('[data-checkout-submit]').click();const submitted=(await requestPromise).postDataJSON();
  assert(submitted.expected_delivery===fee&&submitted.expected_total===subtotal+fee,'Wrong checkout calculation');
  assert(submitted.payment_method===paymentMethod,'Payment missing from request');
  assert(submitted.items.length===2&&submitted.fulfillment===fulfillment,'Wrong checkout items or fulfillment');
  await page.locator('[data-checkout-success]').waitFor({state:'visible'});
  const title=await page.locator('[data-checkout-success-title]').innerText();const number=title.match(/DS-\d{6}-[A-F0-9]{8}/)?.[0];assert(number,'Order receipt missing');
  assert(await page.locator('[data-cart-count]').first().innerText()==='0','Basket not cleared after success');
  await page.goto(base+'admin/?section=customer-orders&status=active');
  const orderLink=page.locator('[data-board-card]').filter({hasText:number}).locator('.order-board__link');assert(await orderLink.count()===1,'Order not visible in live admin');await page.goto(await orderLink.evaluate(node=>node.href));
  assert((await page.locator('main').innerText()).includes('Оплата при получении: '+paymentLabel),'Payment preference missing in admin');
  const id=Number(new URL(page.url()).searchParams.get('id'));assert(id>0,'Missing order id');
  const totals=normalize(await page.locator('.customer-orders__total').innerText());
  assert(totals.includes(normalize(money(subtotal)))&&totals.includes('доставка '+normalize(money(fee)))&&totals.includes(normalize(money(subtotal+fee))),'Wrong admin totals');
  assert(await page.getByRole('link',{name:email,exact:true}).count()===1,'Wrong admin email');
  const visibleItems=await page.locator('.customer-orders__card').first().locator('li').allTextContents();
  assert(visibleItems[0].includes('Для эспрессо')&&!visibleItems.some(text=>/· (beans|espresso)/.test(text)),'Technical grind code in admin');
  await changeStatus('contacted');
  await page.locator('summary').filter({hasText:'Изменить согласованный состав'}).click();
  await page.locator('#scheduled').fill(state.scheduled);await page.locator('#edit-reason').fill('Автотест '+state.marker+': время согласовано для проверки');
  await submitAndCheck(page.locator('[data-customer-order-edit]'));
  for(const status of ['confirmed','preparing','ready'])await changeStatus(status);
  if(fulfillment==='pickup'){
   assert(await page.locator('#next-status option[value="shipped"]').count()===0,'Courier option offered for pickup');
  }else await changeStatus('shipped');
  await page.locator('#order-paid').check();await submitAndCheck(page.locator('form[action*="action=paid"]'));
  await changeStatus('delivered');
  assert(await page.locator('#order-paid').isChecked(),'Paid flag not saved');
  await page.screenshot({path:'tests/.runtime/live-cycle-'+fulfillment+'.png',fullPage:true});
  report.orders.push({number,id,fulfillment,paymentMethod,paymentLabel,subtotal,deliveryFee:fee,total:subtotal+fee,email,status:'delivered',paid:true,path:fulfillment==='delivery'?['new','contacted','confirmed','preparing','ready','shipped','delivered']:['new','contacted','confirmed','preparing','ready','delivered']});
 }
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  const response=await page.request.get(mailpit+'api/v1/messages?limit=100');assert(response.ok(),'Mailpit API unavailable');const mailbox=await response.json();
  for(const order of report.orders){
   if(order.mail)continue;
   const matches=mailbox.messages.filter(message=>message.Subject.includes(order.number)&&JSON.stringify(message.To).includes(order.email));
   if(!matches.length)continue;
   const details=await (await page.request.get(mailpit+'api/v1/message/'+matches[0].ID)).json();
   assert(JSON.stringify(details.To).includes(order.email),'Wrong recipient in Mailpit');
   const text=normalize(details.Text);
   assert(text.includes(order.number)&&text.includes('Товары: '+normalize(money(order.subtotal)))&&text.includes('Доставка: '+normalize(money(order.deliveryFee)))&&text.includes('Итого: '+normalize(money(order.total))),'Wrong Mailpit totals');
   assert(text.includes(order.fulfillment==='pickup'?'самовывоз':'доставка по Эйлату')&&text.includes('Оплата при получении'),'Wrong Mailpit fulfillment/payment text');
   assert(text.includes('Оплата при получении: '+order.paymentLabel),'Payment preference missing in Mailpit');
   assert(text.includes(beans.name)&&text.includes(home.name),'Mailpit item snapshot missing');
   assert(text.includes('Для эспрессо')&&!/· (beans|espresso)/.test(text),'Technical grind code in Mailpit');
   order.mail={id:matches[0].ID,subject:details.Subject,matches:matches.length,recipientVerified:true,bodyVerified:true};
  }
  if(report.orders.every(order=>order.mail))break;
  await page.waitForTimeout(2000);
 }
 assert(report.orders.every(order=>order.mail),'Worker did not deliver both emails to Mailpit');
 assert(failures.length===0,'Browser errors: '+failures.join('; '));
 await page.goto(mailpit);await page.waitForLoadState('networkidle');await page.screenshot({path:'tests/.runtime/live-cycle-mailpit.png',fullPage:true});
 report.variantLabelsVerified=true;
 return report;
}
