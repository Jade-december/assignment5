/* 外部资源预加载：贴图和网格按原始字节导出，解码结果与内嵌 base64 完全等价 */
const __nativeAtob = atob;
const __BIN_CACHE = Object.create(null);
const __BIN_URLS = ['assets/meshes/theatre_mesh_01.bin','assets/meshes/theatre_mesh_02.bin','assets/meshes/theatre_mesh_03.bin','assets/meshes/theatre_mesh_04.bin','assets/meshes/theatre_mesh_05.bin','assets/meshes/theatre_mesh_06.bin','assets/meshes/theatre_mesh_07.bin','assets/meshes/theatre_mesh_08.bin','assets/meshes/theatre_mesh_09.bin','assets/meshes/theatre_mesh_10.bin','assets/meshes/theatre_mesh_11.bin','assets/meshes/theatre_mesh_12.bin','assets/meshes/theatre_mesh_13.bin','assets/meshes/theatre_mesh_14.bin'];
const __ASSET_READY = Promise.all(__BIN_URLS.map(async (u) => {
  const buf = await (await fetch(u)).arrayBuffer();
  const bytes = new Uint8Array(buf);
  let str = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    str += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  }
  __BIN_CACHE[u] = str;
}));
function __assetAtob(token) {
  return typeof token === 'string' && token.indexOf('__BIN_FILE__:') === 0
    ? __BIN_CACHE[token.slice(13)]
    : __nativeAtob(token);
}
// 灯如昼 — native WebGL courtyard, metres, Y up
(async()=>{
await __ASSET_READY;
'use strict';
const T=THREE, $=id=>document.getElementById(id),canvas=$('view'),host=frameElement;
try{
const R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.045,190),reflect=cam.clone();
const pi=Math.PI,tau=2*pi,{sin,cos}=Math,V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const entryKey='garden:lantern:entries:v1',preview=host.dataset.preview==='drowned'||host.dataset.preview==='firstLights';let visits=parent[entryKey]||0;
try{const saved=Number(parent.localStorage.getItem(entryKey));if(Number.isSafeInteger(saved))visits=Math.max(visits,saved)}catch{}
const sunk=preview?host.dataset.preview==='drowned':visits%2===1;
let seed=887;const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
scene.background=C(0x32374e);scene.fog=new T.FogExp2(0x171e31,.024);
function mesh(g,m,parent=scene,x=0,y=0,z=0){const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opts});
function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const cloud=paint(512,512,(c,w,h)=>{c.fillStyle='#777';c.fillRect(0,0,w,h);for(let n=4;n<=512;n*=2){const tile=document.createElement('canvas');tile.width=tile.height=n;const ctx=tile.getContext('2d');const img=ctx.createImageData(n,n),d=img.data;for(let i=0;i<n*n;i++){const v=Math.round(rand()*255);d[4*i]=v;d[4*i+1]=v;d[4*i+2]=v;d[4*i+3]=255}ctx.putImageData(img,0,0);c.globalAlpha=.9*Math.pow(4/n,.47);c.drawImage(tile,0,0,w,h)}});cloud.colorSpace=T.NoColorSpace;
const halo=paint(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(const [t,a] of [[0,1],[.13,.65],[.31,.29],[.56,.09],[1,0]])g.addColorStop(t,`rgba(255,255,255,${a})`);c.fillStyle=g;c.fillRect(0,0,128,128)});
function glow(parent,x,y,z,size,color,strength){const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,transparent:true,opacity:strength,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);return s}
const silk=await new T.TextureLoader().loadAsync('assets/textures/theatre_tex_01.webp');silk.colorSpace=T.SRGBColorSpace;
const texture=paint(512,512,c=>{
 const g=c.createRadialGradient(270,289,2,248,245,320);g.addColorStop(0,'#ffce86');g.addColorStop(.38,'#a9623b');g.addColorStop(1,'#231618');c.fillStyle=g;c.fillRect(0,0,512,512);
 for(let i=0;i<45000;i++){c.fillStyle=rand()>.5?'#10091d1a':'#ffe0c91c';c.fillRect(rand()*512,rand()*512,2,2)}
 c.strokeStyle='#21151a';function rect(x,y,w,h,b){c.lineWidth=b;c.strokeRect(x,y,w,h)}
 for(let i=0;i<4;i++){const x=i*128;rect(x,0,128,512,13);rect(x+10,12,108,488,4);for(let j=0;j<5;j++){let y=j*100+6;rect(x+11,y,106,100,5);rect(x+36,y+19,56,62,5);for(let a of [0,1])for(let b of [0,1])rect(x+11+a*81,y+b*81,25,19,4)}}
});
const unit=new T.BoxGeometry(),quad=new T.PlaneGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),ball=new T.SphereGeometry(1,12,8),ring=new T.TorusGeometry(1,.038,5,24);
// Group static pieces into a single GPU draw per surface family.
function batch(parent=scene){const sets=new Map();return {put(g,color,x,y,z,a,b,d,rx=0,ry=0,rz=0,tex=null){let arr=sets.get(tex);if(!arr)sets.set(tex,arr=[]);arr.push([g,C(color),new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(a,b,d))])},end(){for(const [map,arr] of sets){let p=[],c=[],uv=[],idx=[],v=V();for(let [g,col,m] of arr){let start=p.length/3;const pos=g.attributes.position;for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m);p.push(v.x,v.y,v.z);let k=.78+.2*g.attributes.normal.getY(i)+.1*g.attributes.normal.getX(i);c.push(col.r*k,col.g*k,col.b*k);uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}if(g.index)for(const j of g.index.array)idx.push(j+start);else for(let j=0;j<pos.count;j++)idx.push(j+start)}const geo=new T.BufferGeometry();for(const [name,ar,n] of [['position',p,3],['color',c,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(ar,n));geo.setIndex(idx);mesh(geo,basic(0xffffff,{map,vertexColors:true}),parent)}sets.clear()}}}
const roof=0x171722,beam=0x21141a,trim=0x402923,iron=0x1c1218,gold=0x412619;
const upper=new T.Group();scene.add(upper);let B=batch();let side=0;
function part(g,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,map=null){let a=side*pi/2;B.put(g,col,x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,h,d,rx,a+ry,rz,map)}
const box=(...args)=>part(unit,...args);
// Folded tile roof from Blender, millimetre coordinates; share the decoded geometry across halls.
const roofGeo=(()=>{
 const raw=Uint8Array.from(__assetAtob('__BIN_FILE__:assets/meshes/theatre_mesh_01.bin'),c=>c.charCodeAt(0)),dv=new DataView(raw.buffer),p=[],colors=[],indices=[];
 for(let n=0;n<raw.length;n+=27){const i=p.length/3,col=C(raw[n]*65536+raw[n+1]*256+raw[n+2]);
  for(let j=3;j<27;j+=6){p.push(dv.getInt16(n+j,true)/1000,dv.getInt16(n+j+2,true)/1000,dv.getInt16(n+j+4,true)/1000);colors.push(col.r,col.g,col.b)}indices.push(i,i+1,i+2,i,i+2,i+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);return g})();
const slate=basic(0xffffff,{vertexColors:true});
// Staggered pavilions. Walkable edges follow the lower verandas.
// Each block starts at a different elevation. Open the central ravine below the sky galleries.
const halls=[[-15.8,11,1.55,1.29,3,5.15],[16.2,10,-1.53,1.4,2,5.5],
 [-15,-6,1.23,1.21,4,4.94],[15.8,-8,-1.27,1.55,3,5.18],
 [-12,-22,.65,1.12,3,4.9],[11.8,-26,-.49,1.35,4,4.8],
 [-18,6,1.31,1.09,4,4.8,15.4],[16,2,-1.14,1.13,5,4.65,11],
 [-12,-11,.77,.94,4,5.12,19.7],[13,-15,-.56,1.25,5,4.78,15.5],
 [-13.8,-28,.35,1.68,4,5.35,14.6],[6,-33,-.25,1.54,5,4.84,19.1],
 [-19,-16,1.01,1.4,6,5.35,39.8],[16,-17,-.82,1.55,5,5.28,39.4],
 [-9,-22,.33,1.04,5,5.2,36],[7.9,-30,-.3,1.21,6,5.25,43.2],
 [-8,-44,.41,1.26,6,4.55],[8,-53,-.5,1.25,8,4.8],[-1,-67,.18,2,7,5.4],
 [0,26,pi,2.15,3,5.3],[-17,25,pi,1.2,4,5],[17,25,pi,1.2,4,5]];
const farRoof=new T.BufferGeometry();farRoof.setAttribute('position',roofGeo.attributes.position);farRoof.setAttribute('color',roofGeo.attributes.color);
const faces=roofGeo.index.array,keep=[];
for(let i=0;i<faces.length;i+=6){let a=faces[i],v=roofGeo.attributes.position;if(Math.hypot(v.getX(a)-v.getX(a+2),v.getZ(a)-v.getZ(a+2))>.2||v.getY(a)>1.4)for(let j=0;j<6;j++)keep.push(faces[i+j])}farRoof.setIndex(keep);
// View-facing glow with a depth-tested wick just in front of the lantern body.
function wickMaterial(){return new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`
 varying vec2 st;void main(){st=uv-.5;vec4 eye=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 float width=length(instanceMatrix[0].xyz);eye.z+=width*.145;eye.xy+=position.xy*width;gl_Position=projectionMatrix*eye;}`,
 fragmentShader:`varying vec2 st;void main(){float r=dot(st,st);gl_FragColor=vec4(1.,.59,.235,.68*exp(-r*180.)+.28*exp(-r*23.));}`})}
