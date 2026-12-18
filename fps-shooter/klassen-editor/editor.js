import {weapons,slots,defaults,validLoadout,slotIcon} from './data.js';
import {WeaponPreview} from './preview.js';

const $=id=>document.getElementById(id);
const STORE='thilogic.fps.classes.v1',DRAFT='thilogic.fps.draft.v1';
let saved=[],activeSlot='optic',preview=null,toastTimer,modelReady=false;
let loadout={id:null,name:'Meine Klasse 01',weapon:'m4',attachments:defaults()};
try{
 const records=JSON.parse(localStorage.getItem(STORE)||'[]');
 if(Array.isArray(records))saved=records.map(validLoadout).filter(Boolean).slice(0,100);
 const draft=validLoadout(JSON.parse(localStorage.getItem(DRAFT)||'null'));if(draft)loadout=draft;
}catch{ /* A broken/unavailable browser store does not block the editor. */ }
const currentWeapon=()=>weapons.find(w=>w.id===loadout.weapon);
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function dirty(){
 $('save-state').textContent='Ungespeicherte Änderung';$('save-class').disabled=!loadout.name.trim();
 try{localStorage.setItem(DRAFT,JSON.stringify(loadout));}catch{/* Saving remains an explicit operation. */}
}
function renderWeapons(){
 const list=$('weapon-list');list.replaceChildren();
 for(const w of weapons){
  const b=document.createElement('button');b.type='button';b.className='weapon-card';b.dataset.weapon=w.id;b.setAttribute('aria-pressed',String(w.id===loadout.weapon));b.setAttribute('aria-label',`${w.name}, ${w.category}`);
  const img=document.createElement('img');img.src=w.image;img.alt='';img.width=180;img.height=80;
  const title=document.createElement('strong');title.textContent=w.name;const short=document.createElement('span');short.className='weapon-short';short.textContent=w.short;
  const sub=document.createElement('small');sub.textContent=w.category;b.append(img,title,short,sub);
  b.addEventListener('click',()=>selectWeapon(w.id));list.append(b);
 }
}
function renderSlots(){
 const list=$('equipment-list');list.replaceChildren();const weapon=currentWeapon();
 for(const s of slots){
  const b=document.createElement('button');b.type='button';b.className='slot-button';b.dataset.slot=s.id;b.setAttribute('aria-pressed',String(activeSlot===s.id));
  b.innerHTML=slotIcon(s.id);const text=document.createElement('span');const name=document.createElement('span');name.className='slot-name';name.textContent=s.name;const value=document.createElement('span');value.className='slot-value';value.textContent=loadout.attachments[s.id]==='rdo01'?'RDO-01 Rotpunkt':weapon.standard[s.id];text.append(name,value);
  const indicator=document.createElement('span');indicator.className='slot-equipped'+(loadout.attachments[s.id]==='standard'?' standard':'');indicator.setAttribute('aria-hidden','true');b.append(text,indicator);
  b.addEventListener('click',()=>{activeSlot=s.id;renderSlots();renderOptions();});list.append(b);
 }
}
function renderOptions(){
 const slot=slots.find(s=>s.id===activeSlot),weapon=currentWeapon();$('attachment-title').textContent=slot.name;
 const unsupported=weapon.standard[activeSlot]==='Nicht vorgesehen';
 const options=[{id:'standard',name:weapon.standard[activeSlot],description:unsupported?'Diese Kategorie gehört nicht zur Grundwaffe':activeSlot==='optic'?'Visier der Grundwaffe':'Bestandteil der Grundwaffe',status:unsupported?'Keine Aufnahme':'Vorhanden'}];
 if(activeSlot==='optic')options.push({id:'rdo01',name:'RDO-01 Rotpunkt',description:weapon.id==='m4'?'Freier Durchblick mit rotem Zielpunkt':'Aktuell für die M4 angepasst',status:weapon.id==='m4'?'3D-Aufsatz vorhanden':'Noch nicht für diese Waffe',disabled:weapon.id!=='m4'});
 else options.push({id:'planned',name:slot.planned,description:slot.description,status:'In Vorbereitung',disabled:true});
 $('attachment-count').textContent=activeSlot==='optic'&&weapon.id==='m4'?'2 Optionen':'Standard & Ausblick';
 $('attachment-options').replaceChildren();
 for(const option of options){
  const b=document.createElement('button');b.type='button';b.className='attachment-option';b.dataset.option=option.id;b.disabled=!!option.disabled;b.setAttribute('aria-pressed',String(loadout.attachments[activeSlot]===option.id));
  const title=document.createElement('strong');title.textContent=option.name;const desc=document.createElement('small');desc.textContent=option.description;const status=document.createElement('span');status.className='option-status';status.textContent=option.status;b.append(title,desc,status);
  if(loadout.attachments[activeSlot]===option.id){const check=document.createElement('span');check.className='checkmark';check.textContent='✓';check.setAttribute('aria-hidden','true');b.append(check);}
  b.addEventListener('click',()=>{loadout.attachments[activeSlot]=option.id;renderSlots();renderOptions();updateCaption();preview?.configure(loadout.attachments);dirty();});$('attachment-options').append(b);
 }
 $('attachment-note').textContent=activeSlot==='optic'&&loadout.attachments.optic==='rdo01'?'Rotpunkt montiert: Kimme und Korn werden abgenommen. Der rote Punkt ist die Zielreferenz für die spätere Spielanbindung.':slot.note;
}
function updateCaption(){
 const w=currentWeapon();$('weapon-title').textContent=w.name;$('weapon-category').textContent=w.category.toLocaleUpperCase('de-DE');$('weapon-role').textContent=w.role;
 $('weapon-config').textContent=loadout.attachments.optic==='rdo01'?'RDO-01 · ohne Kimme und Korn':'Standardausstattung';$('aim-view').hidden=!(w.id==='m4'&&loadout.attachments.optic==='rdo01');
 $('model-poster').src=w.image;$('model-poster').alt=`${w.name}-Spielmodell`;
}
function refreshSaved(){
 const select=$('saved-classes');select.replaceChildren();const first=document.createElement('option');first.value='';first.textContent=`Klasse laden (${saved.length})`;select.append(first);
 for(const record of saved){const o=document.createElement('option');o.value=record.id;o.textContent=record.name;select.append(o);}
 select.value=saved.some(r=>r.id===loadout.id)?loadout.id:'';
}
function renderAll(){
 $('class-name').value=loadout.name;renderWeapons();renderSlots();renderOptions();updateCaption();refreshSaved();$('save-class').disabled=!loadout.name.trim();
}
function beginLoad(){modelReady=false;$('model-poster').hidden=false;$('model-loading').hidden=false;preview?.load(currentWeapon(),loadout.attachments);}
function selectWeapon(id){
 if(id===loadout.weapon)return;
 const hadOptic=loadout.attachments.optic==='rdo01';loadout.weapon=id;loadout.attachments=defaults();renderAll();dirty();beginLoad();
 if(hadOptic&&id!=='m4')toast('Waffe gewechselt. Das Standardvisier ist aktiv.');
}
$('class-name').addEventListener('input',e=>{loadout.name=e.target.value;dirty();});
$('save-class').addEventListener('click',()=>{
 const name=loadout.name.trim();if(!name){$('class-name').focus();return;}
 const copy=validLoadout({...loadout,name,id:loadout.id||crypto.randomUUID()});
 const next=saved.filter(r=>r.id!==copy.id);next.push(copy);
 try{localStorage.setItem(STORE,JSON.stringify(next));localStorage.setItem(DRAFT,JSON.stringify(copy));saved=next;loadout=copy;refreshSaved();$('save-state').textContent='Auf diesem Gerät gespeichert';toast('Klasse gespeichert.');}
 catch{toast('Speichern ist in diesem Browser nicht verfügbar. Deine aktuelle Auswahl bleibt erhalten.');}
});
$('saved-classes').addEventListener('change',e=>{
 const selected=saved.find(r=>r.id===e.target.value);if(!selected)return;
 loadout=validLoadout(selected);activeSlot='optic';renderAll();beginLoad();try{localStorage.setItem(DRAFT,JSON.stringify(loadout));}catch{}
 $('save-state').textContent='Gespeicherte Klasse geladen';toast('Klasse geladen.');
});
$('new-class').addEventListener('click',()=>{loadout={id:null,name:`Meine Klasse ${String(saved.length+1).padStart(2,'0')}`,weapon:'m4',attachments:defaults()};activeSlot='optic';renderAll();dirty();beginLoad();});
$('reset-view').addEventListener('click',()=>preview?.fit());$('flip-view').addEventListener('click',()=>preview?.flip());$('aim-view').addEventListener('click',()=>{preview?.toggleAim();$('canvas-host').focus({preventScroll:true});});
for(const s of slots){
 const el=document.createElement('article');el.className='catalog-card';el.innerHTML=slotIcon(s.id);
 const h=document.createElement('h3');h.textContent=s.name;const p=document.createElement('p');p.textContent=s.description;const status=document.createElement('span');status.textContent=s.id==='optic'?'RDO-01 für M4 vorhanden':s.planned+' · in Vorbereitung';el.append(h,p,status);$('catalog-list').append(el);
}
$('open-catalog').addEventListener('click',()=>$('catalog-dialog').showModal());$('close-catalog').addEventListener('click',()=>$('catalog-dialog').close());
$('catalog-dialog').addEventListener('click',e=>{if(e.target===$('catalog-dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
renderAll();
try{
 preview=new WeaponPreview($('canvas-host'),{
  onLoading:name=>{modelReady=false;$('model-loading').textContent=`${name} wird in 3D geladen …`;$('model-loading').hidden=false;$('model-poster').hidden=false;},
  onReady:()=>{modelReady=true;$('model-loading').hidden=true;$('model-poster').hidden=true;},
  onError:message=>{modelReady=false;$('model-loading').textContent=message;$('model-loading').hidden=false;$('model-poster').hidden=false;},
  onAimChange:enabled=>{$('aim-view').textContent=enabled?'Freie Ansicht':'Rotpunktblick';$('aim-view').setAttribute('aria-pressed',String(enabled));$('view-hint').textContent=enabled?'Rotpunkt als Zielreferenz · Esc zur freien Ansicht':'Ziehen zum Drehen · Mausrad zum Zoomen';}
 });beginLoad();
}catch{$('model-loading').textContent='3D ist in diesem Browser nicht verfügbar. Du kannst deine Klasse weiterhin zusammenstellen.';}
Object.defineProperty(window,'fpsEditor',{value:Object.freeze({snapshot(){return {loadout:JSON.parse(JSON.stringify(loadout)),activeSlot,savedCount:saved.length,modelReady,preview:preview?.snapshot()??null};}})});
