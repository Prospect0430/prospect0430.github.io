const icons = {
  search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
  moon:'<path d="M21 13.3A9.4 9.4 0 0 1 10.7 3 9.1 9.1 0 1 0 21 13.3Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9a1.5 1.5 0 0 1 0 2l-7 7a1.5 1.5 0 0 1-2 0z"/><circle cx="8.3" cy="8.3" r="1.2"/>',
  github:'<path stroke="none" fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.11.8-.24.8-.54v-2.23c-3.23.7-3.91-1.35-3.91-1.35-.53-1.34-1.29-1.7-1.29-1.7-1.06-.73.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.78 2.73 1.27 3.39.98.1-.75.41-1.27.74-1.56-2.58-.29-5.29-1.29-5.29-5.72 0-1.26.45-2.3 1.19-3.11-.12-.3-.52-1.48.12-3.07 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.64 1.59.24 2.77.12 3.07.74.81 1.19 1.85 1.19 3.11 0 4.45-2.72 5.42-5.3 5.71.42.36.79 1.06.79 2.14v3.24c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .7Z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list:'<path d="M8.5 5h12M8.5 12h12M8.5 19h12M3 5h1m-1 7h1m-1 7h1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  dice:'<g transform="rotate(-12 12 12)"><rect x="3.3" y="3.3" width="17.4" height="17.4" rx="4"/><path stroke-width="2.6" d="M8 8h.01M16 16h.01M12 12h.01M8 16h.01M16 8h.01"/></g>',
  bookmark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.6L5 21Z"/>',
  code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  book:'<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v15"/>',
  pen:'<path d="M4 20q2-11 14-17l3 1q0 5-5 10h-4l1 2q-4 2-8 2m-2 4 12-13"/>',
  link:'<path d="m10 7 2-2a5 5 0 1 1 7 7l-2 2M7 10l-2 2a5 5 0 1 0 7 7l2-2M8 16l8-8"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5q-2 0-2 2v9q0 1 1 1h1"/>',
  up:'<path d="m5 14 7-7 7 7"/>',
  size:'<path d="m2 19 6-15 6 15M4 14h8m4-2q6-2 6 2v5m0-4q-7-1-6 3 1 3 6-1"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1 7M3 5v5h5"/>'
};
const icon = name => '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';

