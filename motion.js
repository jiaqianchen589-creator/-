import {createGallery} from './space.js';
const {gsap,ScrollTrigger}=window;
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=(lo,hi,x)=>{const u=clamp((x-lo)/(hi-lo));return u*u*(3-2*u)};
const maskPoints=Array.from({length:36},(_,i)=>{const a=i*2*Math.PI/36;const k=1+.035*Math.sin(5*a)+.048*Math.cos(3*a);return [Math.cos(a)*k,Math.sin(a)*k]});
function paint(obj,opacity,y=0){
 obj.style.opacity=String(opacity);obj.style.visibility=opacity<.025?'hidden':'visible';obj.style.transform='translate3d(0,'+y+'px,0)';
}
if(gsap&&ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);
 const mm=gsap.matchMedia();
 mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)',()=>{
  const host=$('.artifact-space'),stage=$('.stage'),chapter=$('.chapter-copy');
  const gallery=createGallery(host,()=>{mm.revert();document.documentElement.dataset.motion='static'});
  if(!gallery)return; // No graphics context: keep the complete semantic reading order.
  chapter.removeAttribute('id');$('.net-anchor').id='netease';
  document.body.classList.add('motion-ready');
  const beats=all('.beat'),layers=all('.rule-layers span'),hero=all('.hero-copy,.hero-foot'),display=$('.display-line'),mask=$('.lav-mask');
  let ratio=1;
  const measure=()=>{ratio=stage.clientWidth/Math.max(1,stage.clientHeight)};
  function render(p){
   const enter=smooth(.22,.47,p),radius=135*smooth(.155,.455,p);
   mask.style.clipPath='polygon('+maskPoints.map(([x,y])=>(71+x*radius)+'% '+(49+y*radius*ratio)+'%').join(',')+')';
   display.style.transform='translate3d('+(-p*17)+'%,'+(-130*p)+'px,0)';display.style.opacity=1-smooth(.025,.23,p);
   for(const el of hero){paint(el,1-smooth(.085,.255,p),-36*smooth(.04,.30,p));el.inert=p>.25}
   paint(chapter,enter,(1-enter)*30);chapter.inert=enter<.025;
   const middle=smooth(.55,.598,p),end=smooth(.766,.812,p);
   [1-middle,middle*(1-end),end].forEach((alpha,i)=>paint(beats[i],alpha,14*(1-alpha)));
   const peel=smooth(.50,.64,p)*(1-smooth(.763,.881,p));
   layers.forEach((el,i)=>{el.style.opacity=peel;el.style.transform='translate3d('+((i-1)*60*peel)+'px,'+((i-1)*25*peel)+'px,'+(i*25*peel)+'px) rotateY('+(-18*peel)+'deg)';});
   paint($('.handoff'),smooth(.15,.217,p)*(1-smooth(.338,.396,p)),10*(1-smooth(.15,.24,p)));
   const link=$('.stage-product');paint(link,smooth(.91,.97,p));link.inert=p<.93;
   gallery.set(p);
  }
  measure();render(0);
  const trigger=ScrollTrigger.create({trigger:'.journey',start:()=> 'top '+$('.mast').offsetHeight+'px',end:'bottom bottom',onRefresh:s=>{measure();render(s.progress)},onUpdate:s=>render(s.progress)});
  return ()=>{trigger.kill();gallery.destroy();$('.net-anchor').removeAttribute('id');chapter.id='netease';document.body.classList.remove('motion-ready');
   [...beats,...layers,...hero,display,chapter,mask].forEach(el=>{el.removeAttribute('style');el.inert=false});};
 });
 mm.add('(prefers-reduced-motion: no-preference)',()=>{
  const desktop=innerWidth>=768,follow=(el,from,to,range=el)=>gsap.fromTo(el,from,{...to,ease:'none',scrollTrigger:{trigger:range,start:'top 97%',end:'bottom 38%',scrub:true,invalidateOnRefresh:true}});
  follow('.commerce-veil',{rotation:0,yPercent:0},{rotation:desktop?-3:0,yPercent:-106},'.harvest');
  follow('.harvest img',{scale:1.12,yPercent:-4},{scale:1.02,yPercent:1},'.harvest');
  all('.bars i').forEach(el=>follow(el,{scaleY:.07},{scaleY:1},'.gmv'));
  follow('.film-sequence',{xPercent:desktop?-12:-5},{xPercent:0},'.cinema');
  follow('.cinema video',{clipPath:'inset(16% 10% round 3px)',scale:.89},{clipPath:'inset(0% 0% round 0px)',scale:1},'.cinema');
  all('.market-note>img,.market-type').forEach((el,i)=>follow(el,{rotation:i===1?-4:2.5,xPercent:i===1?-3:2},{rotation:0,xPercent:0},'.perspectives .rail'));
  if(desktop){
   const cinema=$('.cinema'),strip=$('.film-sequence'),source=strip.lastElementChild,player=cinema.querySelector('video');
   const frame=source.cloneNode();frame.className='film-transfer';frame.alt='';frame.setAttribute('aria-hidden','true');cinema.append(frame);
   function align(progress){
    const a=source.getBoundingClientRect(),b=player.getBoundingClientRect(),c=cinema.getBoundingClientRect();
    const k=smooth(.08,.84,progress),inMotion=k>0&&k<1&&player.paused&&player.currentTime===0;
    frame.hidden=!inMotion;source.style.visibility=inMotion?'hidden':'';
    if(!inMotion)return;
    frame.style.width=(a.width+(b.width-a.width)*k)+'px';frame.style.height=(a.height+(b.height-a.height)*k)+'px';
    frame.style.transform='translate3d('+(a.left-c.left+(b.left-a.left)*k)+'px,'+(a.top-c.top+(b.top-a.top)*k)+'px,0)';
   }
   const reel=ScrollTrigger.create({trigger:cinema,start:'top 86%',end:'center 36%',onUpdate:s=>align(s.progress),onRefresh:s=>align(s.progress)});
   const play=()=>align(reel.progress);player.addEventListener('play',play);player.addEventListener('pause',play);
   follow('.contact .wrap',{y:35},{y:0},'.contact');
   return ()=>{player.removeEventListener('play',play);player.removeEventListener('pause',play);frame.remove();source.style.visibility=''};
  }
  if(!desktop)follow('.planes',{rotationY:-5,xPercent:-1.5},{rotationY:5,xPercent:1.5},'.artifact-space');
 });
 document.fonts?.ready.then(()=>ScrollTrigger.refresh());
 document.addEventListener('toggle',()=>ScrollTrigger.refresh(),true);
}

