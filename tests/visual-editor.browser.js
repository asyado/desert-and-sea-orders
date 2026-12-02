async page=>{
 const origin='http://localhost:8080/qa-catalog-preview',credentials=__CREDENTIALS__;
 const assert=(v,m)=>{if(!v)throw new Error(m);};
 await page.context().clearCookies();await page.goto(origin+'/admin/');
 await page.locator('#field-username').fill(credentials.username);await page.locator('#field-password').fill(credentials.password);await page.getByRole('button',{name:'Войти',exact:true}).click();await page.waitForURL(origin+'/admin/');
 await page.goto(origin+'/admin/?section=visual');
 assert(await page.locator('[data-visual-key]').count()>15,'Editable fields');
 assert(await page.locator('[data-product-card] [data-visual-key],#contacts [data-visual-key],#machines [data-visual-key]').count()===0,'Protected areas');
 const field=page.locator('[data-visual-key="hero_description"]');
 await field.fill('Проверка визуального редактора <script>\nВторая строка');
 await page.locator('[data-visual-save]').click();
 await page.waitForFunction(()=>document.querySelector('[data-visual-status]').textContent==='Изменения сохранены');
 const publicPage=await page.context().newPage();await publicPage.goto(origin+'/');
 assert((await publicPage.locator('.hero .lead').textContent()).includes('<script>'),'Text escaped and saved');
 assert(await publicPage.locator('[data-visual-key],[data-visual-editor]').count()===0,'No public editor');
 await page.locator('[data-visual-preview]').click();assert(await field.getAttribute('contenteditable')==='false','Preview readonly');
 await page.locator('[data-visual-preview]').click();
 await field.fill('Unsaved');await page.locator('[data-visual-reset]').click();await page.locator('[data-visual-discard]').click();assert((await field.innerText()).includes('Проверка'),'Reset');
 const state=JSON.parse(await page.locator('[data-visual-state]').inputValue());
 const bad=await page.request.post(new URL(state.url,page.url()).href,{form:{csrf:state.csrf,changes:JSON.stringify({address:'forbidden'}),revisions:JSON.stringify({address:1})}});
 assert(bad.status()===422,'Whitelist enforced');
 await field.fill('Second edit');await page.locator('[data-visual-save]').click();await page.waitForFunction(()=>document.querySelector('[data-visual-status]').textContent==='Изменения сохранены');
 const conflict=await page.request.post(new URL(state.url,page.url()).href,{form:{csrf:state.csrf,changes:JSON.stringify({hero_description:'stale'}),revisions:JSON.stringify(state.revisions)}});
 assert(conflict.status()===409,'Stale edit rejected');
 await page.setViewportSize({width:390,height:850});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Narrow viewport');
 await page.screenshot({path:'tests/.runtime/visual-editor.png'});
 await publicPage.close();return 'PASS: edit/save/reset/preview/protected fields/public isolation/conflict/mobile';
}