const sparks=[],eaveWicks=[];
// Muted glaze in the submerged court only. Retain the original relief of each tile.
const glazes=sunk?[[.62,1.42,1.13],[1.42,.78,1.31],[.74,1.07,1.36],[.72,1.53,1.22]].map(rgb=>basic(0xffffff,{vertexColors:true,color:C(0xffffff).setRGB(...rgb)})):[];
const lacquer=new Map([[beam,0x50232b],[trim,0x73382e],[0x341d20,0x68242a],[0x19141e,0x361f30],[0x19121a,0x302132],[0x462b23,0x764632],[0x373039,0x34504c]]);
// Intermediate skirts start outside the gallery, never under its railing.
function galleryEaves(){
 const p=[],colors=[],idx=[];
 for(let side=0;side<4;side++){
  const start=p.length/3,n=side%2?64:96;
  for(let i=0;i<=n;i++)for(let k=0;k<=5;k++){
   const u=2*i/n-1,t=k/5,a=6.01+t*1.72,b=3.5+t*1.49;
   const y=.125-.58*t+.19*t*t+.52*t*Math.pow(u,8)+(i%2?.038:0);
   p.push([u*a,a,-u*a,-a][side],y,[b,-u*b,-b,u*b][side]);
   const c=C(i%2?0x313345:0x171927);colors.push(c.r,c.g,c.b);
   if(i<n&&k<5){const v=start+i*6+k;idx.push(v,v+1,v+6,v+6,v+1,v+7)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);return g;
}
const skirts=sunk?galleryEaves():null;
// Long waterfront ranges: trim only the projecting corners at the lot boundary.
const links=[];
function fitEave(obj,radius,count){
 const pos=obj.geometry.attributes.position, edge=Math.tan(pi/count),w=obj.scale.x;
 if((radius-5.13)*edge>8*w+.18)return;
 const geo=obj.geometry.clone(),p=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),limit=((radius-pos.getZ(i))*edge-.16)/w;
  p.setX(i,Math.sign(x)*Math.min(Math.abs(x),limit));
 }
 obj.geometry=geo;
}
if(sunk){halls.length=0;
 for(let j=0;j<3;j++){
  const count=[5,8,11][j],ringHalls=[];
  for(let i=0;i<count;i++){
   const a=(i+.39+j*.39)*tau/count,radius=15.5+14*j+rand()*.62,N=7+(i%3),h=4.25;
   const width=j===0?[1.31,1.05,1.24,1.36,1.12][i]:1.19+.38*rand();
   const drop=j===0?[0,1,3,0,2][i]:(i*3+j)%4;
   const hall=[-sin(a)*radius,-cos(a)*radius,a,width,N,h,-(N+drop)*h-3.3-j*1.8,count];
   halls.push(hall);ringHalls.push(hall);
  }
  for(let i=0;i<count;i++)if(i%4!==2)links.push([ringHalls[i],ringHalls[(i+1)%count]]);
 }
}
for(const [cx,cz,rot,w,levels,step,base=0,count] of halls){
 B=batch(base>=11||cz<-30?upper:scene);const far=sunk?Math.hypot(cx,cz)>17:base>=30||cz<-30;
 const put=(g,c,x,y,z,a,b,d,rz=0,map=null)=>B.put(g,sunk?(lacquer.get(c)??c):c,cx+x*cos(rot)+z*sin(rot),y,cz+z*cos(rot)-x*sin(rot),a,b,d,0,rot,rz,map),bar=(...args)=>put(unit,...args);
 for(let l=0;l<levels;l++){
  const y=base+l*step,W=sunk?w:w*(1-.015*l+.045*sin(l*2+cx)),top=y+step,half=5.65*W,depth=sunk?3.18:3.18-.09*l,N=Math.round(half/1.65),span=half*2/N;
  const cap=mesh(sunk&&l<levels-1?skirts:far?farRoof:roofGeo,sunk?glazes[Math.floor(Math.abs(cx*2.39+cz*.65))%4]:slate,y<10?scene:upper,cx,top,cz);cap.rotation.y=rot;cap.scale.set(W,sunk?(l===levels-1?.89:1):l===levels-1?1.29:.94,depth/3.18);if(sunk)fitEave(cap,Math.hypot(cx,cz),count);
  bar(0x19141e,0,y+step/2,-.65,half*2,step,4.22);bar(0x19121a,0,y+.04,0,half*2+.48,.24,depth*2+.68);
  if(sunk){
   bar(trim,0,y,depth+.31,half*2+.48,.26,.18);
   for(const sign of [-1,1]){
    for(const h of [.25,.96,1.1])bar(trim,sign*half,y+h,2.46,.09,.09,2.02);
    for(let i=0;i<6;i++)bar(beam,sign*half,y+.6,1.6+i*.31,.07,.89,.07);
   }
  }
  for(const [h,d,c] of [[.16,.18,trim],[.42,.36,beam],[.67,.12,0x462b23]])bar(c,0,top-h,depth,half*2+.5,d,.34);
  for(let i=0;i<=N;i++){
   const x=-half+span*i;
   if(base&&l===0){
    bar(beam,x,y-3.3,depth-.33,.24,6.8,.25);
    for(const k of [-1,1])bar(trim,x+k*.81,y-1.48,depth-.34,.16,3.37,.2,k*-.57);
   }
   if(!far){
   put(cyl,0x341d20,x,y+step/2,depth,.154,step,.154);put(cyl,0x373039,x,y+.34,depth,.22,.62,.22);
   for(let q=0;q<3;q++)bar(q===1?trim:beam,x,top-1.15+.235*q,depth+.11,.54+q*.4,.18,.53+q*.22);
   for(const k of [-1,1])bar(trim,x+k*.48,top-1.11,depth,.94,.109,.19,.64*k);
   }else bar(beam,x,y+step/2,depth,.23,step,.23);
   if(i===N)break;
   const light=sunk?(l>=levels-2&&!far?.48+.52*rand():.23+.77*rand()):rand(),mx=x+span/2;
   const point=(u,h,v)=>[cx+u*cos(rot)+v*sin(rot),h,cz+v*cos(rot)-u*sin(rot)];
   if(!far&&light>.30){
    const edge=depth+.45;
    for(let j=0;j<7;j++)sparks.push([...point(x+(j+.5)*span/7,top-.61,edge),.115+.04*sin(j+mx)]);
    if(light>.62){for(const k of [-1,1])bar(0xad5625,mx+k*span*.36,top-.61,edge-.01,span*.25,.023,.025)}
   }
   if(light>.54){
    for(let j=0;j<4;j++)if(rand()>.37)sparks.push([...point(mx+(j-1.5)*span/4,y+step*(.33+.15*rand()),1.56),.22+rand()*.3]);
   }
   if(!far&&light>.61){
    const d=depth+.87,h=top-1.55;
    bar(iron,x,top-.9,d,.038,1.45,.038);put(ball,light>.86?0xffedba:0xffc374,x,h,d,.159,.24,.159);
    for(const k of [-1,1])bar(iron,x,h+k*.22,d,.23,.058,.23);
    bar(0x722522,x,h-.37,d,.04,.29,.04);eaveWicks.push(point(x,h,d));
   }
   if(!sunk&&!far&&l%2===0){for(const k of [-1,1]){bar(beam,x+k*.58,y-.74,depth+.18,.12,1.79,.16,-k*.76);bar(trim,x+k*.27,y-.49,depth+.26,.11,1.12,.13,-k*.59)} }

   put(quad,light>.85?(sunk?0xfff5df:0xffe8be):light>(sunk?.49:.57)?(sunk?0xffcf97:0xf1ad72):0x23192a,mx,y+step*.46,1.48,span-.16,step*.77,1,0,texture);
   if(!sunk&&!far&&light>.71&&l<4)glow(scene,cx+mx*cos(rot)+1.8*sin(rot),y+2.3,cz+1.8*cos(rot)-mx*sin(rot),5,0xff983e,.70);
   for(const h of [.25,.96,1.1])bar(h===1.1?trim:beam,mx,y+h,depth+.29,span,.09,.115);
   if(!far||sunk)for(let j=0;j<8;j++){let ax=x+j*span/8;bar(beam,ax,y+.58,depth+.29,.054,.78,.072);if(l<3&&!sunk)bar(0x462d26,ax+span/16,y+.61,depth+.29,.26,.26,.07,pi/4)}
  }
 }
 B.end();
}
// Covered passages meet the side walls at matching floor levels below the eaves.
if(sunk){
 const b=batch(scene);
 for(const [a,d] of links){
  const end=(h,k)=>[h[0]+k*5.65*h[3]*cos(h[2]),h[1]-k*5.65*h[3]*sin(h[2])];
  const [x,z]=end(a,-1),[u,v]=end(d,1),length=Math.hypot(u-x,v-z),angle=Math.atan2(z-v,u-x);
  const top=h=>h[6]+h[4]*h[5];
  for(const level of [1,4]){
   const y=Math.min(top(a),top(d))-level*4.25;
   if(y<Math.max(a[6],d[6]))continue;
   const add=(c,t,h,r,w,bh,depth)=>b.put(unit,c,x+t*cos(angle)+r*sin(angle),y+h,z-t*sin(angle)+r*cos(angle),w,bh,depth,0,angle,0);
   add(0x48262a,length/2,0,0,length+1.5,.32,1.86);
   add(0x22313a,length/2,3.22,0,length+1.6,.29,2.05);
   for(const side of [-.8,.8]){
    for(const h of [.36,1,2.96])add(0x73382e,length/2,h,side,length+1,.12,.1);
    const n=Math.ceil(length/2.1)*4;
    for(let k=1;k<n;k++)add(0x50232b,length*k/n,k%4?.58:1.6,side,.12,k%4?.92:3,.12);
   }
   for(let t=1.4;t<length-.8;t+=2.8){add(0xf9a952,t,2.42,0,.32,.54,.32);sparks.push([x+t*cos(angle),y+2.42,z-t*sin(angle),.49])}
  }
 }
 b.end();
}
// Crossings sit at different depths; leave the ground passage entirely open.
B=batch();
for(const [x,y,z,n,angle] of [[-1,10.1,-33,18,.13],[1,30,-22,20,-.24],[-5,46,-21,16,.32]]){
 const rail=(c,u,h,d,a,b,e,rz=0)=>B.put(unit,c,x+u*cos(angle)+d*sin(angle),y+h,z-u*sin(angle)+d*cos(angle),a,b,e,0,angle,rz);
 rail(beam,0,0,0,n,.43,2.4);rail(roof,0,3.46,0,n+.8,.34,3.3);
 for(const h of [.3,1,1.17,3.15])rail(trim,0,h,1.1,n,.09,.13);
 for(let i=0;i<=n;i++){let u=i-n/2;rail(beam,u,.59,1.1,.09,1.18,.09);if(i%3===0){rail(beam,u,1.6,1,.16,3.2,.16);for(let k of [-1,1])rail(beam,u+k*.76,-.65,1,2.03,.16,.15,.63*k);sparks.push([x+u*cos(angle)+1.2*sin(angle),y+2.6,z-u*sin(angle)+1.2*cos(angle),.46])}}
}
B.end();
const eaveLights=instances(quad,wickMaterial(),eaveWicks.length);
eaveWicks.forEach(([x,y,z],i)=>eaveLights.setMatrixAt(i,new T.Matrix4().makeScale(sunk?1.06:1.93,sunk?1.06:1.93,sunk?1.06:1.93).setPosition(x,y,z)));eaveLights.renderOrder=4;
const pinGeo=new T.BufferGeometry();pinGeo.setAttribute('position',new T.Float32BufferAttribute(sparks.flatMap(a=>a.slice(0,3)),3));pinGeo.setAttribute('radius',new T.Float32BufferAttribute(sparks.map(a=>a[3]),1));
scene.add(new T.Points(pinGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute float radius; varying float fade;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=length(p.xyz);fade=exp(-d*d*.00029);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*1040./max(1.,-p.z),1.5,48.);}`,fragmentShader:`varying float fade;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.52,.184,fade*(1.36*exp(-r*r*155.)+.42*exp(-r*r*19.)));}`})));
const city=sunk?new T.Scene():null;
if(sunk){const blocks=new T.Group();blocks.add(...scene.children.slice());blocks.scale.set(.39,.56,.39);blocks.position.set(0,0,18.85);city.add(blocks);blocks.children.find(o=>o.isPoints).material.vertexShader=blocks.children.find(o=>o.isPoints).material.vertexShader.replace('1040.','483.').replace('.00029','.0029');city.background=C(0x102f3b);city.fog=new T.FogExp2(0x102f3b,.067);}
// Near eaves, columns and pierced corner braces are part of the porch, not the entry door.
const porch=new T.Group();scene.add(porch);const trimBatch=batch(porch),P=trimBatch.put;
for(const k of [-1,1]){
 const x=3.18*k;
 for(let j=0;j<9;j++){
  const a=j/8;P(ring,0x342020,k*(3.06-.9*a),5.07+.92*a,.23,.115,.115,.32,0,0,pi/4);
  P(unit,0x281518,k*(3.08-.9*a),5.23+.92*a,.23,.145,.145,.1,0,0,pi/4);
 }
 P(cyl,0x2c1519,x,3.5,0,.258,7,.258);
 for(let j=0;j<14;j++){let a=j*.1+-.78;P(cyl,j%3?0x321a1d:0x39201f,x+.254*sin(a)*k,3.42,.254*cos(a),.009,6.7,.009)}
 for(const [h,a,b,col] of [[.25,.42,.5,0x19141a],[.53,.46,.09,0x44363a],[.66,.33,.17,0x261820],[.78,.29,.08,trim],[5.38,.29,.1,gold],[5.52,.35,.18,beam]])P(cyl,col,x,h,0,a,b,a);
 for(let j=0;j<5;j++)P(unit,j%2?trim:beam,x,5.7+j*.16,0,.73+j*.42,.15,.72+j*.25);
 for(let j=0;j<12;j++){const r=.9-j*.064;P(unit,beam,x-k*(1.08-r),6.17-r,0,.165,.165,.16,0,0,pi/4);P(ring,trim,x-k*(1.08-r),6.31-r,0,.098,.098,.22)}
 P(unit,beam,x-k*.77,5.79,0,2,.16,.22,0,0,k*-.69);
}
const cornice=new T.BoxGeometry(1,1,1,36,1,1);P(cornice,0x160f16,0,6.77,0,8,.98,1.5);P(cornice,trim,0,6.25,.27,8,.07,.22);
for(let j=-21;j<=21;j++){P(unit,beam,j*.17,6.15,0,.13,.15,1.47);P(unit,trim,j*.17,6.06,-.52,.105,.1,.16)}trimBatch.end();porch.position.set(0,0,17.7);
for(const section of porch.children){const p=section.geometry.attributes.position;for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i),edge=Math.abs(x)/3.18;
 p.setXYZ(i,x*(.829+.061*y),y*1.39+Math.max(0,y-5)*(.99-1.39*edge+.18*x),z*.62);
}section.geometry.computeBoundingSphere()}
const lamps=[];
function lamp(type,x,y,z,size,speed=0){
 const root=new T.Group();scene.add(root);const crown=new T.Group(),base=new T.Group(),bones=new T.Group();root.add(crown,base,bones);
 const top=batch(crown),foot=batch(base),b=batch(bones),P=(g,c,x,y,...a)=>{
  
  (type===0&&Math.abs(y)>.42?(y>0?top:foot):b).put(g,c,x,y,...a);
 },petal=0xffbd91;
 if(type===0){
  const hex=new T.CylinderGeometry(1,1,1,6);
   if(!lamps.length){
    for(let i=0;i<6;i++){
     const a=i*pi/3,k=a+pi/6;
     for(const sign of [-1,1]){
      for(let j=-3;j<=3;j++){
       const dx=j*.054,dy=sign*(.466-.018*(j%2)),x=.395*sin(k)+dx*cos(k),z=.395*cos(k)-dx*sin(k);
       P(ring,iron,x,dy,z,.032,.033,.09,0,k,pi/4);
       P(ball,gold,x,dy,z,.009,.009,.009);
      }
      for(const side of [-1,1])for(let q=0;q<3;q++){
       const dx=side*(.199-.042*q),y=sign*(.37+q*.033);
       P(unit,beam,.397*sin(k)+dx*cos(k),y,.397*cos(k)-dx*sin(k),.047,.047,.012,0,k,pi/4);
      }
      P(ring,trim,.46*sin(a),sign*.68,.46*cos(a),.052,.08,.07,0,k);
      P(unit,iron,.462*sin(a),sign*.644,.462*cos(a),.025,.19,.024,0,k);
     }
     P(unit,trim,.22*sin(a),-.616,.22*cos(a),.026,.022,.44,0,a);
     P(cyl,0x49251d,.39*sin(a),-.614,.39*cos(a),.028,.04,.028);
    }
    for(let m=0;m<24;m++){const a=m*pi/12;P(ball,gold,.29*sin(a),-.676,.29*cos(a),.012,.019,.012)}
    P(hex,0xffbe73,0,-.613,0,.409,.01,.409);
   }
  for(let i=0;i<6;i++){
   if((!sunk||lamps.length)&&i%2===0){const x=.47*sin(i*pi/3),z=.47*cos(i*pi/3);P(cyl,gold,x,-.685,z,.014,.24,.014);P(ball,0x922e23,x,-.8,z,.045,.065,.045);P(cyl,0x531820,x,-1.03,z,.031,.41,.031)}
   const a=i*pi/3,k=a+pi/6;
   P(quad,0xffffff,.39*sin(k),0,.39*cos(k),.45,.97,1,0,k,0,silk);
   P(cyl,beam,.45*sin(a),0,.45*cos(a),.027,1.29,.027);
   for(let s of [-1,1]){
    P(ball,gold,.5*sin(a),s*.61,.5*cos(a),.053,.065,.053);
    P(unit,trim,.476*sin(a),s*.544,.476*cos(a),.055,.075,.24,-s*.45,a);
    for(let j=-2;j<=2;j++)P(unit,gold,.404*sin(k)+j*.076*cos(k),s*.55,.404*cos(k)-j*.076*sin(k),.052,.052,.023,0,k,pi/4);
   }
  }
  for(let s of [-1,1]){for(const [h,w,r,col] of [[.49,.51,.04,beam],[.525,.475,.022,gold],[.57,.46,.08,iron],[.62,.5,.029,trim],[.65,.32,.04,gold],[.69,.21,.055,beam]])P(hex,col,0,h*s,0,w,r,w);P(hex,0xffc78c,0,.473*s,0,.444,.015,.444)}
 }else if(type===1){
  const pet=new T.SphereGeometry(1,12,10),q=pet.attributes.position;
  for(let i=0;i<q.count;i++){let y=q.getY(i);q.setX(i,q.getX(i)*(1-.56*y));q.setZ(i,q.getZ(i)+.48*y*y)}
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   let a=(i+j*.5)*pi/4,r=.49-j*.146;P(pet,[0xba7970,0xeab494,0xffdaae][j],r*sin(a),j*.103-.04,r*cos(a),.172-j*.018,.36,.064,1.02-j*.35,a);
  }
  P(ball,0xffdfb4,0,.29,0,.215,.22,.215);P(cyl,gold,0,-.24,0,.21,.1,.21);
  for(let i=0;i<8;i++)P(ring,trim,.16*sin(i*pi/4),-.29,.16*cos(i*pi/4),.065,.083,.065,0,i*pi/4);
 }else{
  P(ball,0xeaad72,0,0,0,.44,.44,.44);
  for(let i=0;i<10;i++){P(ring,trim,0,0,0,.464,.47,.464,0,i*pi/10);P(ring,gold,0,0,0,.467,.47,.467,.86,i*pi/5)}
  for(let i=-2;i<=2;i++){let r=Math.sqrt(.219-i*i*.032);P(ring,beam,0,i*.18,0,r,r,r,pi/2)}
 }
 const bottom=type===0?-.72:type===1?-.36:-.46;
 P(cyl,gold,0,bottom-.045,0,.083,.084,.083);P(ball,0x892c22,0,bottom-.126,0,.062,.083,.062);b.end();top.end();foot.end();
 const thread=new T.Group();thread.position.y=bottom-.15;root.add(thread);const fringe=batch(thread);
 for(let i=0;i<13;i++){let a=tau*i/13;fringe.put(cyl,i%3?0x511921:0x7b3026,.039*sin(a),-.31,.039*cos(a),.01,.6+rand()*.08,.01,-.083*cos(a),0,.083*sin(a))}fringe.end();
 const light=glow(root,0,.04,0,3.9,type===1?0xff9980:0xffaa61,.52);light.material.fog=false;light.material.depthTest=false;light.renderOrder=5;
 const core=glow(root,0,type===1?.12:0,0,type===1?1.19:1.49,0xffc67d,.60);core.material.fog=false;core.material.depthTest=false;core.renderOrder=6;
 root.scale.setScalar(size);root.position.set(x,y,z);lamps.push({type,crown,base,bones,core,root,thread,x,y,z,speed,light,phase:rand()*tau});return root;
}
// Distances measured along the entrance sightline. Keep the lanterns in world space while walking.
const portraits=[[0,.795,.227,4.8,1.36],[1,.399,.579,8.4,1.36],[2,.359,.354,10.3,1.67],
 [3,.218,.43,7.9,.96],[4,.609,.378,9.7,1.18],[5,.697,.584,8.2,1.26],[1,.47,.277,21,.91],
 [0,.621,.218,21,.92],[0,.425,.17,25,.9],[0,.643,.318,24,.78],[0,.52,.589,23,.78],
 [1,.472,.514,20,.63],[1,.455,.476,22,.57],[1,.486,.46,23,.66],[1,.435,.5,25,.52],
 [2,.541,.514,25,.73],[1,.61,.574,29,.55],[1,.63,.544,27,.5],[0,.278,.355,23,.74]];
for(const [type,u,v,d,scale] of portraits)lamp(type,0,0,0,scale);
const startPitch=sunk?-.106:.255,fishHome=V();let fishSize=1;
function composeEntrance(){if(sunk){shoreLayout();return}
 const h=2*Math.tan(cam.fov*pi/360),w=h*Math.min(cam.aspect,1.88),narrow=clamp(cam.aspect,.55,1);
 function place(v,u,row,depth){const dy=(.5-row)*h;v.x=(u-.5)*w*depth;v.y=1.83+depth*(sin(startPitch)+dy*cos(startPitch));v.z=21.8-depth*(cos(startPitch)-dy*sin(startPitch))}
 portraits.forEach((p,i)=>{const [type,u,v,d,scale]=p;place(lamps[i],u,v,d);lamps[i].root.scale.setScalar(scale*(i===0?narrow:Math.sqrt(narrow)))});
 place(fishHome,.218,.43,7.9);fishSize=.96*narrow;
}
// Three reusable silk lantern meshes. The luminous paper, hardware and tassel share one transform.
const cap=new T.CylinderGeometry(1,1,1,6),stem=new T.CylinderGeometry(1,1,1,4,1,true);
const streams=[],dummy=new T.Object3D();
function instances(g,m,count){const o=new T.InstancedMesh(g,m,count);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o}
for(let j=0;j<3;j++){
 const group=new T.Group(),pieces=batch(group),P=pieces.put,h=[.48,.31,.42][j],r=[.36,.46,.34][j],n=j===1?10:6;
 const body=j===1?new T.SphereGeometry(1,8,5):new T.CylinderGeometry(j===2?.68:1,1,2,n);
 P(body,0xffffff,0,0,0,r,h,r);
 for(let i=0;i<n;i++){const a=tau*i/n;if(j!==1)P(unit,0x3b1920,r*sin(a)*(j===2?.84:1),0,r*cos(a)*(j===2?.84:1),.027,h*2,.027,j===2?-.13:0,a)}
 for(let k of [-1,1]){const d=j===1?.18:r*(j===2&&k>0?.72:.99);P(cap,0x652629,0,h*k,0,d,.068,d);P(cap,0xffbb6c,0,(h+.06)*k,0,d*.7,.04,d*.7)}
 P(stem,0x652222,0,-h-.29,0,.028,.42,.028);pieces.end();
 const count=15,model=group.children[0],lights=instances(model.geometry,model.material,count),haze=instances(quad,wickMaterial(),count);haze.renderOrder=4;model.material.fog=false;
 const data=[];
 for(let i=0;i<count;i++){
  const phase=rand()*tau, u=rand(), cluster=i%7;
  data.push({u,phase,spread:3+rand()*12,offset:cluster*2.4+(rand()+rand()-1)*.93,size:.46+rand()*.64});
  const color=C([0xffcc80,0xffdfa4,0xffb871,0xffdfab,0xffad61][Math.floor(rand()*5)]);
  lights.setColorAt(i,color);
 }
 streams.push({lights,haze,data});
}
function rise(t){
 for(const {lights,haze,data} of streams){
  for(let i=0;i<data.length;i++){
   const {u,phase,spread,offset,size}=data[i],v=.5-.5*cos(Math.acos(1-2*u)+t*(.0045+.0015*sin(phase)));
   const y=10+61*Math.pow(v,.89), angle=offset+.85*sin(y*.132)+.043*t+.13*sin(phase+t*.23);
   const radius=spread*(.74+.16*sin(y*.23+offset))+.5*sin(phase+t*.16);
   const scale=size*(.62+.68*v);
   dummy.position.set(radius*cos(angle)+3.8*sin(y*.19),y+.27*sin(phase+t*.46),radius*sin(angle)-4.5+3*sin(y*.22));
   dummy.rotation.set(.08*sin(phase+t),angle+phase,.12*cos(t*.6+phase));dummy.scale.setScalar(scale);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);
   dummy.quaternion.copy(cam.quaternion);dummy.scale.setScalar(scale*5.1);dummy.updateMatrix();haze.setMatrixAt(i,dummy.matrix);
  }
  lights.instanceMatrix.needsUpdate=haze.instanceMatrix.needsUpdate=true;
 }
}
const clock={value:0};
const sky=mesh(new T.SphereGeometry(127,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{n:{value:cloud},t:clock},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;uniform sampler2D n;uniform float t;void main(){vec2 uv=p.xz*.0026+vec2(.56,.36)+t*.0019;float f=texture2D(n,uv,1.8).r+.4*texture2D(n,uv*3.,2.6).r;gl_FragColor=vec4(mix(vec3(.027,.038,.076),vec3(.163,.195,.28),smoothstep(.16,1.22,f)),1.);}`}));sky.renderOrder=-2;
const mirror=new T.WebGLRenderTarget(512,320),sz={value:new T.Vector2()};
// Two periodic Blender Ocean slope fields in RG / BA, sampled in world metres.
const windMap=new T.DataTexture(parent.Uint8Array.from(__assetAtob("__BIN_FILE__:assets/meshes/theatre_mesh_02.bin"),c=>c.charCodeAt(0)),256,256,T.RGBAFormat);
windMap.wrapS=windMap.wrapT=T.RepeatWrapping;windMap.magFilter=T.LinearFilter;windMap.minFilter=T.LinearMipmapLinearFilter;windMap.generateMipmaps=true;windMap.needsUpdate=true;
const floor=mesh(new T.PlaneGeometry(150,150),new T.ShaderMaterial({uniforms:{breeze:{value:windMap},image:{value:mirror.texture},noiseMap:{value:cloud},sz,t:clock},vertexShader:`varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 p;uniform float t;uniform vec2 sz;uniform sampler2D breeze;
vec2 windSlope(vec2 p,float sec){
 vec2 uv=p*vec2(.104,.197);vec2 adv=vec2(.008,.029)*sec;
 vec2 slow=texture2D(breeze,uv+adv).rg-.502;
 vec2 crossWind=texture2D(breeze,mat2(.94,.34,-.34,.94)*uv*1.71-adv*.79+slow*.043).ba-.502;
 vec2 fine=texture2D(breeze,uv*3.61+vec2(-.023,.048)*sec+crossWind*.044).rg-.502;
 return slow+crossWind*.68+fine*.36;
}
uniform sampler2D image,noiseMap;void main(){
 vec2 v=gl_FragCoord.xy/sz;v.y=1.-v.y;
 vec2 x=p.xz;float dist=length(p-cameraPosition),grazing=1.-abs(normalize(cameraPosition-p).y);
 // Low capillary waves over a submerged paving bed; the reflected image is independent of tile seams.
 vec2 flow=vec2(.026,-.041)*t;
 float a=texture2D(noiseMap,x*vec2(.13,.72)+flow).r-.5;
 float b=texture2D(noiseMap,x*vec2(.36,1.72)-flow*.83).r-.5;
 float swell=sin(x.y*7.5+x.x*.83+t*.92+3.*a)*.14+sin(x.y*11.4-x.x*1.6-t*1.26)*.09;
 vec2 cap=windSlope(x,t*.62);
 vec2 slope=vec2(a*.65+b*.29,a+b*.77+swell)*.54+cap*vec2(.91,.88);
 // A few isolated drops from the eaves. Phase and centre repeat only after each ring has gone.
 for(int i=0;i<4;i++){
  float k=float(i);float age=mod(t*.39+k*.286,1.);
  vec2 center=vec2((mod(k,2.)-.5)*(4.1+2.2*k),16.2-3.2*k);
  vec2 diff=x-center;float r=length(diff);float phase=r-age*1.29;
  float wave=sin(phase*44.)*exp(-phase*phase*40.)*smoothstep(.0,.12,age)*(1.-age);
  slope+=diff/max(.01,r)*wave*.53;
 }
 vec2 uv=clamp(v+slope*vec2(.008,.032)*(.48+.52*grazing),.001,.999);
 vec2 blur=vec2(.0005,.002+.005*abs(b));
 vec3 reflection=texture2D(image,uv).rgb*.68+.16*(texture2D(image,uv+blur).rgb+texture2D(image,uv-blur).rgb);
 vec2 q=(x+slope*.021)*vec2(1.05,1.72);q.x+=mod(floor(q.y),2.)*.5;
 vec2 edge=min(fract(q),1.-fract(q));float seam=smoothstep(.003,.023,min(edge.x,edge.y));
 float grain=texture2D(noiseMap,x*.44).r;float stone=texture2D(noiseMap,floor(q)*.161).r;
 vec3 bed=vec3(.018,.024,.036)*(.08+stone*.94+grain*.76)*(.08+.92*seam);
 float fresnel=.19+.74*pow(clamp(grazing+.105*slope.y,0.,1.),2.35);
 vec3 c=bed*(1.-fresnel)+reflection*fresnel*vec3(.91,.95,1.)*(1.-.24*(1.-seam)*(1.-smoothstep(4.,13.,dist)));
 c+=reflection*vec3(.39,.29,.21)*smoothstep(.18,.48,slope.y);c+=max(reflection.r-reflection.b,0.)*vec3(.30,.115,.02)*(.4+grain);
 gl_FragColor=vec4(mix(sqrt(max(c,vec3(0.))),vec3(.101,.125,.18),smoothstep(24.,55.,dist)),1.);}`}));floor.rotation.x=-pi/2;floor.position.y=.032;



