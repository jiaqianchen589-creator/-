// Orthographic screen coordinates are projected by one perspective camera.
const vert = `attribute vec2 a; uniform vec2 viewport, size, center; uniform vec3 pose;
varying vec2 uv;
void main() {
 vec2 local = a * size * .5;
 float z = pose.x - local.x*sin(pose.y);
 vec2 rect = vec2(local.x*cos(pose.y),local.y);
 mat2 rot = mat2(cos(pose.z),sin(pose.z),-sin(pose.z),cos(pose.z));
 vec2 pos = center + rot*rect;
 float w = 1.0-z/(viewport.y*1.65);
 gl_Position=vec4(pos*vec2(2.,-2.)/viewport,clamp(-z/(viewport.y*1.5),-.98,.98)*w,w);
 uv=(a+1.)*.5;
}`;
const frag = `precision mediump float; varying vec2 uv; uniform sampler2D art; uniform float alpha, light, reverse;
void main(){vec4 pixel=texture2D(art,uv);vec3 stock=mix(vec3(.83,.57,.64),vec3(.3,.21,.32),smoothstep(.46,.49,fract(uv.x*3.+uv.y*1.5))); gl_FragColor=vec4(mix(pixel.rgb,stock,reverse)*light,alpha);}`;
const ease=(a,b,x)=>{let n=Math.min(1,Math.max(0,(x-a)/(b-a)));return n*n*(3-2*n)};
const mix=(a,b,f)=>a+(b-a)*f;
export function createGallery(host,onLoss){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:false});
 if(!gl)return null;
 const images=[...host.querySelectorAll('.plane img')];
 const program=gl.createProgram(),shaders=[];
 for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
  gl.attachShader(program,shader);shaders.push(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);const locations={};
 for(const key of ['viewport','size','center','pose','alpha','light','reverse'])locations[key]=gl.getUniformLocation(program,key);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const layers=[];let w=1,h=1,p=0,alive=true,visible=true,ambient=0,prev=0,raf=0;
 const reducedCount=innerWidth<1024?6:8;
 const orientation=[-.17,.47,-.45,.58,-.43,.52,-.46,.36];
 function draw(){
  if(!alive||!visible||document.hidden||!layers[0])return;
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(locations.viewport,w,h);
  const focus=ease(.07,.435,p),peel=ease(.55,.69,p)*(1-ease(.77,.88,p)),end=ease(.90,1,p);
  for(let i=0;i<reducedCount;i++){
   const layer=layers[i];if(!layer)continue;
   const main=i===0,theta=i*2*Math.PI/reducedCount-.31+ambient*(1-focus)+p*.92;
   const depth=Math.cos(theta),side=Math.sin(theta);
   const breadth=w*(main?.39:(layer.ratio<.9?.115:.24));
   let px=side*w*.37,py=(.105*Math.sin(2*theta)-.135*depth+.12*side)*h;
   let z=depth*h*.27,ry=main?(-.24+.35*side):(orientation[i]+theta*.94),rz=side*.075;
   if(main){
    px=mix(px,w*(-.012+.07*peel+.04*end),focus);py=mix(py,h*(.012+.11*peel+.04*end),focus);
    z=mix(z,0,focus);ry=mix(ry,-.28*peel,focus);rz=mix(rz,.035*peel,focus);
   }else{
    px+=Math.sign(side||1)*focus*w*.49;py+=focus*h*(i%2?.37:-.34);z-=focus*h*.62;ry+=focus*side*.6;
   }
   const alpha=main?1:1-ease(.13,.43,p);if(alpha<.01)continue;
   const width=main?mix(breadth,w*(.83-.12*peel-.17*end),focus):breadth;
   const height=Math.min(width/layer.ratio,h*(main?.84:.68));
   gl.uniform2f(locations.size,height*layer.ratio,height);gl.uniform2f(locations.center,px,py);gl.uniform3f(locations.pose,z,ry,rz);
   gl.uniform1f(locations.light,main?1:.7+.26*(depth*.5+.5));gl.uniform1f(locations.reverse,Math.cos(ry)<0?1:0);
   gl.uniform1f(locations.alpha,alpha);gl.bindTexture(gl.TEXTURE_2D,layer.tex);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
 }
 function tick(now){raf=0;if(!alive||!visible||document.hidden||p>.18)return;
  if(prev)ambient=(ambient+Math.min(now-prev,80)*.00012)%(2*Math.PI);
  prev=now;draw();raf=requestAnimationFrame(tick)}
 function run(){if(!raf&&alive&&visible&&!document.hidden&&p<=.18){prev=0;raf=requestAnimationFrame(tick)}}
 function resize(){w=host.clientWidth;h=host.clientHeight;const r=Math.min(devicePixelRatio,1.5);canvas.width=Math.max(1,w*r);canvas.height=Math.max(1,h*r);gl.viewport(0,0,canvas.width,canvas.height);draw()}
 host.prepend(canvas);
 images.slice(0,reducedCount).forEach(async(img,i)=>{try{await img.decode();if(!alive)return;
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);layers[i]={tex,ratio:img.naturalWidth/img.naturalHeight};
  if(layers[0])host.classList.add('gpu-ready');draw();
 }catch{ /* The semantic collection and its links remain available. */ }});
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;draw();run()});io.observe(host);
 const visibility=()=>{draw();run()};document.addEventListener('visibilitychange',visibility);
 canvas.addEventListener('webglcontextlost',onLoss,{once:true});run();
 return {set(progress){p=progress;draw();run()},destroy(){alive=false;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',visibility);
 canvas.removeEventListener('webglcontextlost',onLoss);for(const layer of layers)if(layer)gl.deleteTexture(layer.tex);
 gl.deleteBuffer(buffer);gl.deleteProgram(program);for(const shader of shaders)gl.deleteShader(shader);canvas.remove();host.classList.remove('gpu-ready');}};
}
