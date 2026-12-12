// Perspective projection with two orbits sharing a camera. No bitmap text.
export function createGallery(host){
 const planes=[...host.children],tau=2*Math.PI;
 function set(turn=0,fold=0,bearing=0,flip=0){
  const mobile=innerWidth/innerHeight<=1.1||innerWidth<=800;
  const w=innerWidth,h=innerHeight;
  planes.forEach((card,i)=>{
   const layer=i>=8;
   const a=(layer?(i-8)/4+.08:i/8)*tau+turn;
   const spread=1-fold;
   const depth=Math.cos(a);
   const x=Math.sin(a)*(mobile?.34:.218)*w;
   const z=depth*h*.16;
   const y=h*((mobile?.579:.50)+.094*depth+.062*Math.sin(a*2+.4)+(layer?(mobile?.095:.132):0));
   const px=(x+bearing*h*.03)*spread;
   const py=(y-h*.5)*spread;
   const deg=a*180/Math.PI-(i>4&&i<8||i>9?360:0);
   const rot=deg*(1-fold)+(layer?180:0)+fold*(i===0?0:6*(i%5-2));
   const pz=(z-(layer?.18*h:0))*spread-(i+1)*fold*6;
   card.style.transform=`translate(-50%,-50%) translate3d(${px}px,${py}px,${pz}px) rotateZ(${(5*Math.sin(a)+bearing*2.7)*spread}deg) rotateY(${rot+(i===0?flip:0)}deg) rotateX(${-8*spread}deg) scale(${1+.22*Math.sin(fold*Math.PI)})`;
   card.style.setProperty('--shade',Math.max(0,((1-depth)*.222+(layer?.1:0))*spread));
   card.style.opacity=i?Math.min(1,spread*6):1;
  });
 }
 set();return {set}
}
