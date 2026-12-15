import{clamp,damp,gesture,spring,shortAngle,PARTICLES_PER_COLUMN}from'./interaction-math.js';
// No RAF here. The scroll renderer owns the clock; event handlers only set targets.
export function createInteractions(wake){
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const rig=$('.hero-rig'),space=$('.shared-space'),light=$('.contact-light-rig');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let allowed=false,blocked=false,contact=false,research=false,drag=null,suppress=false;
 let phase=0,velocity=0,release=0,yaw=0,pitch=0,targetYaw=0,targetPitch=0,speed=1,hover=false;
 let stageRect,lightRect,lightAngle=0,targetAngle=0,intensity=0,targetIntensity=0,lx=0,ly=0,tx=0,ty=0;
 const poses=all('.plane,.badge,.personal-links a,.project-entry a').map(hit=>{
  let visual=hit.querySelector('.card-pose');
  if(!visual){visual=document.createElement('div');visual.className='touch-pose';
   const child=hit.matches('.badge')?hit.querySelector('span'):hit.matches('.personal-links a')?hit.querySelector('img'):null;
   if(child){child.before(visual);visual.append(child)}else{while(hit.firstChild)visual.append(hit.firstChild);hit.append(visual)}
  }
  const p={hit,visual,s:{x:0,v:0},target:0,down:false,localX:0,localY:0};
  const clear=()=>{p.target=0;p.down=false;wake()};
  hit.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||blocked)return;p.target=1;wake()});
  hit.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||p.target===0)return;const r=hit.getBoundingClientRect();p.localX=clamp((e.clientX-r.x)/r.width*2-1,-1,1);p.localY=clamp((e.clientY-r.y)/r.height*2-1,-1,1)});
  hit.addEventListener('pointerleave',clear);hit.addEventListener('pointercancel',clear);
  hit.addEventListener('focus',()=>{if(hit.matches(':focus-visible')){p.target=1;wake()}});hit.addEventListener('blur',clear);
  hit.addEventListener('pointerdown',e=>{if(e.button!==0)return;p.down=true;p.target=.5;wake()});
  hit.addEventListener('pointerup',e=>{p.down=false;p.target=e.pointerType==='touch'?0:1;p.s.v=5;wake()});
  hit.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();hit.click()}});
  return p;
 });
 const columns=all('.research-cols>a').map((el,col)=>{
  const pool=document.createElement('span');pool.className='particle-pool';pool.setAttribute('aria-hidden','true');el.querySelector('.report-slip').append(pool);
  const dots=Array.from({length:PARTICLES_PER_COLUMN},(_,i)=>{const dot=document.createElement('i');dot.className='research-chip';dot.style.setProperty('--chip-size',(6+(i*5+col*3)%12)+'px');pool.append(dot);return dot});
  let started=-1,last=-1000,touch=null;
  const emit=()=>{const now=performance.now();if(!research||blocked||now-last<300)return;last=now;started=now;el.classList.add('touched');wake()};
  el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')emit()});el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))emit()});
  el.addEventListener('pointerdown',e=>{touch={x:e.clientX,y:e.clientY,id:e.pointerId}});
  el.addEventListener('pointercancel',()=>touch=null);el.addEventListener('pointerup',e=>{if(touch&&touch.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<10)emit();touch=null});
  return{tick(now){if(started<0)return false;const age=(now-started)/580;if(age>=1||!research||blocked){dots.forEach(d=>d.style.opacity=0);el.classList.remove('touched');started=-1;return false}
   dots.forEach((dot,i)=>{const t=clamp(age-i*.035),x=(i-2)*9*t,y=(18+i*3)*Math.sin(t*Math.PI/2)-(t>.72?Math.sin((t-.72)/.28*Math.PI)*3:0);dot.style.transform=`translate(${x}px,${y}px) scale(${.65+.35*Math.sin(t*Math.PI)})`;dot.style.opacity=reduce?0:String(Math.sin(Math.PI*t)*.85)});return true}};
 });
 function refresh(){stageRect={x:0,y:0,width:innerWidth,height:innerHeight};lightRect=light.getBoundingClientRect()}
 function finish(cancel=false){if(!drag)return;const d=drag;drag=null;if(d.confirmed){suppress=true;release=performance.now();if(cancel)velocity=0;try{space.releasePointerCapture(d.id)}catch{}}space.classList.remove('is-dragging');wake()}
 space.addEventListener('pointerdown',e=>{if(!allowed||blocked||reduce||e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,time:e.timeStamp,confirmed:false,touch:e.pointerType==='touch'};velocity=0;suppress=false});
 space.addEventListener('pointermove',e=>{
  if(!allowed||blocked)return;
  if(e.pointerType!=='touch'){hover=true;targetYaw=(e.clientX/stageRect.width*2-1)*15;targetPitch=-(e.clientY/stageRect.height*2-1)*10;wake()}
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,type=gesture(dx,dy,drag.touch);
  if(!drag.confirmed&&type==='scroll'){finish(true);return}if(!drag.confirmed&&type!=='drag')return;
  if(!drag.confirmed){drag.confirmed=true;space.setPointerCapture(e.pointerId);space.classList.add('is-dragging')}
  e.preventDefault();const step=(e.clientX-drag.lastX)/stageRect.width*5,dt=Math.max(.008,(e.timeStamp-drag.time)/1000);
  phase+=step;velocity=clamp(.7*velocity+.3*step/dt,-3,3);targetPitch=clamp(targetPitch-(e.clientY-drag.lastY)*.08,-12,12);
  drag.lastX=e.clientX;drag.lastY=e.clientY;drag.time=e.timeStamp;wake();
 },{passive:false});
 space.addEventListener('pointerup',()=>finish());space.addEventListener('pointercancel',()=>finish(true));space.addEventListener('lostpointercapture',()=>finish(true));
 space.addEventListener('pointerleave',()=>{hover=false;if(!drag){targetYaw=targetPitch=0;wake()}});
 // Consume only the click generated by a confirmed drag; the next real down resets it.
 space.addEventListener('click',e=>{if(suppress){suppress=false;e.preventDefault();e.stopImmediatePropagation()}},true);
 const lightInput=e=>{if(!contact||blocked||reduce)return;const r=lightRect,dx=e.clientX-(r.x+r.width/2),dy=e.clientY-(r.y+r.height/2),radius=r.width*1.25;const distance=Math.hypot(dx,dy);targetIntensity=clamp(1-distance/(radius*2));if(distance>3)targetAngle=Math.atan2(dy,dx);tx=clamp(dx/radius,-1,1);ty=clamp(dy/radius,-1,1);wake()};
 $('.contact-page').addEventListener('pointermove',lightInput,{passive:true});light.addEventListener('pointerdown',lightInput,{passive:true});
 const releaseLight=()=>{targetIntensity=0;tx=ty=0;wake()};light.addEventListener('pointerup',releaseLight);light.addEventListener('pointercancel',releaseLight);$('.contact-page').addEventListener('pointerleave',releaseLight);
 const reset=()=>{finish(true);hover=false;targetYaw=targetPitch=0;velocity=0;releaseLight();poses.forEach(p=>{p.target=0;p.down=false})};
 addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else{refresh();wake()}});
 refresh();
 return{refresh,phase:()=>phase,tick(dt,now,state){
  allowed=state.hero;blocked=state.blocked;research=state.research;const wasContact=contact;contact=state.contact;
  if(contact&&!wasContact)lightRect=light.getBoundingClientRect();
  if((blocked||!allowed)&&drag)finish(true);
  if(!allowed||blocked){hover=false;targetYaw=targetPitch=0;velocity=0}
  speed=damp(speed,hover||drag?.confirmed?.valueOf()? .25:1,dt,.2);
  if(allowed&&!blocked&&!reduce){phase+=dt*2*Math.PI/29*speed;if(!drag&&now-release<1000){phase+=velocity*dt;velocity*=Math.exp(-dt/.35)}else if(!drag)velocity=0}
  yaw=damp(yaw,targetYaw,dt);pitch=damp(pitch,targetPitch,dt);
  rig.style.transform=`rotateY(${yaw}deg) rotateX(${pitch}deg)`;
  let moving=allowed&&!blocked&&!reduce;
  for(const p of poses){if(blocked||p.hit.closest('[inert]'))p.target=0;const x=reduce?0:spring(p.s,p.target,dt);const hero=p.hit.classList.contains('plane');p.visual.style.transform=`translate3d(0,${-x*(hero?14:12)}px,${hero?x*24:0}px) rotateX(${hero?-p.localY*x*5:0}deg) rotateY(${hero?p.localX*x*5:0}deg) rotateZ(${hero?0:x*1.5}deg) scale(${p.down?.98:1+x*.04})`;moving||=Math.abs(p.s.v)+Math.abs(p.s.x-p.target)>.001}
  if(!contact||blocked)targetIntensity=0;
  intensity=damp(intensity,targetIntensity,dt,targetIntensity>intensity?.12:.55);lx=damp(lx,tx,dt);ly=damp(ly,ty,dt);lightAngle=damp(lightAngle,shortAngle(lightAngle,targetAngle),dt);
  if(contact){light.style.setProperty('--intensity',reduce?'0':intensity.toFixed(3));light.style.setProperty('--light-angle',lightAngle+'rad');light.style.setProperty('--light-x',(50+lx*42)+'%');light.style.setProperty('--light-y',(50+ly*42)+'%');light.querySelector('.contact-surface').style.transform=`rotateY(${lx*intensity*4}deg) rotateX(${-ly*intensity*4}deg)`;moving||=Math.abs(intensity-targetIntensity)>.002||Math.abs(shortAngle(lightAngle,targetAngle)-lightAngle)>.002}
  for(const col of columns)moving=col.tick(now)||moving;
  return moving;
 }};
}
