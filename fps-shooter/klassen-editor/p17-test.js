// Editor-only game balance. The test owns its counters and never writes to the class bank.
export function pistolProfile(a,weapon){
  if(weapon?.id==='rv06')return {auto:false,hands:1,size:weapon.capacity,reloadMs:1600,spread:1};
  return {
    auto:a.trigger==='holdTrigger',
    hands:a.akimbo==='akimbo'?2:1,
    size:a.ammo==='extension02'?24:17,
    reloadMs:a.ammo==='fastMag'?1000:1600,
    spread:a.laser==='laser' ? .65 : 1
  };
}

export class PistolTest {
  constructor(attachments,weapon){
    this.rules=pistolProfile(attachments,weapon);
    this.ammo=Array(this.rules.hands).fill(this.rules.size);
    this.shots=0;this.next=0;this.held=false;this.due=0;this.finish=0;
  }
  get full(){return this.ammo.every(n=>n===this.rules.size);}
  release(){this.held=false;}
  reload(t){
    if(this.finish||this.full)return false;
    this.release();this.finish=t+this.rules.reloadMs;return true;
  }
  press(t){
    if(this.held||this.finish)return;
    this.held=true;return this.fire(t);
  }
  advance(t){
    if(this.finish&&t>=this.finish){this.ammo.fill(this.rules.size);this.finish=0;this.next=0;}
    if(this.held&&this.rules.auto&&t>=this.due)return this.fire(t);
  }
  fire(t){
    const hand=this.next;
    if(!this.ammo[hand]||this.finish)return;
    this.ammo[hand]--;this.next=(hand+1)%this.rules.hands;
    this.due=t+130;
    // A repeatable, evenly distributed pattern makes two loadouts comparable.
    const n=++this.shots,angle=2.39996323*n,r=Math.sqrt((.378+n*.75487766)%1)*this.rules.spread;
    return {hand,x:r*Math.cos(angle),y:r*Math.sin(angle)};
  }
}

const $=id=>document.getElementById(id);
const seconds=ms=>(ms/1000).toFixed(1).replace('.',',')+' s';

// Temporarily reuse the editor canvas and its two configured models.
function mountTest(preview){
  preview.triggerMotion.reset();
  const host=preview.host,parent=host.parentNode,next=host.nextSibling;
  const {pistol,camera,controls}=preview;
  const saved={position:camera.position.clone(),target:controls.target.clone(),fov:camera.fov,near:camera.near,far:camera.far,enabled:controls.enabled,
    width:host.clientWidth,height:host.clientHeight};
  const revolver=preview.weapon.id==='rv06';
  const hands=[revolver?preview.model:pistol.main];if(pistol?.twin?.visible)hands.push(pistol.twin);
  const rest=hands.map(h=>({position:h.position.clone(),rotation:h.rotation.clone(),scale:h.scale.clone()}));
  controls.enabled=false;
  host.inert=true;$('range-scene').append(host);
  let progress=0,recoil=0,which=0;
  function pose(){
    const s=Math.min(1,camera.aspect/1.65);
    camera.fov=52;camera.near=.001;camera.far=10;
    camera.position.set(-.303,.139,0);camera.lookAt(.8,.139,0);camera.updateProjectionMatrix();
    hands.forEach((gun,i)=>{
      const sign=i===0?1:-1,kick=which===i?recoil:0;
      const dip=Math.sin(progress*Math.PI);
      gun.position.set(.03*dip-.017*kick,.013-.135*dip+.016*kick,sign*.134*s);
      if(revolver){
        // The studio prop uses arbitrary art units. Only adapt its temporary range pose.
        gun.scale.setScalar(.078);
        gun.position.x+=.048;gun.position.y+=.028;
      }else if(pistol.pivot)gun.position.sub(gun.parent.position);
      gun.rotation.set(sign*(.065+.23*dip),sign*.32*s,-.035+.13*kick-.48*dip);
    });
    preview.draw();
  }
  preview.testPose=pose;preview.resize();
  return {
    draw(p,k,h){progress=p;recoil=k;which=h;pose();},
    restore(){
      preview.triggerMotion.reset();preview.testPose=null;host.inert=false;parent.insertBefore(host,next);
      hands.forEach((gun,i)=>{gun.position.copy(rest[i].position);gun.rotation.copy(rest[i].rotation);gun.scale.copy(rest[i].scale);});
      controls.enabled=saved.enabled;preview.resize();
      if(host.clientWidth===saved.width&&host.clientHeight===saved.height){
        camera.fov=saved.fov;camera.near=saved.near;camera.far=saved.far;
        camera.position.copy(saved.position);controls.target.copy(saved.target);
        camera.updateProjectionMatrix();controls.update();preview.draw();
      }
    }
  };
}

