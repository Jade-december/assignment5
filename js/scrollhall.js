/* 外部资源预加载：贴图和网格按原始字节导出，解码结果与内嵌 base64 完全等价 */
const __nativeAtob = atob;
const __BIN_CACHE = Object.create(null);
const __BIN_URLS = ['assets/meshes/scrollhall_mesh_01.bin','assets/meshes/scrollhall_mesh_02.bin','assets/meshes/scrollhall_mesh_03.bin','assets/meshes/scrollhall_mesh_04.bin'];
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
// 风入长卷 · metres, Y up
(async()=>{
await __ASSET_READY;
'use strict';
const T=THREE, $=id=>document.getElementById(id),canvas=$('view'),host=frameElement;
try{
const R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.045,190),reflect=cam.clone();
const pi=Math.PI,tau=2*pi,{sin,cos}=Math,V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let seed=887;const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
scene.background=C(0x32374e);scene.fog=new T.FogExp2(0x171e31,.024);
function mesh(g,m,parent=scene,x=0,y=0,z=0){const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opts});
function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const cloud=paint(512,512,(c,w,h)=>{c.fillStyle='#777';c.fillRect(0,0,w,h);for(let n=4;n<=512;n*=2){const tile=document.createElement('canvas');tile.width=tile.height=n;const ctx=tile.getContext('2d');const img=ctx.createImageData(n,n),d=img.data;for(let i=0;i<n*n;i++){const v=Math.round(rand()*255);d[4*i]=v;d[4*i+1]=v;d[4*i+2]=v;d[4*i+3]=255}ctx.putImageData(img,0,0);c.globalAlpha=.9*Math.pow(4/n,.47);c.drawImage(tile,0,0,w,h)}});cloud.colorSpace=T.NoColorSpace;
const halo=paint(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(const [t,a] of [[0,1],[.13,.65],[.31,.29],[.56,.09],[1,0]])g.addColorStop(t,`rgba(255,255,255,${a})`);c.fillStyle=g;c.fillRect(0,0,128,128)});
function glow(parent,x,y,z,size,color,strength){const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,transparent:true,opacity:strength,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);return s}
const unit=new T.BoxGeometry(),quad=new T.PlaneGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),ball=new T.SphereGeometry(1,12,8),ring=new T.TorusGeometry(1,.038,5,24);
// Group static pieces into a single GPU draw per surface family.
function batch(parent=scene){const sets=new Map();return {put(g,color,x,y,z,a,b,d,rx=0,ry=0,rz=0,tex=null){let arr=sets.get(tex);if(!arr)sets.set(tex,arr=[]);arr.push([g,C(color),new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(a,b,d))])},end(){for(const [map,arr] of sets){let p=[],c=[],uv=[],idx=[],v=V();for(let [g,col,m] of arr){let start=p.length/3;const pos=g.attributes.position;for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m);p.push(v.x,v.y,v.z);let k=.78+.2*g.attributes.normal.getY(i)+.1*g.attributes.normal.getX(i);c.push(col.r*k,col.g*k,col.b*k);uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}if(g.index)for(const j of g.index.array)idx.push(j+start);else for(let j=0;j<pos.count;j++)idx.push(j+start)}const geo=new T.BufferGeometry();for(const [name,ar,n] of [['position',p,3],['color',c,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(ar,n));geo.setIndex(idx);mesh(geo,basic(0xffffff,{map,vertexColors:true}),parent)}sets.clear()}}}
scene.background=C(0x305562);scene.fog=new T.FogExp2(0x18323b,.029);
const clock={value:0},B=batch(),P=B.put,box=(...a)=>P(unit,...a),wood=0x20171a,ebony=0x100f14,gilt=0x805539;
const lattice=paint(256,512,c=>{c.fillStyle='#b3ebf3';c.fillRect(0,0,256,512);c.strokeStyle='#0f191d';for(let x=0;x<256;x+=32)for(let y=0;y<512;y+=128){c.lineWidth=6;c.strokeRect(x,y,32,128);c.lineWidth=3;c.strokeRect(x+6,y+10,20,108);c.strokeRect(x+6,y+32,20,64)}});
// Open galleries: dark timber, high clerestory windows and interlocking brackets.
for(let i=0;i<17;i++){
 const z=17-5*i;for(const k of [-1,1])for(let tier=0;tier<3;tier++)box(wood,k*17.84,24.5+4.8*tier,z-2.5,.24,.22,5.01);for(let y of [27,37.8]){
  box(wood,0,y,z,43,.48,.45);box(0x563225,0,y-.25,z,43,.045,.5);
  for(let x of (y<30?[-18,18]:[-18,-12,-6,0,6,12,18]))box(wood,x,y+.35,z,.33,.36,5.1);
 }
 for(const k of [-1,1]){
  let x=k*17.7;P(cyl,0x301c1c,x,18.9,z,.38,37.8,.38);
  for(let [h,r,d,col] of [[.3,.48,.6,0x292327],[.64,.4,.1,gilt],[.8,.33,.22,wood]])P(cyl,col,x,h,z,r,d,r);
  for(let y of [5.4,10.8,16.2,21.6,27,32.4,37.8]){
   for(let j=0;j<4;j++)box(j%2?wood:0x493028,x,y-1+j*.22,z,.82+.45*j,.19,.75+.44*j);
   for(let a of [-1,1])box(wood,x+a*.89,y-.88,z,2.2,.17,.21,0,0,.68*a);
   box(ebony,k*20,y-2.7,z, .24,5.4,5.1);box(wood,k*18.55,y,z,3.4,.36,5.05);
   for(let h of [.22,.9,1.1])box(0x402626,k*16.96,y+h,z,.11,.095,5.04);
   for(let j=-7;j<=7;j++){box(wood,k*16.96,y+.55,z+j*.333,.086,.79,.06);box(0x46291e,k*16.96,y+.55,z+j*.333,.089,.23,.23,pi/4)}
   let bright=y>15&&(k>0?i%3!==0:(i%4===1&&y>25));P(quad,bright?0xd6ffff:y>6?0x38616e:0x292024,k*19.82,y-2.6,z,3.65,3.86,1,0,k*pi/2,0,lattice);
   if(bright)glow(scene,k*19.22,y-2.8,z,12,0x82e6ff,.63);
  }
 }
}
box(ebony,0,38.4,-23,42,.28,89);box(wood,0,19,19,42,39,.4);
const flames=[],brass=0x482e23;
// Shared bronze fittings, turned in Blender. No hardware on the lower paper edge.
const fittings=["__BIN_FILE__:assets/meshes/scrollhall_mesh_01.bin", "__BIN_FILE__:assets/meshes/scrollhall_mesh_02.bin", "__BIN_FILE__:assets/meshes/scrollhall_mesh_03.bin", "__BIN_FILE__:assets/meshes/scrollhall_mesh_04.bin"],placements=fittings.map(()=>[]),drape=[[0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, -0.0], [0.0, -0.0], [0.0, 0.0], [0.0, -0.0], [0.0, -0.0], [0.0, -0.0], [0.0, -0.0], [0.0, -0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, -0.0], [0.00149, 0.00012], [0.00068, 0.0006], [0.00029, 0.00029], [0.00016, -0.00012], [0.00033, -0.00012], [0.00068, 0.0001], [0.00068, -4e-05], [0.00049, -0.0006], [0.00045, -0.00104], [0.00043, -0.00083], [0.00036, -0.00016], [0.00026, 0.00029], [0.00016, 0.00022], [9e-05, 3e-05], [0.0001, 0.00025], [0.00019, 0.00073], [0.0004, 0.00081], [0.0008, 0.00013], [0.00157, -0.001], [0.00613, 0.00035], [0.00293, 0.00247], [0.00133, 0.00133], [0.00076, -0.00045], [0.00139, -0.00062], [0.0026, 0.00025], [0.00239, -9e-05], [0.0017, -0.00224], [0.00168, -0.00409], [0.00176, -0.00343], [0.00161, -0.00079], [0.00125, 0.00118], [0.00082, 0.00103], [0.00047, 0.00022], [0.00036, 0.00087], [0.00061, 0.00275], [0.00138, 0.00326], [0.00299, 0.00066], [0.00617, -0.00388], [0.01409, 0.00051], [0.00705, 0.0057], [0.00347, 0.00338], [0.0021, -0.0009], [0.00345, -0.00169], [0.00565, 0.00025], [0.0046, -0.00011], [0.00319, -0.00467], [0.00345, -0.00904], [0.00391, -0.00797], [0.00386, -0.00212], [0.00326, 0.00267], [0.00233, 0.00268], [0.00141, 0.00072], [0.00091, 0.00176], [0.00118, 0.00581], [0.0027, 0.00728], [0.00625, 0.00183], [0.01351, -0.00847], [0.02536, 0.00038], [0.01326, 0.01033], [0.00705, 0.00668], [0.00465, -0.00135], [0.00696, -0.0035], [0.00981, -0.00015], [0.00693, -0.00011], [0.00456, -0.00764], [0.00537, -0.01571], [0.00661, -0.01458], [0.00704, -0.0044], [0.00642, 0.00471], [0.00499, 0.00539], [0.00328, 0.00172], [0.00202, 0.00282], [0.002, 0.00966], [0.00422, 0.01281], [0.01027, 0.00383], [0.02323, -0.01452], [0.03974, -0.0003], [0.02157, 0.01635], [0.01237, 0.01147], [0.00895, -0.00161], [0.01254, -0.00617], [0.01521, -0.00121], [0.0092, -0.00014], [0.00554, -0.01094], [0.00705, -0.02389], [0.00946, -0.02333], [0.01087, -0.00791], [0.0107, 0.00721], [0.00901, 0.00934], [0.00646, 0.00348], [0.00411, 0.00401], [0.00336, 0.01405], [0.00603, 0.01968], [0.01488, 0.00681], [0.03495, -0.0218], [0.0568, -0.0018], [0.0318, 0.02369], [0.01954, 0.01799], [0.01554, -0.00147], [0.02083, -0.00978], [0.02209, -0.00319], [0.01144, -0.00031], [0.00606, -0.01438], [0.00819, -0.03336], [0.01199, -0.03426], [0.01491, -0.01289], [0.01583, 0.01002], [0.01441, 0.01471], [0.01122, 0.00622], [0.00763, 0.00535], [0.00574, 0.01872], [0.00843, 0.02773], [0.02012, 0.0109], [0.04844, -0.03004], [0.076, -0.00438], [0.04353, 0.03225], [0.02848, 0.02642], [0.0248, -0.00068], [0.0324, -0.01434], [0.03073, -0.00637], [0.01399, -0.00077], [0.0063, -0.01778], [0.00863, -0.04383], [0.01377, -0.04734], [0.01861, -0.0196], [0.02132, 0.01295], [0.02094, 0.02161], [0.01766, 0.01025], [0.01298, 0.00692], [0.00966, 0.02346], [0.01191, 0.03674], [0.02626, 0.01617], [0.06364, -0.03896], [0.09675, -0.00832], [0.05616, 0.04186], [0.03885, 0.03693], [0.03694, 0.00103], [0.04763, -0.01984], [0.04141, -0.01099], [0.01737, -0.00173], [0.00672, -0.02104], [0.00849, -0.05504], [0.01454, -0.06251], [0.02142, -0.02828], [0.02657, 0.01577], [0.02813, 0.03011], [0.02563, 0.01582], [0.02037, 0.00881], [0.01565, 0.02805], [0.01711, 0.04643], [0.03381, 0.02265], [0.08076, -0.04828], [0.11852, -0.0139], [0.06898, 0.05231], [0.05009, 0.04964], [0.05188, 0.00396], [0.06657, -0.0262], [0.05431, -0.01731], [0.02222, -0.00342], [0.00798, -0.02407], [0.00816, -0.06668], [0.01429, -0.07963], [0.02292, -0.03913], [0.03088, 0.0182], [0.0353, 0.04024], [0.03468, 0.02324], [0.02976, 0.01121], [0.02408, 0.03232], [0.02468, 0.05654], [0.04346, 0.03032], [0.1003, -0.05775], [0.141, -0.02135], [0.08132, 0.06335], [0.06154, 0.06463], [0.06927, 0.00841], [0.08885, -0.03329], [0.06938, -0.02554], [0.02919, -0.00612], [0.01093, -0.02685], [0.00833, -0.07846], [0.0133, -0.09854], [0.02292, -0.05233], [0.03365, 0.01995], [0.04163, 0.05198], [0.0441, 0.03278], [0.04079, 0.01433], [0.03508, 0.03615], [0.03518, 0.06675], [0.05603, 0.03909], [0.123, -0.06711]];
function fit(i,x,y,z,rot=0,rz=0){placements[i].push(new T.Matrix4().makeRotationFromEuler(new T.Euler(0,rot,rz,'YXZ')).setPosition(x,y,z))}
function bronze(i,parent){
 const bytes=Uint8Array.from(__assetAtob(fittings[i]),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer),N=v.getUint32(0,true),g=new T.BufferGeometry(),pos=new parentWindow.Float32Array(3*N),col=new parentWindow.Uint8Array(3*N);
 for(let j=0;j<N;j++)for(let k=0;k<3;k++){pos[j*3+k]=v.getInt16(4+j*10+2*k,true)/16000;col[j*3+k]=bytes[10+j*10+k]}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('tint',new T.BufferAttribute(col,3,true));g.setIndex(new T.BufferAttribute(new parentWindow.Uint16Array(bytes.buffer,4+10*N),1));g.computeVertexNormals();
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`attribute vec3 tint;varying vec3 N,p,C,v;void main(){v=position;C=tint;N=mat3(instanceMatrix)*normal;p=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 N,p,C,v;uniform sampler2D n;uniform float t,heat;void main(){vec3 e=normalize(cameraPosition-p),a=normalize(N);if(dot(a,e)<0.)a=-a;
 float patina=texture2D(n,(v.xy+.34*v.z)*4.).r;float spec=pow(max(0.,dot(a,normalize(e+vec3(.46,.75,.32)))),17.);float glow=1./(1.+dot(v.xz,v.xz)*30.);
 vec3 c=C*(.35+.34*max(a.y,0.)+.28*(patina-.5))+spec*vec3(.24,.193,.13)+vec3(.063,.132,.136)*smoothstep(.54,.82,patina);
 c+=C*vec3(.45,.265,.126)*smoothstep(1.,1.9,p.y)*(.85+.15*sin(t*5.+p.z));c+=vec3(.108,.193,.22)*pow(1.-abs(dot(a,e)),3.);
 c+=vec3(.25,.02,.13)*heat;gl_FragColor=vec4(mix(c,vec3(.089,.19,.22),1.-exp(-.00076*dot(cameraPosition-p,cameraPosition-p))),1.);}`});
 const obj=new T.InstancedMesh(g,mat,placements[i].length);placements[i].forEach((m,j)=>obj.setMatrixAt(j,m));parent.add(obj);
}
const parentWindow=window.parent;
const fireDrop=new T.SphereGeometry(1,12,14);{const p=fireDrop.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1.-y*.69)+y*y*.29);p.setZ(i,p.getZ(i)*(1.-y*.69))}}
const wickMat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying float h,rim;void main(){h=position.y;vec4 v=modelViewMatrix*vec4(position,1.);rim=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`,fragmentShader:`varying float h,rim;void main(){float core=smoothstep(.12,.88,rim)*(1.-smoothstep(-.39,.94,h));vec3 col=mix(vec3(1.,.413,.082),vec3(1.,.97,.73),core);col=mix(col,vec3(.46,.32,.57),.76*(1.-smoothstep(-1.,-.66,h)));gl_FragColor=vec4(col,(.32+.68*smoothstep(.0,.56,rim))*(1.-.81*smoothstep(.16,1.,h)));}`});
function candle(x,y,z){
 fit(0,x,y,z);
 const o=mesh(fireDrop,wickMat,scene,x,y+.407,z);o.scale.set(.043,.107,.043);
 const g=glow(scene,x,y+.406,z,1.38,0xff923e,.79);g.material.depthTest=true;g.material.fog=false;g.renderOrder=6;flames.push({o,g,x,z});
}
for(let [x,z,h] of [[-2.48,8.65,2.36],[4.35,9,3.18],[4.85,4,1.94],[-4.9,-.5,2.7],[1.8,-5.5,2.5],[-2,-15,2.1],[5,-22,2.4],[-6,4,1.9],[6,-5,3],[-6,-20,3],[-12,5,2.4],[11,-5,2.8],[-9,-14,2.3],[9,-20,2.6],[-4,-30,2.4],[5,-35,2.7]]){
 fit(1,x,0,z);fit(2,x,h,z);P(cyl,brass,x,(h-.2)*.5,z,.054,h-.2,.054);
 for(let dy of [.51,.546,h-.704,h-.746])P(cyl,0x976437,x,dy,z,.069,.016,.069);
 for(let j=0;j<4;j++){let a=j*pi/2+.49;candle(x+.45*sin(a),h-.415,z+.45*cos(a))}candle(x,h,z);
}
B.end();
const path={value:0},gust={value:0};const uniforms={path,gust,t:clock,n:{value:cloud}};
const worldVS=`varying vec3 p;varying vec2 st;void main(){st=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const air=`uniform float heat;varying vec3 p;varying vec2 st;uniform sampler2D n;uniform float t;
uniform float path,gust;float shaft(vec3 q){float r=q.x-.77*q.y+.26*q.z+1.7+.64*sin(path*4.)+.17*sin(t*.6);return exp(-.13*r*r)*(.57+.43*sin(r*4.+q.z*.21));}
vec3 fog(vec3 c){float d=length(cameraPosition-p);float h=texture2D(n,p.xz*.042+vec2(t*.011,0.)).r;return mix(c,vec3(.104,.226,.256)*(.64+h*.67),1.-exp(-d*d*.00075));}`;
const hems=Array.from({length:6},()=>new T.Vector4());uniforms.hems={value:hems};
mesh(new T.PlaneGeometry(42,90),new T.ShaderMaterial({uniforms,vertexShader:worldVS,fragmentShader:air+`uniform vec4 hems[6];void main(){vec2 q=p.xz*vec2(1.15,.52);q.y+=floor(q.x)*.457;vec2 f=min(fract(q),1.-fract(q));float seam=smoothstep(.002,.013,min(f.x,f.y*5.));float grain=texture2D(n,q*vec2(.39,.083)).r;
 float veins=texture2D(n,vec2(q.x*2.1+.037*sin(q.y*7.),q.y*.69)).r;
 grain+=.31*(veins-.5)+.028*cos(q.x*111.+veins*13.);float gloss=pow(grain+.49,2.)*(.32+texture2D(n,p.zx*vec2(2.2,.44)).r);
 float light=shaft(p)+.075*pow(.5+.5*sin(p.x*3.+p.z*.62),8.);vec3 col=vec3(.045,.044,.05)*(.52+grain)+vec3(.18,.32,.39)*light*gloss;col+=vec3(.26,.113,.047)*gloss*(exp(-.7*abs(p.x+3.4)-.27*abs(p.z-10.))+exp(-.7*abs(p.x-3.9)-.25*abs(p.z-9.)));for(int i=0;i<5;i++){
 vec2 at=i==0?vec2(-2.48,8.65):i==1?vec2(4.35,9.):i==2?vec2(4.85,4.):i==3?vec2(-4.9,-.5):vec2(1.8,-5.5);
 vec2 d=p.xz-at;col+=vec3(.148,.066,.021)*exp(-1.3*length(d*vec2(1.,.54)))*gloss;col*=.29+.71*smoothstep(.29,.55,length(d));}
 for(int j=0;j<6;j++){
 vec4 hem=hems[j];vec2 delta=p.xz-hem.xy;vec2 axis=hem.zw;
 vec2 d=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
 col*=.25+.75*smoothstep(.35,1.23,length(d*vec2(1.,2.1)));}
 gl_FragColor=vec4(fog((col+heat*gloss*vec3(.39,.067,.26)*(.56+.44*sin(p.x*1.6+t*2.)))*(.36+.64*seam)),1.);}`}),scene,0,0,-23).rotation.x=-pi/2;


// Silk and paper: vertical ink columns with a small cinnabar seal, no portfolio imagery.
const poems=['春江潮水连海平海上明月共潮生滟滟随波千万里何处春江无月明江流宛转绕芳甸月照花林皆似霰空里流霜不觉飞汀上白沙看不见江天一色无纤尘皎皎空中孤月轮江畔何人初见月江月何年初照人人生代代无穷已江月年年望相似不知江月待何人但见长江送流水白云一片去悠悠青枫浦上不胜愁谁家今夜扁舟子何处相思明月楼可怜楼上月徘徊应照离人妆镜台','原来姹紫嫣红开遍似这般都付与断井颓垣良辰美景奈何天赏心乐事谁家院朝飞暮卷云霞翠轩雨丝风片烟波画船锦屏人忒看的这韶光贱遍青山啼红了杜鹃那荼蘼外烟丝醉软那牡丹虽好他春归怎占得先闲凝眄生生燕语明如剪听呖呖莺声溜的圆','梦中往事随风去一卷清光落砚池花影隔帘深不见何人月下寄相思小楼一夜听春雨深巷明朝卖杏花月落乌啼霜满天江枫渔火对愁眠姑苏城外寒山寺夜半钟声到客船疏影横斜水清浅暗香浮动月黄昏'];
const silk=poems.map((text,j)=>paint(512,2048,c=>{
 c.fillStyle='#e8dec8';c.fillRect(0,0,512,2048);c.fillStyle='#736044';for(let x of [8,18,491,501])c.fillRect(x,0,2,2048);
 let k=0;for(let col=0;col<6;col++)for(let row=0;row<28;row++){
  c.save();c.translate(408-col*69+rand()*6,93+row*68);c.rotate((rand()-.5)*.14);c.font=`${52+rand()*13}px STXingkai,华文行楷,KaiTi,STKaiti,serif`;c.fillStyle=`rgba(27,24,21,${.65+rand()*.35})`;c.fillText(text[k++%text.length],0,0);c.restore();
 }c.fillStyle='#922e22';c.fillRect(54,1950,67,65);c.font='28px KaiTi,serif';c.fillStyle='#dcc4a9';c.fillText('惊游',58,1977);c.fillText('梦园',58,2006);
 for(let i=0;i<48000;i++){c.fillStyle=rand()>.5?'#fff9eb23':'#3424161f';c.fillRect(rand()*512,rand()*2048,1+rand()*2,rand()*8)}
}));
// Long fibres and scattered short pulp inclusions. Isolated RNG keeps the existing room layout.
const mulberry=paint(768,768,c=>{
 let seed=847;function rand(){return ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
 c.fillStyle='#818181';c.fillRect(0,0,768,768);
 for(let i=0;i<52000;i++){const x=rand()*768,y=rand()*768,l=2+rand()**4*28,a=rand()*6.28;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.46*cos(a)+1,y+l*.46*sin(a),x+l*cos(a),y+l*sin(a));c.strokeStyle=rand()<.49?'#fdfdfd56':'#15151545';c.lineWidth=.33+rand()*.89;c.stroke()}
});mulberry.colorSpace=T.NoColorSpace;uniforms.fibre={value:mulberry};
const burn={value:-1},scar={value:0},heat={value:0};Object.assign(uniforms,{burn,scar,heat});
const paper=silk.map(tex=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,ink:{value:tex}},vertexShader:`attribute vec4 pageData;attribute float onset;varying float atFire;varying vec4 leaf;`+worldVS.replace('st=uv;', 'atFire=onset;leaf=pageData;st=uv;'),fragmentShader:air+`varying vec4 leaf;varying float atFire;uniform float burn,scar;uniform sampler2D ink,fibre;
#ifdef INSCRIBED
uniform sampler2D letters;
uniform float chapter,repeatCount,lengthM,nearby;
#endif
void main(){
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));float fleck=texture2D(n,st*vec2(3.,14.)).r;
 vec3 dye=texture2D(ink,st).rgb;float dust=texture2D(n,st*vec2(.57,2.7)).r;
 float light=.18+.32*abs(dot(normal,normalize(vec3(.72,.67,-.36))))+.81*shaft(p)+.21*sin(p.z*1.35+.4*p.y);
 float warm=exp(-.49*distance(p,vec3(-2.48,2.4,8.65)))+exp(-.45*distance(p,vec3(4.35,3.,9.)))+exp(-.52*distance(p,vec3(4.85,2.,4.)));
 vec3 shade=vec3(.43,.62,.71)*max(.19,light)+vec3(.63,.30,.11)*warm;
 float pale=smoothstep(2.28,2.98,path-.011*p.z+.14*(dust-.5));
 vec3 pulp=vec3(.808,.731,.577)*(.95+.10*fleck);
 dye=mix(dye,pulp,pale*.996);
 #ifdef INSCRIBED
 float height=st.y*lengthM/repeatCount;
 float moment=mix(-.76,.06,nearby);
 vec2 coord=vec2(st.x,height/4.6);
 float wet=texture2D(n,coord*vec2(.46,.95)+vec2(.008*t,.0)).r;
 float region=smoothstep(.03,.21,coord.y)*(1.-smoothstep(.73,1.,coord.y));
 float arrival=moment+.36+.19*(coord.y-.5)+.19*(wet-.5)-.052*(coord.x-.5);
 float wash=smoothstep(-.29,.02,arrival);
 float written=smoothstep(.018,.285,arrival); if(chapter<1.5){float first=.34+.08*sin(t*1.4);wash=max(wash,first);written=max(written,first);}
 float fade=chapter<2.5?1.-smoothstep(.0,.95,path-chapter):1.;
 float beam=region*fade*wash;
 vec3 mark=texture2D(letters,clamp(coord,.001,.999)).rgb;
 float inked=1.-mark.g;
 vec3 pigment=mix(vec3(.005,.006,.009),vec3(.48,.027,.009),smoothstep(.09,.27,mark.r-mark.g));
 float spread=texture2D(letters,clamp(coord+.005*vec2(wet-.5,dust-.5),.001,.999)).g;
 dye=mix(dye,pulp,beam*.96);
 dye=mix(dye,pigment,clamp(max(inked,(1.-spread)*(1.-written))*written*fade,0.,1.));
 float ray=exp(-.32*pow(abs(height-1.96+.55*(coord.x-.5)+.16*sin(t*.6)),2.));
 shade=mix(shade,vec3(.83,.92,.91)*(.50+.33*ray)+vec3(.21,.087,.01)*warm,beam*.93);
 #endif
 // Woven damask guards, two fine gilt rules and translucent handmade paper.
 vec2 loom=st*vec2(1.,4.);float fibreTone=texture2D(fibre,loom*1.87+leaf.z).r-.5;
 float border=min(st.x,1.-st.x);float deckle=texture2D(n,loom*vec2(2.,10.)+leaf.z).r;
 if(border<.0027*(.35+deckle))discard;
 float edgeW=.042+.0015*(dust-.5);float line=1.-smoothstep(.0007,.0027,abs(border-edgeW-.005));
 float motif=abs(sin(loom.y*88.)+cos(border*161.));float damask=1.-smoothstep(.06,.29,motif);
 float weft=sin(loom.y*477.)*max(0.,1.-fwidth(loom.y)*115.);
 vec3 band=mix(vec3(.208,.24,.246),vec3(.351,.216,.159),.5+.46*cos(leaf.z));
 band+=vec3(.185,.15,.088)*(damask+.22*weft)+.25*fibreTone;
 band=mix(band,vec3(.78,.57,.28),1.-smoothstep(.001,.003,abs(border-.009)));
 dye=mix(band,dye,smoothstep(edgeW-.0015,edgeW+.0015,border));dye=mix(dye,vec3(.61,.407,.224),line*.88);
 dye*=1.+.66*fibreTone+.074*(deckle-.5);
 float tiltRim=pow(1.-abs(dot(normal,normalize(cameraPosition-p))),3.);
 shade+=vec3(.049,.088,.097)*tiltRim+vec3(.14,.057,.016)*exp(-.7*distance(p,vec3(1.8,2.72,-5.5)));
 shade*=.70+.30*smoothstep(.013,.36,p.y);
 vec3 color=(.055+dye)*shade*(.56+.5*dust+.32*fleck); vec3 base=fog(color);
 if(scar>.5||burn>=0.){
  float u=st.x,v=leaf.y,key=leaf.z;
  vec2 q=vec2(u,v*10.)+vec2(key,key*.37);
  float broad=texture2D(n,q*.36,3.5).r-.5;
  float detail=texture2D(n,q*1.9,2.6).r-.5;
  float rough=broad*.8+detail*.16+.033*sin(u*9.+v*43.+key);
  float edge=min(u,1.-u);
  float torn=min(edge+.026-.065*(1.+sin(v*39.+key))+.68*rough-.04*sin(v*24.+key*3.),v*2.-.17*(1.+sin(key))+.74*rough);
  if(leaf.x<.01)torn=min(edge+.013-.048*sin(v*50.+key)+.4*rough,v*2.+.02+rough*.22);
  if(scar>.5){
   float ash=texture2D(fibre,q*1.8).r-.5;
   float flecks=texture2D(n,q*4.6).r-.5;
   float crater=texture2D(n,q*1.73,1.).r;
   float pit=.777-crater+.08*ash;
   #ifdef INSCRIBED
   pit+=.46*region;
   torn=max(torn,region*.22-.975*max(0.,.24-edge)-.042);
   #endif
   torn=min(torn+.012*ash+.016*flecks,pit*1.35);
   if(torn<0.)discard;
   base=mix(vec3(.155,.124,.119)*(1.+ash),base,smoothstep(.012,.092,torn));
   base+=vec3(.18,.132,.079)*exp(-abs(torn-.016)*135.)*(.7+flecks); base*=mix(vec3(.09,.045,.05),vec3(1.),smoothstep(.0,.067,torn));base+=vec3(.09,.026,.008)*exp(-abs(torn-.039)*75.);}
  float age=burn-leaf.x;
  if(scar>.5 && burn>0.){
   float lose=1.3+leaf.x*.78+v*4.15+1.35*u+.43*sin(key+v*16.+u*4.)+rough*2.2-burn;
   if(lose<0.)discard;
   base=mix(vec3(.46,.39,.38)*(.55+fleck),base,smoothstep(0.,.34,lose));
  }else if(age>0.){
   float mainLeaf=1.-step(.01,leaf.x);
   float dist=length(vec2((u-.216)*.65,(v-.063)*7.));
   float d=atFire+rough*.63-age;
   #ifdef INSCRIBED
    float trace=smoothstep(0.,.34,age-1.-dist*1.43+rough)*inked*region*mainLeaf;
    base=mix(base,vec3(1.,.041,.063),trace)+vec3(.09,.008,.028)*trace;
   #endif
   if(d<-.035)discard;
   float charred=smoothstep(.016,.22,d);
   base*=.095+.905*charred;
   base+=vec3(.96,.035,.021)*exp(-abs(d)*29.)*(.65+fleck);
   base+=vec3(.33,.045,.19)*exp(-abs(d)*5.8)*(.52+.48*sin(key+v*65.+t*8.));
   base+=vec3(.13,.016,.066)*heat*(.52+fleck);
  }
 }
 gl_FragColor=vec4(base,1.);

}`}));
const hardwareRoot=new T.Group();scene.add(hardwareRoot);const sheets=[],rods=batch(hardwareRoot);
function pageRow(j){return j<=46?j/48:1-(56-j)/240;}
function sheet(x,y,z,w,len,angle,bow,span=0){
 // Alternate beam and bay lanes, including the full wind envelope and projecting end caps.
 if(!span){angle=clamp(angle,-.36,.36);len=y-.025;}
 const cols=!span&&sheets.length<6?18:6,g=new T.PlaneGeometry(1,1,cols,span?48:56),o=mesh(g,paper[sheets.length%3]);// Preserve square calligraphy as the silk grows longer.
 const uv=g.attributes.uv,repeats=Math.max(1,Math.round((span||len)/(4*w)));
 for(let i=0;i<uv.count;i++)uv.setY(i,(span?uv.getY(i):1-pageRow(Math.floor(i/(cols+1))))*repeats);
 g.boundingSphere=new T.Sphere(V(x,y-len/2,z),Math.hypot(span/2,len/2)+w+2);g.attributes.position.setUsage(T.DynamicDrawUsage);
 const dx=cos(angle),dz=sin(angle),phase=rand()*tau;
 const id=sheets.length,hero=id===5,delay=hero?0:1.15+Math.min(3.6,Math.hypot(x+1.25,z+8)*.125)+phase*.32;
 const meta=new parent.Float32Array(uv.count*4);for(let j=0;j<uv.count;j++)meta.set([delay,uv.getY(j)/repeats,phase,span?1:0],4*j);g.setAttribute('pageData',new T.BufferAttribute(meta,4));
 // Arrival times travel along the fibres from staggered ignition points.
 const times=new parent.Float32Array(uv.count);
 for(let i=0;i<times.length;i++){
  const a=uv.getX(i),b=meta[4*i+1];
  function spread(x0,y0,offset){
   const h=b-y0,r=Math.hypot((a-x0)*(span?1.5:1.14),h*(h>0?5.45:7.25));
   return offset+r+Math.min(r,.52)*(.44*sin(phase*7+a*9+b*23)+.32*sin(b*63-a*5+phase));
  }
  times[i]=Math.min(6.98,hero?spread(.216,.06,2.77)+.32*Math.min(1,Math.abs(b-.06)*17):spread(.48+.3*sin(phase*3),.35+.19*sin(phase*5),2.22),
   spread(.51+.34*sin(phase*4),.71+.13*sin(phase),hero?5.48:3.51+.51*sin(phase*3)),
   spread(.45+.33*sin(phase*8),.12+.05*sin(phase),hero?4.8:3.85+.42*sin(phase*6)));
 }
 g.setAttribute('onset',new T.BufferAttribute(times,1));
 sheets.push({hem:hems[sheets.length],cols,times,delay,o,g,x,y,z,w,len,dx,dz,bow,span,phase});
 if(span){
  for(const k of [-1,1]){
   const X=x+k*span*.5,Z=z+k*span*.5*dz;
   rods.put(cyl,wood,X,y,Z,.055,w+.31,.055,.91);
   rods.put(cyl,brass,X+Math.sign(X)*.29,y,Z,.055,.64,.055,0,0,pi/2)
  }
 }else{for(const k of [-1,1])fit(3,x+k*dx*(w*.5+.102),y,z+k*dz*(w*.5+.102),-angle,-k*pi/2);rods.put(cyl,ebony,x,y,z,.049,w+.24,.049,0,-angle,pi/2);for(const k of [-1,1])rods.put(cyl,gilt,x+k*dx*w*.30,(y+27)/2,z+k*dz*w*.30,.012,27-y,.012)}
}
// The inner path weaves between weighted hanging scrolls, under catenaries spanning the beams.
sheet(-3.7,25.8,12,1.85,25.6,.24,-1.7);
sheet(-5.7,23.5,7,2.15,23.28,.31,-2.35);
sheet(5.9,26.4,7,2.1,26.2,-.35,-2.35);
sheet(3.6,22.4,2,1.85,22.2,.27,2.45);
sheet(-3.8,25,-3,2.18,24.8,-.17,-2.3);
sheet(-1.25,26.36,-8,1.73,25.79,.31,-1.73);
for(let i=0;i<15;i++){
 const z=12-5*i;
 for(let k of [-1,1])for(let j=0;j<6;j++){
  if(j<[3,2,1,1,0][i])continue;
  const y=21.3+rand()*5.23;
  sheet(k*(3.24+j*2.28+rand()*.14),y,z,1.28+.45*rand(),y-.18-rand()**5*6,rand()*.7-.35,k*(.68+rand()*.66));
 }
 if(i>4)sheet(.51*sin(i*2.1),25.43,z,1.67,25.25-rand()*2,.34*sin(i),1.34);
 // Separate swags and hanging scrolls by half a bay.
 const sag=6.4+2.7*rand();
 for(let j=0;j<3;j++)if((i+j)%4!==0)sheet(0,24.5+j*4.8,z-2.5,1.66+rand()*.21,sag,0,0,34.9);
}
rods.end();for(let m=0;m<4;m++)bronze(m,m===3?hardwareRoot:scene);
// One gust crosses the room towards the viewer. Envelope vanishes at the suspension points.
function wind(t,z){return .62*sin(t*1.32-z*.42)+.28*sin(2.03*t-z*.55)+.1*sin(.7*t+z)}
function animatePaper(t){fireGeo.instanceCount=0;
 for(const S of sheets){const {g,x,y,z,w,len,dx,dz,bow,span,phase}=S;
  const age=burn.value-S.delay;S.o.visible=age<8.4;if(!S.o.visible)continue;
  const pos=g.attributes.position,lag=wind(t-.39,z),sway=.16*lag,stretch=.13*lag*lag;
  for(let j=0;j<=(span?48:56);j++){
   const u=span?j/48:pageRow(j),e=sin(pi*u),wave=wind(t-u*.92,z)+.28*sin(7*u+phase-t*1.87);
   let X=x,Y=y,Z=z,wx=dx,wz=dz,wy=0;
   if(span){X+=span*(u-.5);Z+=span*(u-.5)*dz+e*.20*wave;Y-=4*u*(1-u)*len+e*(.26*wave+.17*sin(8*u+phase+t));wx=0;wz=.79;wy=.61+.09*wave*e}
   else{X+=bow*(1-u)*e+.18*wave*e+.11*u*lag;Y-=len*u;Z+=e*(.285*wave+.236*sin(4*u+phase))+u*sway;wz+=e*.10*wave}
   if(!span){const wavefront=Math.exp(-(((z-front-u*3)/5)**2))*gust.value;
    X+=Math.sign(x)*wavefront*(.42+.19*sin(7*u+t))*u;
    Z+=wavefront*.23*sin(9*u-t*2)*e;
    if(S.ch){const quiet=.7*S.o.material.uniforms.nearby.value;X+=(x-X)*quiet;Z+=(z-Z)*quiet;Y+=(y-len*u-Y)*quiet;wz+=(dz-wz)*quiet;}}
   for(let i=0;i<=S.cols;i++){let f=i/S.cols-.5;const idx=j*(S.cols+1)+i,across=i*6/S.cols;
    const burning=!scar.value&&age>1.8?Math.max(0,1-Math.abs(S.times[idx]-age)*2.1):0;
    const curl=(scar.value*.19*Math.pow(2*Math.abs(f),5)*sin(u*21+phase)+burning*.21*sin(across*1.6+phase+u*29))*Math.min(1,8*u);
    const foot=span?0:Math.exp(-81*(1-u)),detail=!span&&j>=46?drape[(j-46)*19+Math.round(i*18/S.cols)]:null;
    const fold=detail ? .675*Math.pow((j-46)/10,2.9)+detail[1]+foot*.034*sin(across+phase+t*.67):0;
    const liftHem=detail?detail[0]+len*(1-u)*(Math.pow((56-j)/10,.64)-1):0;
    const ripple=e*.032*sin(across*1.81+u*21+phase+t*.73)+.013*Math.pow(Math.abs(f*2),4)*sin(u*84+phase+t)*u;
    pos.setXYZ(idx,X+w*f*wx-f*Math.abs(curl)-dz*fold,Y+w*f*wy+Math.abs(curl)*.44+liftHem,Z+w*f*wz+dx*fold+curl+ripple+e*.055*sin(across*.97+u*9+phase+t))}
  }pos.needsUpdate=true;
  if(S.hem){const k=54*(S.cols+1)+S.cols/2;S.hem.set(pos.getX(k),pos.getZ(k),dx*2/w,dz*2/w);if(age>3.6 || (scar.value && S.delay))S.hem.x=1000}
  if(!scar.value&&age>2&&age<7)emit(S,age,pos.array);
 }
 if(fireGeo.instanceCount){roots.needsUpdate=true;shapes.needsUpdate=true;}
 for(const {o,g,x,z} of flames){const a=wind(t,z);o.rotation.x=a*.55;o.rotation.z=.16*sin(t*8+x);g.material.opacity=.69+.12*a+.053*sin(12*t+z);o.scale.y=.109+.018*sin(t*8+x)}
}
for(let i=0;i<13;i++){
 const m=mesh(quad,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms,vertexShader:worldVS,fragmentShader:air+`void main(){float e=sin(st.x*3.14159)*sin(st.y*3.14159);float v=texture2D(n,st*vec2(1.,.64)+p.z*.07+vec2(-t*.017,.005*t)).r;gl_FragColor=vec4(.44,.73,.83,e*e*v*(.137+.64*shaft(p)));}`}),scene,i%2?2:-2,i%3===0?1:14,10-i*4.1);m.scale.set(39,i%3===0?5:34,1);
}
// Broken shafts of window light, drifting dust and candle pools.
for(const z of [-2,-9,-19,4]){
 const light=mesh(quad,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:worldVS,fragmentShader:air+`void main(){float x=st.x-.5;float a=exp(-x*x*13.)*(.58+.29*sin(x*36.)+.12*sin(x*82.));float haze=texture2D(n,st*.63+t*.004).r;gl_FragColor=vec4(.47,.79,.88,.38*haze*a*pow(max(0.,sin(st.y*3.14159)),1.4));}`}),scene,7.4,12,z);light.scale.set(7,36,1);light.rotation.z=-.78;
}
const dust=new T.BufferGeometry();dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1050},()=>[rand()*26-13,rand()*22,13-rand()*34]).flat(),3));const motes=new T.Points(dust,new T.PointsMaterial({size:.022,color:0xffeac1,transparent:true,opacity:.45,depthWrite:false}));scene.add(motes);
const shade=document.createElement('div');shade.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 56% 44%,transparent 24%,rgba(0,6,9,.23) 66%,rgba(0,2,6,.74) 100%)';canvas.after(shade);
// The original silk and rods stay intact. Only the ink density on three existing sheets changes.
const inscriptions=[
 [[.82,3.10,.16,'教育经历'],[.6,2.98,.21,'陈玉瑶'],[.395,3.06,.148,'西北大学新闻传播学院'],[.18,3.12,.134,'二〇二五级网络与新媒体本科']],
 [[.82,3.12,.17,'项目经历'],[.6,2.96,.18,'四站之遥'],[.39,3.04,.155,'于车流处看见她们'],[.18,2.92,.15,'两项团队项目总负责人']],
 [[.84,3.13,.155,'获奖经历'],[.62,3.15,.123,'第十八届全国大学生广告艺术大赛'],[.395,3.08,.135,'短视频广告全国集体二等奖'],[.17,3.1,.122,'创意台词脚本及部分分镜']]
];
const leaves=sheets.slice(3,6);
for(const [i,s] of leaves.entries()){
 const mask=paint(1024,2560,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
  for(const [x,y,size,line] of inscriptions[i]){
   c.fillStyle='#101115';c.font=`${size*w/s.w}px STXingkai,华文行楷,KaiTi,STKaiti,serif`;
   [...line].forEach((char,j)=>{c.save();c.translate(w*x+3*sin(j*4),h*(1-(y-size*j*1.22)/4.6));c.rotate(.035*sin(j*7+i));c.fillText(char,0,0);c.restore()});
  }
  if(i===0){c.fillStyle='#c32718';c.fillRect(182,2080,107,107);c.strokeStyle='#fff';c.lineWidth=4;c.strokeRect(191,2089,89,89);c.fillStyle='#fff';c.font='70px KaiTi,serif';c.fillText('瑶',235,2138)}
 });mask.wrapS=mask.wrapT=T.ClampToEdgeWrapping;
 const m=s.o.material.clone();s.ch=i+1;m.defines={INSCRIBED:1};m.uniforms={...s.o.material.uniforms,nearby:{value:0},chapter:{value:s.ch},lengthM:{value:s.len},repeatCount:{value:s.g.attributes.uv.getY(0)},letters:{value:mask}};s.o.material=m;
}
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Show the upcoming visit while the door opens. Only crossing it commits a visit.
const demo=host.dataset.preview;
const visitKey='garden:scrollhall:entries:v1';
function completedEntries(){
 if(demo==='paper'||demo==='ash')return demo==='ash'?1:0;
 let count=parent[visitKey]||0;
 try{const stored=Number(parent.localStorage.getItem(visitKey));if(Number.isSafeInteger(stored)&&stored>=0)count=Math.max(count,stored)}catch{}
 return count;
}
let enteredHall=false;
scar.value=completedEntries()%2;
function enterHall(){
 if(enteredHall)return;
 enteredHall=true;
 const count=completedEntries();scar.value=count%2;
 if(demo==='paper'||demo==='ash')return;
 parent[visitKey]=count+1;
 try{parent.localStorage.setItem(visitKey,String(count+1))}catch{}
}
let armed=false,holding=false,lifted=0,paperTime=0,rest=0,startYaw=0,startPitch=0,startX=0,startZ=0;
const ray=new T.Raycaster();
const letter=paint(1270,1797,(c,w,h)=>{c.fillStyle='#f5f1e6';c.fillRect(0,0,w,h)});
const cvImage=new Image();cvImage.onload=()=>{letter.image.getContext('2d').drawImage(cvImage,0,0,1270,1797);letter.needsUpdate=true};cvImage.src='assets/textures/resume-pdf.png?v=18';
const note=mesh(new T.PlaneGeometry(.45,.637,12,18),basic(0xffffff,{map:letter,fog:false}));note.visible=false;note.frustumCulled=false;
const pool=mesh(quad,new T.MeshBasicMaterial({map:halo,color:0xb6dfff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));pool.rotation.x=-pi/2;pool.position.set(0,.012,-8.62);pool.scale.set(3.6,2.8,1);pool.visible=false;
const ash=new T.BufferGeometry(),bits=[];for(let j=0;j<1700;j++)bits.push(rand(),rand(),rand());ash.setAttribute('position',new T.Float32BufferAttribute(bits,3));
const sparks=new T.Points(ash,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{burn,heat},vertexShader:`uniform float burn,heat;varying vec3 tint;void main(){vec3 r=position;float k=smoothstep(1.8,5.,burn);float age=fract(r.y+burn*(.065+.12*r.z));vec3 q=vec3((r.x-.5)*(3.+21.*k)-1.1,.8+age*(4.+17.*k),-7.8-r.z*20.*k);q.x+=sin(age*8.+r.z*93.)*(.18+k);q.y-=smoothstep(10.,16.,burn)*age*19.;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((14.+r.x*18.)/-v.z,1.,8.);tint=mix(vec3(1.,.13,.085),vec3(.46,.29,1.),r.z)*(heat+.19*smoothstep(11.,15.,burn))*sin(age*3.14159);}`,fragmentShader:`varying vec3 tint;void main(){float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(tint,a);}`}));sparks.frustumCulled=false;scene.add(sparks);
// Root each twisted flame on a live contour of the deformed sheet.
const fireGeo=new T.InstancedBufferGeometry(),skin=new T.PlaneGeometry(1,1,8,15);
fireGeo.setIndex(skin.index);for(const k of ['position','uv'])fireGeo.setAttribute(k,skin.attributes[k]);
const capacity=10000,roots=new T.InstancedBufferAttribute(new parent.Float32Array(capacity*4),4),shapes=new T.InstancedBufferAttribute(new parent.Float32Array(capacity*4),4);
fireGeo.setAttribute('root',roots);fireGeo.setAttribute('shape',shapes);fireGeo.instanceCount=0;
function emit(S,age,P){
 const A=S.times,phase=S.phase,stride=S.cols+1;
 function edge(i,j){
  const a=A[i],b=A[j];if((age<a)===(age<b)||fireGeo.instanceCount>=capacity)return;
  const f=(age-a)/(b-a),h=1-f,id=fireGeo.instanceCount++,seed=phase*8+(j===i+stride?(i%stride)*3.7:Math.floor(i/stride)*3.2);
  const X=P[i*3]*h+P[j*3]*f,Y=P[i*3+1]*h+P[j*3+1]*f,Z=P[i*3+2]*h+P[j*3+2]*f;
  const amp=.69+.24*sin(seed*8)+.16*sin(age*6+seed),scale=S.delay===0?.44+.58*smooth((age-2.81)/1.45):1;
  roots.setXYZW(id,X,Y,Z,seed);
  shapes.setXYZW(id,(.13+.165*amp)*scale,(.5+1.72*amp)*scale,(sin(seed*43)>-.24?1:-1)*(.33+.25*amp)*scale,smooth((age-(S.delay?2.21:2.76))/.32)*smooth((7-age)/.38));
 }
 for(let i=0;i<A.length;i++){if(i%stride<S.cols)edge(i,i+1);if(i+stride<A.length)edge(i,i+stride)}
}
const tongues=mesh(fireGeo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`
uniform float burn;attribute vec4 root,shape;varying vec3 flameUV;
void main(){
 float y=uv.y,s=root.w,t=burn*5.+s,theta=uv.x*6.283185+y*1.8;
 vec3 radial=vec3(cos(theta),0.,sin(theta));
 vec3 center=root.xyz+vec3(y*(.26*sin(s)+.135*sin(t-y*6.)+.06*sin(t*1.71-y*10.))*min(1.,shape.y*.71),(y-.046)*shape.y,shape.z*(sin(1.98*y)+.14+.19*sin(t-5.*y)));
 float width=shape.x*pow(1.-y,.66)*(.93+.21*sin(t*1.6-y*13.+theta*2.));
 vec3 q=center+radial*width;
 flameUV=vec3(y,abs(dot(radial,normalize(cameraPosition-q))),s);flameUV.y*=shape.w;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`,fragmentShader:`uniform float burn;uniform sampler2D n;varying vec3 flameUV;
void main(){float y=flameUV.x,s=flameUV.z;
 float noise=texture2D(n,vec2(s+.15*flameUV.y,y*.23-burn*.61),2.).r-.5;
 float body=flameUV.y+.49*noise-y*.58;
 float opacity=smoothstep(.04,.64,body)*smoothstep(0.,.12,y)*(1.-smoothstep(.48,1.,y));
 vec3 c=mix(vec3(.19,.16,1.),vec3(.34,.065,.96),.46+.44*sin(s+y*4.));
 c=mix(c,vec3(1.,.024,.033),smoothstep(.46,.76,body));
 gl_FragColor=vec4(c,opacity*.36);
}`}));tongues.frustumCulled=false;
// Flakes break from the actual folds, then turn on the wind.
const driftG=new T.InstancedBufferGeometry(),wing=new T.PlaneGeometry(1,1,4,4);
driftG.setIndex(wing.index);driftG.setAttribute('position',wing.attributes.position);
const seeds=[];
for(const S of sheets){
 if(S.z>0||S.z< -43)continue;
 for(let i=0;i<(S.delay?104:430);i++){
 const u=.09+.82*rand(),v=(S.delay?.12:.025)+Math.pow(rand(),S.delay?1:2)*(S.delay?.85:.96);
 const row=S.span?48*(1-v):Math.min(48*(1-v),46)+Math.max(0,10-v*240);
 seeds.push([S,Math.round(row)*(S.cols+1)+Math.round(u*S.cols),1.3+S.delay*.78+v*4.15+1.35*u+.43*sin(S.phase+v*16+u*4)+.28*(rand()-.5),rand()]);
 }}
