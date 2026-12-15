export const TAU=2*Math.PI;
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const smooth=(v,a=0,b=1)=>{const q=clamp((v-a)/(b-a));return q*q*(3-2*q)};
export const damp=(a,b,dt,t=.12)=>a+(b-a)*(1-Math.exp(-dt/t));
export const shortAngle=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function gesture(dx,dy,touch=false){
 const threshold=touch?10:8;if(Math.hypot(dx,dy)<threshold)return'pending';
 return !touch||Math.abs(dx)>Math.abs(dy)*1.2?'drag':'scroll';
}
export function spring(s,target,dt){
 for(let left=Math.min(dt,.05);left>0;){const step=Math.min(left,1/120);s.v+=(200*(target-s.x)-22*s.v)*step;s.x+=s.v*step;left-=step}
 if(Math.abs(s.x-target)+Math.abs(s.v)<.001){s.x=target;s.v=0}return s.x;
}
export function playbackState(event,paused=false,ended=false){
 if(event==='error')return'error';if(event==='ended'||ended)return'ended';
 if(event==='playing')return'playing';if(event==='pause')return'paused';
 if(event==='play'||event==='waiting'||event==='seeking')return'loading';
 if(event==='loadedmetadata'||event==='emptied')return'idle';
 return paused?'paused':'playing';
}
export const PARTICLES_PER_COLUMN=5;
// The entire Ch02 → Ch03 handoff uses one native-scroll coordinate.
export function handoff(q){return{flip:180*smooth(q,.16,.55),ink:smooth(q,.22,.76),device:smooth(q,.52,.90),retire:smooth(q,.60,.88),title:smooth(q,.64,.88)}};
