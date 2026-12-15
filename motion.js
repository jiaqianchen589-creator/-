import {createGallery} from './space.js';
import {createInteractions} from './interactions.js';
import {handoff} from './interaction-math.js';
const pick=s=>document.querySelector(s),many=s=>Array.from(document.querySelectorAll(s));
const chapters=many('.scene[data-ch]'),pages=chapters.map(el=>el.querySelector('.folio-page'));
const host=pick('.space-inner'),space=pick('.shared-space'),gallery=createGallery(host);
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),root=document.documentElement;
const cover=pick('#prelude'),book=pick('.volume'),bookmark=pick('.bookmark');
const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const prop=(el,k,v)=>el.style.setProperty(k,v);
const move=(el,t)=>el.style.transform=t;
const shift=(el,x,y,s=1)=>move(el,`translate3d(${x}px,${y}px,0) scale(${s})`);
const reveal=(el,a)=>{el.style.clipPath=a>=.999?'none':`inset(0 0 ${100-clamp(a)*100}% 0)`};
const setVisible=(el,yes)=>{el.style.visibility=yes?'visible':'hidden'};
let h=0,w=0,compact=false,enabled=false,starts=[],lengths=[],raf=0,turn=0,angle=0,aim=0,prior=0,prevY=-1,active=-1;
let opening=!cover.hidden,done=0,count=0,begun=performance.now(),opened=0;
const identity=pick('.hero-identity'),header=pick('.folio-nav'),base=pick('.hero-base'),headline=pick('h1');
const device=pick('.product-focus'),trade=pick('.trade-print'),stage=pick('.creative-stage'),reel=pick('.reel');
const papers=many('.sheet .folio-page'),haze=pick('.haze'),badges=many('.badge'),about=pick('#about'),index=pick('.collection-title');
const readAt=[0,.57,.46,0,.33,.51,.59,.29,1];
let activeSession=-1,manualY=null,inkShape=[],filmVisible=false;
const interactions=createInteractions(request);
const filmPlayer=pick('.film-player');
let systemMask=null;
const nodes=sel=>many(sel);
function fit(){
 headline.style.transform=!compact?'scaleX('+(w*.94/headline.offsetWidth)+')':'';
}
function endBook(){
 if(!opening)return;
 opening=false;cover.hidden=true;clearTimeout(window.bookTimeout);
 headline.style.clipPath='';header.style.opacity='';identity.querySelector('p').style.opacity='';base.style.opacity='';
 try{sessionStorage.setItem('jiaxi-volume-11','read')}catch{}
}
function prepare(){
 if(!opening)return;
 const inputs=[document.fonts.load('96px Instrument'),document.fonts.ready,...many('.shared-space img').map(im=>im.decode())];
 count=inputs.length;
 for(const task of inputs)Promise.resolve(task).catch(()=>{}).then(()=>done++);
 pick('[data-skip]').onclick=endBook;
 addEventListener('keydown',e=>{if(opening&&['Tab','Escape','PageDown','ArrowDown',' '].includes(e.key))endBook()});
}
function bookFrame(now){
 if(!opening)return;
 if(scrollY>0||!enabled||now-begun>3650||cover.hidden){endBook();return}
 const progress=Math.max(0,Math.min(done/count,(now-begun-110)/735));
 pick('.cover output').value=Math.floor(progress*100)+'%';
 if(progress>=1&&!opened)opened=now;
 const time=opened?(now-opened)/1000:0;
 const swing=ease(time,.13,.6),push=ease(time,.52,1.21);
 const bw=book.offsetWidth,bh=book.offsetHeight;
 move(book,`translateX(${swing*bw*.42}px) rotateY(${-9+10*swing}deg) rotateZ(${1-6*swing}deg)`);
 move(pick('.cover'),`translateZ(6px) rotateY(${-157*swing}deg)`);
 move(pick('.second'),`translateZ(4px) rotateY(${-168*ease(time,.26,.66)}deg)`);
 move(pick('.leaf'),`translateZ(2px) rotateY(${-174*ease(time,.34,.73)}deg)`);
 if(time>.55){
  // The moving aperture is the black spread. The contents behind it are the live homepage.
  const rw=lerp(.52*bw,w*.57,push),rh=lerp(.46*bh,h*.62,push),skew=.09*(1-push);
  const coords=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>`${w*.5+rw*i+rh*j*skew}px ${h*.5+rh*j-rw*i*skew}px`).join(',');
  cover.style.clipPath=`polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${coords})`;
 }
 const letters=ease(time,.9,1.43);
 headline.style.clipPath=`polygon(0 0,${letters*123}% 0,${letters*123-20}% 100%,0 100%)`;
 header.style.opacity=ease(time,.86,1.16);
 identity.querySelector('p').style.opacity=base.style.opacity=ease(time,1.08,1.42);
 if(time>1.43)endBook();
}
function measure(preserve=false){
 const oldIndex=preserve&&enabled&&starts.length?Math.max(0,starts.findLastIndex(s=>scrollY>=s)):-1;
 const oldPhase=oldIndex>=0?(scrollY-starts[oldIndex])/lengths[oldIndex]:0;
 w=innerWidth;h=innerHeight;compact=w/h<=1.1||w<=800;
 fit();gallery.measure();interactions.refresh();
 // Window height is a layout constraint, not an animation capability.
 // The old 620px gate silently disabled desktop motion at common DPI / window sizes.
 const should=!reduced.matches;
 if(enabled!==should||!starts.length){
  enabled=should;
  root.classList.toggle('enhanced',enabled);
  if(enabled)pick('main').prepend(space);else{
   if(starts.length){
    pages[0].append(space);starts=[];
    for(const el of many('main [style]'))for(const p of ['transform','translate','rotate','opacity','visibility','clip-path','height','mask-image','border-radius'])el.style.removeProperty(p);
    for(const el of [space,...pages,pick('.badge-field'),about])el.inert=false;
    chapters[active]?.scrollIntoView();
   }
   endBook();return;
  }
 }
 if(!enabled)return;
 prop(root,'--H',h+'px');
 lengths=[1.25*h,1.44*h,2.07*h,pages[3].offsetHeight,1.27*h,1.48*h,1.28*h,1.85*h,.59*h].map(Math.round);
 let acc=0;
 starts=lengths.map((len,i)=>{const y=acc;acc+=len;chapters[i].style.height=(len+(i===8?h:0))+'px';return y});
 if(oldIndex>=0)scrollTo(0,starts[oldIndex]+lengths[oldIndex]*oldPhase);
 inkShape=Array.from({length:151},(_,k)=>{
  const a=k/151*Math.PI*2,r=1+.117*Math.sin(4*a+.7)+.074*Math.sin(9*a)+.038*Math.cos(25*a)+.017*Math.cos(69*a);
  return [r*Math.cos(a),r*Math.sin(a)];
 });
 const points=Array.from({length:64},(_,i)=>{const a=i/64*Math.PI*2,r=1+.12*Math.sin(a*3+.7)+.055*Math.cos(a*7)+.018*Math.sin(a*13);return [.5+Math.cos(a)*r*.3,.52+Math.sin(a)*r*.3]});
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2].join(' ');
 const path='M'+mid(points.at(-1),points[0])+points.map((pt,i)=>' Q'+pt.join(' ')+' '+mid(pt,points[(i+1)%points.length])).join('')+' Z';
 let defs=pick('#ink-definitions');if(!defs){defs=document.createElementNS('http://www.w3.org/2000/svg','svg');defs.id='ink-definitions';defs.setAttribute('width','0');defs.setAttribute('height','0');defs.innerHTML='<defs><clipPath id="system-ink" clipPathUnits="objectBoundingBox"><path/></clipPath></defs>';document.body.append(defs)}
 systemMask=defs.querySelector('path');systemMask.setAttribute('d',path);
 request();
}
function iris(el,fraction,cy=.5){
 if(fraction>=.999){el.style.clipPath='none';return}
 const r=88*fraction;
 el.style.clipPath='polygon('+inkShape.map(([x,y])=>(50+x*r).toFixed(2)+'% '+(cy*100+y*r).toFixed(2)+'%').join(',')+')';
}
function sheet(el,enter,exit,flow=false){
 const r=1-enter,tilt=(3.1*r-2.9*exit)*(compact?.62:1);
 const y=flow?h*r*.13-h*exit*.13:h*1.12*(r-exit);
 move(el,`translateY(${y}px) rotate(${tilt}deg) scale(${1-.062*(r+exit)})`);
 el.style.borderRadius=(18*(r+exit))+'px';
}
function go(id){
 const i=id==='about'?7:chapters.findIndex(c=>c.id===id);
 if(i<0||!enabled)return;
 endBook();scrollTo(0,starts[i]+lengths[i]*(id==='about'?.69:readAt[i]));request();
}
function render(now){
 raf=0;
 if(document.hidden||!enabled)return;
 const y=Math.max(scrollY,0),dt=Math.min(.05,Math.max(0,(now-prior)/1000));prior=now;
 const p=starts.map((s,i)=>(y-s)/lengths[i]);
 const [a,b,c,d,e,f,g,k,j]=p;
 const reading=p.findLastIndex(v=>v>=-.0001);
 const current=Math.max(0,reading);
 const ready=!!pick('.drawer.is-open,dialog[open]')||!!document.fullscreenElement||!!filmPlayer.querySelector('video').webkitDisplayingFullscreen;
 const handQ=(y-(starts[2]-.40*h))/(.98*h),relay=handoff(handQ);
 const extra=interactions.tick(dt,now,{hero:a<.24,blocked:ready||opening,research:g>.28&&g<.82,contact:j>-.1});
 prevY=y;
 if(opening&&a>.99)endBook();
 const hero=a<1&&y<starts[1],between=b>=-.2&&b<1,operations=c>=-.18&&c<=1.012;
 const list=y>starts[3]-h*1.02&&d<1.03,harvest=y>starts[4]-h*1.06&&e<1.01;
 const filming=f>=-.08&&f<=1.01,global=g>=-.04&&g<=1,portfolio=k>=-.23&&k<1,contact=j>=-.72;
 if(active!==current){
  chapters.forEach((el,i)=>{if(i===current)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
  active=current;
 }
 [hero,between,operations,list,harvest,filming,global,portfolio,contact].forEach((v,i)=>{
  setVisible(pages[i],v);
  pages[i].inert=!v||(i===0&&a>.35)||(i===1&&(b<.25||b>.83))||(i===2&&(c<.22||c>.6))||(i===4&&(e<-.12||e>.76))||(i===5&&(f<.24||f>.83))||(i===6&&(g<.28||g>.82))||(i===7&&(k<-.05||k>.85))||(i===8&&j<-.1)
 });
 const progress=clamp(y/starts[8]);
 prop(bookmark,'--bx',lerp(w*.055,w-bookmark.offsetWidth-w*.055,ease(progress))+'px');
 bookmark.classList.toggle('light',c>-.07&&e<.83||k>-.12&&k<.88);
 bookmark.classList.toggle('end',a<.26||k>.89||opening);
 angle=lerp(angle,aim,1-Math.exp(-dt*10));
 if(hero){
  const exit=ease(a,.13,.46);
  shift(identity,0,-h*.36*exit,1-.18*exit);
  identity.style.clipPath=exit?`inset(-10% -5% ${exit*300-180}% -5%)`:"none";shift(header,0,-h*.22*exit);shift(base,0,h*.26*exit);
  bookFrame(now);
 }
 setVisible(space,c<.34);
 if(c<.34){
  const fold=ease(a,.31,.945),land=ease(b,.01,.44),trigger=ease(handQ,0,.2),dock=relay.device;
  gallery.set(interactions.phase(),fold,0,relay.flip);
  const left=(compact?0:-.201*w)*land*(1-trigger),down=compact?-.12*h:.11*h;
  const py=lerp(lerp(0,down,land),h*.01,trigger);
  const scale=lerp(1,compact?(w>620?.57:.72):.85,land)+.24*dock;
  shift(host,left,py,scale);
  space.style.opacity=1-relay.retire;
  space.inert=a>.28;
  space.style.maskImage=a>.48?'none':'';
  host.querySelector('.p0').classList.toggle('architect',b>.21&&c<.06);
 }
 if(between){
  const lift=ease(b,-.01,.42),exit=ease(b,.715,.94);
  const heading=pick('.judgement h2');
  shift(heading,0,h*(.42*(1-lift)-.53*exit));
  nodes('.judgement h2 span').forEach((line,i)=>reveal(line,ease(b,.015+i*.045,.25+i*.045)));
  shift(pick('.judgement .rubric'),0,h*.32*(1-lift));
  const note=pick('.diagnosis-note');shift(note,0,h*(.34*(1-lift)-.44*exit));
  reveal(note,ease(b,.18,.43)*(1-exit));
 }
 if(operations){
  const enter=relay.ink,dock=relay.device;
  pages[2].style.clipPath=enter>=.999?'none':'url(#system-ink)';
  const size=Math.max(.0001,enter*3.7);systemMask.setAttribute('transform',`translate(.5 .52) scale(${size}) translate(-.5 -.52)`);
  device.style.transform=`translate(-50%,-50%) scale(${.43+.57*dock}) rotateY(${(1-dock)*42}deg)`;
  device.style.opacity=dock;
  nodes('.timeprint span').forEach((el,i)=>shift(el,(i?1:-1)*w*.31*(1-dock),0));
  reveal(pick('.system-page h2'),relay.title);
  nodes('.flow span').forEach((el,i)=>reveal(el,ease(c,.2+i*.05,.31+i*.05)));
 }
 if(list){
  const enter=ease(y,starts[3]-h,starts[3]),exit=ease(y,starts[4]-h,starts[4]);
  sheet(papers[0],enter,exit,true);
  nodes('.rows>a').forEach((row,i)=>{
   const u=(starts[3]+row.offsetTop-y)/h;
   const u0=ease(u,.45,1);
   row.style.opacity=1-.32*u0;
   row.children[1].style.transform=`translateX(${(i%2?-1:1)*u0*12}%) scale(${1-.26*u0})`;
  });
 }
 if(harvest){
  const side=1-ease(e,-.52,.145),end=ease(e,.704,1);
  nodes('.trade h2 span').forEach((line,i)=>shift(line,w*(i?1:-1)*side*.12,0));
  const session=e<.33?0:e<.52?1:2;
  if(manualY!==null&&Math.abs(y-manualY)>10){activeSession=-1;manualY=null}
  if(manualY===null&&session!==activeSession){
   document.dispatchEvent(new CustomEvent('portfolio:session',{detail:session}));activeSession=session;
  }
  iris(pages[4],1-end,.485);
  move(trade,`translate(-50%,-50%) scale(${1-.86*end}) rotate(${-7*end}deg)`);
  shift(pick('.still img'),0,12*(.5-clamp(e)),1.075);
 }
 setVisible(haze,e>.65&&k<.01);
 if(e>.65&&k<.01)move(haze,`translateX(${(clamp((f+.25)/2.3)-.5)*9}%) scale(1.16) rotate(${clamp(f)*2}deg)`);
 const visibleFilm=filming&&f>=.12&&f<=.84&&!pick('.drawer.is-open,dialog[open]');
 if(visibleFilm!==filmVisible){filmVisible=visibleFilm;document.dispatchEvent(new CustomEvent('portfolio:film-visibility',{detail:visibleFilm}))}
 if(filming){
  const rise=ease(f,-.055,.34),out=ease(f,.774,1),show=rise*(1-out);
  shift(stage,0,0,show);
  filmPlayer.style.opacity=show;filmPlayer.style.translate=`0 ${(1-show)*h*.12}px`;
  move(reel,`translate(-50%,-50%) rotateY(${26-39*rise+angle*4+54*out}deg) rotateZ(${6+out*23}deg)`);
  nodes('.strip').forEach((el,i)=>el.style.translate=`${(i%2?-1:1)*(1-show)*-25}% ${25*(1-show)}%`);
  reveal(pick('.creative-intro'),show);reveal(pick('.creative-result'),show);
  iris(stage,ease(show,0,.92));

 }
 if(global){
  const arrive=ease(g,0,.29);
  shift(pick('.global-page h2'),0,(1-arrive)*h*.28);
  reveal(pick('.global-page h2'),arrive);
  nodes('.global-page .folio-page>p,.global-page .claim').forEach(el=>reveal(el,ease(g,.1,.34)));
  nodes('.research-cols a').forEach((el,i)=>{
   const u=ease(g,.17+i*.045,.42+i*.045);
   shift(el,0,(1-u)*h*.39);
   el.querySelector('.report-slip').style.translate='0 '+(100*(1-u)-clamp(g)*7)+'%';
  });
 }
 if(portfolio){
  const enter=ease(k,-.19,.036),exit=ease(k,.8,1),slide=ease(k,.445,.663);
  sheet(papers[1],enter,exit);
  index.style.translate=`0 ${-slide*h*.48}px`;
  reveal(index,1-slide);
  badges.forEach((el,i)=>{
   const r=1-enter;
   el.style.translate=`${(i%2?1:-1)*w*r*.13+(i===1?0:i===2||i===4?1:-1)*w*.31*slide}px ${h*(r*.18-(i<3?.43:-.32)*slide)}px`;
   el.querySelector('span').style.rotate=(r*28+clamp(k)*9+slide*23-3)+'deg';
  });
  pick('.badge-field').inert=slide>.52;about.inert=slide<=.52;
  shift(about,0,h*(1-slide));reveal(about,ease(slide,.3,.9));
 }
 if(contact){
  const enter=ease(j,-.36,.27);
  shift(pick('.sign-off .mark'),0,0,.65+.35*enter);
  prop(pick('.talk'),'--rule',ease(j,-.07,.63));reveal(pick('.talk'),ease(j,-.2,.37));
 }
 if(opening||extra||Math.abs(angle-aim)>.01)request();
 
}
function request(){if(!raf)raf=requestAnimationFrame(render)}
prepare();
measure();
document.fonts.ready.then(()=>measure(true));
const navigate=()=>{if(location.hash)go(location.hash.slice(1))};
navigate();
addEventListener('pageshow',e=>{measure();if(!e.persisted&&location.hash)requestAnimationFrame(navigate)});
addEventListener('popstate',request);
addEventListener('scroll',request,{passive:true});
addEventListener('resize',()=>measure(true));
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aim=e.clientX/innerWidth*2-1;request()}},{passive:true});
document.addEventListener('visibilitychange',()=>{prior=performance.now();request()});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-session]'))manualY=scrollY;
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||!enabled)return;
 const id=a.hash.slice(1);
 if(id==='about'||chapters.some(c=>c.id===id)){e.preventDefault();history.pushState(null,'',a.hash);go(id)}
});
addEventListener('hashchange',event=>{
 const oldId=new URL(event.oldURL).hash.slice(1);
 if(!document.getElementById(oldId)?.classList.contains('drawer'))navigate();
});
addEventListener('portfolio:go',e=>go(e.detail));
reduced.addEventListener('change',()=>location.reload());
if(enabled)new ResizeObserver(()=>{if(pages[3].offsetHeight!==lengths[3])measure()}).observe(pages[3]);

