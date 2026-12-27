
const key = "prospect-journal-v1";
const $ = selector => document.querySelector(selector);
const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
let blog = window.BLOG;
try {
  if (localStorage.getItem(key+"-night") === "yes") document.documentElement.className = "night";
} catch {}
function postsByDate() {
  return [...blog.posts].sort((a,b) => b.date.localeCompare(a.date));
}
// 标签可从写作台或 Markdown 文首属性设置。没有标签的旧文按题目显示建议词。
function normalizeTags(input){
  const list=Array.isArray(input)?input:String(input||"").split(/[,，、;；\n]+/);
  const tags=new Map();
  for(const raw of list){
    const t=String(raw).trim().replace(/^#+/,"").trim();
    if(t&&!tags.has(t.toLowerCase()))tags.set(t.toLowerCase(),t);
  }
  return [...tags.values()];
}
function tagsFor(p){
  if(p.tags!=null)return normalizeTags(p.tags);
  const hints=[
    [/C\+\+|STL|双指针/,"C++"],[/STL/i,"STL"],[/双指针|并查集|动态规划|回溯/,"算法"],
    [/微分方程|欧拉方程/,"微分方程"],[/操作系统/,"操作系统"],[/进程管理|进程调度/,"进程管理"],[/计算机网络|网络编程/,"计算机网络"],
    [/Obsidian/i,"Obsidian"],[/知识网络|知识管理|笔记法/,"笔记方法"],
    [/马鞍面|直母线|曲面|解析几何/,"解析几何"],[/周末|生活随笔/,"日常"]
  ];
  return hints.filter(([re])=>re.test(p.title)).map(([,tag])=>tag);
}
// 在本地绘制三态循环。仅匹配 3 个节点、4 条有向边的图，其他语法展示原代码。
function threeStates(src){
  const rows=src.trim().split("\n").map(s=>s.trim()).filter(Boolean);
  if(!/^(flowchart|graph)\s+LR$/.test(rows.shift())||rows.length!==4)return "";
  const names=new Map(),arcs=new Map();
  for(const line of rows){
    const m=line.match(/^([\w]+)(?:\["([^"]{1,6})"\])?\s*-->\s*\|"([^"]{1,8})"\|\s*([\w]+)(?:\["([^"]{1,6})"\])?;?$/);
    if(!m)return "";
    const [,a,x,label,b,y]=m;
    if(x)names.set(a,x);if(y)names.set(b,y);
    arcs.set(a+":"+b,label);
  }
  if(names.size!==3||arcs.size!==4)return "";
  const ids=[...names.keys()],edge=(a,b)=>arcs.get(a+":"+b);
  const b=ids.find(i=>ids.filter(j=>edge(i,j)).length===2);
  const a=ids.find(i=>i!==b&&edge(i,b)&&edge(b,i));
  const c=ids.find(i=>i!==b&&i!==a);
  if(!a||!b||!c||!edge(b,c)||!edge(c,a))return "";
  const pairs=[[a,b],[b,a],[b,c],[c,a]];
  const alt=pairs.map(([u,v])=>names.get(u)+"，"+edge(u,v)+"，进入"+names.get(v)).join("。");
  const labels=pairs.map(([u,v])=>esc(edge(u,v)));
  const node=(id,x,y,theme)=>'<g class="'+theme+'"><rect x="'+(x-62)+'" y="'+(y-30)+'" width="124" height="60" rx="13"/><text x="'+x+'" y="'+(y+7)+'">'+esc(names.get(id))+'</text></g>';
  return '<figure class="states"><svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 500 254" xmlns="http://www.w3.org/2000/svg">'+
    '<path d="M154 50H342m-9-6 9 6-9 6M346 78H158m9-6-9 6 9 6M408 96V200Q408 207 401 207H316m9-6-9 6 9 6M188 207H99Q92 207 92 200V97m-6 9 6-9 6 9"/>'+
    '<text x="250" y="37">'+labels[0]+'</text><text x="250" y="105">'+labels[1]+'</text>'+
    '<rect class="edgeBg" x="3" y="135" width="178" height="31"/><rect class="edgeBg" x="319" y="135" width="178" height="31"/>'+
    '<text x="408" y="157">'+labels[2]+'</text><text x="92" y="157">'+labels[3]+'</text>'+
    node(a,92,64,"ready")+node(b,408,64,"running")+node(c,250,207,"blocked")+'</svg></figure>';
}
function fencedBlock(lang,lines){
  const body=lines.join("\n");
  const prose=!lang&&/[\u4e00-\u9fff]/.test(body)&&!/[\{\};]|(?:^|\n)\s*(?:wait\(|signal\(|S?wait\(|repeat\b)|\/\//i.test(body);
  const pre='<pre data-lang="'+esc(lang)+'"'+(prose?' class="passage"':"")+'><code>'+esc(body)+'</code></pre>';
  const graph=lang==="mermaid"?threeStates(body):"";
  return graph?graph+'<details class="graphCode"><summary>查看 Mermaid 源码</summary>'+pre+'</details>':pre;
}
function wikiLink(part,preview,current){
  const [target,alias]=part.slice(2,-2).split("|");
  const title=target.trim().replace(/\.md$/i,"");
  const matches=blog&&blog.posts&&blog.posts.filter(p=>p.title.trim().toLowerCase()===title.toLowerCase())||[];
  if(matches.length!==1)return current?'<span class="unlinked" title="本站暂无对应文章">'+esc((alias||"").trim()||title)+'</span>':esc(part);
  const route="#/post/"+encodeURIComponent(matches[0].id);
  return '<a class="wiki" href="'+(preview?"./":"")+route+'"'+(preview?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc((alias||"").trim()||title)+'</a>';
}
// 支持常用 Markdown 语法。正文里的 HTML 只当文字显示。
function markdown(source,preview=false,current=null) {
  const localLinks=[],titles=[];
  // 解析完标题再定位，避免代码块中的 # 影响目录序号。
  const headingKey=s=>s.replace(/[\x60*~]/g,"").trim().toLowerCase().replace(/\s+/g," ");
  function resolveSection(_,index){
    const [target,alias]=localLinks[index];
    const n=titles.indexOf(headingKey(target))+1;
    const label=esc(alias||target);
    if(!n||!current)return label;
    const href=preview?"#preview":"#/post/"+encodeURIComponent(current.id)+"?s="+n;
    return '<a class="wiki" href="'+href+'" data-jump="'+n+'">'+label+'</a>';
  }

  const simple=s=>esc(s).replace(/\*\*(.+?)\*\*|==(.+?)==|~~(.+?)~~|\\([*~])|\*([^*\n]+)\*/g,
    (_,bold,mark,del,literal,italic)=>bold?"<strong>"+bold+"</strong>":mark?"<mark>"+mark+"</mark>":del?"<del>"+del+"</del>":italic?"<em>"+italic+"</em>":literal);
  const inline = s => s.split(/(\x60[^\x60]+\x60|!\[\[[^\]\n]+\]\]|\[\[[^\]\n]+\]\]|!\[[^\]]*\]\((?:images\/[\w.-]+|data:image\/jpeg;base64,[A-Za-z0-9+/=]+|https:\/\/[^\s)]+)\)|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g).map((part,i)=>{
    if(i%2===0)return simple(part);
    if(part.startsWith("\x60"))return '<code>'+esc(part.slice(1,-1))+'</code>';
    if(part.startsWith("![["))return esc(part);
    if(part.startsWith("[[#")){
      const n=localLinks.push(part.slice(3,-2).split("|"))-1;
      return '<wbr data-local="'+n+'">';
    }
    if(part.startsWith("[["))return wikiLink(part,preview,current);
    if(part.startsWith("!")||part.startsWith("[")){
      const end=part.indexOf("]("),url=esc(part.slice(end+2,-1));
      if(part.startsWith("!"))return '<img loading="lazy" referrerpolicy="no-referrer" alt="'+esc(part.slice(2,end))+'" src="'+url+'">';
      return '<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+simple(part.slice(1,end))+'</a>';
    }
    return '<span class="formula">'+esc(part)+'</span>';
  }).join("");
  function quote(items){
    const m=items[0].match(/^\[!([a-zA-Z-]+)\]([+-]?)\s*(.*)$/);
    if(!m)return "<blockquote>"+items.map(inline).join("<br>")+"</blockquote>";
    const kind=m[1].toLowerCase();
    const groups=[
      ["tip hint success check done example","good","提示"],
      ["warning caution danger failure bug error","warn","注意"],
      ["question faq help important","ask","重点"]
    ];
    const [,tone,name]=groups.find(([keys])=>keys.split(" ").includes(kind))||["","info","笔记"];
    const caption=inline(m[3]||name);
    const text=items.slice(1).map(inline).join("<br>");
    return m[2]?'<details class="note '+tone+'"'+(m[2]==="+"?" open":"")+'><summary>'+caption+'</summary><div>'+text+'</div></details>':
      '<aside class="note '+tone+'"><strong>'+caption+'</strong><div>'+text+'</div></aside>';
  }
  function listItem(line){
    const task=line.match(/^\[([ xX])\]\s+(.*)$/);
    if(!task)return "<li>"+inline(line)+"</li>";
    const done=task[1]!==" ";
    return '<li class="task"><input type="checkbox" disabled aria-label="'+(done?"已完成":"未完成")+'"'+(done?" checked":"")+'>'+inline(task[2])+'</li>';
  }
  let out = "", block = "", lines = [], fence = "", lang = "";
  function flush() {
    if(block==="h2"||block==="h3")titles.push(headingKey(lines[0]));
    if (block === "pre") out += fencedBlock(lang,lines);
    else if (block === "ul" || block === "ol") out += "<"+block+">"+lines.map(listItem).join("")+"</"+block+">";
    else if (block === "blockquote") out += quote(lines);
    else if (block) out += "<"+block+">"+lines.map(inline).join("<br>")+"</"+block+">";
    lines = []; block = "";
  }
  // 分列时保留空格位、转义的竖线和行内代码中的运算符。
  function cells(line){
    const text=line.trim();
    const values=[];
    let value="",code=false,ends=false;
    for(let j=text.startsWith("|")?1:0;j<text.length;j++){
      const ch=text[j];
      ends=false;
      if(!code&&ch==="$"){
        const end=text.indexOf("$",j+1);
        if(end>j+1){value+=text.slice(j,end+1);j=end;continue;}
      }
      if(ch==="\\" && text[j+1]==="|"){value+="|";j++;continue;}
      if(!code && ch==="[" && text[j+1]==="["){
        const end=text.indexOf("]]",j+2);
        if(end>j){value+=text.slice(j,end+2);j=end+1;continue;}
      }
      if(ch==="\x60")code=!code;
      if(ch==="|"&&!code){values.push(value.trim());value="";ends=true;}
      else value+=ch;
    }
    if(!ends)values.push(value.trim());
    return values;
  }
  const rawLines=source.replace(/\r/g,"").split("\n");
  for(let i=0;i<rawLines.length;i++){
    let line=rawLines[i];
    if(!fence && line.trim().startsWith("$"+"$") && !line.trim().slice(2).includes("$"+"$")){
      const end=rawLines.findIndex((l,j)=>j>i && l.trim().endsWith("$"+"$"));
      if(end>i){line=rawLines.slice(i,end+1).join("\n");i=end;}
    }
    const boundary=line.match(/^\s{0,3}(\x60{3,}|~{3,})(.*)$/);
    if(fence){
      if(boundary && boundary[1][0]===fence[0] && boundary[1].length>=fence.length && !boundary[2].trim()){
        flush(); fence="";lang="";
      }else lines.push(line);
      continue;
    }
    if(boundary){
      flush(); fence=boundary[1]; block="pre";
      lang=boundary[2].trim().split(/\s/)[0].slice(0,20); continue;
    }
    if (!line.trim()) { flush(); continue; }
    if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){flush();out+="<hr>";continue;}
    if(line.includes("|") && /^[| :\t-]+$/.test(rawLines[i+1]||"") && rawLines[i+1].includes("|")){
      const header=cells(line),spec=cells(rawLines[i+1]);
      if(header.length===spec.length && spec.every(v=>/^:?-+:?$/.test(v))){
        flush();i++;
        const align=spec.map(v=>v.endsWith(":")?(v.startsWith(":")?"center":"right"):"left");
        function row(values,tag){
          return "<tr>"+align.map((side,n)=>"<"+tag+(tag==="th"?' scope="col"':"")+' style="text-align:'+side+'">'+inline(values[n]||"")+"</"+tag+">").join("")+"</tr>";
        }
        out+='<div class="table-scroll" tabindex="0" role="region" aria-label="文章表格"><table><thead>'+row(header,"th")+"</thead><tbody>";
        while(i+1<rawLines.length && rawLines[i+1].includes("|") && !/^\s*(?:\x60{3}|#|>)/.test(rawLines[i+1])){
          const values=cells(rawLines[i+1]);
          if(values.length>header.length)break;
          out+=row(values,"td");i++;
        }
        out+="</tbody></table></div>";
        continue;
      }
    }
    const m = line===">"?[line,">",""]:line.match(/^(#{1,6}|>|[-*]|\d+\.)\s+(.*)$/);
    const kind = !m ? "p" : m[1][0]==="#" ? (m[1].length<3?"h2":"h3") :
      m[1]===">" ? "blockquote" : /\d/.test(m[1]) ? "ol" : "ul";
    if (kind !== block || kind.startsWith("h")) flush();
    block=kind; lines.push(m ? m[2] : line);
  }
  flush(); return out.replace(/<wbr data-local="(\d+)">/g,resolveSection);
}

// 公式排版按需加载，脚本、样式和字体均随站点部署。
let mathReady=false,mathPending=false,mathRequest=0;
function mathMessage(message,canRetry=false){
  const box=$("#mathStatus");
  if(!box)return;
  box.hidden=!message;
  box.textContent=message;
  if(canRetry){
    const button=document.createElement("button");
    button.textContent="重试加载";
    button.onclick=()=>loadMath(true);box.append(button);
  }
}
function loadMath(manual=false){
  if(mathPending&&!manual)return;
  mathPending=true;
  const request=++mathRequest;
  const suffix=request===1?"":"?retry="+Date.now();
  const prefix="vendor/katex-0.16.47/";
  const asset=(tag,name)=>new Promise((resolve,reject)=>{
    const node=document.createElement(tag);
    node.onload=resolve;node.onerror=reject;
    if(tag==="link"){node.rel="stylesheet";node.href=prefix+name+suffix;}
    else{node.async=true;node.src=prefix+name+suffix;}
    document.head.append(node);
  });
  mathMessage("正在排版公式…");
  const slow=setTimeout(()=>{
    if(request===mathRequest&&mathPending&&$(".formula"))mathMessage("公式加载较慢，可稍候或重试。",true);
  },9000);
  const css=$("#mathStyle");
  const styles=css&&css.sheet?Promise.resolve():asset("link","katex.css");
  const engine=window.katex?Promise.resolve():asset("script","katex.js");
  Promise.all([styles,engine]).then(()=>{
    if(request!==mathRequest)return;
    if(!window.katex||typeof window.katex.render!=="function")throw Error("数学排版组件不可用");
    clearTimeout(slow);mathPending=false;mathReady=true;
    typeset(document);
    window.dispatchEvent(new Event("mathrender"));
  }).catch(()=>{
    if(request!==mathRequest)return;
    clearTimeout(slow);mathPending=false;
    if($(".formula"))mathMessage("公式加载失败，已保留原文。请重试或在系统浏览器中打开。",true);
  });
}
function typeset(root){
  const nodes=root.querySelectorAll(".formula");
  if(!nodes.length){mathMessage("");return;}
  if(!mathReady){loadMath();return;}
  let bad=0;
  nodes.forEach(node=>{
    const text=node.textContent,n=text.startsWith("$$")?2:1;
    try{
      window.katex.render(text.slice(n,-n),node,{displayMode:n===2,throwOnError:true,trust:false,maxSize:15,maxExpand:800,strict:"ignore"});
      node.classList.remove("formula");
      node.classList.add(n===2?"mathBlock":"mathInline");
    }catch{
      node.textContent=text;node.classList.add("mathInvalid");bad++;
    }
  });
  mathMessage(bad?"部分公式语法未识别，已保留原文。":"");
}
function headingText(title){
  return title.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g).map((s,i)=>
    i%2===0?esc(s):'<span class="formula">'+esc(s)+'</span>').join("");
}
// 列表和搜索使用纯文本。旧版从 Markdown 截出的摘要在显示时清理。
function plainText(s){
  return s.replace(/!\[\[[^\]]+\]\]/g," ").replace(/\[![-a-z]+\][+-]?\s*/gi,"").replace(/==|~~/g,"").replace(/!\[[^\]]*\]\([^)]+\)/g," ").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1")
    .replace(/^\s{0,3}(?:#{1,6}|>+|[-*+])\s+/gm,"").replace(/[\x60*]|~~/g,"").replace(/\s+/g," ").trim();
}
function excerpt(text){
  const abstract=text.match(/^>\s*\[!abstract\][^\n]*\n((?:>[^\n]*(?:\n|$))+)/im);
  if(abstract){
    const summary=plainText(abstract[1]);
    if(summary)return summary.length>86?summary.slice(0,86)+"…":summary;
  }
  text=text.replace(/^(?:\[\[[^\]\n]+\]\][ \t　·|，、]*)+$/gm,"");
  const useful=text.replace(/^\s*(?:---+|___+|\*\*\*+)\s*$/gm,"\n")
    .split(/\n\s*\n/).filter(part=>part.trim()&&!/^\s*(?:#|\x60{3}|~~~|\|)/.test(part));
  const first=useful.map(plainText).find(Boolean)||plainText(text);
  return first.length>86 ? first.slice(0,86).trimEnd()+"…" : first;
}
function summaryOf(p){
  if((p.summary||"").trim().startsWith("[["))return excerpt(p.body);
  return (p.summary||"").trim().split(/\s+---+\s+/)[0] || excerpt(p.body);
}
function minutes(text){
  const count=(text.match(/[\u3400-\u9fff]|[a-zA-Z0-9_]+/g)||[]).length;
  return Math.max(1,Math.ceil(count/300));
}