// Soft layers of mist, and a translucent, wind-driven hanging curtain.
const mists=[];
for(let i=0;i<7;i++){
 const w=mesh(quad,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:clock,n:{value:cloud},seed:{value:i*.32}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform sampler2D n; uniform float seed,t;void main(){vec2 q=v*vec2(.98,.52)+seed-vec2(t*(.018+.006*sin(seed*18.)),.004*t);
 q.y+=.075*sin(q.x*8.+seed*13.+t*.19)+.18*(texture2D(n,q*.77+.01*t).r-.5);
 float a=texture2D(n,q).r+.32*texture2D(n,q*2.5+vec2(t*.014,-t*.009)).r;float fade=pow(max(0.,sin(3.14159*v.x)*sin(3.14159*v.y)),2.);gl_FragColor=vec4(.21,.247,.35,.65*fade*smoothstep(.46,.85,a));}`} ),scene,[-3,6,-4,3,1,-3,5][i],[2.7,10,20,37,4.2,7,31][i],[-10,-6,-5,-10,-17,-13,-11][i]);w.scale.set(i>=4?33:39,i>=4?(i===6?28:15):11+i*3,1);mists.push(w);
}
for(let j=0;j<22;j++){
 const high=j>6,m=mesh(quad,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:clock,n:{value:cloud},seed:{value:j*.153},low:{value:j<4?1:0}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D n;uniform float t,seed,low;varying vec2 v;void main(){vec2 u=v*vec2(1.3,.5)+seed-vec2(t*(.028+.009*cos(seed*15.)),0.);
 u.y+=.072*sin(u.x*8.+seed+t*.31)+.045*cos(u.x*17.-t*.22);
 float f=texture2D(n,u).r+.4*texture2D(n,u*2.6+vec2(.019*t,.01*t)).r;float a=smoothstep(.55,.94,f)*pow(max(0.,sin(3.14159*v.x)*sin(3.14159*v.y)),2.);float band=v.y-.5+.13*sin(u.x*8.+seed*22.+t*.16)+.065*cos(u.x*17.+seed*11.);
 float wisps=exp(-band*band*21.)*smoothstep(.42,.93,f)*sin(3.14159*v.x);
 gl_FragColor=vec4(.29,.326,.426,mix(a*.27,wisps*.46,low));}`} ),scene,rand()*22-11,high?2+rand()*42:.54+rand()*1.42,rand()*31-26);if(j<4)m.position.set([-3,4,-1,1][j],.44+.16*j,[13,9,5,1][j]);
 m.scale.set(j<4?24:42,high?14:j<4?2.1:5.9,1);mists.push(m)}
