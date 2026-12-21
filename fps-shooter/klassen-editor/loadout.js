import {validLoadout,defaults,weaponAllowedInSlot,validBonus,equippedAttachments,attachmentLimit} from './data.js?v=47';
import {validEquipment} from './equipment.js?v=34';

export const weaponSlots=[
  {id:'primary',name:'Hauptwaffe',defaultWeapon:'m4'},
  {id:'secondary',name:'Sekundärwaffe',defaultWeapon:'p17'}
];
export const CLASS_STORE='thilogic.fps.loadouts.v2',CLASS_DRAFT='thilogic.fps.loadout-draft.v2';
export const LEGACY_STORE='thilogic.fps.classes.v1',LEGACY_DRAFT='thilogic.fps.draft.v1';

const selection=(value,fallback,bonus)=>{
  const valid=validLoadout(value,bonus)||validLoadout({weapon:fallback,attachments:defaults(fallback)});
  return {weapon:valid.weapon,attachments:valid.attachments};
};
export function newClass(name='Klasse 1'){
  return {version:2,id:null,name,weapons:Object.fromEntries(weaponSlots.map(s=>[s.id,selection(null,s.defaultWeapon)])),equipment:validEquipment(null),bonus:null};
}
export function validClass(value){
  if(!value||typeof value!=='object')return null;
  const legacy=validLoadout(value);
  if(!legacy&&!(value.version===2&&value.weapons&&typeof value.weapons==='object'))return null;
  const bonus=legacy?null:validBonus(value.bonus);
  let primary=selection(legacy||value.weapons.primary,'m4',bonus),secondary=selection(legacy?null:value.weapons.secondary,'p17',bonus);
  if(!weaponAllowedInSlot(primary.weapon,'primary')){
    const pistol=primary;primary=weaponAllowedInSlot(secondary.weapon,'primary')?secondary:selection(null,'m4');secondary=pistol;
  }
  if(!weaponAllowedInSlot(secondary.weapon,'secondary'))secondary=selection(null,'p17');
  return {
    version:2,
    id:typeof value.id==='string'?value.id.slice(0,100):null,
    name:typeof value.name==='string'?value.name.slice(0,40):'Klasse',
    weapons:{primary,secondary},equipment:validEquipment(value.equipment),bonus
  };
}

// Keep both weapons intact until every required removal has been chosen.
export function planBonusChange(current,requested,discard={}){
  const bonus=validBonus(requested);
  if(requested!==null&&!bonus)return null;
  const weapons={...current.weapons},choices={};
  for(const {id} of weaponSlots){
    const loadout=current.weapons[id];
    const fields=equippedAttachments(loadout.weapon,loadout.attachments);
    if(fields.length<=attachmentLimit(loadout.weapon,bonus))continue;
    const field=discard[id];
    if(!fields.includes(field)){choices[id]=fields;continue;}
    weapons[id]={...loadout,attachments:{...loadout.attachments,[field]:'standard'}};
  }
  return Object.keys(choices).length?{choices}:{record:{...current,bonus,weapons}};
}
