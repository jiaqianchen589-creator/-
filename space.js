// Perspective projection with two orbits sharing a camera. No bitmap text.
export function createGallery(host){
 const planes=[...host.querySelectorAll('.plane')],tau=2*Math.PI;let w=innerWidth,h=innerHeight,mobile=false;
 function measure(){w=innerWidth;h=innerHeight;mobile=w/h<=1.1||w<=800}
 function set(turn=0,fold=0,bearing=0,flip=0){
  planes.forEach((card,i)=>{
   const layer=false;
   const a=i/planes.length*tau+turn;
   const spread=1-fold;
   const depth=Math.cos(a);
   const x=Math.sin(a)*(mobile?.29:.26)*w;
   const z=depth*(mobile?.22:.19)*w;
   const y=h*((mobile?.60:.52)+(mobile?.13:.12)*Math.sin(a+.7)+.04*Math.sin(a*2+.4));
   const px=(x+bearing*h*.03)*spread;
   const py=(y-h*.5)*spread;
   const deg=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI;
   const rot=deg*(1-fold)+(layer?180:0)+fold*(i===0?0:6*(i%5-2));
   const pz=(z-(layer?.18*h:0))*spread-(i+1)*fold*6;
   card.style.transform=`translate(-50%,-50%) translate3d(${px}px,${py}px,${pz}px) rotateZ(${(5*Math.sin(a)+bearing*2.7)*spread}deg) rotateY(${rot+(i===0?flip:0)}deg) rotateX(${-8*spread}deg) scale(${1+.22*Math.sin(fold*Math.PI)})`;
   card.style.setProperty('--shade',Math.max(0,((1-depth)*.222+(layer?.1:0))*spread));
   card.style.opacity=i?Math.min(1,spread*6):1;
  });
 }
 measure();set();return {set,measure}
}
