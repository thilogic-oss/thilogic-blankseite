import {bonusCatalog,bonusFor,selectedUpgrade,weapons} from './data.js?v=48';
import {planBonusChange,weaponSlots} from './loadout.js?v=48';

const $=id=>document.getElementById(id);
const crest=`<svg class="expert-crest" aria-hidden="true" viewBox="0 0 74 86">
 <path d="M37 2 70 14V47Q68 65 37 83 6 65 4 47V14Z" fill="#121912" stroke="currentColor" stroke-width="2"/>
 <path d="M37 7 65 17V46Q63 62 37 77 11 62 9 46V17Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-opacity=".65"/>
 <path d="M37 8 64 18V46Q62 61 37 76Z" fill="#080c09" opacity=".3"/>
 <path d="m37 14 5.1 10.5 11.6 1.7-8.4 8.1 2 11.6L37 40.4l-10.3 5.5 2-11.6-8.4-8.1 11.6-1.7Z" fill="currentColor"/>
 <path d="M37 14v17l-10.3 14.9L37 40.4l10.3 5.5-2-11.6 8.4-8.1L37 31Z" fill="#10180e" opacity=".24"/>
 <path d="M15 42 37 53 59 42v6L37 60 15 48Zm5 13 17 9 17-9-3 6-14 9-14-9Z" fill="currentColor"/>
</svg>`;

const plus='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 4v16M4 12h16"/></svg>';
const without='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></svg>';
const icons={weaponExpert:crest};

function fillCell(cell,id,index){
 const option=bonusFor(id),label='Bonus '+(index+1);
 cell.className='perk-tile'+(option?' is-active':'');
 cell.dataset.bonusSlot=index;
 cell.dataset.perk=id||'';
 cell.title=label+' · '+(option?option.name+' · '+option.effect:'Ohne');
 cell.setAttribute('aria-label',cell.title);
 cell.innerHTML=option?icons[option.id]:plus;
 if(option){
  const name=document.createElement('strong');name.textContent=option.name;cell.append(name);
 }
}

export function bonusSummary(bonuses){
 const row=document.createElement('div');row.className='bonus-row';
 bonuses.forEach((id,index)=>{
  const cell=document.createElement('span');cell.setAttribute('role','img');
  fillCell(cell,id,index);row.append(cell);
 });
 return row;
}

export function initBonuses({getClass,canEdit,commit}){
 const row=$('bonus-slots'),dialog=$('bonus-dialog'),list=$('bonus-content'),apply=$('bonus-apply');
 const title=$('bonus-title'),rule=$('bonus-rule'),error=$('bonus-error');
 let active=0;
 function refresh(){
  getClass().bonuses.forEach((id,index)=>{
   let button=row.children[index];
   if(!button){
    button=document.createElement('button');button.type='button';
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    button.addEventListener('click',()=>open(index));
    button.addEventListener('contextmenu',event=>{
     if(event.button!==2||event.pointerType==='touch'||!getClass().bonuses[index]||!canEdit()||dialog.open)return;
     event.preventDefault();active=index;choose(getClass(),null);
    });
    row.append(button);
   }
   fillCell(button,id,index);
  });
 }
 function open(index){
  if(!canEdit()||dialog.open)return;
  active=index;
  const current=getClass(),installed=current.bonuses[index];
  title.textContent='Bonus '+(index+1);
  rule.hidden=error.hidden=apply.hidden=true;apply.onclick=null;
  list.className='perk-options';list.replaceChildren();
  for(const entry of [...bonusCatalog,{id:null,name:'Ohne'}]){
   const {id,name,effect}=entry;
   const source=id?current.bonuses.indexOf(id):-1;
   const choice=document.createElement('button'),copy=document.createElement('span'),heading=document.createElement('strong');
   choice.type='button';choice.dataset.perkChoice=id||'none';
   choice.setAttribute('aria-pressed',String(installed===id));
   choice.innerHTML=id?icons[id]:without;
   heading.textContent=name;copy.append(heading);
   if(effect){
    const detail=document.createElement('small');detail.textContent=effect;copy.append(detail);
   }
   choice.append(copy);
   if(source>=0&&source!==index){
    const move=document.createElement('span');move.className='perk-move';
    move.textContent=(installed?'Tauschen':'Verschieben')+' · '+(source+1)+' → '+(index+1);
    choice.append(move);
   }
   choice.addEventListener('click',()=>choose(current,id));
   list.append(choice);
  }
  dialog.showModal();
 }
 function choose(current,requested){
  if(!canEdit()||getClass()!==current)return;
  if(current.bonuses[active]===requested){dialog.close();return;}
  const plan=planBonusChange(current,active,requested);
  if(!plan)return;
  if(plan.record){
   if(commit(plan.record)){if(dialog.open)dialog.close();}
   else error.hidden=false;
   return;
  }
  const picks={};
  title.textContent=bonusFor(current.bonuses[active]).name+' ablegen';
  list.className='';list.replaceChildren();apply.disabled=true;error.hidden=true;
  apply.hidden=rule.hidden=false;
  rule.textContent=Object.keys(plan.choices).length===2?'Für jede Waffe einen Aufsatz zum Ablegen auswählen.':'Einen Aufsatz zum Ablegen auswählen.';
  for(const {id,name} of weaponSlots){
   const fields=plan.choices[id];
   if(!fields)continue;
   const {weapon,attachments}=current.weapons[id];
   const group=document.createElement('fieldset'),heading=document.createElement('legend'),row=document.createElement('div');
   heading.textContent=name+' · '+weapons.find(w=>w.id===weapon).name;
   group.append(heading,row);
   for(const field of fields){
    const option=selectedUpgrade(weapon,field,attachments[field]);
    const tile=document.createElement('label'),input=document.createElement('input'),image=document.createElement('img'),label=document.createElement('span');
    input.type='radio';input.name='drop-'+id;input.value=field;
    image.src=option.image;image.alt='';label.textContent=option.label;
    tile.append(input,image,label);row.append(tile);
    input.addEventListener('change',()=>{
     picks[id]=field;
     apply.disabled=!Object.keys(plan.choices).every(key=>picks[key]);
    });
   }
   list.append(group);
  }
  apply.onclick=()=>{
   if(!dialog.open||!canEdit()||getClass()!==current)return;
   const next=planBonusChange(current,active,requested,picks);
   if(!next?.record)return;
   if(commit(next.record))dialog.close();
   else error.hidden=false;
  };
  if(!dialog.open)dialog.showModal();
  list.querySelector('input')?.focus({preventScroll:true});
 }
 $('bonus-cancel').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{apply.onclick=null;list.replaceChildren();row.children[active]?.focus({preventScroll:true});});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const b=dialog.getBoundingClientRect();
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();
 });
 return {refresh};
}