// 浏览器偏好只在本机保存，文章内容来自 blog.js。
const page=$("#page"), box=$("#searchBox"), query=$('#searchBox input'), photo=$("#photoBox");
$(".skip").onclick=e=>{e.preventDefault();page.focus();page.scrollIntoView({block:"start"});};
const posts=postsByDate();
const postURL=p=>"#/post/"+encodeURIComponent(p.id);
const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
function getPref(k,fallback){
  try { return JSON.parse(localStorage.getItem(key+"-"+k))??fallback; }catch{return fallback;}
}
function setPref(k,v){
  try{localStorage.setItem(key+"-"+k,JSON.stringify(v));return true;}catch{return false;}
}
let timer;
function toast(s){
  clearTimeout(timer);$("#toast").textContent=s;
  timer=setTimeout(()=>$("#toast").textContent="",2400);
}
const saved=new Set(getPref('marks',[]).filter(id=>posts.some(p=>p.id===id)));
let view=getPref("view","grid")==="rows"?"rows":"grid";
let font=Math.min(26,Math.max(16,Number(getPref("fontsize",18))||18)), filter="", listMode="", activePost=null;
let progress=getPref("positions",{}), reading=null, frame=0, idle=0;
function btn(name,tip,attrs=""){
  return `<button class="round" title="${esc(tip)}" aria-label="${esc(tip)}" ${attrs}>${icon(name)}</button>`;
}
function category(c){
  const [name,tone]=({__proto__:null,"编程":["code","blue"],"随笔":["pen","orange"],"学习笔记":["book","green"]})[c]||["tag","violet"];
  return `<span class="badge ${tone}">${icon(name)}${esc(c)}</span>`;
}
const details=p=>`<div class="meta">${category(p.category)}<time datetime="${esc(p.date)}">${esc(p.date.replaceAll('-','.'))}</time><span class="duration">${icon("clock")}${minutes(p.body)} 分钟</span></div>`;
function markButton(p){
  const on=saved.has(p.id);
  return btn("bookmark",on?"取消收藏":"收藏文章",`data-mark="${esc(p.id)}" aria-pressed="${on}"`);
}
function toggleMark(button){
  const id=button.dataset.mark;
  if(saved.has(id))saved.delete(id);else saved.add(id);
  const ok=setPref("marks",[...saved]), on=saved.has(id);
  const name=on?"取消收藏":"收藏文章";
  button.setAttribute("aria-pressed",String(on));button.setAttribute("aria-label",name);button.title=name;
  toast(!ok?"此浏览器无法持久保存收藏":on?"已加入本机收藏":"已取消收藏");
  if(location.hash==="#/saved")showList();
}
$("#brand").textContent=blog.name;
$("#copyright").textContent="© "+new Date().getFullYear()+" "+blog.name;
$("#github").innerHTML=icon("github")+"GitHub";
$("#top").innerHTML=icon("up");
$("#top").onclick=()=>window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
$("#search").innerHTML=icon("search")+"<span>搜索文章</span><kbd>/</kbd>";
$("#glass").innerHTML=icon("search");
for(const dialog of [box,photo]){
  dialog.querySelector("button").innerHTML=icon("close");
  dialog.addEventListener("click",e=>{if(e.target===dialog||e.target.closest("button,a"))dialog.close();});
}
function theme(){
  const dark=document.documentElement.classList.contains("night");
  $("#mode").innerHTML=icon(dark?"sun":"moon");
  $("#mode").title=dark?"切换浅色模式":"切换深色模式";
  $("#mode").setAttribute("aria-label",$("#mode").title);
}
theme();
$("#mode").onclick=()=>{
  const on=document.documentElement.classList.toggle("night");
  try{localStorage.setItem(key+"-night",on?"yes":"no");}catch{}
  theme();
};

