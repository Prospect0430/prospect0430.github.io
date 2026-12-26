// 浏览器里保存的内容优先于 blog.js，恢复文件版可在编辑页操作。
const key = "prospect-journal-v1";
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
let blog = window.BLOG;
try {
  if (location.protocol !== "file:") blog = JSON.parse(localStorage.getItem(key)) || blog;
  if (localStorage.getItem(key+"-night") === "yes") document.documentElement.className = "night";
} catch {}
function postsByDate() {
  return [...blog.posts].sort((a,b) => b.date.localeCompare(a.date));
}
// 支持常用 Markdown 语法。正文里的 HTML 只当文字显示。
function markdown(source) {
  const inline = s => esc(s).replace(/\x60([^\x60]+)\x60|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (match,code,bold,label,url) => code ? "<code>"+code+"</code>" :
      bold ? "<strong>"+bold+"</strong>" : '<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+label+'</a>');
  let out = "", block = "", lines = [], fence = false;
  function flush() {
    if (block === "pre") out += "<pre><code>"+esc(lines.join("\n"))+"</code></pre>";
    else if (block === "ul" || block === "ol") out += "<"+block+">"+lines.map(l=>"<li>"+inline(l)+"</li>").join("")+"</"+block+">";
    else if (block) out += "<"+block+">"+lines.map(inline).join("<br>")+"</"+block+">";
    lines = []; block = "";
  }
  for (const line of source.replace(/\r/g,"").split("\n")) {
    if (/^\x60{3}/.test(line)) { flush(); fence = !fence; if(fence) block="pre"; continue; }
    if (fence) { lines.push(line); continue; }
    if (!line.trim()) { flush(); continue; }
    const m = line.match(/^(#{1,4}|>|[-*]|\d+\.)\s+(.*)$/);
    const kind = !m ? "p" : m[1][0]==="#" ? (m[1].length<3?"h2":"h3") :
      m[1]===">" ? "blockquote" : /\d/.test(m[1]) ? "ol" : "ul";
    if (kind !== block || kind.startsWith("h")) flush();
    block=kind; lines.push(m ? m[2] : line);
  }
  flush(); return out;
}