for(const [dx,dy,dz,rot,k] of [[-7,10.16,-14.7,-.13,1],[10,16.65,-13.72,-.13,-1],[-13.12,15.2,-6,1.12,1],[13.08,10.84,-9,-1.13,-1],[1,28.1,-15.4,-.13,-1]]){const drape=mesh(new T.PlaneGeometry(2.6,10,40,40),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{t:clock,k:{value:k}},vertexShader:`uniform float k,t;varying vec2 v;void main(){v=uv;vec3 p=position;p.z+=.12*sin(uv.x*27.+uv.y*3.+t*.34)+.21*cos(uv.x*11.);p.x+=k*(1.-uv.y)*(.68*sin(uv.y*5.+t*.56)+.72);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec2 v;void main(){float f=sin(v.x*27.+v.y*3.);gl_FragColor=vec4(.45,.43,.52,.105+.048*f+.06*pow(abs(f),8.)+.07*step(.485,abs(v.x-.5)));}`} ),scene,dx,dy-5,dz);drape.rotation.y=rot}
// Height fog and broken cloud shadow on the gallery timber, anchored in world space.
const reflecting={value:0};const patched=new Set();scene.traverse(o=>{const m=o.material;if(o.parent!==scene&&o.parent!==upper&&o.parent!==porch)return;if(!m?.isMeshBasicMaterial||!m.vertexColors||patched.has(m)||o.isInstancedMesh)return;patched.add(m);
 m.onBeforeCompile=s=>{s.uniforms.cloudTex={value:cloud};s.uniforms.tick=clock;s.uniforms.refPass=reflecting;
 s.vertexShader='varying vec3 gardenP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngardenP=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='varying vec3 gardenP;uniform sampler2D cloudTex;uniform float tick,refPass;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
 vec3 q=gardenP;float dist=length(cameraPosition-q);vec2 u=vec2(q.x+.47*q.z,q.y);
 float cloudShade=texture2D(cloudTex,u*vec2(.021,.044)+vec2(-tick*.009,0.)).r;
 float grain=texture2D(cloudTex,u*vec2(.35,.1)).r;
 float f=1.-exp(-pow(dist*.0215,2.)-max(q.y-15.,0.)*.022);
 f=mix(f,1.,smoothstep(29.,53.,dist)*.89*(1.-smoothstep(3.,17.,q.y)));
 f=clamp(f+(cloudShade-.48)*.36*smoothstep(10.,35.,dist),0.,1.);
 vec3 air=mix(vec3(.038,.052,.096),vec3(.172,.205,.302),cloudShade);
 vec3 src=mix(gl_FragColor.rgb,sqrt(max(vec3(0.),gl_FragColor.rgb)),refPass);
 float fire=smoothstep(.285,.69,src.r)*smoothstep(.025,.20,src.r-src.b);
 vec3 wood=src*(.34+.48*grain);
 vec3 lit=mix(wood,src*vec3(1.62,1.39,1.15),fire);
 vec3 col=mix(lit,air,f*(1.-.47*fire));
 gl_FragColor.rgb=mix(col,col*col,refPass);`)};
});

const shade=document.createElement('div');shade.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 43%,transparent 29%,rgba(4,4,14,.19) 69%,rgba(4,2,10,.62) 106%)';canvas.after(shade);
const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let yaw=0,pitch=startPitch,heading=0,tilt=pitch,x=0,z=21.8,pointer=null,live=false,raf=0,last=performance.now(),frame=0,time=0,dirty=true;
// 引灯入梦 — one moving object, from its courtyard position to the reading plane.
const mains=lamps.slice(0,6),stage=new T.Scene(),mistScene=new T.Scene();
// Blender masters: independent silk, lacquer, gilt, jade and fringe shading.
// Only the six project lanterns receive high-detail meshes.
function mountMasters(){
 const data=["__BIN_FILE__:assets/meshes/theatre_mesh_03.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_04.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_05.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_06.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_07.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_08.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_09.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_10.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_11.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_12.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_13.bin", "__BIN_FILE__:assets/meshes/theatre_mesh_14.bin"];
 function install(target,slot){
  for(const child of target.children){child.geometry.dispose();child.material.dispose()}target.clear();
  const bytes=Uint8Array.from(__assetAtob(data[slot]),v=>v.charCodeAt(0)),dv=new DataView(bytes.buffer),n=dv.getUint32(0,true),g=new T.BufferGeometry();
  const pos=new parent.Float32Array(n*3),colors=new parent.Uint8Array(n*3),kind=new parent.Uint8Array(n);
  for(let j=0;j<n;j++){let k=4+j*10;for(let i=0;i<3;i++){pos[j*3+i]=dv.getInt16(k+i*2,true)/16000;colors[j*3+i]=bytes[k+6+i]}kind[j]=bytes[k+9]}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('pigment',new T.BufferAttribute(colors,3,true));g.setAttribute('finish',new T.BufferAttribute(kind,1));g.setIndex(new T.BufferAttribute(new parent.Uint16Array(bytes.buffer,n*10+4),1));g.computeVertexNormals();
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{alpha:{value:1},grain:{value:cloud},tm:clock,style:{value:slot}},vertexShader:`
   uniform float tm,style;attribute vec3 pigment;attribute float finish;varying vec3 col,p,N,E;varying float k;
   void main(){col=pigment;p=position;k=finish;N=normalMatrix*normal;vec3 q=p;
    if(style==6.){float fin=smoothstep(.36,1.09,-p.x);q.z+=fin*.235*sin(tm*2.06+p.x*3.);q.y+=fin*.041*sin(tm*1.73+p.x*4.);}
    if(style==8.){float theta=.18*sin(tm*1.58)+.09;float wing=abs(p.x);q.x=p.x*cos(theta);q.z+=wing*sin(theta);}
    vec4 v=modelViewMatrix*vec4(q,1.);E=-v.xyz;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec3 col,p,N,E;varying float k;uniform sampler2D grain;uniform float alpha,tm,style;
   void main(){vec3 n=normalize(N),eye=normalize(E);if(dot(n,eye)<0.)n=-n;
    vec3 l=normalize(vec3(-.42,.68,.51));float shine=pow(max(0.,dot(n,normalize(l+eye))),20.);
    float facing=max(0.,dot(n,eye));float key=max(0.,dot(n,l));float age=texture2D(grain,p.xy*2.7+p.z).r-.5;
    vec2 uv=p.xy+p.z*vec2(.771,.41);
    float grainFine=texture2D(grain,uv*10.32).r-.5;
    float rim=pow(1.-facing,2.);
    float breath=.98+.02*sin(tm*1.7+style)+.012*sin(tm*3.73);
    vec3 c=col*(.59+.33*key+.22*age+.08*grainFine)+vec3(.17,.076,.042)*shine;
    if(k>.5&&k<1.5){
     float patina=smoothstep(.03,.31,age+.35*grainFine);
     c=mix(col,vec3(.25,.27,.19),patina*.52)*(.49+.32*key+.26*rim)+vec3(.58,.36,.19)*shine+vec3(.10,.078,.055)*pow(max(0.,n.y),6.);
    }
    if(k>1.5&&k<3.5){
     vec2 freq=vec2(460.,372.);vec2 silk=sin(uv*freq)*max(vec2(0.),1.-fwidth(uv)*freq*.21);
     float weave=dot(silk,vec2(.034,.042))+.27*grainFine+.125*age;
     c=col*(.78+.16*facing+weave)*breath+vec3(.07,.038,.013)*rim;
     if(style==2.){float a=atan(p.x,p.z);float veins=sin(86.*a+3.*sin(p.y*11.))*sin(37.*a+p.y*8.);
      c*=.84+.14*key+.045*veins;c+=vec3(.155,.066,.027)*exp(-dot(p.xz,p.xz)*6.)+vec3(.087,.037,.044)*rim;}
     if(style==6.&&p.x<-.45)c+=vec3(.095,.035,.012)*rim;
     if(style==8.)c+=vec3(.016,.085,.103)*(rim+.39*key);
    }
    if(k>3.5&&k<4.5)c=col*(.61+.39*key+.29*grainFine)+vec3(.41,.59,.54)*shine+vec3(.036,.081,.074)*rim;
    if(k>4.5)c*=.77+.21*key;
    gl_FragColor=vec4(c,alpha);}`});mat.forceSinglePass=true;mesh(g,mat,target);
 }
 mains.forEach((L,i)=>{for(const layer of [L.crown,L.base]){for(const child of layer.children){child.geometry.dispose();child.material.dispose()}layer.clear()}
  install(L.bones,2*i);install(L.thread,2*i+1);L.thread.position.y=[-.87,-.51,-.61,-.45,-.441,-.745][i];L.core.scale.multiplyScalar(.76);L.light.scale.multiplyScalar(.88);
 });
}
mountMasters();

const ease=(a,b,t)=>{const v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v)};
const distant=new T.WebGLRenderTarget(512,320);
const fogAmount={value:0};
const curtain=mesh(quad,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{distant:{value:distant.texture},cloud:{value:cloud},tick:clock,amount:fogAmount},vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,fragmentShader:`varying vec2 q;uniform float tick,amount;uniform sampler2D cloud,distant;
void main(){vec2 st=q*vec2(1.,1.6);float a=texture2D(cloud,st*.32+vec2(tick*.021,0.),3.).r;float b=texture2D(cloud,st*.47-vec2(.051,.009)*tick+a*.08,3.).r;
float n=clamp((a+b-.73)*1.8,0.,1.);vec3 col=mix(vec3(.042,.062,.099),vec3(.126,.219,.262),n)*(.65+.4*q.y);
float f=smoothstep(0.,1.,amount*(.86+.29*n+.35*length(q-.5)));vec3 bg=vec3(0.);float weight=0.;for(int i=0;i<13;i++){float a=float(i)*2.4;vec2 off=vec2(cos(a)*.66,sin(a))*sqrt(float(i))*.006*amount;vec3 c=texture2D(distant,q+off).rgb;float k=1.+3.*c.r;bg+=c*k;weight+=k;}bg/=weight;gl_FragColor=vec4(mix(bg,col,f*(.74+.14*n-.29*bg.r)),1.);}`}),mistScene);curtain.frustumCulled=false;
// Temporary triptych. Each slot may instead provide a local cover and full-resolution project pages.
const projects=parent.GardenCatalog.projects;
function study(item,index){let tex;const image=parent.GardenCatalog.art(index,()=>{tex.needsUpdate=true});tex=new T.CanvasTexture(image);tex.colorSpace=T.SRGBColorSpace;return tex}
const reader=document.createElement('section');reader.hidden=true;reader.tabIndex=0;reader.setAttribute('role','dialog');reader.setAttribute('aria-label','作品预览');reader.style.cssText='position:fixed;inset:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:none;outline:0;touch-action:pan-y pinch-zoom';
const page=document.createElement('div');page.style.cssText='margin:auto;color:#f1dfb8;text-align:center';reader.append(page);document.body.append(reader);
const closeBtn=document.createElement('button');closeBtn.textContent='×';closeBtn.setAttribute('aria-label','收起作品');closeBtn.style.cssText='right:5px;top:4px;opacity:.95;font:30px Georgia;text-shadow:0 1px 5px #000';closeBtn.hidden=true;document.body.append(closeBtn);closeBtn.style.zIndex=65;closeBtn.style.background='#141a1cdb';closeBtn.onclick=dismiss;reader.onclick=e=>{if(e.target===reader)dismiss()};
let redrawCourt=true,active=null,phaseTime=0,returning=false,read=false,old=false,closing=0;
function layout(){const w=Math.min(innerWidth*(innerWidth<700?.94:.81),innerHeight*1.29);page.style.width=w+'px';reader.style.paddingBlock='48px';return w}
function show(){read=true;host.recordReading?.(active.project.id);host.traceVisit?.();parent.GardenCatalog.mount(page,active.project.items);
 reader.hidden=closeBtn.hidden=false;reader.style.display='flex';reader.style.flexDirection='column';page.style.flex='none';reader.scrollTop=0;reader.focus({preventScroll:true});}
function dismiss(){if(!active||returning)return;returning=true;closing=0;
 if(read){if(sunk)active.releasing=true;active.seen=true;try{localStorage.setItem(active.key,'1')}catch{} }
 page.querySelectorAll('video').forEach(v=>v.pause());page.replaceChildren();reader.style.display='none';reader.hidden=closeBtn.hidden=true;canvas.focus({preventScroll:true});}
function summon(L){if(!L)return;if(active||!live)return;keys.clear();heading=yaw;tilt=pitch;pointer=null;redrawCourt=true;active=L;if(sunk){manual=true;if(!reduced)tilt=Math.max(-.36,pitch);L.before=L.root.position.clone();L.beforeQ=L.root.quaternion.clone();L.beforeSize=L.root.scale.x;L.releasing=false;}phaseTime=0;returning=read=false;old=L.seen||!!host.alreadyRead?.(L.project.id);
 if(!L.art)L.art=study(L.project,mains.indexOf(L));ink.image.value=L.art;
}
function pick(e,keyboard=false){
 if(!live||active)return;
 const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const x=e.clientX-rect.left,y=e.clientY-rect.top,ray=new T.Raycaster();
 cam.updateMatrixWorld();ray.setFromCamera(new T.Vector2(2*x/rect.width-1,1-2*y/rect.height),cam);
 const roots=mains.map(l=>l.root);for(const root of roots)root.updateWorldMatrix(true,true);
 for(const hit of ray.intersectObjects(roots,true)){
  if(!hit.object.isMesh)continue;
  let o=hit.object;while(o&&o.visible&&!roots.includes(o))o=o.parent;
  if(o?.visible&&roots.includes(o)){summon(mains[roots.indexOf(o)]);return}
 }
 // Forgive gaps between silk panels, fins and ribs, but not clicks on distant scenery.
 let nearest=null,best=keyboard?Infinity:Math.max(22,Math.min(46,rect.height*.048));
 for(const l of mains){if(!l.root.visible)continue;
  const p=l.root.getWorldPosition(new T.Vector3()).project(cam);
  if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1)continue;
  const d=Math.hypot(x-(1+p.x)*rect.width*.5,y-(1-p.y)*rect.height*.5);
  if(d<best){best=d;nearest=l}
 }
 if(nearest)summon(nearest);
}
// The lantern stays intact. Project its light into mist at the reader's exact bounds.
const ink={image:{value:silk},grain:{value:cloud},growth:{value:0},extent:{value:new T.Vector2()},wick:{value:0}};
const projection=mesh(quad,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:ink,
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
 fragmentShader:`varying vec2 q;uniform sampler2D image,grain;uniform vec2 extent;uniform float growth,wick;
 void main(){
  vec2 uv=(q-.5)/extent+.5;
  vec2 p=(uv-.5)*vec2(1.6,1.);p.y-=wick;
  float n=texture2D(grain,p*.51+vec2(.37,.48)).r-.5;
  n+=.37*(texture2D(grain,p*1.52+.17).r-.5);
  float r=length(p*vec2(.86,1.08));
  float edge=growth*1.27-.14-r+n*.44;
  float inside=.5-max(abs(uv.x-.5),abs(uv.y-.5));
  float a=smoothstep(-.12,.13,edge)*smoothstep(0.,max(.0001,.07*(1.-growth)),inside);
  float light=sin(3.14159*growth);
  float glow=exp(-r*r*6.)*light*.56+exp(-edge*edge*22.)*light*.23;
  vec3 art=texture2D(image,clamp(uv,0.,1.)).rgb;
  vec3 tint=vec3(1.,.63,.29);
  float alpha=a+(1.-a)*glow;
  vec3 rgb=(art*a+tint*glow*(1.-.72*a))/max(.0001,alpha);
  gl_FragColor=vec4(rgb,alpha);
  #include <encodings_fragment>
 }`}),stage);projection.frustumCulled=false;projection.visible=false;projection.renderOrder=50;
for(const [i,L] of mains.entries()){
 L.project=projects[i];L.key='garden:lamp:'+L.project.id;try{L.seen=localStorage.getItem(L.key)==='1'}catch{L.seen=false}
 L.parts=[];for(const group of [L.crown,L.base,L.bones,L.thread])group.traverse(o=>{if(o.material){o.material.transparent=true;L.parts.push(o)}});
}
function ritual(dt){if(!active)return;
 const L=active,root=L.root,hex=L.type===0;
 if(returning){closing+=dt*(reduced?5:1);phaseTime=Math.max(0,phaseTime-dt*(reduced?8:1.42))}else phaseTime=Math.min(5,phaseTime+dt*(reduced?6:sunk&&phaseTime<2.36?.72:old?1.7:1));
 const t=phaseTime,fly=ease(sunk?1.34:.25,2.36,t),fade=ease(2.73,3.84,t),open=ease(2.42,3.32,t),reveal=ease(2.73,5,t),veil=ease(sunk?1.5:.92,2.63,t);
 fogAmount.value=veil;
 const scale=portraits[mains.indexOf(L)][4]*((hex||L.type===3)?clamp(cam.aspect,.55,1):Math.sqrt(clamp(cam.aspect,.55,1))),dist=3,view=2*dist*Math.tan(cam.fov*pi/360),target=view*Math.min([.275,.287,.324,.281,.28,.263][L.type],cam.aspect*[.49,.49,.57,.37,.48,.49][L.type]);
 const dest=V(.21*sin(fly*pi*2),.32*sin(fly*pi)+(hex?.158:.115)*view*(1-open),-dist).applyQuaternion(cam.quaternion).add(cam.position);
 root.rotation.set(0,L.type===3?.28*sin(time*.8):L.type===4?-.18+.18*sin(time*.57):(hex?-.64:L.phase)+.1*sin((time*.62+L.phase)*.42),0);root.position.lerp(dest,fly);root.position.y+=.14*sin(pi*ease(0,1.45,t));root.quaternion.slerp(cam.quaternion,fly);root.rotateY(.55*sin(pi*fly));root.rotateZ(.09*sin(2*pi*fly));root.scale.setScalar(scale+(target-scale)*fly);
 if(sunk)rescue(L,t,fly,dest,target);
 root.rotateX((L.type===1?.34:.07)*fly);if(hex)root.rotateY(-.39*fly);
 const pulse=ease(2.33,3.06,t)*(1-ease(3.08,3.92,t));
 L.light.material.opacity=(.32+.22*sin(pi*fly))*(1-fade)+pulse*.54;
 L.core.material.opacity=.27*(1-fade)+pulse*.8;L.thread.rotation.z+=.31*sin(pi*fly*2);
 for(const o of L.parts){o.material.uniforms.alpha.value=1-fade;o.visible=fade<1}
 projection.visible=reveal>0&&(!read||returning);
 if(projection.visible){
  const w=parseFloat(page.style.width);ink.extent.value.set(w/innerWidth,w/1.6/innerHeight);
  ink.wick.value=((hex?.158:.115)*view*(1-open)+L.core.position.y*target)*(1-fade)/view/ink.extent.value.y;
  ink.growth.value=reveal;
 }
 if(t>=5&&!read&&!returning){show();projection.visible=false;}
 if(t===0&&returning){if(sunk&&L.releasing&&!L.air){L.air=true;L.releasedAt=time;}active=null;dirty=true;}
}

// Wading is measured in metres. Gait follows distance, not frame count.
const steps=Array.from({length:4},()=>new T.Vector4(0,0,-10,0));
let vx=0,vz=0,stride=0,stepIndex=0,wadeTime=0,autoStep=0,heave=0;
function stopWade(){vx=vz=heave=autoStep=0;}
function wade(f,r,dt){
 wadeTime+=dt;wet.walkTime.value=wadeTime;
 if(active){stopWade();return}
 if(f||r)autoStep=0;
 if(autoStep>0){f=1;autoStep-=dt;}
 const norm=Math.hypot(f,r),speed=1.21/Math.max(1,norm);
 const dx=(cos(heading)*r-sin(heading)*f)*speed,dz=(-cos(heading)*f-sin(heading)*r)*speed;
 const gain=1-Math.exp(-dt*(norm?(dx*vx+dz*vz<0?7:3.65):10));
 vx+=(dx-vx)*gain;vz+=(dz-vz)*gain;
 if(!norm&&Math.hypot(vx,vz)<.012){vx=vz=0;heave*=Math.exp(-dt*10);return}
 manual=true;dirty=true;
 const drag=1-.145*cos(stride*tau),ox=x,oz=z;
 x=clamp(x+vx*dt*drag,-10.9,10.9);z=clamp(z+vz*dt*drag,-11.6,22.6);
 const distance=Math.hypot(x-ox,z-oz);stride+=distance/.72;
 heave+=(Math.min(1,distance/dt)*.012*sin(stride*tau-.8)-heave)*(1-Math.exp(-dt*12));
 if(stride>=1){stride-=1;const side=stepIndex%2?.145:-.145;
  steps[stepIndex++%4].set(x+side*cos(heading)-.22*sin(heading),z-side*sin(heading)-.22*cos(heading),wadeTime,reduced?0:.85);}
}
let manual=false,shoreTime=0,below,wet,cords;
const sites=[[1.64,3.51,.86,-1.26],[-2.26,5.34,.86,.13],[-.31,8.7,1.06,.94],[-4.96,6.86,1.01,.067],[4.78,7.58,1.11,-.12],[2.18,9.4,1.23,-.77],[-14,26.2,.82,.05],[2.86,21.74,.76,1.35],[10.92,16.55,.8,.24],[-12,19.4,1,-1.43],[1.8,25.3,1.16,1.51],[7.5,23.7,.9,0],[-20,19,1,0],[-7,27,.78,.03],[1,-8,1,.2],[14,-3,1,.41],[-10,-3,.92,-.64],[17,36,.58,.18],[-23,11,1.24,1.25]];
function shoreLayout(){lamps.forEach((L,i)=>{const [a,b,k,r]=sites[i],n=i<6?1-.695*compact:1;L.x=a*n;L.z=21.8-b-(i===3?compact*1.21:0);L.angle=r;L.size=k*(i<6?1-.24*compact:1);L.y=.041+L.size*(L.type===0?.32+.226*Math.abs(cos(r)):L.type===1?.154:L.type===3?.136:L.type===4?.121:L.type===5?.285:.235);});}
if(sunk){
 for(const o of scene.children)if(o!==floor&&o!==sky&&!lamps.some(l=>l.root===o))o.visible=false;
 scene.fog=new T.FogExp2(0x111823,.028);scene.background=C(0x101620);
 below=new T.WebGLRenderTarget(256,256);floor.scale.set(2.2,2.2,1);
 const points=mains.map(()=>new T.Vector3());
 wet={breeze:{value:windMap},feet:{value:steps},walkTime:{value:0},noiseMap:{value:cloud},lake:{value:mirror.texture},deep:{value:below.texture},t:clock,angle:{value:0},centres:{value:points},lift:{value:new parent.Float32Array(6)},size:{value:new T.Vector2()},stars:{value:lamps.map(()=>new T.Vector3())}};
 const vs=`varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
 sky.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:wet,vertexShader:vs,fragmentShader:`varying vec3 p;uniform float t;uniform sampler2D noiseMap;
 void main(){vec3 d=normalize(p-cameraPosition);vec2 st=vec2(d.x+.41*d.z,d.y)*vec2(.42,1.7);float a=texture2D(noiseMap,st+vec2(t*.005,0.)).r;float b=texture2D(noiseMap,st*2.7-vec2(t*.006,.0)+a*.14).r;
 float m=exp(-max(0.,d.y)*4.);gl_FragColor=vec4(vec3(.009,.013,.029)+vec3(.088,.12,.15)*m*(.34+a*.6+b*.34)+vec3(.026,.017,.043)*b,1.);}`});sky.position.z=18;
 floor.material=new T.ShaderMaterial({uniforms:wet,vertexShader:vs,fragmentShader:`varying vec3 p;uniform sampler2D breeze;
vec2 windSlope(vec2 p,float sec){
 vec2 uv=p*vec2(.104,.197);vec2 adv=vec2(.008,.029)*sec;
 vec2 slow=texture2D(breeze,uv+adv).rg-.502;
 vec2 crossWind=texture2D(breeze,mat2(.94,.34,-.34,.94)*uv*1.71-adv*.79+slow*.043).ba-.502;
 vec2 fine=texture2D(breeze,uv*3.61+vec2(-.023,.048)*sec+crossWind*.044).rg-.502;
 return slow+crossWind*.68+fine*.36;
}
uniform sampler2D noiseMap,lake,deep;uniform float t,angle,walkTime;uniform vec4 feet[4];uniform vec3 centres[6],stars[19];uniform float lift[6];uniform vec2 size;
 void main(){vec2 uv=gl_FragCoord.xy/size;vec3 eye=p-cameraPosition;float depth=length(eye),down=-normalize(eye).y;
 vec2 x=p.xz;float a=texture2D(noiseMap,x*vec2(.12,.46)+t*vec2(-.012,.018)).r-.5;
 float b=texture2D(noiseMap,x*vec2(.34,1.51)+vec2(.019,-.043)*t).r-.5;
 float c=texture2D(noiseMap,x*.068+vec2(.003*t,.0)).r;
 vec2 flow=vec2(.43*a+b*.18,b*.56+a+.086*sin(x.y*22.+a*6.+t));vec2 cap=windSlope(x,t*.71);flow=flow*.66+cap*vec2(.58,.53);float glint=0.,trail=0.;
 for(int i=0;i<6;i++){vec2 d=x-centres[i].xz;float r=length(d);float f=fract(.29*t+float(i)*.38);float l=r-centres[i].y-f*1.25+.031*cap.y;float splash=exp(-abs(l)*7.)*sin(l*42.)*(1.-f)*smoothstep(0.,.09,f)*lift[i];
 flow+=d/max(.01,r)*splash*.56;glint+=splash*.18+exp(-r*2.)*lift[i]*(.34+b);
 float caustic=exp(-abs(r-.58-.26*a)*18.);trail+=caustic*.28*lift[i];}
 float wake=0.;
 for(int i=0;i<4;i++){
  float age=walkTime-feet[i].z;if(age<0.||age>2.35)continue;
  vec2 rel=x-feet[i].xy;float radius=length(rel);float d=radius-.12-age*.89+.035*a;
  float ripple=exp(-d*d*23.)*sin(d*29.)*smoothstep(0.,.15,age)*(1.-smoothstep(.18,2.35,age))*feet[i].w;
  flow+=rel/max(.01,radius)*ripple*.43;wake+=ripple;
 }
 vec2 distort=flow*vec2(.028,.074)*(.49+.51*smoothstep(1.,9.,depth));vec2 m=clamp(vec2(uv.x,1.-uv.y)+distort,.001,.999);
 vec3 reflected=texture2D(lake,m).rgb*.84;vec3 air=vec3(.042,.068,.087)+vec3(.012,.024,.036)*(c+b)+vec3(.044,.054,.06)*smoothstep(5.,80.,depth);
 vec3 pool=air+sqrt(reflected)*vec3(.92,.78,.62);pool+=vec3(.96,.46,.16)*max(0.,glint+trail)*.59;
 float reveal=smoothstep(.205,.78,down+.16*angle+.09*(c-.5))*(.53+.47*smoothstep(.08,.68,angle));
 vec2 dUV=clamp(uv+distort*.44,.001,.999);vec3 city=texture2D(deep,dUV).rgb;
 vec3 drowned=pow(max(vec3(.0),city),vec3(.61))*vec3(.78,.94,1.)+vec3(.009,.044,.055)*(.5+c+a);
 // Boost amber light, without lifting the black level in the shaft.
 float light=smoothstep(.018,.29,max(0.,city.r-.58*city.b));
 vec2 blurStep=vec2(.0035,.006);
 vec3 spill=.25*(texture2D(deep,dUV+blurStep).rgb+texture2D(deep,dUV-blurStep).rgb+texture2D(deep,dUV+vec2(blurStep.x,-blurStep.y)).rgb+texture2D(deep,dUV+vec2(-blurStep.x,blurStep.y)).rgb);
 // Preserve the red lacquer separately from the amber lamp halos.
 float lacquerMask=smoothstep(.008,.042,city.r-city.g)*(1.-smoothstep(.08,.21,city.r));
 drowned+=vec3(.033,.004,.012)*lacquerMask;
 drowned+=vec3(.48,.19,.046)*light+vec3(.245,.114,.028)*smoothstep(.012,.4,spill.r-.64*spill.b);
 float haze=texture2D(noiseMap,x*.29+vec2(.013*t,.008*t)).r;
 drowned+=vec3(.013,.033,.039)*smoothstep(.35,.7,haze)*smoothstep(.4,.85,down);
 float gleam=smoothstep(.26,.52,b+a)*(.25+.75*c);
 // Broken, elongated bands of lamplight. Wind breaks them into small horizontal facets.
 vec2 dir=normalize(eye.xz+vec2(.0001));float rays=0.;
 float flakes=texture2D(noiseMap,x*vec2(.46,3.2)+vec2(.007*t,-.085*t)).r;
 float curl=texture2D(noiseMap,x*vec2(.24,.6)+t*.008).r-.5;
 float ripple=sin(x.y*38.+x.x*1.6+t*2.3+21.*b+16.*a+14.*curl)*.66+.34*sin(x.y*17.-x.x*2.2+9.*a+t*1.54);
 float shard=smoothstep(.49,.71,flakes+.125*ripple+.08*sin(x.y*23.+a*16.-t*1.4));
 for(int i=0;i<19;i++){
  vec2 light=stars[i].xz-cameraPosition.xz;float along=dot(light,dir);float span=along-length(eye.xz);
  float width=abs(dot(light,vec2(-dir.y,dir.x))+.36*a+.46*b+.11*ripple);
  float tail=exp(-abs(span)*3.8/(2.4+.69*abs(along)))*smoothstep(-.9,.18,span)*smoothstep(.1,1.,along);
  rays+=tail*exp(-width*(3.3+1.8*shard))*stars[i].y;}
 pool+=vec3(1.,.62,.265)*rays*(.18+1.75*shard);
 pool+=vec3(.045,.076,.096)*smoothstep(.4,.75,flakes+.085*ripple)*(.37+.78*c);
 drowned=drowned*(.9+.11*c)+vec3(.011,.036,.047)*(.35+c+flow.y*.38);
 vec3 col=mix(pool,drowned+vec3(.057,.093,.096)*gleam,.99*reveal)+vec3(.08,.124,.143)*gleam+vec3(.31,.13,.044)*trail;
 col+=(vec3(.032,.060,.076)+sqrt(reflected)*vec3(.36,.22,.11))*smoothstep(.19,.49,cap.y+.29*wake)*(1.-.71*reveal);
 col+=vec3(.043,.078,.088)*max(0.,wake);col+=reveal*sqrt(reflected)*vec3(.55,.37,.24);gl_FragColor=vec4(col,1.);}`});
 for(let i=0;i<10;i++){const m=mists[i];m.visible=true;m.position.set((i%3-1)*11,.87+i*.13,9-i*5.8);m.scale.set(67+i*8,4.7+i*1.3,1);m.material.fragmentShader=m.material.fragmentShader.replace('.65*fade','.55*fade').replace('.21,.247,.35','.145,.185,.236');}
 for(const {lights,haze,data} of streams){lights.visible=haze.visible=true;data.forEach((s,i)=>{const a=s.phase*.81-2.55,d=26+rand()*70,k=.49+rand()*.85;dummy.position.set(d*sin(a),.24*k,21.8-d*cos(a));dummy.rotation.set(0,a,s.phase);dummy.scale.setScalar(k);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);dummy.scale.setScalar(3.7*k);dummy.updateMatrix();haze.setMatrixAt(i,dummy.matrix)});}
 // Dark red wet silk, bundled on the surface until the last strands lift clear.
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Array(6*12*16*6).fill(0),3));
 cords=new T.LineSegments(g,new T.LineBasicMaterial({color:0x943e29,transparent:true,opacity:.78}));cords.frustumCulled=false;scene.add(cords);
}
function shoreFrame(dt){
 if(live&&!active)shoreTime+=dt;
 if(keys.size)manual=true;
 if(!manual&&!reduced&&live&&!active){tilt=startPitch-.68*ease(3.4,15.8,shoreTime);}
 for(const [i,L] of lamps.entries()){
  const f=L.phase+time*.77,K=L.root,high=L.air?ease(0,6.4,time-L.releasedAt):0;
  K.position.set(L.x+.036*sin(f)+high*.25*sin(.4*f),L.y+.014*sin(f)+(L.air?1.42*L.size:0)+high*(2.36+i*.36+.18*sin(f)),L.z+.033*cos(f));
  K.scale.setScalar(L.size);K.rotation.set(.04*sin(f),i===0?-.28:i===3?.56:i===4?-.49:L.phase,(1-high)*L.angle+.024*sin(f*.83),'YXZ');
  L.thread.visible=i>5||L.air;L.thread.rotation.z=.04*sin(f);L.light.material.opacity=(i<6?.36:.25)+.02*sin(f);L.core.material.opacity=i<6?.33:.25;
 }
 for(let i=0;i<10;i++){const m=mists[i];m.position.x=(i%3-1)*11+sin(time*.19+i)*3;m.rotation.y=yaw;}
}
function rescue(L,t,fly,dest,target){
 const k=ease(.04,1.77,t),root=L.root,flying=L.air||(returning&&L.releasing),start=flying?V(L.x,L.y+(L.air?3.3+mains.indexOf(L)*.36:0),L.z):L.before;
 if(L.air)start.copy(L.before);
 if(returning&&L.releasing&&!L.air)start.y+=1.42*L.size;
 root.position.copy(start);root.position.y+=k*(flying?0:1.33*L.beforeSize);root.position.lerp(dest,fly);
 root.quaternion.copy(flying?new T.Quaternion().setFromEuler(new T.Euler(0,L.phase,0)):L.beforeQ).slerp(new T.Quaternion().setFromEuler(new T.Euler(0,-.55,0)),ease(.02,1.18,t));root.quaternion.slerp(cam.quaternion,fly);root.rotateY(.31*sin(fly*pi));root.scale.setScalar(L.beforeSize*(1-fly)+target*fly);
 L.thread.visible=fly>.1||flying;
}
function shorePass(){
 lamps.forEach(({root,size},i)=>wet.stars.value[i].set(root.position.x,size,root.position.z));wet.angle.value=-pitch;
 const g=cords.geometry.attributes.position;let idx=0;
 for(let i=0;i<6;i++){
 const L=mains[i],K=L.root;wet.centres.value[i].set(L.x,.23*L.size,L.z);wet.lift.value[i]=(L.air?0:L===active?(returning?0:1.4*(1-ease(.86,1.85,phaseTime))):1);
 const start=V(0,L.thread.position.y,0).multiplyScalar(K.scale.x).applyQuaternion(K.quaternion).add(K.position);
 const wetEnd=L.air||L.thread.visible;const lift=L===active?ease(.04,1.77,phaseTime):0;
 for(let j=0;j<12;j++){const a=j*.524,spread=.12*sin(a);for(let k=0;k<16;k++)for(let h=0;h<2;h++){
 const f=(k+h)/16,arm=f*L.size*(1-lift);g.setXYZ(idx++,start.x+arm*(i===0?-.64:.52)+spread*f,start.y<.04?.044:Math.max(.044,start.y-f*L.size*(.66+.04*cos(a)))+.007*sin(f*10+a+time),start.z+arm*(.36+.08*cos(a))+.025*sin(7*f+a+time));}}
 if(wetEnd)for(let j=idx-384;j<idx;j++)g.setXYZ(j,0,-5,0);
 }
 g.needsUpdate=true;
 if((!active||fogAmount.value<.98)&&(dirty||pointer||frame%4===0||keys.size||Math.abs(tilt-pitch)+Math.abs(heading-yaw)>.0004)){R.setRenderTarget(below);R.render(city,cam);R.setRenderTarget(null);}
 const target=active&&phaseTime>1.5?distant:null;wet.size.value.set(target?distant.width:R.domElement.width,target?distant.height:R.domElement.height);
}

