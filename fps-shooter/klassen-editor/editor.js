import {weapons,weaponClasses,classForWeapon,slotsForWeapon,defaults,slotIcon,attachmentLimit,weaponAllowedInSlot,equippedAttachments,planAttachmentChange} from './data.js?v=13';
import {weaponSlots,CLASS_STORE as STORE,CLASS_DRAFT as DRAFT,LEGACY_STORE,LEGACY_DRAFT,newClass,validClass} from './loadout.js?v=13';
import {CLASS_BANK_STORE,CLASS_COUNT,createClassBank} from './class-bank.js?v=13';
import {WeaponPreview} from './preview.js?v=15';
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
const currentWeapon=()=>weapons.find(w=>w.id===displaySelection().weapon);
const classesForOwner=owner=>weaponClasses.filter(group=>group.weapons.some(id=>weaponAllowedInSlot(id,owner)));
const element=(tag,css,text)=>{const e=document.createElement(tag);if(css)e.className=css;if(text!==undefined)e.textContent=text;return e;};
function weaponArtwork(card,w,captionClass='weapon-slot-details'){
 card.dataset.weapon=w.id;
 const image=element('img');image.src=w.image;image.width=934;image.height=366;image.alt='';
 const level=element('span','weapon-level');level.setAttribute('aria-label','Level 1');level.append(element('span',null,'LEVEL'),element('strong',null,'1'));
 const caption=element('span',captionClass);caption.append(element('strong',null,w.name));card.append(image,level,caption);
}
function updateEditingHeading(){
 if(screen!=='edit')return;
 $('loadout-title').textContent='Klasse '+(editingClassIndex+1);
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
 titles.append(element('h2',null,classLoadout.name||'Klasse '+(index+1)));
 const edit=element('button','button primary','Bearbeiten');edit.type='button';edit.id='edit-preview-class';edit.addEventListener('click',()=>enterClass(index));heading.append(titles,edit);summary.append(heading);
 const equipment=element('div','class-summary-weapons');
 for(const slot of weaponSlots){
  const selected=classLoadout.weapons[slot.id],w=weapons.find(w=>w.id===selected.weapon),card=element('article','class-summary-weapon');
  card.dataset.summaryWeaponSlot=slot.id;card.append(element('h3',null,slot.id==='primary'?'Primär':'Sekundär'));
  const art=element('div','class-summary-art');art.setAttribute('aria-label',w.name+' – Level 1');weaponArtwork(art,w,'class-summary-weapon-name');card.append(art);
  const fields=element('div','class-summary-fields');
  const upgrades=equippedAttachments(w.id,selected.attachments);if(selected.attachments.optic!=='standard')upgrades.unshift('optic');
  for(const field of slotsForWeapon(w.id).filter(s=>upgrades.includes(s.id))){
   const tag=element('span','class-summary-field');tag.dataset.summaryField=field.id;tag.innerHTML=slotIcon(field.id);tag.append(element('span',null,selected.attachments[field.id]==='rdo01'?'RDO-01':w.standard[field.id]));fields.append(tag);
  }
  card.append(fields);equipment.append(card);
 }
 summary.append(equipment);
}
function showClassChooser(focus=false){
 leaveFreeView();screen='classes';document.body.classList.remove('editing-class');picker=null;previewClassIndex=editingClassIndex;classLoadout=classBank[previewClassIndex];activeWeaponSlot='primary';
 syncPickerLayout();
 $('loadout-overview').hidden=true;$('class-management').hidden=true;$('class-chooser').hidden=false;$('editor-location').textContent='Klassen';document.querySelector('.skip-link').href='#class-chooser';
 renderClassList();previewClass(previewClassIndex);if(focus)$('class-list').querySelector('[data-class-index="'+previewClassIndex+'"]').focus({preventScroll:true});
}
function enterClass(index){
 if(index<0||index>=CLASS_COUNT)return;
 leaveFreeView();editingClassIndex=index;previewClassIndex=index;classLoadout=classBank[index];activeWeaponSlot='primary';picker=null;screen='edit';document.body.classList.add('editing-class');
 $('class-chooser').hidden=true;$('loadout-overview').hidden=false;$('class-management').hidden=false;document.querySelector('.skip-link').href='#loadout-overview';
 renderAll();const record=saved.find(r=>r.id&&r.id===classLoadout.id);
 $('save-state').textContent=record&&record.name===classLoadout.name&&JSON.stringify(record.weapons)===JSON.stringify(classLoadout.weapons)?'Gespeichert':'Ungespeichert';
 $('loadout-title').focus({preventScroll:true});
}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function persistClassBank(){
 classBank[editingClassIndex]=classLoadout;
 try{localStorage.setItem(CLASS_BANK_STORE,JSON.stringify({version:1,classes:classBank}));localStorage.setItem(DRAFT,JSON.stringify(classLoadout));}catch{}
}
function dirty(){
 if(screen!=='edit')return;
 $('save-state').textContent='Ungespeichert';$('save-class').disabled=!classLoadout.name.trim();updateEditingHeading();persistClassBank();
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
 syncPickerLayout();
 const list=$('weapon-slots');list.replaceChildren();
 for(const slot of weaponSlots){
  const selected=selection(slot.id),w=weaponFor(slot.id);
  const row=element('section','loadout-weapon-row');row.dataset.loadoutSlot=slot.id;row.setAttribute('aria-labelledby','loadout-row-'+slot.id);
  const heading=element('div','loadout-row-heading'),title=element('h3',null,slot.id==='primary'?'Primär':'Sekundär');title.id='loadout-row-'+slot.id;
  const view=element('button','loadout-preview-button');view.type='button';view.dataset.previewSlot=slot.id;view.setAttribute('aria-label',slot.name+' in der Vorschau ansehen');view.title='3D';view.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  view.addEventListener('click',()=>{previewWeaponSlot(slot.id);if(matchMedia('(max-width:980px)').matches)$('loadout-preview-host').scrollIntoView({block:'start'});});heading.append(title,view);
  const body=element('div','loadout-row-body'),card=element('button','weapon-slot-card');card.type='button';card.dataset.weaponSlot=slot.id;card.setAttribute('aria-label',slot.name+': '+w.name+' ändern');card.setAttribute('aria-controls','picker-workbench');card.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='weapon'));weaponArtwork(card,w);card.addEventListener('click',()=>openPicker(slot.id,'weapon'));
  const fields=element('div','loadout-attachments'),equipped=equippedAttachments(w.id,selected.attachments);
  const opticGroup=element('div','attachment-slot-group optic-slot-group'),upgradeGroup=element('div','attachment-slot-group upgrade-slot-group');
  const opticHeading=element('h4',null,'Visier'),upgradeHeading=element('h4',null,'Aufsätze');opticHeading.id='optic-heading-'+slot.id;upgradeHeading.id='upgrade-heading-'+slot.id;
  for(const [heading,field,index] of [[opticHeading,'optic','optic'],[upgradeHeading,equipped.length<attachmentLimit(w.id)?null:equipped[0],equipped.length<attachmentLimit(w.id)?equipped.length:0]]){
   const label=heading.textContent;heading.replaceChildren();const open=element('button','attachment-heading-button',label);open.type='button';open.dataset.openAttachmentMenu=field==='optic'?'optic':'general';open.dataset.slotOwner=slot.id;open.setAttribute('aria-controls','picker-workbench');open.addEventListener('click',()=>openPicker(slot.id,'attachment',field,index,'heading'));heading.append(open);
  }
  opticGroup.setAttribute('role','group');opticGroup.setAttribute('aria-labelledby',opticHeading.id);opticGroup.append(opticHeading);
  upgradeGroup.setAttribute('role','group');upgradeGroup.setAttribute('aria-labelledby',upgradeHeading.id);upgradeGroup.append(upgradeHeading);
  const grid=element('div','upgrade-slot-grid');
  const makeTile=(fieldId,index)=>{
   const field=slotsForWeapon(w.id).find(s=>s.id===fieldId),filled=!!field&&selected.attachments[field.id]!=='standard',tile=element('button','loadout-attachment');tile.type='button';tile.dataset.attachmentSlot=String(index);tile.dataset.slotOwner=slot.id;
   if(filled)tile.dataset.loadoutAttachment=field.id;
   tile.setAttribute('aria-label',fieldId==='optic'?'Visier der '+slot.name+' ändern':filled?field.name+' der '+slot.name+' ersetzen oder entfernen':'Freier Aufsatzplatz '+(index+1)+' der '+slot.name);
   tile.setAttribute('aria-controls','picker-workbench');tile.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='attachment'&&picker.slotIndex===index));
   tile.classList.toggle('attachment-equipped',filled);tile.classList.toggle('attachment-empty',!filled);
   tile.title=filled?field.name+': '+(selected.attachments[field.id]==='rdo01'?'RDO-01 Rotpunkt':selected.attachments[field.id]):fieldId==='optic'?'Visier auswählen':'Aufsatz auswählen';
   tile.innerHTML=filled?slotIcon(field.id):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
   tile.addEventListener('click',()=>openPicker(slot.id,'attachment',fieldId,index));return tile;
  };
  opticGroup.append(makeTile('optic','optic'));
  for(let index=0;index<attachmentLimit(w.id);index++)grid.append(makeTile(equipped[index]||null,index));
  upgradeGroup.append(grid);fields.append(opticGroup,upgradeGroup);
  body.append(card,fields);row.append(heading,body);row.addEventListener('focusin',()=>previewWeaponSlot(slot.id));list.append(row);
 }
 updateOverviewSelection();renderChoices();
}
function openPicker(owner,kind,field=null,slotIndex=0,trigger='tile'){
 if(screen!=='edit'||!weaponSlots.some(s=>s.id===owner)||kind==='attachment'&&field!==null&&!slotsForWeapon(selection(owner).weapon).some(s=>s.id===field))return;
 leaveFreeView();previewWeaponSlot(owner);
 if(picker?.owner===owner&&picker.kind===kind&&picker.slotIndex===slotIndex){closePicker(true);return;}
 picker={classIndex:editingClassIndex,owner,kind,field,replaceField:field&&selection(owner).attachments[field]!=='standard'?field:null,slotIndex,trigger,weapon:selection(owner).weapon,group:classForWeapon(selection(owner).weapon).id};
 renderOverview();
 picker.previewWeapon=selection(owner).weapon;window.scrollTo(0,0);($('picker-options').querySelector('[aria-pressed=true]')||$('picker-options').querySelector('button'))?.focus({preventScroll:true});
}
function closePicker(focus=false){
 const previous=picker;leaveFreeView();picker=null;renderOverview();updateCaption();syncSelectedPreview();
 if(focus&&previous){const target=previous.kind==='weapon'?document.querySelector('[data-weapon-slot="'+previous.owner+'"]'):previous.trigger==='heading'?document.querySelector('[data-open-attachment-menu="'+(previous.slotIndex==='optic'?'optic':'general')+'"][data-slot-owner="'+previous.owner+'"]'):document.querySelector('[data-slot-owner="'+previous.owner+'"][data-attachment-slot="'+previous.slotIndex+'"]');target?.focus({preventScroll:true});if(previous.kind==='attachment')target?.scrollIntoView({block:'nearest'});}
}
function displaySelection(){
 const actual=selection(activeWeaponSlot);
 if(picker?.kind==='weapon'&&picker.owner===activeWeaponSlot&&weaponAllowedInSlot(picker.previewWeapon,picker.owner))return {weapon:picker.previewWeapon,attachments:picker.previewWeapon===actual.weapon?actual.attachments:defaults(picker.previewWeapon)};
 return actual;
}
function syncPickerLayout(){
 const open=screen==='edit'&&!!picker;
 document.body.classList.toggle('picker-mode',open);document.body.classList.toggle('weapon-menu',open&&picker.kind==='weapon');
 $('picker-workbench').hidden=!open;$('loadout-overview').hidden=screen!=='edit'||open;$('class-management').hidden=screen!=='edit'||open;
 const host=$('loadout-preview-host'),destination=open?$('picker-preview-host'):$('loadout-overview').querySelector('.loadout-layout');
 if(host.parentElement!==destination)destination.append(host);
}
function pickerContextMatches(context){
 return screen==='edit'&&picker?.kind===context.kind&&editingClassIndex===context.classIndex&&picker.classIndex===context.classIndex&&picker.owner===context.owner&&picker.weapon===context.weapon&&picker.replaceField===context.replaceField&&picker.slotIndex===context.slotIndex&&picker.group===context.group&&selection(context.owner).weapon===context.weapon;
}
function pickerDetail(title,status=''){
 $('picker-item-title').textContent=title;$('picker-item-status').textContent=status;$('picker-item-status').hidden=!status;
}
function previewCandidate(context,id){
 if(!pickerContextMatches(context)||!weaponAllowedInSlot(id,context.owner)||picker.previewWeapon===id)return;
 picker.previewWeapon=id;const w=weapons.find(w=>w.id===id);pickerDetail(w.name,w.role);updateCaption();syncSelectedPreview();
}
function focusMenuChoice(field,value){
 $('picker-options').querySelector('[data-menu-field="'+field+'"][data-choice-value="'+value+'"]')?.focus({preventScroll:true});
}
function renderChoices(){if(picker)renderPickerMenu();}
function renderPickerMenu(){
 const context={...picker},w=weaponFor(context.owner),selected=selection(context.owner),optic=context.slotIndex==='optic';
 if(!pickerContextMatches(context))return;
 const tabs=$('picker-class-tabs'),list=$('picker-options');tabs.replaceChildren();list.replaceChildren();list.onkeydown=null;tabs.hidden=context.kind!=='weapon';
 $('picker-title').textContent=context.kind==='weapon'?(context.owner==='primary'?'Primär':'Sekundär'):w.name+' · '+(optic?'Visier':'Aufsätze');
 list.className=context.kind==='weapon'?'picker-weapon-list':'picker-attachment-grid';
 if(context.kind==='weapon'){
  const groups=classesForOwner(context.owner);tabs.setAttribute('aria-label','Waffenklassen');
  for(const group of groups){
   const tab=element('button','picker-class-tab',group.name);tab.type='button';tab.dataset.pickerClass=group.id;tab.id='picker-'+context.owner+'-'+group.id;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','picker-options');tab.setAttribute('aria-selected',String(picker.group===group.id));tab.tabIndex=picker.group===group.id?0:-1;tab.addEventListener('click',()=>changePickerClass(group.id));
   tab.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=groups.findIndex(c=>c.id===group.id),next=e.key==='Home'?0:e.key==='End'?groups.length-1:(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length;changePickerClass(groups[next].id);});tabs.append(tab);
  }
  list.setAttribute('role','tabpanel');list.setAttribute('aria-labelledby','picker-'+context.owner+'-'+picker.group);
  const members=groups.find(g=>g.id===picker.group)?.weapons||[];
  for(const candidate of weapons.filter(item=>members.includes(item.id)&&weaponAllowedInSlot(item.id,context.owner))){
   const button=element('button','picker-weapon-row');button.type='button';button.dataset.pickWeapon=candidate.id;button.setAttribute('aria-pressed',String(selected.weapon===candidate.id));button.setAttribute('aria-label',candidate.name);
   const image=element('img');image.src=candidate.image;image.width=934;image.height=366;image.alt='';button.append(image,element('strong',null,candidate.name));
   const inspect=()=>previewCandidate(context,candidate.id);button.addEventListener('pointerenter',inspect);button.addEventListener('focus',inspect);button.addEventListener('click',()=>{if(pickerContextMatches(context))chooseWeapon(context.classIndex,context.owner,candidate.id);});list.append(button);
  }
  list.onkeydown=e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();};
  const displayed=currentWeapon();pickerDetail(displayed.name,displayed.role);return;
 }
 list.setAttribute('role','group');list.setAttribute('aria-label',optic?'Visiere':'Aufsätze');list.removeAttribute('aria-labelledby');
 const entries=[];
 if(!optic)entries.push({key:'empty',field:null,value:null,label:'Ohne',empty:true,disabled:false,selected:!context.replaceField});
 for(const field of slotsForWeapon(w.id).filter(s=>optic?s.id==='optic':s.id!=='optic')){
  for(const option of optionsFor(w,field).filter(o=>optic||o.id!=='standard')){
   const proposal=option.disabled?null:planAttachmentChange(w.id,selected.attachments,field.id,option.id,context.replaceField);
   entries.push({key:field.id+':'+option.id,field:field.id,value:option.id,label:option.disabled&&!optic?field.name:option.label,disabled:!!option.disabled||!!proposal&&!proposal.ok,status:option.disabled?'Später':proposal&&!proposal.ok?'Bereits belegt':'',selected:selected.attachments[field.id]===option.id&&(optic||context.replaceField===field.id)});
  }
 }
 for(const entry of entries){
  const button=element('button','picker-attachment-tile');button.type='button';button.dataset.menuField=entry.field||'empty';button.dataset.choiceValue=entry.value||'empty';button.setAttribute('aria-disabled',String(entry.disabled));button.setAttribute('aria-pressed',String(entry.selected));
  button.innerHTML=entry.empty?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>':slotIcon(entry.field);
  if(entry.disabled){const lock=element('span','picker-lock');lock.setAttribute('aria-hidden','true');lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';button.append(lock);}
  button.append(element('strong',null,entry.label));
  const inspect=()=>{if(!pickerContextMatches(context))return;picker.menuFocus=entry.key;for(const item of list.children)item.classList.toggle('menu-focused',item===button);pickerDetail(entry.label,entry.status||(entry.selected?'Ausgerüstet':''));};
  button.addEventListener('pointerenter',inspect);button.addEventListener('focus',inspect);
  button.addEventListener('click',()=>{if(!pickerContextMatches(context))return;inspect();if(entry.disabled)return;if(entry.empty){if(context.replaceField)removeAttachment(context.classIndex,context.owner,context.weapon,context.replaceField);else closePicker(true);return;}picker.field=entry.field;chooseAttachment(context.classIndex,context.owner,context.weapon,context.replaceField,entry.field,entry.value);});list.append(button);
 }
 const entry=entries.find(e=>e.key===picker.menuFocus)||entries.find(e=>e.selected)||entries[0];if(entry)pickerDetail(entry.label,entry.status||(entry.selected?'Ausgerüstet':''));
 list.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length,delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowUp'?-cols:cols,next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+delta+buttons.length)%buttons.length;buttons[next].focus();};
}
function changePickerClass(id){
 if(picker?.kind!=='weapon'||!classesForOwner(picker.owner).some(c=>c.id===id))return;
 picker.group=id;picker.previewWeapon=weaponClasses.find(g=>g.id===id).weapons.find(w=>weaponAllowedInSlot(w,picker.owner));renderChoices();updateCaption();syncSelectedPreview();$('picker-'+picker.owner+'-'+id)?.focus({preventScroll:true});
}
function chooseAttachment(expectedClass,owner,expectedWeapon,expectedReplace,field,value){
 const selected=selection(owner),w=weaponFor(owner),info=slotsForWeapon(w.id).find(s=>s.id===field);
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.kind!=='attachment'||picker.field!==field||picker.replaceField!==expectedReplace||selected.weapon!==expectedWeapon||!info||!optionsFor(w,info).some(o=>o.id===value&&!o.disabled))return;
 const change=planAttachmentChange(w.id,selected.attachments,field,value,expectedReplace);
 if(!change.ok){toast(change.reason);return;}
 leaveFreeView();selected.attachments=change.attachments;activeWeaponSlot=owner;picker.replaceField=value==='standard'?null:field;picker.slotIndex=field==='optic'?'optic':value==='standard'?change.count:equippedAttachments(w.id,selected.attachments).indexOf(field);renderOverview();updateCaption();syncSelectedPreview();dirty();focusMenuChoice(field,value);
}
function removeAttachment(expectedClass,owner,expectedWeapon,field){
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.replaceField!==field||selection(owner).weapon!==expectedWeapon)return;
 const change=planAttachmentChange(expectedWeapon,selection(owner).attachments,field,'standard',field);
 if(!change.ok){toast(change.reason);return;}
 leaveFreeView();selection(owner).attachments=change.attachments;activeWeaponSlot=owner;picker.replaceField=null;picker.field=field==='optic'?'optic':null;picker.slotIndex=field==='optic'?'optic':change.count;renderOverview();updateCaption();syncSelectedPreview();dirty();focusMenuChoice('empty','empty');
}
function chooseWeapon(expectedClass,owner,id){
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.kind!=='weapon'||!weaponAllowedInSlot(id,owner)||!weaponClasses.find(c=>c.id===picker.group)?.weapons.includes(id))return;
 const selected=selection(owner);leaveFreeView();activeWeaponSlot=owner;if(selected.weapon!==id){selected.weapon=id;selected.attachments=defaults(id);dirty();}
 picker.weapon=id;picker.previewWeapon=id;renderOverview();updateCaption();syncSelectedPreview();$('picker-options').querySelector('[data-pick-weapon="'+id+'"]')?.focus({preventScroll:true});
}
function updateCaption(){
 const w=currentWeapon();$('weapon-title').textContent=w.name;$('weapon-category').textContent=w.category.toLocaleUpperCase('de-DE');
 $('weapon-config').textContent=displaySelection().attachments.optic==='rdo01'?'RDO-01':'';$('aim-view').hidden=!(w.id==='m4'&&displaySelection().attachments.optic==='rdo01');$('model-poster').src=w.image;$('model-poster').alt=w.name+'-Spielmodell';renderCatalog();
}
function updateViewUi(){
 const rotating=!!preview?.controls.enabled,aiming=!!preview?.aiming,panel=document.querySelector('.preview-panel');panel.classList.toggle('inspecting',rotating);panel.classList.toggle('aiming',aiming);
 for(const id of ['reset-view','flip-view']){$(id).hidden=aiming;$(id).disabled=!modelReady;}
 $('aim-view').textContent=aiming?'3D':'Rotpunkt';$('aim-view').setAttribute('aria-pressed',String(aiming));$('aim-view').disabled=!modelReady;
 $('view-hint').textContent=aiming?'Rotpunkt als Zielreferenz · Esc zur 3D-Ansicht':'Ziehen zum Drehen · Mausrad zum Zoomen';
 $('canvas-host').setAttribute('aria-label',aiming?'Rotpunktblick. Mausrad zoomt. Escape kehrt zur drehbaren 3D-Ansicht zurück.':'Drehbare 3D-Ansicht. Ziehen oder Pfeiltasten drehen, Mausrad oder Plus und Minus zoomen.');
}
function syncSelectedPreview(){
 ensurePreview();preview?.setOverviewMode(true);const selected=displaySelection();
 if(preview?.weapon?.id===selected.weapon&&!previewFailed){if(JSON.stringify(preview.equipment)!==JSON.stringify(selected.attachments))preview.configure(selected.attachments);if(preview.model){modelReady=true;preview.fit();}updateViewUi();return;}
 modelReady=false;updateViewUi();$('model-poster').hidden=false;$('model-loading').hidden=false;preview?.load(currentWeapon(),selected.attachments);
}
function renderCatalog(){
 $('catalog-list').replaceChildren();$('catalog-scope').textContent=classForWeapon(currentWeapon().id).name+' · '+slotsForWeapon(currentWeapon().id).length+' Kategorien';
 for(const s of slotsForWeapon(currentWeapon().id)){const card=element('article','catalog-card');card.innerHTML=slotIcon(s.id);card.append(element('h3',null,s.name),element('p',null,s.description),element('span',null,s.id==='optic'?'RDO-01 für M4 vorhanden':s.planned+' · in Vorbereitung'));$('catalog-list').append(card);}
}
function refreshSaved(){
 const select=$('saved-classes');select.replaceChildren();const first=element('option',null,'Vorlagen ('+saved.length+')');first.value='';select.append(first);for(const record of saved){const option=element('option',null,record.name);option.value=record.id;select.append(option);}select.value='';
}
function renderAll(){updateEditingHeading();$('class-name').value=classLoadout.name;renderOverview();updateCaption();refreshSaved();$('save-class').disabled=!classLoadout.name.trim();syncSelectedPreview();}
$('class-name').addEventListener('input',e=>{if(screen!=='edit')return;classLoadout.name=e.target.value;dirty();});
$('save-class').addEventListener('click',()=>{
 if(screen!=='edit')return;const name=classLoadout.name.trim();if(!name){$('class-name').focus();return;}
 const copy=validClass({...classLoadout,name,id:classLoadout.id||crypto.randomUUID()}),next=saved.filter(r=>r.id!==copy.id);next.push(copy);
 try{localStorage.setItem(STORE,JSON.stringify(next));localStorage.setItem(DRAFT,JSON.stringify(copy));saved=next;classLoadout=copy;persistClassBank();renderOverview();refreshSaved();$('save-state').textContent='Gespeichert';toast('Gespeichert');}
 catch{toast('Speichern ist in diesem Browser nicht verfügbar. Deine aktuelle Auswahl bleibt erhalten.');}
});
$('saved-classes').addEventListener('change',e=>{
 if(screen!=='edit')return;const selected=saved.find(r=>r.id===e.target.value);if(!selected)return;
 leaveFreeView();const targetId=classLoadout.id;classLoadout=validClass(selected);classLoadout.id=targetId;activeWeaponSlot='primary';picker=null;classBank[editingClassIndex]=classLoadout;renderAll();dirty();toast('Zusammenstellung in Klasse '+(editingClassIndex+1)+' übernommen.');
});
$('new-class').addEventListener('click',()=>{
 if(screen!=='edit')return;leaveFreeView();const id=classLoadout.id;classLoadout=newClass('Klasse '+(editingClassIndex+1));classLoadout.id=id;classBank[editingClassIndex]=classLoadout;activeWeaponSlot='primary';picker=null;renderAll();dirty();
});
$('picker-back').addEventListener('click',()=>closePicker(true));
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
Object.defineProperty(window,'fpsEditor',{value:Object.freeze({snapshot(){return {loadout:JSON.parse(JSON.stringify({id:classLoadout.id,name:classLoadout.name,...selection(activeWeaponSlot)})),classLoadout:JSON.parse(JSON.stringify(classLoadout)),pageView:screen==='classes'?'classes':picker?.kind||'overview',screen,previewClassIndex,editingClassIndex,classBank:JSON.parse(JSON.stringify(classBank)),activeWeaponSlot,activeSlot:picker?.field||'optic',picker:picker?{...picker}:null,activeClass:classForWeapon(currentWeapon().id).id,visibleWeaponIds:[...document.querySelectorAll('[data-pick-weapon]')].map(e=>e.dataset.pickWeapon),visibleSlots:slotsForWeapon(currentWeapon().id).map(s=>s.id),connectors:[],savedCount:saved.length,modelReady,preview:preview?.snapshot()??null};}})});