const origins=new T.InstancedBufferAttribute(new parent.Float32Array(seeds.length*4),4),spin=new T.InstancedBufferAttribute(parent.Float32Array.from(seeds,a=>a[3]),1);
driftG.setAttribute('origin',origins);driftG.setAttribute('spin',spin);driftG.instanceCount=seeds.length;
const drift=mesh(driftG,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{burn},vertexShader:`
attribute vec4 origin;attribute float spin;uniform float burn;varying vec4 tone;varying vec2 leafUV;
void main(){float t=max(0.,burn-origin.w),p=spin*89.,rose=step(.84,spin),a=t*(1.6+sin(p)*.62)+p;
 vec3 c=origin.xyz;float gust=1.-exp(-t*1.1);
 c+=vec3(t*(.63+.67*cos(p))+.72*sin(a)*gust,t*(.65+.42*sin(p))-.079*t*t+.48*gust*sin(a*.76),gust*(1.7+sin(a*.64))+t*(.62+.4*sin(p)));
 float size=(.018+.043*fract(p)+rose*.086)*smoothstep(0.,.4,t);
 vec2 v=position.xy;leafUV=v*2.;float x=v.x*cos(a)-v.y*sin(a),y=v.x*sin(a)+v.y*cos(a);
 c+=size*vec3(x*cos(a*.7),y*1.4,x*sin(a*.7)+v.y*v.y*.83);
 vec3 dust=mix(vec3(.12,.13,.16),vec3(.81,.79,.71),.5+.5*cos(a));
 float fade=smoothstep(.45,1.85,distance(cameraPosition,c));tone=vec4(mix(dust,vec3(.91,.58,.60),rose*smoothstep(.4,2.,t)*(.7+.3*sin(a))),fade*smoothstep(0.,.22,t)*(1.-smoothstep(3.8,7.,t))*(1.-smoothstep(14.,17.5,burn)));
 gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);
}`,fragmentShader:`varying vec4 tone;varying vec2 leafUV;void main(){vec2 v=leafUV;v.x*=1.-.19*v.y;v.y+=.16*exp(-abs(v.x)*9.);if(dot(v,v)>.96)discard;gl_FragColor=tone;}`}));drift.frustumCulled=false;
function scatter(){const b=burn.value;drift.visible=!!scar.value&&b>0&&b<17.5;if(!drift.visible)return;
 for(let i=0;i<seeds.length;i++){const [S,j,when]=seeds[i];if(b>when&&origins.getW(i)>0)continue;const P=S.g.attributes.position;origins.setXYZW(i,P.getX(j),P.getY(j),P.getZ(j),when)}origins.needsUpdate=true;}
