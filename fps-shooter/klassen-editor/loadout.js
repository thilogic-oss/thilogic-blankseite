import {validLoadout,defaults,weaponAllowedInSlot} from './data.js?v=41';
import {validEquipment} from './equipment.js?v=34';

export const weaponSlots=[
  {id:'primary',name:'Hauptwaffe',defaultWeapon:'m4'},
  {id:'secondary',name:'Sekundärwaffe',defaultWeapon:'p17'}
];
export const CLASS_STORE='thilogic.fps.loadouts.v2',CLASS_DRAFT='thilogic.fps.loadout-draft.v2';
export const LEGACY_STORE='thilogic.fps.classes.v1',LEGACY_DRAFT='thilogic.fps.draft.v1';

const selection=(value,fallback)=>{
  const valid=validLoadout(value)||validLoadout({weapon:fallback,attachments:defaults(fallback)});
  return {weapon:valid.weapon,attachments:valid.attachments};
};
export function newClass(name='Klasse 1'){
  return {version:2,id:null,name,weapons:Object.fromEntries(weaponSlots.map(s=>[s.id,selection(null,s.defaultWeapon)])),equipment:validEquipment(null)};
}
export function validClass(value){
  if(!value||typeof value!=='object')return null;
  const legacy=validLoadout(value);
  if(!legacy&&!(value.version===2&&value.weapons&&typeof value.weapons==='object'))return null;
  let primary=selection(legacy||value.weapons.primary,'m4'),secondary=selection(legacy?null:value.weapons.secondary,'p17');
  if(!weaponAllowedInSlot(primary.weapon,'primary')){
    const pistol=primary;primary=weaponAllowedInSlot(secondary.weapon,'primary')?secondary:selection(null,'m4');secondary=pistol;
  }
  if(!weaponAllowedInSlot(secondary.weapon,'secondary'))secondary=selection(null,'p17');
  return {
    version:2,
    id:typeof value.id==='string'?value.id.slice(0,100):null,
    name:typeof value.name==='string'?value.name.slice(0,40):'Klasse',
    weapons:{primary,secondary},equipment:validEquipment(value.equipment)
  };
}
