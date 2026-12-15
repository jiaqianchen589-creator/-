import{initPlayer}from './player.js';
const player=initPlayer();
const one=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const english=document.documentElement.lang==='en';
const tr=(zh,en)=>english?en:zh;
const filters=one('#project-filters'),search=filters.querySelector('input'),entries=all('.project-entry');
let category='all';
function applyFilter(){
 const q=search.value.trim().toLocaleLowerCase();
 let count=0;
 for(const item of entries){
  item.hidden=!(category==='all'||item.dataset.tags.split(' ').includes(category))||!item.textContent.toLocaleLowerCase().includes(q);
  if(!item.hidden)count++;
 }
 one('#project-count').textContent=count?tr('共 '+count+' 项',count+' projects'):tr('没有找到作品。试试其他关键词。','No projects found. Try another keyword.');
 all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
}
filters.hidden=false;search.addEventListener('input',applyFilter);applyFilter();
all('[data-filter]').forEach(b=>b.onclick=()=>{category=b.dataset.filter;history.replaceState({...history.state,category},'',location.href);applyFilter()});
const sessionButtons=all('[data-session]');
function setSession(index){
 sessionButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
 one('#session-gmv').textContent=['¥18,000','¥29,000','¥52,000'][index];
 all('.session-bars i').forEach((bar,i)=>bar.classList.toggle('selected',i===index));
 one('.trade-print').style.setProperty('--bar',([18,29,52][index]/52*100)+'%');
}
sessionButtons.forEach((b,i)=>b.onclick=()=>setSession(i));setSession(0);
document.addEventListener('portfolio:session',e=>setSession(e.detail));
const modes=all('[data-mode]'),stages=all('[data-creative]');
function setMode(index){
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
 stages.forEach((el,i)=>{el.hidden=index!==i;if(el.hidden)el.querySelector('video')?.pause()});
 one('.reel').style.rotate=(index-1)*2+'deg';one('.reel').dataset.mode=index;one('.creative-page').dataset.mode=index;if(index!==2)player.pause();else player.fit();
}
one('.creative-controls').hidden=false;modes.forEach((b,i)=>b.onclick=()=>setMode(i));setMode(0);

const list=all('.drawer'),background=all('body>main,.folio-nav,.bookmark'),focusable='a[href],button:not([disabled]),input,summary,video[controls],[tabindex="0"]';
let current=null,opener=null;
function showFromHash(){
 const dest=document.getElementById(location.hash.slice(1));
 const panel=dest?.classList.contains('drawer')?dest:null;
 if(panel?.id==='archive'&&history.state?.category){category=history.state.category;applyFilter()}
 const previous=current;current=panel;if(panel)player.pause();
 for(const d of list){d.classList.toggle('is-open',d===panel);d.inert=d!==panel;if(d!==panel)d.querySelectorAll('video').forEach(v=>v.pause())}
 for(const el of background)el.inert=Boolean(panel);
 document.body.style.overflowY=panel?'hidden':'';
 if(panel){panel.setAttribute('aria-modal','true');panel.scrollTop=history.state?.panelScroll||0;panel.focus({preventScroll:true})}
 else if(previous){previous.removeAttribute('aria-modal');opener?.focus({preventScroll:true});opener=null}
}
function close(){
 if(history.state?.bookPanel){history.back();return}
 const target=current?.querySelector('[data-close]')?.hash||'#work';history.replaceState(null,'',target);showFromHash();document.querySelector(target)?.scrollIntoView();document.dispatchEvent(new CustomEvent('portfolio:go',{detail:target.slice(1)}));
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(a.hasAttribute('data-close')){e.preventDefault();close();return}
 const dest=document.getElementById(a.hash.slice(1));if(!dest?.classList.contains('drawer'))return;
 if(dest.id==='archive'){category=a.dataset.category||'all';search.value='';applyFilter()}
 e.preventDefault();
 if(!current)opener=a;
 else history.replaceState({...history.state,panelScroll:current.scrollTop},'',location.href);
 if(location.hash!==a.hash)history.pushState({bookPanel:true,category},'',a.hash);
 showFromHash();
});
addEventListener('popstate',showFromHash);addEventListener('hashchange',showFromHash);showFromHash();
document.addEventListener('keydown',e=>{
 if(!current||one('dialog[open]'))return;
 if(e.key==='Escape'){e.preventDefault();close()}
 if(e.key==='Tab'){
  const usable=[...current.querySelectorAll(focusable)].filter(el=>el.getClientRects().length);
  if(!usable.length)return;
  if(e.shiftKey&&(document.activeElement===usable[0]||document.activeElement===current)){e.preventDefault();usable.at(-1).focus()}
  else if(!e.shiftKey&&document.activeElement===usable.at(-1)){e.preventDefault();usable[0].focus()}
 }
});
one('.language-link').addEventListener('click',e=>{const ch=one('.scene[aria-current="location"]');e.currentTarget.hash=current?location.hash:!one('#about').inert&&ch?.id==='work'?'#about':'#'+(ch?.id||'home')});
const clip=one('[data-copy]');clip.hidden=false;clip.onclick=async()=>{
 const out=one('#copy-result');
 try{await navigator.clipboard.writeText(clip.dataset.copy);out.textContent=tr('已复制','Copied')}
 catch{const r=document.createRange();r.selectNodeContents(clip.previousElementSibling);const s=getSelection();s.removeAllRanges();s.addRange(r);out.textContent=tr('已选中邮箱，可复制','Address selected for copying')}
};