const tint=document.createElement('div');tint.style.cssText='position:fixed;inset:0;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(ellipse at 51% 63%,#ed22495c,transparent 58%),linear-gradient(120deg,#5425bc82,transparent 56%,#3032b390);opacity:0';document.body.append(tint);
function restore(){origins.array.fill(0);armed=holding=false;rest=lifted=0;burn.value=-1;heat.value=0;hardwareRoot.visible=true;note.visible=pool.visible=false}
function ignite(){if(burn.value>=0)return;release();burn.value=0;armed=false;startX=x;startZ=z;startYaw=yaw+turn;startPitch=pitch+lift;turn=lift=0}
function pickup(){if(burn.value<18)return;holding=!holding;release()}
function finale(dt,forward){
 let b=burn.value;
 tongues.visible=!scar.value&&b>2.4&&b<14;if(b<0){if(z>=-4.65||Math.abs(x)>=2.6){armed=false;rest=0}else if(Math.abs(forward)<.01){rest+=dt;armed=rest>.22;}paperTime+=dt*(reduced?.16:1);tint.style.opacity=0;sparks.visible=false;return}
 if(b<17.8 && b+dt*(reduced?2:scar.value?1.52:1)>=17.8)host.traceVisit?.();b=burn.value=Math.min(19,b+dt*(reduced?2:scar.value?1.52:1));
 const rise=smooth((b-1.7)/3.5),fall=1-smooth((b-9.4)/5.2),h=rise*fall;
 heat.value=scar.value?0:h*(reduced?.48:.92+.05*sin(time*5)+.03*sin(time*11));tint.style.opacity=heat.value*.38;
 paperTime+=dt*(reduced?.08:(1-smooth(b/.9))+rise*1.86);sparks.visible=!scar.value&&b>1.9;hardwareRoot.visible=b<11.5;
 const expand=smooth((b-3.35)/5.15),focus=smooth(b/1.6),down=smooth((b-10.3)/4.9);
 if(b<18){x=startX*(1-focus);z=startZ+(-5.2-startZ)*focus+2.6*expand;
 yaw=(startYaw*(1-focus)+.36*focus)*(1-expand);pitch=startPitch*(1-focus)+.067*focus+(scar.value?.34:.67)*expand-(scar.value?.67:1.00)*down;
 cam.position.set(x,1.83,z);cam.rotation.set(pitch,yaw,0,'YXZ');release()}
 else{const aim=Math.atan2(x,z+8.62),dip=-Math.atan2(1.83,Math.hypot(x,z+8.62));yaw=aim;pitch=dip;cam.rotation.set(clamp(dip+lift,-1.56,1.49),aim+turn,0,'YXZ')}
 if(b<13.2)return;
 const u=clamp((b-13.2)/4.8,0,1),a=smooth(u);note.visible=pool.visible=true;pool.material.opacity=.43*smooth((b-14)/4);
 lifted=clamp(lifted+(holding?1:-1)*dt*1.33,0,1);const l=smooth(lifted);
 note.position.set((1-a)*1.1*sin(10*u),.029+5.4*(1-a)+.28*sin(pi*u)*sin(14*u),-8.62-.46*(1-a)*cos(12*u));
 note.quaternion.setFromEuler(new T.Euler(-1.57+.65*sin(16*u)*(1-a),.19+(1-a)*4.9,.11*(1-a),'YXZ'));
 const dist=.319/(Math.min(.78,cam.aspect*1.19)*Math.tan(cam.fov*pi/360));note.position.lerp(V(0,0,-dist).applyQuaternion(cam.quaternion).add(cam.position),l);note.quaternion.slerp(cam.quaternion,l);
 const p=note.geometry.attributes.position;for(let j=0;j<p.count;j++){const dx=p.getX(j),dy=p.getY(j);p.setZ(j,(1-l)*(.012*sin(dx*9+time*1.6)*(.45+dy)+.072*(1-a)*sin(11*dy+time*4)+.12*sin(l*pi)*cos(dx*9)))}p.needsUpdate=true;
}

