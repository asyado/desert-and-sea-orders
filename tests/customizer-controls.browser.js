async page => {
 await page.bringToFront();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8765/customizer.html');
 await page.waitForFunction(()=>document.querySelectorAll('[data-parameter]').length>90);
 return await page.evaluate(async()=>{
  const frame=document.querySelector('[data-frame]');const doc=frame.contentDocument;
  const {registry}=await import('/assets/js/modules/customizer-registry.js');
  const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const properties=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','paddingTop','paddingRight','paddingBottom','paddingLeft','marginTop','marginBottom','borderTopWidth','borderTopColor','borderBottomWidth','borderBottomColor','borderRadius','width','height','gap','gridTemplateColumns','objectFit','objectPosition','aspectRatio','boxShadow','opacity','maxWidth','transform'];
  const snapshot=()=>JSON.stringify([...doc.querySelectorAll('body,body *')].map(el=>{const s=getComputedStyle(el);return properties.map(k=>s[k]);}).concat([getComputedStyle(doc.querySelector('.hero'),'::before').backgroundImage,getComputedStyle(doc.querySelector('.hero'),'::before').backgroundSize]));
  const hoverOnly=[];
  document.querySelector('[data-viewport]').value='1440';document.querySelector('[data-viewport]').dispatchEvent(new Event('change'));
  document.querySelector('[data-action="reset-all"]').click();await wait();
  const baseline=snapshot();const failures=[];let tested=0;
  for(const p of registry){
   if(p.id.includes('hover')){hoverOnly.push(p.id);continue;}
   const inputs=[...document.querySelectorAll('[data-input="'+p.id+'"]')];const input=inputs.at(-1);
   let value;
   if(p.type==='number'){value=Number(input.value)<p.max?p.max:p.min;}
   else if(p.type==='color'){value=input.value==='#dd55aa'?'#55aadd':'#dd55aa';}
   else {value=[...input.options].find(o=>!o.hidden && o.value!==input.value)?.value;}
   input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));await wait();
   const error=document.getElementById('control-'+p.id+'-error').textContent;
   if(error || snapshot()===baseline)failures.push({id:p.id,error,reason:error?'validation':'no rendered CSS change'});
   tested++;
   document.querySelector('[data-action="reset-all"]').click();await wait();
  }
  if(failures.length)throw new Error(JSON.stringify(failures));
  return {tested,failures,hoverOnly,inlineStyles:doc.querySelectorAll('[style]').length};
 });
}

