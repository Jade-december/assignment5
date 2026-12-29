(()=>{
const entries=[
 ['ad','大广赛 · 短视频广告','创意、台词、脚本及部分分镜','第18届全国大学生广告艺术大赛 · 视频类短视频广告 · 全国总评审集体二等奖。','video'],
 ['stations','四站之遥','数据新闻 · 团队项目总负责人','同一座西安，老年人为什么更多地选择公交？沿四站路，读十三张图。部分在线图表需联网。','works/stations.html'],
 ['riders','于车流处看见她们','社会议题 · 团队项目总负责人','从一份外卖订单出发，看见在时间与车流之间穿行的女性骑手。','video'],
 ['stage','前台 / 后台','三维交互 · 传播学','转到纸盒剧场背面，从观众席、主演、后台和面具四种视角理解戈夫曼的拟剧论。','works/stage.html'],
 ['film','牯岭街少年杀人事件 · 精讲十五幕','电影解读 · 交互长文','在十五幕之间翻页，从人物关系回到一代人生活的时代。','works/film.html'],
 ['rose','夜莺与玫瑰','文学改编 · 完整口播 01:33','夜莺用生命换来的玫瑰，为什么最后落在了车轮下？用七幕画面与王尔德的原文，讲述三种截然不同的爱情。','video'],
 ['desk','同桌在吗','产品设计 · 交互原型','为大学生设计的待办与自习提醒小程序，围绕计划、专注和同伴陪伴组织信息。',''],
 ['pet','爱心领养','产品设计 · 交互原型','抖音同城爱心宠物领养模块设计，从发布、浏览到领养沟通梳理完整路径。','https://jade-december.github.io/adopt/?room=5207&v=20261223d'],
 ['jade','Jadeite','个人网站 · Jekyll','一本持续生长的私人手记，收录随笔、音乐、照片与学习记录。','https://jade-december.github.io/assignment2/songs/'],
 ['garden','游园惊梦','三维交互 · 个人作品集','长卷记人，宫灯藏作，水月寄信。三扇门会记得来访者。你已经在这件作品里，走了很久。','']
].map(([key,title,role,text,url])=>({key,title,role,text,url,cover:`works/${key}.jpg?v=18` }));
const projects=[['palace','人间',1,2],['lotus','浮生',7],['orb','造物',0],['carp','入戏',3,4],['wing','化蝶',5],['gourd','壶中天地',6,8,9]].map(([id,name,...ids])=>{const items=ids.map(i=>entries[i]);return {id,name,items,title:items[0].title,verse:items[0].text}});
function art(i,ready,item=projects[i].items[0]){const c=document.createElement('canvas');c.width=1280;c.height=800;const img=new Image();img.onload=()=>{c.getContext('2d').drawImage(img,0,0,1280,800);ready?.()};img.src=item.cover;return c}
function mount(el,items=entries,cv=false){
 const doc=el.ownerDocument;
 if(!doc.getElementById('portfolio-style')){const css=doc.createElement('link');css.id='portfolio-style';css.rel='stylesheet';css.href='css/portfolio.css?v=17';doc.head.append(css)}
 el.innerHTML=`<div class="portfolio ${cv?"resumeList":"exhibit"}">${cv?`<header><small>园 中 游 记　 /　 个人简历</small><strong>陈玉瑶</strong>西北大学新闻传播学院　·　2025级网络与新媒体本科生<br>交互叙事　 /　 创意策划　 /　 影像表达<br>现居西安　·　意向实习城市：南京<br><div style="display:flex;flex-wrap:wrap;gap:0 1.4em;letter-spacing:normal"><a href="mailto:3312116516@qq.com">3312116516@qq.com</a><a href="mailto:Jade_E@yeah.net">Jade_E@yeah.net</a><a href="https://jade-december.github.io/assignment2/songs/" target="_blank" rel="noopener">Jadeite ↗</a></div><hr>第18届全国大学生广告艺术大赛 · 短视频广告 · 全国总评审集体二等奖<br>《四站之遥》《于车流处看见她们》项目总负责人<br><a href="陈玉瑶-个人简历.pdf?v=14" download>下载简历 PDF ↓</a></header>`:''}${cv&&items.length>1?`<div class="jump">${items.map((p,i)=>`<button type="button" data-jump="${i}">${p.title}</button>`).join('')}</div>`:''}${items.map((p,i)=>`<div class="workLeaf ${p.url==='video'?'portrait':''}"><div class="media">${p.url==='video'?`<video controls playsinline preload="none" poster="works/${p.key}1.jpg?v=18" src="works/${p.key}.mp4?v=18"></video>`:`<a class="previewLink" href="${p.url||p.cover}" target="_blank" rel="noopener"><img src="${p.cover}" alt="${p.title}" loading="lazy"></a>`}</div><div class="caption"><small>0${entries.indexOf(p)+1}　 /　 ${p.role}</small><strong>${p.title}</strong><div class="abstract">${p.text}</div>${p.url&&p.url!=='video'?`<a href="${p.url}" rel="noopener" target="_blank">打开完整交互网站 ↗</a>`:''}${p.key==='rose'?'<a href="https://jade-december.github.io/Assignment1/" target="_blank" rel="noopener noreferrer">查看网页讲解 · 七幕策划、旁白与制作过程 ↗</a>':''}${p.key==='riders'?'<a href="works/article.docx" target="_blank" rel="noopener">下载配套推文 · Word ↗</a>':''}</div>${p.key==='garden'?'<img src="works/garden1.jpg" loading="lazy" alt="桥上水月"><img src="works/garden2.jpg" loading="lazy" alt="登舟">':''}</div>`).join('')}</div>`;
 if(!cv){
  const root=el.querySelector('.exhibit'),leaves=[...root.querySelectorAll('.workLeaf')];
  const strip=doc.createElement('div');strip.className='leafNav';root.append(strip);
  function select(index){
   leaves.forEach((leaf,i)=>{leaf.hidden=i!==index;if(leaf.hidden)leaf.querySelector('video')?.pause()});
   const next=(index+1)%items.length;
   strip.innerHTML=`<span>园中游记　 /　 ${String(index+1).padStart(2,'0')} · ${String(items.length).padStart(2,'0')}</span>${items.length>1?`<button type="button">${next?'下一件':'上一件'}　${items[next].title}　${next?'→':'←'}</button>`:''}`;
   const button=strip.querySelector('button');if(button)button.onclick=()=>{select(next);const scroller=root.closest('.zoomArt, [role="dialog"]');if(scroller)scroller.scrollTop=0;strip.querySelector('button').focus({preventScroll:true})};
  }
  select(0);
 }
 el.querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>el.querySelectorAll('.workLeaf')[+btn.dataset.jump].scrollIntoView({block:'start'}));
 el.querySelectorAll('video').forEach(v=>v.onplay=()=>el.querySelectorAll('video').forEach(other=>{if(other!==v)other.pause()}));
}
window.GardenCatalog={projects,art,entries,mount};})();

