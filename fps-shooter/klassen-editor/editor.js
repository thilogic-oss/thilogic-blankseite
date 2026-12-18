import {weapons,weaponClasses,classForWeapon,slots,slotsForWeapon,defaults,slotIcon} from './data.js?v=8';
import {weaponSlots,CLASS_STORE as STORE,CLASS_DRAFT as DRAFT,LEGACY_STORE,LEGACY_DRAFT,newClass,validClass} from './loadout.js?v=8';
import {WeaponPreview} from './preview.js?v=8';

const $=id=>document.getElementById(id);
let classLoadout=newClass(),activeWeaponSlot='primary',pageView='overview';
let saved=[],activeSlot='optic',preview=null,toastTimer,modelReady=false,previewFailed=false;
let inspectionActive=false,aimingActive=false;
const mountElements=new Map(),connectorElements=new Map();let connectorPending=false;
let loadout=classLoadout.weapons[activeWeaponSlot];
try{
 const records=JSON.parse(localStorage.getItem(STORE)??localStorage.getItem(LEGACY_STORE)??'[]');
 if(Array.isArray(records))saved=records.map(validClass).filter(Boolean);
 const draft=validClass(JSON.parse(localStorage.getItem(DRAFT)??localStorage.getItem(LEGACY_DRAFT)??'null'));if(draft)classLoadout=draft;
 loadout=classLoadout.weapons[activeWeaponSlot];
}catch{ /* A broken/unavailable browser store does not block the editor. */ }
const currentWeapon=()=>weapons.find(w=>w.id===loadout.weapon);
const sharedPreviewPanel=document.querySelector('.preview-panel');
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function dirty(){
 $('save-state').textContent='Ungespeicherte Änderung';$('save-class').disabled=!classLoadout.name.trim();
 try{localStorage.setItem(DRAFT,JSON.stringify(classLoadout));}catch{/* Saving remains an explicit operation. */}
}
function renderOverview(){
 const list=$('weapon-slots');list.replaceChildren();
 for(const slot of weaponSlots){
  const selected=classLoadout.weapons[slot.id],w=weapons.find(w=>w.id===selected.weapon);
  const row=document.createElement('section');row.className='loadout-weapon-row';row.dataset.loadoutSlot=slot.id;row.setAttribute('aria-labelledby','loadout-row-'+slot.id);
  const heading=document.createElement('div');heading.className='loadout-row-heading';const title=document.createElement('h3');title.id='loadout-row-'+slot.id;title.textContent=slot.name;
  const view=document.createElement('button');view.type='button';view.className='loadout-preview-button';view.dataset.previewSlot=slot.id;view.textContent='Vorschau';view.setAttribute('aria-label',slot.name+' in der Vorschau ansehen');
  view.addEventListener('click',()=>{previewWeaponSlot(slot.id);if(matchMedia('(max-width:980px)').matches)$('loadout-preview-host').scrollIntoView({block:'start'});});heading.append(title,view);
  const body=document.createElement('div');body.className='loadout-row-body';
  const button=document.createElement('button');button.type='button';button.className='weapon-slot-card';button.dataset.weaponSlot=slot.id;button.setAttribute('aria-label',slot.name+' auswählen und bearbeiten');
  const image=document.createElement('img');image.src=w.image;image.width=960;image.height=540;image.alt=w.name+' – '+slot.name;
  const details=document.createElement('span');details.className='weapon-slot-details';const category=document.createElement('span');category.className='eyebrow';category.textContent=w.category;const name=document.createElement('strong');name.textContent=w.name;const equipment=document.createElement('span');equipment.className='weapon-slot-equipment';equipment.textContent=selected.attachments.optic==='rdo01'?'RDO-01 Rotpunkt':'Standardausstattung';details.append(category,name,equipment);
  const action=document.createElement('span');action.className='loadout-choose-weapon';action.textContent='Waffe wählen';details.append(action);
  button.append(image,details);button.addEventListener('click',()=>openWeaponSlot(slot.id));
  const fields=document.createElement('div');fields.className='loadout-attachments';fields.setAttribute('aria-label',slot.name+' – Aufsätze');
  for(const field of slotsForWeapon(w.id)){
   const tile=document.createElement('button');tile.type='button';tile.className='loadout-attachment';tile.dataset.loadoutAttachment=field.id;tile.dataset.slotOwner=slot.id;tile.setAttribute('aria-label',field.name+' der '+slot.name+' ändern');
   tile.classList.toggle('attachment-equipped',selected.attachments[field.id]!=='standard');tile.title=field.name+': '+(selected.attachments[field.id]==='rdo01'?'RDO-01 Rotpunkt':w.standard[field.id]);tile.innerHTML=slotIcon(field.id);
   const label=document.createElement('span');label.textContent=field.name;tile.append(label);tile.addEventListener('click',()=>openWeaponSlot(slot.id,field.id));fields.append(tile);
  }
  body.append(button,fields);row.append(heading,body);row.addEventListener('pointerenter',()=>previewWeaponSlot(slot.id));row.addEventListener('focusin',()=>previewWeaponSlot(slot.id));list.append(row);
 }
 updateOverviewSelection();
}
function updateOverviewSelection(){
 for(const row of document.querySelectorAll('[data-loadout-slot]'))row.classList.toggle('loadout-row-selected',row.dataset.loadoutSlot===activeWeaponSlot);
 for(const button of document.querySelectorAll('[data-preview-slot]'))button.setAttribute('aria-pressed',String(button.dataset.previewSlot===activeWeaponSlot));
}
function placePreview(){
 const overview=pageView==='overview',host=overview?$('loadout-preview-host'):$('workspace');
 if(sharedPreviewPanel.parentElement!==host)host.append(sharedPreviewPanel);
 sharedPreviewPanel.classList.toggle('loadout-display',overview);preview?.setOverviewMode(overview);updateCaption();updateViewUi();
}
function syncOverviewPreview(){
 ensurePreview();preview?.setOverviewMode(true);syncSelectedPreview();
}
function syncSelectedPreview(){
 ensurePreview();
 if(preview?.weapon?.id===loadout.weapon&&JSON.stringify(preview.equipment)===JSON.stringify(loadout.attachments)&&!previewFailed){
  if(preview.model){modelReady=true;preview.fit();}updateViewUi();return;
 }
 beginLoad();
}
function previewWeaponSlot(id){
 if(pageView!=='overview'||id===activeWeaponSlot||!weaponSlots.some(s=>s.id===id))return;
 if(preview?.aiming)preview.toggleAim();if(preview?.inspecting)preview.setInspecting(false);
 activeWeaponSlot=id;loadout=classLoadout.weapons[id];activeSlot='optic';updateOverviewSelection();renderMounts();updateCaption();renderCatalog();syncOverviewPreview();
}
function showOverview(focus=true){
 if(preview?.aiming)preview.toggleAim();if(preview?.inspecting)preview.setInspecting(false);
 pageView='overview';$('weapon-editor').hidden=true;$('loadout-overview').hidden=false;$('editor-location').textContent='Ausrüstung';document.querySelector('.skip-link').href='#loadout-overview';
 renderOverview();placePreview();syncOverviewPreview();if(focus)document.querySelector(`[data-weapon-slot="${activeWeaponSlot}"]`)?.focus({preventScroll:true});
}
function openWeaponSlot(id,fieldId=null){
 const slot=weaponSlots.find(s=>s.id===id);if(!slot)return;
 if(preview?.aiming)preview.toggleAim();if(preview?.inspecting)preview.setInspecting(false);
 activeWeaponSlot=id;loadout=classLoadout.weapons[id];activeSlot=slotsForWeapon(loadout.weapon).some(s=>s.id===fieldId)?fieldId:'optic';pageView='weapon';
 $('loadout-overview').hidden=true;$('weapon-editor').hidden=false;$('weapon-edit-title').textContent=slot.name+' auswählen';$('editor-location').textContent=slot.name;document.querySelector('.skip-link').href='#workspace';
 renderAll();placePreview();ensurePreview();preview?.setOverviewMode(false);syncSelectedPreview();if(fieldId)$('mount-'+activeSlot).focus({preventScroll:true});else $('weapon-edit-title').focus({preventScroll:true});
}
function renderWeapons(){
 const list=$('weapon-list');list.replaceChildren();
 const group=classForWeapon(loadout.weapon),members=weapons.filter(w=>group.weapons.includes(w.id));
 $('weapon-count').textContent=members.length===1?'1 Waffe':`${members.length} Waffen`;
 $('library-class-label').textContent=group.name;
 $('weapon-class-panel').setAttribute('aria-labelledby','class-tab-'+group.id);
 for(const w of members){
  const b=document.createElement('button');b.type='button';b.className='weapon-card';b.dataset.weapon=w.id;b.setAttribute('aria-pressed',String(w.id===loadout.weapon));b.setAttribute('aria-label',`${w.name}, ${w.category}`);
  const img=document.createElement('img');img.src=w.image;img.alt='';img.width=180;img.height=80;
  const title=document.createElement('strong');title.textContent=w.name;const short=document.createElement('span');short.className='weapon-short';short.textContent=w.short;
  const sub=document.createElement('small');sub.textContent=w.category;b.append(img,title,short,sub);
  b.addEventListener('click',()=>selectWeapon(w.id));list.append(b);
 }
}
function renderClasses(){
 const selected=classForWeapon(loadout.weapon).id,list=$('class-tabs');list.replaceChildren();
 for(const group of weaponClasses){
  const b=document.createElement('button');b.type='button';b.className='class-tab';b.id='class-tab-'+group.id;b.dataset.class=group.id;b.setAttribute('role','tab');b.setAttribute('aria-controls','weapon-class-panel');b.setAttribute('aria-selected',String(group.id===selected));b.tabIndex=group.id===selected?0:-1;
  const name=document.createElement('span');name.textContent=group.name;const count=document.createElement('small');count.textContent=String(group.weapons.length).padStart(2,'0');b.append(name,count);
  b.addEventListener('click',()=>selectWeapon(group.weapons[0]));
  b.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
   const i=weaponClasses.findIndex(c=>c.id===group.id),next=e.key==='Home'?0:e.key==='End'?weaponClasses.length-1:(i+(e.key==='ArrowRight'?1:-1)+weaponClasses.length)%weaponClasses.length;
   const target=weaponClasses[next];selectWeapon(target.weapons[0]);document.querySelector(`[data-class="${target.id}"]`).focus();
  });list.append(b);
 }
}
function optionsFor(slot){
 const weapon=currentWeapon();const options=[{id:'standard',label:weapon.standard[slot.id]}];
 if(slot.id==='optic')options.push({id:'rdo01',label:weapon.id==='m4'?'RDO-01 Rotpunkt':'RDO-01 · nur M4',disabled:weapon.id!=='m4'});
 else options.push({id:'planned',label:slot.planned+' · geplant',disabled:true});
 return options;
}
function buildMounts(){
 for(const slot of slots){
  const card=document.createElement('div');card.className='mount-label';card.dataset.mount=slot.id;
  const label=document.createElement('label');label.htmlFor='mount-'+slot.id;label.innerHTML=slotIcon(slot.id);const name=document.createElement('span');name.textContent=slot.name;label.append(name);
  const select=document.createElement('select');select.id='mount-'+slot.id;select.dataset.slot=slot.id;select.setAttribute('aria-label',slot.name+' ändern');
  card.append(label,select);$('equipment-list').append(card);mountElements.set(slot.id,{card,select});
  const line=document.createElementNS('http://www.w3.org/2000/svg','path');line.classList.add('mount-line');line.dataset.connector=slot.id;line.setAttribute('fill','none');line.style.display='none';$('mount-connectors').append(line);connectorElements.set(slot.id,line);
  select.addEventListener('focus',()=>{activeSlot=slot.id;updateActiveMount();});
  select.addEventListener('change',()=>{
   if(!optionsFor(slot).some(o=>o.id===select.value&&!o.disabled))return;
   activeSlot=slot.id;loadout.attachments[slot.id]=select.value;renderMounts();updateCaption();preview?.configure(loadout.attachments);renderOverview();dirty();
  });
 }
}
function renderMounts(){
 const weapon=currentWeapon(),visibleSlots=slotsForWeapon(weapon.id),visibleIds=new Set(visibleSlots.map(s=>s.id));
 if(!visibleIds.has(activeSlot))activeSlot='optic';
 for(const slot of slots){
  const {card,select}=mountElements.get(slot.id),line=connectorElements.get(slot.id);
  if(!visibleIds.has(slot.id)){card.remove();line.remove();select.disabled=true;line.style.display='none';continue;}
  if(!card.isConnected)$('equipment-list').append(card);
  if(!line.isConnected)$('mount-connectors').append(line);
  select.replaceChildren();
  for(const entry of optionsFor(slot)){const option=document.createElement('option');option.value=entry.id;option.textContent=entry.label;option.disabled=!!entry.disabled;select.append(option);}
  select.value=loadout.attachments[slot.id];select.disabled=weapon.standard[slot.id]==='Nicht vorgesehen';select.title=select.selectedOptions[0]?.textContent||slot.name;
  card.classList.toggle('mount-unavailable',select.disabled);card.classList.toggle('mount-equipped',loadout.attachments[slot.id]!=='standard');
 }
 updateActiveMount();queueConnectors();
}
function updateActiveMount(){
 for(const [id,{card}] of mountElements)card.classList.toggle('mount-active',id===activeSlot);
 const slot=slots.find(s=>s.id===activeSlot);
 $('attachment-note').textContent=currentWeapon().standard[activeSlot]==='Nicht vorgesehen'?'Für diesen Bereich hat die gewählte Grundwaffe keine Aufnahme.':activeSlot==='optic'&&loadout.attachments.optic==='rdo01'?'Rotpunkt montiert: Kimme und Korn sind abgenommen.':slot.note;
 queueConnectors();
}
function queueConnectors(){if(connectorPending)return;connectorPending=true;requestAnimationFrame(()=>{connectorPending=false;updateConnectors();});}
function updateConnectors(){
 const stage=$('model-stage'),rect=stage.getBoundingClientRect(),host=$('canvas-host').getBoundingClientRect();
 $('mount-connectors').setAttribute('viewBox',`0 0 ${stage.clientWidth} ${stage.clientHeight}`);
 const targets=modelReady?preview?.projectMounts()||{}:{};
 for(const [id,line] of connectorElements){
  const target=targets[id],card=mountElements.get(id).card;
  if(!card.isConnected){line.style.display='none';continue;}
  const r=card.getBoundingClientRect();
  line.classList.toggle('mount-line-active',id===activeSlot);line.setAttribute('marker-end',id===activeSlot?'url(#mount-arrow-active)':'url(#mount-arrow)');
  if(!target?.inFrame||mountElements.get(id).select.disabled){line.style.display='none';continue;}
  const tx=target.x+host.left-rect.left,ty=target.y+host.top-rect.top,cx=r.left-rect.left+r.width/2,cy=r.top-rect.top+r.height/2,dx=tx-cx,dy=ty-cy;
  if(Math.abs(dx)<r.width/2&&Math.abs(dy)<r.height/2){line.style.display='none';continue;}
  const vertical=Math.abs(dy)/(r.height/2)>=Math.abs(dx)/(r.width/2);
  const scale=1/Math.max(Math.abs(dx)/(r.width/2),Math.abs(dy)/(r.height/2));
  const sx=cx+dx*scale,sy=cy+dy*scale,kx=vertical?sx:sx+Math.sign(dx)*18,ky=vertical?sy+Math.sign(dy)*18:sy;
  line.setAttribute('d',`M ${sx} ${sy} L ${kx} ${ky} L ${tx} ${ty}`);line.dataset.endX=String(tx);line.dataset.endY=String(ty);line.dataset.node=target.node;line.style.display='';
 }
}
function updateCaption(){
 const w=currentWeapon();$('weapon-title').textContent=w.name;$('weapon-category').textContent=((pageView==='overview'?weaponSlots.find(s=>s.id===activeWeaponSlot).name+' · ':'')+w.category).toLocaleUpperCase('de-DE');
 document.querySelector('.preview-panel').classList.toggle('pistol-class',classForWeapon(w.id).id==='pistol');
 $('weapon-config').textContent=loadout.attachments.optic==='rdo01'?'RDO-01 · ohne Kimme und Korn':'Standardausstattung';$('aim-view').hidden=!(w.id==='m4'&&loadout.attachments.optic==='rdo01');
 $('model-poster').src=w.image;$('model-poster').alt=`${w.name}-Spielmodell`;
}
function updateViewUi(){
 const panel=document.querySelector('.preview-panel');panel.classList.toggle('inspecting',inspectionActive);panel.classList.toggle('aiming',aimingActive);
 $('inspect-view').textContent=inspectionActive?(pageView==='overview'?'Zurück zur Vorschau':'Zurück zum Bearbeiten'):'3D ansehen';$('inspect-view').setAttribute('aria-pressed',String(inspectionActive));$('inspect-view').disabled=!modelReady;
 for(const id of ['reset-view','flip-view']){$(id).hidden=!inspectionActive;$(id).disabled=!inspectionActive||!modelReady;}
 $('aim-view').textContent=aimingActive?'Zurück zum Bearbeiten':'Rotpunktblick';$('aim-view').setAttribute('aria-pressed',String(aimingActive));$('aim-view').disabled=!modelReady;
 $('view-hint').textContent=inspectionActive?'Ziehen zum Drehen · Mausrad zum Zoomen · Esc zum Bearbeiten':aimingActive?'Rotpunkt als Zielreferenz · Esc zum Bearbeiten':pageView==='overview'?'Vorschau · Waffe und Aufsätze links auswählen':'Editieransicht · Aufsätze direkt über die Dropdowns wählen';
 $('canvas-host').setAttribute('aria-label',inspectionActive?'Freie 3D-Ansicht. Ziehen dreht, Mausrad zoomt. Escape kehrt zum Bearbeiten zurück.':aimingActive?'Rotpunktansicht. Escape kehrt zum Bearbeiten zurück.':'Feste Editieransicht. Zum Drehen bitte 3D ansehen wählen.');
 queueConnectors();
}
function renderCatalog(){
 const group=classForWeapon(loadout.weapon),visibleSlots=slotsForWeapon(loadout.weapon);$('catalog-list').replaceChildren();$('catalog-scope').textContent=`${group.name} · ${visibleSlots.length} Kategorien`;
 for(const s of visibleSlots){
  const el=document.createElement('article');el.className='catalog-card';el.innerHTML=slotIcon(s.id);
  const h=document.createElement('h3');h.textContent=s.name;const p=document.createElement('p');p.textContent=s.description;const status=document.createElement('span');status.textContent=s.id==='optic'?'RDO-01 für M4 vorhanden':s.planned+' · in Vorbereitung';el.append(h,p,status);$('catalog-list').append(el);
 }
}
function refreshSaved(){
 const select=$('saved-classes');select.replaceChildren();const first=document.createElement('option');first.value='';first.textContent=`Klasse laden (${saved.length})`;select.append(first);
 for(const record of saved){const o=document.createElement('option');o.value=record.id;o.textContent=record.name;select.append(o);}
 select.value=saved.some(r=>r.id===classLoadout.id)?classLoadout.id:'';
}
function renderAll(){
 $('class-name').value=classLoadout.name;renderClasses();renderWeapons();renderMounts();updateCaption();renderCatalog();refreshSaved();renderOverview();$('save-class').disabled=!classLoadout.name.trim();
}
function beginLoad(){modelReady=false;updateViewUi();$('model-poster').hidden=false;$('model-loading').hidden=false;preview?.load(currentWeapon(),loadout.attachments);}
function selectWeapon(id){
 if(id===loadout.weapon)return;
 const hadOptic=loadout.attachments.optic==='rdo01';loadout.weapon=id;loadout.attachments=defaults(id);renderAll();dirty();beginLoad();
 if(hadOptic&&id!=='m4')toast('Waffe gewechselt. Das Standardvisier ist aktiv.');
}
$('class-name').addEventListener('input',e=>{classLoadout.name=e.target.value;dirty();});
$('save-class').addEventListener('click',()=>{
 const name=classLoadout.name.trim();if(!name){$('class-name').focus();return;}
 const copy=validClass({...classLoadout,name,id:classLoadout.id||crypto.randomUUID()});
 const next=saved.filter(r=>r.id!==copy.id);next.push(copy);
 try{localStorage.setItem(STORE,JSON.stringify(next));localStorage.setItem(DRAFT,JSON.stringify(copy));saved=next;classLoadout=copy;loadout=classLoadout.weapons[activeWeaponSlot];refreshSaved();renderOverview();$('save-state').textContent='Auf diesem Gerät gespeichert';toast('Klasse mit beiden Waffen gespeichert.');}
 catch{toast('Speichern ist in diesem Browser nicht verfügbar. Deine aktuelle Auswahl bleibt erhalten.');}
});
$('saved-classes').addEventListener('change',e=>{
 const selected=saved.find(r=>r.id===e.target.value);if(!selected)return;
 classLoadout=validClass(selected);activeWeaponSlot='primary';loadout=classLoadout.weapons.primary;activeSlot='optic';renderAll();showOverview();try{localStorage.setItem(DRAFT,JSON.stringify(classLoadout));}catch{}
 $('save-state').textContent='Gespeicherte Klasse geladen';toast('Klasse geladen.');
});
$('new-class').addEventListener('click',()=>{classLoadout=newClass(`Meine Klasse ${String(saved.length+1).padStart(2,'0')}`);activeWeaponSlot='primary';loadout=classLoadout.weapons.primary;activeSlot='optic';renderAll();showOverview();dirty();});
$('back-to-loadout').addEventListener('click',()=>showOverview());
$('inspect-view').addEventListener('click',()=>{preview?.setInspecting(!preview.inspecting);$('canvas-host').focus({preventScroll:true});});
$('reset-view').addEventListener('click',()=>{if(preview?.inspecting)preview.fit();});$('flip-view').addEventListener('click',()=>preview?.flip());$('aim-view').addEventListener('click',()=>{preview?.toggleAim();$('canvas-host').focus({preventScroll:true});});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||$('catalog-dialog').open)return;if(preview?.aiming){e.preventDefault();preview.toggleAim();}else if(preview?.inspecting){e.preventDefault();preview.setInspecting(false);}});
$('open-catalog').addEventListener('click',()=>$('catalog-dialog').showModal());$('close-catalog').addEventListener('click',()=>$('catalog-dialog').close());
$('catalog-dialog').addEventListener('click',e=>{if(e.target===$('catalog-dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
function ensurePreview(){
 if(preview)return;
 try{
 preview=new WeaponPreview($('canvas-host'),{
  onLoading:name=>{modelReady=false;previewFailed=false;$('model-loading').textContent=`${name} wird in 3D geladen …`;$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onReady:()=>{modelReady=true;$('model-loading').hidden=true;$('model-poster').hidden=true;updateViewUi();},
  onError:message=>{modelReady=false;previewFailed=true;$('model-loading').textContent=message;$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onFrame:queueConnectors,
  onAimChange:enabled=>{aimingActive=enabled;updateViewUi();},
  onInspectChange:enabled=>{inspectionActive=enabled;updateViewUi();}
 });
}catch{$('model-loading').textContent='3D ist in diesem Browser nicht verfügbar. Du kannst deine Klasse weiterhin zusammenstellen.';}
}
buildMounts();renderAll();showOverview(false);
Object.defineProperty(window,'fpsEditor',{value:Object.freeze({snapshot(){return {loadout:JSON.parse(JSON.stringify({id:classLoadout.id,name:classLoadout.name,...loadout})),classLoadout:JSON.parse(JSON.stringify(classLoadout)),pageView,activeWeaponSlot,activeSlot,activeClass:classForWeapon(loadout.weapon).id,visibleWeaponIds:[...document.querySelectorAll('[data-weapon]')].map(e=>e.dataset.weapon),visibleSlots:slotsForWeapon(loadout.weapon).map(s=>s.id),connectors:[...connectorElements].filter(([,line])=>line.isConnected).map(([id,line])=>({id,visible:line.style.display!=='none',node:line.dataset.node,end:[Number(line.dataset.endX),Number(line.dataset.endY)]})),savedCount:saved.length,modelReady,preview:preview?.snapshot()??null};}})});