// 用与正文相同的解析结果建立章节索引，避开代码块内的 #include 等内容。
let indexCache;
function buildIndex(){
  if(indexCache)return indexCache;
  const temp=document.createElement("template");
  indexCache=posts.map(p=>{
    temp.innerHTML=markdown(p.body);
    const parts=[{heading:"",text:"",section:0}];
    for(const block of temp.content.children){
      if(block.matches("h2,h3"))parts.push({heading:block.textContent.trim(),text:"",section:parts.length});
      const text=block.querySelector("table") ? all("tr",block).map(row=>all("td,th",row).map(c=>c.textContent).join(" ")).join(" "):block.textContent;
      parts.at(-1).text+=" "+text.replace(/\s+/g," ");
    }
    return {p,parts};
  });
  return indexCache;
}
function highlight(text,term){
  const i=text.toLowerCase().indexOf(term);
  if(!term||i<0)return esc(text);
  return esc(text.slice(0,i))+"<mark>"+esc(text.slice(i,i+term.length))+"</mark>"+esc(text.slice(i+term.length));
}
function lookup(term){
  const hit=[],bodyHits=[];
  for(const {p,parts} of buildIndex()){
    const match=!term||[p.title,p.category,p.date,summaryOf(p)].some(v=>v.toLowerCase().includes(term));
    if(match)hit.push({p,section:0,hint:p.category+" · "+summaryOf(p)});
    if(!term)continue;
    for(const {text,section,heading} of parts){
      const i=text.toLowerCase().indexOf(term);
      if(i<0 || (!section&&match))continue;
      const start=Math.max(0,i-20);
      bodyHits.push({p,section,heading,rank:heading.toLowerCase().includes(term)?0:1,
        hint:(start?"…":"")+text.slice(start,i+term.length+42).trim()});
    }
  }
  return hit.concat(bodyHits.sort((a,b)=>a.rank-b.rank));
}
function matches(){
  const term=query.value.trim().toLowerCase();
  const rows=lookup(term);
  $("#results").innerHTML=`<p class="results-label">${term ? rows.length+" 个结果" : "最近发布"}</p>`+
    (rows.map(({p,section,heading,hint})=>`<a class="result" href="${postURL(p)+(section?"?s="+section:"")}">
    <strong>${highlight(p.title,term)}${heading?" · "+highlight(heading,term):""}</strong><small>${highlight(hint,term)}</small></a>`).join("")||
    '<p class="empty">没有找到，试试更短的关键词。</p>');
  $("#results").scrollTop=0;
}
$("#search").onclick=()=>{query.value="";matches();box.showModal();query.focus();};
query.oninput=matches;
box.addEventListener("keydown",e=>{
  if(e.isComposing)return;
  if(e.key==="Enter"&&e.target===query){e.preventDefault();$("#results a")?.click();}
  if(["ArrowDown","ArrowUp"].includes(e.key)){
    const rows=[query,...all("#results a")];
    e.preventDefault();rows[(rows.indexOf(e.target)+(e.key==="ArrowDown"?1:-1)+rows.length)%rows.length].focus();
  }
});
document.addEventListener("keydown",e=>{
  if(!box.open&&!photo.open&&!e.isComposing&&(e.key==="/"||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"))){
    e.preventDefault();$("#search").click();
  }
});
const spark='<svg class="spark" viewBox="0 0 42 42" aria-hidden="true"><path d="M5 20 9 4M15 26 30 10M21 36l16-5" stroke="currentColor" stroke-width="4.3" stroke-linecap="round" fill="none"/></svg>';
function hero(){
  return `<section class="hero">
    <img class="scene" src="images/window.jpg" alt="晒着太阳的小黑猫枕着书，窗外是蓝色的大海" fetchpriority="high">
    <div class="greeting">
      <h1>你好，我是 <span class="name">${esc(blog.name)}${spark}</span></h1>
      <p>${esc(blog.intro)}</p>
      <div class="quick"><a href="https://github.com/Prospect0430" target="_blank" rel="noopener noreferrer">${icon("github")}GitHub</a>
      ${posts.length?`<button id="random">${icon("dice")}随便读读</button>`:""}</div>
    </div></section>`;
}
function card(p){
  const ratio=progress[p.id]?.ratio || 0;
  return `<article class="card">
    <a href="${postURL(p)}">
      <div class="cover"><img src="${esc(p.image||"images/notes.jpg")}" alt="" loading="lazy">
        ${ratio>.03&&ratio<.98?`<span class="track" style="width:${Math.round(ratio*100)}%"></span>`:""}</div>
      <div class="summary">${details(p)}<h3>${esc(p.title)}</h3><p>${esc(summaryOf(p))}</p></div>
    </a>${markButton(p)}</article>`;
}
function listing(isSaved){
  const prefix=isSaved?`<div class="section-title"><h1>我的收藏</h1><p>保存在当前浏览器，点击书签可以取消收藏。</p></div>`:hero();
  const mode=isSaved?"saved":"home";
  if(listMode!==mode)filter="";
  listMode=mode;
  page.innerHTML=prefix+`<section aria-label="文章列表"><div class="listHead">
    <h2>${isSaved?"已收藏":"最新文章"}</h2>
    <div id="filters" role="group" aria-label="按分类筛选"></div>
    <div id="views" role="group" aria-label="文章布局">
      ${btn("grid","卡片视图",'data-view="grid"')}${btn("list","列表视图",'data-view="rows"')}
    </div></div><div id="list"></div></section>`;
  if($("#random"))$("#random").onclick=()=>{location.hash=postURL(posts[Math.floor(Math.random()*posts.length)]);};
  showList();
}
function showList(){
  const mine=location.hash==="#/saved";
  const pool=posts.filter(p=>!mine||saved.has(p.id));
  const categories=["",...new Set(pool.map(p=>p.category))];
  if(!categories.includes(filter))filter="";
  $("#filters").innerHTML=categories.map(c=>`<button aria-pressed="${filter===c}" data-filter="${esc(c)}">${esc(c||"全部")}</button>`).join("");
  const list=$("#list"); list.className=view;
  all("[data-view]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
  list.innerHTML=pool.filter(p=>!filter||p.category===filter).map(card).join("")||
    `<div class="empty">${mine?'还没有收藏，去<a href="#/">首页</a>挑一篇喜欢的文章吧。':"还没有文章。"}</div>`;
}
function archive(){
  const months=[...new Set(posts.map(p=>p.date.slice(0,7)))];
  page.innerHTML=`<section class="narrow archive"><div class="section-title"><h1>文章归档</h1><p>共 ${posts.length} 篇文章 · ${new Set(posts.map(p=>p.category)).size} 个分类</p></div>
    ${months.map(m=>`<section><h2>${esc(m.slice(0,4))} 年 ${Number(m.slice(-2))} 月</h2>
      ${posts.filter(p=>p.date.startsWith(m)).map(p=>`<div class="archiveRow"><a href="${postURL(p)}"><time>${esc(p.date.slice(5).replace("-","."))}</time><b>${esc(p.title)}</b>${category(p.category)}</a>${markButton(p)}</div>`).join("")}</section>`).join("")}
    </section>`;
}

// 阅读页
function neighbor(p,label){
  return p ? `<a href="${postURL(p)}"><small>${label}</small>${esc(p.title)}</a>`:"";
}
function decorateCode(root){
  all("pre",root).forEach(pre=>{
    const lang=pre.dataset.lang||"";
    const code=pre.querySelector("code"), text=code.textContent;
    if(/^(cpp|c\+\+|c|cc)$/i.test(lang)){
      const pattern=/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#\s*(?:include|define|pragma)|\b(?:int|size_t|long|bool|float|char|short|double|unsigned|void|const|auto|vector|string|struct|class|true|false|return|new|break|continue|namespace|using|while|for|if|else|switch|case|template|typename|nullptr|static|public|private|std)\b|\b\d+\b/g;
      let start=0,html="";
      for(const match of text.matchAll(pattern)){
        const word=match[0];
        const type=word.startsWith("/")?"comment":/^["']/.test(word)?"string":/^\d/.test(word)?"number":"keyword";
        html+=esc(text.slice(start,match.index))+`<span class="${type}">${esc(word)}</span>`;
        start=match.index+word.length;
      }
      code.innerHTML=html+esc(text.slice(start));
    }
    const wrapper=document.createElement("div");
    wrapper.className="codebox";
    wrapper.innerHTML=`<div><span>${esc(lang==="cpp"?"C++":lang||"代码")}</span><button data-copy>${icon("copy")}复制</button></div>`;
    pre.replaceWith(wrapper);wrapper.append(pre);
  });
}
function article(p){
  const idx=posts.indexOf(p);
  const last=progress[p.id];
  const canResume=last&&last.ratio>.03&&last.ratio<.98;
  page.innerHTML=`<div class="reader">
    <div class="readerNav"><a href="#/">首页</a><span>/</span><span class="crumb">${esc(p.category)}</span>
    <div class="readerTools">
      <button id="tocOpen" class="mobileTOC">${icon("list")}目录</button>
      ${btn("size","调整字号",'id="size" aria-expanded="false"')}
      <div id="sizes" hidden><button data-delta="-1" aria-label="减小字号">A−</button><output>${font}</output><button data-delta="1" aria-label="增大字号">A+</button></div>
      ${markButton(p)}${btn("link","复制文章链接",'id="share"')}
    </div></div>
    <div class="readerLayout">
      <article class="story">
        <h1>${esc(p.title)}</h1>${details(p)}
        ${canResume?`<button id="resume">${icon('book')}继续上次阅读 · ${Math.round(last.ratio*100)}%</button>`:""}
        <div class="prose" id="content" style="--reading:${font}px">${markdown(p.body)}</div>
        <div class="neighbors">${neighbor(posts[idx+1],"上一篇")}${neighbor(posts[idx-1],"下一篇")}</div>
      </article>
      <aside id="outline"></aside>
    </div>
    <dialog id="tocDialog" aria-label="文章目录"></dialog>
  </div>`;
  const content=$("#content");
  decorateCode(content);
  const headings=all("h2,h3",content);
  const toc=headings.map((node,n)=>{
    node.tabIndex=-1;
    return `<a class="${node.localName}" href="${postURL(p)}?s=${n+1}" data-section="${n+1}">${esc(node.textContent)}</a>`;
  }).join("");
  if(toc){
    $("#outline").innerHTML=`<div class="tocTitle">${icon("list")}文章目录<small id="percent">0%</small></div><nav aria-label="文章目录">${toc}</nav>`;
    $("#tocDialog").innerHTML=`<div class="tocTitle">文章目录${btn("close","关闭目录")}</div><nav>${toc}</nav>`;
    $("#tocOpen").onclick=()=>$("#tocDialog").showModal();
    $("#tocDialog").onclick=e=>{if(e.target===$("#tocDialog")||e.target.closest("button,a"))$("#tocDialog").close();};
  }else{
    $("#outline").remove();$("#tocOpen").remove();$(".reader").classList.add("single");
  }
  reading={headings,links:all("#outline a"),current:-1,content,p,ratio:0};
  $(".progress").hidden=false;
  $("#size").onclick=()=>{
    const hidden=$("#sizes").hidden=!$("#sizes").hidden;
    $("#size").setAttribute("aria-expanded",String(!hidden));
  };
  $("#share").onclick=()=>copy(location.origin+location.pathname+postURL(p),"文章链接已复制");
  if(canResume)$("#resume").onclick=()=>{
    const end=content.getBoundingClientRect().bottom+scrollY-innerHeight;
    window.scrollTo(0,Math.max(0,last.ratio*end));
  };
  for(const img of all("img",content)){
    img.tabIndex=0;img.setAttribute("role","button");img.setAttribute("aria-label","放大图片 "+img.alt);
    img.onclick=()=>{const zoom=$("#photoBox img");zoom.src=img.src;zoom.alt=img.alt;photo.showModal();};
    img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();img.click();}};
    img.addEventListener("load",scheduleProgress,{once:true});
  }
}
function updatePosition(){
  frame=0;
  $("#top").hidden=scrollY<450;
  if(!reading)return;
  const {p,content,headings,links}=reading;
  const length=content.getBoundingClientRect().bottom+scrollY-innerHeight;
  const ratio=length<=0?1:Math.min(1,Math.max(0,scrollY/length));
  $(".progress i").style.transform="scaleX("+ratio+")";
  if($("#percent"))$("#percent").textContent=Math.round(ratio*100)+"%";
  let index=-1;
  for(let i=0;i<headings.length&&headings[i].getBoundingClientRect().top<122;i++)index=i;
  if(ratio>=1)index=headings.length-1;
  if(index!==reading.current){
    links[reading.current]?.removeAttribute("aria-current");
    reading.current=index;
    const link=links[index];
    if(link){
      link.setAttribute("aria-current","location");
      const nav=link.parentElement;
      const y=link.offsetTop-nav.scrollTop;
      if(y<0||y+link.offsetHeight>nav.clientHeight)nav.scrollTop=link.offsetTop-52;
    }
  }
  if(ratio>.025||reading.ratio>.025){
    progress[p.id]={ratio};
    clearTimeout(idle);idle=setTimeout(saveProgress,450);
  }
  reading.ratio=ratio;
}
function saveProgress(){setPref("positions",progress);}
function scheduleProgress(){if(!frame)frame=requestAnimationFrame(updatePosition);}
window.addEventListener("scroll",scheduleProgress,{passive:true});
window.addEventListener("resize",scheduleProgress);
window.addEventListener("pagehide",saveProgress);
async function copy(value,success){
  try{await navigator.clipboard.writeText(value);toast(success);}
  catch{window.prompt("请手动复制",value);}
}
function jump(section){
  const target=reading?.headings[Number(section)-1];
  if(target){
    target.scrollIntoView({block:"start"});target.focus({preventScroll:true});
  }else window.scrollTo(0,0);
  scheduleProgress();
}
document.addEventListener("click",e=>{
  const button=e.target.closest("button"),link=e.target.closest("a");
  if(link?.hash && link.origin===location.origin && link.pathname===location.pathname && link.hash===location.hash && !e.ctrlKey&&!e.metaKey){
    if(link.hash==="#/" && $("#filters")){filter="";showList();}
    if(link.hash.startsWith("#/")){e.preventDefault();requestAnimationFrame(()=>jump(new URLSearchParams(link.hash.split("?")[1]).get("s")));}
  }
  if($("#sizes")&&!e.target.closest("#size,#sizes")){
    $("#sizes").hidden=true;$("#size").setAttribute("aria-expanded","false");
  }
  if(!button)return;
  const data=button.dataset;
  if(data.mark)return toggleMark(button);
  if("filter" in data){
    const n=all("[data-filter]").indexOf(button);
    filter=data.filter;showList();all("[data-filter]")[n]?.focus({preventScroll:true});
  }
  if(data.view){view=data.view;setPref("view",view);showList();}
  if("copy" in data)copy(button.closest(".codebox").querySelector("code").textContent,"代码已复制");
  if(data.delta && reading){
    font=Math.min(26,Math.max(16,font+Number(data.delta)));
    setPref("fontsize",font);$("#sizes output").textContent=font;
    reading.content.style.setProperty("--reading",font+"px");scheduleProgress();
  }
});
function render(){
  if(box.open)box.close();
  if(photo.open)photo.close();
  const [route,params]=(location.hash||"#/").split("?");
  const section=new URLSearchParams(params).get("s");
  if(activePost&&postURL(activePost)===route){jump(section);return;}
  reading=null;activePost=null;$(".progress").hidden=true;
  const post=posts.find(p=>route===postURL(p));
  const navRoute=post?"#/":route;
  for(const a of all(".mast nav a")){
    if(a.hash===navRoute)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  }
  let title="";
  if(route==="#/archive"){title="归档";archive();}
  else if(route==="#/about"){
    title="关于";
    page.innerHTML=`<section class="narrow about">
      <img class="cat" src="images/cat.jpg" alt="一只趴在书上打盹的小黑猫">
      <h1>关于我</h1><div class="prose">${markdown(blog.about)}</div>
      <a class="profileLink" href="https://github.com/Prospect0430" target="_blank" rel="noopener noreferrer">${icon("github")}Prospect0430</a></section>`;
  }
  else if(route==="#/"||route==="#/saved"){if(route==="#/saved")title="收藏";listing(route==="#/saved");}
  else if(post){activePost=post;title=post.title;article(post);}
  else{title="未找到文章";page.innerHTML='<div class="empty">这里没有文章，<a href="#/">返回首页</a></div>';}
  document.title=(title?title+" · ":"")+blog.name+" 的个人博客";
  typeset(page);
  jump(section);
}
window.addEventListener("hashchange",render);
window.addEventListener("pageshow",event=>{if(event.persisted)location.reload();});
if("scrollRestoration" in history)history.scrollRestoration="manual";
render();