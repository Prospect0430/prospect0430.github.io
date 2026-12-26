const icons = {
  search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
  moon:'<path d="M21 13.3A9.4 9.4 0 0 1 10.7 3 9.1 9.1 0 1 0 21 13.3Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9a1.5 1.5 0 0 1 0 2l-7 7a1.5 1.5 0 0 1-2 0z"/><circle cx="8.3" cy="8.3" r="1.2"/>',
  pen:'<path d="m3 21 1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20zM14 6l4 4"/>'
};
const icon = name => '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
const cat = '<img class="illustration" src="images/cat.jpg" alt="一只趴在书上打盹的小黑猫">';
const spark = '<svg class="spark" viewBox="0 0 42 42" aria-hidden="true"><path d="M5 20 9 4M15 26 30 10M21 36l16-5" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" fill="none"/></svg>';
const posts = postsByDate();
const postURL = p => "#/post/"+encodeURIComponent(p.id);
const meta = p => `<div class="meta"><time datetime="${esc(p.date)}">${icon("calendar")}${esc(p.date)}</time><span>${icon("tag")}${esc(p.category)}</span></div>`;
const item = p => `<a class="row" href="${postURL(p)}"><time>${esc(p.date)}</time><b>${esc(p.title)}</b></a>`;
const page = $("#page"), box = $("#searchBox"), query = $("dialog input");
$("#brand").textContent = blog.name;
$("#copyright").textContent = "© "+new Date().getFullYear()+" "+blog.name;
$("#edit").insertAdjacentHTML("afterbegin",icon("pen"));
$("#search").innerHTML = icon("search");
$("dialog button").innerHTML = icon("close");
function theme() {
  const night = document.documentElement.classList.contains("night");
  $("#mode").innerHTML=icon(night?"sun":"moon");
  $("#mode").title = night?"切换浅色模式":"切换深色模式";
  $("#mode").setAttribute("aria-label",$("#mode").title);
}
theme();
$("#mode").onclick=()=>{
  const on = document.documentElement.classList.toggle("night");
  try {localStorage.setItem(key+"-night",on?"yes":"no");} catch {}
  theme();
};
function matches() {
  const term = query.value.trim().toLowerCase();
  $("#results").innerHTML = posts.filter(p=>[p.title,p.summary,p.body,p.category,p.date].join(" ").toLowerCase().includes(term))
    .map(item).join("") || "<p>没找到相关文章，换个关键词试试。</p>";
}
$("#search").onclick=()=>{query.value=""; matches(); box.showModal(); query.focus();};
query.oninput=matches;
query.onkeydown=e=>{if(e.key==="Enter") $("#results a")?.click();};
box.onclick=e=>{if(e.target===box || e.target.closest("a,button")) box.close();};
document.addEventListener("keydown",e=>{
  if(!box.open && e.key==="/" && !e.ctrlKey && !e.metaKey){e.preventDefault();$("#search").click();}
});
let filter="";
function showList(){
  const categories = ["",...new Set(posts.map(p=>p.category))];
  $("#filters").innerHTML=categories.map(c=>`<button aria-pressed="${filter===c}">${esc(c||"全部")}</button>`).join("");
  document.querySelectorAll("#filters button").forEach((button,i)=>{
    button.onclick=()=>{filter=categories[i]; showList(); $("#filters").children[i].focus({preventScroll:true});};
  });
  $("#list").innerHTML=posts.filter(p=>!filter || p.category===filter).map(p=>`
    <a class="post" href="${postURL(p)}">
      <div class="cover"><img src="${esc(p.image||"images/notes.jpg")}" alt=""></div>
      <div class="snippet"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${meta(p)}</div>
    </a>`).join("") || "<p>还没有文章。</p>";
}
function render(){
  if(box.open) box.close();
  const route=location.hash || "#/";
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash===route) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  });
  let title="";
  if(route==="#/archive"){
    title="归档";
    let year="";
    page.innerHTML='<section class="narrow"><h1>文章归档</h1>'+ (posts.map(p=>{
      const y=p.date.slice(0,4), group=year===y?"":"<h2>"+esc(y)+"</h2>";
      year=y; return group+item(p);
    }).join("") || "还没有文章。")+'</section>';
  }else if(route==="#/about"){
    title="关于";
    page.innerHTML=`<section class="narrow prose about">${cat}<h1>关于我</h1>${markdown(blog.about)}</section>`;
  }else if(route==="#/"){
    page.innerHTML=`<section class="hero"><div><h1>你好，我是 <span class="name">${esc(blog.name)}${spark}</span></h1>
      <p>${esc(blog.intro)}</p></div>${cat}</section>
      <section><div class="listHead"><h2>最新文章</h2><div id="filters" role="group" aria-label="按分类筛选"></div></div><div id="list"></div></section>`;
    showList();
  }else{
    const p=posts.find(p=>postURL(p)===route);
    title=p?.title || "未找到文章";
    page.innerHTML=`<article class="narrow prose"><a class="crumb" href="#/">首页</a> <span class="slash">/</span> ${esc(p?.category||"文章")}<h1>${esc(title)}</h1>
      ${p?meta(p)+markdown(p.body):""}<a class="back" href="#/">返回文章列表</a></article>`;
  }
  document.title=(title?title+" · ":"")+blog.name+" 的个人博客";
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",render);
// 从编辑器按浏览器后退时，也读取刚保存的内容。
window.addEventListener("pageshow",event=>{if(event.persisted) location.reload();});
window.addEventListener("storage",event=>{if(event.key===key) location.reload();});
render();
