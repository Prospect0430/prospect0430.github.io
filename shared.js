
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
// 支持常用 Markdown 语法。正文里的 HTML 只当文字显示。
function markdown(source) {
  const simple = s => esc(s).replace(/\x60([^\x60]+)\x60|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (match,code,bold,label,url) => code ? "<code>"+code+"</code>" :
      bold ? "<strong>"+bold+"</strong>" : '<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+label+'</a>');

  const inline = s => s.split(/(\x60[^\x60]+\x60|!\[[^\]]*\]\((?:images\/[\w.-]+|data:image\/jpeg;base64,[A-Za-z0-9+/=]+|https:\/\/[^\s)]+)\)|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g).map((part,i)=>{
    if(i%2===0 || part.startsWith(String.fromCharCode(96)))return simple(part);
    if(part.startsWith("!")){
      const end=part.indexOf("](");
      return '<img loading="lazy" referrerpolicy="no-referrer" alt="'+esc(part.slice(2,end))+'" src="'+esc(part.slice(end+2,-1))+'">';
    }
    return '<span class="formula">'+esc(part)+'</span>';
  }).join("");
  let out = "", block = "", lines = [], fence = false;
  function flush() {
    if (block === "pre") out += "<pre><code>"+esc(lines.join("\n"))+"</code></pre>";
    else if (block === "ul" || block === "ol") out += "<"+block+">"+lines.map(l=>"<li>"+inline(l)+"</li>").join("")+"</"+block+">";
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
    if (/^\x60{3}/.test(line)) { flush(); fence = !fence; if(fence) block="pre"; continue; }
    if (fence) { lines.push(line); continue; }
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
    const m = line.match(/^(#{1,4}|>|[-*]|\d+\.)\s+(.*)$/);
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