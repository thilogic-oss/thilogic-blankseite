import * as T from 'three';

// Decorative meshes in model space. All surfaces are closed studio props.
const finish=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
function group(name,parent){
  const node=new T.Group();node.name=name;parent.add(node);return node;
}
function mesh(name,shape,material,parent){
  const node=new T.Mesh(shape,material);node.name=name;parent.add(node);return node;
}
function plate(name,parent,points,width,mat,bevel=.35,z=0){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geo=new T.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:8});
  geo.translate(0,0,z-width/2+bevel);
  return mesh(name,geo,mat,parent);
}
export function addPistolParts(root){
  const main=group('P17_Single',root);
  for(const node of [...root.children])if(node!==main)main.add(node);
  const dark=finish(0x191c20,.42,.49),graphite=finish(0x393e42,.63,.36);
  const rubber=finish(0x1d2121,.02,.72),lip=finish(0x535550,.56,.45);
  const bronze=finish(0xb99058,.76,.32);
  const originals=['Trigger | rounded tapered cosmetic shoe','Trigger | seated cosmetic center tongue']
    .map(name=>main.getObjectByName(T.PropertyBinding.sanitizeNodeName(name)));
  const trigger=group('P17_Trigger',originals[0].parent);
  originals.forEach((source,i)=>{
    const part=source.clone();part.name=i?'Trigger_Accent':'Trigger_Bronze';
    part.material=i?dark:bronze;trigger.add(part);
  });
  const fastMag=group('P17_Fast_Mag',main);
  fastMag.position.set(-.071,-.073,0);fastMag.scale.setScalar(.001);
  plate('FastMag_Cuff',fastMag,[[-21,-4],[-22,0],[-20,3],[20,3],[22,0],[20,-4]],28,rubber,.75);
  plate('FastMag_Pull',fastMag,[[-19,-3],[-15,-14],[-10,-17],[9,-17],[14,-14],[19,-3],[14,-3],[10,-11],[8,-12],[-9,-12],[-11,-11],[-14,-3]],16,dark,.72);
  for(const side of [-1,1]){
    plate('FastMag_Band',fastMag,[[-19,-2],[-20,1],[19,1],[18,-2]],.85,lip,.18,side*14);
    for(let i=-2;i<=2;i++)plate('FastMag_Tread',fastMag,[[i*3-1,-1.7],[i*3+.4,.8],[i*3+1.6,.8],[i*3+.2,-1.7]],.64,i===0?bronze:rubber,.12,side*14.46);
  }
  const laser=laserModel(main);
  return {main,originals,trigger,fastMag,laser,twin:null};
}

