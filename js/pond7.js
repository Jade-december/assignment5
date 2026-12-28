/* 外部资源预加载：贴图和网格按原始字节导出，解码结果与内嵌 base64 完全等价 */
const __nativeAtob = atob;
const __BIN_CACHE = Object.create(null);
const __BIN_URLS = ['assets/meshes/pond7_mesh_01.bin','assets/meshes/pond7_mesh_02.bin','assets/meshes/pond7_mesh_03.bin','assets/meshes/pond7_mesh_04.bin','assets/meshes/pond7_mesh_05.bin','assets/meshes/pond7_mesh_06.bin','assets/meshes/pond7_mesh_07.bin','assets/meshes/pond7_mesh_08.bin','assets/meshes/pond7_mesh_09.bin','assets/meshes/pond7_mesh_10.bin','assets/meshes/pond7_mesh_11.bin','assets/meshes/pond7_mesh_12.bin','assets/meshes/pond7_mesh_13.bin','assets/meshes/pond7_mesh_14.bin'];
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
const paints={fibre:"assets/textures/pond7_fibre.webp","bamboo0": "assets/textures/pond7_bamboo0.webp", "bamboo1": "assets/textures/pond7_bamboo1.webp", "grain": "assets/textures/pond7_grain.webp", "heaven": "assets/textures/pond7_heaven.webp", "moon": "assets/textures/pond7_moon.webp", "orchid": "assets/textures/pond7_orchid.webp", "pine0": "assets/textures/pond7_pine0.webp", "pine1": "assets/textures/pond7_pine1.webp", "plum": "assets/textures/pond7_plum.webp"};

/* 游园惊梦 / 月池 · 01  —  一扇漏窗，一池倒月。坐标单位为米，Y 向上，水位 Y=0。 */

(async function(){'use strict';
await __ASSET_READY;

const $=id=>document.getElementById(id), canvas=$('view'), T=THREE, V=(...v)=>new T.Vector3(...v), P=Math.PI, TAU=P*2;

function fail(e){if(frameElement){console.error(e);frameElement.leavePond(true);return}$('failure').hidden=false;console.error(e)}

try{

const visitKey='garden:pond:crossings:v1';let count=parent[visitKey]||0;

try{const saved=Number(parent.localStorage.getItem(visitKey));if(Number.isSafeInteger(saved))count=Math.max(count,saved)}catch{}

const preview=frameElement.dataset.preview==='bridge',reverse=preview||(frameElement.dataset.preview!=='skiff'&&count%2===1);let crossing=0;

function readLetter(){frameElement.traceVisit?.();frameElement.carriedPetal=true;letter.hidden=false;rise.focus({preventScroll:true})}

let seed=493;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=(a,b)=>a+rand()*(b-a),clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a)),ease=t=>(t=clamp(t),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t;

const tex={},loader=new T.TextureLoader(),renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',stencil:false});

await Promise.all(Object.entries(paints).map(async ([k,src])=>{let t=await loader.loadAsync(src);tex[k]=t;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(k==='grain'||k==='fibre')t.wrapS=t.wrapT=T.RepeatWrapping;}));

const pond=new T.Scene(), cam=new T.PerspectiveCamera(46,1,.04,310), refl=cam.clone();

const rect=new T.PlaneGeometry(1,1),origin=new T.Group();pond.add(origin);

const resolution=new T.Vector2(),waterPoint=V(0,0,-3),tU={value:0},goldU={value:0},entryU={value:0},compactU={value:0};

const frame=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}),mirror=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter});

const shared={noiseTex:{value:tex.grain},clock:tU,paper:goldU,arrive:entryU,res:{value:resolution},compact:compactU};

const vertex=`varying vec2 v; varying vec3 world;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;

const head=`${reverse?"#define RETURNING 1\n":""}uniform sampler2D noiseTex;uniform float clock,paper,arrive,compact;uniform vec2 res;

float sat(float x){return clamp(x,0.,1.);}float dust(vec2 x){return texture2D(noiseTex,x).r;}

float spread(vec3 p){float grain=dust(p.xy*vec2(.52,.83)+p.z*.14);float reach=abs(p.x)*.60+abs(p.y-1.38)*.46+max(p.z-10.5,0.)*.58;

 return (1.-paper)*5.45-.44-reach+.24*sin(p.y*3.3+p.x)+.42*(grain-.5);}

vec3 air(vec3 col,vec3 p){float d=length(p-cameraPosition);float cool=smoothstep(-9.,18.,p.x+sin(p.z*.55)*3.);

 vec3 base=mix(vec3(.29,.437,.484),vec3(.432,.415,.537),cool);base+=vec3(.056,.046,.03)*smoothstep(.4,4.,p.y);

 float low=exp(-max(0.,p.y)*.62);float v=(1.-exp(-.018*max(0.,d-8.)))*.87;

 float f=clamp(v+low*.24*smoothstep(6.,25.,d),0.,.94);return mix(col,base,f);}`;

function shader(vs,fs,uni={},opts={}){return new T.ShaderMaterial({uniforms:{...shared,...uni},vertexShader:vs,fragmentShader:head+fs,side:T.DoubleSide,...opts})}

function add(geo,m,x=0,y=0,z=0,target=origin){let a=new T.Mesh(geo,m);a.position.set(x,y,z);target.add(a);return a}

const sky=add(rect,shader(vertex,`varying vec2 v;varying vec3 world;uniform sampler2D landscape,luna;

void main(){vec3 col=texture2D(landscape,v).rgb*vec3(.69,.73,.8);vec2 q=(world.xy-vec2(-10.7+compact*5.2,29.4))/(1.+.10*compact);float d=length(q);

 #ifdef RETURNING

 d=100.;col*=.65;

 #else

 col+=vec3(.132,.063,.084)*exp(-d*d*.003)+vec3(.151,.07,.098)*exp(-abs(d-1.85)*.44);

 vec2 luv=q/4.62+.5;vec4 m=texture2D(luna,clamp(luv,0.,1.));col=mix(col,m.rgb*vec3(1.,.9,.94),m.a*.91);

 #endif

 float c1=dust(vec2(world.x*.004+clock*.0017,world.y*.024-.02+sin(world.x*.05)*.04));

 float c2=texture2D(noiseTex,vec2(world.x*.003-clock*.0006,world.y*.014)).b;

 col=mix(col,mix(vec3(.17,.212,.36),vec3(.59,.46,.56),exp(-d*.08)),smoothstep(.415,.79,c1*.7+c2*.32)*.55);

 float gauze=smoothstep(.24,.77,c1*.65+c2*.35+.13*sin(world.y*1.04+c2*3.+clock*.08));col=mix(col,vec3(.36,.32,.46),gauze*.46*exp(-d*.055));

 gl_FragColor=vec4(col,1.);}`,{landscape:{value:tex.heaven},luna:{value:tex.moon}},{depthWrite:false}),0,23,-86);sky.scale.set(350,137,1);sky.renderOrder=-20;if(reverse){// Wrap the return horizon around the bridge, including the reflection camera.

 sky.geometry=new T.SphereGeometry(120,48,24);sky.scale.setScalar(1);sky.position.set(6.38,0,-28.86);

 sky.material.fragmentShader=sky.material.fragmentShader.replace('texture2D(landscape,v)',`texture2D(landscape,vec2(.5-atan(world.x-6.38,world.z+28.86)*.244,.332+world.y*.00555))`);}

const cardVertex=`varying vec2 v;varying vec3 world;uniform float clock;uniform vec4 tint;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);p.x+=tint.a*(sin(p.x*.7+p.y*.8+clock*.36)+sin(p.y*2.9+clock*.78)*.28)*pow(uv.y,1.22);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;

function leaf(name,x,y,z,w,h,level=1,bend=.025,turn=0,phase=0){

 const mat=shader(cardVertex,`varying vec2 v;varying vec3 world;uniform sampler2D ink;uniform vec4 tint;

 void main(){vec4 c=texture2D(ink,v);if(c.a<.16||world.y<0.)discard;vec3 col=c.rgb*tint.rgb*(.82+.18*smoothstep(.0,1.,v.y));

 col+=vec3(.018,.028,.055)*(.3+.7*v.y);col=mix(col,vec3(.095,.24,.25)+col*.35,.19*(1.-smoothstep(0.,1.5,world.y)));gl_FragColor=vec4(air(col,world),smoothstep(.16,.8,c.a)*smoothstep(.0,.063,min(v.x,1.-v.x))*smoothstep(.0,.049,min(v.y,1.-v.y)));}`,

 {ink:{value:tex[name]},tint:{value:new T.Vector4(level,level,level,bend)}},{transparent:true,depthWrite:false});

 let mesh=add(Math.abs(bend)>.027?new T.PlaneGeometry(1,1,9,13):rect,mat,x,y+h/2,z);mesh.scale.set(w,h,1);mesh.rotation.y=turn;mesh.rotation.z=phase;mesh.renderOrder=Math.round(1000+z*10);return mesh

}

// Depth-separated banks of vapor: low-lying wisps at the bridge, finer drifting gauze at the shore.

function veil(z,y,h,alpha,key){let obj=add(rect,shader(vertex,`varying vec3 world;varying vec2 v;uniform float key,opacity;

void main(){float t=clock*(.010+.0018*key);vec2 q=vec2(world.x*.022+key,world.y*.19+.031*sin(world.x*.38+clock*.24+key));float w=dust(q+vec2(t,.07*key));float b=texture2D(noiseTex,q*.71+vec2(.38*t+key,.13+.006*sin(clock*.37))).b;

 float wisp=dust(q*vec2(1.61,2.65)+vec2(t*1.75,key));float n=w*.47+.32*b+.21*wisp;float band=(v.y-.44)+(n-.5)*.94+.063*sin(world.x*1.31+key+clock*.36);float f=exp(-band*band*13.)*smoothstep(.0,.25,v.y)*(1.-smoothstep(.79,1.,v.y));

 float drift=sin(world.x*.23+key+clock*.31)+sin(world.x*.42-key-clock*.22)*.5;

 vec3 cloud=mix(vec3(.31,.478,.552),vec3(.50,.497,.617),.48+.32*sin(world.x*.18-key));float a=f*opacity*(.32+1.1*smoothstep(.29,.69,n))*(.84+.24*drift);

 #ifdef RETURNING

 a*=smoothstep(.04,.67,abs(normalize(world-cameraPosition).z))*(.46+.88*smoothstep(.31,.67,dust(world.xy*vec2(.17,.52)+vec2(t,0.))));

 #endif

 gl_FragColor=vec4(cloud,min(.93,a));}`,{key:{value:key},opacity:{value:alpha}},{transparent:true,depthWrite:false}),0,y,z); obj.scale.set(168,h,1);obj.renderOrder=Math.round(1000+z*10)+1}

const solidVs=`attribute vec3 pigment;attribute float surface;varying vec3 world,norm,paint,local;varying float kind;

void main(){vec4 p=modelMatrix*vec4(position,1.);local=position;world=p.xyz;paint=pigment;kind=surface;norm=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`;

const solidFs=`varying vec3 world,norm,paint,local;varying float kind;

void main(){if(world.y<-.005)discard;vec3 N=normalize(norm);vec3 eye=normalize(cameraPosition-world);if(dot(eye,N)<0.)N=-N;vec3 L=normalize(vec3(-.46,.85,-.33));

 vec3 refl=reflect(-eye,N);float top=sat(N.y),ml=sat(dot(N,L));float spec=pow(max(dot(refl,L),0.),22.);float f=pow(1.-sat(dot(N,eye)),3.);

 vec2 u=local.xy+vec2(.53,-.75)*local.z;vec3 n=texture2D(noiseTex,u*.28).rgb;vec3 n2=texture2D(noiseTex,u*1.3).rgb;

 float b=(n.r-.46)*.65+(n.g-.5)*.46+(n2.b-.51)*.32;

 vec3 c=paint*(.45+.58*ml+.19*top+b*.39)+vec3(.038,.054,.074)+spec*.19+f*.057;

 if(kind>0.5&&kind<1.5){ // mossy stone, cool porcelain veins near the water

 float l=local.y;float rock=dust(u*.52+n.br*.03);float veins=smoothstep(.44,.47,rock)*(1.-smoothstep(.475,.50,rock));

 float fac=(.3+.7*sat(N.y*.4+N.x*.25+.42))*(.69+b*1.1);vec3 jade=vec3(.146,.394,.368)*fac;

 c=paint*(.33+ml*.62+top*.32+b*.81)+vec3(.016,.021,.046)+spec*.21;

 c+=jade*smoothstep(.28,.72,n.b*.59+n2.r*.41)*1.06*exp(-abs(world.y-.98)*.71);

 c+=vec3(.24,.46,.51)*veins*(.07+.28*ml)*sat(1.-l*.18);c+=vec3(.045,.074,.117)*f;float pat=texture2D(noiseTex,u*1.32).g*.27+texture2D(noiseTex,u*4.8).b*.21; c*=.79+pat;

 c*=.75+.25*smoothstep(0.,.55,l);if(top>.4)c=mix(c,c*vec3(.64,.84,.75),smoothstep(.25,.78,rock));}

 if(kind>1.5&&kind<2.5){ // polished rosewood

 vec2 g=vec2(local.x*2.8+local.z+sin(local.y*4.)*.018,local.y*.11);float fiber=texture2D(noiseTex,g).g;

 c=paint*(.54+.34*ml+fiber*.42+.37*b)+vec3(.009,.013,.032)+vec3(.105,.144,.20)*(f+.42*pow(max(N.x*.7+.25,0.),4.));

 c+=vec3(.05,.034,.071)*pow(max(dot(refl,normalize(vec3(-.4,.38,-1.))),0.),14.);

 c+=vec3(.06,.12,.16)*smoothstep(.35,1.,abs(N.x))*(.5+.5*ml);}

 if(kind>2.5&&kind<3.5){ // old brass, never a flat yellow

 c=paint*(.39+.39*abs(N.y)+.3*ml+.25*b)+vec3(.024,.035,.057)+pow(max(0.,dot(refl,normalize(vec3(-.62,.42,1.)))),14.)*vec3(.94,.87,.73)+vec3(.28,.3,.26)*f;}

 if(kind>3.5&&kind<4.5)c=paint*(.90+.1*b);

 if(kind>4.5&&kind<5.5){c=paint*(.37+.32*ml+.29*top+.18*b)+vec3(.02,.035,.06)+vec3(.075,.125,.166)*pow(max(0.,dot(refl,normalize(vec3(-.35,.4,-.9)))),5.);}

 if(kind>5.5){c=paint*(.74+.27*ml+.2*b)+vec3(.08,.04,.065)*f;}

 if(world.z>8.){float k=sat((world.y-.04)*1.05)*.48+.52;c*=k;float edge=smoothstep(.75,1.,abs(N.x));c+=vec3(.13,.2,.24)*edge*.36;

 if(kind<.5&&world.y>.8){float wash=dust(world.xy*.31);c=vec3(.41,.415,.49)*(.64+.41*wash+.11*b)*(.66+.34*smoothstep(.0,.39,3.25-world.y));}

 float u=spread(world);float made=smoothstep(-.18,.26,u);vec3 ink=vec3(.023,.025,.056)+vec3(.01,.012,.025)*n.r;

 c=mix(ink,c,made)+vec3(.16,.087,.034)*exp(-abs(u)*9.)*(.3+n2.b);

 c+=vec3(.08,.086,.14)*exp(-abs(world.x)*13.)*paper*smoothstep(.25,.45,world.y)*(1.-smoothstep(2.84,3.14,world.y));}

 else c=air(c,world);gl_FragColor=vec4(c,1.);}`;

const matSolid=shader(solidVs,solidFs);

const boxG=new T.BoxGeometry(1,1,1);const tubeG=new T.CylinderGeometry(1,1,1,10,1,false);const colCache=new Map();

function rgb(hex){if(!colCache.has(hex))colCache.set(hex,[hex>>16&255,hex>>8&255,hex&255].map(e=>e/255));return colCache.get(hex)}

class Batch{

 constructor(){this.p=[];this.n=[];this.c=[];this.k=[];this.idx=[]}

 put(g,c,m=0,x=0,y=0,z=0,w=1,h=1,d=1,rot=null){const q=rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),a=V(),v=g.attributes.position.array,nn=g.attributes.normal.array,cc=rgb(c),offset=this.p.length/3;

 for(let i=0;i<v.length;i+=3){a.set(v[i]*w,v[i+1]*h,v[i+2]*d).applyQuaternion(q);this.p.push(a.x+x,a.y+y,a.z+z);a.set(nn[i]/w,nn[i+1]/h,nn[i+2]/d).normalize().applyQuaternion(q);this.n.push(a.x,a.y,a.z);this.c.push(...cc);this.k.push(m)}

 if(g.index){for(const i of g.index.array)this.idx.push(i+offset)}else for(let i=0;i<v.length/3;i++)this.idx.push(offset+i);return this}

 box(x,y,z,w,h,d,c,k=0,rot){return this.put(boxG,c,k,x,y,z,w,h,d,rot)}

 pole(a,b,R,c,k=0,round=true){let pos=V(...a),dest=V(...b),dir=dest.clone().sub(pos),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize());pos.lerp(dest,.5);return this.put(round?tubeG:boxG,c,k,pos.x,pos.y,pos.z,R,dir.length(),R,q)}

 quad(a,b,c,d,co,k=0){let off=this.p.length/3,n=V(...b).sub(V(...a)).cross(V(...d).sub(V(...a))).normalize();for(const v of [a,b,c,d]){this.p.push(...v);this.n.push(n.x,n.y,n.z);this.c.push(...rgb(co));this.k.push(k)}this.idx.push(off,off+1,off+2,off,off+2,off+3)}

 finish(name,target=origin){let g=new T.BufferGeometry();for(const [key,a,size] of [['position',this.p,3],['normal',this.n,3],['pigment',this.c,3],['surface',this.k,1]])g.setAttribute(key,new T.Float32BufferAttribute(a,size));g.setIndex(this.idx);let o=add(g,matSolid,0,0,0,target);o.name=name; this.p=this.n=this.c=this.k=this.idx=null;return o}

}



// The courtyard is modeled in the browser; geometry is batched by architectural element, not flattened into a panorama.