// World-space walking. The room's central aisle is the forward axis; looking at silk never steers the feet.
let last=performance.now(),time=0,front=0,turn=0,lift=0,x=0,z=14,yaw=0,pitch=.435;
const keys=new Set(),pointers=new Map();let stickX=0,stickZ=0;
function release(){keys.clear();pointers.clear();stickX=stickZ=0}
function reset(){restore();release();x=0;z=14;turn=lift=yaw=path.value=gust.value=0;pitch=.435;for(const s of leaves)s.o.material.uniforms.nearby.value=0}
canvas.onwheel=e=>{e.preventDefault();if(armed&&e.deltaY>0)ignite();else walk(0,clamp(-e.deltaY*.012,-2,2))};
window.onblur=release;document.onvisibilitychange=release;
window.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 if((e.code==='Escape'&&!holding)||e.code==='Backspace'){e.preventDefault();leave();return}
 if(e.code==='KeyF' &&burn.value<0&&!holding){x=0;z=-5.25;yaw=.32;pitch=.05;turn=lift=0;path.value=3;leaves[2].o.material.uniforms.nearby.value=1;ignite();return}
 if(e.code==='KeyE'||(holding&&e.code==='Escape')){pickup();return}
 if(e.code==='KeyW'&&armed&&burn.value<0){ignite();return}if(['Escape','Home','KeyR'].includes(e.code)){reset();return}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)){e.preventDefault();keys.add(e.code)}};
