export const equipmentItems=[{
 id:'sg01',name:'Splittergranate',category:'Primärausrüstung',kind:'equipment',
 model:'assets/sg01.glb',image:'assets/sg01.webp',rotationY:Math.PI
}];
export const primaryEquipment=id=>equipmentItems.find(item=>item.id===id);
export function validEquipment(value){
 return {primary:primaryEquipment(value?.primary)?.id??null,tactical:null};
}