function bridge(){
 const group=new T.Group();group.position.set(6.38,0,-28.7);group.rotation.y=-.32;origin.add(group);
 const [parts,sets]=[["__BIN_FILE__:assets/meshes/pond7_mesh_01.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_02.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_03.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_04.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_05.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_06.bin", "__BIN_FILE__:assets/meshes/pond7_mesh_07.bin"], [[[-6.48, 0.33999999999999986, -1.07, 0], [-5.554285714285715, 0.9263265306122443, -1.07, 0], [-4.628571428571429, 1.4224489795918365, -1.07, 0], [-3.7028571428571433, 1.8283673469387751, -1.07, 0], [-2.7771428571428576, 2.144081632653061, -1.07, 0], [-1.8514285714285716, 2.3695918367346938, -1.07, 0], [-0.9257142857142858, 2.504897959183673, -1.07, 0], [0.0, 2.55, -1.07, 0], [0.9257142857142858, 2.504897959183673, -1.07, 0], [1.8514285714285716, 2.3695918367346938, -1.07, 0], [2.7771428571428576, 2.144081632653061, -1.07, 0], [3.7028571428571433, 1.8283673469387751, -1.07, 0], [4.628571428571429, 1.4224489795918365, -1.07, 0], [5.554285714285715, 0.9263265306122443, -1.07, 0], [6.48, 0.33999999999999986, -1.07, 0], [-6.48, 0.33999999999999986, 1.07, 0], [-5.554285714285715, 0.9263265306122443, 1.07, 0], [-4.628571428571429, 1.4224489795918365, 1.07, 0], [-3.7028571428571433, 1.8283673469387751, 1.07, 0], [-2.7771428571428576, 2.144081632653061, 1.07, 0], [-1.8514285714285716, 2.3695918367346938, 1.07, 0], [-0.9257142857142858, 2.504897959183673, 1.07, 0], [0.0, 2.55, 1.07, 0], [0.9257142857142858, 2.504897959183673, 1.07, 0], [1.8514285714285716, 2.3695918367346938, 1.07, 0], [2.7771428571428576, 2.144081632653061, 1.07, 0], [3.7028571428571433, 1.8283673469387751, 1.07, 0], [4.628571428571429, 1.4224489795918365, 1.07, 0], [5.554285714285715, 0.9263265306122443, 1.07, 0], [6.48, 0.33999999999999986, 1.07, 0]], [[-6.017142857142858, 0.6331632653061221, -1.07, 0.6333774250440912], [-5.091428571428572, 1.1743877551020403, -1.07, 0.5359347442680779], [-4.165714285714286, 1.625408163265306, -1.07, 0.4384920634920633], [-3.24, 1.986224489795918, -1.07, 0.34104938271604945], [-2.3142857142857145, 2.256836734693877, -1.07, 0.24360670194003542], [-1.3885714285714288, 2.437244897959183, -1.07, 0.14616402116402086], [-0.4628571428571429, 2.5274489795918367, -1.07, 0.048721340388007274], [0.4628571428571429, 2.5274489795918367, -1.07, -0.048721340388007274], [1.3885714285714288, 2.437244897959183, -1.07, -0.14616402116402086], [2.3142857142857145, 2.256836734693877, -1.07, -0.24360670194003542], [3.24, 1.986224489795918, -1.07, -0.34104938271604945], [4.165714285714286, 1.625408163265306, -1.07, -0.4384920634920633], [5.091428571428572, 1.1743877551020403, -1.07, -0.5359347442680779], [6.017142857142858, 0.6331632653061221, -1.07, -0.6333774250440912], [-6.017142857142858, 0.6331632653061221, 1.07, 0.6333774250440912], [-5.091428571428572, 1.1743877551020403, 1.07, 0.5359347442680779], [-4.165714285714286, 1.625408163265306, 1.07, 0.4384920634920633], [-3.24, 1.986224489795918, 1.07, 0.34104938271604945], [-2.3142857142857145, 2.256836734693877, 1.07, 0.24360670194003542], [-1.3885714285714288, 2.437244897959183, 1.07, 0.14616402116402086], [-0.4628571428571429, 2.5274489795918367, 1.07, 0.048721340388007274], [0.4628571428571429, 2.5274489795918367, 1.07, -0.048721340388007274], [1.3885714285714288, 2.437244897959183, 1.07, -0.14616402116402086], [2.3142857142857145, 2.256836734693877, 1.07, -0.24360670194003542], [3.24, 1.986224489795918, 1.07, -0.34104938271604945], [4.165714285714286, 1.625408163265306, 1.07, -0.4384920634920633], [5.091428571428572, 1.1743877551020403, 1.07, -0.5359347442680779], [6.017142857142858, 0.6331632653061221, 1.07, -0.6333774250440912]], [[-6.248571428571429, 0.4922193877551019, 0, 0.6577380952380951], [-5.7857142857142865, 0.7853826530612241, 0, 0.6090167548500873], [-5.322857142857144, 1.0559948979591833, 0, 0.560295414462082], [-4.86, 1.3040561224489795, 0, 0.5115740740740737], [-4.397142857142858, 1.5295663265306119, 0, 0.46285273368606694], [-3.9342857142857146, 1.7325255102040813, 0, 0.41413139329805965], [-3.471428571428572, 1.9129336734693876, 0, 0.36541005291005335], [-3.008571428571429, 2.0707908163265305, 0, 0.3166887125220456], [-2.545714285714286, 2.2060969387755103, 0, 0.26796737213403926], [-2.082857142857143, 2.3188520408163265, 0, 0.21924603174603152], [-1.62, 2.4090561224489795, 0, 0.17052469135802473], [-1.1571428571428573, 2.476709183673469, 0, 0.12180335097001699], [-0.6942857142857144, 2.5218112244897957, 0, 0.07308201058201115], [-0.23142857142857146, 2.5443622448979593, 0, 0.024360670194003398], [0.23142857142857146, 2.5443622448979593, 0, -0.024360670194003398], [0.6942857142857144, 2.5218112244897957, 0, -0.07308201058201115], [1.1571428571428573, 2.476709183673469, 0, -0.12180335097001699], [1.62, 2.4090561224489795, 0, -0.17052469135802473], [2.082857142857143, 2.3188520408163265, 0, -0.21924603174603152], [2.545714285714286, 2.2060969387755103, 0, -0.26796737213403926], [3.008571428571429, 2.0707908163265305, 0, -0.3166887125220456], [3.471428571428572, 1.9129336734693876, 0, -0.36541005291005335], [3.9342857142857146, 1.7325255102040813, 0, -0.41413139329805965], [4.397142857142858, 1.5295663265306119, 0, -0.46285273368606694], [4.86, 1.3040561224489795, 0, -0.5115740740740737], [5.322857142857144, 1.0559948979591833, 0, -0.560295414462082], [5.7857142857142865, 0.7853826530612241, 0, -0.6090167548500873], [6.248571428571429, 0.4922193877551019, 0, -0.6577380952380951]], [[0, 0, 0, 0]], [[0, 0, 0, 0]]]];
 const stone=shader(`attribute vec3 pigment;varying vec3 world,norm,paint,local;
 void main(){vec4 p=instanceMatrix*vec4(position,1.);local=p.xyz;world=(modelMatrix*p).xyz;paint=pigment;
 norm=mat3(modelMatrix)*vec3(normal.x-instanceMatrix[0].y*normal.y,normal.yz);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 `varying vec3 world,norm,paint,local;
 void main(){if(world.y<0.)discard;
 vec3 N=normalize(norm);vec3 eye=normalize(cameraPosition-world);if(dot(eye,N)<0.)N=-N;
 vec2 uv=local.xy+local.z*vec2(.38,.84);vec3 grain=texture2D(noiseTex,uv*7.3).rgb-.5;
 vec3 stain=texture2D(noiseTex,uv*.62+grain.xy*.03).rgb;float grit=texture2D(noiseTex,uv*24.).b-.5;
 float above=local.y-2.55+2.21*pow(abs(local.x)/6.48,2.);
 #ifndef RETURNING
 if(above>-.008){
   vec3 stoneTone=paint*(.33+.09*max(0.,-N.z)+.08*max(N.y,0.))+vec3(.022,.034,.054);
   if(local.z<0.)stoneTone=mix(stoneTone,vec3(.303,.335,.407),.62);
   gl_FragColor=vec4(air(stoneTone,world),1.);return;
 }
 #endif
 float top=max(0.,N.y);float l=max(0.,dot(N,normalize(vec3(-.59,.78,-.38))));
 float hair=texture2D(noiseTex,uv*vec2(1.8,3.)+stain.rg*.21).r;
 float seam=1.-smoothstep(.001,.02,abs(hair-.47));
 float pits=smoothstep(.21,.35,grain.b+.42*grit);
 vec3 col=paint*(.275+.33*l+.144*top+.19*(stain.g-.5)+.22*grain.r+.18*grit-.096*pits+.036*seam);
 float moss=smoothstep(.495,.692,stain.b*.52+hair*.37+.069+.16*grain.r+.14*grit);
 col=mix(col,col*vec3(.43,.75,.59)+vec3(.012,.036,.023),moss*(1.-.64*smoothstep(.09,.68,above)));
 col*=.71+.29*smoothstep(.0,.27,abs(above));
 float rim=pow(1.-clamp(dot(eye,N),0.,1.),3.);
 col+=vec3(.059,.103,.136)*(rim+.28*top)+vec3(.009,.017,.037);
 if(above<-.16){vec2 tile=vec2(local.x*1.69,local.y*4.);tile.x+=.5*mod(floor(tile.y),2.);vec2 d=abs(fract(tile)-.5);col*=1.-.29*smoothstep(.46,.5,max(d.x,d.y));}
 gl_FragColor=vec4(air(col,world),1.);}`);
 if(!reverse)sets[1]=[[0,0,-1.07,0],[0,0,1.07,0]];
 sets.forEach((set,i)=>{const data=parts[!reverse&&i<2?5+i:i];
 const bytes=parent.Uint8Array.from(__assetAtob(data),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer),count=view.getUint32(0,true),g=new T.BufferGeometry(),pos=new parent.Float32Array(3*count),col=new parent.Uint8Array(3*count);
 for(let j=0;j<count;j++)for(let k=0;k<3;k++){pos[3*j+k]=view.getInt16(4+10*j+k*2,true)/4000;col[3*j+k]=bytes[10+10*j+k]}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('pigment',new T.BufferAttribute(col,3,true));g.setIndex(new T.BufferAttribute(new parent.Uint16Array(bytes.buffer,4+10*count),1));g.computeVertexNormals();
 const mesh=new T.InstancedMesh(g,stone,sets[i].length);sets[i].forEach(([x,y,z,k],j)=>{const M=new T.Matrix4().makeTranslation(x,y,z);M.elements[1]=k;mesh.setMatrixAt(j,M)});mesh.name=['莲华望柱','海棠栏','条石','拱券','桥腹'][i];group.add(mesh);
 });
}
bridge();

// Irregular Taihu banks. Each outcrop is a small cluster, not a textured wall.

const bank=new Batch();let stoneIndex=0;

function stone(x,y,z,w,h,d,col=0x576373,rough=.22){

 if(reverse&&h>1&&x< -8.5&&x> -25&&Math.abs(z+20.04)<1.65+d*1.55){z=-17.85+1.42*d;}

 const nearBank=reverse&&z>-33&&z<-7&&Math.abs(x)<24;const g=new T.SphereGeometry(1,nearBank?36:z>-7?33:13,nearBank?26:z>-7?23:10),a=g.attributes.position,seed=r(1,100),dx=r(-.41,.41),dz=r(-.18,.18);

 for(let i=0;i<a.count;i++){let v=a.getX(i),q=a.getY(i),m=a.getZ(i);let N=(Math.cos(v*5+seed)*Math.sin(q*4.7+seed)+.68*Math.sin(m*7.3+v*3.1+q*5.8+seed)+.27*Math.cos(m*14+q*13+seed)+.17*Math.sin(m*19+v*26.2+q*21.2))*.67;let k=1+N*rough;

  a.setXYZ(i,v*k+dx*q+.043*Math.sin(q*7+seed),q*(1+N*rough*.65),m*k+dz*q)}g.computeVertexNormals();const normals=g.attributes.normal,seg=g.parameters.widthSegments+1;

 for(let j=0;j<a.count;j+=seg){let p=V().fromBufferAttribute(normals,j).add(V().fromBufferAttribute(normals,j+seg-1)).normalize();normals.setXYZ(j,p.x,p.y,p.z);normals.setXYZ(j+seg-1,p.x,p.y,p.z)}bank.put(g,col,1,x,y,z,w,h,d);g.dispose()

}

for(let i=0;i<60;i++){let x=r(-49,49);stone(x,-.35,r(-50,-44),r(1.3,4.5),r(.7,3.5),r(.9,2.7),0x475464,.32)}

for(let s of [-1,1]){

 for(let i=0;i<32;i++){let z=r(-31,3),w=.86+.4*rand(),x=s*(5.52+(-z)*.39+r(.6,4.1));stone(x,0,z,r(.9,2.35)*w,r(.56,2.7),r(.77,2.4),0x465768,.31)}

 for(let j=0;j<16;j++){let x=mix(-11.4,.05,j/15);if(s===1)x=12.4+j*.55;stone(x,.012,r(-30.4,-27.4),r(.35,1.45),r(.24,.85),r(.52,1.3),0x536074,.33)}

}

const waterRocks=[[-5.69,.64,.21,1.58,2.1,1.27],[-4.88,.18,.66,.62,.98,.79],[-5.04,.02,1.5,.85,.48,.69],[-4.46,.11,.1,.62,.43,.68],[-6.17,.67,-1.18,.86,2.31,1.39],[-6.7,.72,-2.11,1.03,2.6,1.21],[-4.2,.03,1.61,.82,.36,.66],[5.27,.29,.35,1.73,1.68,1.06],[5.09,.11,1.91,1.51,.78,.88],[4.43,0,.72,1.13,.62,.72],[6.06,.75,-.53,1.1,1.85,1.31],[3.97,.03,.38,.8,.47,.74],[5.94,.44,-4.3,1.6,1.66,1.2],[-3.9,0,-14.6,.84,.64,1.19]];

for(const p of waterRocks)stone(...p,0x536876,.318);for(const p of [[-8.7,1.65,-10,2.2,3,1.52],[-9.4,2.75,-12,1.42,3.35,1.9],[-7.5,1.24,-11.6,1.5,2.24,2.15],[-6.32,.52,-10,1.34,1.47,1.54],[-5.18,.22,-11.6,1.59,.85,1.05],[-10.8,1.75,-9,2,3.93,1.8],[-4.47,.58,-.22,1.29,2.02,1.1],[-4.99,1.92,-1.2,1.14,2.47,1.42],[5.31,1.82,-1.35,1.58,2.26,1.3],[4.45,.46,-.71,1.26,1.57,1.32],[9.7,.23,-19,2.5,1.09,1.9],[11,1.48,-18,1.72,2.07,1.54],[12,1.39,-17,1.92,3,2.1]])stone(...p,0x384e56,.43);

 if(reverse){

 const keepSeed=seed;for(let i=0;i<16;i++){

  const x=-10.46-.715*i,z=-21.66-.38*Math.sin(i*2.13);

  stone(x,.03,z,.61+.23*Math.sin(i),.52+.32*Math.cos(i*1.7),.52,0x394f5a,.26);

 }seed=keepSeed;

}

 const edgeBank=bank.finish('湖石 · 池岸');const pos=edgeBank.geometry.attributes.position;for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setX(i,x+Math.sign(x)*(x<0?1.07:1.32)*ease((z+20)/18))}edgeBank.geometry.computeBoundingSphere();

const land=new Batch();

for(let i=-7;i<8;i++){let x=i*4.4,z=-49.5+.46*Math.abs(i);land.box(x,1.56,z,4.48,3.09,.33,0x9d9ca3);land.box(x,3.13,z,4.53,.24,.72,0x344052,5);land.box(x,3.3,z,4.53,.12,.23,0x435061,5);land.box(x+2.22,1.48,z+.21,.14,3.02,.48,0x4a3e39,2)}

if(reverse){

 // Raised waterside gallery: a continuous stone plinth, timber bays and a swept tiled ridge.

 const cx=-16.15,cz=-20.04,wood=0x38222b,ink=0x202436;

 const box=(x,y,z,w,h,d,c,k=2)=>land.box(cx+x,y,cz+z,w,h,d,c,k);

 const rod=(a,b,r,c,k=2)=>land.pole([cx+a[0],a[1],cz+a[2]],[cx+b[0],b[1],cz+b[2]],r,c,k);

 box(0,.32,0,10.9,.82,2.18,0x393d48,1);box(0,.76,0,11.12,.17,2.36,0x363444,5);

 for(let i=0;i<9;i++)box(i*1.2-4.8,.57,-1.12,1.18,.19,.1,0x4c505a,0);

 for(const side of [-1,1]){

  const z=side*.91;

  for(const h of [1.02,1.47,3.06,3.34])box(0,h,z,10.8,.092,.12,wood);

  for(let j=0;j<=6;j++){

   const x=(j-3)*1.74;rod([x,.83,z],[x,3.51,z],.088,wood);box(x,.92,z,.24,.18,.24,0x545564,0);

   for(let n=0;n<3;n++)box(x,3.21+n*.113,z,.27+n*.22,.104,.28+n*.135,n===1?0x573037:wood);

   for(const d of [-1,1])if(Math.abs(x+d*.4)<5.32)rod([x,2.73,z],[x+d*.43,3.08,z],.042,wood);

   if(j===6)continue;

   for(let k=1;k<10;k++)box(x+1.74*k/10,1.245,z,.038,.43,.045,wood);

   if(side===1){box(x+.87,2.28,z,1.61,1.52,.035,j===2||j===4?0x91594a:0x332c3a,4);

    for(let k=1;k<9;k++)box(x+k*.193,2.28,z-.04,.038,1.52,.05,wood);

    for(const h of [1.78,2.78])box(x+.87,h,z-.04,1.67,.043,.05,wood);}

  }

  const pt=(u,t)=>[cx+u*(5.32+.64*t),4.42-1.61*t+.64*t*t+(.14+.34*t)*u**8,cz+side*1.63*t];

  for(let j=0;j<80;j++){

   const u=j/40-1,v=(j+1)/40-1;

   for(let k=0;k<6;k++){

    const t=k/6,b=(k+1)/6;

    land.quad(pt(u,t),pt(v,t),pt(v,b),pt(u,b),j%2?0x232e3b:0x293443,5);

    land.pole(pt(u,t),pt(u,b),.037,0x384252,5);

   }

   land.pole(pt(u,1),pt(v,1),.067,ink,5);land.pole(pt(u,0),pt(v,0),.086,0x313a48,5);

  }

  for(const d of [-1,1])for(let k=0;k<6;k++){

   const t=k/6,b=(k+1)/6,A=pt(d,t),B=pt(d,b);

   land.quad(A,B,[cx+d*5.28,3.33,B[2]],[cx+d*5.28,3.33,A[2]],0x33313e,5);

   land.pole(A,B,.075,0x414758,5);

  }

 }

 for(let j=0;j<14;j++)leaf('pine'+j%2,-35+j*1.65,-.4,-27+5*Math.sin(j*1.86),10+j%4,9+2*(j%4),.61,.022,-1.22);

 for(let j=0;j<9;j++)leaf('bamboo'+j%2,-12.8-j*1.18,.12,-22.35-.67*Math.cos(j),3.5,3.7+1.3*Math.cos(j*2),.72,.036,-.93);

 for(let j=0;j<13;j++)leaf('orchid',-11.7-j*.84,.45,-22.6+.32*Math.cos(j),1.88,1.1+.48*Math.sin(j*2),.81,.036,-.64);

}else for(let i=0;i<2;i++){

 for(let j=0;j<8;j++) {let x=-20.4+j*1.27,z=-20.8+i*1.5;land.box(x,1.92,z,.104,3.4,.119,0x32202a,2);land.box(x,1.15,z,1.36,.085,.121,0x432735,2);land.box(x,2.91,z,1.39,.096,.138,0x553541,2);land.box(x,3.54,z,1.55,.131,1.68,0x283441,5,[i?-.36:.36,0,0])}

}

land.finish('隔水花墙与廊');

for(let i=0;i<23;i++){let x=-50+i*4.65,z=r(-63,-48),k=r(8,21)*(x>-8&&x<6?.68:1);leaf('pine'+i%2,x,-.2,z,k,k*r(.57,1.12),.8,.014)}

for(let [x,z,w,h] of [[-19,reverse?-16:-21,15,13],[-15,-25,12,9],[-9,-30,8,6],[-8.9,-31,8.6,5.7],[-5.57,-31.5,4.45,3.35],[12,-20,10,7.5],[18,-21,15,16],[21,-14,14,8],[10.6,-18.3,7,5.5],[-13,-8,12,14],[13,-6.2,10,13],[-23,-14,10,8]])leaf('pine'+(rand()>.42?1:0),x,0,z,w,h,.91,.024);

for(const s of [-1,1]){

 for(let i=0;i<6;i++)leaf('bamboo'+(i%2),s*(6.9+i*1.51),.03,-1.45-i*2.49,s*r(3.6,6),r(6.4,11),.91,.051,r(-.3,.3));

 for(let j=0;j<9;j++)leaf('orchid',s*(4.18+j*.56),.15-j*.02,-.1-j*1.67,s*r(1,1.86),r(.66,1.86),.75,.042,r(-.32,.32));

}

const accents=[];function accent(key,x,y,z,w,h,l,b,t=0,roll=0,mobileShift=.0){const obj=leaf(key,x,y,z,w,h,l,b,t,roll);accents.push({obj,x,mobileShift});return obj}

accent('bamboo1',-5.19,.25,.1,-4.6,6.43,.85,.045,.09,.06,2.54);

accent('bamboo0',-5.86,.22,1.03,-3.61,6.39,.69,.05,-.09,-.11,2.76);

accent('bamboo1',4.59,.19,-1.42,3.46,7.03,.99,.044,-.17,-.03,-2.12);

accent('plum',-6.35,-.04,-3.33,-6.6,4.87,.49,.048,0,-.16,2.24);

accent('plum',5.85,.34,-2.92,7.52,5.48,.48,.035,0,.055,-.61);

accent('orchid',3.67,.33,.69,1.62,2.02,.93,.054,-.08,.075,-2.13);

accent('orchid',-4.63,.58,-.33,-1.45,2.21,.76,.05,-.19,-.25,2.38);

accent('orchid',-3.59,.12,1.02,1.31,1.84,.97,.055,0,-.2,2.18);

accent('orchid',3.78,.12,1.82,-1.91,1.82,.88,.037,.1,.15,-2.36);

leaf('pine1',-10.6,1.88,-11.9,10.5,5.3,.79,.023);leaf('bamboo0',-6.7,.42,-9.95,4.6,5.1,.84,.05);leaf('pine0',11.5,.12,-19,9,6.5,.72,.023);

leaf('pine1',-9,0,-40,21,8,.75,.016);leaf('pine0',7,0,-43,15,7,.62,.015);

const shores=new Batch();

for(let s of [-1,1]){for(let i=0;i<3;i++){let x=s*(2.56+.51*i),z=1.26-1.04*i;let base=new T.SphereGeometry(1,24,14),v=base.attributes.position;

 for(let j=0;j<v.count;j++){let a=v.getX(j),b=v.getY(j),c=v.getZ(j);let factor=1+.15*Math.sin(6*a+4*c)*Math.cos(7*b-6*c)+.094*Math.sin(a*12+b*12);v.setXYZ(j,a*factor,b*factor+.25*factor*a,c*factor)}base.computeVertexNormals();shores.put(base,0x536876,1,x,.01,z,.87,i===1?1.4:.68,1.08)} }

const pocket=shores.finish('竖屏前景 · 玉岸');

const floating=new Batch();
// Spring branches, cupped water leaves and sedges. Keep the original stream of petal events.
function gardenPlants(){
 const [assets,places]=[["__BIN_FILE__:assets/meshes/pond7_mesh_08.bin","oQAAAP//AQABAJQeRAAAAAAAAQCXI0gAAAAAAAIAmihMAAAAAAABAJcjSAABAAEAAQCUHkQA4P8cACgAxG6BAO3/FAA4AMdzhQAAABEAPQDKeIgAEwAUADgAx3OFACAAHAAoAMRugQDF/0YAUwDoqa4A3v82AG8A662xAAAAMQB3AO2ytQAiADYAbwDrrbEAOwBGAFMA6KmuAMH/YwBwAPfCwQDe/04AiAD6xsQAAABIAIwA/MvIACIATgCIAPrGxAA/AGMAcAD3wsEAAQABAAEAlB5EAAEAAAABAJcjSAABAAAAAACaKEwAAQAAAAAAlyNIAAEAAQAAAJQeRAAcACAAKwDEboEALwAYACMAx3OFADoAFgATAMp4iAA7ABgAAADHc4UAMAAgAO7/xG6BAD0ATwBRAOiprgBfAD4AQgDrrbEAcQA6ACUA7bK1AHQAPgACAOutsQBhAE8A4v/oqa4AVwBuAF4A98LBAHcAWQBLAPrGxACFAFMAKwD8y8gAjABZAAoA+sbEAH4AbgDn//fCwQABAAAA//+UHkQAAQAAAP//lyNIAAEAAAD//5ooTAABAAAA//+XI0gAAAAAAP//lB5EADIAGADy/8RugQAwABAA3v/Hc4UAJAAOAM7/yniIABIAEADI/8dzhQD+/xgAzf/EboEAYAA/AN//6KmuAFwALwC6/+utsQBGACoAn//tsrUAJgAvAJP/662xAAEAPwCa/+iprgB1AFoAyv/3wsEAbABFAKb/+sbEAFIAPwCP//zLyAA1AEUAfv/6xsQADwBaAID/98LBAAAAAAD//5QeRAD//wAA//+XI0gA//8AAP//mihMAP//AAD//5cjSAD//wAA//+UHkQAAgAbAM3/xG6BAO7/EgDI/8dzhQDc/xAAzv/KeIgA0P8SAN7/x3OFAM7/GwDy/8RugQD//0QAmv/oqa4A2v8zAJP/662xALr/LgCf/+2ytQCk/zMAuv/rrbEAoP9EAN//6KmuAPH/YACA//fCwQDL/0sAfv/6xsQArv9FAI///MvIAJT/SwCm//rGxACL/2AAyv/3wsEA//8BAAAAlB5EAP//AAAAAJcjSAD//wAAAACaKEwA//8AAAEAlyNIAP//AQABAJQeRADQ/yEA7v/EboEAxf8ZAAAAx3OFAMb/FgATAMp4iADR/xkAIwDHc4UA5P8hACsAxG6BAJ//UADi/+iprgCM/z8AAgDrrbEAj/86ACUA7bK1AKH/PwBCAOutsQDD/1AAUQDoqa4Agv9vAOf/98LBAHT/WgAKAPrGxAB7/1QAKwD8y8gAif9aAEsA+sbEAKn/bwBeAPfCwQAFAAAAAAD/xpgA/f8CAPz//8aYAP3//v8EAP/GmAAFAEUAIQD/xpgA/f9HAB0A/8aYAP3/QwAlAP/GmAAFAP7/AAD/xpgA/v8CAPz//8aYAP7/AAAEAP/GmAAhAE0AEAD/xpgAGgBRAAwA/8aYABoATwAVAP/GmAAFAP7/AAD/xpgA/v8AAPz//8aYAP7/AgAEAP/GmAAhAE4A8P//xpgAGgBQAOv//8aYABoAUgD0///GmAAFAAAAAAD/xpgA/f/+//z//8aYAP3/AgAEAP/GmAAFAEcA3///xpgA/f9FANv//8aYAP3/SQDj///GmAAFAAIA////xpgA/v/+//z//8aYAP7/AAAFAP/GmADo/z4A7///xpgA4f86AOz//8aYAOH/PAD0///GmAAFAAIAAQD/xpgA/v8AAPv//8aYAP7//v8EAP/GmADo/zwAEQD/xpgA4f86AAwA/8aYAOH/NwAUAP/GmAAAAA8AAQD5unUAAQAPAAAA+bp1AAAADwD///m6dQAAAA8A///5unUA//8PAAAA+bp1AAAAFQAPAPm6dQAOABUABQD5unUACQAVAPT/+bp1APf/FQD0//m6dQDy/xUABQD5unUAAAAkABUA+bp1ABQAJAAGAPm6dQAMACQA7//5unUA9P8kAO//+bp1AOz/JAAGAPm6dQAAADMADwD5unUADgAzAAUA+bp1AAkAMwD0//m6dQD3/zMA9P/5unUA8v8zAAUA+bp1AAAAOQABAPm6dQABADkAAAD5unUAAAA5AP//+bp1AAAAOQD///m6dQD//zkAAAD5unUAAAABAAYAAAAGAAUAAQACAAcAAQAHAAYAAgADAAgAAgAIAAcAAwAEAAkAAwAJAAgABQAGAAsABQALAAoABgAHAAwABgAMAAsABwAIAA0ABwANAAwACAAJAA4ACAAOAA0ACgALABAACgAQAA8ACwAMABEACwARABAADAANABIADAASABEADQAOABMADQATABIAFAAVABoAFAAaABkAFQAWABsAFQAbABoAFgAXABwAFgAcABsAFwAYAB0AFwAdABwAGQAaAB8AGQAfAB4AGgAbACAAGgAgAB8AGwAcACEAGwAhACAAHAAdACIAHAAiACEAHgAfACQAHgAkACMAHwAgACUAHwAlACQAIAAhACYAIAAmACUAIQAiACcAIQAnACYAKAApAC4AKAAuAC0AKQAqAC8AKQAvAC4AKgArADAAKgAwAC8AKwAsADEAKwAxADAALQAuADMALQAzADIALgAvADQALgA0ADMALwAwADUALwA1ADQAMAAxADYAMAA2ADUAMgAzADgAMgA4ADcAMwA0ADkAMwA5ADgANAA1ADoANAA6ADkANQA2ADsANQA7ADoAPAA9AEIAPABCAEEAPQA+AEMAPQBDAEIAPgA/AEQAPgBEAEMAPwBAAEUAPwBFAEQAQQBCAEcAQQBHAEYAQgBDAEgAQgBIAEcAQwBEAEkAQwBJAEgARABFAEoARABKAEkARgBHAEwARgBMAEsARwBIAE0ARwBNAEwASABJAE4ASABOAE0ASQBKAE8ASQBPAE4AUABRAFYAUABWAFUAUQBSAFcAUQBXAFYAUgBTAFgAUgBYAFcAUwBUAFkAUwBZAFgAVQBWAFsAVQBbAFoAVgBXAFwAVgBcAFsAVwBYAF0AVwBdAFwAWABZAF4AWABeAF0AWgBbAGAAWgBgAF8AWwBcAGEAWwBhAGAAXABdAGIAXABiAGEAXQBeAGMAXQBjAGIAZABlAGgAZABoAGcAZQBmAGkAZQBpAGgAZgBkAGcAZgBnAGkAagBrAG4AagBuAG0AawBsAG8AawBvAG4AbABqAG0AbABtAG8AcABxAHQAcAB0AHMAcQByAHUAcQB1AHQAcgBwAHMAcgBzAHUAdgB3AHoAdgB6AHkAdwB4AHsAdwB7AHoAeAB2AHkAeAB5AHsAfAB9AIAAfACAAH8AfQB+AIEAfQCBAIAAfgB8AH8AfgB/AIEAggCDAIYAggCGAIUAgwCEAIcAgwCHAIYAhACCAIUAhACFAIcAiACJAI4AiACOAI0AiQCKAI8AiQCPAI4AigCLAJAAigCQAI8AiwCMAJEAiwCRAJAAjACIAI0AjACNAJEAjQCOAJMAjQCTAJIAjgCPAJQAjgCUAJMAjwCQAJUAjwCVAJQAkACRAJYAkACWAJUAkQCNAJIAkQCSAJYAkgCTAJgAkgCYAJcAkwCUAJkAkwCZAJgAlACVAJoAlACaAJkAlQCWAJsAlQCbAJoAlgCSAJcAlgCXAJsAlwCYAJ0AlwCdAJwAmACZAJ4AmACeAJ0AmQCaAJ8AmQCfAJ4AmgCbAKAAmgCgAJ8AmwCXAJwAmwCcAKAA","IwAAAAAA4v8MAENTQwAJAOL/BwBDU0MADADi//3/Q1NDAAUA4v/1/0NTQwD7/+L/9f9DU0MA9P/i//3/Q1NDAPf/4v8HAENTQwAAAAAAKgCTJ0MAIQAAABoAkydDACkAAAD3/5MnQwASAAAA2v+TJ0MA7v8AANr/kydDANf/AAD3/5MnQwDf/wAAGgCTJ0MAAAAnADkA1153AC0AJwAkANdedwA4ACcA8//XXncAGQAnAM3/1153AOf/JwDN/9dedwDI/ycA8//XXncA0/8nACQA1153AAAAYAAnAPunpQAeAGAAGAD7p6UAJgBgAPf/+6elABEAYADd//unpQDv/2AA3f/7p6UA2v9gAPf/+6elAOL/YAAYAPunpQAAAHgAAwD/zLsAAgB4AAIA/8y7AAMAeAD////MuwABAHgA/f//zLsA//94AP3//8y7AP3/eAD////MuwD+/3gAAgD/zLsAAAABAAgAAAAIAAcAAQACAAkAAQAJAAgAAgADAAoAAgAKAAkAAwAEAAsAAwALAAoABAAFAAwABAAMAAsABQAGAA0ABQANAAwABgAAAAcABgAHAA0ABwAIAA8ABwAPAA4ACAAJABAACAAQAA8ACQAKABEACQARABAACgALABIACgASABEACwAMABMACwATABIADAANABQADAAUABMADQAHAA4ADQAOABQADgAPABYADgAWABUADwAQABcADwAXABYAEAARABgAEAAYABcAEQASABkAEQAZABgAEgATABoAEgAaABkAEwAUABsAEwAbABoAFAAOABUAFAAVABsAFQAWAB0AFQAdABwAFgAXAB4AFgAeAB0AFwAYAB8AFwAfAB4AGAAZACAAGAAgAB8AGQAaACEAGQAhACAAGgAbACIAGgAiACEAGwAVABwAGwAcACIA","__BIN_FILE__:assets/meshes/pond7_mesh_09.bin","__BIN_FILE__:assets/meshes/pond7_mesh_10.bin","__BIN_FILE__:assets/meshes/pond7_mesh_11.bin","__BIN_FILE__:assets/meshes/pond7_mesh_12.bin"],[[[0,0,0,0,0,0,1]],[[-4.2307,2.9643,-1.8136,0.8447,1.1011,0.0096,1.2041],[-4.2155,2.9541,-1.845,0.9043,-1.2376,-0.2224,1.6885],[-4.0982,2.8916,-1.8824,0.6437,-0.2814,0.8347,1.2484],[-4.0249,2.9291,-1.9223,0.6625,0.5885,-0.4906,1.6848],[-4.0349,2.9196,-1.9229,0.5141,0.8268,0.5839,1.3872],[-3.9656,3.0317,-1.9581,0.4353,0.7254,-0.687,1.293],[-3.8836,3.3915,-1.8728,0.4626,1.2848,0.6144,1.3891],[-3.9022,3.2142,-1.9439,1.8544,-0.6072,0.3671,1.6148],[-3.9387,2.8479,-2.1781,1.3253,-0.6306,-0.3571,0.9611],[-3.7792,2.7502,-2.2094,0.5605,-1.2183,0.8852,1.3897],[-3.7885,2.7497,-2.1657,1.6403,0.2494,-0.9882,1.8325],[-3.8269,3.3167,-1.6705,2.0355,-1.2047,0.0328,1.8316],[-3.8891,3.3682,-1.6217,1.4519,0.9496,0.2237,1.9517],[-3.717,3.3268,-1.712,1.3896,1.1799,-0.0707,1.6152],[-3.7608,3.6466,-1.5651,1.3631,1.0772,-0.4174,1.8839],[-3.7129,3.6951,-1.5946,0.575,-0.0815,-0.533,1.6288],[-3.7263,3.6501,-1.5913,1.1801,-0.2289,-0.3986,1.5294],[-3.6343,4.0098,-1.622,0.9255,-0.1351,-0.779,1.2936],[-3.6631,4.0347,-1.6063,2.157,1.1841,-0.555,0.9843],[-3.6252,3.7536,-1.3865,2.0762,0.7539,-0.1209,1.2237],[-3.5034,3.7217,-1.3471,1.4611,0.4525,0.4725,1.2081],[-3.577,3.7154,-1.3922,1.7038,-1.0843,0.4677,0.9743],[-3.4659,3.7632,-1.3739,1.6362,-0.4962,0.3422,1.5853],[-3.5025,3.2234,-1.7057,1.5077,-0.7379,-0.3521,0.9797],[-3.5016,3.2607,-1.6737,1.8548,0.4692,-0.0437,1.5504],[-3.47,3.2329,-1.6721,0.5402,-1.188,0.5999,1.9062],[-3.4863,3.2146,-1.6691,2.0204,-1.2503,-0.122,1.0878],[-3.4751,3.2434,-1.6726,1.5026,-1.1737,-0.4482,1.8962],[-3.3803,3.2968,-1.6607,1.8181,-0.0058,-0.9404,0.9937],[-3.4108,3.3416,-1.6537,1.7156,1.3134,0.8802,1.5231],[-3.416,3.2961,-1.6409,1.0036,0.9351,-0.8483,1.644],[-3.1873,3.2933,-1.6959,1.0632,-0.2919,0.8035,1.1749],[-3.1613,3.3306,-1.6911,1.4902,0.5211,0.285,1.9005],[-3.1722,3.3127,-1.6905,1.9915,0.0277,-0.331,1.5967],[-3.0997,3.4016,-1.7352,0.6288,-0.0226,0.1087,1.3828],[-3.0371,3.6008,-1.7563,1.1378,1.1094,0.2315,1.6775],[-3.1778,3.2384,-1.6577,1.0847,-1.0628,0.9876,1.6731],[-3.1001,3.1774,-1.7032,1.8883,1.3997,-0.3627,1.2368],[-3.0595,3.1574,-1.708,0.8654,0.7699,-0.3063,1.9088],[-3.0034,3.1447,-1.7614,0.6955,0.5214,-0.9968,1.623],[-2.9854,3.4637,-1.8818,1.4473,0.5495,0.8109,1.7919],[-2.9934,3.4681,-1.9126,1.3777,-0.3408,-0.2048,1.3899],[-2.9519,3.4432,-1.8968,2.1893,0.9341,-0.8382,1.8733],[-2.6833,3.4116,-2.0303,2.0583,0.5926,-0.8056,1.0598],[-2.6749,3.8596,-1.979,1.1727,-0.4752,-0.1326,1.8113],[-2.7057,3.8137,-1.9694,0.8878,-0.6031,0.4579,1.1432],[-2.6286,3.9934,-1.9663,0.9342,1.3527,-0.7536,1.6849],[-2.5002,3.9331,-1.8702,1.8579,-1.3964,0.4108,1.8613],[-2.4945,3.9429,-1.8962,0.8879,-0.7988,0.9898,1.5757],[-2.416,3.9001,-1.824,1.0326,0.8119,0.802,1.7611],[-2.3124,3.9355,-1.8191,0.387,1.1001,-0.1243,1.2372],[-2.3165,3.8978,-1.8571,1.5503,-0.8386,0.1787,1.7432],[-2.7054,3.1925,-1.5547,1.9304,-0.9035,0.4161,1.93],[-2.6895,3.2271,-1.5479,1.7861,-0.4215,-0.6305,1.9277],[-2.7,3.2192,-1.5155,0.512,0.0459,0.9034,1.0219],[-2.6423,3.1953,-1.6122,1.7161,-0.9918,0.2645,1.3398],[-2.5585,3.2542,-1.7005,0.4327,-1.3198,-0.936,1.1568],[-2.5284,3.2798,-1.7334,1.9056,-0.9083,-0.0578,1.5003],[-2.4857,3.2235,-1.4052,1.4869,-0.7092,-0.8732,1.3615],[-2.522,3.1779,-1.4219,0.4147,-0.9431,-0.9446,1.1137],[-2.4798,2.9343,-1.4651,1.4613,1.15,-0.0758,1.4817],[-2.4098,2.9133,-1.5729,1.3851,-1.3438,-0.2,1.7492],[-2.4385,2.9215,-1.5299,1.9721,-0.8032,0.6071,1.4284],[-2.3983,3.4591,-1.3109,2.1191,-0.6328,0.5525,1.3253],[-2.4072,3.4767,-1.3072,0.5243,-1.2208,-0.5935,1.8105],[-2.2722,3.3954,-1.3458,2.2259,0.0354,-0.3063,1.3701],[-2.1246,3.4063,-1.4937,0.6148,1.2255,-0.3203,1.8285],[-2.1541,4.0179,-1.4413,0.537,0.125,-0.1404,0.9887],[-2.2186,3.9276,-1.4589,1.3452,0.7499,0.9152,1.5686],[-2.1177,4.1163,-1.4008,0.4569,-0.6059,-0.0014,1.0733],[-2.1805,4.0582,-1.4352,0.9939,-1.335,-0.5013,1.6451],[-2.0345,4.3346,-1.2824,0.9169,0.1015,0.6536,1.6005],[-2.0781,4.2922,-1.2874,0.9944,0.86,0.5963,1.6473],[-2.0562,4.3101,-1.2762,1.5463,0.5744,-0.7037,1.643],[-2.1057,4.0532,-1.606,1.51,1.2971,-0.178,1.3241],[-2.0964,4.0814,-1.6232,1.349,-0.2795,-0.9648,1.0081],[-2.0392,4.0004,-1.6633,1.4502,-1.4204,-0.8868,1.8526],[-4.8119,3.1967,-2.0425,1.5052,1.1942,-0.72,1.7593],[-4.7355,3.2016,-2.0018,1.396,-0.7702,-0.7493,1.4694],[-4.661,3.2798,-1.9033,0.7228,0.5102,0.167,1.9502],[-4.6773,3.2426,-1.9592,1.0125,-0.3291,-0.0485,1.3625],[-4.6182,3.8069,-2.2765,1.3873,0.6415,-0.6247,1.0705],[-4.6428,3.8036,-2.3093,1.753,-1.1009,0.7257,1.4509],[-4.5738,3.8899,-2.3232,0.8871,0.9185,-0.8483,1.9074],[-4.5218,4.0544,-2.3562,0.9239,-1.3808,0.0818,1.7943],[-4.4915,4.0876,-2.3329,1.8336,0.7227,0.2989,1.854],[-4.5649,4.0301,-2.3522,1.4342,-1.4256,0.6302,1.0375],[-4.5871,4.0293,-2.3479,1.4912,1.4053,-0.7232,1.6904],[-4.394,3.9686,-2.3837,1.5266,-0.1934,-0.8094,1.9394],[-4.28,3.9546,-2.4394,2.1161,-1.4026,0.1665,1.4159],[-4.4336,4.7351,-2.4285,1.6602,1.053,-0.1851,1.49],[-4.3031,4.8593,-2.4188,2.155,1.336,0.9237,1.4313],[-4.2392,4.9094,-2.4314,1.1522,-0.4313,0.9583,1.0066],[-4.135,5.1027,-2.3968,1.9885,-0.7249,0.6638,1.4429],[-4.344,4.8767,-2.6105,0.3952,-0.2675,0.2519,1.727],[-4.2585,4.8922,-2.6742,1.6242,0.3086,-0.883,1.0823],[-4.2239,4.9758,-2.7931,2.0472,-0.9647,0.4995,1.1542],[-4.2564,4.9156,-2.7361,2.2141,1.2934,-0.8621,1.2097],[-3.8371,3.011,-1.8863,1.7079,-0.9008,-0.4431,1.2073],[-3.7741,2.9902,-1.909,1.5743,-0.2252,-0.9112,1.9258],[-3.6721,3.0108,-1.985,0.9504,0.0993,-0.7917,1.3186],[-3.6553,3.0012,-2.0018,0.592,0.0559,-0.9599,1.6831],[-3.7353,3.1604,-1.7958,1.6712,-1.0776,-0.1684,1.5357],[-3.6823,3.2458,-1.793,1.5753,-0.7522,0.0148,0.947],[-3.6715,3.3175,-1.7474,1.3893,1.1736,0.8651,1.6863],[-3.552,3.651,-1.6948,2.1029,-0.9009,-0.9454,1.3489],[-3.4812,3.1263,-1.799,1.2451,1.0553,-0.4633,1.4416],[-3.3721,3.0599,-1.8176,1.8206,0.8453,-0.2162,1.8918],[-3.3505,3.0831,-1.8404,0.7677,-0.0892,0.9545,1.6966],[-3.2716,3.0677,-1.8583,1.7087,0.3559,-0.478,1.4803],[-3.2565,3.0888,-1.8804,1.9357,1.1401,0.8265,1.4536],[-3.6445,3.6678,-1.9072,1.1603,-0.5268,0.6338,1.1871],[-3.551,3.6125,-1.9602,1.3695,0.6245,-0.3515,1.3463],[-3.4794,3.6874,-2.1072,1.2414,1.3898,0.8715,1.0515],[-3.4962,3.651,-2.054,0.7247,0.9471,-0.1219,1.8086],[-3.3133,4.115,-1.7283,0.9052,-0.0636,0.5486,1.5105],[-3.3135,4.115,-1.7128,1.9234,0.2456,0.7375,1.7889],[-3.2101,4.2962,-1.6918,0.9826,-0.7074,0.7727,1.7157],[-3.3799,4.0707,-1.6842,1.4724,0.1601,0.3332,1.4135],[-3.348,4.0371,-1.6596,0.6057,1.3599,-0.814,1.6692],[-3.3019,4.0406,-1.6474,1.134,1.173,0.7033,1.8854],[-3.2896,4.0688,-1.638,1.6471,0.7184,-0.8538,1.3171],[-3.1609,4.1164,-1.643,0.6066,1.2763,0.7157,1.6999],[-3.1406,4.1245,-1.6289,1.7157,0.7884,-0.0256,1.7788],[-3.3212,3.6108,-2.3363,0.9009,-1.2549,-0.7995,1.0705],[-3.2565,3.6644,-2.3789,0.4353,1.2131,0.086,1.0927],[-3.2851,3.6073,-2.3741,1.8641,-1.1339,0.0347,1.8285],[-3.2297,3.5924,-2.4682,0.53,-1.0789,0.1538,1.2898],[-3.1095,3.8089,-2.2812,0.8408,-0.3029,-0.307,1.4808],[-3.1298,3.7679,-2.3301,0.9996,-0.3481,-0.2788,1.0253],[-3.122,3.9028,-2.2407,0.5028,-1.0157,0.6482,1.3756],[-3.0859,3.9065,-2.1971,2.0058,0.2923,-0.0218,1.731],[-3.0392,3.4995,-2.7308,1.2081,-1.4228,0.5389,1.845],[-2.9113,3.435,-2.7568,1.871,-0.219,0.0327,1.5662],[-2.8562,3.3932,-2.7925,2.1452,-0.3789,0.6643,1.726],[-2.7717,3.4468,-2.8336,1.1749,-0.4133,0.5894,1.7594],[-2.7906,3.4475,-2.794,1.9063,0.8009,0.5694,1.9061],[-3.0121,3.9697,-2.2653,1.1766,1.0882,-0.4698,1.1422],[-2.9447,3.8996,-2.2407,1.7117,-0.7332,0.4487,1.2966],[-2.8915,3.856,-2.1727,1.7064,0.166,-0.2584,1.7567],[-2.8625,3.8577,-2.1688,0.704,-0.3184,-0.0239,1.8154],[-2.8975,3.8391,-2.1481,1.9407,1.3574,0.3379,1.4393],[-2.7676,3.8726,-2.0825,1.4308,0.1476,0.1582,1.1392],[-2.7192,4.342,-2.198,0.8831,0.6056,-0.8954,1.7556],[-2.6015,4.493,-2.056,2.2397,0.9896,0.1991,1.5012],[-2.5269,4.5353,-2.0014,2.0183,0.2737,0.0898,0.9402],[-2.4638,4.6714,-2.1356,1.331,-1.223,-0.3023,1.5628],[-2.4367,4.6814,-2.1461,0.6627,-0.4321,0.3838,0.9409],[-2.3863,4.6347,-2.1178,0.6961,-0.3745,0.3695,1.1503],[-2.2971,4.6131,-2.0557,1.6052,0.3262,0.8928,0.9278],[-2.3238,4.6326,-2.0853,2.1604,-1.0628,-0.4036,1.1965],[-2.7207,3.6366,-2.4401,1.9546,-0.9372,0.0113,1.305],[-2.7837,3.6815,-2.4011,1.0297,1.4152,0.3553,1.871],[-2.7398,3.6777,-2.3965,0.4915,0.1346,0.0464,1.7804],[-2.6573,3.6147,-2.4676,1.7941,1.2281,-0.2367,1.8868],[-2.6083,3.6493,-2.5302,1.3661,-1.2725,-0.3154,1.6811],[-2.6041,3.6093,-2.531,1.6317,-0.7502,-0.3457,1.8548],[-2.5908,3.7727,-2.4362,1.9094,-0.525,-0.5625,1.1795],[-2.4934,3.9008,-2.4025,1.652,-0.3631,0.6784,1.74],[-2.362,4.195,-2.3416,2.0053,-0.8281,-0.3045,1.8744],[-2.4495,3.5397,-2.5176,1.8155,-1.1702,0.7173,1.7748],[-2.3451,3.4625,-2.3897,0.8577,0.9943,0.0073,1.3527],[-2.3624,3.4597,-2.4033,1.116,0.9642,0.3463,1.0677],[-2.2757,3.4461,-2.3634,0.4884,0.29,0.7353,1.7881],[-4.9458,2.3477,-2.1527,0.7112,0.0817,0.6556,1.466],[-4.9616,2.3288,-2.1568,1.3891,0.9904,0.157,1.5576],[-4.7933,2.3383,-2.4084,1.3631,-0.7992,-0.1616,1.453],[-4.775,2.3675,-2.434,1.8697,1.3353,0.813,1.3737],[-4.7225,2.451,-2.1308,0.4217,1.2756,0.3596,1.0188],[-4.6732,2.5609,-2.1109,0.9276,-1.2943,-0.7877,1.3492],[-4.5774,2.7937,-2.0328,0.4863,-1.3192,0.5287,1.0666],[-4.5526,2.3297,-2.2181,2.2513,-0.165,0.2264,1.1235],[-4.5401,2.3289,-2.197,1.7321,0.3565,-0.9309,1.6257],[-4.4902,2.3105,-2.2479,0.9026,-0.6617,0.2626,1.3621],[-4.3109,2.3403,-2.297,0.6827,0.0903,0.1133,1.6743],[-4.3935,2.3294,-2.2573,0.8038,0.9023,0.9577,1.8444],[-4.3735,2.3514,-2.3056,0.8293,-1.072,-0.0683,0.9246],[-4.445,2.5521,-2.0701,0.9795,-1.0067,-0.2006,1.3874],[-4.4373,2.5824,-2.0392,2.0829,0.5766,0.0687,1.3731],[-4.3504,2.4765,-2.0342,1.4685,-1.2023,0.0341,1.3952],[-4.3206,2.4507,-2.0213,1.4084,0.0411,0.7705,1.5776],[-4.2091,2.9868,-2.1942,0.3947,-0.8138,-0.9728,1.2881],[-4.1101,3.1392,-2.2362,1.0639,-0.3239,0.8662,1.0621],[-4.013,3.3842,-2.2564,1.1518,-0.2606,-0.9031,1.5821],[-4.0412,3.2862,-2.2253,1.9635,0.262,0.7163,1.8421],[-4.0373,3.4285,-2.2429,1.7884,1.3219,-0.695,1.0321],[-3.9272,3.2429,-2.2173,2.2129,0.2973,-0.2243,1.0963],[-3.9362,3.2039,-2.2243,2.2469,1.0779,0.5656,1.7852],[-3.897,3.2229,-2.2837,0.7862,-0.736,-0.6769,1.8177],[-3.7838,3.2629,-2.3522,0.754,-0.2251,0.7772,1.3297],[-3.8422,3.2511,-2.3375,1.9147,-1.1151,-0.442,1.9019],[-4.2576,2.1828,-1.9003,0.4799,-0.6931,-0.9882,1.6766],[-4.3034,2.1824,-1.8801,1.9498,1.2918,-0.7562,0.9978],[-4.1432,2.1715,-1.8515,1.6571,0.1503,-0.1293,0.9477],[-4.1272,2.204,-1.8396,1.5232,0.6514,0.381,1.3272],[-4.1443,2.1979,-1.8763,1.9482,-0.4158,0.8438,1.2691],[-4.0475,2.2524,-1.8455,1.3232,0.516,0.0863,1.7701],[-4.0694,2.2863,-1.8518,1.8685,1.135,-0.3063,0.9886],[-4.102,2.165,-1.8724,1.0336,1.0777,0.7822,1.3996],[-4.0443,2.2439,-1.9242,2.0042,-0.533,0.6358,1.2818],[-4.0419,2.3225,-1.926,0.9295,-1.1666,-0.1875,1.8331],[-3.9635,2.4451,-1.9122,1.7566,-0.094,0.8435,1.8512],[-3.9783,2.4973,-1.8845,2.1979,0.8157,0.6186,1.7286],[-3.924,2.5866,-1.8993,1.5929,0.078,0.0127,1.196],[-3.8865,2.0416,-1.8746,1.8916,-0.6407,-0.0988,1.0593],[-3.9439,2.0762,-1.8735,0.7702,-1.3251,0.3902,1.427],[-3.8515,2.0282,-1.8446,0.6783,0.0939,0.8156,1.516],[-3.6377,2.2149,-1.8488,1.8195,0.5741,-0.6819,1.1728],[-3.4506,2.1973,-1.8495,1.816,0.4707,0.1678,1.565],[-3.5564,2.202,-1.8811,2.2554,-0.7227,-0.796,1.6968],[-3.4185,2.2032,-1.8888,1.92,-0.4448,0.4377,1.2196],[-3.5689,2.5821,-2.0892,1.3345,-0.6591,-0.8005,1.0168],[-3.5296,2.7233,-2.1304,1.365,-1.1122,0.2535,0.9374],[-3.4979,2.722,-2.1046,1.1345,0.1767,0.4902,1.2768],[-3.4349,2.9246,-2.1379,1.1301,0.454,0.009,1.4315],[-3.4831,2.829,-2.1141,0.4311,0.8011,-0.9633,1.6776],[-3.446,2.8434,-2.1377,1.9057,0.4898,-0.4069,1.723],[-3.3591,2.8265,-2.2825,1.1115,-1.406,-0.7002,1.7109],[-3.3245,2.8424,-2.3035,1.5138,-0.5013,-0.2256,1.6383],[-3.3087,2.8357,-2.2854,1.8293,0.4743,-0.5431,1.3222],[-3.2709,2.8833,-2.335,1.7513,0.4192,0.8342,0.9681],[-3.4451,1.7616,-1.5301,2.1489,0.293,-0.4825,1.3712],[-3.4296,1.7716,-1.5354,1.3981,0.0473,0.9744,1.1132],[-3.3938,1.8205,-1.5316,1.5792,-0.4461,-0.5322,1.4397],[-3.2428,1.7209,-1.8959,1.5713,0.694,-0.2283,1.1157],[-3.2022,1.7435,-1.9057,1.4762,0.6551,-0.5002,1.6024],[-3.1205,1.8333,-1.9457,1.5438,-0.4851,0.816,1.7564],[-3.0003,2.0965,-1.8908,1.009,0.8981,0.5242,1.3386],[-2.9904,2.08,-1.9259,1.0487,-0.2939,0.1972,1.2975],[-3.0755,1.6221,-2.0697,1.3145,0.3065,-0.4242,1.6382],[-3.1206,1.6222,-2.1132,1.0385,-0.5018,-0.9105,1.9524],[-2.9244,1.6564,-2.0375,1.0911,0.9137,0.2716,1.8834],[-2.8432,1.6937,-2.0545,1.9664,1.318,-0.5364,1.1849],[-3.6921,3.3306,-1.6862,2.2273,1.0225,-0.2091,1.4716],[-3.6439,3.2988,-1.6808,1.5161,-1.3249,-0.0904,1.8005],[-3.588,3.2899,-1.6862,0.7595,-0.7689,-0.682,1.2941],[-3.461,3.3649,-1.6401,2.2576,1.3896,-0.3323,1.0029],[-3.1948,3.5425,-1.6462,1.9323,0.0096,-0.9953,0.9964],[-3.0219,3.7005,-1.6627,1.3579,0.3024,0.8829,1.358],[-3.0469,3.6803,-1.6634,2.0054,0.2817,0.6355,1.6268],[-2.9679,3.8018,-1.6904,1.5781,-0.3026,-0.8625,1.3306],[-2.8991,3.9172,-1.6627,0.682,0.3914,-0.5624,1.4235],[-3.0654,3.4391,-1.565,1.1304,-0.9771,0.9634,1.362],[-2.9304,3.357,-1.5804,1.5085,0.5418,0.0894,1.307],[-2.8539,3.3911,-1.6645,1.3137,1.0379,0.0997,1.2428],[-2.8997,3.381,-1.6539,2.0449,-1.3945,-0.0966,1.02],[-2.8067,3.392,-1.7146,0.8569,-0.4175,-0.3593,1.7829],[-2.7323,3.3529,-1.4496,1.1333,0.7515,0.8184,1.0612],[-2.6545,3.4843,-1.5207,0.7831,0.3651,0.8218,1.2063],[-2.586,3.7097,-1.5755,1.8793,0.4133,0.5769,1.4275],[-2.6862,3.2284,-1.3973,0.7988,1.3708,-0.8265,1.8558],[-2.6566,3.2278,-1.3914,1.2695,0.8436,-0.1615,1.6102],[-2.527,3.1952,-1.5828,1.1066,-0.8452,0.7582,1.0924],[-2.4755,3.2143,-1.5862,1.7586,0.1876,0.1945,1.727],[-2.4552,3.2379,-1.66,0.5853,-0.5828,-0.6297,1.1383],[-2.4909,3.2443,-1.6369,1.5593,-1.0794,0.186,1.4915],[-5.1629,2.4519,-2.1185,0.8268,-0.7754,0.3912,1.5193],[-5.1325,2.4363,-2.1016,1.309,-0.5713,0.9942,0.9977],[-5.1027,2.4034,-2.0556,1.7528,-1.1293,0.9091,1.537],[-4.9269,2.5208,-1.9796,1.5709,0.3801,0.3223,1.5456],[-4.7474,2.6763,-2.3761,1.5109,-1.2997,-0.8054,1.1307],[-4.7267,2.7591,-2.3544,0.6962,1.1709,0.9063,1.8983],[-4.6444,2.2621,-2.5081,1.2441,0.8765,-0.5933,1.3863],[-4.5535,2.2444,-2.5841,0.5383,0.045,0.9654,1.031],[-4.4773,2.2557,-2.7266,1.5674,-0.6223,-0.7661,1.7624],[-4.4531,2.2481,-2.7765,0.6082,-0.9825,0.5359,1.1946],[-4.4407,2.2389,-2.7871,1.7825,-0.8368,-0.973,1.0961],[-4.3855,2.2792,-2.7985,1.511,0.0647,0.175,1.6368],[-5.1903,3.1754,-1.9539,2.2565,-1.2067,-0.5655,1.4893],[-5.1554,3.1762,-1.9186,1.61,1.4269,-0.9407,1.1143],[-5.0449,3.1435,-1.9029,1.6754,-0.6197,-0.8586,1.6981],[-5.0419,3.1491,-1.9022,1.9825,-0.6118,0.4031,1.8042],[-4.9643,3.1585,-1.8827,1.7967,-0.8263,-0.586,1.7073],[-5.0826,3.3995,-2.0009,0.707,0.214,-0.7774,1.2978],[-5.0809,3.3793,-2.0176,1.7727,-0.1454,-0.4955,1.0516],[-5.0133,3.5331,-1.9616,1.6403,0.7078,-0.1939,1.2756],[-4.9202,3.832,-1.9353,1.1415,-0.9705,-0.7998,0.9386],[-4.9504,3.719,-2.1073,2.1923,0.6537,0.0007,1.7462],[-4.7192,3.6345,-2.0519,1.3078,0.047,0.8945,1.3287],[-5.2398,3.2296,-1.5107,1.3098,1.0384,-0.1414,1.4142],[-5.193,3.1994,-1.5329,1.8187,-1.2167,0.029,1.2203],[-5.1429,3.2221,-1.5387,2.208,-0.4433,0.9379,1.5004],[-5.0063,3.3448,-1.518,0.6331,-0.8983,0.4727,1.3666],[-4.8416,3.5788,-1.4465,0.8188,1.1665,-0.4624,1.1387],[-4.9135,3.0636,-1.4176,1.8551,-0.3746,0.5005,1.5746],[-5.4146,4.2468,-1.4508,1.4989,-0.6096,-0.9552,0.9337],[-5.4404,4.2467,-1.4221,0.3912,1.2919,-0.2591,1.1692],[-5.3276,4.1882,-1.3929,1.498,0.4133,0.9234,1.2393],[-5.2624,4.1488,-1.4315,1.8612,-0.9219,-0.6068,1.4869],[-5.2883,4.1579,-1.4216,0.5251,-1.186,0.9585,1.3796],[-5.2097,4.1126,-1.4136,1.6604,1.359,0.1246,1.2813],[-5.1539,4.1484,-1.4387,2.1598,-0.4913,0.6101,1.0988],[-5.2011,4.7361,-1.2235,1.9066,0.7555,-0.0694,1.953],[-5.17,4.8055,-1.2866,0.9007,-0.5037,0.6202,1.6179],[-5.1179,4.9238,-1.2809,1.692,0.7482,0.3405,1.0407],[-5.1563,4.8049,-1.2595,1.48,0.5198,-0.83,1.7686],[-5.1606,4.806,-1.3031,1.845,-0.6918,0.2953,1.0492],[-5.0581,5.1178,-1.3513,0.633,-0.5906,0.9684,1.0242],[-5.0724,5.0781,-1.3059,1.2559,0.7919,-0.7418,1.6859],[-4.9895,4.8193,-1.2739,0.9465,1.4241,0.2817,1.7156],[-5.0205,4.8388,-1.2258,2.1131,-1.3394,-0.6781,1.3942],[-4.9415,4.8414,-1.2805,0.511,0.0285,0.5614,1.3986],[-4.8899,4.8371,-1.3685,1.2023,-0.0071,-0.6154,1.0384],[-4.9439,4.8261,-1.35,0.8889,-0.9222,0.2311,1.2003],[-5.1596,4.1015,-1.1838,1.0781,-0.5759,0.4918,1.1238],[-5.094,4.1123,-1.1531,1.2629,-0.0724,0.1013,1.2819],[-5.0551,4.1194,-1.1561,1.4673,-1.0042,0.9262,1.2372],[-4.9956,4.1258,-1.1459,1.1325,-0.9975,-0.8651,1.6021],[-4.9473,4.1173,-1.1424,0.6929,-0.4947,-0.6751,1.5859],[-4.9376,4.1574,-1.1398,1.7194,-0.8297,0.868,1.7478],[-5.0668,4.1183,-1.1556,2.0347,-0.9015,-0.1612,1.051],[-4.9272,4.2306,-1.24,1.1662,-0.8989,0.6884,1.1713],[-4.7282,4.4714,-1.2655,1.4592,0.4183,-0.1407,1.0522],[-4.7093,4.512,-1.2719,1.3084,0.6529,0.1973,0.9703],[-4.9082,4.0173,-1.0325,0.7845,-0.7185,0.6066,0.9414],[-4.9241,4.0077,-1.0098,0.6661,-1.3974,0.2857,1.3127],[-4.8809,4.0023,-0.9812,1.437,1.2149,-0.9854,1.9101],[-4.8731,3.9987,-0.9812,2.045,1.2256,-0.1571,1.6379],[-4.8572,4.0134,-0.9712,1.8607,0.9296,-0.0582,1.2154],[-4.7275,4.0897,-1.0053,1.1644,-0.6816,-0.7539,1.7374],[4.5253,3.4604,-1.1205,0.9349,-1.1835,0.9196,1.8924],[4.4664,3.502,-1.02,0.7192,-0.2308,-0.3998,1.3169],[4.4175,3.5038,-0.9671,1.1014,0.8651,-0.8404,1.2994],[4.3329,3.3143,-1.2393,0.7426,0.4461,-0.8944,1.6768],[4.1621,3.4602,-1.1703,1.9821,1.0969,-0.7,1.1368],[4.2594,3.3977,-1.2421,0.8748,-0.3041,-0.3982,1.9213],[4.0502,3.666,-1.1257,0.7671,-1.1751,0.8841,1.0421],[4.2009,3.1933,-1.2606,1.1197,1.4316,-0.5447,1.0337],[4.1386,3.216,-1.1989,1.3737,0.6197,-0.4177,1.8293],[4.1048,3.2787,-1.1873,0.9194,0.3089,-0.2595,0.9328],[3.6109,4.0827,-1.2684,0.8964,1.2281,-0.7506,1.3903],[3.5872,4.0688,-1.3453,2.2465,0.3421,0.7196,1.5546],[3.576,4.0644,-1.3269,0.8457,-1.3546,-0.7702,1.2004],[3.5736,4.0459,-1.3879,1.5274,-0.0146,-0.4884,0.9324],[3.2733,4.7148,-0.9747,1.3245,0.8852,-0.2922,1.1422],[3.1973,4.8014,-1.0264,0.9412,-1.0081,0.4069,1.4962],[3.1472,4.8663,-1.013,0.7066,1.3643,-0.5947,1.8435],[3.3423,4.7319,-0.8731,2.172,-0.3697,-0.8012,1.4103],[3.0713,4.7524,-1.0339,0.6449,-0.7469,-0.2025,0.9833],[3.2827,3.9774,-1.3106,1.1466,1.0153,-0.8925,1.6083],[3.258,3.9343,-1.3469,2.2121,-1.2137,0.8881,0.9445],[3.2263,3.9407,-1.3938,0.5349,-0.8768,-0.8571,1.3293],[3.182,3.947,-1.445,1.819,-0.5741,-0.3857,0.9766],[3.0142,4.0663,-1.5422,1.8146,1.0525,0.077,1.6404],[3.0013,4.1042,-1.5337,2.0781,0.4694,-0.6071,1.2544],[2.9329,4.2848,-1.5378,1.6203,-0.1509,-0.5672,1.3897],[2.8579,4.4341,-1.5355,1.537,-0.5444,0.8889,1.2462],[2.8942,4.2831,-1.5487,1.8254,-0.9063,-0.4152,1.541],[2.8194,3.8217,-1.7499,1.1023,0.1692,0.9378,1.7162],[2.6295,3.8212,-1.8218,1.5582,1.2408,-0.929,1.6596],[2.6959,3.8251,-1.8235,1.6989,-0.0843,0.7178,1.2],[2.5908,3.848,-1.8353,0.7774,1.0292,-0.5815,1.0507],[2.658,4.253,-1.0521,0.4603,1.2081,-0.1425,0.9529],[2.6901,4.2489,-1.06,1.4618,1.3961,-0.8031,1.7658],[2.6288,4.2248,-1.0488,0.88,1.1092,-0.2302,1.573],[2.6101,4.2377,-1.0716,1.1517,-0.007,-0.1474,1.3279],[2.5245,4.2656,-1.1179,1.8921,-0.3924,0.1853,1.4378],[2.4294,4.2968,-1.1475,1.5073,-0.9031,-0.7225,1.8962],[2.4709,4.2526,-1.0984,1.6656,1.2212,-0.3723,0.9555],[2.538,4.637,-1.0915,1.295,-0.9062,-0.1271,1.1116],[2.5862,4.5616,-1.1035,1.8919,-0.3601,-0.9715,1.8835],[2.5286,4.7403,-1.0258,0.5501,0.3591,0.3117,1.9235],[2.4733,4.9668,-0.9697,2.0344,-0.2262,-0.6003,1.8873],[2.4858,4.7507,-1.1409,0.6257,-0.7282,0.7254,1.664],[2.3666,4.7736,-1.0506,0.7687,1.1635,0.748,1.3454],[2.3805,4.7545,-1.0602,1.8564,1.3406,-0.267,0.9874],[2.3734,4.821,-1.0585,0.4356,-0.0037,-0.5102,1.7086],[2.3438,4.836,-1.0778,1.7518,-0.6264,-0.2746,0.9382],[2.2618,4.058,-0.9933,0.799,1.2093,-0.1712,1.3833],[2.1365,3.9953,-0.9973,0.5726,-1.0873,-0.8499,1.5069],[2.1536,3.9996,-0.9971,1.2463,-1.0488,-0.7136,1.5209],[2.1156,4.0252,-0.9631,2.2184,0.9042,0.4727,1.7752],[2.1019,4.0223,-0.9626,0.7449,0.6862,-0.6855,1.5786],[2.1131,4.1858,-1.1598,1.125,-0.8598,-0.6653,1.5534],[2.1347,4.0992,-1.127,1.3429,1.0071,-0.6091,1.0932],[2.1524,4.118,-1.1617,1.5233,-0.4534,-0.9558,1.7043],[2.0555,4.2764,-1.1226,1.7774,-1.3934,-0.8896,1.8038],[2.062,4.3396,-1.0824,1.9579,0.2317,-0.7832,1.788],[1.9587,4.5989,-1.0572,2.0835,-1.0845,0.4347,1.0121],[1.9471,4.0781,-1.2948,0.6701,0.8446,-0.0303,1.2419],[1.9277,4.0734,-1.3143,0.9994,-0.8844,-0.2942,1.1848],[1.9014,4.0702,-1.2328,0.6644,0.5377,0.6731,1.4516],[1.8376,4.1135,-1.2399,0.7198,-0.8074,0.0022,1.5362],[1.5432,4.3566,-0.7766,0.6715,-0.8689,-0.8054,1.486],[1.5484,4.3593,-0.7631,1.9751,-1.1781,0.7228,1.689],[1.5843,4.3634,-0.7593,1.9499,-0.1558,0.8591,1.4158],[1.4691,4.3116,-0.8075,0.9833,-0.2523,0.8677,0.9557],[1.3444,4.3011,-0.8514,2.0738,-1.3947,0.2134,0.9897],[1.4222,4.6496,-0.7462,0.6687,-0.6425,0.4562,1.0179],[1.4056,4.6409,-0.7501,0.8302,-0.7692,0.5526,1.7218],[1.2416,4.8444,-0.7651,1.047,-0.1979,-0.1433,1.5302],[1.1706,4.8796,-0.776,0.5162,-0.9853,-0.4405,1.0295],[1.3305,4.7887,-0.6744,0.9297,1.0524,-0.9817,1.7119],[1.3144,4.7479,-0.7338,0.9624,-0.9421,0.5814,1.715],[1.292,4.7426,-0.7768,2.0537,0.3157,-0.2544,1.6131],[1.2287,4.7255,-0.8376,1.5806,0.9805,0.5437,1.4891],[1.2192,4.7494,-0.8498,0.3852,1.1348,0.8266,1.7018],[1.2511,4.7554,-0.8618,0.7649,0.2255,-0.005,1.1097],[4.75,3.6635,-1.2711,1.0197,-0.6702,0.528,1.72],[4.7434,3.6448,-1.2209,0.7185,1.2115,-0.4914,1.0472],[4.6902,3.6632,-1.3466,0.6334,-1.0737,-0.6618,1.4071],[4.3411,4.53,-0.9994,1.0994,-0.2868,-0.5017,1.6511],[4.3592,4.4284,-1.0405,0.4785,-1.1577,0.7994,1.1091],[4.364,4.4661,-1.0371,0.8432,-0.657,0.3755,1.4802],[4.5293,4.5701,-1.3256,0.9283,0.0614,-0.889,1.3],[4.5162,4.5749,-1.3677,1.7443,-0.8224,0.3344,1.1434],[4.4267,4.5434,-1.2817,0.601,-1.0717,-0.0389,1.2954],[4.3803,4.5487,-1.2264,0.8748,1.2661,0.16,1.6847],[4.3779,4.6078,-1.191,0.4722,0.2373,0.9001,1.5788],[4.3538,5.2229,-1.5522,0.6479,-0.9593,-0.1052,1.6353],[4.369,5.2284,-1.5069,1.4359,0.3359,0.2821,1.4105],[4.3737,5.207,-1.5117,0.7265,0.4526,0.4941,1.5782],[4.2625,5.3533,-1.3788,0.4028,0.6559,0.4756,1.1467],[4.3397,5.526,-1.7526,2.2558,-1.0694,-0.7871,1.4178],[4.2621,5.4497,-1.7545,1.2489,-0.6853,-0.0137,1.9274],[4.337,5.4982,-1.7242,0.8279,1.1699,-0.4836,1.7089],[4.1106,5.421,-1.7401,0.4983,1.1102,-0.2747,1.6473],[4.0233,5.4165,-1.7928,0.5021,-0.1109,0.1936,1.6205],[4.0442,5.4313,-1.7966,1.9174,-0.8425,-0.3473,1.8623],[3.8879,4.0991,-1.3217,1.5563,-0.8935,-0.5137,1.716],[3.8022,4.0689,-1.4421,0.6943,0.6807,0.9316,1.7814],[3.7343,4.0972,-1.5552,1.238,1.3081,-0.9461,1.2907],[3.5856,4.0976,-1.0914,1.7758,-0.7174,-0.0339,1.4631],[3.5569,4.1002,-1.074,0.6311,-1.2347,-0.9526,1.222],[3.5499,4.1031,-1.0433,1.5935,1.1031,0.804,1.1187],[3.4495,4.2572,-0.9378,1.3417,0.8853,-0.0079,1.9504],[3.4752,4.2243,-1.0016,1.1811,-0.8088,0.9004,1.2566],[3.38,4.3573,-0.9154,1.1933,-1.165,-0.2716,1.9271],[3.4873,3.9821,-1.0847,1.8914,-0.973,0.8902,1.4494],[3.5093,3.9845,-1.0641,1.3903,1.4274,0.0661,1.0809],[3.4399,3.9715,-1.0632,1.2448,0.7072,-0.9368,1.9177],[3.3953,3.9634,-1.0924,1.7461,1.3727,-0.0323,1.363],[3.4455,3.967,-1.0923,0.9399,-1.0435,-0.4425,1.5155],[3.3546,4.5676,-1.3332,1.6027,0.038,0.9294,1.2487],[3.3264,4.5885,-1.3592,1.0771,-0.3982,-0.6946,1.1799],[3.3196,4.5777,-1.3189,1.5455,1.1028,-0.0124,1.538],[3.3013,4.5826,-1.349,0.9157,0.1665,0.0169,1.3513],[3.2359,4.6057,-1.4204,2.0242,-0.31,0.602,1.9189],[3.1631,4.644,-1.4425,0.6596,0.4316,0.9333,1.4745],[3.1328,4.6467,-1.4463,1.9451,1.1179,0.412,1.9061],[3.1167,4.6724,-1.4937,2.2015,-1.0134,-0.8649,1.1001],[3.1074,4.9241,-1.1665,1.4051,-0.2672,-0.2139,1.7132],[2.9769,5.0612,-1.0857,0.378,0.5459,-0.3884,1.6262],[2.8335,5.2964,-1.0479,1.6696,-1.0867,-0.9558,1.7155],[2.9134,4.9749,-1.0379,0.4819,-0.1684,-0.843,0.92],[2.8836,4.9725,-1.0499,1.8144,-0.9828,0.6063,1.624],[2.8038,4.9504,-1.021,0.4429,-0.2623,0.0518,0.9691],[2.7787,4.9739,-0.9968,1.2144,0.2169,-0.2124,1.886],[2.7391,4.9599,-1.0203,2.0391,-1.1329,-0.024,1.6116],[3.055,4.7957,-1.8109,1.3591,0.1069,-0.3612,1.3106],[2.9604,4.7913,-1.7504,1.5863,-0.0659,-0.7581,1.5417],[2.8563,4.7826,-1.6934,0.5428,0.3213,-0.4951,0.9219],[2.8241,4.7182,-2.1187,1.7895,-0.9782,-0.8758,1.1375],[2.7931,4.7551,-2.0971,0.6131,1.3803,0.7756,1.4834],[2.666,4.9498,-2.0788,1.1262,-1.1336,0.1814,0.9924],[2.6796,4.9679,-2.0402,0.7422,0.6697,-0.9037,1.2207],[2.6556,5.036,-2.0725,0.9371,-0.647,-0.5243,1.9062],[2.6926,4.9888,-2.0604,1.8631,-0.0287,-0.0563,1.071],[2.7171,4.6427,-2.1885,0.8303,1.025,0.1576,1.0693],[2.7189,4.6235,-2.1796,1.9595,-0.4381,0.6448,1.0562],[2.6522,4.6135,-2.0511,0.7726,0.3385,-0.1655,1.4917],[2.6186,4.6322,-2.071,1.5989,-0.7688,0.9657,1.5239],[2.5681,5.1457,-1.8497,0.7714,0.5469,0.7159,1.7708],[2.5461,5.1462,-1.8562,1.1191,0.6193,-0.8702,1.3112],[2.213,5.6008,-2.0048,2.2576,0.0218,-0.8356,1.6533],[2.128,5.7148,-1.9337,0.5438,-0.0124,0.7959,1.6037],[2.0451,5.8328,-1.8935,0.5549,-0.5817,-0.6302,1.2702],[2.1096,5.627,-2.0838,1.0822,0.1742,0.6496,1.4786],[1.9464,5.5856,-2.0441,1.8621,1.3944,-0.4638,1.2569],[2.0026,5.5946,-2.0321,2.2292,0.7146,0.1525,1.6725],[1.9686,5.6156,-2.0552,1.9085,-1.366,-0.9811,1.3593],[1.9266,5.6003,-2.0235,0.4993,1.0589,0.5028,1.5053],[2.041,5.2383,-1.8747,1.3871,-1.2559,0.961,1.6754],[2.0637,5.2094,-1.8802,1.394,-0.2785,0.7268,1.7634],[1.9566,5.1767,-1.8975,2.157,0.2364,-0.4325,0.9614],[1.853,5.1652,-1.9386,0.404,-1.4371,-0.6172,1.0178],[1.8436,5.1664,-1.9769,1.8128,-0.5598,0.4198,1.8308],[1.9028,5.35,-1.7496,2.0924,-0.0575,-0.3153,1.0337],[1.9334,5.3213,-1.756,2.1979,0.3491,-0.0563,0.947],[1.7557,5.4875,-1.6338,1.502,0.8193,-0.63,1.6524],[1.7643,5.4415,-1.6891,0.669,-0.9689,-0.0875,1.3488],[1.5867,5.7211,-1.5175,0.7079,-1.0835,-0.0112,1.3576],[1.7138,5.2594,-1.7702,2.023,-1.0453,0.9113,1.2716],[1.6983,5.227,-1.7744,0.4366,-0.5678,0.598,1.244],[1.4461,5.2385,-1.835,0.772,-1.0209,-0.5251,0.993],[4.8947,2.846,-1.2454,1.5454,0.3607,-0.9639,0.9729],[4.9202,2.8692,-1.2664,2.2451,-0.5327,0.593,1.1862],[4.8571,2.8325,-1.2991,1.901,-0.3956,0.3689,0.9194],[4.805,2.8296,-1.2976,1.847,0.7837,0.5704,1.7375],[4.747,2.8745,-1.4104,1.508,-0.5613,-0.47,1.1364],[4.7859,2.9118,-1.3125,1.05,1.3618,0.6955,1.6101],[4.6579,3.1791,-1.1494,0.7048,0.7751,-0.7431,1.2696],[4.6473,3.1757,-1.1722,0.8747,-0.6576,0.2309,1.1956],[4.5846,3.3395,-1.0973,0.6851,-0.7192,-0.7759,1.8452],[4.5637,3.364,-1.0844,2.0964,-1.0871,-0.2169,1.3075],[4.571,2.9065,-1.4542,2.221,-0.1969,0.0125,1.5286],[4.3243,2.9798,-1.2054,0.4483,-0.907,-0.0109,1.7706],[4.2905,2.9847,-1.1544,0.9902,-0.0602,-0.0808,1.5627],[4.1509,3.0493,-1.0627,1.8266,0.5812,-0.1779,1.496],[4.3145,3.2094,-1.3853,1.3996,0.5188,-0.3777,1.8275],[4.3406,3.1867,-1.3826,0.9238,0.3995,0.9524,1.8299],[4.1052,3.3432,-1.3995,2.1654,0.9618,0.889,1.5938],[4.0118,3.4746,-1.4314,1.8316,-1.1229,-0.266,1.2216],[4.2037,3.42,-1.5534,2.0827,-0.5928,0.6286,1.0871],[4.0161,3.3451,-1.6328,2.2591,0.7091,0.1774,1.1907],[3.918,3.3851,-1.7128,1.675,0.8484,-0.0637,0.9311],[4.1359,2.5324,-0.8585,0.9096,0.4947,0.5332,1.5336],[4.1732,2.5476,-0.8984,1.0567,-0.2864,0.7933,1.353],[4.0902,2.5138,-0.8914,0.7366,-0.8202,-0.1385,1.6324],[3.94,2.5463,-0.8889,2.0796,-0.9837,0.1823,0.9878],[3.8796,2.5685,-0.8581,1.5891,1.0095,0.1019,0.9744],[4.0165,2.6063,-0.7623,0.7608,-0.7258,-0.1255,1.0392],[4.0542,2.5865,-0.7532,1.6161,0.106,0.7849,1.1082],[3.9657,2.7109,-0.6976,1.0149,-1.2539,0.2009,1.3246],[3.9191,2.8845,-0.6075,0.5579,-1.0789,0.1219,0.9278],[3.7855,2.433,-0.5802,1.8557,0.8995,-0.8517,1.8136],[3.6138,2.4172,-0.4929,1.2257,1.174,-0.8968,1.34],[3.6362,2.3908,-0.4972,1.2014,1.1113,0.2437,1.0559],[3.4537,2.4717,-0.4301,0.5893,0.9931,-0.7918,1.0405],[3.4781,2.4875,-0.4299,1.4897,0.4605,-0.7736,1.4535],[3.4651,2.3087,-0.8157,0.7598,1.1294,-0.9182,1.71],[3.3692,2.2234,-0.8273,2.1453,-0.6835,0.1323,1.7321],[3.339,2.211,-0.8262,2.0078,-0.7695,0.1582,1.8021],[3.2786,2.2573,-0.7944,0.9251,1.2961,0.939,1.3926],[3.1225,2.6981,-0.787,1.643,-1.0791,0.5374,1.8631],[3.0372,2.855,-0.6077,1.8558,0.4399,-0.3456,1.6516],[3.0043,2.9318,-0.5608,0.3634,0.3474,-0.0673,1.6699],[2.9546,2.9587,-0.5544,0.7428,1.3414,-0.1298,1.6398],[2.8384,2.7721,-0.9815,2.1519,0.8364,0.3561,1.7768],[2.8556,2.773,-0.9797,2.2089,-1.1794,0.0891,1.5063],[3.1033,1.8358,-0.7237,1.7079,0.2243,0.9123,1.4896],[3.0584,1.8436,-0.7127,0.6799,0.7133,0.7944,1.1453],[2.9955,1.7948,-0.7616,1.0776,-0.4546,0.8791,0.9942],[2.8751,1.7894,-0.7702,0.7272,1.3597,0.3885,1.4768],[2.818,1.8115,-0.7815,2.0816,0.5974,0.8857,1.4806],[2.7634,2.0275,-0.8023,1.778,0.703,-0.67,1.0349],[2.6467,2.3096,-0.9049,0.5415,1.0841,0.1892,1.3236],[2.6941,2.2194,-0.9108,0.6654,-0.7259,-0.5668,1.5224],[2.6108,1.8598,-0.8231,1.8633,-0.3291,0.6442,1.4215],[2.644,1.8873,-0.7873,1.8537,-0.8725,-0.4205,1.3495],[2.4812,1.9033,-0.9018,0.3882,1.4024,0.7173,0.9586],[2.405,1.9686,-1.0228,0.9867,0.1127,-0.5835,1.2221],[2.3911,1.9429,-1.0354,1.9336,-0.8505,-0.4587,1.4847],[3.422,4.1511,-1.1898,0.6942,1.3319,0.7755,1.3026],[3.3825,4.1627,-1.2014,1.3073,1.1842,-0.4949,1.4105],[3.3532,4.1596,-1.2104,1.6995,1.018,0.1906,1.876],[3.3112,4.1555,-1.2455,1.0088,1.2234,0.3106,1.8979],[3.2241,4.2241,-1.3553,1.3235,0.0266,-0.6219,1.7033],[3.2219,4.2875,-1.0654,1.4181,-0.8392,-0.9621,1.4067],[3.2181,4.3114,-1.0576,1.4561,-0.6931,-0.8037,1.7217],[3.1368,4.4747,-0.9744,0.3849,-1.0078,0.5767,1.6384],[3.0921,4.6607,-0.897,2.1305,-0.8144,-0.1393,1.7221],[3.109,4.5928,-0.928,1.092,-0.9163,0.0891,1.668],[2.9348,4.2398,-1.014,0.5481,-0.0422,0.963,1.2878],[2.7538,4.1916,-1.0092,1.2554,1.4033,0.0936,1.3454],[2.7889,4.2037,-1.0213,1.2534,-0.1703,-0.3817,1.734],[2.7264,4.2116,-1.0215,1.9975,0.2115,0.1184,1.8712],[2.6763,4.2073,-1.0573,1.7089,-0.9086,-0.4491,1.1151],[2.7451,4.3142,-1.0509,1.6977,0.5618,0.5045,1.9453],[2.7261,4.3798,-1.0637,0.8785,0.518,-0.6734,1.8877],[2.6257,4.5715,-1.0751,1.4134,1.0347,0.9583,1.4049],[2.5962,4.6212,-1.1005,1.5135,-1.3043,0.4724,1.3881],[2.6217,4.6861,-1.0808,0.542,0.3251,-0.0878,1.0478],[2.5863,4.7605,-1.1175,0.654,-0.5126,-0.6759,0.9598],[2.5557,3.9603,-0.9522,1.2406,0.4709,-0.2154,1.533],[2.5255,3.9199,-0.996,0.493,-0.222,0.0852,1.1502],[2.4968,3.9146,-1.0205,2.066,-0.1663,0.3252,1.1225],[2.4701,3.9269,-0.9893,0.9988,0.9262,0.7047,1.8686],[2.4286,3.9631,-1.0813,1.065,0.0991,0.6355,1.8114],[5.1924,3.3532,-0.9415,0.7202,0.2763,0.8182,1.8229],[5.1963,3.3527,-0.9846,1.0368,-0.5094,0.4887,1.0246],[5.0976,3.3241,-0.8766,0.9706,0.3802,-0.8796,1.4237],[4.9903,3.3627,-0.8362,1.6365,-0.1121,-0.1007,1.4954],[4.8787,3.3119,-1.1173,1.7666,-1.0419,0.4261,1.8532],[4.9068,3.2653,-1.1062,1.238,-0.9198,-0.5569,1.7061],[4.7969,3.5298,-1.122,1.1979,-1.3601,-0.2818,1.2082],[4.7524,3.7332,-1.135,1.4885,-0.8464,0.0773,1.4918],[4.7674,3.2131,-1.0793,1.2207,0.8733,-0.7127,1.6705],[4.7509,3.1834,-1.0743,0.5217,0.8618,0.5083,1.4081],[4.7873,3.236,-1.1239,1.7833,-0.6229,-0.2944,0.9275],[4.731,3.1376,-1.0828,1.2523,0.3276,0.0334,1.4024],[4.7459,3.1502,-1.098,0.6872,-0.1108,0.773,1.6994],[4.6466,3.1334,-1.1242,1.3269,-1.293,-0.4141,1.4761],[5.2141,3.8092,-0.8928,0.6502,-0.2766,-0.298,1.6967],[5.1445,3.8602,-0.9059,0.4986,-0.3742,-0.9563,0.9742],[5.1669,3.8108,-0.9066,1.4244,-0.5482,0.3784,1.5317],[4.9007,4.147,-0.9746,1.3435,-1.2052,0.7509,1.4479],[4.8418,4.1986,-0.9419,1.6901,-1.042,0.3713,1.4649],[4.9026,4.1525,-0.9696,1.6602,-0.5626,-0.5164,1.6291],[4.7748,4.3533,-0.86,1.9487,0.0694,-0.3899,1.1603],[4.7765,4.3376,-0.8843,2.0356,-0.3755,-0.2591,1.4432],[4.7867,4.2541,-1.0692,0.6969,0.5898,0.2961,1.0514],[4.7541,4.2392,-1.1255,0.8142,-0.2806,-0.3551,1.6779],[4.6716,4.184,-1.1843,2.2179,-0.4318,-0.6135,1.8544],[4.6747,4.1833,-1.181,0.4725,-0.2786,-0.2041,1.3535],[4.5486,4.1693,-1.2413,1.0928,1.1924,0.8534,1.0017],[4.5441,4.1622,-1.2814,1.8688,-0.9917,-0.5025,1.5981],[4.5526,4.1799,-1.2941,1.2128,-0.1998,-0.8513,1.4047],[5.314,4.3312,-0.7358,0.4458,-1.4313,-0.8551,1.5004],[5.2248,4.2967,-0.8023,1.5951,0.6771,-0.4456,1.8884],[5.1847,4.2955,-0.8371,0.6324,1.3101,0.635,1.1638],[5.1357,4.3399,-0.9443,1.1999,0.0676,0.2716,1.3623],[5.2089,4.409,-0.6867,2.0824,0.2783,-0.8317,1.7368],[5.0942,4.6172,-0.5872,1.193,0.6037,-0.0789,1.7519],[5.0506,4.2226,-0.6896,0.8209,0.4148,-0.2468,1.7378],[4.9935,4.2011,-0.6985,0.7916,-0.4257,0.3617,1.5803],[4.9619,4.1959,-0.6558,1.3008,0.8379,-0.0496,1.7325],[4.8496,4.1899,-0.6587,1.8432,-0.5183,0.8457,1.0745],[5.282,4.9021,-0.4536,1.9112,-0.0103,-0.3292,0.989],[5.2356,4.9025,-0.4434,1.8365,1.3218,-0.2256,1.8051],[5.1158,4.822,-0.3446,0.535,-1.2151,0.0054,1.2771],[5.1156,4.7963,-0.3081,1.6175,0.9259,0.6088,1.4186],[5.0877,4.8031,-0.3041,0.3748,1.1851,-0.7785,1.7935],[5.0453,4.8359,-0.2909,2.046,-1.4319,0.4127,1.7685],[5.1786,5.1954,-0.3695,1.5943,0.5041,0.0264,1.5583],[5.1672,5.2204,-0.4025,1.7045,-0.3185,-0.0006,0.9363],[5.1431,5.2635,-0.369,1.671,0.4747,0.5929,0.9433],[5.0536,5.4165,-0.3835,1.5478,-0.3334,0.8198,1.8976],[5.0861,5.3561,-0.381,0.5516,0.0311,-0.4956,1.6066],[4.9241,5.6423,-0.3008,1.6382,0.9617,0.3913,1.9384],[4.9242,5.6857,-0.3332,1.2588,-0.5911,0.6395,1.7814],[5.0139,5.5667,-0.2801,1.5859,-0.4933,-0.0319,1.8778],[4.8634,5.478,-0.2322,0.4938,0.2456,0.83,1.5608],[4.826,5.4676,-0.2469,0.6282,0.0222,-0.0983,1.2702],[4.7326,5.4988,-0.273,1.0523,-0.4124,0.9173,0.9661],[5.3698,4.9486,-0.4208,0.7564,0.2243,-0.8038,1.9132],[5.1267,4.8814,-0.4921,1.3605,1.1041,-0.5417,1.806],[5.094,4.9213,-0.5215,0.7929,-1.4226,-0.9877,1.7862],[5.1268,5.0298,-0.3018,0.4383,-0.1521,0.6678,1.6691],[5.1924,4.9564,-0.2391,1.1468,0.0482,0.4829,1.5898],[5.0618,5.1387,-0.3435,1.5463,-0.5689,-0.3627,1.7229],[4.9928,5.2248,-0.3701,1.515,-0.8064,-0.8141,1.4502],[5.0217,5.1806,-0.3133,1.5026,0.8956,0.186,1.2534],[4.935,5.3785,-0.3574,0.4255,0.6575,0.9146,1.3611],[5.0596,4.8081,-0.0402,2.1359,0.4138,-0.5658,1.4599],[4.9907,4.7969,-0.0197,1.4829,0.1136,0.8067,1.3781],[4.9036,4.7432,-0.0049,0.5082,0.0407,-0.0841,0.975],[4.793,4.7962,-0.008,1.3003,-0.7201,0.6186,1.4185],[4.8719,4.7629,0.0179,1.1686,0.6474,0.7215,1.4517],[-4.2461,2.9899,-1.7617,1.3581,-0.851,0.1441,1.3195],[-4.1089,2.9784,-1.899,1.6355,-0.4548,0.7765,1.1966],[-3.984,2.7782,-2.1761,0.7139,0.3884,0.6659,1.4969],[-3.9294,3.3036,-1.5544,1.8575,-0.3728,-0.5818,1.5326],[-3.7804,3.41,-1.7695,0.67,0.826,0.4313,1.0203],[-3.5689,3.7124,-1.4016,1.6827,0.0509,-0.1113,1.5293],[-3.58,3.1941,-1.6355,2.3164,1.0971,-0.1056,1.3658],[-3.4484,3.1882,-1.6295,0.9761,0.2457,-0.2077,1.6362],[-3.4357,3.1999,-1.6243,1.7181,-0.6577,-0.2544,1.5814],[-3.4762,3.2367,-1.6378,1.5428,-0.3872,-0.2851,1.2587],[-3.1864,3.3324,-1.6967,2.1504,-0.8399,0.7666,1.0685],[-3.1924,3.2427,-1.7177,0.5362,0.029,0.3148,1.6611],[-3.1439,3.1799,-1.7295,1.2973,1.027,-0.4521,1.2145],[-2.984,3.1536,-1.6704,0.7454,-1.131,-0.6584,1.5519],[-3.0359,3.4998,-1.8762,2.0733,-1.107,0.8848,1.3868],[-2.9227,3.3818,-1.9065,1.0895,0.247,0.7873,1.2758],[-2.713,3.4885,-2.0857,2.2782,0.5761,0.8925,1.6686],[-2.7495,3.9201,-1.9926,2.0505,-0.0096,-0.4739,1.2292],[-2.7695,3.7466,-2.0011,1.9787,0.978,0.6357,1.6058],[-2.6194,3.9906,-1.9977,1.2006,-0.6884,-0.7859,1.1706],[-2.5522,3.9977,-1.9522,2.2432,-0.4426,0.1997,1.2516],[-2.3706,3.8857,-1.7969,0.9942,-0.5476,-1.0271,1.4498],[-2.2823,3.9755,-1.8322,1.6896,0.6748,0.2269,1.4],[-2.657,3.2103,-1.5291,2.2351,-0.7638,-0.1757,1.3808],[-2.5091,3.1326,-1.4613,0.9456,0.7015,0.9507,1.0623],[-2.4209,2.944,-1.4855,0.9483,-0.1376,0.6901,1.4366],[-2.3955,2.8757,-1.5786,1.8962,0.3788,-0.4702,1.2822],[-2.463,3.4902,-1.279,0.8015,-1.1378,1.0516,1.6064],[-2.3033,3.4548,-1.4067,2.1229,0.8212,0.8216,1.2411],[-2.0933,4.0449,-1.3856,1.2079,-0.2593,-0.7878,1.0848],[-2.0257,4.2858,-1.2276,1.0831,-0.772,-0.865,1.4915],[-2.1253,4.3909,-1.2261,1.036,-0.0796,0.8794,1.2657],[-4.753,3.1232,-1.9662,2.3003,0.2033,-1.0458,1.1446],[-4.6874,3.7336,-2.3135,0.5432,-0.1927,-1.0768,1.1447],[-4.6353,3.8996,-2.3814,1.8943,0.4736,-0.118,1.5041],[-4.5083,4.0961,-2.3746,2.1348,-0.3183,0.5989,1.4211],[-4.5825,4.0369,-2.3934,1.8354,-0.4696,0.1463,1.6365],[-4.5657,4.0014,-2.3753,1.1841,-1.0377,-0.4555,1.4755],[-4.3613,4.0443,-2.3169,0.9517,0.628,0.7043,1.3982],[-4.4663,4.7439,-2.3849,0.9514,-0.2075,-0.4162,1.4313],[-4.2749,4.942,-2.4675,1.2944,0.6178,-0.6982,1.3373],[-4.2341,4.9436,-2.4263,1.8422,-1.0248,-0.3505,1.3159],[-4.1706,5.114,-2.3485,0.5695,0.694,0.9113,1.5102],[-4.186,4.8543,-2.6416,1.8325,-0.8043,-0.5431,1.309],[-3.7945,2.9972,-1.8986,1.2378,-0.9411,-0.9619,1.6637],[-3.6055,3.1929,-1.8026,2.0513,-0.8686,0.4083,1.6127],[-3.4704,3.0992,-1.7845,1.0731,0.9779,0.8308,1.2641],[-3.3216,3.0214,-1.8294,1.6305,-0.6426,-1.0217,1.4193],[-3.7202,3.7026,-1.8483,1.308,-1.1307,-0.6349,1.1897],[-3.2751,4.0581,-1.6899,0.6285,-0.3618,-1.0116,1.3283],[-3.2839,3.689,-2.3838,2.1964,-0.9469,0.9468,1.603],[-3.2387,3.5574,-2.4576,1.6966,-0.9946,-0.716,1.3144],[-3.0916,3.8055,-2.3322,2.0747,-1.03,-0.3082,1.0087],[-3.1115,3.736,-2.3928,0.9127,-0.3778,-0.9318,1.0079],[-3.0142,3.9383,-2.2654,1.8208,0.0399,0.456,1.2124],[-2.9705,3.512,-2.7929,1.3704,-0.9044,-0.3106,1.2363],[-2.98,4.0425,-2.2686,0.9821,-1.0731,-0.0761,1.149],[-2.463,4.5302,-2.0404,1.9273,0.8226,-0.4626,1.4414],[-2.5219,4.7532,-2.1988,2.3079,-0.3892,-0.2535,1.339],[-2.3308,4.6567,-2.1186,1.4891,-0.0891,-0.567,1.2111],[-2.6639,3.7089,-2.4998,1.8595,0.8372,0.6812,1.3471],[-2.661,3.6733,-2.4296,2.1939,-0.0739,-0.0319,1.3425],[-2.6369,3.5864,-2.4547,2.0808,0.9901,-0.8326,1.2974],[-2.5237,3.6672,-2.5972,0.7849,-0.3601,0.8955,1.0788],[-2.6737,3.7324,-2.491,0.5467,-0.2519,0.0157,1.5699],[-2.3745,4.1911,-2.29,0.9807,0.9839,-0.7213,1.028],[-2.3169,3.3941,-2.4533,2.2181,-0.2314,0.9789,1.6759],[-2.3749,3.499,-2.4588,0.5566,-1.1116,0.4564,1.2486],[-2.206,3.4134,-2.4204,1.6857,1.0536,0.6183,1.5837],[-4.9492,2.3877,-2.1041,1.5511,-0.7798,-0.9157,1.2866],[-4.9514,2.3237,-2.1276,0.7231,-0.3667,0.0202,1.4695],[-4.5131,2.876,-1.9822,1.8189,0.6394,-0.117,1.6562],[-4.3936,2.2748,-2.2802,2.2952,-0.6534,0.3336,1.5159],[-4.3377,2.4194,-2.3022,2.1802,0.107,0.4363,1.669],[-4.4114,2.5298,-1.9571,0.6894,-0.3595,0.8373,1.0491],[-4.3417,2.495,-2.0388,1.7888,-0.7399,-0.569,1.0933],[-4.2417,2.9542,-2.2325,1.9445,-0.483,-1.041,1.1405],[-4.0509,3.1781,-2.236,2.2943,0.5004,-0.5769,1.1293],[-3.9132,3.2924,-2.2833,2.2079,0.1203,0.5571,1.2664],[-3.9431,3.1598,-2.2061,0.8435,0.5839,0.3674,1.2012],[-3.7254,3.2597,-2.3148,0.6833,0.1416,1.0636,1.0612],[-3.7734,3.2237,-2.2646,1.3011,-0.4956,-0.7832,1.5171],[-4.2798,2.2535,-1.8771,1.0166,1.0136,0.5087,1.2129],[-4.2546,2.1261,-1.8548,1.1806,-0.2063,-0.6576,1.2801],[-4.0031,2.2175,-1.914,2.1574,-0.752,-0.9394,1.4316],[-4.0031,2.4042,-1.9709,2.1053,0.4483,-0.2165,1.0283],[-3.9226,2.4085,-1.8649,1.3778,-0.0721,0.3472,1.2709],[-3.966,2.0271,-1.9146,1.8818,-0.1853,-0.3572,1.1291],[-3.9181,2.009,-1.8811,0.6064,0.16,-0.6737,1.5907],[-3.4374,2.1831,-1.8774,0.8098,-1.0062,-0.901,1.5218],[-3.5648,2.6454,-2.0522,1.7272,0.676,0.7123,1.096],[-3.3479,2.8525,-2.2115,1.1514,-0.1751,0.0837,1.2561],[-3.3089,2.7719,-2.3682,0.8258,0.1238,0.1781,1.5478],[-3.4355,1.8407,-1.4916,1.8884,-1.0967,0.5166,1.3739],[-3.3389,1.8121,-1.4572,0.6196,0.4769,0.7994,1.4516],[-3.2045,1.6812,-1.8836,2.2708,-0.1322,-0.1076,1.3778],[-3.186,1.825,-1.9583,2.1524,1.0292,0.3241,1.2871],[-2.9186,2.0846,-1.8891,0.7059,-0.7279,0.348,1.2208],[-2.9958,1.6108,-2.0539,1.5967,0.6412,0.3557,1.0875],[-3.7354,3.2582,-1.711,2.3045,0.3469,-0.3752,1.3376],[-3.5345,3.276,-1.687,1.926,-0.7035,-0.1706,1.3479],[-3.0609,3.6034,-1.6641,1.2231,-1.0512,0.59,1.5154],[-3.0352,3.7661,-1.7081,0.8628,0.0259,-0.0968,1.4448],[-2.9153,3.8879,-1.7145,2.2636,-0.4998,-0.8972,1.0378],[-3.0646,3.5023,-1.5426,1.5987,-0.9335,0.5053,1.636],[-2.9189,3.4766,-1.6719,0.5601,0.8451,-0.3085,1.293],[-2.8201,3.4165,-1.6468,0.8134,0.0694,-0.5441,1.479],[-2.7469,3.3326,-1.7724,1.6035,0.1411,-0.0284,1.4766],[-2.7083,3.343,-1.4052,2.244,-1.1132,-0.004,1.3581],[-2.6672,3.5428,-1.5491,1.7897,-0.6372,-0.03,1.4376],[-2.6619,3.6337,-1.6201,1.6159,-0.5654,1.0633,1.0779],[-2.6103,3.159,-1.3202,1.0583,1.0442,-0.8053,1.6624],[-2.5271,3.2384,-1.7282,1.9675,0.8051,-0.6006,1.3051],[-5.184,2.3755,-2.1822,0.9118,0.1576,-0.2563,1.1726],[-5.1459,2.5143,-2.0932,1.4741,1.0625,0.9748,1.2659],[-5.0987,2.3766,-2.045,1.3912,-0.8233,-0.4569,1.3684],[-5.0055,2.4889,-2.0446,1.7909,-0.6616,-0.0267,1.4282],[-4.433,2.1813,-2.7434,0.7764,-0.9704,0.96,1.3926],[-5.0096,3.0936,-1.8358,1.8161,-0.1844,-0.8736,1.6693],[-5.1322,3.4666,-2.0266,2.2112,-0.0149,0.3345,1.0672],[-5.0233,3.6063,-2.026,1.5313,0.8667,-0.4586,1.3498],[-4.9949,3.918,-1.9709,0.677,0.1166,-0.2371,1.5043],[-5.2671,3.2037,-1.4936,1.7819,0.1745,-1.0701,1.3079],[-5.1467,3.219,-1.5881,1.4944,-0.7712,0.8187,1.0199],[-4.9843,3.0934,-1.4386,0.7933,-0.5676,0.785,1.3456],[-5.2978,4.2212,-1.3975,0.6185,0.818,0.1159,1.0967],[-5.2577,4.1848,-1.4342,0.9035,0.4689,0.8762,1.6213],[-5.3521,4.1072,-1.3527,1.7068,-0.9186,-0.1523,1.0134],[-5.2035,4.0725,-1.4254,1.7693,-0.0462,-1.0196,1.6162],[-5.2168,4.813,-1.2708,1.4203,-1.0351,-0.0808,1.1134],[-5.042,4.7761,-1.2727,0.8241,1.0782,0.3815,1.3313],[-5.0921,4.8187,-1.2449,1.4675,-0.7626,0.1425,1.1211],[-4.8733,4.8158,-1.2924,0.5018,-0.3537,0.7336,1.5591],[-4.9627,4.8355,-1.3375,2.2601,0.4575,0.6655,1.4061],[-5.1641,4.173,-1.2278,2.1848,-0.1086,0.1718,1.3504],[-5.15,4.1244,-1.0961,1.595,-1.0709,-0.3123,1.3373],[-5.0085,4.0827,-1.1141,0.9425,-0.4325,0.334,1.1944],[-5.1472,4.0553,-1.1014,0.7317,-0.5699,-1.0733,1.3762],[-4.7416,4.5949,-1.2172,1.9252,0.0373,-0.0438,1.4124],[-4.9137,3.9695,-1.0017,0.6499,0.0557,0.7037,1.6363],[-4.9367,4.0265,-0.9101,2.0273,-1.1308,-0.2899,1.355],[-4.9337,3.9756,-0.9056,1.6445,-0.7837,-0.9802,1.633],[4.47,3.5156,-1.1578,0.6073,-1.0474,-0.1078,1.6045],[4.4565,3.4858,-1.0796,0.7307,0.6257,0.3054,1.6782],[4.4751,3.4785,-0.9124,2.1366,0.4231,0.8139,1.4008],[4.1322,3.1765,-1.2648,0.9208,0.7595,-0.0588,1.2141],[4.1083,3.2401,-1.1892,1.1899,-0.8971,0.9929,1.6362],[3.5958,4.0769,-1.2913,0.6773,0.118,0.698,1.1921],[3.6235,3.9925,-1.2775,2.1932,-0.1244,0.2604,1.6541],[3.1233,4.7911,-1.0498,0.5285,0.7894,-0.2259,1.5344],[3.2665,3.8871,-1.3622,1.4311,0.2625,-0.2782,1.5249],[3.0119,4.2081,-1.5155,0.8294,0.6765,-0.7778,1.5154],[2.9673,4.3482,-1.5418,2.291,-0.115,-0.0623,1.194],[2.8895,3.8666,-1.6893,2.2368,-0.8315,-0.3552,1.2657],[2.664,3.8138,-1.8672,0.9314,0.1935,0.4165,1.6179],[2.5791,3.8985,-1.8146,2.2772,-0.3417,-0.9689,1.5558],[2.6351,4.2475,-0.9789,1.9039,0.5365,0.381,1.1581],[2.5408,4.2841,-1.0724,1.9126,-0.6101,-0.3936,1.6],[2.5383,4.2287,-1.1267,1.814,-0.8577,-0.6907,1.2609],[2.4107,4.765,-1.0421,0.8018,0.8019,0.3602,1.6389],[2.3907,4.8534,-1.0933,1.1026,-0.8862,-0.4246,1.2089],[2.2622,4.049,-1.0317,1.6242,-0.8973,0.0898,1.5954],[2.1543,3.9462,-0.9469,1.3349,0.3538,0.1799,1.1273],[2.1827,4.2126,-1.0896,1.4289,0.9525,0.39,1.0958],[2.1999,4.0771,-1.0922,0.8247,-0.7285,-0.4215,1.6398],[2.0378,4.2251,-1.1285,2.0291,0.53,0.8332,1.0205],[2.1342,4.35,-1.0944,1.719,0.4294,0.72,1.164],[1.9676,4.6771,-1.0614,1.5703,-0.6122,-1.0469,1.2992],[1.9609,4.0466,-1.3386,1.7151,0.5379,-0.91,1.1252],[1.954,4.0112,-1.3445,2.2168,-0.2741,0.4269,1.4288],[1.4738,4.3943,-0.7633,1.5985,0.9399,-0.0746,1.5882],[1.5653,4.393,-0.7352,1.0615,-0.5557,-0.4028,1.4153],[1.4592,4.667,-0.6979,1.9809,0.7005,-0.871,1.1643],[1.3153,4.8343,-0.7919,1.2326,-0.1941,0.2133,1.4092],[1.1075,4.8978,-0.7949,1.873,0.7967,0.7672,1.3932],[1.3414,4.8083,-0.7138,1.1675,0.2215,0.0604,1.6617],[1.1494,4.6847,-0.8691,0.997,0.4191,0.3883,1.6788],[1.1794,4.7052,-0.8597,1.0803,-1.0752,-0.3793,1.5274],[1.2709,4.7911,-0.841,1.9778,0.3667,0.0643,1.5511],[4.7425,3.7174,-1.3257,1.4995,0.6071,-0.1757,1.6438],[4.3783,4.4993,-1.3009,1.8625,-0.4755,-0.1228,1.3752],[4.2985,5.4456,-1.6939,1.4585,-0.5036,-0.382,1.2887],[4.3307,5.5159,-1.6812,0.5578,-0.6774,-0.5594,1.351],[4.0885,5.4597,-1.7339,1.2355,0.5666,-0.7265,1.3716],[3.8663,4.1766,-1.3567,1.7644,0.0559,-0.99,1.1631],[3.8406,4.1049,-1.4756,1.2446,-0.3463,-0.4616,1.4478],[3.7052,4.0757,-1.55,1.4008,-0.5885,0.0605,1.1159],[3.5535,4.1253,-1.1351,2.0333,0.0804,0.3134,1.1114],[3.4869,4.1628,-1.0359,0.7492,-0.1899,-1.0621,1.4851],[3.4197,4.3336,-0.9067,2.1227,-0.0623,0.3175,1.4546],[3.4469,4.4142,-0.8978,1.5359,0.7255,0.0497,1.5652],[3.3651,4.014,-0.985,1.5275,-0.3148,0.3375,1.2955],[3.3996,4.6582,-1.283,2.2865,0.3656,-1.0757,1.2795],[3.377,4.506,-1.2874,1.0586,0.8214,-1.0695,1.5748],[3.3535,4.6581,-1.4028,0.8278,-0.328,0.3611,1.6507],[3.1726,4.7526,-1.5607,0.5443,-0.4384,-0.1541,1.4001],[2.9454,5.0613,-1.1388,1.837,-1.0881,-1.0571,1.0591],[2.8336,5.2913,-1.0332,2.2288,0.4977,0.3486,1.2076],[2.9428,4.9685,-1.1165,1.7958,-0.4381,0.8342,1.4976],[2.7786,4.9518,-0.9949,1.7645,-1.0384,0.6888,1.0204],[2.9989,4.8116,-1.8291,0.7752,0.1055,-0.3504,1.4847],[2.9143,4.7548,-1.7272,1.0023,0.9052,-0.475,1.6433],[2.9213,4.8218,-1.6334,1.9062,1.0425,-0.402,1.3194],[2.7593,4.7118,-2.1514,0.9801,0.228,-0.7645,1.0307],[2.6008,5.0873,-1.9954,1.4743,0.644,-0.3315,1.1415],[2.746,5.0242,-2.089,2.1197,-0.5238,0.4705,1.6402],[2.6449,4.5573,-2.0261,1.1464,0.6067,-0.0539,1.5661],[2.619,5.0775,-1.8569,2.2086,0.9001,0.8261,1.6651],[2.0245,5.7567,-1.8257,0.5105,-1.0177,0.2713,1.435],[2.1467,5.6203,-2.0155,2.3119,0.7132,-0.6088,1.2247],[1.9543,5.5904,-1.9758,2.0201,0.0008,-0.175,1.4815],[2.0925,5.2513,-1.805,2.037,-1.0577,0.1808,1.3019],[1.9849,5.2501,-1.9193,1.3518,-0.2039,-0.8549,1.0896],[1.8096,5.1284,-1.9926,0.6126,-1.067,0.0799,1.4211],[1.8781,5.2498,-1.9406,0.9527,0.8769,0.1173,1.5775],[1.659,5.6718,-1.5558,1.7426,-0.785,-0.7208,1.5884],[4.8257,2.9274,-1.2532,1.4673,0.0313,-0.6715,1.2634],[4.7801,2.8647,-1.228,1.0889,-0.7541,0.6866,1.2202],[4.5806,3.1697,-1.1801,1.8429,0.2367,0.4781,1.6165],[4.615,3.4496,-1.0801,0.5151,-0.0935,-0.8714,1.2956],[4.6128,2.8746,-1.4699,1.4902,-1.0305,-0.5521,1.5826],[4.4053,3.0374,-1.2383,2.187,0.4381,0.9991,1.2316],[4.411,3.1329,-1.3583,2.1983,-0.2672,-0.4832,1.2157],[4.088,3.3576,-1.4157,1.1616,-0.4657,0.416,1.3884],[4.0677,3.4565,-1.4366,0.5196,-1.0774,-0.2226,1.5483],[4.1586,3.4036,-1.4881,0.6035,-0.075,0.7972,1.2561],[3.968,3.3893,-1.589,0.5802,-1.0346,-0.0365,1.6263],[3.9215,3.4682,-1.7699,2.1774,-0.192,-0.917,1.3978],[4.1749,2.4986,-0.9629,0.8608,-0.7704,-0.9206,1.4135],[4.1291,2.5144,-0.8805,1.6366,-0.1552,0.169,1.5458],[3.9108,2.6037,-0.8605,1.2869,0.3194,0.9761,1.2446],[3.8688,2.9502,-0.6573,0.7927,-1.1106,-0.1298,1.4662],[3.8504,2.4911,-0.6454,2.1789,0.1407,0.8024,1.5851],[3.5276,2.4999,-0.4222,1.1179,0.3241,-1.0181,1.4113],[3.525,2.289,-0.8156,1.9446,0.0015,-0.8307,1.3811],[3.4423,2.2647,-0.8243,0.6584,-0.417,0.18,1.4065],[3.2689,2.2044,-0.8559,1.6357,-0.2389,0.9529,1.0141],[2.9956,3.0062,-0.5961,0.8063,0.213,0.9409,1.1069],[2.7661,2.835,-0.9946,2.0324,0.0256,-0.8956,1.0918],[2.8607,1.8498,-0.7968,1.4476,0.5588,0.5982,1.3446],[2.6912,2.2393,-0.8268,1.4657,-0.7606,0.0031,1.6354],[2.6698,1.802,-0.8338,1.8232,-0.0589,-1.0906,1.0716],[2.4319,1.9747,-0.9594,0.9411,-0.8574,-0.8616,1.3021],[2.4766,2.0354,-1.0843,2.3164,-0.3459,-0.5098,1.2964],[2.3168,1.9803,-1.0183,1.8371,-0.6554,1.002,1.0006],[3.4141,4.0942,-1.1725,0.744,-0.1106,-0.8737,1.3331],[3.3338,4.1794,-1.2248,1.0654,-0.5863,0.9112,1.4691],[3.2572,4.2574,-1.2832,1.0166,-0.462,0.6341,1.4663],[3.1617,4.5955,-0.9884,0.8685,-0.6486,0.3291,1.4361],[2.8225,4.1972,-1.0257,1.1175,0.6788,-0.9528,1.0504],[2.6932,4.2805,-0.9916,2.1293,-0.8994,0.5071,1.5001],[2.6798,4.3861,-1.0265,1.3835,-0.7387,0.2501,1.3496],[2.5453,3.9936,-1.0006,0.7247,0.8744,-0.7641,1.1259],[2.536,3.8808,-1.0646,1.8489,0.6847,-0.8567,1.1812],[2.4371,3.8916,-1.1363,0.5999,0.2156,0.6983,1.6571],[5.2148,3.3053,-1.0453,0.8132,1.0855,0.244,1.0051],[4.9842,3.3851,-0.8567,1.5596,-1.0693,-0.9582,1.6119],[4.8281,3.5344,-1.1133,0.9638,1.0964,0.1339,1.0865],[4.8237,3.6959,-1.1955,1.5333,0.0898,0.1006,1.1755],[4.7426,3.2665,-1.1078,1.13,0.2713,0.8334,1.4035],[4.7534,3.0961,-1.0511,2.0051,1.0135,-0.2415,1.5297],[5.1693,3.8955,-0.9502,2.0657,-0.4395,-0.5256,1.4239],[4.8541,4.1254,-0.9712,0.5099,1.0229,-0.4939,1.1062],[4.5429,4.1038,-1.2354,2.2912,0.9418,-0.9923,1.3397],[5.1073,4.287,-0.8577,2.0725,-0.5759,-0.5351,1.0533],[5.0553,4.3782,-0.9221,1.3207,-0.8145,-0.6739,1.4453],[4.9054,4.1688,-0.5904,1.3442,0.795,-0.6556,1.355],[4.8586,4.2356,-0.5924,0.7463,0.044,0.048,1.1195],[5.2515,4.8699,-0.4786,1.8037,0.8236,-0.8846,1.5907],[5.0926,4.902,-0.2785,2.0285,-0.4415,0.9771,1.3977],[5.0786,4.7435,-0.3276,1.8217,-0.3375,0.3278,1.0587],[5.091,4.8836,-0.294,0.6515,0.9906,-0.1013,1.3726],[5.0268,4.9157,-0.3098,0.7197,0.9526,-0.6102,1.3692],[5.2129,5.2562,-0.3141,1.4003,-0.7121,-0.7864,1.1862],[5.1157,5.2386,-0.4309,1.7507,-1.0561,0.5455,1.2208],[4.9585,5.5167,-0.3097,1.2437,-0.3679,0.206,1.089],[5.3395,5.0045,-0.4186,1.9627,0.8985,-0.2532,1.411],[5.1335,4.8434,-0.5071,0.9232,0.8835,-0.9084,1.0294],[5.0298,5.152,-0.318,1.3514,0.5219,-0.7814,1.2867],[5.0166,5.2599,-0.2537,1.2746,-0.4389,0.6145,1.0133],[5.0453,4.7676,0.0161,0.7781,0.8647,-0.8082,1.1967],[4.8664,4.776,-0.0545,1.1593,-0.6388,0.5184,1.3183],[4.7358,4.7379,-0.0657,1.0095,0.383,0.5842,1.4803]],[[-4.0833,2.9088,-1.8825,1.4564,-0.0647,-0.1933,0.6404],[-4.0024,2.991,-2.0225,1.0749,-0.7846,0.8594,0.654],[-3.9582,3.1167,-1.9585,0.5807,-1.3056,0.0673,1.0746],[-3.6857,2.7287,-2.2325,1.329,1.2614,-0.6966,0.7104],[-3.7041,3.3504,-1.7246,0.4503,1.2435,0.5715,0.9239],[-3.692,3.3642,-1.7468,1.4615,-1.3681,-0.0052,0.7402],[-3.7126,3.8383,-1.6061,1.6775,1.3778,-0.0914,1.0725],[-3.6509,4.133,-1.6276,2.0839,-1.3145,0.3327,1.1731],[-3.6476,3.7618,-1.4026,1.3066,0.7594,0.7465,0.9553],[-3.4172,3.7832,-1.3443,0.5717,-0.0074,-0.0745,0.8886],[-3.062,3.4767,-1.7592,1.2524,-0.2426,0.929,1.1062],[-3.0014,3.6224,-1.7615,1.2735,0.1972,-0.5082,0.7016],[-3.1332,3.2059,-1.6825,1.0844,-0.7422,-0.2746,0.6621],[-3.0388,3.1557,-1.718,1.6163,0.3966,-0.1141,0.7481],[-3.0059,3.1834,-1.8015,1.02,1.2355,-0.3935,1.2588],[-2.8457,3.3944,-1.9357,1.7917,0.1489,-0.7065,0.6201],[-2.7099,3.4125,-2.0141,1.6683,0.3842,0.2165,0.7008],[-2.6845,3.8771,-1.9776,0.5761,-1.1957,0.5901,0.8686],[-2.5408,4.1704,-1.9659,0.9021,1.1554,-0.3781,0.6763],[-2.5547,4.0741,-1.9924,0.6737,-0.4526,0.8976,0.8777],[-2.3886,3.8906,-1.8451,0.3774,-1.3789,0.7229,0.9345],[-2.3808,3.9041,-1.8559,0.7124,-0.2485,-0.7051,0.6422],[-2.5572,3.1449,-1.411,1.5291,1.2882,0.668,1.1192],[-2.4343,3.4336,-1.326,1.6179,1.3528,0.2021,0.9387],[-2.3253,2.9342,-1.6273,1.7458,0.7573,0.6255,1.1255],[-2.1687,3.3761,-1.4259,0.8118,0.5851,0.7261,1.2081],[-2.1584,3.3958,-1.4654,1.843,1.2104,-0.3663,1.0858],[-2.1497,4.1139,-1.38,1.1745,1.0421,0.1056,0.7958],[-2.0267,4.0084,-1.6268,1.149,0.4025,0.5695,1.3038],[-4.7618,3.1939,-1.9785,0.714,1.2514,-0.3762,0.6373],[-4.3858,3.9445,-2.3649,1.4245,0.7427,-0.4209,1.0851],[-4.2328,3.9635,-2.4518,0.3623,-0.2613,0.0028,0.9682],[-4.4091,4.7338,-2.4246,1.1964,0.5455,0.5129,0.8904],[-4.3371,4.8285,-2.4605,0.8691,-0.9084,0.1312,0.9164],[-4.2071,5.0192,-2.3819,1.1474,1.2323,-0.8794,1.1439],[-4.2267,4.9069,-2.7561,0.7452,-0.4392,0.6462,1.2992],[-3.8815,3.0376,-1.8535,0.6323,-1.0171,-0.6211,0.9345],[-3.568,3.6594,-1.6785,2.1,-1.3971,0.9754,0.87],[-3.4306,3.1021,-1.8355,1.1888,-0.998,-0.0323,1.1961],[-3.5421,3.6485,-2.0314,1.1679,-0.9068,0.7764,1.2566],[-3.4493,3.6999,-2.0847,0.4352,0.2599,0.6079,0.8685],[-3.3977,4.0398,-1.7411,2.0192,0.2585,-0.3018,0.964],[-3.518,3.9393,-1.7454,1.2576,0.7686,-0.7321,1.0813],[-3.1656,4.3928,-1.6682,1.0762,-0.8717,-0.555,1.1098],[-3.29,4.0421,-1.6757,0.7814,-0.3418,0.0746,0.9147],[-3.4051,3.6448,-2.2699,1.7549,1.3359,-0.8112,1.069],[-3.3934,3.632,-2.2646,0.7966,1.1447,-0.2105,1.2511],[-3.3269,3.6171,-2.3314,0.8232,-1.2112,-0.6067,0.8186],[-3.0572,3.5115,-2.7407,0.8457,-1.1587,-0.6798,1.025],[-2.7452,3.887,-2.0767,0.7132,-0.0662,-0.4664,0.8055],[-2.4984,4.6164,-1.9398,1.5815,0.5697,0.7482,0.9365],[-2.2115,4.6466,-2.0648,1.2042,-0.946,-0.4702,0.7988],[-2.6323,3.609,-2.4527,1.9325,0.3914,0.9612,0.6666],[-2.5706,3.6121,-2.5083,1.6035,0.3236,0.7396,1.0926],[-2.5173,3.8962,-2.3666,1.0459,0.9416,0.2505,0.7007],[-4.8751,2.306,-2.2245,1.3736,0.1204,-0.1794,1.2072],[-4.8436,2.3036,-2.3214,1.0275,-0.6259,-0.7513,1.2715],[-4.8089,2.3265,-2.3258,0.5425,0.5461,0.3501,0.6792],[-4.7851,2.3675,-2.1668,2.2271,-1.2566,0.4418,1.2447],[-4.6377,2.5946,-2.0649,1.0643,0.8737,0.0526,1.0935],[-4.6478,2.6049,-2.0955,1.3721,-1.2008,-0.7647,0.6283],[-4.5998,2.6842,-2.0364,1.8691,0.8005,0.2835,0.8296],[-4.4605,2.296,-2.2231,2.1255,0.1942,-0.3851,0.7297],[-4.4505,2.3082,-2.2236,0.7981,0.3597,-0.0867,0.7042],[-4.3362,2.4716,-2.0114,0.9039,1.2075,-0.3192,0.701],[-4.3062,2.4737,-2.0436,0.7283,-0.6766,-0.4057,1.1993],[-4.1358,3.0905,-2.2378,1.6431,-0.5358,0.9083,0.6532],[-4.1833,3.0101,-2.2009,1.1939,-0.5073,-0.3779,1.268],[-4.0652,3.2118,-2.2179,0.5388,0.3135,0.1342,1.1065],[-3.7959,3.2521,-2.3359,1.8738,-0.121,-0.2739,1.15],[-3.8616,2.0246,-1.8421,1.2884,1.0649,0.8875,0.6827],[-3.8265,2.0555,-1.843,1.7633,0.7137,-0.5798,1.1909],[-3.8087,2.0543,-1.848,1.0598,0.7109,-0.4649,0.8797],[-3.6212,2.2118,-1.8426,1.6161,0.736,0.0799,1.2825],[-3.379,2.2083,-1.8561,0.8504,0.4193,0.6179,1.045],[-3.5323,1.7782,-1.6267,1.1173,0.0556,-0.4692,0.814],[-3.5631,1.8054,-1.6359,1.4379,-1.0982,-0.8788,0.6597],[-3.2919,1.6705,-1.9244,1.4403,-0.5465,-0.6353,0.9194],[-3.1657,1.8115,-1.9531,1.6513,-0.6301,0.6713,1.2964],[-3.0278,2.0898,-1.9035,0.3746,1.2447,-0.5036,1.0885],[-2.9598,1.6367,-2.0472,1.8666,0.1656,0.014,1.2369],[-2.7627,1.743,-2.0394,0.4322,0.7302,-0.5406,1.2999],[-3.1455,3.6044,-1.6932,0.4727,-0.8436,0.4374,1.2847],[-3.0356,3.7548,-1.6774,0.507,-1.4211,-0.9558,1.2843],[-3.0277,3.4096,-1.5785,2.1855,-0.9202,0.0176,1.1244],[-2.7307,3.3304,-1.4331,2.0507,0.3035,0.5123,1.0946],[-2.6724,3.4781,-1.5531,0.8867,-0.641,0.5987,1.1788],[-2.608,3.6581,-1.6021,0.748,-0.5953,0.5596,0.7977],[-2.6254,3.6942,-1.581,1.3893,1.2855,0.1195,0.7993],[-2.5511,3.2019,-1.5503,0.8261,-0.8394,-0.8277,0.709],[-2.5395,3.192,-1.5013,2.0014,0.1873,0.014,0.8972],[-5.1036,2.4084,-2.0289,0.9353,0.7894,-0.0186,1.3147],[-4.9908,2.4369,-2.0264,1.1392,-0.15,-0.2574,0.7799],[-4.819,2.4584,-2.3902,1.3505,-1.2191,-0.6028,1.0491],[-4.8168,2.4469,-2.3556,1.0377,0.9122,0.8282,0.9044],[-4.7486,2.5805,-2.3895,1.4599,-0.2858,-0.1906,0.6708],[-4.9564,3.1794,-1.8649,1.4228,0.0215,-0.4332,1.2955],[-4.9497,3.7354,-1.9157,0.4377,0.9893,-0.9877,0.6332],[-4.8724,3.6452,-2.0903,1.6082,-1.0789,-0.7992,1.1872],[-4.9642,3.7366,-2.1197,1.1997,0.5337,0.7157,0.9455],[-4.7979,3.6469,-2.0708,2.0796,-0.0588,-0.0978,1.2526],[-4.7063,3.6398,-2.0673,2.0064,-0.8364,0.0513,0.9928],[-5.2309,3.2912,-1.5585,0.7687,-0.4601,-0.8294,1.1742],[-5.22,3.2358,-1.5044,1.7282,0.8204,-0.1708,0.8084],[-5.1211,3.2413,-1.4953,1.3085,0.6099,0.9677,0.9134],[-5.0841,3.2773,-1.5091,0.5675,-1.1629,0.2881,1.2809],[-5.0125,3.3385,-1.4807,1.0246,1.0368,0.0288,1.1374],[-4.8244,3.042,-1.5667,0.8745,-1.1408,0.8836,0.8591],[-4.8808,3.0441,-1.4806,0.5472,-1.1091,0.999,0.8624],[-4.7793,3.0677,-1.6088,0.9805,-0.6199,-0.2501,0.9536],[-5.0735,4.9876,-1.3119,0.8869,0.0375,0.7121,0.7566],[-5.0301,4.8503,-1.1309,1.8505,0.4869,-0.0785,1.2556],[-4.9365,4.8278,-1.3084,1.6263,0.7636,0.2509,0.7873],[-5.2157,4.1685,-1.1981,1.102,-0.0331,-0.6926,1.0868],[-4.8402,4.3327,-1.2655,1.7131,-1.1742,-0.6497,0.9972],[-4.735,4.438,-1.2719,1.4717,0.1156,-0.2648,1.274],[-4.715,4.1014,-0.9952,2.1343,-0.2524,0.1614,1.0064],[4.5864,3.4928,-1.193,1.6531,-0.6991,0.8396,0.7707],[4.4822,3.4887,-1.0292,1.5086,-0.1444,0.27,0.945],[4.4972,3.4376,-1.0465,1.1916,0.9919,0.1042,0.7095],[4.34,3.2974,-1.2471,1.9192,0.9377,-0.5245,0.6648],[4.1794,3.4657,-1.1903,0.6974,-0.3434,-0.6021,0.7587],[4.1224,3.5363,-1.1343,0.8208,0.9214,0.7375,1.0314],[4.2626,3.2004,-1.3196,1.7777,-1.4362,-0.5242,0.953],[4.1816,3.1846,-1.2396,1.8047,1.3064,-0.9617,1.1593],[3.7121,4.1351,-1.2104,0.5013,0.3495,-0.0933,0.9883],[3.6544,4.0984,-1.2444,1.3095,0.5655,0.0576,1.2932],[3.3489,4.6713,-0.9734,1.6381,0.2304,0.5641,0.875],[3.2979,4.7165,-1.009,0.5909,-0.9691,-0.4507,0.813],[3.1622,4.8548,-0.997,0.567,0.663,-0.0154,0.878],[3.1721,4.6918,-0.9479,1.405,-1.1169,-0.2296,0.9657],[3.2111,4.7032,-0.9157,0.6768,-1.2088,0.1582,1.2952],[3.1039,4.7243,-0.992,1.5831,0.2547,-0.9602,0.7063],[3.1378,3.9652,-1.484,0.9146,-0.4587,0.6884,1.2848],[2.9345,3.8684,-1.7128,0.9754,0.333,0.782,0.6381],[2.9075,3.8575,-1.7518,1.3001,-0.6487,-0.0168,1.272],[2.5303,4.2581,-1.0921,0.6512,0.1973,-0.3235,1.27],[2.4877,4.7461,-1.1002,0.9641,0.0269,-0.1261,0.9873],[2.4157,4.761,-1.0816,1.8031,-0.3915,-0.4224,1.0097],[2.1751,3.9896,-0.967,2.1566,0.3262,-0.2663,1.0595],[2.1385,3.9975,-0.9942,0.8164,-0.2314,0.5021,0.6991],[2.0182,4.5123,-1.0604,1.6059,-0.0517,-0.4946,1.0864],[1.8962,4.0691,-1.2514,2.1146,-0.2031,0.7423,0.774],[1.4042,4.3033,-0.8177,1.4007,0.393,-0.2037,1.2559],[1.3273,4.3318,-0.87,1.4753,-1.239,-0.1434,0.8494],[1.3457,4.3238,-0.8389,0.7936,1.2038,-0.8366,1.2557],[1.3481,4.6938,-0.7287,0.9698,0.6375,0.5396,1.1713],[1.253,4.8017,-0.7771,2.1721,-0.6631,0.682,1.0565],[1.3488,4.7768,-0.6817,2.1098,0.4595,-0.963,1.1174],[1.2554,4.7284,-0.7925,0.3972,-1.3343,-0.7247,1.3144],[4.7101,3.659,-1.3615,1.8932,0.0576,0.5881,0.7985],[4.5888,4.1148,-1.2077,2.0868,-0.9538,0.8657,1.127],[4.6017,4.1294,-1.2059,1.4306,-0.544,-0.0085,0.8699],[4.5019,4.2263,-1.1525,0.7307,-1.0717,-0.7073,0.8877],[4.4701,4.2796,-1.1175,1.9805,-0.6279,0.7598,0.7884],[4.349,4.5878,-1.2159,0.7094,-1.3412,-0.1196,0.9206],[4.2142,5.5087,-1.3062,2.1087,-0.0174,0.9667,0.9861],[4.06,5.4166,-1.7933,0.4183,-0.4089,-0.1427,0.7802],[3.3802,4.3307,-0.9145,0.5172,-1.2252,-0.8942,1.081],[3.3942,4.3071,-0.9112,1.6537,1.2873,0.9345,1.3059],[3.3245,4.0217,-1.1187,0.8771,1.2167,0.3811,0.7863],[3.069,4.9639,-1.1488,1.9485,-0.0833,0.7966,0.7292],[2.7997,4.9579,-0.9994,0.7205,0.1999,-0.8571,0.9396],[2.7159,4.982,-0.9868,1.8395,0.2925,0.4274,1.0045],[2.9867,4.789,-1.7523,1.8434,0.2591,0.31,1.259],[2.8673,4.7929,-1.7422,1.7914,-0.8032,-0.4792,0.9611],[2.5733,5.1507,-1.8857,1.0741,-0.3699,0.3555,0.899],[2.4575,5.2669,-1.9374,1.1351,-0.9435,0.4107,1.3006],[2.4755,5.2444,-1.9361,0.8934,-0.7147,0.4155,0.9415],[2.0432,5.8419,-1.8516,0.4791,0.6399,0.9476,1.2],[2.0714,5.6172,-2.0954,1.5922,-1.4325,-0.2181,0.9167],[1.7267,5.4935,-1.6491,1.9121,-0.841,0.0574,1.2509],[1.5794,5.7057,-1.5096,0.4642,-1.1881,-0.7776,0.9432],[1.5382,5.2168,-1.8014,0.9031,-1.1489,0.0597,0.7034],[4.7745,2.8797,-1.3853,0.8875,-0.2907,-0.5483,0.7675],[4.7786,2.9345,-1.3075,1.8883,1.3806,0.9282,0.9842],[4.7584,2.9323,-1.2989,1.2473,-1.3359,0.8707,0.8683],[4.6494,3.2354,-1.1541,1.5099,-0.3797,-0.443,0.654],[4.5971,2.9098,-1.421,2.1715,0.5626,0.0999,0.9402],[4.612,2.9497,-1.4527,0.9926,1.3101,-0.9732,1.0175],[4.4722,2.9329,-1.4667,1.4377,-1.2303,0.3534,1.1159],[4.4802,2.9655,-1.4368,0.6542,0.879,0.0117,0.9311],[4.4947,2.9587,-1.4778,1.8742,-0.5161,-0.287,0.6422],[4.4272,2.9904,-1.2413,2.1654,0.6295,0.5035,1.1828],[4.0851,3.3781,-1.44,0.8148,-0.7389,-0.9521,1.1192],[4.1678,3.4313,-1.5241,0.4619,0.8787,0.8619,1.2507],[4.062,2.5598,-0.7583,1.9513,0.2602,-0.0329,0.6739],[3.9423,2.9665,-0.5602,1.8512,0.1946,-0.5715,0.9334],[3.6217,2.4261,-0.4794,1.6371,0.4504,0.3481,0.9593],[3.2922,2.2558,-0.8101,1.823,-1.2788,-0.0216,1.2081],[3.0974,2.7215,-0.7359,1.79,1.1559,0.9281,0.7654],[3.0478,2.8414,-0.6288,1.1339,-0.027,-0.9121,0.7973],[2.9373,2.9968,-0.4918,1.2121,0.8258,0.2307,0.946],[2.9264,2.7603,-0.9476,2.1911,-0.3506,0.5417,0.7784],[2.744,2.7586,-1.0962,0.8545,-1.3734,-0.9862,0.686],[2.7016,2.8319,-1.1446,2.1976,0.6969,0.3548,1.3164],[2.9207,1.7954,-0.7889,2.1962,-0.506,0.6923,0.652],[2.7947,1.9217,-0.7392,1.1977,1.0341,0.2199,0.8628],[2.7403,2.1228,-0.8702,0.6931,-0.1095,-0.5807,1.0361],[2.6578,2.3277,-0.8977,0.3823,0.8534,0.2001,0.7226],[2.5261,1.8797,-0.8767,1.6764,-1.1106,-0.9131,0.9013],[3.1339,4.4519,-0.9491,1.66,1.1814,0.3381,0.6206],[2.6768,4.2292,-1.0367,2.2418,0.169,-0.1804,1.2925],[2.711,4.4136,-1.0803,1.3765,0.2006,0.1165,1.0053],[2.68,4.4102,-1.1013,0.955,-1.1783,0.3374,0.8796],[2.5856,3.975,-0.9677,1.7952,-0.0925,-0.194,0.986],[4.9687,3.3551,-0.8176,2.0337,0.9567,0.7305,1.2916],[4.862,3.4183,-1.107,0.9002,0.3153,0.8407,0.9123],[4.6544,3.156,-1.1053,2.0338,1.25,-0.8996,1.0404],[4.6813,3.168,-1.1289,1.9715,-0.2076,-0.4172,0.8088],[5.3014,3.7838,-0.8789,1.9694,0.0786,-0.7909,0.6849],[5.2831,3.7719,-0.8984,0.7142,-0.4661,0.4942,0.8828],[5.1394,3.8318,-0.8678,1.0743,0.9418,0.4113,0.8309],[5.1844,4.3159,-0.876,0.4783,0.285,0.0388,1.1776],[5.2375,4.3539,-0.7268,1.9024,-0.3558,0.6648,0.8716],[5.1424,4.451,-0.6598,1.2212,1.1454,0.0924,0.7903],[5.0621,4.7145,-0.56,2.2492,0.632,-0.6059,1.0566],[5.0307,4.716,-0.5787,0.3878,-1.4111,0.2391,0.8716],[5.1183,4.2872,-0.7695,1.9222,1.443,-0.3714,0.9263],[4.8719,4.1743,-0.6299,1.0204,0.3054,-0.5991,0.7255],[4.7012,5.521,-0.2728,1.6759,-1.0503,0.0639,0.7587],[5.1779,4.8639,-0.4961,0.8611,-1.0931,-0.2101,0.6856],[5.2334,4.8847,-0.4423,2.0365,0.5807,-0.3716,0.9154],[5.2184,4.9188,-0.1901,1.4518,0.5121,0.8151,0.6439],[4.967,5.3603,-0.3799,1.6519,-0.1632,-0.9264,0.6333]],[],[],[],[]]];
 const pads=[];
 function pad(x,z,r,a,h,i){if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<.84*(r+p.r)))return;pads.push({x,z,r});places[3+i%3].push([x,h,z,0,a,0,r]);}
 for(let i=0;i<73;i++){
  const s=rand()>.47?-1:1,z=r(-8,2.24),x=s*(r(2.15,5.32)-z*.22),R=r(.071,.29),turn=r(0,6.28),h=r(.009,.037);
  if(!reverse)pad(x,z,R*1.17,turn,.009+h*.23,i);
 }
 let seed=14211;const f=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 if(!reverse){for(const [x,z] of [[-2.92,1.35],[-2.61,-1.53],[3.24,.37],[3.7,-2.64],[-4.34,-4.36]])for(let i=0;i<9;i++)pad(x+f()*1.36-.68,z+f()*1.5-.75,.089+.227*f(),f()*6.28,.014,i);}
 else{for(const [x,z] of [[10.14,-22.43],[9.51,-20.13],[-1.25,-20.8],[-1.94,-17.84]])for(let i=0;i<13;i++)pad(x+f()*2-1,z+f()*2.6-1,.12+.28*f(),f()*6.28,.014,i);}
 const grass=reverse?[]:[[-4.14,.17,1.68],[-3.8,.33,.13],[-4.17,.46,-.43],[-4.31,.09,-1.49],[3.87,.15,1.93],[3.56,.13,.82],[4.34,.28,-.65],[4.78,.11,-1.8],[-5.2,.17,-4.82]];
 for(const [x,y,z] of grass)for(let j=0;j<3;j++)places[6].push([x+.43*f()-.2,y-.12,z+.49*f()-.24,0,6*f(),0,.63+.65*f()]);
 const mat=shader(`attribute vec3 pigment;attribute float part;varying vec3 world,N,c,leafP;varying float type;
 uniform float clock,compact;
 void main(){vec3 p=(instanceMatrix*vec4(position,1.)).xyz;type=part;leafP=position;N=normalize(mat3(instanceMatrix)*normal);
 float rnd=fract(sin(dot(instanceMatrix[3].xz,vec2(13.17,5.427)))*553.17);
 c=pigment*(.79+.33*rnd);
 if(type<2.5){float sway=smoothstep(.82,4.56,p.y);p.x+=sway*(.06*sin(clock*.74+p.z*.68)+.025*sin(clock*1.33+p.x*1.4));p.y+=.044*sway*sin(clock*.92+p.x*.9);p.x-=sign(p.x)*compact*.46;}
 else if(type<5.5){p.y+=.005*sin(clock*1.56+p.z*3.+p.x)+.009*position.x*sin(clock*.84+p.x*2.)+.006*position.z*sin(clock*.76+p.z);}
 else p.x+=.085*position.y*sin(clock*1.3+p.z*2.);
 world=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 `varying vec3 world,N,c,leafP;varying float type;
 void main(){if(world.y<.001)discard;vec3 n=normalize(N),eye=normalize(cameraPosition-world);if(dot(n,eye)<0.)n=-n;
 float lit=max(0.,dot(n,normalize(vec3(-.48,.78,.38))));float rim=pow(max(0.,1.-dot(n,eye)),3.);vec3 col;
 if(type<.5){float bark=texture2D(noiseTex,world.xy*vec2(7.,2.)+world.z).r;col=c*(.29+.28*lit+.38*(bark-.5))+vec3(.006,.012,.033)+.041*rim;}
 else if(type<2.5){col=c*(.56+.20*lit+.092*rim)*vec3(1.,.97,1.)+vec3(.05,.035,.076);}
 else if(type<5.5){vec2 q=leafP.xz;float d=length(q);float a=atan(q.x,q.y);float v=abs(sin(a*8.+.18*sin(5.*d+a)));float vein=1.-smoothstep(.02,.076+fwidth(v),v);float cell=texture2D(noiseTex,q*2.4).r;
 col=c*vec3(.49,.76,.86)*(.58+.46*lit+.27*(cell-.5)) +vec3(.002,.021,.05);
 col+=vec3(.05,.094,.089)*vein*(1.-.67*d)+vec3(.045,.094,.117)*rim;
 col+=vec3(.097,.143,.175)*pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.24,.55,-.79)))),23.);col*=.74+.26*smoothstep(.007,.042,world.y);}
 else col=c*(.32+.32*lit)+vec3(.009,.032,.054)+vec3(.04,.083,.09)*rim;
 gl_FragColor=vec4(air(col,world),1.);}`);
 for(let i=reverse?3:0;i<7;i++){
 if(!places[i].length)continue;const bytes=parent.Uint8Array.from(__assetAtob(assets[i]),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer),count=view.getUint32(0,true),g=new T.BufferGeometry(),pos=new parent.Float32Array(3*count),col=new parent.Uint8Array(3*count);
 for(let j=0;j<count;j++)for(let k=0;k<3;k++){pos[3*j+k]=view.getInt16(4+10*j+k*2,true)/3000;col[3*j+k]=bytes[10+10*j+k]}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('part',new T.BufferAttribute(new parent.Float32Array(count).fill(i),1));g.setAttribute('pigment',new T.BufferAttribute(col,3,true));g.setIndex(new T.BufferAttribute(new parent.Uint16Array(bytes.buffer,4+10*count),1));g.computeVertexNormals();
 const mesh=new T.InstancedMesh(g,mat,places[i].length);places[i].forEach(([x,y,z,u,v,w,k],j)=>{mesh.setMatrixAt(j,new T.Matrix4().makeRotationFromEuler(new T.Euler(u,v,w)).scale(V(k,k,k)).setPosition(x,y,z))});mesh.name=['老桃','桃花','花苞','青荷','卷荷','浮荷','岸草'][i];origin.add(mesh);
 }
}
gardenPlants();
for(let j=0;j<70;j++){let x=r(-4.12,4.12),z=r(-6,2.4);if(rand()<.62&&x<1.3)continue;floating.put(new T.SphereGeometry(.025,5,3),j%4===0?0xff91ac:0xdd9db3,6,x,.024,z,1.16,.09,.63,[0,rand()*P,0])}floating.finish('睡莲与落英');

veil(-40,3.5,14,.83,.4);veil(-32,2.1,7,.61,1.33);veil(-26,1.6,5.5,.66,1.75);veil(-24,.91,2.6,.59,.43);veil(-18,1.28,4.6,.48,2.1);veil(-12,.68,2.65,.41,4.3);veil(-5,.46,1.78,.28,1.11);veil(-8.7,.52,1.3,.31,3.72);veil(-20,3.4,7.5,.24,1.87);

// One physical trajectory per petal; the water shader samples the same landing XZ and clock.

const impacts=Array.from({length:5},()=>V(0,0,-9));

const petalGeo=new T.PlaneGeometry(1,1,6,7),pv=petalGeo.attributes.position;

for(let i=0;i<pv.count;i++){let x=pv.getX(i),y=pv.getY(i);pv.setXYZ(i,x*Math.sqrt(Math.max(.012,1-4*y*y))*(1+y*.59),y-.085*Math.exp(-x*x*64)*Math.max(0,y*2),.5*x*x+.23*y*y+.09*y)}

const petalMat=shader(vertex.replace('modelMatrix*vec4(position','modelMatrix*instanceMatrix*vec4(position'),`varying vec2 v;varying vec3 world;void main(){float l=.75+.25*v.y;vec3 silk=mix(vec3(.79,.27,.39),vec3(1.,.78,.83),v.y);

#ifdef RETURNING

 silk=mix(vec3(.035,.039,.053),vec3(.44,.43,.45),v.y*v.y);if(v.y<.12+.14*sin(v.x*14.))discard;

#endif

 gl_FragColor=vec4(silk*l+vec3(.03,.045,.08),1.);}`);

const blossom=new T.InstancedMesh(petalGeo,petalMat,reverse?88:20);blossom.frustumCulled=false;origin.add(blossom);const pose=new T.Object3D();

const petals=Array.from({length:reverse?88:20},(_,i)=>({side:i%2?1:-1,offset:(i*.85+r(-.19,.19)+.52),span:r(5.1,7.65),x:r(.52,2.92),z:r(-3.6,1.2),a:r(0,TAU),size:r(.051,.095)}));

function updateBlossoms(time,phone){let slot=0;for(const v of impacts)v.z=-9;

 petals.forEach(({side,offset,span,x,z,a,size},i)=>{

 const age=(time+offset)%17-8, t=clamp(1+age/span),u=1-t,rest=Math.max(0,age),landX=side*x*(1-.53*phone),landZ=z-phone*.58;

 const sx=side*((side<0?4.32:3.78)+.74*Math.sin(a))*(1-.57*phone),sy=(side<0?3.94:4.85)+.47*Math.cos(a);

 const px=mix(sx,landX,t)+Math.sin(P*t)*(.36*Math.sin(7*t+a)+.165*Math.sin(17*t+a))+.046*rest;

 const pz=mix(-1.1,landZ,t)+.47*Math.sin(t*TAU+a)*Math.sin(P*t)-.064*rest;

 const py=.014+sy*u*(1+.05*Math.sin(t*13+a)*t);

 const k=size*ease(t*9)*(1-ease((rest-3.85)/3.15));if(reverse){const depth=3.1+(i%6)*1.95;pose.position.set(6.38-depth*.23+px*(.37+depth*.069),py*1.74,-28.7+depth+pz*.26)}else pose.position.set(px,py,pz);pose.scale.set(.65*k,k,k);pose.rotation.set(mix(-P/2,.42*Math.sin(time*3+a),ease(u*7)),Math.sin(a+time*2.3)*ease(u*7),a+t*8.5+.16*rest);pose.updateMatrix();blossom.setMatrixAt(i,pose.matrix);

 if(!reverse&&age>=0&&age<2.76&&slot<impacts.length)impacts[slot++].set(landX,landZ,age);

 });blossom.instanceMatrix.needsUpdate=true;}



// Two periodic Blender Ocean slope fields in RG / BA, sampled in world metres.

const windMap=new T.DataTexture(parent.Uint8Array.from(__assetAtob("__BIN_FILE__:assets/meshes/pond7_mesh_13.bin"),c=>c.charCodeAt(0)),256,256,T.RGBAFormat);

windMap.wrapS=windMap.wrapT=T.RepeatWrapping;windMap.magFilter=T.LinearFilter;windMap.minFilter=T.LinearMipmapLinearFilter;windMap.generateMipmaps=true;windMap.needsUpdate=true;

const drip={value:-70};const pool=add(new T.PlaneGeometry(260,182),shader(vertex,`varying vec2 v;varying vec3 world;uniform sampler2D breeze;

vec2 windSlope(vec2 p,float sec){

 vec2 uv=p*vec2(.104,.197);vec2 adv=vec2(.008,.029)*sec;

 vec2 slow=texture2D(breeze,uv+adv).rg-.502;

 vec2 crossWind=texture2D(breeze,mat2(.94,.34,-.34,.94)*uv*1.71-adv*.79+slow*.043).ba-.502;

 vec2 fine=texture2D(breeze,uv*3.61+vec2(-.023,.048)*sec+crossWind*.044).rg-.502;

 return slow+crossWind*.68+fine*.36;

}

uniform sampler2D reflected,drowned;uniform vec3 tap;uniform float started;uniform vec2 moonUV;uniform vec4 boatU;uniform float surge,lean;uniform vec3 lampW;uniform vec3 impacts[5];

 void main(){vec2 uv=gl_FragCoord.xy/res;vec3 e=world-cameraPosition;float dist=length(e);vec2 q=world.xz;float t=clock;

 vec2 w=vec2(q.x*.062+q.y*.015,q.y*.38);float n=dust(w+vec2(t*.005,-t*.018));vec3 n2=texture2D(noiseTex,w*vec2(.54,.7)+vec2(-t*.009,t*.012)).rgb;

 float n3=texture2D(noiseTex,vec2(q.x*.15,q.y*.73)+vec2(t*.017,t*.021)).b;

 vec2 m=vec2(.78*(n-.5)+.45*(n2.b-.5),.80*(n2.r-.5)+.72*(n3-.48)+.28*(n-.45)+.155*(n2.g-.5));

 vec2 windN=windSlope(q,t);float nearWave=1.-smoothstep(7.,32.,dist);

 m=m*vec2(.59,.45)+windN*vec2(1.14,.84);

 float z=length(q-tap.xz),age=max(0.,clock-started);float wave=z-age*1.35;float ring=sin(wave*24.)*exp(-abs(wave)*2.7-age*.61)*smoothstep(0.,.13,age);

 vec2 waterUv=vec2(uv.x,1.-uv.y);waterUv+=m*vec2(.031,.116)*min(1.,10./dist)+.046*ring*normalize(q-tap.xz+vec2(.0001));

 float petalsLight=0.;

 for(int i=0;i<5;i++){vec3 h=impacts[i];if(h.z<0.)continue;vec2 rel=q-h.xy;float radius=length(rel);float delta=radius-.47*h.z+.018*windN.y;

 if(abs(delta)<.34){float fade=smoothstep(0.,.115,h.z)*(1.-smoothstep(.24,2.76,h.z));float pulse=(cos(delta*49.)*exp(-abs(delta)*11.)+.34*cos((delta+.154)*61.)*exp(-abs(delta+.154)*12.))*fade;waterUv+=.012*pulse*rel/max(.01,radius);petalsLight+=pulse*.14+exp(-delta*delta*1330.)*.115*fade;}}

 vec2 hull=q-boatU.xy;float ca=cos(boatU.z),sa=sin(boatU.z);hull=mat2(ca,sa,-sa,ca)*hull;

 float skin=length(hull*vec2(1.,.276))-.616;

 float lap=sin(skin*31.-t*2.9+windN.y*2.)*exp(-abs(skin)*4.4);

 waterUv+=vec2(.004,.009)*lap*normalize(hull+vec2(.0001));

 float wake=abs(hull.x)-.72-.26*hull.y+.084*windN.y;float trail=(.045+.89*surge)*sin(30.*wake+clock*3.)*exp(-abs(wake)*3.)*smoothstep(-2.4,.2,hull.y)*(1.-smoothstep(1.,6.,hull.y));waterUv.y+=trail*.009;

 vec3 refl=texture2D(reflected,clamp(waterUv,.002,.998)).rgb;

 float facet=windN.y+.36*windN.x+.12*lap;

 float shine=smoothstep(.14,.42,facet)*(.24+.76*nearWave);

 vec3 water=mix(vec3(.015,.105,.155),vec3(.018,.139,.18),n2.r);vec3 norm=normalize(vec3(-.115*windN.x,1.,-.15*facet));

 float fac=.455+.434*pow(1.-abs(dot(normalize(e),norm)),2.4);

 vec3 col=mix(water,refl*vec3(.92,.99,1.02),fac);float chroma=smoothstep(.45,.83,refl.r);col+=chroma*vec3(.115,.041,.068)*(.42+1.38*n2.g);

 float jade=smoothstep(.54,.83,n2.b*.64+n*.26+n2.g*.19)*smoothstep(1.,4.2,abs(q.x));col+=vec3(.014,.098,.085)*jade;

 col+=vec3(.4,.57,.56)*pow(sat(1.-abs(ring-.78)),7.)*sat(ring)+.024*(n2.g-.48);

 col*=1.-.38*exp(-abs(skin)*6.);

 col+=vec3(.055,.107,.14)*shine+vec3(.062,.095,.127)*max(0.,lap);

 vec2 toLamp=q-lampW.xz;vec2 axis=normalize(cameraPosition.xz-lampW.xz+vec2(.0001));

 float along=dot(axis,toLamp);float lateral=dot(toLamp,vec2(-axis.y,axis.x));

 float amber=exp(-abs(lateral+windN.x*.43)*6.-abs(along-.42)*1.47)*smoothstep(-.24,.24,along);

 col+=vec3(.89,.395,.125)*amber*(.11+smoothstep(.04,.42,facet));

 vec2 off=(uv-moonUV)*vec2(res.x/res.y,1.);off+=m*vec2(.051,.024)+ring*.032;

 float pathLight=exp(-abs(off.x+windN.x*.062)*22.-abs(off.y)*7.5);

 #ifdef RETURNING

 col+=vec3(.54,.68,.87)*pathLight*shine;

 off+=vec2(.005*sin(uv.y*340.+clock*2.4),.001)*smoothstep(.01,.085,length(off));

 float lunar=length(off+vec2(.013,.019)*windN);vec4 face=texture2D(drowned,clamp(off/.137+.5,0.,1.));

 col+=vec3(.63,.77,.95)*(.29*exp(-lunar*14.)+.13*exp(-lunar*4.));

 col+=face.rgb*face.a*vec3(.48,.55,.59)*(.84+.16*smoothstep(-.28,.19,facet))*(1.-smoothstep(.055,.069,lunar));

 col+=vec3(.25,.39,.46)*exp(-abs(off.x)*9.-abs(off.y)*3.)*smoothstep(.48,.78,n2.r);

 #else

 col+=vec3(.84,.544,.602)*pathLight*shine*(.59+.41*boatU.w)*(1.-smoothstep(.07,.47,lean));

 float l=length(off);float bright=exp(-l*13.)*.44+.54*(1.-smoothstep(.028,.045,l));

 col+=vec3(1.,.69,.74)*bright*boatU.w*(1.-smoothstep(.03,.34,lean))*(.77+.19*sin(clock*2.)+.3*n2.r);

 col+=vec3(.78,.54,.32)*boatU.w*(1.-smoothstep(.0,.117,lean))*exp(-abs(l-.058-.005*sin(clock*1.55))*530.)*.32;

 #endif

 col+=vec3(.17,.25,.31)*max(0.,trail)*(.7+windN.y);col+=vec3(.88,.87,1.)*petalsLight;gl_FragColor=vec4(col,1.);}`,{breeze:{value:windMap},drowned:{value:tex.moon},impacts:{value:impacts},reflected:{value:mirror.texture},tap:{value:waterPoint},started:drip}),0,0,-49);pool.rotation.x=-P/2;



// Two suspended veils in front of the banks. Depth and camera parallax are real;

// the veil fades before the camera can cross it, and never enters the water reflection.

const gauzeStrength={value:0};

function closeFog(z,y,height,phase,opacity){

 const mat=shader(vertex,`varying vec2 v;varying vec3 world;uniform float strength,phase,opacity;

 void main(){float t=clock*(.27+.055*phase);float x=world.x-t+phase*9.;float y=v.y;

 float a=dust(vec2(x*.116,y*.54+phase+.016*clock));

 float b=texture2D(noiseTex,vec2(x*.215+t*.061,y*1.13+a*.29+phase)).g;

 float crest=.47+.105*sin(x*1.85+phase)+.125*sin(x*.94+t*.32)+.20*(a-.48)+.085*(b-.5);

 float q=y-crest;float puffs=.56+.44*sin(x*1.32+phase+.86*a+t*.29);

 float thread=dust(vec2(x*.29+t*.034,q*2.4+b*.3+phase));

 float body=exp(-q*q*26.)*(.2+.8*smoothstep(.27,.67,a*.58+b*.42));

 float curl=exp(-pow(abs(q+.043+.061*sin(x*3.2+b*4.))*14.,2.))*(.14+.86*thread);

 float amt=opacity*strength*(.21+.79*puffs)*(.94*body+.5*curl)*smoothstep(.0,.18,y)*(1.-smoothstep(.82,1.,y));

 #ifdef RETURNING

 amt*=smoothstep(.06,.63,abs(normalize(world-cameraPosition).z));

 #endif

 gl_FragColor=vec4(mix(vec3(.41,.57,.64),vec3(.63,.605,.73),b),min(.54,amt));}`,

 {strength:gauzeStrength,phase:{value:phase},opacity:{value:opacity}},{transparent:true,depthWrite:false});

 let layer=add(rect,mat,0,y,z);layer.scale.set(36,height,1);layer.renderOrder=1290+Math.round(z*10);layer.layers.set(1);

}

cam.layers.enable(1);if(reverse){closeFog(-14,1.3,4.1,3.6,.58);closeFog(-22,2.2,3.9,6.3,.36);closeFog(-4,1.9,5.4,1.1,.7);}closeFog(2.02,2.01,2.46,1.8,.47);closeFog(3.79,1.97,1.42,.27,.52);



// 夜渡：船体、舟灯与落水状态

const skiff=new T.Group();pond.add(skiff);const ray=new T.Raycaster();

const lamp=new T.Group();skiff.add(lamp);lamp.position.set(.16,.81,-2.02);

// Packed Blender export: position in 0.1 mm, UV, pigment, material ID. One indexed draw.

const boatGeo=(()=>{

 const bytes=Uint8Array.from(__assetAtob('__BIN_FILE__:assets/meshes/pond7_mesh_14.bin'),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer),n=v.getUint32(0,true),g=new T.BufferGeometry(),pos=new parent.Float32Array(n*3),uv=new parent.Float32Array(n*2),col=new parent.Uint8Array(n*3),kind=new parent.Uint8Array(n);

 for(let j=0;j<n;j++){const off=4+14*j;for(let i=0;i<3;i++){pos[j*3+i]=v.getInt16(off+i*2,true)*.0001;col[j*3+i]=bytes[off+10+i]}

 uv[j*2]=v.getUint16(off+6,true)/2048;uv[j*2+1]=v.getUint16(off+8,true)/2048;kind[j]=bytes[off+13]}

 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('pigment',new T.BufferAttribute(col,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('surface',new T.BufferAttribute(kind,1));g.setIndex(new T.BufferAttribute(new parent.Uint16Array(bytes.buffer,4+14*n),1));g.computeVertexNormals();return g;

})();

const timber=shader('varying vec2 st;'+solidVs.replace('local=position;', 'st=uv;local=position;'),`varying vec2 st;varying vec3 world,norm,paint,local;varying float kind;uniform sampler2D grainMap;

void main(){if(world.y<-.005)discard;

 vec3 N=normalize(norm),eye=normalize(cameraPosition-world);if(dot(N,eye)<0.)N=-N;

 vec3 light=normalize(vec3(-.43,.82,-.31));float slope=max(0.,dot(N,light));float grain=texture2D(grainMap,st).r;

 float stain=dust(local.xz*.89+local.y),wet=1.-smoothstep(.003,.145,local.y+.096*(stain-.5));

 vec3 d=vec3(.16,.81,-2.02)-local;float lit=exp(-length(d)*1.96)*(.29+.71*max(0.,dot(N,normalize(d))));

 float wear=smoothstep(.57,.83,grain+.13*(stain-.5));

 vec3 c=paint*(.46+.84*grain)*(.49+.52*slope)*vec3(.84,.86,1.03);

 c+=vec3(.047,.065,.092)*(.36+slope)+vec3(.061,.064,.056)*wear;

 c=mix(c,c*vec3(.43,.62,.65),wet);c+=vec3(.01,.049,.024)*exp(-abs(local.y-.07)*17.)*stain;

 c+=vec3(.23,.28,.37)*pow(max(0.,dot(N,normalize(eye+light))),26.)*(wet+.08);

 float ao=1.-.38*exp(-abs(local.y-.124)*12.)*smoothstep(.26,.57,abs(local.x));

 c*=ao;if(kind<.5&&local.y<.23)c*=.82+.18*smoothstep(.12,.27,abs(abs(local.z)-1.34));

 if(kind>.5&&kind<1.5)c*=.69;

 c+=vec3(.54,.205,.068)*lit*(.5+.64*grain);

 if(kind>2.5&&kind<3.5){float h=(local.y-.81)/.20;c=mix(vec3(1.26,.68,.34),vec3(.73,.24,.095),h*h)*(.94+.06*sin(h*72.)+.07*(grain-.5));}

 if(kind>3.5)c=paint*.87+vec3(.09,.04,.05);

 gl_FragColor=vec4(mix(air(c,world),c,kind>2.5&&kind<3.5?.62:0.),1.);}`,{grainMap:{value:tex.fibre}});

const body=add(boatGeo,timber,0,0,0,skiff);body.name='夜渡 · 旧杉木舟';

const halo=add(rect,shader(vertex,`varying vec2 v;void main(){float a=length(v-.5);gl_FragColor=vec4(1.,.4,.21,exp(-a*10.)*.78*(.92+.08*sin(clock*2.)));}`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,lamp);halo.raycast=()=>{};halo.scale.set(1.55,1.55,1);

const moonUV=new T.Vector2(), lampW=V(),boatU=new T.Vector4();Object.assign(pool.material.uniforms,{moonUV:{value:moonUV},boatU:{value:boatU},lampW:{value:lampW},surge:{value:0},lean:{value:0}});

const letter=$('letter'),rise=$('rise');let voyage=0,dive=0,sail=false,sink=false,then=performance.now(),hot=false;

function retreat(){if(reverse&&!letter.hidden){letter.hidden=true;canvas.focus();return}if(sink||dive>0){sink=false;letter.hidden=true;canvas.focus();return}if(sail||voyage>0){sail=false;wantPan=wantTilt=wantZoom=0;return}frameElement.leavePond(false)}

rise.onclick=retreat;

function onMoon(x,y){return Math.hypot((x-width*moonUV.x)/Math.max(43,height*.083),(y-height*(1-moonUV.y))/Math.max(48,height*.116))<1}

function onSkiff(x,y){
 cam.updateMatrixWorld();skiff.updateWorldMatrix(true,true);
 ray.setFromCamera({x:2*x/width-1,y:1-2*y/height},cam);
 if(ray.intersectObject(skiff,true).length)return true;
 const p=skiff.getWorldPosition(new T.Vector3()).project(cam);
 return Math.abs(p.z)<=1&&Math.hypot((x-(1+p.x)*width*.5)/Math.max(26,height*.082),(y-(1-p.y)*height*.5)/Math.max(20,height*.046))<1;
}

function select(x,y,key=false){if(reverse){if(key||onMoon(x,y)||onSkiff(x,y))readLetter();else hit(x,y);return}if(dive>0||sink)return;if(!sail&&voyage===0&&(key||onSkiff(x,y))){sail=true;wantPan=wantTilt=wantZoom=hx=hy=0;return}

 if(voyage===1&&sail&&(key||onMoon(x,y))){hit(moonUV.x*width,(1-moonUV.y)*height);sink=true;wantPan=wantTilt=hx=hy=0;return}if(!key)hit(x,y)}

function journey(now){const delta=Math.min(1.2,Math.max(0,(now-then)*.001));then=now;

 if(reverse){

 // Hold the distant light, ease into a drift, then coast to rest by the bridge.

 const f=clamp((crossing-3)/(slow?52:42)),run=f<.18?f*f/.27:f<.68?(f-.09)/.75:1-(1-f)**2/.48;

 const x=mix(.51,3.25+.89*small,run)-1.1*Math.sin(P*run),z=mix(.97,-21.7,run);

 const heading=-Math.atan2(2.74+.89*small-3.46*Math.cos(P*run),22.67);

 skiff.position.set(x,.019*Math.sin(tU.value*1.38),z);skiff.rotation.set(.012*Math.cos(tU.value),heading,.023*Math.sin(tU.value*1.34));skiff.updateMatrixWorld(true);

 pool.material.uniforms.surge.value=(1.-ease((f-.66)/.34))*.93;lamp.getWorldPosition(lampW);boatU.set(x,z,heading,0);back.setAttribute('aria-label','退回回廊');return {deck:0,go:0,drop:0};}

 voyage=clamp(voyage+(sail?1:-1)*delta/(slow?.32:sail?6.7:3.1));dive=clamp(dive+(sink?1:-1)*Math.min(delta,.105)/(slow?.32:sink?4.65:2.9));

 if(sink&&dive>.805&&letter.hidden)readLetter()

 back.setAttribute('aria-label',sink?'浮上水面':sail?'回到岸边':'退回门前');

 const deck=ease(voyage/.36),go=ease((voyage-.29)/.71),drop=ease((dive-.086)/.39),turn=mix(-.94+small*.63,-.265+small*.12,deck);

 skiff.position.set(mix(.51-small*.45,.01,deck),.016*Math.sin(tU.value*1.56)-.058*Math.sin(deck*P),mix(.97,-3.65,go));skiff.rotation.set(.007*Math.cos(tU.value),turn,.013*Math.sin(tU.value*1.34)+.046*Math.sin(deck*TAU)*Math.sin(deck*P));skiff.updateMatrixWorld(true);pool.material.uniforms.surge.value=Math.sin(go*P);lamp.getWorldPosition(lampW);boatU.set(skiff.position.x,skiff.position.z,turn,ease((voyage-.41)/.58));

 return {deck,go,drop};}



// Film response: bleed only the brighter areas; shadows keep blue-green detail.

const screen=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);

const film=shader(`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,`varying vec2 q;uniform sampler2D buf;uniform float flash,depth;

void main(){vec2 uv=q;vec2 px=1./res;vec3 c=texture2D(buf,uv).rgb;vec3 a=texture2D(buf,uv,1.8).rgb;vec3 b=texture2D(buf,uv,3.8).rgb;vec3 d=texture2D(buf,uv,5.7).rgb;

 vec3 soft=a*.42+b*.36+d*.22;float lum=dot(soft,vec3(.27,.54,.19));

 c=mix(c,a,.195);c+=pow(soft,vec3(2.1))*.064+max(d-.34,vec3(0.))*.11;float edge=smoothstep(.23,.73,length((uv-.5)*vec2(1.,.97)));

 c=mix(c,soft,edge*.15);c=c*(1.-.54*edge);c=mix(c,vec3(.017,.021,.044)+c*.87,paper*.33);c+=vec3(.042,.055,.076)*flash;

 c+=paper*vec3(.19,.105,.032)*smoothstep(.075,.32,soft.r);c*=mix(vec3(.77,.82,.91),vec3(.75,.8,.88),arrive);c=(c-vec3(.226)) * 1.058 + vec3(.23,.226,.246);c=mix(c,vec3(dot(c,vec3(.26,.57,.17))),.068);vec3 roll=max(c-.85,vec3(0.));c=min(c,vec3(.85))+.15*(1.-exp(-roll*6.66));

// Keep sampling the live pond and its reflected sky through the moving interface.

 if(depth>0.){

 float t=clock, aspect=res.x/res.y;

 float lean=smoothstep(.015,.38,depth),sink=smoothstep(.37,.97,depth);

 float contact=exp(-pow(abs(depth-.426)*11.,2.));

 vec2 p=vec2((uv.x-.5)*aspect,uv.y-.5);

 vec2 w=vec2(.22*p.x,.37*p.y)+vec2(t*.012,-t*.017);

 vec3 slowN=texture2D(noiseTex,w*.61+vec2(.34,.29)).rgb-.5;

 vec3 ripple=texture2D(noiseTex,w+slowN.rg*.061).rgb-.5;

 vec3 fine=texture2D(noiseTex,w*vec2(1.5,2.3)+vec2(-.025*t,.016*t)).rgb-.5;

 float front=smoothstep(.306,.543,depth)*1.58-.29;

 float gap=uv.y-front+.115*p.x+.045*sin(9.*p.x+3.6*t)+.11*slowN.x+.061*ripple.r+.018*fine.g+.017*sin(21.*p.x+slowN.y*3.+t*2.);

 float below=1.-smoothstep(-.032,.039,gap);float rim=exp(-abs(gap)*48.);

 vec2 lens=vec2(.12*slowN.x+.046*ripple.r,.087*slowN.b+.09*ripple.g+.044*fine.r);

 vec2 u=uv+lens*contact*.31;u.y+=rim*(.045+.085*ripple.r);

 float blur=contact*1.75+1.4*rim;

 vec3 above=texture2D(buf,clamp(u,.001,.999),blur).rgb*vec3(.76,.8,.88)+vec3(.0,.0,.012);

 c=mix(c,above,sat(.88*contact+rim));

 // Refraction bends the existing tree silhouettes, moon and wave crests upward as the eye sinks.

 float top=1.-uv.y;float cap=exp(-top*(3.1+sink*1.25));

 vec2 through=uv+lens*(.48+.61*contact+.57*sink);

 through.x+=p.x*.055*contact;through.y-=sink*(.55-.23*top)+.025*rim;

 through.y=abs(through.y);through.x=1.-abs(1.-through.x);through.x=abs(through.x);

 vec3 seen=texture2D(buf,clamp(through,.002,.998),.38+1.37*contact+sink*top*3.4).rgb;

 vec3 tinted=seen*vec3(.56,.72,.86)+vec3(.012,.044,.058);

 float shaft=(p.x+.09-.14*top)/(.57+top);float rays=dust(vec2(.16*shaft+t*.005+.007*slowN.x,.22+t*.003));

 float focus=exp(-abs(shaft)*2.6);float caustic=smoothstep(.20,.69,.37+.58*ripple.r+.3*fine.g+.46*slowN.b);

 vec3 deep=mix(vec3(.02,.038,.095),vec3(.092,.191,.254),uv.y)+vec3(.16,.22,.28)*rays*(.22+focus)*uv.y;

 deep+=vec3(.12,.2,.21)*cap*(caustic+.34*focus)+vec3(.28,.165,.21)*focus*cap;

 float atten=sat((.19+.81*sink)*(1.-cap*.83)+.18*top);

 vec3 water=mix(tinted,deep,atten);water+=vec3(.096,.144,.15)*exp(-top*13.)*caustic;

 water*=1.-.38*edge;

 // Bubbles rise with independent velocities, fine highlights only on their rims.

 for(int i=0;i<3;i++){

 float j=float(i);vec2 grid=p*(5.8+j*8.7);grid.y-=t*(.54+.29*j)+depth*(10.+3.*j);grid.x+=.18*sin(grid.y*1.3+t*.82);

 vec2 cell=floor(grid);float h=fract(sin(dot(cell,vec2(38.17,73.12)))*42872.);vec2 v=fract(grid)-.19-.62*vec2(h,fract(h*37.28));v.y*=1.1;

 float R=.022+.096*pow(h,4.);float r=length(v);float hi=exp(-abs(r-R)*125.)*(.15+.76*max(0.,dot(v,vec2(-.47,.8))/R));

 water+=vec3(.57,.72,.82)*hi*step(.52,h)*(.095+.52*contact+.21*exp(-abs(depth-.54)*10.));}

 c=mix(c,water,below);c+=vec3(.18,.26,.30)*rim*(.13+.56*caustic+.44*ripple.g)+vec3(.061,.08,.102)*contact*(.53+caustic);

 }

 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*8.)*vec2(17.,5.),vec2(.06711056,.00583715))));c+=(grain-.5)*(.025+.008*edge);gl_FragColor=vec4(c,1.);}`,

 {buf:{value:frame.texture},flash:{value:0},depth:{value:0}},{depthWrite:false,depthTest:false});add(new T.PlaneGeometry(2,2),film,0,0,0,screen).frustumCulled=false;

const slow=matchMedia('(prefers-reduced-motion:reduce)').matches,back=$('back'),sound=$('sound');

let width,height,aspect,small,progress=0,goal=0,aim=0,near=0,hx=0,hy=0,px=0,py=0,zoom=0,pan=0,tilt=0,wantPan=0,wantTilt=0,wantZoom=0,grab=null,age=0,last=performance.now(),dirty=true,frames=0;

let avg=16,ratio=1,prevScale=0,rafId=0,travelStart=-1,travelBase=0;

const gpu=renderer.getContext(),info=gpu.getExtension('WEBGL_debug_renderer_info');

const software=info&&/swiftshader|llvmpipe|software rasterizer/i.test(gpu.getParameter(info.UNMASKED_RENDERER_WEBGL));let direct=true;goal=progress=1;

function setSize(){width=innerWidth;height=innerHeight;aspect=width/height;small=1-ease((aspect-.57)/.86);compactU.value=small;

 let scale=Math.min(devicePixelRatio||1,1.7,Math.sqrt((software?920000:2020000)/Math.max(1,width*height)));let W1=Math.round(width*scale*ratio),H1=Math.round(height*scale*ratio);

 renderer.setSize(Math.round(width*scale),Math.round(height*scale),false);resolution.set(W1,H1);frame.setSize(W1,H1);mirror.setSize(Math.ceil(W1*.58),Math.ceil(H1*.58));

 pocket.visible=small>.4;pocket.scale.x=1+Math.max(0,aspect-.46)*1.5;cam.aspect=aspect;cam.fov=50+small*7;cam.updateProjectionMatrix();refl.aspect=aspect;refl.fov=cam.fov;refl.updateProjectionMatrix();

 for(let {obj,x,mobileShift} of accents)obj.position.x=x+small*mobileShift+(1-small)*Math.sign(x)*(Math.abs(mobileShift)>1?.76:.13);

 dirty=true;

}

function sync(){back.hidden=!goal;canvas.style.cursor=goal?'grab':'pointer';if(window.GardenAudio)GardenAudio.setScene(goal?'pond':'corridor')}

function visit(on){if(goal===+on)return;travelStart=performance.now();travelBase=progress;goal=+on;if(!on){wantPan=wantTilt=wantZoom=0;aim=0}if(slow){progress=goal;travelStart=-1}sync();dirty=true}

function hit(x,y){let p=V(x/width*2-1,1-y/height*2,.5).unproject(cam).sub(cam.position).normalize();if(p.y>=-.028)return;let k=-cam.position.y/p.y;if(k>41)return;waterPoint.copy(cam.position).addScaledVector(p,k);drip.value=tU.value}

let live=false;

function draw(now){if(frameElement?.readingBook&&live){last=now;rafId=requestAnimationFrame(draw);return;}if(document.hidden)return;

 let dt=Math.min(.31,Math.max(.0002,(now-last)/1000));last=now;age+=dt;if(live&&reverse)crossing+=dt;

 if(frames>1){const ms=dt*1000; if(ms<140)avg=avg*.82+ms*.18; if(frames-prevScale>(software?5:16)&&avg>54&&ratio>.81&&ms<140){ratio=Math.max(.8,ratio*.9);prevScale=frames;setSize()}else if(frames-prevScale>140&&avg<19&&ratio<.99){ratio=Math.min(1,ratio*1.1);prevScale=frames;setSize()}}tU.value+=dt*(slow?.13:1);

 let prev=progress;

 if(travelStart>=0){const elapsed=Math.max(0,now-travelStart)*.001;progress=clamp(travelBase+(goal?1:-1)*elapsed/(goal?5.65:3.55));if(progress===goal)travelStart=-1}

 const move=ease(progress),push=ease((progress-.435)/.565),hinge=ease((progress-.19)/.587),gate=1-push;

 const gain=1-Math.exp(-dt*5);const was=px+py+pan+tilt+zoom;

 px+=gain*(hx-px);py+=gain*(hy-py);near+=gain*(aim-near);pan+=gain*(wantPan-pan);tilt+=gain*(wantTilt-tilt);zoom+=gain*(wantZoom-zoom);

 const gold=1-ease(progress/.661);goldU.value=gold;entryU.value=hinge;

 film.uniforms.flash.value=0;let drift=0;

 updateBlossoms(tU.value,small);

 const {deck,go,drop}=journey(now);film.uniforms.depth.value=dive;pool.material.uniforms.lean.value=dive;

 let cameraX=gate*(-.048+px*.084)+push*(pan*.69+px*.14),cameraY=mix(1.87,2.46,push)+py*.033, cameraZ=mix(15.01+small*2.13,6.05+small*1.71-zoom,push);

 const shore=push*(1-deck);cameraY+=.33*shore;

 const reach=ease((dive-.01)/.316), plunge=ease((dive-.186)/.235), settle=ease((dive-.36)/.31);

 cameraX=mix(cameraX,skiff.position.x-.13,deck)-1.25*reach-.42*plunge;cameraY=mix(cameraY,1.64+.009*Math.sin(tU.value*1.56),deck)-.24*reach-1.16*plunge;cameraZ=mix(cameraZ,skiff.position.z+.98,deck)-.68*reach-1.13*plunge;

 gauzeStrength.value=(1.-deck)*ease((progress-.76)/.24)*(slow?.57:1);cam.position.set(cameraX,cameraY,cameraZ);let yaw=mix(.012+px*.013,pan*.135+px*.027,push);let pitch=mix(.069-.035*small,-.072,move)+tilt*.132*move+py*.018+drift*.056;

 cam.fov=refl.fov=50+small*7+push*(12-small*5)-deck*3;cam.updateProjectionMatrix();refl.updateProjectionMatrix();

 pitch-=shore*(.106-.034*small)+deck*(.03+go*.032)+.22*reach-.255*settle;yaw+=deck*(.06-.09*go)-.16*reach+.14*settle;

 if(reverse){cameraX=6.38;cameraY=4.29;cameraZ=-28.86+.27*zoom;cam.position.set(cameraX,cameraY,cameraZ);

 yaw=P+.247+pan*.33+px*.021;pitch=-.336+tilt*.31+py*.017;cam.fov=refl.fov=60+small*9-zoom*4;cam.updateProjectionMatrix();refl.updateProjectionMatrix()}

 cam.rotation.order='YXZ';cam.rotation.set(pitch,-yaw,.044*reach-.044*settle,'YXZ');cam.updateMatrixWorld();

 refl.position.set(cameraX,-cameraY,cameraZ);refl.rotation.set(-pitch,-yaw,.044*reach-.044*settle,'YXZ');refl.updateMatrixWorld();

 const moon=V(-10.7+small*5.2,29.4,-86).project(refl);moonUV.set(.5+.5*moon.x,.5-.5*moon.y);if(reverse){const orb=V(5.61-1.04*small,0,-18.86).project(cam);moonUV.set(.5+.5*orb.x,.5+.5*orb.y)}halo.quaternion.copy(cam.quaternion);halo.quaternion.premultiply(skiff.quaternion.clone().invert());

 if(((voyage>0&&voyage<1)||(dive>0&&dive<.69)||dirty||prev!==progress||frames%(software?6:3)===0||Math.abs(was-px-py-pan-tilt-zoom)>.0005)){pool.visible=false;renderer.setRenderTarget(mirror);renderer.render(pond,refl);dirty=false}

 pool.visible=true;

 {renderer.setRenderTarget(frame);renderer.render(pond,cam);}renderer.setRenderTarget(null);renderer.render(screen,quadCam);

 if(!frames){canvas.classList.add('show');sound.hidden=false}

 frames++;canvas.dataset.view=!letter.hidden?'letter':reverse?'bridge':dive>0?'diving':voyage===1?'moon':voyage>0?'sailing':progress===1?'pond':progress===0?'threshold':'opening';if(live)rafId=requestAnimationFrame(draw)

}

canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;canvas.setPointerCapture(e.pointerId);grab={x:e.clientX,y:e.clientY,pan:wantPan,tilt:wantTilt};if(goal)canvas.style.cursor='grabbing'});

canvas.addEventListener('pointermove',e=>{if(!e.isPrimary)return;

 if(dive>0)return;

 if(progress===1&&!grab){hot=reverse?(onMoon(e.clientX,e.clientY)||onSkiff(e.clientX,e.clientY)):voyage===1?onMoon(e.clientX,e.clientY):voyage===0&&onSkiff(e.clientX,e.clientY);canvas.style.cursor=hot?'pointer':'grab'}

 if(grab){let dx=e.clientX-grab.x,dy=e.clientY-grab.y;if(goal&&progress>.75&&!sink){wantPan=clamp(grab.pan-dx/width*2.9,-1.12,1.12);wantTilt=clamp(grab.tilt+dy/height*2.58,-1,1)}return}

 if(e.pointerType==='mouse'&&!slow){hx=e.clientX/width-.5;hy=.5-e.clientY/height;aim=clamp(1-Math.abs(hx)*2.9)}});

canvas.addEventListener('pointerup',e=>{if(!e.isPrimary||!grab)return;let dx=e.clientX-grab.x,dy=e.clientY-grab.y;grab=null;

 if(!goal&&(Math.hypot(dx,dy)<14||dy< -25||Math.abs(dx)>35))visit(true);else if(goal&&progress===1&&Math.hypot(dx,dy)<11)select(e.clientX,e.clientY);canvas.style.cursor=goal?'grab':'pointer'});

canvas.addEventListener('pointercancel',()=>{grab=null;sync()});canvas.addEventListener('pointerleave',()=>{hx=hy=aim=0});

canvas.addEventListener('wheel',e=>{e.preventDefault();if(sail||dive>0)return;if(!goal&&e.deltaY>3)visit(true);else if(progress===1)wantZoom=clamp(wantZoom+e.deltaY*.0016,-.94,1.26)},{passive:false});

back.onclick=()=>{retreat();canvas.blur()};sound.onclick=()=>{let ok=GardenAudio.toggle();sound.setAttribute('aria-pressed',String(ok))};

window.addEventListener('keydown',e=>{if(!document.body.classList.contains('arrived')&&e.key!=='Escape')return;if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.key==='Enter'))return;

 if(e.key==='Escape'||e.key==='Backspace'){retreat();e.preventDefault();return}

 if(e.code==='KeyE'){e.preventDefault();if(!e.repeat&&progress===1)select(0,0,true);return}
 if(['Enter',' ','ArrowUp','w','W'].includes(e.key)){e.preventDefault();if(!goal)visit(true);else if(e.key==='Enter'||e.key===' ')progress===1&&select(0,0,true);else wantZoom=clamp(wantZoom+.16,-.94,1.26)}

 if(['ArrowDown','s','S'].includes(e.key))wantZoom=clamp(wantZoom-.16,-.94,1.26);

 if(['ArrowRight','d','D'].includes(e.key))wantPan=clamp(wantPan+.12,-1.12,1.12);if(['ArrowLeft','a','A'].includes(e.key))wantPan=clamp(wantPan-.12,-1.12,1.12);

 if(e.key.toLowerCase()==='g'&&!goal&&!slow){direct=false;age=0}

 if(e.key.toLowerCase()==='r')wantPan=wantZoom=wantTilt=hx=hy=0;

});

window.addEventListener('resize',()=>{setSize();if(!live)draw(performance.now())});document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(rafId);if(!document.hidden){last=performance.now();dirty=true;if(live)rafId=requestAnimationFrame(draw)}});

setSize();last=performance.now();draw(last);

frameElement.edition=reverse?2:1;frameElement.still=()=>{grab=null};frameElement.pause=()=>{live=false;cancelAnimationFrame(rafId)};frameElement.startLake=()=>{

 if(live)return;setSize();grab=null;if(frameElement.__gardenStarted){live=true;sync();last=performance.now();dirty=true;rafId=requestAnimationFrame(draw);return}frameElement.__gardenStarted=true;if(!preview&&frameElement.dataset.preview!=='skiff'){parent[visitKey]=count+1;try{parent.localStorage.setItem(visitKey,String(count+1))}catch{}}

 live=true;sync();last=performance.now();dirty=true;

 sound.setAttribute('aria-pressed',String(GardenAudio.isEnabled()));

 rafId=requestAnimationFrame(draw);

};

sound.setAttribute('aria-pressed',String(GardenAudio.isEnabled()));

frameElement.pondReady();

}catch(err){fail(err)}

})();

