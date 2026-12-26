// 写作台的 Markdown 导入、导出与本地配图匹配，不访问磁盘或网络。
const NoteFile=(()=>{
  function scalar(value){
    const text=value.trim();
    if(text.startsWith('"')&&text.endsWith('"')){
      try{return JSON.parse(text);}catch{return text.slice(1,-1);}
    }
    return text.startsWith("'")&&text.endsWith("'")?text.slice(1,-1).replaceAll("''","'"):text;
  }
  function values(input){
    const v=input.trim();
    if(v.startsWith("[")&&v.endsWith("]")){
      try{return JSON.parse(v).filter(x=>typeof x==="string");}catch{
        return v.slice(1,-1).split(/[,，]/).map(scalar).filter(Boolean);
      }
    }
    return v?[scalar(v)]:[];
  }
  // 仅识别常见的单行属性和列表。未识别的属性不会写进博客。
  function read(text,filename=""){
    let body=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim();
    const front=body.match(/^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/);
    const props=Object.create(null);
    if(front&&/^[^#\s][^:\n]*:/m.test(front[1])){
      let field=null;
      for(const line of front[1].split("\n")){
        const pair=line.match(/^([\w-]+|标题|分类|日期|标签|摘要)\s*:\s*(.*)$/);
        if(pair){field=pair[1].toLowerCase();props[field]=values(pair[2]);continue;}
        const item=line.match(/^\s*-\s+(.+)/);
        if(field&&item)props[field].push(scalar(item[1]));
        else if(line.trim()&&!line.trim().startsWith("#"))field=null;
      }
      body=body.slice(front[0].length).trim();
    }
    const first=(...keys)=>keys.map(k=>props[k]?.[0]?.trim()).find(Boolean)||"";
    const h=body.match(/^#\s+([^\n]+)/);
    const title=first("title","标题")||h?.[1].trim()||filename.replace(/\.[^.]+$/,"");
    if(h)body=body.slice(h[0].length).trim();
    const date=first("date","created","日期").match(/^\d{4}-\d\d-\d\d/)?.[0];
    const validDate=date&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
    const category=first("category","categories","分类");
    const summary=first("summary","description","摘要");
    const tagList=props.tags||props.tag||props["标签"];
    const tags=tagList?normalizeTags(tagList.length===1?tagList[0]:tagList):undefined;
    return {title,body,category:category==="全部"?"":category,date:validDate?date:"",tags,summary:["|",">","|-",">-"].includes(summary)?"":summary};
  }
  function write(p){
    const props={title:p.title,category:p.category,date:p.date,tags:tagsFor(p),summary:summaryOf(p)};
    const meta=Object.entries(props).map(([k,v])=>k+": "+JSON.stringify(v)).join("\n");
    const body=images(p.body,(raw,alt,path)=>{
      if(isPublished(path))return "!["+alt+"](https://prospect0430.github.io/"+path+")";
      return raw;
    });
    return "---\n"+meta+"\n---\n\n# "+p.title+"\n\n"+body+"\n";
  }
  const isPublished=s=>/^images\/(?:[a-f0-9]{40}|notes|code|math|cat|window|ride)\.jpg$/i.test(s);
  function images(text,replace){
    let fence="";
    const re=/\x60+[^\x60\n]*\x60+|!\[\[([^\]\n|]+)(?:\|[^\]\n]*)?\]\]|!\[([^\]\n]*)\]\(\s*(<[^>\n]+>|(?:[^()\n]|\([^()\n]*\))+?)\s*\)/g;
    return text.split("\n").map(line=>{
      const edge=line.match(/^\s{0,3}(\x60{3,}|~{3,})(.*)$/);
      if(fence){
        if(edge&&edge[1][0]===fence[0]&&edge[1].length>=fence.length&&!edge[2].trim())fence="";
        return line;
      }
      if(edge){fence=edge[1];return line;}
      return line.replace(re,(raw,wiki,alt,file)=>{
        if(raw[0]!=="!")return raw;
        const path=(wiki||file).trim().replace(/^<(.+)>$/,"$1").replace(/\s+["'][^"']*["']$/,"");
        return replace(raw,alt||"配图",path);
      });
    }).join("\n");
  }
  function local(text,replacements){
    const refs=new Map();
    const body=images(text,(raw,alt,path)=>{
      if(/^(?:https?:|data:|\/\/|images\/draft-)/i.test(path)||isPublished(path))return raw;
      let decoded=path;
      try{decoded=decodeURIComponent(path);}catch{}
      decoded=decoded.replace(/\\/g,"/").normalize("NFC");
      const name=decoded.split("/").pop();
      if(!/\.(?:png|jpe?g|webp)$/i.test(name))return raw;
      if(!refs.has(name))refs.set(name,new Set());
      refs.get(name).add(decoded);
      const replacement=replacements?.get(name);
      return replacement?"!["+alt+"]("+replacement+")":raw;
    });
    return {body,refs};
  }
  return {read,write,local};
})();
