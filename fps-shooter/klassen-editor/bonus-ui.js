import {weaponExpert,selectedUpgrade,weapons} from './data.js?v=47';
import {planBonusChange,weaponSlots} from './loadout.js?v=47';

const $=id=>document.getElementById(id);
const crest=`<svg class="expert-crest" aria-hidden="true" viewBox="0 0 74 86">
 <path d="M37 2 70 14V47Q68 65 37 83 6 65 4 47V14Z" fill="#121912" stroke="currentColor" stroke-width="2"/>
 <path d="M37 7 65 17V46Q63 62 37 77 11 62 9 46V17Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-opacity=".65"/>
 <path d="M37 8 64 18V46Q62 61 37 76Z" fill="#080c09" opacity=".3"/>
 <path d="m37 14 5.1 10.5 11.6 1.7-8.4 8.1 2 11.6L37 40.4l-10.3 5.5 2-11.6-8.4-8.1 11.6-1.7Z" fill="currentColor"/>
 <path d="M37 14v17l-10.3 14.9L37 40.4l10.3 5.5-2-11.6 8.4-8.1L37 31Z" fill="#10180e" opacity=".24"/>
 <path d="M15 42 37 53 59 42v6L37 60 15 48Zm5 13 17 9 17-9-3 6-14 9-14-9Z" fill="currentColor"/>
</svg>`;

export function bonusCell(id,editable=false){
 const active=id===weaponExpert.id;
 const cell=document.createElement('span');
 cell.className='expert-card'+(active?' is-active':'');
 cell.innerHTML=crest;
 const copy=document.createElement('span'),name=document.createElement('strong');
 name.textContent=active||editable?weaponExpert.name:'Ohne';
 copy.append(name);
 if(active||editable){
  const effect=document.createElement('small');effect.textContent=weaponExpert.effect;copy.append(effect);
 }
 cell.append(copy);
 return cell;
}

export function initBonuses({getClass,canEdit,commit}){
 const button=$('bonus-button'),dialog=$('bonus-dialog'),list=$('bonus-content'),apply=$('bonus-apply');
 const refresh=()=>{
  const bonus=getClass().bonus;
  button.replaceChildren(bonusCell(bonus,true));
  button.setAttribute('aria-pressed',String(bonus===weaponExpert.id));
  button.title=bonus?'Waffenexperte ablegen':'Waffenexperte ausrüsten';
 };
 function toggle(){
  if(!canEdit()||dialog.open)return;
  const current=getClass(),requested=current.bonus?null:weaponExpert.id;
  const plan=planBonusChange(current,requested);
  if(plan.record){commit(plan.record);return;}
  const picks={};
  list.replaceChildren();apply.disabled=true;$('bonus-error').hidden=true;
  $('bonus-rule').textContent=Object.keys(plan.choices).length===2?'Für jede Waffe einen Aufsatz zum Ablegen auswählen.':'Einen Aufsatz zum Ablegen auswählen.';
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
   const next=planBonusChange(current,null,picks);
   if(!next?.record)return;
   if(commit(next.record))dialog.close();
   else $('bonus-error').hidden=false;
  };
  dialog.showModal();
 }
 button.addEventListener('click',toggle);
 button.addEventListener('contextmenu',event=>{
  if(event.button!==2||event.pointerType==='touch'||!getClass().bonus)return;
  event.preventDefault();toggle();
 });
 $('bonus-cancel').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{apply.onclick=null;list.replaceChildren();button.focus({preventScroll:true});});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const b=dialog.getBoundingClientRect();
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();
 });
 return {refresh};
}
