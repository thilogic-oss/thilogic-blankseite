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
function face(name,parent,x,y,z,r,depth,mat){
  const cell=mesh(name,new T.CylinderGeometry(r,r,depth,32),mat,parent);
  cell.rotation.z=-Math.PI/2;cell.position.set(x,y,z);return cell;
}
export function addPistolParts(root){
  const main=group('P17_Single',root);
  for(const node of [...root.children])if(node!==main)main.add(node);
  const dark=finish(0x191c20,.42,.49),graphite=finish(0x393e42,.63,.36);
  const rubber=finish(0x1d2121,.02,.72),lip=finish(0x535550,.56,.45);
  const bronze=finish(0xb99058,.76,.32);
  const red=new T.MeshStandardMaterial({color:0xb51e15,metalness:.25,roughness:.27,emissive:0xff2314,emissiveIntensity:1.75});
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
  const laser=group('P17_Laser',main);
  laser.position.copy(main.getObjectByName('Socket_Underbarrel_Rail').position);laser.scale.setScalar(.001);
  plate('Laser_Saddle',laser,[[-22,3],[17,3],[18,-1],[15,-4],[-22,-4]],24,graphite,.55);
  plate('Laser_Body',laser,[[-21,-3],[15,-3],[18,-6],[18,-15],[14,-19],[-14,-19],[-21,-13]],22,dark,.88);
  for(const side of [-1,1]){
    plate('Laser_Panel',laser,[[-17,-5.5],[10,-5.5],[10,-15],[-11,-15],[-17,-11]],1.45,graphite,.33,side*11);
    for(let i=0;i<4;i++)plate('Laser_Flute',laser,[[-13+i*3,-7],[-12+i*3,-7],[-9+i*3,-13],[-10+i*3,-13]],.55,dark,.13,side*11.83);
    plate('Laser_Glint',laser,[[12,-7],[15,-7],[15,-13],[12,-13]],.75,red,.2,side*11);
  }
  face('Laser_Bezel',laser,18,-10.5,0,7,5,graphite);
  face('Laser_Rim',laser,20.5,-10.5,0,5.6,1.1,dark);
  face('Laser_Lens',laser,21.1,-10.5,0,3.8,.65,red);
  face('Laser_Core',laser,21.52,-10.5,0,1.65,.3,new T.MeshBasicMaterial({color:0xffd5c9,toneMapped:false}));
  return {main,originals,trigger,fastMag,laser,twin:null};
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
