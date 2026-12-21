import {m4Upgrades,m4Image} from './m4-parts.js?v=46';

export const weapons = [
  {id:'m4',name:'M4',category:'Sturmgewehr',short:'STG',model:'assets/m4.glb',partModels:['assets/m4-upgrades/parts.glb','assets/m4-upgrades/angled45.glb?v=46'],image:'assets/m4.webp?v=22',ironImage:'assets/optics/m4-iron.webp',standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',foregrip:'Standard-Handschutz',stock:'Standard-Schaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'mp5',name:'MP5',category:'Maschinenpistole',short:'MP',model:'assets/mp5.glb',image:'assets/mp5.webp?v=22',standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',foregrip:'Standard-Handschutz',stock:'Standard-Schaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'ppsh41',name:'PPSh-41',category:'Maschinenpistole',short:'MP',model:'assets/ppsh41.glb?v=41',image:'assets/ppsh41.webp?v=41',rotationY:0,drumModel:'assets/ppsh41-drum.glb?v=41',standard:{optic:'Kimme und Korn',grip:'Integriertes Griffstück',foregrip:'Laufmantel',stock:'Holzschaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'p17',name:'P17',category:'Pistole',short:'P',model:'assets/p17.glb',image:'assets/p17.webp?v=22',ironImage:'assets/optics/p17-iron.webp',rotationY:0,standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',trigger:'Standardabzug',akimbo:'Einzelpistole',laser:'Ohne Laser',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'rv06',name:'Revolver',category:'Pistole',short:'P',capacity:6,model:'assets/rv06.glb?v=39',image:'assets/rv06.webp?v=39',rotationY:0,standard:{optic:'Kimme und Korn',trigger:'Standardabzug',ammo:'Trommel'}},
  {id:'kar',name:'Kar',category:'Repetiergewehr',short:'REP',model:'assets/kar.glb',image:'assets/kar.webp?v=22',standard:{optic:'Kimme und Korn',grip:'Integriertes Griffstück',foregrip:'Standard-Vorderschaft',stock:'Holzschaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'double',name:'Doppelflinte',category:'Schrotflinte',short:'SG',model:'assets/double.glb',image:'assets/double.webp?v=22',standard:{optic:'Kornschiene',grip:'Integriertes Griffstück',foregrip:'Standard-Vorderschaft',stock:'Holzschaft',ammo:'Standardmagazin',barrel:'Standard-Laufpaar'}}
];
export const weaponClasses = [
  {id:'assault',name:'Sturmgewehre',weapons:['m4']},
  {id:'smg',name:'Maschinenpistolen',weapons:['mp5','ppsh41']},
  {id:'pistol',name:'Pistolen',weapons:['p17','rv06']},
  {id:'rifle',name:'Repetiergewehre',weapons:['kar']},
  {id:'shotgun',name:'Schrotflinten',weapons:['double']}
];
export const classForWeapon = id => weaponClasses.find(group=>group.weapons.includes(id));
export const upgrades = {
  ppsh41:{ammo:{id:'drum41',label:'Trommelmagazin',image:'assets/ppsh41-drum.webp?v=41'}},
  m4:m4Upgrades,
  p17:{
    optic:{id:'r1',label:'R1 Rotpunkt',short:'R1',image:'assets/optics/r1.webp'},
    barrel:{id:'suppressor02',label:'Schalldämpfer',image:'assets/p17-einsatz/barrel.webp?v=25'},
    trigger:{id:'holdTrigger',label:'Trigger',effect:'Gedrückt halten für Dauerfeuer',image:'assets/p17-upgrades/trigger.webp'},
    akimbo:{id:'akimbo',label:'Akimbo',effect:'Zwei Pistolen im Wechsel',image:'assets/p17-upgrades/akimbo.webp?v=26'},
    laser:{id:'laser',label:'Laser',effect:'Weniger Streuung aus der Hüfte',image:'assets/p17-upgrades/laser.webp?v=28'},
    ammo:[
      {id:'extension02',label:'Magazinerweiterung',image:'assets/p17-einsatz/ammo.webp'},
      {id:'fastMag',label:'Fast Mag',effect:'Schneller nachladen',image:'assets/p17-upgrades/fastMag.webp'}
    ]
  }
};
export function upgradeOptions(id,field){
  const choices=upgrades[id]?.[field];
  return Array.isArray(choices)?choices:choices?[choices]:[];
}
export const selectedUpgrade=(id,field,value)=>upgradeOptions(id,field).find(o=>o.id===value);
// The first three bits are the existing Einsatz preview filenames.
export const p17Bits=[['optic','r1'],['barrel','suppressor02'],['ammo','extension02'],['trigger','holdTrigger'],['akimbo','akimbo'],['ammo','fastMag'],['laser','laser']];
export function weaponImage(weapon,attachments){
  if(weapon.id==='ppsh41'&&attachments?.ammo==='drum41')return 'assets/ppsh41-with-drum.webp?v=41';
  if(weapon.id==='m4')return m4Image(weapon,attachments);
  if(weapon.id!=='p17'||!attachments)return weapon.image;
  const mask=p17Bits.reduce((bits,[key,value],i)=>bits|(attachments[key]===value?1<<i:0),0);
  if(mask>=8)return 'assets/p17-upgrades/p17-'+mask+'.webp'+(mask&64?'?v=28':mask&16?'?v=26':'');
  return mask?'assets/p17-einsatz/p17-'+mask+'.webp':weapon.image;
}
export const slots = [
  {id:'optic',name:'Visier'},
  {id:'grip',name:'Griffstück'},
  {id:'foregrip',name:'Vordergriff'},
  {id:'stock',name:'Schaft'},
  {id:'trigger',name:'Trigger'},
  {id:'akimbo',name:'Akimbo'},
  {id:'laser',name:'Laser'},
  {id:'ammo',name:'Magazin'},
  {id:'barrel',name:'Lauf'}
];
export const slotsForWeapon = id => {
  const pistol=classForWeapon(id)?.id==='pistol';
  return slots.filter(s=>pistol ? s.id!=='foregrip'&&s.id!=='stock' : !['trigger','akimbo','laser'].includes(s.id));
};
// Preserve the saved slot schema. Only populated upgrade categories have controls.
export const availableSlots=id=>slotsForWeapon(id).filter(s=>upgradeOptions(id,s.id).length>0);
export const defaults = (weaponId='m4') => Object.fromEntries(slotsForWeapon(weaponId).map(s=>[s.id,'standard']));
export const MAX_ATTACHMENTS=3;
export const weaponExpert={id:'weaponExpert',name:'Waffenexperte',effect:'+1 Aufsatz pro Waffe'};
export const bonusCatalog=[weaponExpert];
export const BONUS_SLOTS=3;
export const bonusFor=id=>bonusCatalog.find(option=>option.id===id);
export function attachmentLimit(id,bonuses=[]){
  const base=classForWeapon(id)?.id==='pistol'?2:MAX_ATTACHMENTS;
  return base+(Array.isArray(bonuses)&&bonuses.includes(weaponExpert.id)?1:0);
}
export const weaponAllowedInSlot=(id,owner)=>{
  const group=classForWeapon(id);
  return weapons.some(w=>w.id===id)&&!!group&&(owner==='primary'&&group.id!=='pistol'||owner==='secondary'&&group.id==='pistol');
};
export function equippedAttachments(weaponId,attachments={}){
  if(!weapons.some(w=>w.id===weaponId)||!attachments||typeof attachments!=='object')return [];
  return slotsForWeapon(weaponId).filter(s=>s.id!=='optic'&&typeof attachments[s.id]==='string'&&attachments[s.id]!==''&&attachments[s.id]!=='standard').map(s=>s.id);
}
export function planAttachmentChange(weaponId,current,field,value,replaceField=null,bonuses=[]){
  const allowed=slotsForWeapon(weaponId).map(s=>s.id);
  if(!weapons.some(w=>w.id===weaponId)||!allowed.includes(field)||typeof value!=='string'||!value||replaceField&&!allowed.includes(replaceField))return {ok:false,reason:'Diese Kategorie passt nicht zu dieser Waffe.'};
  const equipped=equippedAttachments(weaponId,current);
  if(value!=='standard'&&!selectedUpgrade(weaponId,field,value))return {ok:false,reason:'Aufsatz nicht verfügbar.'};
  if(replaceField&&(replaceField==='optic'? !current?.optic||current.optic==='standard':!equipped.includes(replaceField)))return {ok:false,reason:'Der gewählte Aufsatz ist nicht mehr belegt.'};
  if(replaceField&&(replaceField==='optic')!==(field==='optic'))return {ok:false,reason:'Das Visier hat einen eigenen Platz.'};
  if(replaceField!==field&&equipped.includes(field)&&value!=='standard')return {ok:false,reason:'Diese Kategorie ist bereits an einem anderen Platz belegt.'};
  const attachments={...current};
  if(replaceField)attachments[replaceField]='standard';
  attachments[field]=value;
  const count=equippedAttachments(weaponId,attachments).length;
  if(count>attachmentLimit(weaponId,bonuses))return {ok:false,reason:'Alle Aufsatzplätze sind belegt. Entferne oder ersetze zuerst einen Aufsatz.'};
  return {ok:true,attachments,count};
}
export function validLoadout(value,bonuses=[]) {
  if (!value || typeof value !== 'object' || !weapons.some(w=>w.id===value.weapon)) return null;
  // Normalize old category sets to this weapon's class policy. Only pistols
  // retain Trigger; other classes regain stock. Names, IDs and RDO survive.
  const attachments=defaults(value.weapon);
  for(const field of Object.keys(attachments)){
    const option=selectedUpgrade(value.weapon,field,value.attachments?.[field]);
    if(option)attachments[field]=option.id;
  }
  for(const field of equippedAttachments(value.weapon,attachments).slice(attachmentLimit(value.weapon,bonuses)))attachments[field]='standard';
  return {id:typeof value.id==='string' ? value.id.slice(0,100) : null,name:typeof value.name==='string' ? value.name.slice(0,40) : 'Klasse',weapon:value.weapon,attachments};
}
