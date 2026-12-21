import {weapons,weaponClasses,classForWeapon,availableSlots,defaults,attachmentLimit,weaponAllowedInSlot,equippedAttachments,planAttachmentChange,upgrades,weaponImage,upgradeOptions,selectedUpgrade} from './data.js?v=48';
import {weaponSlots,CLASS_STORE as STORE,CLASS_DRAFT as DRAFT,LEGACY_STORE,LEGACY_DRAFT,newClass,validClass} from './loadout.js?v=48';
import {CLASS_BANK_STORE,CLASS_COUNT,createClassBank} from './class-bank.js?v=48';
import {bonusSummary,initBonuses} from './bonus-ui.js?v=48';
import {equipmentItems,equipmentSlots,equipmentFor} from './equipment.js?v=34';
import {WeaponPreview} from './preview.js?v=46';
import {openPistolTest} from './p17-test.js?v=39';
const $=id=>document.getElementById(id);
let classLoadout=newClass(),activeWeaponSlot='primary',saved=[],picker=null;
let activeEquipmentSlot=null;
let classBank=[],screen='classes',previewClassIndex=0,editingClassIndex=0,initialDraft=null;
let preview=null,toastTimer,modelReady=false,previewFailed=false;
let navigationTransition=null,transitionPhase='none',pendingBack=false,deferredPreviewReset=null;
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
const equipmentView=()=>picker?.kind==='equipment'||!!activeEquipmentSlot;
const currentAsset=()=>equipmentView()?equipmentFor(activeEquipmentSlot,picker?.kind==='equipment'?picker.previewEquipmentId:classLoadout.equipment[activeEquipmentSlot])??null:currentWeapon();
const classesForOwner=owner=>weaponClasses.filter(group=>group.weapons.some(id=>weaponAllowedInSlot(id,owner)));
const element=(tag,css,text)=>{const e=document.createElement(tag);if(css)e.className=css;if(text!==undefined)e.textContent=text;return e;};
function attachmentArtwork(parent,weaponId,field,value){
 const source=selectedUpgrade(weaponId,field,value)?.image;
 if(!source)return;
 const img=element('img','part-render');img.alt='';img.src=source;img.width=img.height=640;parent.append(img);
}
function weaponArtwork(card,w,attachments){
 card.dataset.weapon=w.id;
 card.classList.toggle('paired-pistols',w.id==='p17'&&attachments?.akimbo==='akimbo');
 const image=element('img');image.src=weaponImage(w,attachments);image.width=934;image.height=366;image.alt='';
 const level=element('span','weapon-level');level.setAttribute('aria-label','Level 1');level.append(element('span',null,'LEVEL'),element('strong',null,'1'));
 const caption=element('span','weapon-slot-details');caption.append(element('strong',null,w.name));card.append(image,level,caption);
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
function previewClass(index,internal=false){
 if(navigationTransition&&!internal)return;
 if(screen!=='classes'||index<0||index>=CLASS_COUNT)return;
 previewClassIndex=index;classLoadout=classBank[index];activeWeaponSlot='primary';activeEquipmentSlot=null;
 for(const button of $('class-list').querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.classIndex)===index));
 const summary=$('class-summary');summary.replaceChildren();
 const heading=element('div','class-summary-heading'),titles=element('div');
 titles.append(element('h2',null,classLoadout.name||'Klasse '+(index+1)));
 heading.append(titles);summary.append(heading);
 const layout=element('div','class-preview-layout'),equipment=element('div','class-preview-equipment');
 const plus='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
 for(const slot of weaponSlots){
  const selected=classLoadout.weapons[slot.id],w=weapons.find(w=>w.id===selected.weapon),row=element('article','class-preview-row');row.dataset.summaryWeaponSlot=slot.id;
  row.append(element('h3',null,slot.id==='primary'?'Primär':'Sekundär'));
  const art=element('div','preview-weapon-tile');art.setAttribute('role','img');art.setAttribute('aria-label',w.name);weaponArtwork(art,w,selected.attachments);row.append(art);
  const groups=element('div','preview-attachment-groups'),extras=equippedAttachments(w.id,selected.attachments);
  for(const [label,fields] of [['Visier',['optic']],['Aufsätze',Array.from({length:attachmentLimit(w.id,classLoadout.bonuses)},(_,i)=>extras[i]||null)]]){
   const group=element('div','preview-slot-group');group.classList.toggle('preview-general-slots',label==='Aufsätze');group.append(element('h4',null,label));const cells=element('div','preview-slot-cells');
   for(const [index,field] of fields.entries()){
    const filled=field&&selected.attachments[field]!=='standard',cell=element('span','preview-slot');
    if(label==='Aufsätze'&&index>=attachmentLimit(w.id))cell.classList.add('bonus-slot');
    cell.classList.toggle('equipped',!!filled);cell.dataset.summaryField=field||'empty';cell.setAttribute('role','img');
    cell.setAttribute('aria-label',filled?selectedUpgrade(w.id,field,selected.attachments[field]).label:'Leer');
    if(filled)attachmentArtwork(cell,w.id,field,selected.attachments[field]);else cell.innerHTML=plus;
    cells.append(cell);
   }
   group.append(cells);groups.append(group);
  }
  row.append(groups);equipment.append(row);
 }
 const gear=element('div','preview-equipment');gear.append(element('h3',null,'Ausrüstung'));
 for(const {id,label} of equipmentSlots){
  const slot=element('div','preview-future-slot'),cell=element('span','preview-slot'),item=equipmentFor(id,classLoadout.equipment[id]);
  cell.setAttribute('role','img');cell.setAttribute('aria-label',item?.name||'Ohne');
  if(item){
   cell.classList.add('equipment-summary');const image=element('img');image.src=item.image;image.alt='';image.width=image.height=600;cell.append(image);cell.dataset.summaryEquipment=item.id;
  }else cell.innerHTML=plus;
  slot.append(element('h4',null,label),cell);gear.append(slot);
 }
 const summaryBonus=element('div','preview-future-slot summary-bonus');
 summaryBonus.append(element('h4',null,'Boni'),bonusSummary(classLoadout.bonuses));
 gear.append(summaryBonus);equipment.append(gear);
 const primary=weapons.find(w=>w.id===classLoadout.weapons.primary.weapon),hero=element('div','class-preview-hero'),heroTitle=element('h3',null,primary.name),image=element('img');image.src=weaponImage(primary,classLoadout.weapons.primary.attachments);image.width=934;image.height=366;image.alt=primary.name;hero.append(heroTitle,image);
 layout.append(equipment,hero);summary.append(layout);
}
function finishScreenChange(transition){
 if(navigationTransition!==transition)return;
 navigationTransition=null;transitionPhase='none';delete document.documentElement.dataset.screenDirection;
 const reset=deferredPreviewReset;deferredPreviewReset=null;
 if(reset!==null&&screen==='edit'&&!pendingBack)syncSelectedPreview(reset);
}
function changeScreen(update,direction){
 if(navigationTransition)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced){update();return;}
 document.documentElement.dataset.screenDirection=direction;
 if(document.startViewTransition){
  transitionPhase='capture';const transition=document.startViewTransition(update);navigationTransition=transition;
  transition.ready.then(()=>{if(navigationTransition===transition)transitionPhase='running';}).catch(()=>{});
  transition.finished.catch(()=>{}).finally(()=>finishScreenChange(transition));
 }else{
  transitionPhase='capture';update();const surface=screen==='classes'?document.querySelector('.class-preview-layout'):document.querySelector('#loadout-overview .loadout-layout');
  const animation=surface?.animate([{transform:'translateX('+(direction==='forward'?160:-160)+'px)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:640,easing:'cubic-bezier(.22,.61,.36,1)'});
  if(animation){navigationTransition=animation;transitionPhase='running';animation.finished.catch(()=>{}).finally(()=>finishScreenChange(animation));}else finishScreenChange(null);
 }
}
function showClassChooser(focus=false){if(screen==='classes')showClassChooserNow(focus);else changeScreen(()=>showClassChooserNow(focus),'back');}

function showClassChooserNow(focus=false){
 leaveFreeView();screen='classes';document.body.classList.remove('editing-class');picker=null;previewClassIndex=editingClassIndex;classLoadout=classBank[previewClassIndex];activeWeaponSlot='primary';activeEquipmentSlot=null;
 syncPickerLayout();
 $('loadout-overview').hidden=true;$('class-management').hidden=true;$('class-chooser').hidden=false;$('editor-location').textContent='Klassen';document.querySelector('.skip-link').href='#class-chooser';
 renderClassList();previewClass(previewClassIndex,true);if(focus)$('class-list').querySelector('[data-class-index="'+previewClassIndex+'"]').focus({preventScroll:true});
}
function enterClass(index){if(index<0||index>=CLASS_COUNT||screen!=='classes')return;changeScreen(()=>enterClassNow(index),'forward');}
function enterClassNow(index){
 if(index<0||index>=CLASS_COUNT)return;
 leaveFreeView();editingClassIndex=index;previewClassIndex=index;classLoadout=classBank[index];activeWeaponSlot='primary';activeEquipmentSlot=null;picker=null;screen='edit';document.body.classList.add('editing-class');
 $('class-chooser').hidden=true;$('loadout-overview').hidden=false;$('class-management').hidden=false;document.querySelector('.skip-link').href='#loadout-overview';
 renderAll();const record=saved.find(r=>r.id&&r.id===classLoadout.id);
 $('save-state').textContent=record&&record.name===classLoadout.name&&JSON.stringify(record.weapons)===JSON.stringify(classLoadout.weapons)&&JSON.stringify(record.equipment)===JSON.stringify(classLoadout.equipment)&&record.bonuses.every((id,i)=>id===classLoadout.bonuses[i])?'Gespeichert':'Ungespeichert';
 $('loadout-title').focus({preventScroll:true});
}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function persistClassBank(){
 classLoadout.id=classLoadout.id||crypto.randomUUID();
 const copy=validClass({...classLoadout,name:classLoadout.name.trim()||'Klasse '+(editingClassIndex+1)}),next=saved.filter(r=>r.id!==copy.id);next.push(copy);
 const bank=[...classBank];bank[editingClassIndex]=copy;
 const writes=[[STORE,JSON.stringify(next)],[CLASS_BANK_STORE,JSON.stringify({version:1,classes:bank})],[DRAFT,JSON.stringify(copy)]],previous=new Map(),written=[];
 try{
  for(const [key] of writes)previous.set(key,localStorage.getItem(key));
  for(const [key,value] of writes){localStorage.setItem(key,value);written.push(key);}
  classLoadout=copy;classBank=bank;saved=next;$('save-state').textContent='Gespeichert';refreshSaved();return true;
 }catch{
  for(const key of written.reverse()){try{const old=previous.get(key);if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);}catch{}}
  classBank[editingClassIndex]=classLoadout;$('save-state').textContent='Speichern nicht verfügbar';return false;
 }
}
function dirty(){
 if(screen!=='edit')return false;
 updateEditingHeading();return persistClassBank();
}
function leaveFreeView(){if(preview?.aiming)preview.toggleAim();if(preview?.inspecting)preview.setInspecting(false);}
function previewWeaponSlot(id){
 if(screen!=='edit'||id===activeWeaponSlot&&!activeEquipmentSlot||!weaponSlots.some(s=>s.id===id))return;
 leaveFreeView();activeEquipmentSlot=null;activeWeaponSlot=id;updateOverviewSelection();updateCaption();syncSelectedPreview(true);
}
function updateOverviewSelection(){
 for(const row of document.querySelectorAll('[data-loadout-slot]'))row.classList.toggle('loadout-row-selected',!activeEquipmentSlot&&row.dataset.loadoutSlot===activeWeaponSlot);
 for(const button of document.querySelectorAll('[data-preview-slot]'))button.setAttribute('aria-pressed',String(!activeEquipmentSlot&&button.dataset.previewSlot===activeWeaponSlot));
 for(const {id} of equipmentSlots)$(id+'-equipment').classList.toggle('equipment-selected',id===activeEquipmentSlot);
}
function renderOverview(){
 syncPickerLayout();
 const list=$('weapon-slots');list.replaceChildren();
 for(const slot of weaponSlots){
  const selected=selection(slot.id),w=weaponFor(slot.id);
  const row=element('section','loadout-weapon-row');row.dataset.loadoutSlot=slot.id;row.setAttribute('aria-labelledby','loadout-row-'+slot.id);
  const heading=element('div','loadout-row-heading'),title=element('h3',null,slot.id==='primary'?'Primär':'Sekundär');title.id='loadout-row-'+slot.id;
  const view=element('button','loadout-preview-button');view.type='button';view.dataset.previewSlot=slot.id;view.setAttribute('aria-label',slot.name+' in der Vorschau ansehen');const shortcut=slot.id==='primary'?'1':'2';view.title='3D · '+shortcut;view.setAttribute('aria-keyshortcuts',shortcut);view.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const showPreview=()=>{
   previewWeaponSlot(slot.id);
   if(matchMedia('(max-width:980px)').matches)$('loadout-preview-host').scrollIntoView({block:'start'});
  };
  view.addEventListener('click',showPreview);heading.append(title,view);
  row.addEventListener('click',event=>{if(!event.target.closest('button'))showPreview();});
  const body=element('div','loadout-row-body'),card=element('button','weapon-slot-card');card.type='button';card.dataset.weaponSlot=slot.id;card.setAttribute('aria-label',slot.name+': '+w.name+' ändern');card.setAttribute('aria-controls','picker-workbench');card.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='weapon'));weaponArtwork(card,w,selected.attachments);card.addEventListener('click',()=>openPicker(slot.id,'weapon'));
  const fields=element('div','loadout-attachments'),equipped=equippedAttachments(w.id,selected.attachments);
  // The weapon class sets capacity. The catalog only decides whether a picker can open.
  const count=attachmentLimit(w.id,classLoadout.bonuses),available=availableSlots(w.id);
  const hasOptic=available.some(s=>s.id==='optic'),hasExtras=available.some(s=>s.id!=='optic');
  const opticGroup=element('div','attachment-slot-group optic-slot-group'),upgradeGroup=element('div','attachment-slot-group upgrade-slot-group');
  const opticHeading=element('h4',null,'Visier'),upgradeHeading=element('h4',null,'Aufsätze');opticHeading.id='optic-heading-'+slot.id;upgradeHeading.id='upgrade-heading-'+slot.id;
  for(const [heading,field,index] of [[opticHeading,'optic','optic'],[upgradeHeading,equipped.length<count?null:equipped[0],equipped.length<count?equipped.length:0]]){
   if(!(index==='optic'?hasOptic:hasExtras))continue;
   const label=heading.textContent;heading.replaceChildren();const open=element('button','attachment-heading-button',label);open.type='button';open.dataset.openAttachmentMenu=field==='optic'?'optic':'general';open.dataset.slotOwner=slot.id;open.setAttribute('aria-controls','picker-workbench');open.addEventListener('click',()=>openPicker(slot.id,'attachment',field,index,'heading'));heading.append(open);
  }
  opticGroup.setAttribute('role','group');opticGroup.setAttribute('aria-labelledby',opticHeading.id);opticGroup.append(opticHeading);
  upgradeGroup.setAttribute('role','group');upgradeGroup.setAttribute('aria-labelledby',upgradeHeading.id);upgradeGroup.append(upgradeHeading);
  const grid=element('div','upgrade-slot-grid');
  const makeTile=(fieldId,index)=>{
   const field=available.find(s=>s.id===fieldId),filled=!!field&&selected.attachments[field.id]!=='standard',tile=element('button','loadout-attachment');tile.type='button';tile.dataset.attachmentSlot=String(index);tile.dataset.slotOwner=slot.id;
   if(index!=='optic'&&index>=attachmentLimit(w.id))tile.classList.add('bonus-slot');
   if(filled)tile.dataset.loadoutAttachment=field.id;
   tile.setAttribute('aria-label',fieldId==='optic'?'Visier der '+slot.name+' ändern':filled?field.name+' der '+slot.name+' ersetzen oder entfernen':'Freier Aufsatzplatz '+(index+1)+' der '+slot.name);
   tile.setAttribute('aria-controls','picker-workbench');tile.setAttribute('aria-expanded',String(picker?.owner===slot.id&&picker.kind==='attachment'&&picker.slotIndex===index));
   tile.classList.toggle('attachment-equipped',filled);tile.classList.toggle('attachment-empty',!filled);
   tile.title=filled?selectedUpgrade(w.id,field.id,selected.attachments[field.id]).label:fieldId==='optic'?'Visier auswählen':'Aufsatz auswählen';
   if(filled){
    attachmentArtwork(tile,w.id,field.id,selected.attachments[field.id]);
    tile.setAttribute('aria-label',tile.title+' der '+slot.name+' ändern');
    tile.title+=' · Rechtsklick zum Entfernen';
    tile.addEventListener('contextmenu',event=>{
     if(event.button!==2||event.pointerType==='touch'||!tile.isConnected||picker||screen!=='edit')return;
     event.preventDefault();
     const current=selection(slot.id);
     if(current.weapon!==w.id||current.attachments[field.id]!==selected.attachments[field.id])return;
     const change=planAttachmentChange(w.id,current.attachments,field.id,'standard',field.id,classLoadout.bonuses);
     if(!change.ok)return;
     current.attachments=change.attachments;
     leaveFreeView();activeWeaponSlot=slot.id;activeEquipmentSlot=null;
     dirty();renderOverview();updateCaption();syncSelectedPreview();
     const empty=field.id==='optic'?'optic':change.count;
     list.querySelector('[data-slot-owner="'+slot.id+'"][data-attachment-slot="'+empty+'"]')?.focus({preventScroll:true});
    });
   }else tile.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
   tile.disabled=!(index==='optic'?hasOptic:hasExtras);
   if(tile.disabled){
    tile.title=index==='optic'?'Keine Visiere verfügbar':'Keine Aufsätze verfügbar';
    tile.removeAttribute('aria-controls');tile.removeAttribute('aria-expanded');
   }else tile.addEventListener('click',()=>openPicker(slot.id,'attachment',fieldId,index));
   return tile;
  };
  opticGroup.append(makeTile('optic','optic'));
  for(let index=0;index<count;index++)grid.append(makeTile(equipped[index]||null,index));
  upgradeGroup.append(grid);fields.append(opticGroup,upgradeGroup);
  body.append(card,fields);row.append(heading,body);row.addEventListener('focusin',()=>previewWeaponSlot(slot.id));list.append(row);
 }
 for(const slot of equipmentSlots)renderEquipmentSlot(slot);
 bonuses.refresh();
 updateOverviewSelection();renderChoices();
}
function renderEquipmentSlot(slot){
 const button=$(slot.id+'-equipment'),item=equipmentFor(slot.id,classLoadout.equipment[slot.id]);button.replaceChildren();
 button.setAttribute('aria-label',slot.name+': '+(item?.name||'Ohne')+' ändern');button.setAttribute('aria-expanded',String(picker?.kind==='equipment'&&picker.owner===button.id));button.dataset.equippedEquipment=item?.id||'';
 if(item){const image=element('img');image.src=item.image;image.alt='';image.width=600;image.height=600;button.append(image,element('strong',null,item.name));}
 else button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
}
function openEquipmentPicker(slot){
 if(screen!=='edit'||picker)return;
 leaveFreeView();activeEquipmentSlot=slot.id;
 const equippedItem=classLoadout.equipment[slot.id];
 picker={kind:'equipment',owner:slot.id+'-equipment',slot:slot.id,classIndex:editingClassIndex,equippedItem,previewEquipmentId:equippedItem||equipmentItems.find(item=>item.slot===slot.id).id};
 renderOverview();updateCaption();syncSelectedPreview(true);window.scrollTo(0,0);
 $('picker-options').querySelector('[data-pick-equipment="'+picker.previewEquipmentId+'"]')?.focus({preventScroll:true});
}
function renderEquipmentPicker(){
 const context={...picker},slot=equipmentSlots.find(s=>s.id===context.slot),equipped=context.equippedItem;
 const tabs=$('picker-class-tabs'),list=$('picker-options');tabs.replaceChildren();tabs.hidden=true;list.replaceChildren();list.className='picker-attachment-grid equipment-picker-grid';list.setAttribute('role','group');list.setAttribute('aria-label',slot.name);list.removeAttribute('aria-labelledby');
 $('picker-title').textContent=slot.name;
 for(const item of [null,...equipmentItems.filter(x=>x.slot===slot.id)]){
  const id=item?.id??null,button=element('button','picker-attachment-tile equipment-choice');button.type='button';button.dataset.pickEquipment=id||'none';button.setAttribute('aria-pressed',String(equipped===id));
  if(item){const image=element('img');image.src=item.image;image.alt='';image.width=600;image.height=600;button.append(image);}
  else button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  button.append(element('strong',null,item?.name||'Ohne'));
  const inspect=()=>{if(!pickerContextMatches(context))return;picker.previewEquipmentId=id;pickerDetail(item?.name||'Ohne',equipped===id?'Ausgerüstet':'');updateCaption();syncSelectedPreview(true);};
  button.addEventListener('pointerenter',inspect);button.addEventListener('focus',inspect);
  button.addEventListener('click',()=>{if(!pickerContextMatches(context))return;classLoadout.equipment[slot.id]=id;dirty();closePicker(true);});list.append(button);
 }
 const item=equipmentFor(slot.id,picker.previewEquipmentId);pickerDetail(item?.name||'Ohne',equipped===(item?.id??null)?'Ausgerüstet':'');
 list.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+buttons.length)%buttons.length;buttons[next].focus();};
}
function openPicker(owner,kind,field=null,slotIndex=0,trigger='tile'){
 if(screen!=='edit'||!weaponSlots.some(s=>s.id===owner)||kind==='attachment'&&field!==null&&!availableSlots(selection(owner).weapon).some(s=>s.id===field))return;
 leaveFreeView();previewWeaponSlot(owner);
 if(picker?.owner===owner&&picker.kind===kind&&picker.slotIndex===slotIndex){closePicker(true);return;}
 picker={classIndex:editingClassIndex,owner,kind,field,replaceField:field&&selection(owner).attachments[field]!=='standard'?field:null,slotIndex,trigger,weapon:selection(owner).weapon,group:classForWeapon(selection(owner).weapon).id};
 picker.previewWeapon=picker.weapon;
 renderOverview();
 updateCaption();syncSelectedPreview(true);window.scrollTo(0,0);($('picker-options').querySelector('[aria-pressed=true]')||$('picker-options').querySelector('button'))?.focus({preventScroll:true});
}
function closePicker(focus=false){
 const previous=picker;leaveFreeView();picker=null;if(previous?.kind==='equipment')activeEquipmentSlot=classLoadout.equipment[previous.slot]?previous.slot:null;renderOverview();updateCaption();syncSelectedPreview(true);
 if(focus&&previous?.kind==='equipment'){$(previous.owner).focus({preventScroll:true});return;}
 if(focus&&previous){const target=previous.kind==='weapon'?document.querySelector('[data-weapon-slot="'+previous.owner+'"]'):previous.trigger==='heading'?document.querySelector('[data-open-attachment-menu="'+(previous.slotIndex==='optic'?'optic':'general')+'"][data-slot-owner="'+previous.owner+'"]'):document.querySelector('[data-slot-owner="'+previous.owner+'"][data-attachment-slot="'+previous.slotIndex+'"]');target?.focus({preventScroll:true});if(previous.kind==='attachment')target?.scrollIntoView({block:'nearest'});}
}
function displaySelection(){
 const actual=selection(activeWeaponSlot);
 // Compare factory models in the weapon picker, even for the equipped weapon.
 if(picker?.kind==='weapon'&&picker.owner===activeWeaponSlot&&weaponAllowedInSlot(picker.previewWeapon,picker.owner))return {weapon:picker.previewWeapon,attachments:defaults(picker.previewWeapon)};
 return actual;
}
function syncPickerLayout(){
 const open=screen==='edit'&&!!picker;
 document.body.classList.toggle('picker-mode',open);document.body.classList.toggle('weapon-menu',open&&picker.kind==='weapon');
 document.body.classList.toggle('equipment-menu',open&&picker.kind==='equipment');document.querySelector('.picker-level').hidden=open&&picker.kind==='equipment';
 $('picker-workbench').hidden=!open;$('loadout-overview').hidden=screen!=='edit'||open;$('class-management').hidden=screen!=='edit'||open;
 const host=$('loadout-preview-host'),destination=open?$('picker-preview-host'):$('loadout-overview').querySelector('.loadout-layout');
 if(host.parentElement!==destination)destination.append(host);
}
function pickerContextMatches(context){
 if(context.kind==='equipment')return screen==='edit'&&picker?.kind==='equipment'&&context.slot===picker.slot&&context.owner===picker.owner&&activeEquipmentSlot===context.slot&&editingClassIndex===context.classIndex&&picker.classIndex===context.classIndex&&classLoadout.equipment[context.slot]===context.equippedItem;
 return screen==='edit'&&picker?.kind===context.kind&&editingClassIndex===context.classIndex&&picker.classIndex===context.classIndex&&picker.owner===context.owner&&picker.weapon===context.weapon&&picker.replaceField===context.replaceField&&picker.slotIndex===context.slotIndex&&picker.group===context.group&&selection(context.owner).weapon===context.weapon;
}
const wrapPartName=label=>label==='Trommelmagazin'?'Trommel\u00admagazin':label==='Magazinerweiterung'?'Magazin\u00aderweiterung':label;
const weaponDetail=w=>w.capacity?w.category+' · '+w.capacity+' Schuss':w.category;
function pickerDetail(title,status=''){
 $('picker-item-title').textContent=wrapPartName(title);$('picker-item-status').textContent=status;$('picker-item-status').hidden=!status;
}
function previewCandidate(context,id){
 if(!pickerContextMatches(context)||!weaponAllowedInSlot(id,context.owner)||picker.previewWeapon===id)return;
 picker.previewWeapon=id;const w=weapons.find(w=>w.id===id);pickerDetail(w.name,weaponDetail(w));updateCaption();syncSelectedPreview();
}
function renderChoices(){if(picker)renderPickerMenu();}
function renderPickerMenu(){
 if(picker.kind==='equipment'){renderEquipmentPicker();return;}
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
   const image=element('img');image.src=weaponImage(candidate);image.width=934;image.height=366;image.alt='';button.append(image,element('strong',null,candidate.name));
   const inspect=()=>previewCandidate(context,candidate.id);button.addEventListener('pointerenter',inspect);button.addEventListener('focus',inspect);button.addEventListener('click',()=>{if(pickerContextMatches(context))chooseWeapon(context.classIndex,context.owner,candidate.id);});list.append(button);
  }
  list.onkeydown=e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();};
  const displayed=currentWeapon();pickerDetail(displayed.name,weaponDetail(displayed));return;
 }
 list.setAttribute('role','group');list.setAttribute('aria-label',optic?'Visiere':'Aufsätze');list.removeAttribute('aria-labelledby');
 // Candidates are detached from the class. Only the click handlers below commit a change.
 const cleared=context.replaceField?planAttachmentChange(w.id,selected.attachments,context.replaceField,'standard',context.replaceField,classLoadout.bonuses).attachments:null;
 const entries=[{field:null,value:null,label:'Ohne',empty:true,disabled:false,selected:!context.replaceField,parts:cleared}];
 for(const field of availableSlots(w.id).filter(s=>optic?s.id==='optic':s.id!=='optic')){
  for(const option of upgradeOptions(w.id,field.id)){
   const proposal=planAttachmentChange(w.id,selected.attachments,field.id,option.id,context.replaceField,classLoadout.bonuses);
   entries.push({field:field.id,value:option.id,label:option.label,parts:proposal.attachments,disabled:!proposal.ok,status:!proposal.ok?'Bereits belegt':option.effect||'',selected:selected.attachments[field.id]===option.id&&(optic||context.replaceField===field.id)});
  }
 }
 const activeEntry=entries.find(entry=>entry.selected)||entries[0];
 let inspected=null,shown=selected.attachments;
 const inspect=entry=>{
  if(inspected===entry||!pickerContextMatches(context))return;
  inspected=entry;
  pickerDetail(entry.label,entry.status||(entry.selected&&!entry.empty?'Ausgerüstet':''));
  const parts=entry.selected||entry.disabled?selected.attachments:entry.parts??selected.attachments;
  if(shown===parts)return;
  shown=parts;
  updatePartCaption(w,parts);
  if(preview?.weapon?.id!==w.id||previewFailed)return;
  const reframe=['akimbo','barrel','ammo','stock'].some(field=>preview.equipment[field]!==parts[field]);
  preview.configure(parts);
  if(reframe)preview.fit();
  updateViewUi();
 };
 for(const entry of entries){
  const button=element('button','picker-attachment-tile');button.type='button';button.dataset.menuField=entry.field||'empty';button.dataset.choiceValue=entry.value||'empty';button.setAttribute('aria-disabled',String(entry.disabled));button.setAttribute('aria-pressed',String(entry.selected));
  if(entry.empty)button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  else attachmentArtwork(button,w.id,entry.field,entry.value);
  if(entry.disabled){const lock=element('span','picker-lock');lock.setAttribute('aria-hidden','true');lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';button.append(lock);}
  button.append(element('strong',null,wrapPartName(entry.label)));
  const restore=()=>{if(button.isConnected&&inspected===entry)inspect(activeEntry);};
  button.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')inspect(entry);});
  button.addEventListener('pointerleave',restore);button.addEventListener('pointercancel',restore);
  button.addEventListener('focus',()=>inspect(entry));button.addEventListener('blur',restore);
  button.addEventListener('click',()=>chooseAttachment(context,entry));list.append(button);
 }
 inspect(activeEntry);
 list.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length,delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowUp'?-cols:cols,next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+delta+buttons.length)%buttons.length;buttons[next].focus();};
}
function changePickerClass(id){
 if(picker?.kind!=='weapon'||!classesForOwner(picker.owner).some(c=>c.id===id))return;
 picker.group=id;picker.previewWeapon=weaponClasses.find(g=>g.id===id).weapons.find(w=>weaponAllowedInSlot(w,picker.owner));renderChoices();updateCaption();syncSelectedPreview(true);$('picker-'+picker.owner+'-'+id)?.focus({preventScroll:true});
}
function chooseAttachment(context,entry){
 if(entry.disabled||!pickerContextMatches(context))return;
 if(entry.selected){closePicker(true);return;}
 const {owner,weapon,replaceField}=context,selected=selection(owner);
 const field=entry.empty?replaceField:entry.field;
 const change=planAttachmentChange(weapon,selected.attachments,field,entry.empty?'standard':entry.value,replaceField,classLoadout.bonuses);
 if(!change.ok){toast(change.reason);return;}
 selected.attachments=change.attachments;
 // Replacing a category can move the part to a different tile in the overview.
 if(field!=='optic')picker.slotIndex=entry.empty?change.count:equippedAttachments(weapon,change.attachments).indexOf(field);
 dirty();
 closePicker(true);
}
function chooseWeapon(expectedClass,owner,id){
 if(screen!=='edit'||editingClassIndex!==expectedClass||picker?.classIndex!==expectedClass||picker.owner!==owner||picker.kind!=='weapon'||!weaponAllowedInSlot(id,owner)||!weaponClasses.find(c=>c.id===picker.group)?.weapons.includes(id))return;
 const selected=selection(owner);leaveFreeView();activeWeaponSlot=owner;if(selected.weapon!==id){selected.weapon=id;selected.attachments=defaults(id);dirty();}
 picker.weapon=id;picker.previewWeapon=id;closePicker(true);
}
function updatePartCaption(w,attachments){
 const optic=upgrades[w?.id]?.optic;
 $('weapon-config').textContent=optic&&attachments?.optic===optic.id?optic.short:'';
 if(w){$('model-poster').src=weaponImage(w,attachments);$('model-poster').alt=w.name+'-Spielmodell';}else $('model-poster').hidden=true;
}
function updateCaption(){
 const w=currentAsset();$('weapon-title').textContent=w?.name||'Ohne';$('weapon-category').textContent=((w?weaponDetail(w):'')||equipmentSlots.find(slot=>slot.id===activeEquipmentSlot)?.name||'').toLocaleUpperCase('de-DE');
 updatePartCaption(w,equipmentView()?null:displaySelection().attachments);
 $('aim-view').hidden=equipmentView();$('test-pistol').hidden=classForWeapon(w?.id)?.id!=='pistol';
 renderCatalog();
}
function updateViewUi(){
 $('test-pistol').disabled=!modelReady||!preview?.model||preview.weapon?.id!==currentAsset()?.id;
 const rotating=!!preview?.controls.enabled,aiming=!!preview?.aiming,panel=document.querySelector('.preview-panel');panel.classList.toggle('inspecting',rotating);panel.classList.toggle('aiming',aiming);
 for(const id of ['reset-view','flip-view']){$(id).hidden=aiming;$(id).disabled=!modelReady;}
 const sight=preview?.optic?.visible?'Rotpunkt':'Iron Sight';
 $('aim-view').textContent=aiming?'3D':sight;$('aim-view').setAttribute('aria-pressed',String(aiming));$('aim-view').disabled=!modelReady;
 $('view-hint').textContent=aiming?'Mausrad zum Zoomen · Esc zur 3D-Ansicht':'Ziehen zum Drehen · Mausrad zum Zoomen';
 $('canvas-host').setAttribute('aria-label',aiming?sight+'. Mausrad zoomt. Escape kehrt zur drehbaren 3D-Ansicht zurück.':'Drehbare 3D-Ansicht. Ziehen oder Pfeiltasten drehen, Mausrad oder Plus und Minus zoomen.');
}
function syncSelectedPreview(resetOrientation=false){
 if(transitionPhase!=='none'){
  deferredPreviewReset=resetOrientation||deferredPreviewReset===true;modelReady=false;updateViewUi();
  $('canvas-host').style.visibility='hidden';$('model-poster').hidden=false;$('model-loading').hidden=true;return;
 }
 $('canvas-host').style.visibility='';
 ensurePreview();preview?.setOverviewMode(true);const asset=currentAsset(),attachments=equipmentView()?{}:displaySelection().attachments;
 if(!asset){preview?.clear();modelReady=false;previewFailed=false;$('model-poster').hidden=true;$('model-loading').hidden=true;updateViewUi();return;}
 if(preview?.weapon?.id===asset.id&&!previewFailed){if(JSON.stringify(preview.equipment)!==JSON.stringify(attachments))preview.configure(attachments);if(preview.model){modelReady=true;$('model-poster').hidden=true;$('model-loading').hidden=true;if(resetOrientation)preview.resetView();else preview.fit();}updateViewUi();return;}
 modelReady=false;updateViewUi();$('model-poster').hidden=false;$('model-loading').hidden=false;preview?.load(asset,attachments);
}
function renderCatalog(){
 const w=currentWeapon(),fields=availableSlots(w.id),list=$('catalog-list');
 list.replaceChildren();$('open-catalog').hidden=equipmentView()||!fields.length;
 $('catalog-scope').textContent=w.name;
 if(equipmentView())return;
 for(const field of fields){
  for(const option of upgradeOptions(w.id,field.id)){
   const card=element('article','catalog-card');attachmentArtwork(card,w.id,field.id,option.id);
   card.append(element('h3',null,option.label));
   if(option.effect)card.append(element('span',null,option.effect));
   list.append(card);
  }
 }
}
function refreshSaved(){
 const select=$('saved-classes');select.replaceChildren();const first=element('option',null,'Vorlagen ('+saved.length+')');first.value='';select.append(first);for(const record of saved){const option=element('option',null,record.name);option.value=record.id;select.append(option);}select.value='';
}
function renderAll(){updateEditingHeading();$('class-name').value=classLoadout.name;renderOverview();updateCaption();refreshSaved();syncSelectedPreview(true);}
$('class-name').addEventListener('input',e=>{if(screen!=='edit')return;classLoadout.name=e.target.value;dirty();});
$('saved-classes').addEventListener('change',e=>{
 if(screen!=='edit')return;const selected=saved.find(r=>r.id===e.target.value);if(!selected)return;
 leaveFreeView();const targetId=classLoadout.id;classLoadout=validClass(selected);classLoadout.id=targetId;activeWeaponSlot='primary';activeEquipmentSlot=null;picker=null;classBank[editingClassIndex]=classLoadout;renderAll();dirty();toast('Vorlage übernommen.');
});
$('new-class').addEventListener('click',()=>{
 if(screen!=='edit')return;leaveFreeView();const id=classLoadout.id;classLoadout=newClass('Klasse '+(editingClassIndex+1));classLoadout.id=id;classBank[editingClassIndex]=classLoadout;activeWeaponSlot='primary';activeEquipmentSlot=null;picker=null;renderAll();dirty();
});
function navigateBack(){
 if($('bonus-dialog').open){$('bonus-dialog').close();return;}
 if($('p17-test').open){$('p17-test').close();return;}
 if(navigationTransition){if(pendingBack)return;pendingBack=true;const active=navigationTransition;active.skipTransition?.();active.finish?.();Promise.resolve(active.finished).catch(()=>{}).then(()=>{finishScreenChange(active);pendingBack=false;navigateBack();});return;}
 if($('catalog-dialog').open){$('catalog-dialog').close();return;}
 if(preview?.aiming){preview.toggleAim();return;}
 if(picker){closePicker(true);return;}
 if(screen==='edit'){if(!persistClassBank()){toast('Speichern nicht verfügbar.');return;}showClassChooser(true);return;}
 window.location.assign('../');
}
for(const slot of equipmentSlots)$(slot.id+'-equipment').addEventListener('click',()=>openEquipmentPicker(slot));
$('test-pistol').addEventListener('click',()=>{
 if(!modelReady||!preview?.model||preview.weapon?.id!==currentAsset()?.id||classForWeapon(preview.weapon.id)?.id!=='pistol')return;
 leaveFreeView();openPistolTest(preview,displaySelection().attachments);
});
$('back-button').addEventListener('click',navigateBack);
$('reset-view').addEventListener('click',()=>preview?.resetView());$('flip-view').addEventListener('click',()=>preview?.flip());$('aim-view').addEventListener('click',()=>{preview?.toggleAim();$('canvas-host').focus({preventScroll:true});});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented)return;
 if(e.key==='Escape'){e.preventDefault();navigateBack();return;}
 if(!['1','2'].includes(e.key)||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing)return;
 if(screen!=='edit'||picker||transitionPhase!=='none'||document.querySelector('dialog[open]'))return;
 if(e.target.isContentEditable||e.target.closest('input,textarea,select'))return;
 e.preventDefault();
 const slot=e.key==='1'?'primary':'secondary';
 document.querySelector('[data-preview-slot="'+slot+'"]').click();
});
$('open-catalog').addEventListener('click',()=>{const dialog=$('catalog-dialog');dialog.append($('back-navigation'));dialog.showModal();});
$('catalog-dialog').addEventListener('close',()=>{document.body.append($('back-navigation'));$('open-catalog').focus({preventScroll:true});});
$('catalog-dialog').addEventListener('cancel',e=>{e.preventDefault();navigateBack();});
$('catalog-dialog').addEventListener('click',e=>{if(e.target===$('catalog-dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
function ensurePreview(){
 if(preview)return;
 try{preview=new WeaponPreview($('canvas-host'),{
  onLoading:name=>{modelReady=false;previewFailed=false;$('model-loading').textContent=name+' wird in 3D geladen …';$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onReady:()=>{modelReady=true;$('model-loading').hidden=true;$('model-poster').hidden=true;updateViewUi();},
  onError:message=>{modelReady=false;previewFailed=true;$('model-loading').textContent=message;$('model-loading').hidden=false;$('model-poster').hidden=false;updateViewUi();},
  onAimChange:updateViewUi,onInspectChange:updateViewUi
 });}catch{$('model-loading').textContent='3D-Ansicht nicht verfügbar.';}
}
const bonuses=initBonuses({
 getClass:()=>classLoadout,
 canEdit:()=>screen==='edit'&&!picker&&transitionPhase==='none',
 commit(next){
  const before=classLoadout;
  classLoadout=next;
  if(!dirty()){
   classBank[editingClassIndex]=classLoadout=before;
   return false;
  }
  renderOverview();
  if(!activeEquipmentSlot&&next.weapons[activeWeaponSlot]!==before.weapons[activeWeaponSlot]){
   leaveFreeView();updateCaption();syncSelectedPreview();
  }
  return true;
 }
});
showClassChooser(false);
Object.defineProperty(window,'fpsEditor',{value:Object.freeze({snapshot(){return {loadout:JSON.parse(JSON.stringify({id:classLoadout.id,name:classLoadout.name,...selection(activeWeaponSlot)})),classLoadout:JSON.parse(JSON.stringify(classLoadout)),transitionPhase,pageView:screen==='classes'?'classes':picker?.kind||'overview',screen,previewClassIndex,editingClassIndex,classBank:JSON.parse(JSON.stringify(classBank)),activeWeaponSlot,activeEquipmentSlot,displayedAsset:currentAsset()?.id??null,activeSlot:picker?.field||'optic',picker:picker?{...picker}:null,activeClass:classForWeapon(currentWeapon().id).id,visibleWeaponIds:[...document.querySelectorAll('[data-pick-weapon]')].map(e=>e.dataset.pickWeapon),visibleSlots:availableSlots(currentWeapon().id).map(s=>s.id),connectors:[],savedCount:saved.length,modelReady,preview:preview?.snapshot()??null};}})});
