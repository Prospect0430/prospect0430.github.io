
const key = "prospect-journal-v1";
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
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
    [/Obsidian/i,"Obsidian"],[/知识网络|知识管理|笔记法/,"笔记方法"],
    [/马鞍面|直母线|曲面|解析几何/,"解析几何"],[/周末|生活随笔/,"日常"]
  ];
  return hints.filter(([re])=>re.test(p.title)).map(([,tag])=>tag);
}
function wikiLink(part,preview){
  const [target,alias]=part.slice(2,-2).split("|");
  const title=target.trim().replace(/\.md$/i,"");
  const matches=blog?.posts?.filter(p=>p.title.trim().toLowerCase()===title.toLowerCase())||[];
  if(matches.length!==1)return esc(part);
  const route="#/post/"+encodeURIComponent(matches[0].id);
  return '<a class="wiki" href="'+(preview?"./":"")+route+'"'+(preview?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(alias?.trim()||title)+'</a>';
}
// 支持常用 Markdown 语法。正文里的 HTML 只当文字显示。
function markdown(source,preview=false) {
  const simple=s=>esc(s).replace(/\*\*(.+?)\*\*|==(.+?)==|~~(.+?)~~|\\([*~])/g,
    (_,bold,mark,del,literal)=>bold?"<strong>"+bold+"</strong>":mark?"<mark>"+mark+"</mark>":del?"<del>"+del+"</del>":literal);
  const inline = s => s.split(/(\x60[^\x60]+\x60|!\[\[[^\]\n]+\]\]|\[\[[^\]\n]+\]\]|!\[[^\]]*\]\((?:images\/[\w.-]+|data:image\/jpeg;base64,[A-Za-z0-9+/=]+|https:\/\/[^\s)]+)\)|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g).map((part,i)=>{
    if(i%2===0)return simple(part);
    if(part.startsWith("\x60"))return '<code>'+esc(part.slice(1,-1))+'</code>';
    if(part.startsWith("![["))return esc(part);
    if(part.startsWith("[["))return wikiLink(part,preview);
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
    const [,tone,name]=groups.find(([keys])=>keys.split(" ").includes(kind))||["","note","笔记"];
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
    if (block === "pre") out += '<pre data-lang="'+esc(lang)+'"><code>'+esc(lines.join("\n"))+"</code></pre>";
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
  flush(); return out;
}

function typeset(root){
  if(!window.katex)return;
  root.querySelectorAll(".formula").forEach(node=>{
    const text=node.textContent,n=text.startsWith("$$")?2:1;
    window.katex.render(text.slice(n,-n),node,{displayMode:n===2,throwOnError:false,trust:false,maxSize:15,maxExpand:800});
    node.classList.remove("formula");
  });
}
window.addEventListener("load",()=>typeset(document));

// 列表和搜索使用纯文本。旧版从 Markdown 截出的摘要在显示时清理。
function plainText(s){
  return s.replace(/!\[\[[^\]]+\]\]/g," ").replace(/\[![-a-z]+\][+-]?\s*/gi,"").replace(/==|~~/g,"").replace(/!\[[^\]]*\]\([^)]+\)/g," ").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1")
    .replace(/^\s{0,3}(?:#{1,6}|>+|[-*+])\s+/gm,"").replace(/[\x60*]|~~/g,"").replace(/\s+/g," ").trim();
}
function excerpt(text){
  const useful=text.replace(/^\s*(?:---+|___+|\*\*\*+)\s*$/gm,"\n")
    .split(/\n\s*\n/).filter(part=>part.trim()&&!/^\s*(?:#|\x60{3}|~~~|\|)/.test(part));
  const first=useful.map(plainText).find(Boolean)||plainText(text);
  return first.length>86 ? first.slice(0,86).trimEnd()+"…" : first;
}
function summaryOf(p){
  return (p.summary||"").trim().split(/\s+---+\s+/)[0] || excerpt(p.body);
}
function minutes(text){
  const count=(text.match(/[\u3400-\u9fff]|[a-zA-Z0-9_]+/g)||[]).length;
  return Math.max(1,Math.ceil(count/300));
}
