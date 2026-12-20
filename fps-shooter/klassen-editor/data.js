export const weapons = [
  {id:'m4',name:'M4',category:'Sturmgewehr',short:'STG',model:'assets/m4.glb',image:'assets/m4.webp?v=22',standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',foregrip:'Standard-Handschutz',stock:'Standard-Schaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'mp5',name:'MP5',category:'Maschinenpistole',short:'MP',model:'assets/mp5.glb',image:'assets/mp5.webp?v=22',standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',foregrip:'Standard-Handschutz',stock:'Standard-Schaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'p17',name:'P17',category:'Pistole',short:'P',model:'assets/p17.glb',image:'assets/p17.webp?v=22',rotationY:0,standard:{optic:'Kimme und Korn',grip:'Standard-Griffstück',trigger:'Standardabzug',akimbo:'Einzelpistole',laser:'Ohne Laser',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'kar',name:'Kar',category:'Repetiergewehr',short:'REP',model:'assets/kar.glb',image:'assets/kar.webp?v=22',standard:{optic:'Kimme und Korn',grip:'Integriertes Griffstück',foregrip:'Standard-Vorderschaft',stock:'Holzschaft',ammo:'Standardmagazin',barrel:'Standardlauf'}},
  {id:'double',name:'Doppelflinte',category:'Schrotflinte',short:'SG',model:'assets/double.glb',image:'assets/double.webp?v=22',standard:{optic:'Kornschiene',grip:'Integriertes Griffstück',foregrip:'Standard-Vorderschaft',stock:'Holzschaft',ammo:'Standardmagazin',barrel:'Standard-Laufpaar'}}
];
export const weaponClasses = [
  {id:'assault',name:'Sturmgewehre',weapons:['m4']},
  {id:'smg',name:'Maschinenpistolen',weapons:['mp5']},
  {id:'pistol',name:'Pistolen',weapons:['p17']},
  {id:'rifle',name:'Repetiergewehre',weapons:['kar']},
  {id:'shotgun',name:'Schrotflinten',weapons:['double']}
];
export const classForWeapon = id => weaponClasses.find(group=>group.weapons.includes(id));
export const upgrades = {
  m4:{optic:{id:'rdo01',label:'RDO-01 Rotpunkt',short:'RDO-01'}},
  p17:{
    optic:{id:'r1',label:'R1 Rotpunkt',short:'R1',image:'assets/p17-einsatz/optic.webp'},
    barrel:{id:'suppressor02',label:'Schalldämpfer',image:'assets/p17-einsatz/barrel.webp?v=25'},
    trigger:{id:'holdTrigger',label:'Trigger',effect:'Gedrückt halten für Dauerfeuer',image:'assets/p17-upgrades/trigger.webp'},
    akimbo:{id:'akimbo',label:'Akimbo',effect:'Zwei Pistolen im Wechsel',image:'assets/p17-upgrades/akimbo.webp?v=25'},
    laser:{id:'laser',label:'Laser',effect:'Weniger Streuung aus der Hüfte',image:'assets/p17-upgrades/laser.webp'},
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
  if(weapon.id!=='p17'||!attachments)return weapon.image;
  const mask=p17Bits.reduce((bits,[key,value],i)=>bits|(attachments[key]===value?1<<i:0),0);
  if(mask>=8)return 'assets/p17-upgrades/p17-'+mask+'.webp'+(mask&16?'?v=25':'');
  return mask?'assets/p17-einsatz/p17-'+mask+'.webp':weapon.image;
}
export const slots = [
  {id:'optic',name:'Visier',planned:'Weitere Visiere'},
  {id:'grip',name:'Griffstück',planned:'Alternative Griffstücke'},
  {id:'foregrip',name:'Vordergriff',planned:'Zusätzliche Vordergriffe'},
  {id:'stock',name:'Schaft',planned:'Alternative Schäfte'},
  {id:'trigger',name:'Trigger',planned:'Alternative Abzüge'},
  {id:'akimbo',name:'Akimbo'},
  {id:'laser',name:'Laser'},
  {id:'ammo',name:'Magazin',planned:'Weitere Magazine'},
  {id:'barrel',name:'Lauf',planned:'Alternative Läufe'}
];
export const slotsForWeapon = id => {
  const pistol=classForWeapon(id)?.id==='pistol';
  return slots.filter(s=>pistol ? s.id!=='foregrip'&&s.id!=='stock' : !['trigger','akimbo','laser'].includes(s.id));
};
export const defaults = (weaponId='m4') => Object.fromEntries(slotsForWeapon(weaponId).map(s=>[s.id,'standard']));
export const MAX_ATTACHMENTS=3;
export const attachmentLimit=id=>classForWeapon(id)?.id==='pistol'?2:MAX_ATTACHMENTS;
export const weaponAllowedInSlot=(id,owner)=>{
  const group=classForWeapon(id);
  return weapons.some(w=>w.id===id)&&!!group&&(owner==='primary'&&group.id!=='pistol'||owner==='secondary'&&group.id==='pistol');
};
export function equippedAttachments(weaponId,attachments={}){
  if(!weapons.some(w=>w.id===weaponId)||!attachments||typeof attachments!=='object')return [];
  return slotsForWeapon(weaponId).filter(s=>s.id!=='optic'&&typeof attachments[s.id]==='string'&&attachments[s.id]!==''&&attachments[s.id]!=='standard').map(s=>s.id);
}
export function planAttachmentChange(weaponId,current,field,value,replaceField=null){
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
  if(count>attachmentLimit(weaponId))return {ok:false,reason:'Alle Aufsatzplätze sind belegt. Entferne oder ersetze zuerst einen Aufsatz.'};
  return {ok:true,attachments,count};
}
export function validLoadout(value) {
  if (!value || typeof value !== 'object' || !weapons.some(w=>w.id===value.weapon)) return null;
  // Normalize old category sets to this weapon's class policy. Only pistols
  // retain Trigger; other classes regain stock. Names, IDs and RDO survive.
  const attachments=defaults(value.weapon);
  for(const field of Object.keys(attachments)){
    const option=selectedUpgrade(value.weapon,field,value.attachments?.[field]);
    if(option)attachments[field]=option.id;
  }
  for(const field of equippedAttachments(value.weapon,attachments).slice(attachmentLimit(value.weapon)))attachments[field]='standard';
  return {id:typeof value.id==='string' ? value.id.slice(0,100) : null,name:typeof value.name==='string' ? value.name.slice(0,40) : 'Klasse',weapon:value.weapon,attachments};
}
export function slotIcon(id) {
  const shapes={
    optic:'<circle cx="12" cy="10" r="6"/><path d="M6 17h12v3H6zM10 10h4M12 8v4"/>',
    grip:'<path d="M7 4h10v5l-3 2-1 10H6l2-11-2-2z"/><path d="M9 13h3M8 16h3"/>',
    foregrip:'<path d="M4 4h16v4H4zM8 8h8l-1 13H9zM10 12h4M10 16h4"/>',
    stock:'<path d="M3 9h11l5-4h2v15h-4l-3-7H3z"/>',
    trigger:'<path d="M5 4h14v5M5 4v7c0 6 3 9 8 9h6V9M13 5v5c0 3 1 4 3 5"/>',
    ammo:'<path d="M7 3h10v7l3 9-7 3-4-10zM10 6h4M11 11l3 7"/>',
    barrel:'<path d="M3 9h15v6H3zM18 7h3v10h-3M5 9v6"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[id]}</svg>`;
}
