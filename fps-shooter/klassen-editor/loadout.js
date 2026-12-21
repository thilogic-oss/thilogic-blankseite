import {validLoadout,defaults,weaponAllowedInSlot,bonusFor,BONUS_SLOTS,equippedAttachments,attachmentLimit} from './data.js?v=48';
import {validEquipment} from './equipment.js?v=34';

export const weaponSlots=[
  {id:'primary',name:'Hauptwaffe',defaultWeapon:'m4'},
  {id:'secondary',name:'Sekundärwaffe',defaultWeapon:'p17'}
];
export const CLASS_STORE='thilogic.fps.loadouts.v2',CLASS_DRAFT='thilogic.fps.loadout-draft.v2';
export const LEGACY_STORE='thilogic.fps.classes.v1',LEGACY_DRAFT='thilogic.fps.draft.v1';

const selection=(value,fallback,bonuses)=>{
  const valid=validLoadout(value,bonuses)||validLoadout({weapon:fallback,attachments:defaults(fallback)});
  return {weapon:valid.weapon,attachments:valid.attachments};
};
// A pre-slot class stored one bonus. Keep it in the first position on import.
function classBonuses(value){
  const raw=Array.isArray(value?.bonuses)?value.bonuses:[value?.bonus];
  return Array.from({length:BONUS_SLOTS},(_,i)=>bonusFor(raw[i])&&raw.indexOf(raw[i])===i?raw[i]:null);
}
export function newClass(name='Klasse 1'){
  return {version:2,id:null,name,weapons:Object.fromEntries(weaponSlots.map(s=>[s.id,selection(null,s.defaultWeapon)])),equipment:validEquipment(null),bonuses:classBonuses(null)};
}
export function validClass(value){
  if(!value||typeof value!=='object')return null;
  const legacy=validLoadout(value);
  if(!legacy&&!(value.version===2&&value.weapons&&typeof value.weapons==='object'))return null;
  const bonuses=classBonuses(legacy?null:value);
  let primary=selection(legacy||value.weapons.primary,'m4',bonuses),secondary=selection(legacy?null:value.weapons.secondary,'p17',bonuses);
  if(!weaponAllowedInSlot(primary.weapon,'primary')){
    const pistol=primary;primary=weaponAllowedInSlot(secondary.weapon,'primary')?secondary:selection(null,'m4');secondary=pistol;
  }
  if(!weaponAllowedInSlot(secondary.weapon,'secondary'))secondary=selection(null,'p17');
  return {
    version:2,
    id:typeof value.id==='string'?value.id.slice(0,100):null,
    name:typeof value.name==='string'?value.name.slice(0,40):'Klasse',
    weapons:{primary,secondary},equipment:validEquipment(value.equipment),bonuses
  };
}

// Keep both weapons intact until every required removal has been chosen.
export function planBonusChange(current,index,requested,discard={}){
  if(!Number.isInteger(index)||index<0||index>=BONUS_SLOTS)return null;
  if(requested!==null&&!bonusFor(requested))return null;
  const bonuses=[...current.bonuses];
  // Moving or swapping a perk preserves all its effects, including full loadouts.
  const source=requested===null?-1:bonuses.indexOf(requested);
  if(source>=0)bonuses[source]=bonuses[index];
  bonuses[index]=requested;
  const weapons={...current.weapons},choices={};
  for(const {id} of weaponSlots){
    const loadout=current.weapons[id];
    const fields=equippedAttachments(loadout.weapon,loadout.attachments);
    if(fields.length<=attachmentLimit(loadout.weapon,bonuses))continue;
    const field=discard[id];
    if(!fields.includes(field)){choices[id]=fields;continue;}
    weapons[id]={...loadout,attachments:{...loadout.attachments,[field]:'standard'}};
  }
  return Object.keys(choices).length?{choices}:{record:{...current,bonuses,weapons}};
}
