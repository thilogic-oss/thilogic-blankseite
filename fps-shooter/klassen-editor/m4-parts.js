// The bit number belongs to the thumbnail, never to the saved class.
const catalog=[
  ['ammo','extended44','Erweitertes Magazin','M4_Extended','Mehr Kapazität'],
  ['ammo','fastMag','Fast Mag','M4_FastMag','Schneller nachladen'],
  ['foregrip','vertical44','Vordergriff','M4_Foregrip'],
  ['barrel','suppressor44','Schalldämpfer','M4_Suppressor'],
  ['barrel','long44','Langer Lauf','M4_Long'],
  ['stock','combat44','Taktikschaft','M4_Stock'],
  ['grip','grip44','Gummigriff','M4_Grip']
];
const dir='assets/m4-upgrades/';
export const m4Upgrades={
  optic:{id:'rdo01',label:'RDO-01 Rotpunkt',short:'RDO-01',image:'assets/optics/rdo01.webp'}
};
for(const [field,id,label,node,effect] of catalog){
  (m4Upgrades[field]??=[]).push({id,label,node,effect,image:dir+id+'.webp'});
}
export function m4Image(weapon,attachments){
  const mask=catalog.reduce((value,[field,id],bit)=>attachments?.[field]===id?value|(1<<bit):value,0);
  const dot=attachments?.optic==='rdo01';
  if(!mask)return dot?'assets/optics/m4-rdo01.webp':weapon.image;
  return dir+'loadout-'+(mask|(dot?128:0))+'.webp';
}
export function bindM4(root){
  const get=name=>{
    const node=root.getObjectByName(name);
    if(!node)throw new Error('M4-Bauteil fehlt: '+name);
    return node;
  };
  return {
    magazine:get('PART_Magazine'),stock:get('ATT_Stock'),
    parts:catalog.map(([field,id,,node])=>({field,id,model:get(node)}))
  };
}
export function equipM4(binding,equipment){
  // The sleeve and pull tab sit on the original grip and magazine.
  binding.magazine.visible=equipment.ammo!=='extended44';
  binding.stock.visible=equipment.stock!=='combat44';
  for(const {field,id,model} of binding.parts)model.visible=equipment[field]===id;
}
