(()=>{
const message = text => $("#status").textContent = text;
const fields = ["title","category","date","image","summary","body"];
const profile = ["name","intro","about"];
let active, dirty=false, replacing=false, autosave, previewTimer, generation=0, originFile="";
const autoKey=key+"-auto-v1";
const editor=$("#body");
const writing=$(".writing");
function setPanel(mode){
  writing.dataset.panel=mode;
  for(const b of document.querySelectorAll(".seg button"))b.setAttribute("aria-pressed",String(b.dataset.panel===mode));
  if(mode!=="write")preview();
}
for(const b of document.querySelectorAll(".seg button"))b.onclick=()=>setPanel(b.dataset.panel);
if(window.matchMedia){
  const mobile=window.matchMedia("(max-width:740px)");
  if(mobile.matches)setPanel("write");
  mobile.addEventListener?.("change",()=>{if(mobile.matches&&writing.dataset.panel==="both")setPanel("write");});
}
for(const b of document.querySelectorAll("[data-md]"))b.onclick=()=>{
  if(!activeSession||!active)return;
  const selected=editor.value.slice(editor.selectionStart,editor.selectionEnd);
  const text=selected||"文字";
  const snippets={
    heading:"\n\n## "+(selected||"小标题")+"\n",
    bold:"**"+text+"**",
    code:"\n\n```cpp\n"+(selected||"// 代码")+"\n```\n",
    math:"$"+(selected||"x^2")+"$",
    table:"\n\n| 项目 | 说明 |\n| --- | --- |\n| "+text+" | 内容 |\n",
    link:"["+text+"](https://example.com)"
  };
  if(writing.dataset.panel==="read")setPanel("write");
  editor.setRangeText(snippets[b.dataset.md],editor.selectionStart,editor.selectionEnd,"end");
  editor.dispatchEvent(new Event("input",{bubbles:true}));editor.focus();
};
const photos=new Map();
function expandPhotos(text){
  return text.replace(/images\/draft-[a-f0-9-]+\.jpg/g,path=>photos.get(path)||path);
}
function shortenPhotos(body){
  return body.replace(/data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}/g,url=>{
    for(const [path,value] of photos)if(value===url)return path;
    const path="images/draft-"+crypto.randomUUID()+".jpg";
    photos.set(path,url);return path;
  });
}
function preview() {
  clearTimeout(previewTimer);
  const text=editor.value||"";
  $("#count").textContent=text.replace(/\s/g,"").length+" 字 · "+minutes(text)+" 分钟";
  $("#preview").innerHTML=markdown(expandPhotos($("#body").value)); typeset($("#preview"));
}
function fillCategories(){
  const names=new Set(["学习笔记","编程","随笔",...blog.posts.map(a=>a.category.trim())]);
  const menu=$("#category");
  menu.innerHTML=[...names].filter(c=>c && c!=="全部").map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("")+'<option value="">＋ 新增分类</option>';
  $("#customName").value="";
  $("#customField").hidden=true;
}
$("#category").onchange=e=>{
  if(!activeSession||!active)return;
  const name=e.target.value;
  $("#customField").hidden=!!name;
  $("#customName").value="";
  active.category=name;
  if(!name)$("#customName").focus();
  changed();
};
$("#customName").oninput=e=>{
  if(!activeSession||!active||$("#category").value)return;
  active.category=e.target.value.trim();
  changed();
};
function selectPost(p){
  active=p;
  $("#choose").innerHTML=blog.posts.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.title||"未命名文章")+'</option>').join("");
  $("#choose").disabled=!p;
  $("#form").hidden=$("#delete").hidden=$("#replaceMd").disabled=!p;
  editor.scrollTop=0;$("#preview").scrollTop=0;
  fillCategories();
  if(!p) return;
  $("#choose").value=p.id;
  if(!Array.from($("#image").options).some(o=>o.value===p.image)) $("#image").add(new Option("自定义封面",p.image));
  fields.forEach(k=>$("#"+k).value=k==="body"?shortenPhotos(p[k]):p[k]);
  if(!$("#category").value)$("#customField").hidden=false;
  preview();
}
function changed(){
  dirty=true;clearTimeout(autosave);
  message("修改尚未发布。");
  if(!$("#publish").disabled)autosave=setTimeout(backup,1200);
}
document.addEventListener("input",e=>{
  if(e.target.id==="category" || !activeSession || ![...profile,...fields].includes(e.target.id))return;
  if(profile.includes(e.target.id)) blog[e.target.id]=e.target.value;
  if(active && fields.includes(e.target.id)) active[e.target.id]=e.target.id==="body"?expandPhotos(e.target.value):e.target.value;
  if(e.target.id==="title") $("#choose").selectedOptions[0].textContent=active.title||"未命名文章";
  if(e.target.id==="body"){clearTimeout(previewTimer);previewTimer=setTimeout(preview,180);}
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
$("#import").onclick=()=>{replacing=false;$("#file").click();};
$("#replaceMd").onclick=()=>{replacing=true;$("#file").click();};
$("#file").onchange=async e=>{
  const file=e.target.files[0]; if(!file) return;
  try {
    const target=replacing?active:null;
    const content=(await file.text()).replace(/\r/g,"").replace(/^---\n[\s\S]*?\n---\n/,"").trim();
    const heading=content.match(/^#\s+([^\n]+)/);
    const body=heading?content.slice(heading[0].length).trim():content;
    if(!body){message("正文为空，未导入。");return;}
    if(target){
      if(active!==target||!confirm("用文件替换《"+target.title+"》的正文？保留原链接、标题、分类、日期和封面。"))return;
      if(target.summary===excerpt(target.body)||target.summary.includes(" --- "))target.summary="";
      target.body=body;selectPost(target);changed();
    }else create(heading?heading[1]:file.name.replace(/\.[^.]+$/,""),body);
  }catch{message("读取失败，请选择 UTF-8 文本文件。");}
  finally{e.target.value="";}
};
$("#delete").onclick=()=>{
  if(!active || !confirm("移除《"+(active.title||"未命名文章")+"》？点击「发布更新」后才会从博客移除。")) return;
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
    if(!p.summary.trim())p.summary=excerpt(p.body);
  }
  selectPost(active);return true;
}
$("#download").onclick=()=>{
  if(!validate())return;
  const code="window.BLOG = "+JSON.stringify(blog,null,2)+";\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([code],{type:"text/javascript;charset=utf-8"}));
  a.download="blog.js";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  message("已导出备份。");
};
const repo="/repos/Prospect0430/prospect0430.github.io";
const draftKey=key+"-draft-v2";
let token="", activeSession=false, base, original, busy=false;
const notice=s=>$("#notice").textContent=s;
async function api(path,body,method){
  const response=await fetch("https://api.github.com"+path,{
    method:method||(body?"POST":"GET"),credentials:"omit",redirect:"error",cache:"no-store",
    headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json",...(body?{"Content-Type":"application/json"}:{})},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)
  });
  if(!response.ok){
    const status=response.status;
    throw Error(status===401?"令牌无效或已到期，请重新验证。":
      status===403||status===404?"请确认只选中了博客仓库、Contents 有读写权限，且 GitHub 未限流。":
      status===409||status===422?"版本冲突或提交被拒绝，请导出备份后重新登录检查。":"GitHub 请求失败（"+status+"）。");
  }
  return response.json();
}
const current=()=>api(repo+"/git/ref/heads/main").then(r=>r.object.sha);
function decodeFile(file){
  const data=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)));
  const match=data.match(/^\s*(?:\/\/[^\n]*\n\s*)*window\.BLOG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if(!match)throw Error("文章文件格式不正确，已停止同步。");
  const result=JSON.parse(match[1]);
  if(!Array.isArray(result.posts))throw Error("文章列表格式错误。");
  return result;
}
function loadBlog(data){
  blog=structuredClone(data);
  profile.forEach(k=>$("#"+k).value=blog[k]);
  selectPost(blog.posts[0]);
}
function stored(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}
function freshButtons(){
  $("#recover").hidden=!stored(autoKey);
  $("#restore").hidden=!stored(draftKey);
  $("#legacy").hidden=!stored(key);
}
function explain(e){
  return e instanceof TypeError||e.name==="TimeoutError"?"连接 GitHub 失败。请检查网络，若刚提交过请先检查仓库状态。":e.message;
}
$("#login").onclick=async()=>{
  if(busy)return;
  const field=$("#token");
  token=field.value.trim();field.value="";
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token)){token="";notice("请使用 github_pat_ 开头的细粒度令牌。");return;}
  busy=true;$("#login").disabled=true;notice("正在核对账号并读取最新文章…");
  try{
    const user=await api("/user");
    if(user.login!=="Prospect0430"||user.id!==270652510)throw Error("这个账号不是博客所有者。");
    base=await current();
    const remote=await api(repo+"/contents/blog.js?ref="+base);
    original=decodeFile(remote);originFile=remote.sha||"";
    loadBlog(original);freshButtons();
    activeSession=true;$("#gate").hidden=true;$("#studio").hidden=false;
    message("已同步 "+blog.posts.length+" 篇文章。");
  }catch(e){token="";notice(explain(e));}
  finally{busy=false;$("#login").disabled=false;}
};
$("#token").onkeydown=e=>{if(e.key==="Enter")$("#login").click();};
$("#logout").onclick=()=>{
  if(dirty&&!confirm("有未保存的修改，仍要退出吗？"))return;
  clearTimeout(autosave);dirty=false;token="";location.reload();
};
window.addEventListener("beforeunload",e=>{if(dirty||busy){e.preventDefault();e.returnValue="";}});
window.addEventListener("pagehide",()=>{if(dirty&&!busy&&!$("#publish").disabled)backup();clearTimeout(autosave);token="";activeSession=false;$("#studio").hidden=true;$("#token").value="";});
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
function snapshot(){return {base,originFile,blog,id:active?.id};}
function backup(){
  if(!dirty||!activeSession||busy||$("#publish").disabled)return;
  try{localStorage.setItem(autoKey,JSON.stringify(snapshot()));$("#recover").hidden=false;
    message("已自动保存到本机，尚未发布。");}
  catch{message("自动保存失败，请导出备份。");}
}
$("#save").onclick=()=>{
  try{
    localStorage.setItem(draftKey,JSON.stringify(snapshot()));dirty=false;freshButtons();
    message("已保存到本机，尚未公开。");
  }catch{message("本机空间不足，请导出备份或减少图片。");}
};
function restore(k){
  const data=stored(k);if(!data)return;
  if(!confirm("将载入本机文章列表。未保存的编辑会丢失，线上内容不变。继续吗？"))return;
  loadBlog(data.blog||data);
  const target=blog.posts.find(p=>p.id===data.id);
  if(target)selectPost(target);
  clearTimeout(autosave);dirty=true;
  if(data.base!==base&&!(originFile&&data.originFile===originFile)){
    message("这份草稿的版本较旧。请复制需要的内容，重新登录并合并后发布。");
    $("#publish").disabled=true;
  }else {$("#publish").disabled=false;message("已载入本机草稿，尚未发布。");}
}
$("#recover").onclick=()=>restore(autoKey);
$("#restore").onclick=()=>restore(draftKey);
$("#legacy").onclick=()=>restore(key);
let asCover=false;
$("#insert").onclick=()=>{asCover=false;$("#photo").click();};
$("#cover").onclick=()=>{asCover=true;$("#photo").click();};
$("#photo").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";
  if(!file||!active||busy)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>15*1024*1024){message("请选择 15 MB 以内的 JPG、PNG 或 WebP 图片。");return;}
  busy=true;$("#studio").inert=true;
  try{
    const bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const src=canvas.toDataURL("image/jpeg",.82);
    if(asCover){active.image=src;selectPost(active);}
    else{
      const field=$("#body");
      field.setRangeText("\n![配图]("+shortenPhotos(src)+")\n",field.selectionStart,field.selectionEnd,"end");
      active.body=expandPhotos(field.value);preview();
    }
    changed();message("已添加图片，发布时上传。");
  }catch{message("图片读取失败，请尝试其他图片。");}
  finally{busy=false;$("#studio").inert=false;}
};
function changes(){
  const ids=new Map(original.posts.map(p=>[p.id,p]));
  const changes=[];
  for(const p of blog.posts){
    if(!ids.has(p.id))changes.push("新增 · "+p.title);
    else if(JSON.stringify(ids.get(p.id))!==JSON.stringify(p))changes.push("修改 · "+p.title);
    ids.delete(p.id);
  }
  for(const p of ids.values())changes.push("删除 · "+p.title);
  if(profile.some(k=>blog[k]!==original[k]))changes.push("修改 · 个人资料");
  return changes;
}
async function publish(){
  const latest=await current();
  if(latest!==base){
    const incoming=await api(repo+"/contents/blog.js?ref="+latest);
    if(!originFile||incoming.sha!==originFile)throw Error("另一台设备已更新，已停止发布。请先备份再重新登录合并。");
    base=latest;
  }
  const commit=await api(repo+"/git/commits/"+base);
  const tree=[],pics=new Map();
  let content=JSON.stringify(blog,null,2);
  for(const [url] of content.matchAll(/data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}/g)){
    if(pics.has(url))continue;
    const blob=await api(repo+"/git/blobs",{encoding:"base64",content:url.split(",")[1]});
    const path="images/"+blob.sha+".jpg";
    tree.push({path,mode:"100644",type:"blob",sha:blob.sha});pics.set(url,path);
  }
  for(const [url,path] of pics)content=content.replaceAll(url,path);
  if(new Blob([content]).size>980000)throw Error("文字内容超过单文件同步上限，请先导出备份。");
  tree.push({path:"blog.js",mode:"100644",type:"blob",content:"window.BLOG = "+content+";\n"});
  const next=await api(repo+"/git/trees",{base_tree:commit.tree.sha,tree});
  const posted=await api(repo+"/git/commits",{message:"更新博客文章与资料",tree:next.sha,parents:[base]});
  await api(repo+"/git/refs/heads/main",{sha:posted.sha,force:false},"PATCH");
  base=posted.sha;original=JSON.parse(content);originFile=next.tree?.find(entry=>entry.path==="blog.js")?.sha||"";
  clearTimeout(autosave);
  try{
    const saved=stored(autoKey);
    if(saved&&JSON.stringify(saved.blog)===JSON.stringify(blog))localStorage.removeItem(autoKey);
  }catch{}
  freshButtons();
  const id=active?.id;
  loadBlog(original);selectPost(blog.posts.find(p=>p.id===id)||blog.posts[0]);
  dirty=false;message("已提交到 GitHub。");
  watchPublish(tree.at(-1).content,posted.sha,active?.id);
}
// 只轮询公开站点，不把令牌带出 GitHub API。
async function watchPublish(expected,sha,id){
  const turn=++generation, status=$("#deployment");
  const inspect="https://github.com/Prospect0430/prospect0430.github.io/actions";
  status.innerHTML='正在等待上线… <a target="_blank" rel="noopener noreferrer" href="'+inspect+'">查看部署</a>';
  for(let i=0;i<36;i++){
    await new Promise(resolve=>setTimeout(resolve,i<8?5500:16000));
    if(turn!==generation||!activeSession)return;
    try{
      const res=await fetch("blog.js?check="+sha+"-"+i,{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(8000)});
      if(res.ok&&(await res.text()).trim()===expected.trim()&&turn===generation){
        const link="./?v="+sha+(id?"#/post/"+encodeURIComponent(id):"#/");
        status.innerHTML='已上线 · <a target="_blank" rel="noopener noreferrer" href="'+link+'">打开博客查看</a>';return;
      }
    }catch{}
  }
  if(turn===generation)status.innerHTML='暂未确认上线，请<a target="_blank" rel="noopener noreferrer" href="'+inspect+'">查看部署状态</a>，无需重复提交。';
}
$("#publish").onclick=async()=>{
  if(!activeSession||busy||!validate())return;
  const log=changes();
  if(!log.length){message("没有需要发布的修改。");return;}
  if(!confirm("以下修改和配图将公开到 GitHub，历史版本也会保留。确认发布吗？\n\n"+log.join("\n")))return;
  backup();busy=true;$("#studio").inert=true;message("正在提交，完成前请不要关闭页面…");
  try{await publish();}catch(e){message(explain(e));}
  finally{busy=false;$("#studio").inert=false;}
};
})();
