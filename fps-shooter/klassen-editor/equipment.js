export const equipmentSlots=[
 {id:'primary',label:'Primär',name:'Primärausrüstung'},
 {id:'tactical',label:'Taktik',name:'Taktikausrüstung'}
];
export const equipmentItems=[
 {id:'sg01',slot:'primary',name:'Splittergranate',model:'assets/sg01.glb',image:'assets/sg01.webp',rotationY:Math.PI},
 {id:'bg01',slot:'tactical',name:'Blendgranate',model:'assets/bg01.glb',image:'assets/bg01.webp',rotationY:Math.PI-.30}
].map(item=>({...item,kind:'equipment',category:equipmentSlots.find(slot=>slot.id===item.slot).name}));
export const equipmentFor=(slot,id)=>equipmentItems.find(item=>item.slot===slot&&item.id===id);
export function validEquipment(value){
 return Object.fromEntries(equipmentSlots.map(({id})=>[id,equipmentFor(id,value?.[id])?.id??null]));
}
