'use strict';

// Imported chapters become inert text blocks and local image blobs. Never insert book HTML.
const bookFormats=(()=>{
  const accept='.pdf,.epub,.txt,.md,.markdown,.docx,application/pdf,application/epub+zip,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const list=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
  const attr=(node,name)=>Array.from(node.attributes).find(a=>a.localName===name)?.value||'';
  const limit=64*1024*1024;
  function fail(message){const e=new Error(message);e.bookError=true;throw e;}
  function decode(bytes){
    const enc=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
    try{return new TextDecoder(enc,{fatal:true}).decode(bytes);}
    catch{return new TextDecoder('gb18030',{fatal:true}).decode(bytes);}
  }
  function pathFrom(base,href){
    if(!href||href.startsWith('#')) return '';
    try{
      const url=new URL(href,new URL(base,'https://book.invalid/'));
      if(url.origin!=='https://book.invalid') return '';
      return decodeURIComponent(url.pathname.slice(1));
    }catch{return '';}
  }
  function xml(str){
    // XML mode has no browsing context and can't fetch external images or scripts.
    const doc=new DOMParser().parseFromString(str.replace(/&nbsp;/gi,'&#160;'),'application/xml');
    if(doc.getElementsByTagName('parsererror').length) fail('书中的文档结构不完整，无法读取。');
    return doc;
  }
  function pageWriter(){
    const pages=[];let page=[],size=0;
    function next(){if(page.length) pages.push(page);page=[];size=0;}
    function block(kind,value){
      if(!value) return;
      if(kind==='img'){
        if(size>600) next();
        page.push({kind,value});size+=520;return;
      }
      let text=value.trim();
      if(kind==='h'&&size>480) next();
      while(text){
        if(size>950) next();
        let end=Math.min(1150-size,text.length);
        if(end<text.length){
          const split=Math.max(...['。','！','？',' ','.','\n'].map(c=>text.lastIndexOf(c,end-1)));
          if(split>end*.55) end=split+1;
          if(/[\ud800-\udbff]/.test(text[end-1])) end--;
        }
        page.push({kind,value:text.slice(0,end)});
        size+=end+28;
        text=text.slice(end).trimStart();
      }
    }
    function finish(){
      next();
      if(!pages.length) fail('这本书没有可读取的内容。');
      return pages;
    }
    return {block,next,finish};
  }
  async function read(file){
    let format=file.name.split('.').pop().toLowerCase();
    if(format==='markdown') format='md';
    if(file.type==='application/pdf') format='pdf';
    if(file.type==='application/epub+zip') format='epub';
    if(!['pdf','epub','docx','txt','md'].includes(format)&&file.type==='text/plain') format='txt';
    if(format==='pdf') return null;
    if(!['epub','docx','txt','md'].includes(format)) fail('请选择 PDF、EPUB、TXT、MD 或 DOCX 文件。');
    if(file.size>limit) fail('书籍文件过大，请分册导入。');
    const writer=pageWriter(),images=new Map();
    let title=file.name.replace(/\.[^.]*$/,'');
    if(format==='txt'||format==='md'){
      const text=decode(new Uint8Array(await file.arrayBuffer()));
      if(text.includes('\0')) fail('文件不是可读取的文本。');
      for(const line of text.split(/\r\n?|\n/)){
        const match=format==='md'&&line.match(/^#{1,6}\s+(.+)/);
        if(match) writer.block('h',match[1]);
        else writer.block('p',line);
      }
    }else{
      const zip=await JSZip.loadAsync(await file.arrayBuffer());
      let remaining=limit;
      async function bytes(path){
        const entry=zip.file(path);
        if(!entry) fail('书籍缺少必要的章节文件。');
        const data=await new Promise((resolve,reject)=>{
          const stream=entry.internalStream('uint8array'),parts=[];
          let length=0;
          stream.on('data',part=>{
            remaining-=part.length;
            if(remaining<0){
              stream.pause();
              const e=new Error('书籍展开后过大，请分册导入。');e.bookError=true;reject(e);
              return;
            }
            parts.push(part);length+=part.length;
          }).on('error',reject).on('end',()=>{
            const joined=new Uint8Array(length);
            let i=0;
            for(const part of parts){joined.set(part,i);i+=part.length;}
            resolve(joined);
          }).resume();
        });
        return data;
      }
      const doc=async path=>xml(decode(await bytes(path)));
      const wanted=new Set();
      function addImage(path){
        if(!/\.(jpe?g|png|gif|webp)$/i.test(path)||!zip.file(path)) return;
        wanted.add(path);writer.block('img',path);
      }
      if(format==='epub'){
        const container=await doc('META-INF/container.xml');
        const root=list(container,'rootfile')[0]?.getAttribute('full-path');
        if(!root) fail('EPUB 缺少目录信息。');
        const pkg=await doc(root);
        title=list(pkg,'title')[0]?.textContent.trim()||title;
        const paths=new Map(list(pkg,'item').map(item=>[attr(item,'id'),pathFrom(root,attr(item,'href'))]));
        for(const ref of list(pkg,'itemref')){
          const path=paths.get(attr(ref,'idref'));
          if(!path) continue;
          if(/\.(jpe?g|png|gif|webp)$/i.test(path)){addImage(path);continue;}
          const chapter=await doc(path);
          const body=list(chapter,'body')[0]||chapter.documentElement;
          writer.next();
          let line='';
          function flush(style){writer.block(style,line.replace(/[ \t\r\n]+/g,' '));line='';}
          function walk(el,style='p'){
            if(el.nodeType===3||el.nodeType===4){line+=el.textContent;return;}
            if(el.nodeType!==1) return;
            const tag=el.localName.toLowerCase();
            if(['script','style','head','iframe','object','form','noscript'].includes(tag)||el.hasAttribute('hidden')) return;
            if(tag==='br'){flush(style);return;}
            if(tag==='img'||tag==='image'){
              flush(style);addImage(pathFrom(path,attr(el,'src')||attr(el,'href')));return;
            }
            const head=/^h[1-6]$/.test(tag);
            const boundary=head||/^(p|div|section|article|li|tr|td|blockquote|figure|figcaption|pre|hr)$/.test(tag);
            if(boundary) flush(style);
            const kind=head?'h':style;
            for(const child of el.childNodes) walk(child,kind);
            if(boundary) flush(kind);
          }
          walk(body);flush('p');
        }
      }else{
        const path='word/document.xml',document=await doc(path);
        const links=new Map();
        if(zip.file('word/_rels/document.xml.rels')){
          for(const rel of list(await doc('word/_rels/document.xml.rels'),'Relationship')){
            links.set(attr(rel,'Id'),pathFrom(path,attr(rel,'Target')));
          }
        }
        for(const p of list(document,'p')){
          const style=list(p,'pStyle')[0];
          const kind=style&&/^(heading|title|标题)/i.test(attr(style,'val'))?'h':'p';
          let line='';
          for(const n of p.getElementsByTagName('*')){
            if(n.localName==='t') line+=n.textContent;
            if(n.localName==='br') line+='\n';
            if(n.localName==='tab') line+='\t';
            if(n.localName==='blip') {
              writer.block(kind,line);line='';addImage(links.get(attr(n,'embed'))||'');
            }
          }
          writer.block(kind,line);
        }
      }
      for(const path of wanted){
        const ext=path.split('.').pop().toLowerCase().replace('jpg','jpeg');
        images.set(path,new Blob([await bytes(path)],{type:'image/'+ext}));
      }
    }
    return {format,title:title||'未命名',pages:writer.finish(),images};
  }
  function display(book,n,leaf,urls){
    for(const {kind,value} of book.pages[n-1]){
      const node=document.createElement(kind==='h'?'h3':kind==='img'?'img':'p');
      if(kind==='img'){
        const src=URL.createObjectURL(book.images.get(value));urls.push(src);
        node.src=src;node.alt='书中插图';node.loading='lazy';
      }else node.textContent=value;
      leaf.appendChild(node);
    }
  }
  return {read,display,accept};
})();
