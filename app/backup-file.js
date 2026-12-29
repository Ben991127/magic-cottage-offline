'use strict';

// .mcbak v1: magic, little-endian index length, SHA-256 of the UTF-8 index,
// index (journal, file lengths, chunk digests), then raw file slices in order.
// Never inflate a user-supplied archive or turn paths into filesystem names.
const backupFile=(()=>{
  const magic=new TextEncoder().encode('MCBAK01\n');
  const headerLength=magic.length+4+32,chunk=2*1024*1024,maxIndex=24*1024*1024;
  function fail(message){const e=new Error(message);e.backup=true;throw e;}
  const check=(ok,msg='备份不完整或已损坏，请重新选择文件。')=>{if(!ok) fail(msg);};
  const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const text=s=>typeof s==='string';
  const id=s=>text(s)&&/^[a-z0-9_.-]{1,200}$/i.test(s);
  const num=n=>Number.isFinite(n)&&n>=0;
  const int=n=>num(n)&&Number.isSafeInteger(n);
  const isPages=book=>book?.format&&book.format!=='pdf';
  const equal=(a,b)=>a.length===b.length&&a.every((value,i)=>value===b[i]);
  function items(list,key='id'){
    check(Array.isArray(list));
    const used=new Set();
    for(const row of list){
      check(obj(row)&&id(row[key])&&!used.has(row[key]));
      used.add(row[key]);
    }
  }
  function validate(row){
    check(obj(row)&&row.schemaVersion===localData.schema,'存档版本不匹配，请确认使用的是新版魔法小屋。');
    check(!('storageId' in row)&&!('rollback' in row)&&!('cloudSync' in row)&&id(row.vaultId)&&int(row.revision));
    check(obj(row.settings)&&['sound','fire','music','guide'].every(k=>typeof row.settings[k]==='boolean'));
    check(visitorStorage.valid(row.visitorData),'练习或访客记录格式异常，请检查备份。');
    items(row.tricks);items(row.notes);items(row.files);
    for(const t of row.tricks){
      for(const field of ['name','author','effect','method','source','category','review','performance','recorded','link'])
        check(t[field]==null||text(t[field]));
    }
    for(const n of row.notes) check(text(n.text));
    if(row.blackboard!=null){
      const b=row.blackboard;
      check(obj(b)&&(b.shift==null||int(b.shift)));
      for(const values of [b.edits,b.ranges]) if(values!=null) check(Array.isArray(values)&&values.every(text));
    }
    check(obj(row.positions)&&Array.isArray(row.hiddenBooks)&&row.hiddenBooks.every(id));
    for(const [key,value] of Object.entries(row.positions)){
      check(id(key)&&(key.endsWith('-view')?obj(value):int(value)&&value>0));
    }
    for(const b of row.files){
      check(b.detached===undefined||b.detached===true);
      check(text(b.title)&&!('pages' in b)&&!/^book\d+$/.test(b.id)&&int(b.count)&&b.count>0);
      check(['pdf','txt','md','epub','docx'].includes(b.format??'pdf'));
    }
    if(row.programmes!=null){
      const {books}=row.programmes,states=new Map();
      items(books);check(books.length>0);
      for(const b of books){
        items(b.parts);items(b.clips,'key');
        for(const p of b.parts) check(int(p.seconds)&&!p.music?.key);
        for(const c of b.clips){
          check(c.detached===undefined||c.detached===true);
          check(!states.has(c.key)||states.get(c.key)===c.detached);
          states.set(c.key,c.detached);
          check(text(c.name)&&[c.offset,c.start,c.length,c.duration].every(num));
          check(!c.duration||c.length>0&&c.offset+c.length<=c.duration+.001);
        }
      }
    }
  }
  async function digest(blob){
    check(globalThis.crypto?.subtle,'这个浏览器无法校验备份，请使用新版浏览器或安卓应用。');
    return new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
  }
  async function hashes(payload,progress,expected){
    const count=Math.ceil(payload.size/chunk),list=[];
    if(expected!==undefined) check(Array.isArray(expected)&&expected.length===count);
    for(let i=0;i<count;i++){
      const bytes=await digest(payload.slice(i*chunk,(i+1)*chunk));
      const value=btoa(String.fromCharCode(...bytes));
      if(expected!==undefined) check(expected[i]===value,'附件校验失败，文件可能没有传完。');
      list.push(value);
      progress(i+1,count);
    }
    return list;
  }
  async function json(blob){
    let parsed;
    try{parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await blob.arrayBuffer()));}
    catch{fail('备份内容无法读取，请检查文件是否完整。');}
    return parsed;
  }
  function validatePages(pages,images,book){
    check(Array.isArray(pages)&&pages.length===book.count);
    for(const page of pages){
      check(Array.isArray(page));
      for(const block of page){
        check(text(block?.value)&&['h','p','img'].includes(block.kind));
        if(block.kind==='img') check(images.has(block.value),'书籍插图缺失，无法恢复这份备份。');
      }
    }
  }
  async function create(source,progress,include={}){
    // The journal may contain old fields that are no longer displayed. Keep them.
    const data=JSON.parse(JSON.stringify(localData.snapshot(source)));
    if(include.book===false) for(const book of data.files) book.detached=true;
    if(include.music===false) for(const show of data.programmes?.books||[]){
      for(const clip of show.clips) clip.detached=true;
    }
    validate(data);
    const refs=localData.attachments(data),files=[],blocks=[];
    for(const [i,{key,kind,book}] of refs.entries()){
      progress('正在整理书籍和配乐',i,refs.length);
      const raw=await localData.file(kind,'get',key,null,source.storageId||'');
      const missing=book?'书架上《'+book.title+'》的内容缺失。':'节目单中有配乐文件缺失。';
      const parts=[];
      function add(blob,path){
        check(blob instanceof Blob&&blob.size>0,missing+'请先检查原文件。');
        blocks.push(blob);parts.push({size:blob.size,type:blob.type,path});
      }
      if(isPages(book)){
        check(raw?.images instanceof Map,missing+'请先检查原文件。');
        validatePages(raw.pages,raw.images,book);
        add(new Blob([JSON.stringify(raw.pages)],{type:'application/json'}));
        for(const [path,image] of raw.images) add(image,path);
      }else add(raw);
      files.push({kind,key,parts});
    }
    const payload=new Blob(blocks);
    const checks=await hashes(payload,(n,total)=>progress('正在校验备份',n,total));
    // Keep complete backups readable in v0.11. Partial copies require the new reader.
    const version=localData.attachments(data,true).length?2:1;
    const index=new Blob([JSON.stringify({version,appVersion,at:Date.now(),data,files,checks})]);
    check(index.size<=maxIndex,'存档目录太大，暂时无法打包。');
    const length=new Uint8Array(4);
    new DataView(length.buffer).setUint32(0,index.size,true);
    return new Blob([magic,length,await digest(index),index,payload],{type:'application/octet-stream'});
  }
  async function inspect(file,progress){
    const head=new Uint8Array(await file.slice(0,headerLength).arrayBuffer());
    check(head.length===headerLength&&equal(magic,head.subarray(0,magic.length)),
      '请选择由魔法小屋导出的 .mcbak 备份文件。');
    const size=new DataView(head.buffer).getUint32(magic.length,true);
    check(size>0&&size<=maxIndex&&file.size>=headerLength+size);
    const index=file.slice(headerLength,headerLength+size);
    check(equal(await digest(index),head.subarray(magic.length+4)));
    const meta=await json(index);
    check([1,2].includes(meta?.version)&&int(meta.at)&&meta.at<8640000000000000);
    check(Array.isArray(meta.checks));
    validate(meta.data);
    check(meta.version===2||!localData.attachments(meta.data,true).length);
    const refs=localData.attachments(meta.data),payload=file.slice(headerLength+size);
    check(Array.isArray(meta.files)&&meta.files.length===refs.length);
    let offset=0;
    for(const [i,ref] of refs.entries()){
      const fileInfo=meta.files[i],pages=isPages(ref.book);
      check(fileInfo?.key===ref.key&&fileInfo.kind===ref.kind);
      check(Array.isArray(fileInfo.parts)&&fileInfo.parts.length>0&&(pages||fileInfo.parts.length===1));
      ref.parts=fileInfo.parts.map((part,j)=>{
        check(int(part?.size)&&part.size>0&&part.size<=payload.size-offset&&text(part.type));
        if(j) check(text(part.path)&&/^image\/(png|jpeg|webp|gif)$/i.test(part.type));
        const blob=payload.slice(offset,offset+part.size,part.type);
        offset+=part.size;
        return {blob,path:part.path};
      });
    }
    check(offset===payload.size);
    await hashes(payload,(n,total)=>progress('正在核对附件',n,total),meta.checks);
    return {data:meta.data,at:meta.at,refs,size:file.size};
  }
  async function content(ref){
    const [{blob},...rest]=ref.parts;
    if(!isPages(ref.book)) return blob;
    check(blob.size<=160*1024*1024,'书籍内容超过本机可读取的范围。');
    const pages=await json(blob);
    const images=new Map(rest.map(p=>[p.path,p.blob]));
    check(images.size===rest.length);
    validatePages(pages,images,ref.book);
    const {format,title}=ref.book;
    return {format,title,pages,images};
  }
  // Reuse an omitted file only within this same journal and the current profile.
  // A file from another device or account must never be guessed by its title.
  async function retainLocal(staged,expected){
    if(staged.vaultId!==expected.vaultId) return;
    const available=new Map(localData.attachments(expected).map(r=>[r.kind+':'+r.key,r]));
    for(const {kind,key,book,clip} of localData.attachments(staged,true)){
      const old=available.get(kind+':'+key);
      if(!old) continue;
      if(book&&(old.book.title!==book.title||old.book.count!==book.count||old.book.format!==book.format)) continue;
      if(clip&&(old.clip.name!==clip.name||old.clip.duration!==clip.duration)) continue;
      const file=await localData.file(kind,'get',key,null,expected.storageId||'');
      if(!file) continue;
      if(book) delete book.detached;
      else for(const show of staged.programmes.books){
        for(const c of show.clips) if(c.key===key) delete c.detached;
      }
      await localData.file(kind,'put',key,file,staged.storageId);
    }
  }
  async function restore(preview,expected,progress){
    const staged=JSON.parse(JSON.stringify(preview.data));
    staged.storageId=localData.uid();
    try{
      for(const [i,ref] of preview.refs.entries()){
        progress('正在写入书籍和配乐',i+1,preview.refs.length);
        const file=await content(ref);
        await localData.file(ref.kind,'put',ref.key,file,staged.storageId);
      }
      if(localData.attachments(staged,true).length) await retainLocal(staged,expected);
      progress('正在保存记录',1,1);
      await localData.install(staged,expected);
    }catch(err){
      // An interrupted copy has no references from the current journal.
      await localData.clearFiles(staged).catch(()=>{});
      throw err;
    }
  }
  return {create,inspect,restore};
})();