let compact=0;
function size(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;compact=clamp((1.25-cam.aspect)/.77,0,1);
 cam.fov=sunk?64+compact*10:72+compact*9;composeEntrance();porch.scale.y=.80+compact*.23;porch.scale.x=cam.aspect*Math.tan(cam.fov*pi/360)/.7265;cam.updateProjectionMatrix();resCap=Math.min(devicePixelRatio,1.5,Math.sqrt(1050000/(w*h)));R.setPixelRatio(resCap);R.setSize(w,h,false);R.getDrawingBufferSize(sz.value);if(sunk)below.setSize(Math.floor(sz.value.x*.85),Math.floor(sz.value.y*.85));redrawCourt=true;layout();distant.setSize(Math.round(sz.value.x*.8),Math.round(sz.value.y*.8));mirror.setSize(Math.round(sz.value.x*.65),Math.round(sz.value.y*.65));dirty=true}
function move(forward,right){if(active)return;if(sunk&&(forward||right))manual=true;x=clamp(x-sin(heading)*forward+cos(heading)*right,-10.9,10.9);z=clamp(z-cos(heading)*forward-sin(heading)*right,-11.6,22.6)}
let resCap=1;
// 房间画质保持固定基准清晰度（与早期版本一致），不再因帧率自动降分辨率。
function adaptRes(){}
function draw(now){if(frameElement?.readingBook&&live){last=now;raf=requestAnimationFrame(draw);return;}const elapsed=clamp((now-last)*.001,0,.3),dt=Math.min(.09,elapsed);last=now;time+=elapsed*(reduced?.1:1);clock.value=time;
 if(!sunk&&frame===15&&live&&time>.93&&!reduced){R.setPixelRatio(Math.max(.62,R.getPixelRatio()*.72));resCap=R.getPixelRatio();R.getDrawingBufferSize(sz.value);mirror.setSize(Math.round(sz.value.x*.53),Math.round(sz.value.y*.53));dirty=true}adaptRes(now);
 const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b));if(sunk&&dir('pagedown','pageup')){manual=true;tilt=clamp(tilt-dir('pagedown','pageup')*dt*.8,-1.555,.84)}if(sunk)wade(dir('w','s')+dir('arrowup','arrowdown'),dir('d','a'),dt);else move((dir('w','s')+dir('arrowup','arrowdown'))*dt*3.65,dir('d','a')*dt*3.65);heading+=dir('arrowleft','arrowright')*dt*1.22;
 yaw+=(heading-yaw)*(1-Math.exp(-dt*11));pitch+=(tilt-pitch)*(1-Math.exp(-dt*11));cam.position.set(x,1.83+(sunk&&!reduced?heave:0),z);cam.rotation.set(pitch,yaw,0,'YXZ');
 if(sunk)shoreFrame(elapsed);else{for(const L of lamps){const a=time*L.speed,t=time*.62+L.phase;L.root.position.set(L.x*cos(a)-L.z*sin(a)+.085*sin(t*.48),L.y+.085*sin(t),L.z*cos(a)+L.x*sin(a));L.root.rotation.y=(L===lamps[0]?-.64:L.phase)+.1*sin(t*.42)+a;L.thread.rotation.z=.081*sin(t*1.24);L.light.material.opacity=.43+.022*sin(time*1.7+L.phase)}
 rise(time);const fish=lamps[3].root;fish.position.copy(fishHome);fish.position.x+=.48*fishSize*sin(time*.26);fish.position.y+=.14*sin(time*.66);fish.position.z+=.26*sin(time*.29);fish.scale.setScalar(fishSize);fish.rotation.y=.28*sin(time*.8);lamps[4].root.rotation.y=-.18+.18*sin(time*.57);
 for(const [i,m] of mists.entries()){
  m.rotation.y=yaw;
  const home=m.userData.home??(m.userData.home=m.position.clone());
  m.position.x=home.x+1.65*sin(time*.26+i*2.4);m.position.y=home.y+(home.y<2?.13:.56)*sin(time*.36+i);
 }
 }ritual(elapsed);if(sunk)shorePass();
 if(!sunk&&(!active||fogAmount.value<.97)&&(dirty||frame%3===0||pointer||keys.size||Math.abs(pitch-tilt)+Math.abs(yaw-heading)>.002)){reflecting.value=1;floor.visible=false;reflect.copy(cam);reflect.position.y=2*floor.position.y-cam.position.y;reflect.rotation.set(-pitch,yaw,0,'YXZ');R.setRenderTarget(mirror);R.render(scene,reflect);R.setRenderTarget(null);reflecting.value=0;floor.visible=true;dirty=false}
 if(active&&(!sunk||phaseTime>1.5)){
  if(!sunk||phaseTime>1.5)stage.add(active.root);if(redrawCourt||fogAmount.value<.99||frame%12===0){R.setRenderTarget(distant);R.render(scene,cam);R.setRenderTarget(null);redrawCourt=false;}R.autoClear=false;R.clearDepth();R.render(mistScene,cam);R.clearDepth();R.render(stage,cam);R.autoClear=true;scene.add(active.root);
 }else R.render(scene,cam);frame++;
 if(live)raf=requestAnimationFrame(draw)}
