import * as THREE from 'three';
import {OrbitControls} from './assets/vendor/OrbitControls.js';
import {GLTFLoader} from './assets/vendor/GLTFLoader.js';
import {RoomEnvironment} from './assets/vendor/RoomEnvironment.js';
import {pistolLights,preparePistol,equipPistol} from './p17.js?v=28';

// Refer to actual part groups or exported mount anchors. Fractions select a
// position within the part's existing world bounds; no weapon geometry moves.
const mountRules={
  m4:{optic:['PART_RearSight'],grip:['PART_Grip',[.24,.28,.5]],foregrip:['PART_Handguard'],stock:['ATT_Stock'],ammo:['PART_Magazine'],barrel:['SLOT_Suppressor','origin']},
  mp5:{optic:['PART_RearSight'],grip:['PART_Grip',[.20,.25,.5]],foregrip:['PART_Handguard'],stock:['ATT_Stock'],ammo:['PART_Magazine'],barrel:['SLOT_Suppressor','origin']},
  p17:{optic:['RearSight'],grip:['Grip panel | right'],trigger:['Trigger | rounded tapered cosmetic shoe'],ammo:['Magazine',[.5,.13,.5]],barrel:['Socket_Muzzle_Variant','origin']},
  kar:{optic:['PART_RearSight'],grip:['PART_Stock',[.29,.62,.5]],foregrip:['PART_UpperWood'],stock:['PART_Stock',[.10,.45,.5]],ammo:['PART_Bottom','origin'],barrel:['PART_Barrel',[.8,.5,.5]]},
  double:{optic:['PART_Sight'],grip:['PART_Stock',[.86,.72,.5]],foregrip:['PART_Foreend'],stock:['PART_Stock',[.3,.5,.5]],ammo:['PART_Receiver'],barrel:['PART_Barrels',[.75,.5,.5]]}
};

const DEFAULT_SIDE=-1;

// Use the original model's sight line, including the offset of the main
// pistol in a paired loadout. The double barrel has a bead and no rear sight.
function ironPose(root){
  let pose;
  root.traverseVisible(node=>{
    if(pose)return;
    const data=node.userData;
    const from=data.iron_sight_eye_gltf??data.aim_eye_gltf,to=data.iron_sight_target_gltf??data.aim_target_gltf;
    if(!Array.isArray(from)||!Array.isArray(to))return;
    const world=v=>node.localToWorld(new THREE.Vector3().fromArray(v));
    const position=world(from),target=world(to);
    const rear=root.getObjectByName('PART_RearSight')??root.getObjectByName('RearSight');
    let fov=16;
    if(rear&&node.name==='M4_GameAsset'){
      // Reuse the standalone M4 viewer's close view along the built-in
      // sight line. The rear support stays behind the inspection camera.
      const forward=target.clone().sub(position).normalize();
      const rearOffset=rear.getWorldPosition(new THREE.Vector3()).sub(position).dot(forward);
      position.addScaledVector(forward,rearOffset+.00682);
    }else if(rear){
      const box=new THREE.Box3().setFromObject(rear,true);
      const direction=target.clone().sub(position).normalize();
      const width=box.max.z-box.min.z;
      const distance=box.getCenter(new THREE.Vector3()).sub(position).dot(direction);
      const desired=Math.max(width*3.1,distance);
      position.addScaledVector(direction,distance-desired);
      fov=THREE.MathUtils.radToDeg(2*Math.atan(width/(2*desired*.60)));
    }
    pose={position,target,fov};
  });
  return pose;
}

// A small studio used only by the nickel revolver. The cards are reflected
// in the PBR surfaces, never drawn as a background or baked into the artwork.
function nickelStudio(renderer){
  const scene=new THREE.Scene(),plane=new THREE.PlaneGeometry(1,1);
  scene.background=new THREE.Color(.046,.052,.065);
  const card=(x,y,z,w,h,roll,level,warmth=0)=>{
    const tint=new THREE.Color(level*(1+warmth),level,level*(1-warmth));
    const panel=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({color:tint,side:THREE.DoubleSide}));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);panel.rotateZ(roll);
    panel.scale.set(w,h,1);scene.add(panel);
  };
  for(const s of [-1,1]){
    card(-1.64,.18,4*s,3.54,2.1,-.37*s,1.31,.011);
    card(1.66,-.02,4*s,2.49,1.79,-.26*s,.36,-.043);
    card(.15,1.92,3.8*s,9.5,1.36,-.078*s,4.38,-.035);
    card(-.94,-2.36,3.8*s,8.35,.73,.041*s,1.62,.054);
    card(4.5*s,.4,.22,3.3,4.17,.13,1.42,.022);
  }
  card(0,4,.1,8,2.7,.08,2.05,-.027);
  const generator=new THREE.PMREMGenerator(renderer);
  try{return generator.fromScene(scene,.018);}
  finally{plane.dispose();scene.children.forEach(o=>o.material.dispose());generator.dispose();}
}

