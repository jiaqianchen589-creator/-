import {createGallery} from './space.js';

const pick=s=>document.querySelector(s);
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const mix=(a,b,p)=>a+(b-a)*p;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const narrow=matchMedia('(max-width:799px)');
const overlay=pick('#prelude'),host=pick('.space-inner'),chapters=[...document.querySelectorAll('.scene[data-ch]')];
function intro(){
 let seen=false;try{seen=sessionStorage.getItem('jiaxi-volume-9')==='read'}catch{}
 if(seen||location.hash||reduced.matches)return;
 clearTimeout(window.bookTimeout);const out=overlay.querySelector('output'),skip=overlay.querySelector('button');
 const inputs=[document.fonts.ready,...[...host.querySelectorAll('img')].slice(0,4).map(i=>i.decode())];
 let done=0,value=0,frame=0,closed=false,timer=0;
 const start=performance.now();overlay.hidden=false;
 overlay.style.setProperty('--zoom',Math.ceil(Math.max(innerWidth/88,innerHeight/128)*1.5));
 function close(){if(closed)return;closed=true;overlay.hidden=true;clearTimeout(timer);cancelAnimationFrame(frame);try{sessionStorage.setItem('jiaxi-volume-9','read')}catch{}}
 inputs.forEach(task=>Promise.resolve(task).catch(()=>{}).then(()=>done++));
 function advance(now){
  if(closed)return;
  if(now-start>2600&&done<inputs.length){close();return}
  const target=100*done/inputs.length;
  value=Math.max(0,Math.min(target,(now-start-95)/8.2));out.value=Math.floor(value)+'%';
  if(value>=100){overlay.classList.add('opening-book');timer=setTimeout(close,1180);return}
  frame=requestAnimationFrame(advance);
 }
 skip.onclick=close;
 addEventListener('keydown',e=>{if(!overlay.hidden&&e.key==='Escape')close()});
 frame=requestAnimationFrame(advance);
}
intro();
let gallery=null,raf=0,bounds=[],lastSession=-1,aim=0,bearing=0;
const rectPage=el=>{let n=el,v=0;while(n){v+=n.offsetTop;n=n.offsetParent}return v};
function measure(){bounds=chapters.map(el=>({el,y:rectPage(el),h:el.offsetHeight}));request()}
function remount(){
 gallery?.destroy();gallery=null;
 document.documentElement.classList.toggle('enhanced',!reduced.matches);
 if(!reduced.matches&&!narrow.matches){
  try{gallery=createGallery(host,()=>{gallery?.destroy();gallery=null;request()})}catch{gallery=null}
 }
 if(reduced.matches){for(const el of [host,pick('.pink-wash'),pick('.trade'),pick('.tool-list'),pick('.collection'),pick('.product-focus img'),pick('.shared-space'),pick('.trade .folio-page'),pick('.system-page .folio-page')])el.style.cssText=''}
 measure();
}
function ink(radius,x=55,y=52){
 const points=[];
 for(let i=0;i<32;i++){
  const angle=i*Math.PI/16;
  const grain=1+.082*Math.sin(5*angle+.5)+.053*Math.sin(9*angle-.7)+.032*Math.cos(13*angle);
  points.push((x+radius*grain*Math.cos(angle)).toFixed(2)+'% '+(y+radius*grain*Math.sin(angle)).toFixed(2)+'%');
 }
 return 'polygon('+points.join(',')+')';
}
function render(){
 raf=0;
 const y=scrollY,w=innerWidth,vh=innerHeight;
 let active=0;
 bounds.forEach(({el,y:top},i)=>{if(y+vh*.46>=top)active=i});
 chapters.forEach((el,i)=>i===active?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current'));
 const mark=pick('.bookmark');mark.classList.toggle('end',active===8);mark.classList.toggle('light',[2,3,4,7].includes(active));
 if(reduced.matches)return;
 const local=(i,lead=.5)=>clamp((y+vh*lead-bounds[i].y)/Math.max(1,bounds[i].h));
 const visible=i=>y+vh>=bounds[i].y-vh*.2&&y<=bounds[i].y+bounds[i].h+vh*.2;
 const style=(el,name,value)=>el.style.setProperty(name,value);
 style(mark,'--bx',mix(16,w-mark.offsetWidth-16,smooth(y/(document.documentElement.scrollHeight-vh)))+'px');
 bearing=mix(bearing,aim,.13);
 if(visible(0)||visible(1)||visible(2)){
  const gather=smooth((y/bounds[0].h-.15)/.83);
  const landing=smooth((y+vh*.15-bounds[1].y-bounds[1].h*.38)/(bounds[1].h*.65));
  const pink=smooth((y+vh-bounds[2].y)/(.78*vh));
  pick('.system-page .folio-page').style.clipPath=pink>.999?'none':ink(100*pink);
  const focus=pick('.product-focus img');
  if(!narrow.matches){
   const sx=host.offsetWidth,sy=host.offsetHeight,ratio=focus.naturalWidth/Math.max(1,focus.naturalHeight)||1.8;
   const pw=Math.min(.83*sx,sy*.84*ratio);
   const target=focus.getBoundingClientRect(),scale=mix(mix(.84,.46,gather),target.width/pw,landing);
   const cx=mix(mix(w*.694,w*.245,gather),target.left+target.width/2,landing);
   const cy=mix(mix(vh*.618,vh*.76,gather),target.top+target.height/2,landing);
   style(host,'--gx',(cx-scale*sx*.5+(1-gather)*bearing*6)+'px');
   style(host,'--gy',(cy-scale*sy*.5)+'px');style(host,'--gs',scale);
   style(host,'--siblings',1-gather);gallery?.set(.48*gather);
   // When docked the same image becomes a native, focusable product link.
   pick('.shared-space').style.visibility=landing>.999?'hidden':'visible';
   focus.style.visibility=landing>.999||!host.classList.contains('gpu-ready')?'visible':'hidden';
  }else style(host,'--mobile-turn',(-8+18*local(0,0))+'deg');
  const judgment=smooth((y+vh*.38-bounds[1].y)/(vh*.68));
  style(pick('.judgement'),'--line-shift',((1-judgment)*46)+'px');
  style(pick('.system-page'),'--time-spacing',(-.085+(1-landing)*.2)+'em');
  style(pick('.bigline'),'--headline',(-Math.min(60,y*.12))+'px');
 }
 for(const i of [3,7]){
  if(!visible(i))continue;
  const {el,y:top,h}=bounds[i],enter=1-smooth((y+vh-top)/(vh*.88)),exit=smooth((y-top-h+vh*.52)/(vh*.64));
  const amplitude=narrow.matches?.38:1;
  style(el,'--sheet-y',((enter*.13-exit*.12)*vh*amplitude)+'px');style(el,'--tilt',((enter*4-exit*2)*amplitude)+'deg');
  style(el,'--lean',((enter*2.9-exit*2.2)*amplitude)+'deg');style(el,'--sheet-scale',1-.055*(enter+exit)*amplitude);
 }
 if(visible(4)){
  const p=local(4,.1),session=Math.min(2,Math.floor(p*3));if(session!==lastSession){lastSession=session;document.dispatchEvent(new CustomEvent('portfolio:session',{detail:session}))}
  style(pick('.trade-print'),'--media-turn',(8-16*p)+'deg');
  const end=smooth((y-bounds[4].y-bounds[4].h+vh*.81)/(vh*.8));
  pick('.trade .folio-page').style.clipPath=end>.01?ink(105*(1-end),52,62):'none';
  style(pick('.trade'),'--pull',(1-.33*end));style(pick('.trade'),'--split',(1-smooth(p*3))*22+'px');
 }
 if(visible(5)||visible(6)){
  const p=local(5,.15);
  style(pick('.dark-run'),'--light',(26+local(6,.7)*46)+'%');
  style(pick('.creative-stage'),'--fan',smooth(p*2.3));
  style(pick('.creative-stage'),'--retreat',1-.34*smooth((p-.56)/.43));
  style(pick('.reel'),'--reel-turn',(15-28*p+bearing*3)+'deg');
  document.querySelectorAll('.report-slip').forEach((slip,i)=>style(slip,'--lift',((1-smooth((local(6,.68)-i*.07)*1.9))*62)+'px'));
 }
 if(visible(7)){const fly=smooth((local(7,.3)-.18)*2);style(pick('.collection'),'--turnpage',fly);document.querySelectorAll('.badge').forEach((b,i)=>{style(b,'--ex',([-.022,-.01,.022,-.012,.022][i]*w*fly)+'px');style(b,'--ey',((-25-i*3)*fly)+'px')})}
 if(visible(8))style(pick('.talk'),'--rule',.18+.82*smooth(local(8,.7)*1.6));
 if(Math.abs(bearing-aim)>.015&&active<6)request();
}
function request(){if(!raf)raf=requestAnimationFrame(render)}
addEventListener('scroll',request,{passive:true});addEventListener('resize',measure);
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aim=e.clientX/innerWidth*2-1;request()}},{passive:true});
reduced.addEventListener('change',remount);narrow.addEventListener('change',remount);
new ResizeObserver(measure).observe(document.querySelector('main'));
remount();document.fonts.ready.then(measure);