window.onkeyup=e=>keys.delete(e.code);
canvas.onpointerdown=e=>{if(holding){pickup();return}if(note.visible&&burn.value>=18){ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);if(ray.intersectObject(note,false).length){pickup();return}}
 if(armed&&e.pointerType==='touch'&&burn.value<0){ignite();return}canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,walk:e.pointerType==='touch'&&e.clientX<innerWidth/2})};
canvas.onpointermove=e=>{const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(p.walk){stickX=clamp(dx/65,-1,1);stickZ=clamp(-dy/65,-1,1)}else{turn+=dx*3/innerWidth;lift=clamp(lift+dy*2/innerHeight,-1.15,1.22);p.x=e.clientX;p.y=e.clientY}};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(pointers.get(e.pointerId)?.walk)stickX=stickZ=0;pointers.delete(e.pointerId)};
const obstacles=[[-2.48,8.65],[4.35,9],[4.85,4],[-4.9,-.5],[1.8,-5.5]];
function clear(X,Z){for(const [cx,cz] of obstacles)if(Math.hypot(cx-X,cz-Z)<.82)return false;
 if(burn.value>=18)return true;for(const s of sheets){if(s.span||s.y-s.len>2.2||Math.abs(Z-s.z)>1.55||Math.abs(X-s.x)>3)continue;
 const u=(s.y-1.83)/s.len,e=sin(pi*u),dx=X-s.x-s.bow*(1-u)*e,dz=Z-s.z-.236*e*sin(u*4+s.phase),a=clamp(dx*s.dx+dz*s.dz,-s.w/2,s.w/2);
 if(Math.hypot(dx-a*s.dx,dz-a*s.dz)<.79)return false}return true}
