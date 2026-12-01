async page => {
 await page.bringToFront();
 const checks=[];const check=(ok,label)=>{if(!ok)throw new Error(label);checks.push(label);};
 await page.goto('http://127.0.0.1:8765/customizer.html');
 await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await page.locator('[data-action="reset-all"]').click();await tick();
 // Native field labels, described errors, and validity preserve active editing.
 check(await page.evaluate(()=>[...document.querySelectorAll('input,select')].every(el=>el.labels.length>0)),'every control has a real label');
 check(await page.evaluate(()=>[...document.querySelectorAll('[data-input]')].every(el=>el.getAttribute('aria-describedby')?.split(' ').every(id=>document.getElementById(id)))),'all parameter errors are associated');
 await page.locator('[data-group="colors"] summary').evaluate(el=>el.parentElement.open=true);
 const accent=page.locator('#control-accent-value');await accent.fill('#112233');await tick();
 check(await accent.evaluate(el=>document.activeElement===el),'input keeps keyboard focus');
 await accent.fill('#11');await tick();
 check(await accent.getAttribute('aria-invalid')==='true','partial HEX has inline error');
 check(await page.evaluate(()=>getComputedStyle(document.querySelector('[data-frame]').contentDocument.querySelector('.button--primary')).backgroundColor)==='rgb(17, 34, 51)','partial HEX leaves last valid rendering');
 await accent.fill('#112233');await accent.press('Tab');await tick();
 // Font family change exposes supported weights and corrects incompatible settings.
 await page.locator('[data-group="fonts"] summary').evaluate(el=>el.parentElement.open=true);
 await page.locator('#control-heading-font').selectOption('Georgia, "Times New Roman", serif');await tick();
 check(await page.locator('#control-heading-weight option:not([hidden])').allTextContents().then(a=>a.join(',')==='400,700'),'system font only offers 400 and 700');
 check(['400','700'].includes(await page.locator('#control-heading-weight').inputValue()),'family switch reconciles weight');
 // Exported CSS reproduces the actual preview and retains fluid typography.
 await page.evaluate(()=>{const change=(id,value)=>{const el=[...document.querySelectorAll('[data-input="'+id+'"]')].at(-1);el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};change('h1-scale',1.3);change('gutter',1.2);window.__cssBlob=null;const original=URL.createObjectURL;URL.createObjectURL=b=>{window.__cssBlob=b;return original(b);};});await tick();
 await page.locator('[data-action="export-css"]').click();const css=await page.evaluate(()=>window.__cssBlob.text());
 const exported=await page.context().newPage();await exported.goto('http://127.0.0.1:8765/index.html');await exported.addStyleTag({content:css});await exported.evaluate(async()=>{getComputedStyle(document.body).fontFamily;await document.fonts.ready;});
 const compare=async(target,inFrame)=>target.evaluate(inFrame=>{const d=inFrame?document.querySelector('[data-frame]').contentDocument:document;return ['h1','.button--primary','.container'].map(selector=>{const s=getComputedStyle(d.querySelector(selector));return [s.fontSize,s.fontFamily,s.color,s.backgroundColor,s.width];});},inFrame);
 for(const width of [320,1147,1440]) {
  await page.locator('[data-viewport]').selectOption(String(width));await exported.setViewportSize({width,height:900});await tick();
  check(JSON.stringify(await compare(page,true))===JSON.stringify(await compare(exported,false)),'CSS export matches at '+width);
 }
 await exported.close();
 await page.locator('[data-action="reset-all"]').click();await tick();
 await page.locator('[data-variant-name]').fill('');await page.waitForTimeout(300);await page.reload();await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 check(!await page.locator('[data-storage]').textContent().then(t=>t.includes('не удалось')),'empty draft name does not corrupt storage');
 // Storage-disabled session works in memory without crashing or suppressing the warning.
 const denied=await page.context().newPage();const errors=[];denied.on('pageerror',e=>errors.push(e.message));
 await denied.addInitScript(()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Disabled for test','SecurityError');}});});
 await denied.goto('http://127.0.0.1:8765/customizer.html');await denied.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 check(await denied.locator('[data-storage]').textContent().then(t=>t.includes('Работаем в памяти')),'storage-disabled warning');
 await denied.evaluate(()=>{const el=document.querySelector('#control-accent-value');el.value='#992244';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await denied.waitForFunction(()=>getComputedStyle(document.querySelector('[data-frame]').contentDocument.querySelector('.cafe')).backgroundColor==='rgb(153, 34, 68)');
 check(errors.length===0,'no runtime errors with unavailable storage');
 await denied.close();
 return {passed:checks.length,checks};
}