// Cosmetic P17 accessory. A continuous moulded shell with a satin front cap.
function laserModel(main){
  const laser=group('P17_Laser',main);
  laser.position.copy(main.getObjectByName('Socket_Underbarrel_Rail').position);
  laser.scale.setScalar(.001);
  const shell=finish(0x282b2c,.26,.56),band=finish(0x1d2022,.50,.40);
  const metal=finish(0x353639,.72,.34),soft=finish(0x151719,.05,.79),seam=finish(0x0c0d0e,.17,.74);
  const glass=new T.MeshPhysicalMaterial({color:0x480e13,metalness:.28,roughness:.17,clearcoat:1,clearcoatRoughness:.07});
  const section=new T.Shape();
  section.moveTo(-9.8,-4.6);section.lineTo(-9.8,-9.6);
  section.bezierCurveTo(-9.8,-14.5,-6.8,-17.2,-2.8,-17.2);
  section.lineTo(2.8,-17.2);section.bezierCurveTo(6.8,-17.2,9.8,-14.5,9.8,-9.6);
  section.lineTo(9.8,-4.6);section.quadraticCurveTo(9.8,-2.6,7.7,-2.6);
  section.lineTo(-7.7,-2.6);section.quadraticCurveTo(-9.8,-2.6,-9.8,-4.6);section.closePath();
  const cover=(name,start,end,scale,mat,radius)=>{
    const g=new T.ExtrudeGeometry(section,{depth:end-start-radius*2,steps:1,bevelSegments:4,bevelSize:radius,bevelThickness:radius,curveSegments:28});
    g.rotateY(Math.PI/2);g.translate(start+radius,0,0);
    const obj=mesh(name,g,mat,laser);obj.scale.set(1,scale,scale);obj.position.y=-9.5*(1-scale);
  };
  cover('Laser_Housing',-24.5,10,1,shell,.74);
  cover('Laser_Seal',9.9,10.55,.98,seam,.14);
  cover('Laser_Front',10.48,14.4,1.012,band,.53);
  plate('Laser_Top',laser,[[-22,2.4],[13,2.4],[13,-1.7],[10,-3.3],[-21,-3.3],[-23,-1.4]],21,band,.46);
  for(const sign of [-1,1]){
    plate('Laser_Lip',laser,[[-21,1.9],[12,1.9],[12,.2],[10,-1.8],[-19.8,-1.8],[-21,-.5]],1.2,shell,.25,sign*10.83);
    plate('Laser_Pad',laser,[[-23,-5.3],[-16.1,-5.3],[-15,-6.6],[-15,-10],[-16.3,-11.3],[-22.4,-11.3],[-23,-10.3]],.8,soft,.35,sign*10.48);
    for(let i=0;i<4;i++){
      const x=-21.8+i*1.52;
      plate('Laser_Grip',laser,[[x,-6.3],[x+.48,-6.3],[x+.48,-10.1],[x,-10.1]],.37,soft,.1,sign*10.94);
    }
    const disc=(name,x,y,z,r,h,mat)=>{
      const part=mesh(name,new T.CylinderGeometry(r,r,h,28),mat,laser);
      part.rotation.x=Math.PI/2;part.position.set(x,y,sign*z);
    };
    disc('Laser_Recess',2.4,-6.8,10.54,2.42,.18,seam);
    disc('Laser_Screw',2.4,-6.8,10.68,1.91,.24,metal);
    const slot=mesh('Laser_Slot',new T.BoxGeometry(2.96,.48,.13),seam,laser);
    slot.position.set(2.4,-6.8,sign*10.81);slot.rotation.z=sign*.38;
    disc('Laser_Rivet',-11.2,-.12,11.44,1.02,.16,metal);
  }
  const trim=(name,profile,mat)=>{
    const points=profile.map(([x,r])=>new T.Vector2(r,x));
    const obj=mesh(name,new T.LatheGeometry(points,48),mat,laser);
    obj.rotation.z=-Math.PI/2;obj.position.y=-10.1;
  };
  trim('Laser_Ferrule',[[14,5.75],[14.5,6.42],[15.1,6.65],[17.7,6.65],[18.1,6.34],[18.1,5.92],[17.7,5.72],[14,5.75]],metal);
  trim('Laser_Rim',[[14,5.81],[18.02,5.81],[18.35,5.49],[18.35,4.7],[18.16,4.37],[16.4,4.05],[16.2,3.8],[16.2,2.45],[15.6,2.28],[14,2.28],[14,5.81]],band);
  const lens=mesh('Laser_Lens',new T.SphereGeometry(1,36,22),glass,laser);
  lens.scale.set(.73,2.63,2.63);lens.position.set(15.42,-10.1,0);
  const glint=mesh('Laser_Reflection',new T.SphereGeometry(1,20,12),finish(0x9e2620,.38,.16),laser);
  glint.scale.set(.18,.61,.61);glint.position.set(16.08,-10.1,0);
  return laser;
}

// Share the mesh buffers and materials. Duplicate the transform tree only if equipped.
export function updatePair(p,enabled){
  if(enabled&&!p.twin){
    p.pivot=group('P17_Akimbo_Origin',p.main.parent);
    p.twin=p.main.clone(true);p.twin.name='P17_Akimbo';
    // Both models face +X. The two seats are fixed on opposite sides of the
    // common origin, along the lateral axis. No per-frame offsets or rotation.
    const right=group('P17_Right',p.pivot),left=group('P17_Left',p.pivot);
    right.add(p.main);left.add(p.twin);
    const nodes=[];
    p.main.traverse(node=>nodes.push(node));let i=0;
    p.links=[];p.twin.traverse(node=>p.links.push([nodes[i++],node]));
  }
  if(!p.twin)return;
  p.twin.visible=enabled;
  const right=p.main.parent,left=p.twin.parent;
  right.position.set(0,0,0);left.position.set(0,0,0);
  p.main.position.set(0,0,0);p.twin.position.set(0,0,0);
  if(!enabled)return;
  for(const [a,b] of p.links)b.visible=a.visible;

  // Center the visible assembly, including longer attachments, in each seat.
  p.pivot.updateWorldMatrix(true,true);
  const box=new T.Box3(),part=new T.Box3(),inverse=p.pivot.matrixWorld.clone().invert();
  const local=new T.Matrix4();
  p.main.traverseVisible(node=>{
    if(!node.isMesh)return;
    if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
    box.union(part.copy(node.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(inverse,node.matrixWorld)));
  });
  box.getCenter(p.main.position).negate();p.twin.position.copy(p.main.position);
  right.position.z=.122;left.position.z=-right.position.z;
}