function walk(dx,dz){if(holding||lifted>0||burn.value>=0&&burn.value<18)return;const n=Math.ceil(Math.hypot(dx,dz)/.09);for(let j=0;j<n;j++){
 const X=clamp(x+dx/n,-4.45,4.45),Z=clamp(z+dz/n,burn.value>=18?-7.82:-5.42,15.4);if(clear(X,z))x=X;if(clear(x,Z))z=Z;
 }}
let resScale=1;
function size(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.85?77:68;cam.updateProjectionMatrix();R.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(1600000/(innerWidth*innerHeight)))*resScale);R.setSize(innerWidth,innerHeight,false)}window.onresize=size;size();

let live=false,raf;
// 保留已建好的画面（不 dispose），由主页面按需暂停/恢复，避免重复进入时重新构建。
function leave(){live=false;cancelAnimationFrame(raf);host.leavePond(false)}
host.pause=()=>{live=false;cancelAnimationFrame(raf)};
// 房间画质保持固定基准清晰度（与早期版本一致），不再因帧率自动降分辨率。
function adaptRes(){}
function draw(now){if(frameElement?.readingBook&&live){last=now;raf=requestAnimationFrame(draw);return;}const dt=clamp((now-last)/1000,0,.12);last=now;time+=dt*(reduced?.16:1);clock.value=time;
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));const forward=axis('KeyW','KeyS')+stickZ,right=axis('KeyD','KeyA')+stickX;
 const speed=dt*2.55/Math.max(1,Math.hypot(right,forward));walk(right*speed,-forward*speed);
 turn+=axis('ArrowLeft','ArrowRight')*dt*1.35;lift=clamp(lift+axis('ArrowUp','ArrowDown')*dt*1.1,-1.15,1.22);
 if(keys.has('Space'))turn=lift=0;
 const a=z>=5?smooth((14-z)/9):z>=0?1+smooth((5-z)/5):2+smooth(-z/4.95);
 path.value+=(a-path.value)*(1-Math.exp(-dt*4.6));
 let look=0,weight=0;
 const narrow=clamp((1.22-cam.aspect)/.72,0,1);
 for(const s of leaves){const dz=s.z*-1+z,dx=x-s.x,r=Math.hypot(dx,dz);
  const light=smooth((7.65-r)/2.95)*smooth((dz+.25)/1.65);
  const ink=s.o.material.uniforms.nearby;ink.value+=(light-ink.value)*(1-Math.exp(-dt*3.6));
  const guide=smooth((6.4-dz)/3.25)*smooth((dz-.25)/1.85)*smooth((8.2-r)/2.7);
  look+=guide*Math.atan2(dx,Math.max(1.4,dz));weight+=guide;
 }
 const settle=1-Math.exp(-dt*5.8);yaw+=(look/Math.max(1,weight)*(.74+.23*narrow)-yaw)*settle;
 pitch+=(.046+.389*smooth((z-5)/9)-pitch)*settle;
 cam.position.set(x,1.83,z);cam.rotation.set(clamp(pitch+lift,-1.29,1.52),yaw+turn,0,'YXZ');
 const swell=Math.min(1,Math.hypot(right,forward));front=z-5.2;gust.value+=(swell*(reduced?.05:.52)-gust.value)*(1-Math.exp(-dt*3));
 finale(dt,forward);animatePaper(paperTime);scatter();motes.position.set(.34*sin(time*.7)+swell*.36,.10*cos(time),.38*sin(time*.5));adaptRes(now);R.render(scene,cam);if(live)raf=requestAnimationFrame(draw)}
$('back').onclick=leave;$('sound').onclick=()=>$('sound').setAttribute('aria-pressed',String(GardenAudio.toggle()));
window.onresize=()=>{size();if(!live)draw(performance.now())};canvas.classList.add('show');canvas.dataset.view='gallery';draw(last);
host.startLake=()=>{if(live)return;if(enteredHall){GardenAudio.setScene('gallery');$('back').hidden=$('sound').hidden=false;$('sound').setAttribute('aria-pressed',String(GardenAudio.isEnabled()));last=performance.now();live=true;raf=requestAnimationFrame(draw);return}enterHall();host.edition=scar.value?2:1;host.still=release;live=true;GardenAudio.setScene('gallery');$('back').hidden=$('sound').hidden=false;$('sound').setAttribute('aria-pressed',String(GardenAudio.isEnabled()));last=performance.now();raf=requestAnimationFrame(draw)};host.pondReady();
}catch(e){console.error(e);host?.leavePond(true)}
})();