// Sample the control's own clip. Only accepted range shots or a direct hit on
// the visible control move it. Holding the model never starts a range session.
class TriggerPreview {
  constructor(view){
    this.view=view;this.value=0;
    const canvas=view.renderer.domElement;
    canvas.addEventListener('pointerdown',e=>{
      if(!this.node||!view.controls.enabled||view.testPose||view.aiming||!e.isPrimary||e.button!==0)return;
      const rect=canvas.getBoundingClientRect();
      const p=new THREE.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
      const ray=new THREE.Raycaster();
      ray.setFromCamera(p,view.camera);
      const hit=ray.intersectObject(view.model,true).find(h=>{
        for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
        return true;
      });
      if(hit?.object!==this.node)return;
      e.stopImmediatePropagation();e.preventDefault();
      canvas.setPointerCapture(e.pointerId);this.pointer=e.pointerId;
      this.press();
    },true);
    for(const ev of ['pointerup','pointercancel','lostpointercapture']){
      canvas.addEventListener(ev,e=>{
        if(e.pointerId!==this.pointer)return;
        this.pointer=null;this.release();
      },true);
    }
    window.addEventListener('blur',()=>this.reset());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
  }
  bind(root,clips){
    const node=root.getObjectByName('RV06_Trigger');
    const track=clips.find(c=>c.name==='RV06_Press')?.tracks.find(t=>t.name==='RV06_Trigger.quaternion');
    if(!node||!track)return;
    this.node=node;this.curve=track.createInterpolant(new Float32Array(4));
    this.hold=node.userData.previewHold;this.back=node.userData.previewReturn;
    this.end=track.times[track.times.length-1];
    this.rest=node.quaternion.clone();
    this.full=new THREE.Quaternion().fromArray(this.curve.evaluate(this.hold)).normalize();
    this.angle=this.rest.angleTo(this.full);
  }
  unbind(){this.reset();this.node=null;this.curve=null;}
  reset(){
    this.pointer=null;
    if(!this.node)return;
    this.down=false;this.running=false;this.value=0;
    this.node.quaternion.copy(this.rest);this.view.draw();
  }
  press(){
    if(!this.node||this.down)return;
    this.down=true;this.running=true;this.start=performance.now();
    this.from=this.node.quaternion.clone();
    this.view.draw();
  }
  release(){
    if(!this.down)return;
    this.down=false;this.running=true;
    this.released=Math.max(performance.now(),this.start+1000*this.back);
    this.view.draw();
  }
  step(t){
    if(!this.running)return false;
    const age=Math.max(0,(t-this.start)/1000);
    const sample=this.down?Math.min(age,this.hold):
      t<this.released?Math.min(age,this.hold):this.back+(t-this.released)/1000;
    if(sample>=this.end){this.running=false;this.value=0;this.node.quaternion.copy(this.rest);return false;}
    const q=this.node.quaternion.fromArray(this.curve.evaluate(sample)).normalize();
    if(sample<this.hold&&!this.from.equals(this.rest))q.slerpQuaternions(this.from,this.full,Math.min(1,q.angleTo(this.rest)/this.angle));
    this.value=Math.min(1,q.angleTo(this.rest)/this.angle);
    this.running=!this.down||age<this.hold;
    return this.running;
  }
}