canvas.onpointerdown=e=>{if(!active&&e.isPrimary&&e.button===0){canvas.setPointerCapture(e.pointerId);pointer=[e.clientX,e.clientY,heading,tilt]}};
canvas.onpointermove=e=>{if(pointer&&e.isPrimary&&Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>=7){manual=true;heading=pointer[2]+(e.clientX-pointer[0])*3.25/innerWidth;tilt=clamp(pointer[3]+(e.clientY-pointer[1])*2.33/innerHeight,sunk?-1.555:-1.24,sunk?.84:1.568)}};
canvas.onpointercancel=()=>pointer=null;
canvas.onpointerup=e=>{if(!e.isPrimary)return;const p=pointer;pointer=null;if(p&&Math.hypot(e.clientX-p[0],e.clientY-p[1])<7)pick(e)};canvas.onwheel=e=>{e.preventDefault();if(sunk&&!active){manual=true;tilt=clamp(tilt-e.deltaY*.0012,-1.555,.84)}else move(clamp(-e.deltaY*.012,-2.3,2.3),0);dirty=true};canvas.ondblclick=()=>{if(sunk&&!active)autoStep=.83;else move(2.2,0);dirty=true};
function leave(){live=false;cancelAnimationFrame(raf);host.leavePond(false)}
host.pause=()=>{live=false;cancelAnimationFrame(raf)};
window.onkeydown=e=>{if(active){if(e.key==='Escape'||e.key==='Backspace'){e.preventDefault();dismiss()}return}
if(e.code==='KeyE'&&!e.repeat){pick({clientX:innerWidth/2,clientY:innerHeight/2},true);return}if(/^[123456]$/.test(e.key)){summon(mains[+e.key-1]);return}if(e.key==='Escape'||e.key==='Backspace'){e.preventDefault();leave();return}if(e.key==='r'){stopWade();for(const k of steps)k.z=-10;dirty=true;manual=true;heading=0;tilt=startPitch;x=0;z=21.8}keys.add(e.key.toLowerCase())};window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>{stopWade();keys.clear();pointer=null};
$('back').onclick=()=>active?dismiss():leave();$('sound').onclick=()=>$('sound').setAttribute('aria-pressed',String(GardenAudio.toggle()));
window.onresize=()=>{size();if(!live)draw(performance.now())};size();canvas.classList.add('show');canvas.dataset.view=sunk?'drowned':'lantern';draw(performance.now());
host.edition=sunk?2:1;host.still=()=>{keys.clear();pointer=null;stopWade()};host.startLake=()=>{if(live)return;size();pointer=null;keys.clear();if(host.__gardenStarted){GardenAudio.setScene('lantern');$('back').hidden=$('sound').hidden=false;$('sound').setAttribute('aria-pressed',String(GardenAudio.isEnabled()));last=performance.now();live=true;raf=requestAnimationFrame(draw);return}host.__gardenStarted=true;if(!preview){parent[entryKey]=visits+1;try{parent.localStorage.setItem(entryKey,String(visits+1))}catch{}}live=true;GardenAudio.setScene('lantern');$('back').hidden=$('sound').hidden=false;$('sound').setAttribute('aria-pressed',String(GardenAudio.isEnabled()));last=performance.now();raf=requestAnimationFrame(draw)};host.pondReady();
}catch(e){console.error(e.stack||e);host?.leavePond(true)}
})();

