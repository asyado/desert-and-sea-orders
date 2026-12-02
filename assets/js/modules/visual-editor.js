export function initVisualEditor() {
 const root=document.querySelector('[data-visual-editor]');
 if(!root)return;
 const state=JSON.parse(root.querySelector('[data-visual-state]').value);
 const fields=Array.from(document.querySelectorAll('[data-visual-key]'));
 const original=new Map(fields.map(el=>[el.dataset.visualKey,el.innerText]));
 const save=root.querySelector('[data-visual-save]'), reset=root.querySelector('[data-visual-reset]'), status=root.querySelector('[data-visual-status]'), preview=root.querySelector('[data-visual-preview]'), dialog=root.querySelector('dialog');
 let busy=false, leaving=false, exit=false;
 const values=()=>Object.fromEntries(fields.filter(el=>el.innerText!==original.get(el.dataset.visualKey)).map(el=>[el.dataset.visualKey,el.innerText]));
 const dirty=()=>Object.keys(values()).length>0;
 const update=()=>{save.disabled=reset.disabled=busy||!dirty();status.textContent=dirty()?'Есть несохранённые изменения':'Изменений нет';};
 document.body.classList.add('is-visual-editing');
 fields.forEach(el=>{
  el.contentEditable='true';
  el.setAttribute('aria-label','Редактировать текст: '+el.innerText.slice(0,60));
  el.addEventListener('input',update);
  el.addEventListener('paste',event=>{
   event.preventDefault();const text=event.clipboardData.getData('text/plain');
   const selection=getSelection();if(!selection.rangeCount)return;
   const range=selection.getRangeAt(0);range.deleteContents();const node=document.createTextNode(text);range.insertNode(node);range.setStartAfter(node);range.collapse(true);selection.removeAllRanges();selection.addRange(range);update();
  });
  el.addEventListener('drop',event=>event.preventDefault());
 });
 document.addEventListener('click',event=>{
  if(root.contains(event.target))return;
  if(event.target.closest('[data-visual-key]')&&!preview.classList.contains('is-active')){event.preventDefault();event.stopImmediatePropagation();return;}
  if(event.target.closest('a,button,input,select')){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 preview.addEventListener('click',()=>{
  const active=preview.classList.toggle('is-active');preview.setAttribute('aria-pressed',String(active));
  document.body.classList.toggle('is-visual-editing',!active);
  fields.forEach(el=>{el.contentEditable=String(!active&&!busy);el.tabIndex=active?-1:0;});
 });
 const restore=()=>{fields.forEach(el=>el.textContent=original.get(el.dataset.visualKey));update();};
 reset.addEventListener('click',()=>{exit=false;dialog.showModal();});
 root.querySelector('[data-visual-exit]').addEventListener('click',event=>{if(dirty()){event.preventDefault();exit=true;dialog.showModal();}});
 root.querySelector('[data-visual-stay]').addEventListener('click',()=>dialog.close());
 root.querySelector('[data-visual-discard]').addEventListener('click',()=>{restore();dialog.close();if(exit){leaving=true;location.assign(root.querySelector('[data-visual-exit]').href);}});
 window.addEventListener('beforeunload',event=>{if(!leaving&&(dirty()||busy)){event.preventDefault();event.returnValue='';}});
 save.addEventListener('click',async()=>{
  if(busy||!dirty())return;
  const changes=values();busy=true;update();status.textContent='Сохраняем…';root.setAttribute('aria-busy','true');
  fields.forEach(el=>el.contentEditable='false');preview.disabled=true;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(state.url,{method:'POST',signal:controller.signal,body:new URLSearchParams({csrf:state.csrf,changes:JSON.stringify(changes),revisions:JSON.stringify(state.revisions)})});
   if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('Сервер недоступен. Текст сохранён на экране; повторите попытку.');
   const result=await response.json();if(!response.ok||!result.success)throw new Error(result.errors?.editor||result.errors?.order||'Сохранение не выполнено.');
   state.revisions=result.data.revisions;fields.forEach(el=>original.set(el.dataset.visualKey,el.innerText));status.textContent='Изменения сохранены';
  }catch(error){status.textContent=error.name==='AbortError'?'Ответ не получен. Правки остались на экране; проверьте сайт перед повторным сохранением.':error.message;}
  finally{clearTimeout(timer);busy=false;root.removeAttribute('aria-busy');save.disabled=reset.disabled=!dirty();preview.disabled=false;fields.forEach(el=>el.contentEditable=String(!preview.classList.contains('is-active')));}
 });
}
