import{playbackState}from'./interaction-math.js';
export function initPlayer(){
 const shell=document.querySelector('.film-player'),video=shell.querySelector('video'),button=shell.querySelector('[data-play]'),poster=shell.querySelector('.film-poster'),status=shell.querySelector('[data-player-status]');
 const en=document.documentElement.lang==='en';let requested=0,hasFrame=false;
 const chapter=shell.closest('.creative-page'),page=chapter.querySelector('.folio-page'),intro=chapter.querySelector('.creative-intro'),result=chapter.querySelector('.creative-result'),titles=[...chapter.querySelectorAll('.creative-stage h2 span')];
 // Reflow only on a mode, font or viewport change, never in the scroll ticker.
 const fit=()=>{
  if(chapter.dataset.mode!=='2')return;
  if(innerWidth>800&&innerWidth/innerHeight>1.1){for(const key of['--film-title','--film-height','--film-center'])chapter.style.removeProperty(key);return;}
  const h=page.clientHeight,titleTop=Math.max(h*.18,intro.offsetTop+intro.offsetHeight+10),start=titleTop+Math.max(...titles.map(t=>t.offsetHeight))+10,end=result.offsetTop-50;
  const height=Math.max(80,Math.min(h*.52,innerWidth*1.28,end-start));
  chapter.style.setProperty('--film-title',titleTop+'px');chapter.style.setProperty('--film-height',height+'px');chapter.style.setProperty('--film-center',(start+height/2)+'px');
 };
 const observer=new ResizeObserver(fit);observer.observe(intro);observer.observe(result);observer.observe(page);document.fonts.ready.then(fit);addEventListener('resize',fit);visualViewport?.addEventListener('resize',fit);
 const set=(state,message='')=>{if(state==='playing')hasFrame=true;if(state==='error')hasFrame=false;shell.dataset.state=state;button.hidden=!['idle','paused','ended','error'].includes(state);poster.hidden=hasFrame;status.textContent=message;button.setAttribute('aria-label',state==='ended'?(en?'Replay':'重新播放'):(en?'Play video':'播放视频'))};
 set('idle');button.hidden=false;
 for(const event of ['play','playing','pause','ended','waiting','seeking','seeked','loadedmetadata','emptied','error'])video.addEventListener(event,()=>{
  if(event==='loadedmetadata'&&(video.currentTime>0||shell.dataset.state==='loading'))return;
  set(playbackState(event,video.paused,video.ended),event==='error'?(en?'Playback failed. Open the video below.':'播放失败，可通过下方链接打开视频。'):event==='waiting'?(en?'Loading…':'正在加载…'):'');
 });
 button.addEventListener('click',()=>{
  const attempt=++requested;set('loading',en?'Loading…':'正在加载…');
  // Synchronous call inside the user gesture; no delayed animation or mounting.
  const result=video.play();result?.catch(error=>{if(attempt===requested&&error.name!=='AbortError')set('error',en?'Unable to play here. Open video below.':'当前无法播放，可通过下方链接打开视频。')});
 });
 const pause=()=>{requested++;if(!video.paused)video.pause()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('pagehide',pause);
 document.addEventListener('portfolio:film-visibility',e=>{if(!e.detail)pause()});
 // In the non-animated/reduced-motion reading flow visibility is native.
 new IntersectionObserver(([entry])=>{if(!document.documentElement.classList.contains('enhanced')&&!entry.isIntersecting)pause()}).observe(shell);
 return{pause,fit};
}
