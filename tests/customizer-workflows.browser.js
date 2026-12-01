async page => {
 await page.bringToFront();
 await page.emulateMedia({reducedMotion:'reduce'});
 const checks=[];const check=(condition,label)=>{if(!condition)throw new Error(label);checks.push(label);};
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.evaluate(()=>localStorage.removeItem('desert-sea-customizer-v1'));await page.goto('http://127.0.0.1:8765/customizer.html');
 await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const action=async name=>{await page.locator('[data-action="'+name+'"]').click();await tick();};
 const edit=async(id,value,commit=true)=>{await page.evaluate(({id,value,commit})=>{const field=[...document.querySelectorAll('[data-input="'+id+'"]')].at(-1);field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));if(commit)field.dispatchEvent(new Event('change',{bubbles:true}));},{id,value,commit});await tick();};
 const get=async(selector,prop)=>page.evaluate(({selector,prop})=>getComputedStyle(document.querySelector('[data-frame]').contentDocument.querySelector(selector))[prop],{selector,prop});
 const baseline=await get('.button--primary','backgroundColor');
 await page.evaluate(()=>{const f=document.querySelector('[data-frame]');f.contentWindow.__identity={};window.__identity=f.contentWindow.__identity;window.__resizeCount=0;f.contentWindow.addEventListener('resize',()=>window.__resizeCount++);f.contentWindow.scrollTo({top:800,behavior:'instant'});});
 await edit('accent','#884422');
 check(await get('.button--primary','backgroundColor')==='rgb(136, 68, 34)','accent propagates to button');
 check(await get('.cafe','backgroundColor')==='rgb(136, 68, 34)','accent propagates to section');
 check(await page.evaluate(()=>document.querySelector('[data-frame]').contentWindow.__identity===window.__identity && window.__resizeCount===0),'no iframe reload or resize on edit');
 check(await page.evaluate(()=>document.querySelector('[data-frame]').contentWindow.scrollY)===800,'scroll retained on edit');
 await edit('button-bg','#225588');await edit('accent','#226644');
 check(await get('.button--primary','backgroundColor')==='rgb(34, 85, 136)','explicit component override survives palette edit');
 await action('original');check(await get('.button--primary','backgroundColor')===baseline,'original displays baseline');
 await action('original');check(await get('.button--primary','backgroundColor')==='rgb(34, 85, 136)','experiment survives original view');
 await action('reset-all');
 await edit('tile-size',2,false);await edit('tile-size',2.5,false);await edit('tile-size',3,true);
 check(await get('.hero','backgroundColor')==='rgba(0, 0, 0, 0)','landing independent background preserved');
 await action('undo');check(await page.locator('#control-tile-size-value').inputValue()==='1.8','slider gesture is one history action');
 await action('redo');check(await page.locator('#control-tile-size-value').inputValue()==='3','redo restores gesture');
 await edit('tile-size',999);check(await page.locator('#control-tile-size-value').getAttribute('aria-invalid')==='true','invalid number marked');
 check(await page.evaluate(()=>getComputedStyle(document.querySelector('[data-frame]').contentDocument.documentElement).getPropertyValue('--hero-tile-size').trim())==='3rem','invalid value preserves last valid style');
 await edit('tile-size',3);
 await page.locator('[data-variant-name]').fill('Тест бирюзы');await action('save-variant');
 const variantId=await page.locator('[data-variants]').inputValue();check(!!variantId,'save named variant');
 await page.locator('[data-variant-name]').fill('Тест новой версии');await action('rename-variant');
 check(await page.locator('[data-variants] option:checked').textContent()==='Тест новой версии','rename variant');
 await action('reset-all');await page.locator('[data-variants]').selectOption(variantId);await tick();
 check(await page.locator('#control-tile-size-value').inputValue()==='3','choose saved variant');
 await page.evaluate(()=>{window.__exports=[];const original=URL.createObjectURL;URL.createObjectURL=blob=>{window.__exports.push(blob);return original(blob);};});
 await action('export-json');await action('export-css');
 const exports=await page.evaluate(async()=>Promise.all(window.__exports.map(b=>b.text())));
 const data=JSON.parse(exports[0]);check(data.version===1 && Object.keys(data.overrides).length===1 && data.overrides['tile-size']===3,'JSON contains only overrides');
 check(exports[1].includes('--hero-tile-size: 3rem') && !exports[1].includes('--paper:'),'CSS contains only changed tokens');
 await action('reset-all');
 await page.locator('[data-import]').setInputFiles({name:'design.json',mimeType:'application/json',buffer:Buffer.from(exports[0])});await tick();
 check(await page.locator('#control-tile-size-value').inputValue()==='3','JSON roundtrip');
 for(const invalid of ['{oops',JSON.stringify({version:99,name:'bad',overrides:{}}),JSON.stringify({version:1,name:'bad',overrides:{'unknown-token':3}}),JSON.stringify({version:1,name:'bad',overrides:{'tile-size':999}}),JSON.stringify({version:1,name:'bad',overrides:{'tile-size':'3'}}),JSON.stringify({version:1,name:'bad',overrides:{'image-fit':'url(javascript:bad)'}})]) {
  await page.locator('[data-import]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(invalid)});await tick();
  check(!!await page.locator('[data-import-error]').textContent(),'invalid JSON rejected: '+invalid.slice(0,25));
  check(await page.locator('#control-tile-size-value').inputValue()==='3','failed import preserves state');
 }
 await page.locator('[data-viewport]').selectOption('1147');await tick();
 await page.evaluate(()=>document.querySelector('[data-frame]').contentWindow.scrollTo({top:700,behavior:'instant'}));
 await page.waitForTimeout(350);await page.reload();
 await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);await tick();
 check(await page.locator('#control-tile-size-value').inputValue()==='3','reload restores overrides');
 check(await page.locator('[data-viewport]').inputValue()==='1147','reload restores viewport');
 check(await page.evaluate(()=>document.querySelector('[data-frame]').contentWindow.scrollY)===700,'reload restores scroll');
 await action('close');check(await page.evaluate(()=>document.activeElement.matches('[data-action="open"]')),'closing panel restores focus');
 await action('open');
 const standalone=await page.context().newPage();await standalone.goto('http://127.0.0.1:8765/index.html');
 check(await standalone.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--hero-tile-size').trim())==='1.8rem','standalone ignores local experiments');
 await standalone.close();
 await page.locator('[data-variants]').selectOption(variantId);await tick();
 await action('delete-variant');check(await page.locator('[data-variants] option').count()===1,'delete named variant');
 await action('restore-variant');check(await page.locator('[data-variants] option').count()===2,'restore deleted variant');
 await action('delete-variant');await action('reset-all');
 return {passed:checks.length,checks};
}



