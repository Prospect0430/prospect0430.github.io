const localFile = location.protocol === "file:";
const message = text => $("#status").textContent = text;
const fields = ["title","category","date","image","summary","body"];
const profile = ["name","intro","about"];
let active = blog.posts[0], dirty=false;
if(localFile){
  $("#save").hidden=$("#resetPanel").hidden=true;
  $("#download").className="primary";
  $("#hint").textContent="离线模式。编辑好后导出 blog.js，替换原文件，再刷新首页。";
}
profile.forEach(k=>$("#"+k).value=blog[k]);
function preview() {
  $("#preview").innerHTML=markdown($("#body").value);
}
function selectPost(p){
  active=p;
  $("#choose").innerHTML=blog.posts.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.title||"未命名文章")+'</option>').join("");
  $("#choose").disabled=!p;
  $("#form").hidden=$("#delete").hidden=!p;
  $("#categories").innerHTML=[...new Set(blog.posts.map(a=>a.category))].map(c=>'<option value="'+esc(c)+'"></option>').join("");
  if(!p) return;
  $("#choose").value=p.id;
  if(!Array.from($("#image").options).some(o=>o.value===p.image)) $("#image").add(new Option("自定义封面",p.image));
  fields.forEach(k=>$("#"+k).value=p[k]);
  preview();
}
function changed(){
  dirty=true;
  message(localFile?"修改尚未导出。":"修改尚未保存。");
}
document.addEventListener("input",e=>{
  if(["choose","file"].includes(e.target.id)) return;
  if(profile.includes(e.target.id)) blog[e.target.id]=e.target.value;
  if(active && fields.includes(e.target.id)) active[e.target.id]=e.target.value;
  if(e.target.id==="title") $("#choose").selectedOptions[0].textContent=active.title||"未命名文章";
  if(e.target.id==="body") preview();
  changed();
});
$("#choose").onchange=e=>selectPost(blog.posts.find(p=>p.id===e.target.value));
function create(title="",body=""){
  const now=new Date();
  const date=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const p={id:"post-"+Date.now(),title,body,category:"随笔",date,image:"images/notes.jpg",summary:""};
  blog.posts.unshift(p);selectPost(p);changed();$("#title").focus();
}
$("#new").onclick=()=>create();
$("#import").onclick=()=>$("#file").click();
$("#file").onchange=async e=>{
  const file=e.target.files[0]; if(!file) return;
  try {
    const content=(await file.text()).replace(/\r/g,"").replace(/^---\n[\s\S]*?\n---\n/,"").trim();
    const heading=content.match(/^#\s+([^\n]+)/);
    create(heading ? heading[1] : file.name.replace(/\.[^.]+$/,""),heading?content.slice(heading[0].length).trim():content);
  }catch{message("读取失败，请选择 UTF-8 文本文件。");}
  e.target.value="";
};
$("#delete").onclick=()=>{
  if(!active || !confirm("移除《"+(active.title||"未命名文章")+"》？保存或导出后生效。")) return;
  blog.posts=blog.posts.filter(p=>p!==active);selectPost(blog.posts[0]);changed();
};
function validate(){
  if(!blog.name.trim()){ $("#profile").open=true;$("#name").focus();message("请填昵称。");return false; }
  for(const p of blog.posts){
    for(const k of ["title","category","date","body"]){
      if(!p[k].trim() || (k==="category" && p[k].trim()==="全部")){
        selectPost(p);$("#"+k).focus();message("请填好标题、分类、日期和正文。分类不能叫“全部”。");return false;
      }
    }
    p.category=p.category.trim();
    if(!p.summary.trim()) p.summary=p.body.replace(/[#*\x60>]/g,"").replace(/\s+/g," ").trim().slice(0,58);
  }
  selectPost(active);return true;
}
$("#save").onclick=()=>{
  if(!validate()) return;
  try{localStorage.setItem(key,JSON.stringify(blog));dirty=false;message("已保存在此浏览器，返回首页即可查看。");}
  catch{message("浏览器未允许保存，请导出 blog.js 备份。");}
};
$("#download").onclick=()=>{
  if(!validate())return;
  const code="window.BLOG = "+JSON.stringify(blog,null,2)+";\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([code],{type:"text/javascript;charset=utf-8"}));
  a.download="blog.js";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  if(localFile) dirty=false;
  message(localFile?"请用下载的 blog.js 替换原文件，再刷新首页。":"已请求下载备份。"+(dirty?"记得点「保存到此浏览器」。":""));
};
$("#reset").onclick=()=>{
  if(!confirm("清除本浏览器中所有修改？未备份的内容会丢失。"))return;
  try{localStorage.removeItem(key);dirty=false;location.reload();}catch{message("浏览器无法清除存储。");}
};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
selectPost(active);
