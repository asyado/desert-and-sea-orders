async page => {
 const credentials = __CREDENTIALS__;
 const origin='http://localhost:8080';
 const qualityContext=await page.context().browser().newContext({bypassCSP:true});
 page=await qualityContext.newPage();
 const axePath=__AXE_PATH__;
 const report=[];
 const assert=(condition,message)=>{if(!condition)throw new Error(message);};
 await page.goto(origin+'/admin/');
 await page.locator('#field-username').fill(credentials.username);
 await page.locator('#field-password').fill(credentials.password);
 await page.getByRole('button',{name:'Войти',exact:true}).click();
 for(const path of ['/admin/?section=contacts','/admin/?section=bean_products','/admin/?section=menu&action=edit','/']) {
  await page.goto(origin+path);
  for(const width of [320,1440]) {
   await page.setViewportSize({width,height:960});
   await page.addScriptTag({path:axePath});
   const result=await page.evaluate(async()=> {
    const {violations}=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
    return violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));
   });
   assert(result.length===0,'Accessibility: '+JSON.stringify(result));
   report.push({path,width,violations:result});
  }
 }
 const context=await page.context().browser().newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
 const nojs=await context.newPage(); await nojs.goto(origin+'/');
 assert(await nojs.locator('.drink-menu__item').count()===32,'Menu server-rendered including QA item');
 assert(await nojs.locator('.contacts__info').isVisible(),'Contacts without JS');
 await context.close();
 // Product image candidates on Retina. Test only changed responsive media, preserve original machine source limits.
 for(const deviceScaleFactor of [1,2]){
  const retina=await page.context().browser().newContext({deviceScaleFactor,viewport:{width:390,height:844}});
  const tab=await retina.newPage(); await tab.goto(origin+'/');
  for(const img of await tab.locator('img').all()){await img.scrollIntoViewIfNeeded(); await img.evaluate(el=>el.decode());}
  const broken=await tab.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.naturalWidth || (!i.currentSrc.endsWith('.svg') && (!i.srcset || !i.sizes))).map(i=>i.src));
  assert(!broken.length,'Image candidates DPR '+deviceScaleFactor);
  await retina.close();
 }
 await page.goto(origin+'/customizer.html');
 await page.waitForFunction(()=>document.querySelector('iframe').contentDocument?.querySelector('[data-add-product]'));
 assert((await page.locator('iframe').getAttribute('src')) === './','Customizer PHP target');
 await page.goto(origin+'/admin/');
 await page.getByRole('button',{name:'Выйти',exact:true}).click();
 await qualityContext.close();
 return {accessibility:report,other:['Server HTML without JS','DPR 1/2 images','Customizer iframe']};
}