export function openPistolTest(preview,attachments){
  const dialog=$('p17-test');if(dialog.open)return;
  const session=new PistolTest(attachments,preview.weapon),rules=session.rules;
  const reload=$('range-reload'),fire=$('range-fire'),target=$('range-target'),marks=$('range-marks');
  const label=reload.querySelector('span'),hud=$('range-counters');
  const abort=new AbortController(),on=(el,event,handler)=>el.addEventListener(event,handler,{signal:abort.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('range-weapon').textContent=preview.weapon.name;
  $('range-mode').textContent=[rules.hands===2?'Akimbo':'',rules.auto?'Dauerfeuer':'Einzelfeuer',rules.spread<1?'Laser':''].filter(Boolean).join(' · ');
  marks.replaceChildren();hud.replaceChildren();
  target.classList.toggle('with-laser',rules.spread<1);
  target.style.setProperty('--diameter',rules.spread*60+'%');
  const meters=session.ammo.map((_,i)=>{
    const meter=document.createElement('span');meter.className=i===0?'right-hand':'left-hand';
    const count=document.createElement('b');meter.append(count,' / '+rules.size);hud.append(meter);return count;
  });
  let raf=0,last=-Infinity,hand=0,source=null,wasBusy=false;
  function updateHud(){
    meters.forEach((m,i)=>{m.textContent=session.ammo[i];m.parentNode.classList.toggle('empty',!session.ammo[i]);});
    reload.disabled=session.full||!!session.finish;
    label.textContent=session.finish?'Lädt …':'Nachladen';
    reload.classList.toggle('busy',!!session.finish);
    fire.classList.toggle('active',session.held&&session.ammo.some(Boolean));
    fire.setAttribute('aria-disabled',String(!!session.finish||!session.ammo.some(Boolean)));
    dialog.dataset.shots=String(session.shots);
    dialog.dataset.reloadMs=String(rules.reloadMs);
  }
  function mark(shot,t){
    if(!shot)return;
    preview.triggerMotion.press();
    const dot=document.createElement('i');dot.style.left=50+shot.x*30+'%';dot.style.top=50+shot.y*30+'%';
    marks.append(dot);if(marks.childElementCount>48)marks.firstChild.remove();
    last=t;hand=shot.hand;updateHud();
  }
  function queue(){if(!raf)raf=requestAnimationFrame(frame);}
  function frame(t){
    raf=0;if(!dialog.open)return;
    mark(session.advance(t),t);
    const busy=!!session.finish,age=Math.max(0,t-last);
    if(wasBusy&&!busy){updateHud();marks.replaceChildren();}
    wasBusy=busy;
    const p=busy?Math.max(0,1-(session.finish-t)/rules.reloadMs):0;
    if(busy)label.textContent=seconds(Math.max(0,session.finish-t));
    reload.style.setProperty('--remaining',p*100+'%');
    const kick=age<130?Math.sin(Math.PI*Math.sqrt(age/130)):0;
    if(!reduced)view.draw(p,kick,hand);
    if(busy||age<130||(session.held&&rules.auto&&session.ammo.some(Boolean)))queue();
  }
  function press(key){
    if(source!==null||session.finish)return;
    source=key;const t=performance.now();mark(session.press(t),t);queue();
  }
  function release(key){
    if(key!==source)return;
    source=null;session.release();preview.triggerMotion.release();updateHud();
  }
  function load(){
    if(!session.reload(performance.now()))return;
    preview.triggerMotion.reset();
    wasBusy=true;updateHud();queue();
  }
  for(const node of [$('range-shot'),fire]){
    on(node,'pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      e.preventDefault();node.setPointerCapture(e.pointerId);press(e.pointerId);
    });
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(node,ev,e=>release(e.pointerId));
    on(node,'click',e=>{if(e.detail===0){press('click');release('click');}});
  }
  on(window,'blur',()=>release(source));
  on(document,'visibilitychange',()=>{if(document.hidden)release(source);});
  on(dialog,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['Space','KeyR'].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;
    if(e.code==='KeyR')load();else press('key');
  });
  on(window,'keyup',e=>{if(e.code==='Space')release('key');});
  on(reload,'click',load);on($('range-back'),'click',()=>dialog.close());
  on(dialog,'close',()=>{
    abort.abort();cancelAnimationFrame(raf);session.release();view.restore();
    $('test-pistol').focus({preventScroll:true});
  });
  updateHud();reload.style.setProperty('--remaining','0%');
  dialog.showModal();
  const view=mountTest(preview);
}