export class WeaponPreview {
  constructor(host,{onLoading,onReady,onError,onAimChange,onInspectChange,onFrame}) {
    this.host=host;this.events={onLoading,onReady,onError,onAimChange,onInspectChange,onFrame};this.mountPoints={};
    this.request=0;this.model=null;this.weapon=null;this.equipment=null;this.aiming=false;this.inspecting=false;this.overviewMode=false;this.editPose=null;this.side=DEFAULT_SIDE;
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(33,1,.001,100);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.35;
    this.renderer.setClearColor(0,0);host.append(this.renderer.domElement);
    const environment=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(this.renderer);
    this.environment=pmrem.fromScene(environment,.04);this.scene.environment=this.environment.texture;
    environment.dispose();pmrem.dispose();
    this.lights=new THREE.Group();this.pistolLights=pistolLights();this.pistolLights.visible=false;
    this.lights.add(new THREE.HemisphereLight(0xe4e9e0,0x354230,1.8));
    const key=new THREE.DirectionalLight(0xfff0d7,3);key.position.set(1,2,2);this.lights.add(key);
    const fill=new THREE.DirectionalLight(0xd0dfef,2);fill.position.set(-1,1,-1.5);this.lights.add(fill);
    this.scene.add(this.lights,this.pistolLights);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enablePan=false;
    this.controls.enableDamping=false;this.controls.addEventListener('change',()=>this.draw());
    this.applyInteractionLock();
    host.addEventListener('wheel',e=>{if(!this.aiming)return;e.preventDefault();const units=e.deltaMode===1?16:e.deltaMode===2?host.clientHeight:1;this.zoomSight(this.camera.fov*Math.exp(e.deltaY*units*.0012));},{passive:false});
    const canvas=this.renderer.domElement;
    this.triggerMotion=new TriggerPreview(this);
    const gap=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    let pinch=0;
    canvas.addEventListener('touchstart',e=>{
      pinch=this.aiming&&e.touches.length===2?gap(e.touches):0;
    },{passive:true});
    canvas.addEventListener('touchmove',e=>{
      if(!this.aiming||e.touches.length!==2||!pinch)return;
      const next=gap(e.touches);
      if(next>0){this.zoomSight(this.camera.fov*pinch/next);pinch=next;}
    },{passive:true});
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);
    host.addEventListener('keydown',e=>{
      if(e.key==='Escape'){if(this.aiming){e.preventDefault();this.toggleAim();}else if(this.inspecting){e.preventDefault();this.setInspecting(false);}return;}
      if(!this.inspecting&&!this.overviewMode&&!this.aiming)return;
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
      e.preventDefault();
      if(this.aiming){if(['+','=','-'].includes(e.key))this.zoomSight(this.camera.fov*(e.key==='-'?1.12:1/1.12));return;}
      const offset=this.camera.position.clone().sub(this.controls.target);const s=new THREE.Spherical().setFromVector3(offset);
      if(e.key==='ArrowLeft')s.theta-=Math.PI/24;if(e.key==='ArrowRight')s.theta+=Math.PI/24;
      if(e.key==='ArrowUp')s.phi-=Math.PI/24;if(e.key==='ArrowDown')s.phi+=Math.PI/24;
      if(e.key==='+'||e.key==='=')s.radius*=.9;if(e.key==='-')s.radius/= .9;
      s.makeSafe();s.radius=THREE.MathUtils.clamp(s.radius,this.controls.minDistance,this.controls.maxDistance);
      this.camera.position.copy(this.controls.target).add(offset.setFromSpherical(s));this.controls.update();this.draw();
    });
    this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.events.onError('3D-Verbindung unterbrochen. Seite neu laden.');});
    this.resize();
  }
  draw(){if(this.pending)return;this.pending=true;requestAnimationFrame(t=>{this.pending=false;const moving=this.triggerMotion.step(t);this.renderer.render(this.scene,this.camera);this.events.onFrame?.();if(moving)this.draw();});}
  get paired(){return this.pistol?.twin?.visible&&!this.aiming&&!this.testPose;}
  applyInteractionLock(){this.controls.enabled=(this.overviewMode||this.inspecting)&&!this.aiming;this.renderer.domElement.style.touchAction=this.controls.enabled||this.aiming?'none':'pan-y';}
  setOverviewMode(enabled){
    if(this.overviewMode===enabled)return;
    this.setInspecting(false);this.exitAim();this.overviewMode=enabled;if(this.model)this.fit();
  }
  setInspecting(enabled){
    if(!this.model||enabled===this.inspecting)return;
    this.exitAim();
    if(enabled){
      this.editPose={position:this.camera.position.clone(),target:this.controls.target.clone(),fov:this.camera.fov,near:this.camera.near,far:this.camera.far,min:this.controls.minDistance,max:this.controls.maxDistance,width:this.host.clientWidth,height:this.host.clientHeight};
      this.inspecting=true;this.side=DEFAULT_SIDE;this.events.onInspectChange?.(true);this.fit();
    }else{
      const pose=this.editPose;this.inspecting=false;this.editPose=null;this.side=DEFAULT_SIDE;this.events.onInspectChange?.(false);
      if(pose&&pose.width===this.host.clientWidth&&pose.height===this.host.clientHeight){
        this.camera.position.copy(pose.position);this.controls.target.copy(pose.target);this.camera.fov=pose.fov;this.camera.near=pose.near;this.camera.far=pose.far;this.controls.minDistance=pose.min;this.controls.maxDistance=pose.max;this.camera.updateProjectionMatrix();this.applyInteractionLock();this.controls.update();this.draw();
      }else this.fit();
    }
  }
  resize(){const w=Math.max(this.host.clientWidth,1),h=Math.max(this.host.clientHeight,1);this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.testPose)this.testPose();else if(this.model&&!this.aiming)this.fit();else this.draw();}
  clear(){
    this.triggerMotion.unbind();
    this.setInspecting(false);this.exitAim();++this.request;
    if(this.model){this.scene.remove(this.model);this.disposeModel(this.model);}
    this.model=null;this.weapon=null;this.equipment=null;this.pistol=null;this.optic=null;this.reticle=null;this.mountPoints={};this.draw();
  }
  async load(weapon,equipment){
    this.triggerMotion.unbind();
    this.setInspecting(false);this.exitAim();
    this.weapon=weapon;this.equipment={...equipment};this.mountPoints={};const ticket=++this.request;
    this.pistol=null;this.optic=null;this.reticle=null;
    this.exitAim();this.events.onLoading(weapon.name);
    if(this.model){this.scene.remove(this.model);this.disposeModel(this.model);this.model=null;}
    this.draw();
    try{
      const loader=new GLTFLoader(),isPistol=weapon.id==='p17';
      const urls=isPistol?[weapon.model,'assets/p17-einsatz/parts.glb?v=25']:[weapon.model];
      const results=await Promise.allSettled(urls.map(url=>loader.loadAsync(url)));
      const failure=results.find(r=>r.status==='rejected');
      if(ticket!==this.request||failure){
        for(const r of results)if(r.status==='fulfilled')this.disposeModel(r.value.scene);
        if(failure)throw failure.reason;
        return;
      }
      const root=results[0].value.scene;root.rotation.y=weapon.rotationY??-Math.PI/2;
      if(isPistol)root.add(results[1].value.scene);
      this.lights.visible=!isPistol;this.pistolLights.visible=isPistol;
      this.scene.environmentRotation.y=isPistol ? .5 : 0;
      const nickel=weapon.id==='rv06';
      if(nickel)this.nickelEnvironment??=nickelStudio(this.renderer);
      this.renderer.toneMappingExposure=isPistol?1.23:1.35;
      root.traverse(n=>{
        if(!n.isMesh)return;
        const materials=Array.isArray(n.material)?n.material:[n.material];
        for(const m of materials){
          if(nickel&&m.metalness>=.8){
            m.envMap=this.nickelEnvironment.texture;
            m.envMapIntensity=.77;
          }
          if(m.name==='reticle_preview')m.toneMapped=false;
          for(const value of Object.values(m))if(value?.isTexture&&value!==this.nickelEnvironment?.texture)value.anisotropy=Math.min(this.renderer.capabilities.getMaxAnisotropy(),4);
        }
      });
      this.model=root;this.scene.add(root);root.updateMatrixWorld(true);
      if(nickel)this.triggerMotion.bind(root,results[0].value.animations);
      if(weapon.id==='m4'){
        this.optic=root.getObjectByName('ATT_Optic');this.reticle=root.getObjectByName('OPT_Reticle');
        if(!this.optic||!this.reticle)throw new Error('Das M4-Visier konnte nicht zugeordnet werden.');
        this.reticle.traverse(n=>{if(!n.isMesh)return;const g=n.geometry.clone();g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-c.x,-c.y,-c.z);g.scale(3.2,3.2,3.2);g.translate(c.x,c.y,c.z);n.geometry=g;});
      }else if(isPistol){
        this.pistol=preparePistol(root);this.optic=this.pistol.optic;this.reticle=this.pistol.reticle;
      }
      this.configure(this.equipment);this.side=DEFAULT_SIDE;this.fit();this.events.onReady(weapon.name);
    }catch(error){if(ticket===this.request)this.events.onError(error.message||'Die 3D-Ansicht konnte nicht geladen werden.');}
  }
  configure(equipment){
    this.setInspecting(false);this.equipment={...equipment};this.exitAim();
    if(this.weapon?.id==='m4'&&this.model){
      const equipped=equipment.optic==='rdo01';this.optic.visible=equipped;this.reticle.visible=false;
      for(const name of ['PART_FrontSight','PART_RearSight']){const part=this.model.getObjectByName(name);if(part)part.visible=!equipped;}
    }
    if(this.pistol)equipPistol(this.pistol,equipment);
    this.refreshMountPoints();this.draw();
  }
  refreshMountPoints(){
    this.mountPoints={};if(!this.model)return;this.model.updateMatrixWorld(true);
    for(const [id,original] of Object.entries(mountRules[this.weapon.id]||{})){
      const part=this.pistol?.[id];
      const rule=part?.visible?[part.name]:id==='optic'&&this.weapon.id==='m4'&&this.equipment.optic==='rdo01'?['ATT_Optic']:original;
      if(!rule)continue;const object=this.model.getObjectByName(rule[0])||this.model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(rule[0]));if(!object)continue;
      let world;
      if(rule[1]==='origin')world=object.getWorldPosition(new THREE.Vector3());
      else if(rule[1]==='local')world=object.localToWorld(new THREE.Vector3(...rule[2]));
      else {const box=new THREE.Box3().setFromObject(object,true);if(box.isEmpty())continue;const f=rule[1]||[.5,.5,.5];world=box.min.clone().add(box.getSize(new THREE.Vector3()).multiply(new THREE.Vector3(...f)));}
      this.mountPoints[id]={world,node:rule[0]};
    }
  }
  projectMounts(){
    if(!this.model||this.aiming||this.inspecting||this.overviewMode)return {};this.camera.updateMatrixWorld(true);
    const w=this.host.clientWidth,h=this.host.clientHeight,result={};
    for(const [id,anchor] of Object.entries(this.mountPoints)){
      const ndc=anchor.world.clone().project(this.camera);
      result[id]={x:(ndc.x+1)*w/2,y:(1-ndc.y)*h/2,node:anchor.node,world:anchor.world.toArray(),inFrame:ndc.z>=-1&&ndc.z<=1&&Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1};
    }
    return result;
  }
  bounds(){const box=new THREE.Box3();this.model?.traverseVisible(n=>{if(n.isMesh){n.geometry.computeBoundingBox();box.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld));}});return box;}
  fit(){
    this.triggerMotion.reset();
    if(!this.model)return;this.exitAim();this.model.updateMatrixWorld(true);const box=this.bounds();if(box.isEmpty())return;
    const center=this.paired?this.pistol.pivot.getWorldPosition(new THREE.Vector3()):box.getCenter(new THREE.Vector3());
    const radius=Math.max(box.getSize(new THREE.Vector3()).length()/2,.01);
    this.camera.fov=this.paired?18:33;const half=THREE.MathUtils.degToRad(this.camera.fov)/2;const horizontal=Math.atan(Math.tan(half)*this.camera.aspect);
    // See both parallel models at entry. OrbitControls always uses the same midpoint.
    const direction=this.paired?new THREE.Vector3(-.84,0,.54).normalize().multiplyScalar(this.side):new THREE.Vector3(0,0,this.side);
    const right=new THREE.Vector3().crossVectors(this.camera.up,direction).normalize();const up=new THREE.Vector3().crossVectors(direction,right).normalize();let distance=0;
    const verticalSpace=(this.inspecting||this.overviewMode) ? .82 : this.host.clientWidth<600 ? .44 : .56;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).sub(center);distance=Math.max(distance,Math.abs(p.dot(right))/(Math.tan(horizontal)*.88)+p.dot(direction),Math.abs(p.dot(up))/(Math.tan(half)*verticalSpace)+p.dot(direction));}
    distance=Math.max(radius*.3,distance*(this.paired?1.025:1.14));this.controls.target.copy(center);this.camera.position.copy(center).addScaledVector(direction,distance);
    this.camera.near=Math.max(.0005,radius/300);this.camera.far=Math.max(20,distance*100);this.camera.updateProjectionMatrix();
    this.controls.minDistance=Math.max(.008,radius*.08);this.controls.maxDistance=Math.max(10,distance*10);this.applyInteractionLock();this.controls.update();this.draw();
  }
  resetView(){this.side=DEFAULT_SIDE;this.fit();}
  flip(){if(!this.overviewMode&&!this.inspecting)return;this.side*=-1;this.fit();}
  zoomSight(fov){
    this.camera.fov=THREE.MathUtils.clamp(fov,this.sightFov*.53,Math.min(60,this.sightFov*2.15));
    this.camera.updateProjectionMatrix();this.draw();
  }
  toggleAim(){
    this.triggerMotion.reset();
    if(this.aiming){this.exitAim();this.draw();return;}
    if(!this.model)return;
    this.setInspecting(false);
    const dot=this.optic?.visible&&!!this.reticle;
    let target,position,fov;
    if(!dot){
      const pose=ironPose(this.model);
      if(!pose)return;
      ({position,target,fov}=pose);
    }else if(this.pistol){
      target=this.reticle.getWorldPosition(new THREE.Vector3());
      position=target.clone().add(new THREE.Vector3(-.111,0,0));fov=29;
    }else{
      const owner=this.model.getObjectByName('M4_GameAsset'),data=owner?.userData;
      if(!Array.isArray(data?.optic_eye_gltf)||!Array.isArray(data?.optic_target_gltf)||!Array.isArray(data?.optic_rear_gltf))return;
      target=owner.localToWorld(new THREE.Vector3().fromArray(data.optic_target_gltf));
      const eye=owner.localToWorld(new THREE.Vector3().fromArray(data.optic_eye_gltf));
      const rear=owner.localToWorld(new THREE.Vector3().fromArray(data.optic_rear_gltf));
      // The rear anchor is on the rim. Frame the tube and controls from behind it.
      const bounds=new THREE.Box3().setFromObject(this.optic,true);
      const halfWidth=Math.max(bounds.max.z-rear.z,rear.z-bounds.min.z);
      const halfFrame=Math.max(bounds.max.y-rear.y,halfWidth/this.camera.aspect);
      fov=34;
      const distance=halfFrame/(.60*Math.tan(THREE.MathUtils.degToRad(fov*.5)));
      position=rear.addScaledVector(eye.clone().sub(target).normalize(),distance);
    }
    this.savedCamera={position:this.camera.position.clone(),target:this.controls.target.clone(),fov:this.camera.fov,near:this.camera.near,far:this.camera.far,width:this.host.clientWidth,height:this.host.clientHeight};
    this.sightFov=fov;
    this.camera.position.copy(position);
    this.controls.target.copy(target);this.camera.fov=fov;this.camera.near=.0005;this.camera.updateProjectionMatrix();this.camera.lookAt(target);
    if(dot)this.reticle.visible=true;
    this.aiming=true;this.applyInteractionLock();this.events.onAimChange(true);this.draw();
  }
  exitAim(){
    if(!this.aiming)return;this.aiming=false;if(this.reticle)this.reticle.visible=false;
    if(this.savedCamera){this.camera.position.copy(this.savedCamera.position);this.controls.target.copy(this.savedCamera.target);this.camera.fov=this.savedCamera.fov;this.camera.near=this.savedCamera.near;this.camera.far=this.savedCamera.far;this.camera.updateProjectionMatrix();this.applyInteractionLock();this.controls.update();}
    this.events.onAimChange(false);
    if(this.savedCamera&&(this.savedCamera.width!==this.host.clientWidth||this.savedCamera.height!==this.host.clientHeight))this.fit();
  }
  disposeModel(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(n=>{if(!n.isMesh)return;gs.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture&&v!==this.nickelEnvironment?.texture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();}
  snapshot(){
    this.camera.updateMatrixWorld(true);const visible=[];this.model?.traverseVisible(n=>{if(n.isMesh)visible.push(n.name);});
    return {weapon:this.weapon?.id,triggerPull:this.triggerMotion.value,modelLoaded:!!this.model,request:this.request,visibleMeshNames:visible,opticVisible:!!this.optic?.visible,reticleVisible:!!this.reticle?.visible,aiming:this.aiming,overview:this.overviewMode,inspect:this.inspecting,viewMode:this.aiming?'aim':this.inspecting?'inspect':this.overviewMode?'orbit':'edit',orbitEnabled:this.controls.enabled,fov:this.camera.fov,
      ironVisible:this.weapon?.id==='rv06'?!!this.model?.getObjectByName('RV06_Sights')?.visible:this.pistol?this.pistol.irons.some(n=>n.visible):this.weapon?.id==='m4'?['PART_FrontSight','PART_RearSight'].some(n=>this.model?.getObjectByName(n)?.visible):null,
      camera:this.camera.position.toArray(),target:this.controls.target.toArray(),attachmentTargets:this.projectMounts(),
      reticleNdc:this.reticle?.visible&&this.aiming?new THREE.Box3().setFromObject(this.reticle,true).getCenter(new THREE.Vector3()).project(this.camera).toArray():null};
  }
}
