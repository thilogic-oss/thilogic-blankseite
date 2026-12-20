import * as THREE from 'three';
import {addPistolParts,updatePair} from './p17-parts.js?v=24';

// The same studio treatment as the approved Einsatz comparison.
export function pistolLights(){
  const rig=new THREE.Group();
  rig.add(new THREE.HemisphereLight(0xfff9f0,0xa6b29b,1.22));
  for(const [color,power,dir] of [[0xffeed9,2.1,[1.5,2,-1.7]],[0xd8e7ff,3.8,[-1,1.5,2]],[0xe3eeff,1.3,[-1.3,.24,-1]],[0xe1ecfc,.85,[.22,.16,-1]]]){
    const light=new THREE.DirectionalLight(color,power);light.position.set(...dir);rig.add(light);
  }
  return rig;
}

export function preparePistol(root){
  const optic=root.getObjectByName('R1_Modular');
  const reticle=optic.getObjectByName('R1_Reticle').children[0];
  const lens=optic.getObjectByName('R1_Glass').children[0];
  const barrel=root.getObjectByName('P17_Suppressor_duty');
  const ammo=root.getObjectByName('P17_Magazine_duty');
  const irons=['RearSight','FrontSight'].map(n=>root.getObjectByName(n));
  if(!barrel||!ammo||!reticle||!lens||irons.some(n=>!n))throw Error('P17-Aufsätze unvollständig.');
  const tuned=new Set();
  root.traverse(n=>{
    if(!n.isMesh||tuned.has(n.material))return;
    const m=n.material;tuned.add(m);
    if(m.name.includes('black satin steel')){m.envMapIntensity=2;m.color.multiplyScalar(2.4);m.metalness=.83;}
    if(m.name.includes('anodized housing')){m.envMapIntensity=1.45;m.color.multiplyScalar(1.45);}
    if(m.name.includes('polymer')||m.name.includes('pebbled'))m.color.multiplyScalar(1.35);
  });
  lens.material.depthWrite=false;lens.renderOrder=2;
  lens.material.opacity=.11;lens.material.color.setHex(0x50898a);
  const g=reticle.geometry;g.computeBoundingBox();
  const c=g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x,-c.y,-c.z);g.scale(2.45,2.45,2.45);
  reticle.position.copy(c);reticle.material.dispose();
  reticle.material=new THREE.MeshBasicMaterial({color:0xff3026,toneMapped:false});
  reticle.renderOrder=1;reticle.visible=false;
  return {optic,reticle,barrel,ammo,irons,...addPistolParts(root)};
}

export function equipPistol(p,equipment){
  p.optic.visible=equipment.optic==='r1';p.reticle.visible=false;
  for(const iron of p.irons)iron.visible=!p.optic.visible;
  p.barrel.visible=equipment.barrel==='suppressor02';
  p.ammo.visible=equipment.ammo==='extension02';
  p.fastMag.visible=equipment.ammo==='fastMag';
  p.trigger.visible=equipment.trigger==='holdTrigger';
  for(const part of p.originals)part.visible=!p.trigger.visible;
  p.laser.visible=equipment.laser==='laser';
  updatePair(p,equipment.akimbo==='akimbo');
}
