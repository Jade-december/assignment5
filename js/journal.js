/* 园中游记 · Keeper of the book. Only a completed doorway crossing can award a seal. */
window.GardenJournal=function({scene,camera,state,canvas,active,stop,invalidate}){
 const T=THREE,catalog=GardenCatalog,storage='garden:journal:v2',legacyStorage='garden:journal:v1',rooms=['gallery','lantern','pond'],names=['长卷','灯阵','月池'],modes=['自然轮换','一周目','二周目'];
 const load=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let m={owned:false,mode:0,page:0,seals:[],traces:[],read:[]};
 try{Object.assign(m,JSON.parse(load(storage)||load(legacyStorage)||'{}'))}catch{}
 // Only crossing the garden gate counts. Returning visitors inherit the book even if they skipped it.
 const visitKey='garden:book:first-entry';let enteredHere=false;
 if(load(visitKey)||m.owned)m.owned=true;
 // 一周目是首次入园的叙事状态：每次锁定一周目，都从桌案上的未收存书册开始，而不是直接显示随身书册。
 if(m.mode===1)m.owned=false;
 function arrive(){if(enteredHere)return;enteredHere=true;
  if(load(visitKey)&&m.mode!==1)m.owned=true;
  write(visitKey,'1');save();
 }
 const save=()=>write(storage,JSON.stringify(m)),seen=id=>m.read.includes(id)||load('garden:lamp:'+id)==='1';
 function record(id){if(!m.read.includes(id)){m.read.push(id);save()}write('garden:lamp:'+id,'1')}
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const table=new T.Group(),book=new T.Group();scene.add(table);table.add(book);table.position.set(-1.52,.195,5.34);table.rotation.y=.23;
 const edge=new T.LineBasicMaterial({color:0xcbbd9a,transparent:true,opacity:.78}),paper=new T.LineBasicMaterial({color:0xffedc9});
 const dark=new T.MeshBasicMaterial({color:0x080807}),ivory=new T.MeshBasicMaterial({color:0xeadbb7});
 function block(g,x,y,z,w,h,d,mat=dark,line=edge){const geo=new T.BoxGeometry(w,h,d),o=new T.Mesh(geo,mat);g.add(o);o.position.set(x,y,z);if(line)o.add(new T.LineSegments(new T.EdgesGeometry(geo),line));return o}
 block(table,0,1,0,1.68,.085,.89);block(table,0,.927,0,1.56,.059,.8);
 for(const s of [-1,1]){block(table,0,.826,s*.33,1.34,.082,.065);block(table,0,.24,s*.33,1.38,.045,.05);
 for(const t of [-1,1]){block(table,s*.676,.45,t*.33,.083,.906,.082);block(table,s*.676,.04,t*.33,.124,.065,.12);block(table,s*.566,.735,t*.33,.25,.045,.052).rotation.z=-s*.8}
 block(table,s*.676,.21,0,.06,.066,.67);block(table,s*.676,.77,0,.07,.07,.66)}
 book.position.set(.045,1.074,.026);book.rotation.set(.41,-.11,0);book.position.y+=.14;
 block(table,0,1.122,-.205,.51,.173,.115);block(book,0,0,0,.608,.056,.716,dark,paper);
 for(let i=0;i<4;i++)block(book,-i*.009,.037+i*.009,0,.596,.006,.70,dark,paper);
 const lid=new T.Group();book.add(lid);lid.position.set(-.324,.077,0);block(lid,.301,0,0,.6,.012,.713,dark,paper);const ink=document.createElement('canvas');ink.width=512;ink.height=608;
 const cx=ink.getContext('2d');cx.fillStyle='#090909';cx.fillRect(0,0,512,608);cx.fillStyle='#eadbb7';cx.fillRect(355,44,105,341);cx.font='72px KaiTi';cx.fillStyle='#15100e';[...'园中游记'].forEach((t,j)=>cx.fillText(t,371,121+83*j));
 cx.strokeStyle='#e5d8b5';cx.lineWidth=3;cx.beginPath();cx.moveTo(46,0);cx.lineTo(46,608);for(let j=0;j<6;j++){cx.moveTo(0,54+100*j);cx.lineTo(47,54+100*j)}cx.stroke();
 const cloth=new T.CanvasTexture(ink);cloth.colorSpace=T.SRGBColorSpace;cloth.anisotropy=4;
 const face=new T.Mesh(new T.PlaneGeometry(.592,.704),new T.MeshBasicMaterial({map:cloth}));face.position.set(.301,.007,0);face.rotation.x=-Math.PI/2;lid.add(face);
 const hit=block(book,0,.04,0,.96,.32,1.06,new T.MeshBasicMaterial({visible:false}),null),ray=new T.Raycaster();
 // An extinguished wick and a single fallen petal remain when the book is taken.
 for(const [h,w] of [[1.071,.2],[1.166,.047],[1.272,.23],[1.355,.086],[1.448,.012]])block(table,-.59,h,-.15,w,w===.047?.18:w===.086?.14:.033,w);
 const petal=new T.Mesh(new T.SphereGeometry(.048,10,6),ivory);petal.position.set(.51,1.048,.27);petal.scale.set(1,.09,.52);table.add(petal);
 const dialog=document.createElement('dialog'),pouch=document.createElement('button'),toast=document.createElement('div');
 dialog.id='travelBook';dialog.setAttribute('aria-label','园中游记');pouch.id='carryBook';pouch.title='园中游记 · B';pouch.setAttribute('aria-label','展阅园中游记 B');pouch.innerHTML='<svg viewBox="0 0 42 48" fill="none" stroke="currentColor"><path d="M6 7L34 4V39L6 42Q2 42 3 38V10Q3 7 6 7V42M34 8H38V43L6 46M9 14L2 15M9 33L2 34M25 9V22H30V9Z"/></svg><span>B</span>';pouch.hidden=true;toast.id='gardenNotice';toast.setAttribute('role','status');document.body.append(pouch,dialog,toast);
 let timer,cover=false,zoomed=false,turning=false,fromRoom=null,leafVisible=false;
 const near=()=>state.entered&&state.ready&&!active()&&camera.position.z>3.6&&camera.position.z<15&&Math.abs(camera.position.x-table.position.x)<4.6;
 function point(e){if(m.owned||!near())return false;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);return !!ray.intersectObject(hit,false).length}
 function notify(text){clearTimeout(timer);toast.textContent=text;toast.classList.add('visible');timer=setTimeout(()=>toast.classList.remove('visible'),2500)}
 function update(t){if(state.entered)arrive();table.visible=state.entered&&state.progress<.29;book.visible=!m.owned;table.position.x=innerWidth/innerHeight<.85?-.88:-1.52;
  if(!m.owned&&!reduced)lid.rotation.z=.025+.14*Math.pow(Math.max(0,Math.sin(1.86*t)),6);
  pouch.hidden=!state.entered||!m.owned||dialog.open;
 }
 function prepare(frame,key){if(m.mode)frame.dataset.preview=[['paper','firstLights','skiff'],['ash','drowned','bridge']][m.mode-1][rooms.indexOf(key)]}
 function enter(frame,key){arrive();const i=rooms.indexOf(key),mark=i+3*(frame.edition-1);if(!Number.isInteger(mark)||i<0)return;
  if(!m.seals.includes(mark)){m.seals.push(mark);save()}
  frame.recordReading=record;frame.alreadyRead=seen;frame.traceVisit=()=>{if(!m.traces.includes(mark)){m.traces.push(mark);save()}};
  if(!frame.__journalKeys){frame.__journalKeys=true;frame.contentWindow.addEventListener('keydown',keyDown,true)}frame.parentElement.append(pouch);pouch.hidden=!m.owned;
 }
 function leave(){if(dialog.open)store();document.body.append(pouch);pouch.hidden=!m.owned;fromRoom=null}
 function home(){const f=active();if(dialog.open)store();if(f){f.leavePond(false);canvas.focus({preventScroll:true})}}
 document.querySelectorAll('[data-round]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.round===m.mode)));
 function mode(n){m.mode=n;if(n===1){m.owned=false;m.page=0}save();document.querySelectorAll('[data-round]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.round===n)));invalidate();if(active())home();else if(dialog.open)store();notify('全园 · '+modes[n]+(n?'　下次推门生效':'　按各室原进度继续'))}
 const seal=(txt,k,ink=true)=>`<span class="chop c${k%3} ${ink?'ink':'blank'}" style="--angle:${[-6,4,-9,5,-4,7][k]||-4}deg">${ink?txt:'　'}</span>`;
 const titles=['余烬','照夜','水月','飞灰','沉城','归舟'];

 const allRooms=()=>rooms.every((_,i)=>m.seals.includes(i)||m.seals.includes(i+3));
 const experienced=i=>m.traces.includes(i)||m.traces.includes(i+3);
 function marks(){return `<div class="stamps"><h3>游园留印 <small>${m.seals.length} / 6</small></h3>`+[0,1].map(j=>`<div><small>${j?'贰':'壹'}周目</small>`+names.map((name,i)=>`<span title="${name} · ${titles[3*j+i]}">${seal(titles[3*j+i],i+3*j,m.seals.includes(3*j+i))}<small>${name}</small></span>`).join('')+'</div>').join('')+'</div>'}
 function rules(){return `<div class="rubric">卷 首　／　入 园 须 知</div><h2>${allRooms()?'原来是你。':'来者，见字如晤。'}</h2>
 <p>此园久无人居，草木自行生长。<br>园中只有三扇门。再来时若景致不同，<br>不必疑心走错了路。</p>
 <p class="rules"><i>壹</i>${m.traces.includes(0)?'你没有扑灭那场火。':m.traces.includes(3)?'风替你翻完了残卷。':'长卷若起火，请勿扑灭。'}<br><i>贰</i>${experienced(1)?'它还记得你掌心的温度。':'若有灯向你而来，不妨接住它。'}<br><i>叁</i>${m.traces.includes(2)?'你曾经触碰过月亮。':m.traces.includes(5)?'那条船已认得归途。':'若天上无月，请往水里寻。'}</p>
 <p>园中无人掌灯，无人撑船。<br>${allRooms()?'此书已是你的了。':'离园时，此书不必归还。'}</p>${controls()}`}
 function controls(){return `<div class="keyleaf"><div><b>B</b> 展阅 / 收存　 <b>H</b> 回廊　 <b>← →</b> 翻页</div><div>全园周目 · Shift ＋ 数字，或点选</div><div class="modes">${[1,2,0].map(n=>`<button data-mode="${n}" aria-pressed="${m.mode===n}">${n} ${modes[n]}</button>`).join('')}</div><small>锁定周目后回廊重入。自然轮换沿用原进度。</small></div>`}
 function profile(){return `<div class="rubric">园 主　／　个 人 资 料</div><div class="resumePaper"><img src="assets/textures/resume-pdf.png?v=18" alt="陈玉瑶个人简历"></div><p class="resumeActions">${action('cv','展阅完整作品集 ↗')}　<a href="陈玉瑶-个人简历.pdf?v=18" download>下载原始 PDF ↓</a></p><div class="imprints">${m.seals.map(k=>seal(titles[k],k)).join('')}</div>`}
 function lastLeaf(){return `<div class="rubric">卷 尾　／　来 信</div><h2>梦醒之后，仍可相逢。</h2><p style="letter-spacing:normal;line-height:1.7">现居西安　·　意向实习城市：南京<br><a href="mailto:3312116516@qq.com">3312116516@qq.com</a><br><a href="mailto:Jade_E@yeah.net">Jade_E@yeah.net</a><br><a href="https://jade-december.github.io/assignment2/songs/" target="_blank" rel="noopener">Jadeite ↗</a></p><p>${action('cv','完整简历与作品 ↗')}</p>${marks()}<p>${allRooms()?seal('曾来',2)+'　园中诸事，书会记得。':'亲身入室，方能留印。'}</p>`}
 const action=(a,t)=>`<button data-act="${a}">${t}</button>`;
 // All exposed edges are adjacent slices of one continuous ink landscape.
 const landscape=document.createElement('canvas');landscape.width=256;landscape.height=840;
 {const c=landscape.getContext('2d');c.fillStyle='#c8b995';c.fillRect(0,0,256,840);c.fillStyle='#f4ebce';c.beginPath();c.arc(134,172,60,0,7);c.fill();for(let j=0;j<7;j++){c.fillStyle=['#b1a789','#a79e84','#908e79','#797d70','#616e66','#4e5f58','#32474a'][j];c.beginPath();c.moveTo(0,840);for(let x=0;x<=256;x++)c.lineTo(x,295+j*78+71*Math.sin(.013*x+j*2)+15*Math.sin(x*.043+j)+3*Math.sin(x*.24));c.lineTo(256,840);c.fill()}}
 const edgeArt=landscape.toDataURL();
 function coverView(){cover=true;dialog.innerHTML=`<section class="binding"><button class="silk" data-act="read" aria-label="翻开园中游记"><span class="threads"></span><strong>园中游记</strong><em>陈玉瑶　记</em></button><nav>${action('read','展 阅')}${action('store','收 存')}</nav><small>收存后按 B 或点书册，随时展阅</small></section>`}
 const bookPages=catalog.projects.flatMap(p=>p.id!=='carp'?[p]:p.items.map(item=>({id:p.id,name:item.key==='film'?'十五幕':'纸剧场',title:item.title,verse:item.text,items:[item]})));
 const pageMarks=['壹','贰','叁','肆','伍','陆','柒','捌','玖','拾'];
 const lastPage=bookPages.length+1;
 // Keep the previous bookmark when inserting the film after the paper theatre.
 if(!m.filmLeaf){if(m.page>4)m.page++;m.filmLeaf=true;save()}
 function render(){cover=false;const i=m.page-1,project=bookPages[i];let left=rules(),right=profile();
 if(project){left=`<div class="rubric">灯 下　／　${project.name}</div><h2>${project.title}</h2><p>${project.items[0].role}</p><p>${project.verse}</p><p class="index">${bookPages.map((p,j)=>`<button class="${seen(p.id)?'read':''}" data-page="${j+1}" aria-current="${j===i}">${'壹贰叁肆伍陆柒'[j]}　${p.name}</button>`).join('')}</p>${action('cv','完整简历 · 全部作品 ↗')}`;right=`<div class="rubric">作 品　／　${project.items.length} 件</div><button class="plate" data-act="zoom" aria-label="查看${project.title}"></button><p>${project.items.map(p=>p.title).join('<br>')}</p>${action('zoom','展阅原作 ↗')}`}
 if(m.page===lastPage){left=rules();right=lastLeaf()}
 dialog.innerHTML=`<div class="folio"><div class="spread ${experienced(1)?'gilt':''} ${m.traces.includes(0)?'scorched':''} ${experienced(2)?'tide':''}"><section class="verso">${left}</section><section class="recto">${right}</section><aside>${['序',...pageMarks.slice(0,bookPages.length),'印'].map((t,j)=>`<button data-page="${j}" aria-label="${['个人资料',...bookPages.map(p=>p.title),'游园留印'][j]}" class="${j>0&&j<lastPage&&seen(bookPages[j-1].id)?'read':''}" style="--j:${j};background-image:url(${edgeArt})" aria-current="${m.page===j}">${t}</button>`).join('')}</aside>${allRooms()?`<span class="pressedPetal ${leafVisible?'resting':''}"></span>`:''}</div><nav>${action('cover','封面')}${action('rules','须知 · 资料')}${action('prev','‹')}<small>0${m.page+1} / ${String(lastPage+1).padStart(2,'0')}</small>${action('next','›')}${action('marks','游园印')}${active()?action('home','回廊'):''}${action('store','收存 B')}</nav></div>`;
 leafVisible=allRooms();if(project)dialog.querySelector('.plate').append(catalog.art(i,null,project.items[0]));
 dialog.querySelector('[data-act=prev]').disabled=m.page===0;dialog.querySelector('[data-act=next]').disabled=m.page===lastPage;
 }
 function turn(n){if(turning||zoomed||n<0||n>lastPage)return;if(!cover&&n===m.page){const el=dialog.querySelector('.spread');el.scrollTop=innerWidth<760?el.querySelector('.recto').offsetTop:0;return}
 const prev=dialog.querySelector('.spread'),forward=n>m.page,old=prev?.querySelector(forward?'.recto':'.verso');m.page=n;save();render();const spread=dialog.querySelector('.spread');
 if(innerWidth<760&&n===lastPage)spread.scrollTop=spread.querySelector('.recto').offsetTop;
 if(!reduced&&old&&innerWidth>=760){turning=true;old.className='turning';old.inert=true;spread.append(old);const sign=forward?-1:1;old.style.cssText=forward?'left:50%;transform-origin:left':'left:0;transform-origin:right';old.animate([{transform:'rotateY(0deg)'},{transform:`translateZ(36px) rotateY(${sign*61}deg) skewY(${sign*3}deg)`,filter:'brightness(.83)'},{transform:`rotateY(${sign*107}deg)`,opacity:0}],{duration:490,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>{old.remove();turning=false})}
 else if(!reduced)spread.animate([{transform:'rotateY(-18deg) scale(.86)',opacity:.12},{transform:'none',opacity:1}],{duration:560,easing:'ease-out'})}
 function zoom(cv=false){if(zoomed)return;const box=document.createElement('div');box.className='zoomArt';const panel=document.createElement('div');panel.style.cssText='width:min(100%,960px);flex:none';box.append(panel);box.insertAdjacentHTML('beforeend',action('unzoom','合卷 ×'));dialog.append(box);zoomed=true;catalog.mount(panel,cv?catalog.entries:bookPages[m.page-1].items,cv);box.querySelector('[data-act]').focus({preventScroll:true})}
 function unzoom(){const box=dialog.querySelector('.zoomArt');box?.querySelectorAll('video').forEach(v=>v.pause());box?.remove();zoomed=false}
 function openBook(first=false){if(dialog.open||!m.owned||active()?.cross)return;stop();fromRoom=active();if(fromRoom){fromRoom.readingBook=true;fromRoom.still?.()}
  pouch.hidden=true;dialog.showModal();if(first)coverView();else render();dialog.focus();if(!first&&!reduced)dialog.querySelector('.folio').animate([{transform:'translate(-32vw,29vh) scale(.14) rotate(-12deg)',opacity:0},{transform:'none',opacity:1}],{duration:450,easing:'ease-out'});
 }
 function pick(){if(!near()||m.owned)return;m.owned=true;save();book.visible=false;openBook(true)}
 function store(){if(!dialog.open)return;leafVisible=false;unzoom();dialog.close();if(!reduced)pouch.animate([{transform:'translate(10vw,-8vh) scale(2.3) rotate(10deg)',opacity:0},{transform:'none',opacity:1}],{duration:470,easing:'ease-out'});dialog.replaceChildren();pouch.hidden=false;if(fromRoom){fromRoom.readingBook=false;fromRoom.contentDocument?.getElementById('view')?.focus({preventScroll:true})}else canvas.focus({preventScroll:true});fromRoom=null}
 function keyDown(e){if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!state.entered||!state.ready)return;
  const k=e.code;let fn;if(e.shiftKey&&/^Digit[012]$/.test(k))fn=()=>mode(Number(k.slice(-1)));
  else if(k==='KeyH'&&active())fn=home;
  else if(k==='KeyB'&&m.owned)fn=dialog.open?store:()=>openBook();
  else if(dialog.open){if(k==='Escape')fn=zoomed?unzoom:store;else if(zoomed){e.stopImmediatePropagation();return}else if(k==='ArrowRight'||k==='PageDown')fn=()=>turn(cover?m.page:m.page+1);else if(k==='ArrowLeft'||k==='PageUp')fn=()=>turn(m.page-1);else if(cover&&(k==='KeyE'||k==='Enter')&&e.target.tagName!=='BUTTON')fn=()=>turn(m.page);else {e.stopImmediatePropagation();return}}
  else if(k==='KeyE'&&!m.owned&&near())fn=pick;
  if(fn){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)fn()}
 }
 window.addEventListener('keydown',keyDown,true);dialog.addEventListener('cancel',e=>{e.preventDefault();zoomed?unzoom():store()});pouch.onclick=()=>openBook();
 const actions={cover:coverView,read:()=>turn(m.page),prev:()=>turn(m.page-1),next:()=>turn(m.page+1),rules:()=>turn(0),marks:()=>turn(lastPage),home,store,cv:()=>zoom(true),zoom,unzoom};
 let down=null,swiped=-500,rolled=-700;
 dialog.onclick=e=>{if(performance.now()-swiped<300)return;const el=e.target.closest('[data-act],[data-mode],[data-page]');if(!el){const rect=dialog.querySelector('.spread')?.getBoundingClientRect();if(rect&&innerWidth>=760&&e.target.tagName==='SECTION'){
 const x=(e.clientX-rect.left)/rect.width;if(x<.05)turn(m.page-1);else if(x>.95)turn(m.page+1)}return}const d=el.dataset;if(d.act)actions[d.act]();else if(d.mode!=null)mode(+d.mode);else turn(+d.page)};
 dialog.onpointerdown=e=>{down=!zoomed&&!cover?[e.clientX,e.clientY]:null};dialog.onpointercancel=()=>down=null;
 dialog.onpointerup=e=>{if(!down)return;const dx=down[0]-e.clientX,dy=down[1]-e.clientY;down=null;if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy)){swiped=performance.now();turn(m.page+Math.sign(dx))}};
 dialog.addEventListener('wheel',e=>{e.stopPropagation();if(zoomed||cover)return;const el=e.target.closest('section,.spread');if(el&&el.scrollHeight>el.clientHeight+2)return;e.preventDefault();if(Math.abs(e.deltaY)>6&&performance.now()-rolled>650){rolled=performance.now();turn(m.page+Math.sign(e.deltaY))}},{passive:false});
 return {prepare,enter,leave,point,pick,update,setMode:mode,get open(){return dialog.open}};
};
