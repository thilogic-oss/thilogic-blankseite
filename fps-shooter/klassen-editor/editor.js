import {weapons,weaponClasses,classForWeapon,slotsForWeapon,defaults,slotIcon,attachmentLimit,weaponAllowedInSlot,equippedAttachments,planAttachmentChange} from './data.js?v=12';
import {weaponSlots,CLASS_STORE as STORE,CLASS_DRAFT as DRAFT,LEGACY_STORE,LEGACY_DRAFT,newClass,validClass} from './loadout.js?v=12';
import {CLASS_BANK_STORE,CLASS_COUNT,createClassBank} from './class-bank.js?v=12';
import {WeaponPreview} from './preview.js?v=12';
const $=id=>document.getElementById(id);
let classLoadout=newClass(),activeWeaponSlot='primary',saved=[],picker=null;
let classBank=[],screen='classes',previewClassIndex=0,editingClassIndex=0,initialDraft=null;
let preview=null,toastTimer,modelReady=false,previewFailed=false;
try{
 const records=JSON.parse(localStorage.getItem(STORE)??localStorage.getItem(LEGACY_STORE)??'[]');
 if(Array.isArray(records))saved=records.map(validClass).filter(Boolean);
 const draft=validClass(JSON.parse(localStorage.getItem(DRAFT)??localStorage.getItem(LEGACY_DRAFT)??'null'));if(draft){classLoadout=draft;initialDraft=draft;}
}catch{}
let storedBank=null;
try{storedBank=JSON.parse(localStorage.getItem(CLASS_BANK_STORE)||'null');}catch{}
classBank=createClassBank(storedBank,saved,initialDraft);
classLoadout=classBank[0];
const slotName=id=>weaponSlots.find(s=>s.id===id).name;
const selection=id=>classLoadout.weapons[id];
const weaponFor=id=>weapons.find(w=>w.id===selection(id).weapon);
const currentWeapon=()=>weaponFor(activeWeaponSlot);
const classesForOwner=owner=>weaponClasses.filter(group=>group.weapons.some(id=>weaponAllowedInSlot(id,owner)));
const element=(tag,css,text)=>{const e=document.createElement(tag);if(css)e.className=css;if(text!==undefined)e.textContent=text;return e;};
function updateEditingHeading(){
 if(screen!=='edit')return;
 $('loadout-title').textContent='Klasse '+(editingClassIndex+1)+' bearbeiten';
 $('editor-location').textContent='Klasse '+(editingClassIndex+1);
 document.querySelector('.loadout-stage-label').textContent='Klasse '+(editingClassIndex+1);
}
function renderClassList(){
 const list=$('class-list');list.replaceChildren();
 for(let i=0;i<CLASS_COUNT;i++){
  const record=classBank[i],button=element('button','class-select-button');button.type='button';button.dataset.classIndex=String(i);button.setAttribute('aria-controls','class-summary');
  button.append(element('strong',null,'Klasse '+(i+1)));if(record.name&&record.name!=='Klasse '+(i+1))button.append(element('small',null,record.name));
  button.addEventListener('pointerenter',()=>previewClass(i));button.addEventListener('focus',()=>previewClass(i));button.addEventListener('click',()=>enterClass(i));
  button.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?CLASS_COUNT-1:(i+(e.key==='ArrowDown'?1:-1)+CLASS_COUNT)%CLASS_COUNT;list.querySelector('[data-class-index="'+next+'"]').focus();});
  list.append(button);
 }
}
function previewClass(index){
 if(screen!=='classes'||index<0||index>=CLASS_COUNT)return;
 previewClassIndex=index;classLoadout=classBank[index];activeWeaponSlot='primary';
 for(const button of $('class-list').querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.classIndex)===index));
 const summary=$('class-summary');summary.replaceChildren();
 const heading=element('div','class-summary-heading'),titles=element('div');
 titles.append(element('p','eyebrow','VORSCHAU · KLASSE '+(index+1)),element('h2',null,classLoadout.name||'Klasse '+(index+1)));
 const edit=element('button','button primary','Klasse bearbeiten');edit.type='button';edit.id='edit-preview-class';edit.addEventListener('click',()=>enterClass(index));heading.append(titles,edit);summary.append(heading);
 const equipment=element('div','class-summary-weapons');
 for(const slot of weaponSlots){
  const selected=classLoadout.weapons[slot.id],w=weapons.find(w=>w.id===selected.weapon),card=element('article','class-summary-weapon');
  card.dataset.summaryWeaponSlot=slot.id;card.append(element('h3',null,slot.name));
  const image=element('img');image.src=w.image;image.width=720;image.height=405;image.alt=w.name+' – '+slot.name;
  card.append(image,element('strong','class-summary-weapon-name',w.name));
  const fields=element('div','class-summary-fields');
  const upgrades=equippedAttachments(w.id,selected.attachments);if(selected.attachments.optic!=='standard')upgrades.unshift('optic');
  if(!upgrades.length)fields.append(element('span','class-summary-field','Standardausstattung'));
  for(const field of slotsForWeapon(w.id).filter(s=>upgrades.includes(s.id))){
   const tag=element('span','class-summary-field');tag.dataset.summaryField=field.id;tag.innerHTML=slotIcon(field.id);tag.append(element('span',null,field.name+': '+(selected.attachments[field.id]==='rdo01'?'RDO-01 Rotpunkt':w.standard[field.id])));fields.append(tag);
  }
  card.append(fields);equipment.append(card);
 }
 summary.append(equipment,element('p','class-summary-equipment','Primärausrüstung: Granate · später    |    Taktikausrüstung: Schockgranate · später'));
}
function showClassChooser(focus=false){
 leaveFreeView();screen='classes';picker=null;previewClassIndex=editingClassIndex;classLoadout=classBank[previewClassIndex];activeWeaponSlot='primary';
 $('loadout-overview').hidden=true;$('class-management').hidden=true;$('class-chooser').hidden=false;$('editor-location').textContent='Klassen';document.querySelector('.skip-link').href='#class-chooser';
 renderClassList();previewClass(previewClassIndex);if(focus)$('class-list').querySelector('[data-class-index="'+previewClassIndex+'"]').focus({preventScroll:true});
}
function enterClass(index){
 if(index<0||index>=CLASS_COUNT)return;
 leaveFreeView();editingClassIndex=index;previewClassIndex=index;classLoadout=classBank[index];activeWeaponSlot='primary';picker=null;screen='edit';
 $('class-chooser').hidden=true;$('loadout-overview').hidden=false;$('class-management').hidden=false;document.querySelector('.skip-link').href='#loadout-overview';
 renderAll();const record=saved.find(r=>r.id&&r.id===classLoadout.id);
 $('save-state').textContent=record&&record.name===classLoadout.name&&JSON.stringify(record.weapons)===JSON.stringify(classLoadout.weapons)?'Gespeicherte Klasse':'Noch nicht gespeichert';
 $('loadout-title').focus({preventScroll:true});
}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function persistClassBank(){
 classBank[editingClassIndex]=classLoadout;
 try{localStorage.setItem(CLASS_BANK_STORE,JSON.stringify({version:1,classes:classBank}));localStorage.setItem(DRAFT,JSON.stringify(classLoadout));}catch{}
}
function dirty(){
 if(screen!=='edit')return;
 $('save-state').textContent='Ungespeicherte Änderung';$('save-class').disabled=!classLoadout.name.trim();updateEditingHeading();persistClassBank();
}
function optionsFor(weapon,field){
 const options=[{id:'standard',label:weapon.standard[field.id]}];
 if(field.id==='optic')options.push({id:'rdo01',label:weapon.id==='m4'?'RDO-01 Rotpunkt':'RDO-01 · nur M4',disabled:weapon.id!=='m4'});
 else options.push({id:'planned',label:field.planned+' · geplant',disabled:true});
 return options;
}
function leaveFreeView(){if(preview?.aiming)preview.toggleAim();if(preview?.inspecting)preview.setInspecting(false);}
function previewWeaponSlot(id){
 if(screen!=='edit'||id===activeWeaponSlot||!weaponSlots.some(s=>s.id===id))return;
 leaveFreeView();activeWeaponSlot=id;updateOverviewSelection();updateCaption();syncSelectedPreview();
}
function updateOverviewSelection(){
 for(const row of document.querySelectorAll('[data-loadout-slot]'))row.classList.toggle('loadout-row-selected',row.dataset.loadoutSlot===activeWeaponSlot);
 for(const button of document.querySelectorAll('[data-preview-slot]'))button.setAttribute('aria-pressed',String(button.dataset.previewSlot===activeWeaponSlot));
}
function renderOverview(){
 const list=$('weapon-slots');list.replaceChildren();
 for(const slot of weaponSlots){
  const selected=selection(slot.id),w=weaponFor(slot.id);
  const row=element('section','loadout-weapon-row');row.dataset.loadoutSlot=slot.id;row.setAttribute('aria-labelledby','loadout-row-'+slot.id);
  const heading=element('div','loadout-row-heading'),title=element('h3',null,slot.name);title.id='loadout-row-'+slot.id;
  const view=element('button','loadout-preview-button','Vorschau');view.type='button';view.dataset.previewSlot=slot.id;view.setAttribute('aria-label',slot.name+' in der Vorschau ansehen');
  view.addEventListener('click',()=>{previewWeaponSlot(slot.id);if(matchMedia('(max-width:980px)').matches)$('loadout-preview-host').scrollIntoView({block:'start'});});heading.append(title,view);
  const body=element('div','loadout-row-body'),card=element('button','weapon-slot-card');card.type='button';card.dataset.weaponSlot=slot.id;card.setAttribute('aria-label',slot.name+' auswählen');card.setAttribute('aria-controls','choices-'+slot.id);card.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='weapon'));
  const image=element('img');image.src=w.image;image.width=960;image.height=540;image.alt=w.name+' – '+slot.name;
  const details=element('span','weapon-slot-details');details.append(element('span','eyebrow',w.category),element('strong',null,w.name),element('span','weapon-slot-equipment',selected.attachments.optic==='rdo01'?'RDO-01 Rotpunkt':'Standardausstattung'),element('span','loadout-choose-weapon','Waffe wählen'));
  card.append(image,details);card.addEventListener('click',()=>openPicker(slot.id,'weapon'));
  const fields=element('div','loadout-attachments'),equipped=equippedAttachments(w.id,selected.attachments);
  const opticGroup=element('div','attachment-slot-group optic-slot-group'),upgradeGroup=element('div','attachment-slot-group upgrade-slot-group');
  const opticHeading=element('h4',null,'Visier'),upgradeHeading=element('h4',null,'Aufsätze');opticHeading.id='optic-heading-'+slot.id;upgradeHeading.id='upgrade-heading-'+slot.id;
  opticGroup.setAttribute('role','group');opticGroup.setAttribute('aria-labelledby',opticHeading.id);opticGroup.append(opticHeading);
  upgradeGroup.setAttribute('role','group');upgradeGroup.setAttribute('aria-labelledby',upgradeHeading.id);upgradeGroup.append(upgradeHeading);
  const grid=element('div','upgrade-slot-grid');
  const makeTile=(fieldId,index)=>{
   const field=slotsForWeapon(w.id).find(s=>s.id===fieldId),filled=!!field&&selected.attachments[field.id]!=='standard',tile=element('button','loadout-attachment');tile.type='button';tile.dataset.attachmentSlot=String(index);tile.dataset.slotOwner=slot.id;
   if(filled)tile.dataset.loadoutAttachment=field.id;
   tile.setAttribute('aria-label',fieldId==='optic'?'Visier der '+slot.name+' ändern':filled?field.name+' der '+slot.name+' ersetzen oder entfernen':'Freier Aufsatzplatz '+(index+1)+' der '+slot.name);
   tile.setAttribute('aria-controls','choices-'+slot.id);tile.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='attachment'&&picker.slotIndex===index));
   tile.classList.toggle('attachment-equipped',filled);tile.classList.toggle('attachment-empty',!filled);
   tile.title=filled?field.name+': '+(selected.attachments[field.id]==='rdo01'?'RDO-01 Rotpunkt':selected.attachments[field.id]):fieldId==='optic'?'Visier auswählen':'Aufsatz auswählen';
   tile.innerHTML=filled?slotIcon(field.id):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
   tile.addEventListener('click',()=>openPicker(slot.id,'attachment',fieldId,index));return tile;
  };
  opticGroup.append(makeTile('optic','optic'));
  for(let index=0;index<attachmentLimit(w.id);index++)grid.append(makeTile(equipped[index]||null,index));
  upgradeGroup.append(grid);fields.append(opticGroup,upgradeGroup);
  const choices=element('div','loadout-choice-panel');choices.id='choices-'+slot.id;choices.hidden=true;choices.setAttribute('role','region');
  body.append(card,fields);row.append(heading,body,choices);row.addEventListener('pointerenter',()=>previewWeaponSlot(slot.id));row.addEventListener('focusin',()=>previewWeaponSlot(slot.id));list.append(row);
 }
 updateOverviewSelection();renderChoices();
}
function openPicker(owner,kind,field=null,slotIndex=0){
 if(screen!=='edit'||!weaponSlots.some(s=>s.id===owner)||kind==='attachment'&&field!==null&&!slotsForWeapon(selection(owner).weapon).some(s=>s.id===field))return;
 leaveFreeView();previewWeaponSlot(owner);
 if(picker?.owner===owner&&picker.kind===kind&&picker.slotIndex===slotIndex){closePicker(true);return;}
 picker={classIndex:editingClassIndex,owner,kind,field,replaceField:field&&selection(owner).attachments[field]!=='standard'?field:null,slotIndex,weapon:selection(owner).weapon,group:classForWeapon(selection(owner).weapon).id};
 renderOverview();const panel=$('choices-'+owner);(panel.querySelector('[aria-pressed=true]:not(:disabled)')||panel.querySelector('[data-pick-weapon]')||panel.querySelector('[data-choice-value]:not(:disabled)')||panel.querySelector('[data-picker-category]:not(:disabled)'))?.focus({preventScroll:true});
}
function closePicker(focus=false){
 const previous=picker;picker=null;renderOverview();
 if(focus&&previous){const target=previous.kind==='weapon'?document.querySelector('[data-weapon-slot="'+previous.owner+'"]'):document.querySelector('[data-slot-owner="'+previous.owner+'"][data-attachment-slot="'+previous.slotIndex+'"]');target?.focus({preventScroll:true});}
}
function renderChoices(){
 if(!picker)return;
 const {classIndex:expectedClass,owner,kind,field,replaceField:expectedReplace,weapon:expectedWeapon}=picker,selected=selection(owner),w=weaponFor(owner),panel=$('choices-'+owner);
 if(!panel||selected.weapon!==expectedWeapon)return;
 panel.hidden=false;panel.replaceChildren();
 const info=kind==='attachment'?slotsForWeapon(w.id).find(s=>s.id===field):null;if(kind==='attachment'&&field!==null&&!info){panel.hidden=true;return;}
 const header=element('div','loadout-choice-heading'),title=element('h4',null,slotName(owner)+' · '+(kind==='attachment'?(info?info.name:'Aufsatz auswählen'):'Waffe wählen'));title.id='choices-title-'+owner;panel.setAttribute('aria-labelledby',title.id);
 const close=element('button','loadout-choice-close','Schließen');close.type='button';close.setAttribute('aria-label','Auswahl schließen');close.addEventListener('click',()=>closePicker(true));header.append(title,close);panel.append(header);
 if(kind==='attachment'){
  const tools=element('div','attachment-picker-tools');
  if(field!==null&&field!=='optic'){const categories=element('button','loadout-choice-close','Alle Kategorien');categories.type='button';categories.dataset.allCategories='true';categories.addEventListener('click',()=>{picker.field=null;renderChoices();$('choices-'+owner).querySelector('[data-picker-category]:not(:disabled)')?.focus({preventScroll:true});});tools.append(categories);}
  if(expectedReplace){const remove=element('button','loadout-choice-close','Aufsatz entfernen');remove.type='button';remove.dataset.removeAttachment='true';remove.addEventListener('click',()=>removeAttachment(expectedClass,owner,expectedWeapon,expectedReplace));tools.append(remove);}
  if(tools.children.length)panel.append(tools);
  if(!info){
   const categories=element('div','attachment-category-options'),equipped=equippedAttachments(w.id,selected.attachments);
   for(const category of slotsForWeapon(w.id).filter(s=>s.id!=='optic')){
    const used=equipped.includes(category.id)&&category.id!==expectedReplace,full=!expectedReplace&&equipped.length>=attachmentLimit(w.id)&&!equipped.includes(category.id),button=element('button','loadout-choice-option');button.type='button';button.dataset.pickerCategory=category.id;button.disabled=used||full;button.innerHTML=slotIcon(category.id);button.append(element('strong',null,category.name));if(used||full)button.append(element('small',null,used?'Bereits belegt':'Alle Plätze belegt'));
    button.addEventListener('click',()=>{if(picker?.classIndex!==expectedClass||picker.owner!==owner||picker.weapon!==expectedWeapon||used||full)return;picker.field=category.id;renderChoices();$('choices-'+owner).querySelector('[data-choice-value]:not(:disabled)')?.focus({preventScroll:true});});categories.append(button);
   }
   panel.append(categories);return;
  }
  const options=element('div','loadout-choice-options');
  for(const option of optionsFor(w,info)){
   const proposal=option.disabled?null:planAttachmentChange(w.id,selected.attachments,field,option.id,expectedReplace),blocked=proposal&&!proposal.ok;
   const button=element('button','loadout-choice-option');button.type='button';button.dataset.choiceValue=option.id;button.disabled=!!option.disabled||!!blocked;if(blocked)button.title=proposal.reason;button.setAttribute('aria-pressed',String(selected.attachments[field]===option.id));button.innerHTML=slotIcon(field);button.append(element('strong',null,option.label),element('small',null,option.disabled?'In Vorbereitung':blocked?'Nicht verfügbar':selected.attachments[field]===option.id?'Ausgewählt':'Auswählen'));
   button.addEventListener('click',()=>chooseAttachment(expectedClass,owner,expectedWeapon,expectedReplace,field,option.id));options.append(button);
  }
  panel.append(options);
 }else{
  const tabs=element('div','loadout-choice-classes');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Waffenklasse für '+slotName(owner));
  const groups=classesForOwner(owner);
  for(const group of groups){
   const tab=element('button','loadout-choice-class',group.name);tab.type='button';tab.dataset.pickerClass=group.id;tab.id='picker-'+owner+'-'+group.id;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','picker-weapons-'+owner);tab.setAttribute('aria-selected',String(picker.group===group.id));tab.tabIndex=picker.group===group.id?0:-1;tab.addEventListener('click',()=>changePickerClass(group.id));
   tab.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=groups.findIndex(c=>c.id===group.id),next=e.key==='Home'?0:e.key==='End'?groups.length-1:(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length;changePickerClass(groups[next].id);});tabs.append(tab);
  }
  const list=element('div','loadout-choice-weapons');list.id='picker-weapons-'+owner;list.setAttribute('role','tabpanel');list.setAttribute('aria-labelledby','picker-'+owner+'-'+picker.group);
  const members=weaponClasses.find(c=>c.id===picker.group).weapons;
  for(const candidate of weapons.filter(w=>members.includes(w.id)&&weaponAllowedInSlot(w.id,owner))){
   const button=element('button','loadout-choice-weapon');button.type='button';button.dataset.pickWeapon=candidate.id;button.setAttribute('aria-pressed',String(w.id===candidate.id));const image=element('img');image.src=candidate.image;image.alt='';image.width=180;image.height=90;button.append(image,element('strong',null,candidate.name),element('small',null,w.id===candidate.id?'Ausgewählt':candidate.category));button.addEventListener('click',()=>chooseWeapon(expectedClass,owner,candidate.id));list.append(button);
  }
  panel.append(tabs,list);
 }
}
function changePickerClass(id){
 if(picker?.kind!=='weapon'||!classesForOwner(picker.owner).some(c=>c.id===id))return;
 picker.group=id;renderChoices();$('picker-'+picker.owner+'-'+id)?.focus({preventScroll:true});
}
function chooseAttachment(expectedClass,owner,expectedWeapon,expectedReplace,field,value){
 const selected=selection(owner),w=weaponFor(owner),info=slotsForWeapon(w.id).find(s=>s.id===field);
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.kind!=='attachment'||picker.field!==field||picker.replaceField!==expectedReplace||selected.weapon!==expectedWeapon||!info||!optionsFor(w,info).some(o=>o.id===value&&!o.disabled))return;
 const change=planAttachmentChange(w.id,selected.attachments,field,value,expectedReplace);
 if(!change.ok){toast(change.reason);return;}
 leaveFreeView();selected.attachments=change.attachments;activeWeaponSlot=owner;picker.replaceField=value==='standard'?null:field;picker.slotIndex=field==='optic'?'optic':value==='standard'?change.count:equippedAttachments(w.id,selected.attachments).indexOf(field);renderOverview();updateCaption();syncSelectedPreview();dirty();$('choices-'+owner).querySelector('[data-choice-value="'+value+'"]')?.focus({preventScroll:true});
}
function removeAttachment(expectedClass,owner,expectedWeapon,field){
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.replaceField!==field||selection(owner).weapon!==expectedWeapon)return;
 const change=planAttachmentChange(expectedWeapon,selection(owner).attachments,field,'standard',field);
 if(!change.ok){toast(change.reason);return;}
 leaveFreeView();selection(owner).attachments=change.attachments;activeWeaponSlot=owner;picker.replaceField=null;picker.field=field==='optic'?'optic':null;picker.slotIndex=field==='optic'?'optic':change.count;renderOverview();updateCaption();syncSelectedPreview();dirty();$('choices-'+owner).querySelector(field==='optic'?'[data-choice-value]:not(:disabled)':'[data-picker-category]:not(:disabled)')?.focus({preventScroll:true});
}
function chooseWeapon(expectedClass,owner,id){
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.kind!=='weapon'||!weaponAllowedInSlot(id,owner)||!weaponClasses.find(c=>c.id===picker.group)?.weapons.includes(id))return;
 const selected=selection(owner);leaveFreeView();activeWeaponSlot=owner;if(selected.weapon!==id){selected.weapon=id;selected.attachments=defaults(id);dirty();}
 picker.weapon=id;renderOverview();updateCaption();syncSelectedPreview();$('choices-'+owner).querySelector('[data-pick-weapon="'+id+'"]')?.focus({preventScroll:true});
}
function updateCaption(){
 const w=currentWeapon();$('weapon-title').textContent=w.name;$('weapon-category').textContent=(slotName(activeWeaponSlot)+' · '+w.category).toLocaleUpperCase('de-DE');
 $('weapon-config').textContent=selection(activeWeaponSlot).attachments.optic==='rdo01'?'RDO-01 · ohne Kimme und Korn':'Standardausstattung';$('aim-view').hidden=!(w.id==='m4'&&selection(activeWeaponSlot).attachments.optic==='rdo01');$('model-poster').src=w.image;$('model-poster').alt=w.name+'-Spielmodell';renderCatalog();
}
function updateViewUi(){
 const rotating=!!preview?.controls.enabled,aiming=!!preview?.aiming,panel=document.querySelector('.preview-panel');panel.classList.toggle('inspecting',rotating);panel.classList.toggle('aiming',aiming);
 for(const id of ['reset-view','flip-view']){$(id).hidden=aiming;$(id).disabled=!modelReady;}
 $('aim-view').textContent=aiming?'Zurück zur Vorschau':'Rotpunktblick';$('aim-view').setAttribute('aria-pressed',String(aiming));$('aim-view').disabled=!modelReady;
 $('view-hint').textContent=aiming?'Rotpunkt als Zielreferenz · Esc zur 3D-Ansicht':'Ziehen zum Drehen · Mausrad zum Zoomen';
 $('canvas-host').setAttribute('aria-label',aiming?'Rotpunktblick. Mausrad zoomt. Escape kehrt zur drehbaren 3D-Ansicht zurück.':'Drehbare 3D-Ansicht. Ziehen oder Pfeiltasten drehen, Mausrad oder Plus und Minus zoomen.');
}
function syncSelectedPreview(){
 ensurePreview();preview?.setOverviewMode(true);const selected=selection(activeWeaponSlot);
 if(preview?.weapon?.id===selected.weapon&&!previewFailed){if(JSON.stringify(preview.equipment)!==JSON.stringify(selected.attachments))preview.configure(selected.attachments);if(preview.model){modelReady=true;preview.fit();}updateViewUi();return;}
 modelReady=false;updateViewUi();$('model-poster').hidden=false;$('model-loading').hidden=false;preview?.load(currentWeapon(),selected.attachments);
}
function renderCatalog(){
 $('catalog-list').replaceChildren();$('catalog-scope').textContent=classForWeapon(currentWeapon().id).name+' · '+slotsForWeapon(currentWeapon().id).length+' Kategorien';
 for(const s of slotsForWeapon(currentWeapon().id)){const card=element('article','catalog-card');card.innerHTML=slotIcon(s.id);card.append(element('h3',null,s.name),element('p',null,s.description),element('span',null,s.id==='optic'?'RDO-01 für M4 vorhanden':s.planned+' · in Vorbereitung'));$('catalog-list').append(card);}
}
function refreshSaved(){
 const select=$('saved-classes');select.replaceChildren();const first=element('option',null,'Vorlage laden ('+saved.length+')');first.value='';select.append(first);for(const record of saved){const option=element('option',null,record.name);option.value=record.id;select.append(option);}select.value='';
}
function renderAll(){updateEditingHeading();$('class-name').value=classLoadout.name;renderOverview();updateCaption();refreshSaved();$('save-class').disabled=!classLoadout.name.trim();syncSelectedPreview();}
$('class-name').addEventListener('input',e=>{if(screen!=='edit')return;classLoadout.name=e.target.value;dirty();});
$('save-class').addEventListener('click',()=>{
 if(screen!=='edit')return;const name=classLoadout.name.trim();if(!name){$('class-name').focus();return;}
 const copy=validClass({...classLoadout,name,id:classLoadout.id||crypto.randomUUID()}),next=saved.filter(r=>r.id!==copy.id);next.push(copy);
 try{localStorage.setItem(STORE,JSON.stringify(next));localStorage.setItem(DRAFT,JSON.stringify(copy));saved=next;classLoadout=copy;persistClassBank();renderOverview();refreshSaved();$('save-state').textContent='Auf diesem Gerät gespeichert';toast('Klasse mit beiden Waffen gespeichert.');}
 catch{toast('Speichern ist in diesem Browser nicht verfügbar. Deine aktuelle Auswahl bleibt erhalten.');}
});
$('saved-classes').addEventListener('change',e=>{
 if(screen!=='edit')return;const selected=saved.find(r=>r.id===e.target.value);if(!selected)return;
 leaveFreeView();const targetId=classLoadout.id;classLoadout=validClass(selected);classLoadout.id=targetId;activeWeaponSlot='primary';picker=null;classBank[editingClassIndex]=classLoadout;renderAll();dirty();toast('Zusammenstellung in Klasse '+(editingClassIndex+1)+' übernommen.');
});
$('new-class').addEventListener('click',()=>{
 if(screen!=='edit')return;leaveFreeView();const id=classLoadout.id;classLoadout=newClass('Klasse '+(editingClassIndex+1));classLoadout.id=id;classBank[editingClassIndex]=classLoadout;activeWeaponSlot='primary';picker=null;renderAll();dirty();
});
$('back-to-classes').addEventListener('click',()=>showClassChooser(true));
$('reset-view').addEventListener('click',()=>preview?.fit());$('flip-view').addEventListener('click',()=>preview?.flip());$('aim-view').addEventListener('click',()=>{preview?.toggleAim();$('canvas-host').focus({preventScroll:true});});
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.key!=='Escape'||$('catalog-dialog').open)return;if(preview?.aiming){e.preventDefault();preview.toggleAim();}else if(preview?.inspecting){e.preventDefault();preview.setInspecting(false);}else if(picker){e.preventDefault();closePicker(true);}else if(screen==='edit'){e.preventDefault();showClassChooser(true);}});
$('open-catalog').addEventListener('click',()=>$('catalog-dialog').showModal());$('close-catalog').addEventListener('click',()=>$('catalog-dialog').close());
$('catalog-dialog').addEventListener('click',e=>{if(e.target===$('catalog-dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
function ensurePreview(){
 if(preview)return;
 try{preview=new WeaponPreview($('canvas-host'),{
  onLoading:name=>{modelReady=false;previewFailed=false;$('model-loading').textContent=name+' wird in 3D geladen …';$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onReady:()=>{modelReady=true;$('model-loading').hidden=true;$('model-poster').hidden=true;updateViewUi();},
  onError:message=>{modelReady=false;previewFailed=true;$('model-loading').textContent=message;$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onAimChange:updateViewUi,onInspectChange:updateViewUi
 });}catch{$('model-loading').textContent='3D ist in diesem Browser nicht verfügbar. Du kannst deine Klasse weiterhin zusammenstellen.';}
}
showClassChooser(false);
Object.defineProperty(window,'fpsEditor',{value:Object.freeze({snapshot(){return {loadout:JSON.parse(JSON.stringify({id:classLoadout.id,name:classLoadout.name,...selection(activeWeaponSlot)})),classLoadout:JSON.parse(JSON.stringify(classLoadout)),pageView:screen==='classes'?'classes':'overview',screen,previewClassIndex,editingClassIndex,classBank:JSON.parse(JSON.stringify(classBank)),activeWeaponSlot,activeSlot:picker?.field||'optic',picker:picker?{...picker}:null,activeClass:classForWeapon(currentWeapon().id).id,visibleWeaponIds:[...document.querySelectorAll('[data-pick-weapon]')].map(e=>e.dataset.pickWeapon),visibleSlots:slotsForWeapon(currentWeapon().id).map(s=>s.id),connectors:[],savedCount:saved.length,modelReady,preview:preview?.snapshot()??null};}})});
