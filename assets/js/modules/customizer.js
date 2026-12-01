import { registry, groups, fonts } from './customizer-registry.js';
import { notify } from './notify.js';

const STORAGE_KEY = 'desert-sea-customizer-v1';
const VERSION = 1;
const MAX_FILE_SIZE = 150000;
const clone = value => JSON.parse(JSON.stringify(value));
const equal = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

function createElement(tag, attributes = {}, text = '') {
 const element = document.createElement(tag);
 for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
 if (text) element.textContent = text;
 return element;
}
function normalizeColor(value) {
 if (/^#[\da-f]{6}$/i.test(value)) return value.toLowerCase();
 if (/^#[\da-f]{3}$/i.test(value)) return '#' + [...value.slice(1)].map(c => c + c).join('').toLowerCase();
 const channels = value.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
 if (!channels) throw new Error('Цвет должен быть в формате #RRGGBB.');
 return '#' + channels.slice(1,4).map(c => Number(c).toString(16).padStart(2,'0')).join('');
}
function validateValue(parameter, value) {
 if (parameter.type === 'color') {
  if (typeof value !== 'string' || !/^#([\da-f]{3}|[\da-f]{6})$/i.test(value)) throw new Error('Введите HEX: #RRGGBB или #RGB.');
  return normalizeColor(value);
 }
 if (parameter.type === 'select') {
  const option = parameter.options.find(([v]) => v === value);
  if (!option) throw new Error('Выберите доступное значение.');
  return option[0];
 }
 if (typeof value !== 'number' || !Number.isFinite(value) || value < parameter.min || value > parameter.max) throw new Error(`Допустимо от ${parameter.min} до ${parameter.max} ${parameter.unit}.`);
 const steps = (value - parameter.min) / parameter.step;
 if (Math.abs(steps - Math.round(steps)) > 0.00001) throw new Error(`Используйте шаг ${parameter.step} ${parameter.unit}.`);
 return Number(value.toFixed(5));
}
function validateOverrides(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Поле overrides должно быть объектом.');
 const result = {};
 for (const [id, input] of Object.entries(value)) {
  const parameter = registry.find(p => p.id === id);
  if (!parameter) throw new Error(`Неизвестный параметр: ${id.slice(0,80)}.`);
  try { result[id] = validateValue(parameter, input); }
  catch (error) { throw new Error(`${parameter.label}: ${error.message}`); }
 }
 return result;
}
function validateDocument(value) {
 if (!value || typeof value !== 'object' || value.version !== VERSION) throw new Error('Поддерживается только версия схемы 1.');
 if (typeof value.name !== 'string' || !value.name.trim() || value.name.length > 80) throw new Error('Название должно содержать от 1 до 80 символов.');
 return {version: VERSION, name: value.name.trim(), overrides: validateOverrides(value.overrides)};
}
function serializeValue(parameter, value) {
 return String(value) + (parameter.type === 'number' && parameter.unit !== '×' ? parameter.unit : '');
}
function calculateContrast(a, b) {
 const luminance = hex => {
  const c = hex.slice(1).match(/../g).map(n => parseInt(n,16) / 255).map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
  return c[0]*0.2126 + c[1]*0.7152 + c[2]*0.0722;
 };
 const l1 = luminance(a), l2 = luminance(b);
 return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
}

export function initCustomizer() {
 const root = document.querySelector('[data-customizer]');
 if (!root) return;
 const query = name => root.querySelector(`[data-${name}]`);
 const frame = query('frame'), panel = query('panel'), controls = query('controls');
 const storageStatus = query('storage'), nameField = query('variant-name'), variantSelect = query('variants');
 const viewport = query('viewport'), toolbar = query('toolbar'), preview = query('preview');
 const openButton = root.querySelector('[data-action="open"]');
 openButton.disabled=false;
 root.querySelector('[data-action="close"]').disabled=false;
 const mobile = matchMedia('(max-width: 55rem)');
 const buttons = action => root.querySelector(`[data-action="${action}"]`);
 const ui = {viewport:'auto', panel:!mobile.matches, groups:{}, scroll:{x:0,y:0}};
 const state = {overrides:{}, variants:[], selected:'', original:false, name:'Мой вариант', deleted:null};
 const baseline = {}, literal = {}, fields = new Map();
 let runtimeRule, viewportRule, frameRoot, ready = false, scheduled = false, storageAvailable = true;
 let initializing = false;
 let undo = [], redo = [], transaction = null, saveTimer;
 const rememberScroll = () => {
  if (ready) ui.scroll = {x:frame.contentWindow.scrollX,y:frame.contentWindow.scrollY};
 };
 const restoreScroll = () => { if (ready) frame.contentWindow.scrollTo({left:ui.scroll.x, top:ui.scroll.y, behavior:'instant'}); };

 function reportStorageError(error) {
  storageAvailable = false;
  storageStatus.classList.add('is-error');
  storageStatus.textContent = 'Хранилище недоступно. Работаем в памяти; скачайте JSON перед закрытием.';
  notify('Настройки не сохраняются в браузере. Используйте экспорт JSON.');
  console.warn('Customizer: localStorage недоступен.', error.name);
 }
 function save() {
  if (!storageAvailable || !ready) return;
  try {
   localStorage.setItem(STORAGE_KEY, JSON.stringify({version:VERSION, overrides:state.overrides, variants:state.variants, selected:state.selected, name:nameField.value.trim() || state.name, ui}));
   storageStatus.classList.remove('is-error');
   if (storageStatus.textContent !== 'Автосохранение включено · только в этом браузере') storageStatus.textContent = 'Автосохранение включено · только в этом браузере';
  } catch (error) { reportStorageError(error); }
 }
 function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save,250); }
 function restore() {
  let saved;
  try { saved = localStorage.getItem(STORAGE_KEY); }
  catch (error) { reportStorageError(error); return; }
  if (!saved) return;
  try {
   const data = JSON.parse(saved);
   const current = validateDocument({version:data.version,name:data.name,overrides:data.overrides});
   const variants = Array.isArray(data.variants) ? data.variants.map(v => {
    const validated = validateDocument(v);
    if (typeof v.id !== 'string' || v.id.length > 100) throw new Error('Некорректный идентификатор варианта.');
    return {...validated,id:v.id};
   }) : [];
   if (new Set(variants.map(v=>v.id)).size !== variants.length) throw new Error('Повторяющиеся идентификаторы вариантов.');
   validateFontWeights(current.overrides);
   for (const variant of variants) validateFontWeights(variant.overrides);
   state.overrides = current.overrides; state.name = current.name; state.variants = variants;
   state.selected = variants.some(v=>v.id===data.selected) ? data.selected : '';
   if (data.ui && typeof data.ui === 'object') {
    if (['auto','320','390','768','1147','1440'].includes(data.ui.viewport)) ui.viewport = data.ui.viewport;
    if (typeof data.ui.panel === 'boolean') ui.panel = data.ui.panel;
    if (data.ui.groups && typeof data.ui.groups === 'object') for (const [id,open] of Object.entries(data.ui.groups)) if (typeof open === 'boolean') ui.groups[id] = open;
    if (data.ui.scroll && ['x','y'].every(k=>Number.isFinite(data.ui.scroll[k]) && data.ui.scroll[k]>=0)) ui.scroll = data.ui.scroll;
   }
   nameField.value = state.name;
  } catch (error) {
   notify('Сохранённые данные повреждены: ' + error.message + ' Открыт исходный дизайн.');
   storageStatus.textContent = 'Не удалось восстановить сохранённые данные.';
  }
 }
 function getValue(parameter) {
  if (Object.hasOwn(state.overrides,parameter.id)) return state.overrides[parameter.id];
  if (ready && parameter.type === 'color') {
   const value = getComputedStyle(frameRoot).getPropertyValue(parameter.variable).trim();
   return (!value || value === 'inherit') ? normalizeColor(getComputedStyle(frameRoot.ownerDocument.body).color) : normalizeColor(value);
  }
  return baseline[parameter.id];
 }
 function getFamily(role, values = state.overrides) {
  const value = values[role+'-font'] ?? baseline[role+'-font'];
  const family=fonts.find(f=>f.value===value) || fonts[role==='heading'?0:1];
  // Headings include italic emphasis; both loaded Cormorant italic faces are 500/600.
  return role==='heading' && family===fonts[0] ? {...family,weights:[500,600]} : family;
 }
 function validateFontWeights(values) {
  for (const [id,role] of [['heading-weight','heading'],['body-weight','body'],['button-weight','body'],['nav-weight','body'],['caption-weight','body']]) {
   if (Object.hasOwn(values,id) && !getFamily(role,values).weights.includes(values[id])) throw new Error('Насыщенность недоступна для выбранного семейства: '+id+'.');
  }
 }
 function reconcileWeights() {
  for (const [id,role] of [['heading-weight','heading'],['body-weight','body'],['button-weight','body'],['nav-weight','body'],['caption-weight','body']]) {
   const allowed = getFamily(role).weights;
   const value = state.overrides[id] ?? baseline[id];
   if (!allowed.includes(value)) state.overrides[id] = allowed.reduce((a,b)=>Math.abs(b-value)<Math.abs(a-value)?b:a);
  }
 }
 function beginTransaction() { if (!transaction) transaction = clone(state.overrides); }
 function commitTransaction() {
  if (transaction && !equal(transaction,state.overrides)) { undo.push(transaction); if (undo.length>100) undo.shift(); redo=[]; }
  transaction = null;
  updateHistory();
 }
 function updateHistory() {
  buttons('undo').disabled = !undo.length && (!transaction || equal(transaction,state.overrides));
  buttons('redo').disabled = !redo.length;
 }
 function replaceOverrides(values) {
  commitTransaction();
  beginTransaction(); state.original=false; state.overrides=clone(values); reconcileWeights(); commitTransaction(); scheduleApply();
 }
 function updateControls() {
  for (const parameter of registry) {
   const field = fields.get(parameter.id), value = getValue(parameter);
   const changed = Object.hasOwn(state.overrides,parameter.id);
   field.container.classList.toggle('is-changed',changed);
   field.marker.textContent = changed ? 'Изменён' : '';
   field.reset.disabled = !changed;
   for (const input of field.inputs) {
    // Preserve partial typing and focus while refreshing linked values elsewhere.
    if (document.activeElement !== input) input.value = value;
   }
   if (parameter.id.endsWith('-weight')) {
    const role = parameter.id === 'heading-weight' ? 'heading' : 'body';
    const allowed = getFamily(role).weights;
    for (const option of field.inputs[0].options) option.hidden = !allowed.includes(Number(option.value));
   }
  }
  const count = Object.keys(state.overrides).length;
  query('count').textContent = `${count} изм. · ${state.original?'оригинал':'эксперимент'}`;
  for (const [id] of groups) {
   const n = registry.filter(p=>p.group===id && Object.hasOwn(state.overrides,p.id)).length;
   controls.querySelector(`[data-group-count="${id}"]`).textContent = n ? String(n) : '';
  }
  buttons('original').setAttribute('aria-pressed',String(state.original));
  buttons('original').textContent = state.original ? 'К эксперименту' : 'Оригинал';
  updateHistory();
 }
 function updateContrast() {
  const styles = getComputedStyle(frameRoot);
  const color = variable => normalizeColor(styles.getPropertyValue('--'+variable).trim());
  const pairs = [
   ['Основной текст / страница','ink','paper'],['Вторичный текст / страница','ink-muted','paper'],
   ['Текст / посуда','ink','homeware-bg'],['Текст / меню','paper','cafe-bg'],['Текст / контакты','paper','contacts-bg'],
   ['Панель меню','ink','menu-panel-bg'],['Кнопка','button-primary-color','button-primary-bg'],
   ['Кнопка при наведении','button-primary-hover-color','button-primary-hover-bg'],
   ['Светлая кнопка','button-light-color','button-light-bg'],['Светлая кнопка при наведении','button-light-hover-color','button-light-hover-bg']
  ];
  const list = query('contrast'); list.replaceChildren();
  for (const [label,text,bg] of pairs) {
   const ratio = calculateContrast(color(text),color(bg));
   const item = createElement('p',{class:'tweaker__contrast'+(ratio<4.5?' is-warning':'')},`${label}: ${ratio.toFixed(2)}:1 · ${ratio>=4.5?'AA':ratio>=3?'только крупный текст':'ниже AA'}`);
   list.append(item);
  }
 }
 function apply() {
  scheduled=false;
  if (!runtimeRule) return;
  rememberScroll();
  const target = state.original ? {} : state.overrides;
  // Remove only properties that previously belonged to this tool.
  for (const property of [...runtimeRule.style]) {
   const parameter = registry.find(p=>p.variable===property);
   if (parameter && !Object.hasOwn(target,parameter.id)) runtimeRule.style.removeProperty(property);
  }
  for (const [id,value] of Object.entries(target)) {
   const parameter=registry.find(p=>p.id===id);
   const serialized=serializeValue(parameter,value);
   if (runtimeRule.style.getPropertyValue(parameter.variable)!==serialized) runtimeRule.style.setProperty(parameter.variable,serialized);
  }
  restoreScroll(); updateControls(); updateContrast(); scheduleSave();
 }
 function scheduleApply() { if (!scheduled) { scheduled=true; requestAnimationFrame(apply); } }
 function showError(field, input, message) {
  field.error.textContent=message;
  input.setAttribute('aria-invalid','true');
 }
 function editParameter(parameter, input) {
  const field=fields.get(parameter.id);
  let value = input.value;
  if (parameter.type==='number') value=value.trim()===''?NaN:Number(value);
  if (parameter.type==='select') value=parameter.options.find(([v])=>String(v)===value)?.[0];
  try {
   value=validateValue(parameter,value);
   if (parameter.id.endsWith('-weight')) {
    const role=parameter.id==='heading-weight'?'heading':'body';
    if (!getFamily(role).weights.includes(value)) throw new Error('Это начертание недоступно для выбранного семейства.');
   }
   beginTransaction();state.original=false;
   if (value===baseline[parameter.id] && literal[parameter.id]) delete state.overrides[parameter.id];
   else state.overrides[parameter.id]=value;
   if (parameter.id.endsWith('-font')) reconcileWeights();
   field.error.textContent='';
   for(const sibling of field.inputs) { sibling.removeAttribute('aria-invalid'); if(sibling!==input) sibling.value=value; }
   scheduleApply();
  } catch(error) { showError(field,input,error.message); }
 }
 function renderControl(parameter) {
  const container=createElement('div',{class:'tweaker__control','data-parameter':parameter.id});
  const heading=createElement('div',{class:'tweaker__control-heading'});
  const id='control-'+parameter.id;
  const label=createElement('label',{for:id},parameter.label);
  const marker=createElement('span');
  const reset=createElement('button',{type:'button','aria-label':'Сбросить: '+parameter.label},'↺');
  heading.append(label,marker,reset); container.append(heading);
  const inputs=[];
  const error=createElement('p',{class:'tweaker__error',id:id+'-error',role:'alert'});
  if(parameter.type==='select') {
   const input=createElement('select',{id,'data-input':parameter.id,'aria-describedby':error.id});
   for(const [value,text] of parameter.options) input.append(createElement('option',{value:String(value)},text));
   inputs.push(input);container.append(input);
  } else {
   const row=createElement('div',{class:'tweaker__inputs'+(parameter.type==='color'?' tweaker__inputs--color':'')});
   const primary=createElement('input',{id,type:parameter.type==='color'?'color':'range','data-input':parameter.id,'aria-describedby':error.id});
   const second=createElement('input',{id:id+'-value',type:parameter.type==='color'?'text':'number','data-input':parameter.id,autocomplete:'off','aria-describedby':error.id});
   const secondLabel=createElement('label',{for:second.id,class:'tweaker__sr-only'},parameter.label+(parameter.type==='color'?' (HEX)':' (число)'));
   if(parameter.type==='number') for(const input of [primary,second]) for(const attr of ['min','max','step']) input.setAttribute(attr,String(parameter[attr]));
   if(parameter.type==='color') { second.maxLength=7;second.spellcheck=false; }
   row.append(primary,secondLabel,second);
   if(parameter.type==='number') row.append(createElement('span',{class:'tweaker__unit'},parameter.unit||'—'));
   inputs.push(primary,second);container.append(row);
  }
  container.append(error);fields.set(parameter.id,{container,inputs,error,marker,reset});
  for(const input of inputs) {
   input.value=baseline[parameter.id];
   input.addEventListener('input',()=>editParameter(parameter,input));
   input.addEventListener('change',()=>commitTransaction());
   input.addEventListener('blur',()=>commitTransaction());
  }
  reset.addEventListener('click',()=>{
   const next={...state.overrides};delete next[parameter.id];replaceOverrides(next);
   for(const input of inputs) input.removeAttribute('aria-invalid');error.textContent='';
  });
  return container;
 }
 function renderControls() {
  controls.replaceChildren();
  for(const [id,label,hint] of groups) {
   const group=createElement('details',{class:'tweaker__group','data-group':id});
   group.open=ui.groups[id]??id==='colors';
   const summary=createElement('summary',{'aria-expanded':String(group.open)},label);
   summary.append(createElement('span',{'data-group-count':id}));
   const body=createElement('div',{class:'tweaker__group-body'});
   const reset=createElement('button',{type:'button'},'Сбросить группу');
   reset.addEventListener('click',()=>{
    const next={...state.overrides};for(const p of registry.filter(p=>p.group===id)) delete next[p.id];replaceOverrides(next);
    for(const p of registry.filter(p=>p.group===id)) { const field=fields.get(p.id);field.error.textContent='';for(const input of field.inputs)input.removeAttribute('aria-invalid'); }
   });
   body.append(createElement('p',{class:'tweaker__hint'},hint),reset);
   for(const parameter of registry.filter(p=>p.group===id)) body.append(renderControl(parameter));
   group.append(summary,body);controls.append(group);
   group.addEventListener('toggle',()=>{summary.setAttribute('aria-expanded',String(group.open));ui.groups[id]=group.open;scheduleSave();});
  }
 }
 function updateVariants() {
  variantSelect.replaceChildren(createElement('option',{value:''},'Выберите вариант'));
  for(const variant of state.variants) variantSelect.append(createElement('option',{value:variant.id},variant.name));
  variantSelect.value=state.selected;
  buttons('delete-variant').disabled=!state.selected;
  buttons('rename-variant').disabled=!state.selected;
 }
 function variantName() {
  const value=nameField.value.trim();
  if(!value || value.length>80) {nameField.setAttribute('aria-invalid','true');notify('Введите название варианта: от 1 до 80 символов.');nameField.focus();return null;}
  nameField.removeAttribute('aria-invalid');return value;
 }
 function exportCss() {
  const declarations=registry.filter(p=>Object.hasOwn(state.overrides,p.id)).map(p=>`  ${p.variable}: ${serializeValue(p,state.overrides[p.id])};`);
  return '/* DESERT & SEA — подключить после styles.css. Адаптивные выражения остаются в исходной таблице. */\n:root {\n'+declarations.join('\n')+'\n}\n';
 }
 function download(content,type,extension) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=createElement('a',{href:url,download:'desert-sea-design.'+extension});
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  notify('Файл '+extension.toUpperCase()+' подготовлен. Исходники лендинга не изменены.');
 }
 function applyPanel(value,focus=false) {
  rememberScroll();ui.panel=value;panel.hidden=!value;
  openButton.setAttribute('aria-expanded',String(value));
  const modal=value && mobile.matches;
  if(modal) {panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');}
  else {panel.removeAttribute('role');panel.removeAttribute('aria-modal');}
  toolbar.inert=modal;preview.inert=modal;
  if(focus && value) buttons('close').focus();
  if(focus && !value) openButton.focus();
  requestAnimationFrame(restoreScroll);scheduleSave();
 }
 function applyViewport() {
  rememberScroll();ui.viewport=viewport.value;
  viewportRule.style.setProperty('width',ui.viewport==='auto'?'100%':ui.viewport+'px');
  query('preview-label').textContent=ui.viewport==='auto'?'По ширине области':ui.viewport+' × viewport';
  requestAnimationFrame(restoreScroll);scheduleSave();
 }
 async function loadFrame() {
  if (ready || initializing) return;
  initializing = true;
  try {
   const doc=frame.contentDocument;
   if(!doc || !doc.querySelector('.hero')) throw new Error('Предпросмотр должен открывать настоящий index.html с того же адреса.');
   ready=false;frameRoot=doc.documentElement;
   const styles=getComputedStyle(frameRoot);
   // Baseline is read before any saved settings or runtime stylesheet is applied.
   for(const parameter of registry) {
    let value=styles.getPropertyValue(parameter.variable).trim();
    if(parameter.type==='color') value=(!value || value==='inherit')?normalizeColor(getComputedStyle(doc.body).color):normalizeColor(value);
    else if(parameter.type==='number') value=parseFloat(value);
    else if(parameter.options.some(([v])=>typeof v==='number')) value=Number(value);
    else if(parameter.id.endsWith('-font')) value=fonts.find(f=>f.value.replaceAll('"','')===value.replaceAll('"',''))?.value||value;
    baseline[parameter.id]=value;
    parameter.initial=value;
    if(parameter.type==='number' && !Number.isFinite(value)) throw new Error('Не найден исходный токен '+parameter.variable);
   }
   // Keep the authored expression to distinguish semantic aliases from literals.
   const tokenSheet=[...doc.styleSheets].find(s=>s.href?.endsWith('styles.css'));
   const varsSheet=[...tokenSheet.cssRules].find(r=>r.styleSheet)?.styleSheet;
   const rootRule=[...varsSheet.cssRules].find(r=>r.selectorText===':root');
   for(const p of registry) literal[p.id]=!rootRule.style.getPropertyValue(p.variable).includes('var(') && p.id!=='link';
   const link=doc.createElement('link');link.rel='stylesheet';link.href='assets/css/customizer-runtime.css';
   const loaded=new Promise((resolve,reject)=>{link.addEventListener('load',resolve,{once:true});link.addEventListener('error',()=>reject(new Error('Не загрузилась таблица предпросмотра.')),{once:true});});
   doc.head.append(link);await loaded;
   runtimeRule=link.sheet.cssRules[0];
   link.sheet.cssRules[1].style.setProperty('scroll-behavior','auto');
   link.sheet.cssRules[1].style.setProperty('overflow-anchor','none');
   const mainSheet=[...document.styleSheets].find(s=>s.href?.endsWith('/assets/css/main.css'));
   const widthImport=[...mainSheet.cssRules].find(r=>r.href?.endsWith('customizer-viewport.css'));
   viewportRule=widthImport.styleSheet.cssRules[0];
   restore();renderControls();updateVariants();
   ready=true;viewport.value=ui.viewport;
   for(const button of root.querySelectorAll('[data-action],[data-section]')) button.disabled=false;
   updateVariants();updateHistory();
   for(const detail of root.querySelectorAll('[data-static-group]')) detail.open=ui.groups[detail.dataset.staticGroup]??detail.open;
   // Persisted numeric scroll is restored after fonts have settled.
   const savedScroll={...ui.scroll};applyViewport();applyPanel(ui.panel,mobile.matches && ui.panel);
   apply();await doc.fonts.ready;ui.scroll=savedScroll;restoreScroll();
   frame.contentWindow.addEventListener('scroll',()=>{rememberScroll();scheduleSave();},{passive:true});
   frame.contentWindow.addEventListener('pagehide',save);
   save();
  } catch(error) {storageStatus.textContent=error.message+' Откройте Customizer через локальный HTTP-сервер.';storageStatus.classList.add('is-error');notify(storageStatus.textContent);console.error(error);}
  finally { initializing = false; }
 }

 root.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(!action || (!ready && !['open','close'].includes(action))) return;
  if(action==='open') applyPanel(!ui.panel,true);
  if(action==='close') applyPanel(false,true);
  if(action==='undo') {commitTransaction();if(undo.length){redo.push(clone(state.overrides));state.overrides=undo.pop();scheduleApply();}}
  if(action==='redo') {commitTransaction();if(redo.length){undo.push(clone(state.overrides));state.overrides=redo.pop();scheduleApply();}}
  if(action==='reset-all') {
   replaceOverrides({});
   for(const field of fields.values()){field.error.textContent='';for(const input of field.inputs)input.removeAttribute('aria-invalid');}
   notify('Исходный дизайн восстановлен. Действие можно отменить.');
  }
  if(action==='original') {commitTransaction();state.original=!state.original;scheduleApply();}
  if(action==='save-variant') {
   const name=variantName();if(!name)return;
   const id=globalThis.crypto?.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
   state.variants.push({version:VERSION,id,name,overrides:clone(state.overrides)});state.selected=id;updateVariants();save();notify('Вариант «'+name+'» сохранён.');
  }
  if(action==='rename-variant') {const name=variantName();if(!name)return;const variant=state.variants.find(v=>v.id===state.selected);if(variant){variant.name=name;updateVariants();save();notify('Название варианта обновлено.');}}
  if(action==='delete-variant') {
   const removed=state.variants.find(v=>v.id===state.selected);if(!removed)return;
   state.deleted=removed;state.variants=state.variants.filter(v=>v.id!==state.selected);state.selected='';buttons('restore-variant').hidden=false;updateVariants();save();notify('Вариант удалён. Его можно вернуть кнопкой под списком.');
  }
  if(action==='restore-variant' && state.deleted) {state.variants.push(state.deleted);state.selected=state.deleted.id;state.deleted=null;buttons('restore-variant').hidden=true;updateVariants();save();notify('Удалённый вариант возвращён в список.');}
  if(action==='export-json') {const name=variantName();if(name)download(JSON.stringify({version:VERSION,name,overrides:state.overrides},null,2),'application/json','json');}
  if(action==='export-css') download(exportCss(),'text/css','css');
  if(action==='copy-css') {try {await navigator.clipboard.writeText(exportCss());notify('CSS скопирован.');}catch(error){notify('Не удалось скопировать CSS. Используйте «Скачать CSS».');}}
 });
 viewport.addEventListener('change',()=>{if(ready)applyViewport();});
 query('sections').addEventListener('click',event=>{
  const id=event.target.closest('[data-section]')?.dataset.section;
  if(ready && id)frame.contentDocument.getElementById(id)?.scrollIntoView({behavior:'instant',block:'start'});
 });
 nameField.addEventListener('input',()=>{nameField.removeAttribute('aria-invalid');scheduleSave();});
 variantSelect.addEventListener('change',()=>{
  const variant=state.variants.find(v=>v.id===variantSelect.value);state.selected=variant?.id||'';
  if(variant){nameField.value=variant.name;replaceOverrides(variant.overrides);state.original=false;}
  updateVariants();save();
 });
 query('import').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file || !ready)return;
  const errorField=query('import-error');errorField.textContent='';event.target.removeAttribute('aria-invalid');
  try {
   if(file.size>MAX_FILE_SIZE)throw new Error('Файл слишком большой. Максимум 150 КБ.');
   const imported=validateDocument(JSON.parse(await file.text()));validateFontWeights(imported.overrides);
   replaceOverrides(imported.overrides);nameField.value=imported.name;state.selected='';state.original=false;updateVariants();save();notify('Вариант импортирован. Предыдущие настройки доступны через «Отменить».');
  } catch(error) {errorField.textContent='Импорт не выполнен: '+(error instanceof SyntaxError?'повреждён JSON.':error.message)+' Текущий вариант сохранён.';event.target.setAttribute('aria-invalid','true');}
  finally {event.target.value='';}
 });
 for(const detail of root.querySelectorAll('details')) {
  detail.addEventListener('toggle',()=>{detail.querySelector('summary').setAttribute('aria-expanded',String(detail.open));if(detail.dataset.staticGroup){ui.groups[detail.dataset.staticGroup]=detail.open;scheduleSave();}});
 }
 document.addEventListener('keydown',event=>{
  if(!mobile.matches || !ui.panel)return;
  if(event.key==='Escape'){event.preventDefault();applyPanel(false,true);}
  if(event.key==='Tab') {
   const focusable=[...panel.querySelectorAll('button:not(:disabled), input, select, summary')].filter(el=>el.getClientRects().length && !el.hidden);
   const first=focusable[0],last=focusable.at(-1);
   if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
  }
 });
 mobile.addEventListener('change',()=>applyPanel(ui.panel,ui.panel && mobile.matches));
 window.addEventListener('pagehide',save);
 frame.addEventListener('load',loadFrame);
 // The parser may finish the iframe before the module begins.
 if(frame.contentDocument?.readyState==='complete' && frame.contentDocument.querySelector('.hero')) loadFrame();
}

