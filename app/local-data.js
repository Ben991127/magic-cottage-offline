'use strict';

// Keep the original origin, keys and object stores. An existing installation
// never has to copy its library or songs just to open the new app.
const KEY='magic-cottage.offline.v1';
const appVersion='0.28';
const appBuild=31;
// Inlined into the standalone local-data.js. Save only these three JSON records,
// preserving the distinction between a missing key and an empty record.
const visitorStorage=(()=>{
  const keys=['mc-visitor-mnemonica-v1','mc-visitors-v1','mc-visitor-settings-v1'];
  const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);

  function snapshot(){
    // The standalone backup codec can also run without a browser storage area.
    if(!globalThis.localStorage) return undefined;
    const data={};
    for(const key of keys) data[key]=localStorage.getItem(key);
    return data;
  }

  function valid(data){
    if(data===undefined) return true; // Pre-visitor backups and checkpoints.
    if(!object(data)||Object.keys(data).length!==keys.length) return false;
    try{
      return keys.every(key=>data[key]===null||
        (typeof data[key]==='string'&&object(JSON.parse(data[key]))));
    }catch{return false;}
  }

  function set(key,value){
    if(value===null) localStorage.removeItem(key);
    else localStorage.setItem(key,value);
  }

  function commit(incoming,before,saveJournal){
    if(incoming===undefined) return saveJournal();
    if(!valid(incoming)||!before) throw Error('练习或访客记录格式异常。');
    if(keys.some(key=>localStorage.getItem(key)!==before[key])){
      throw Error('当前资料有变化，请重新选择备份。');
    }
    // Apply shrinking writes first. If a quota or stale-journal check fails,
    // roll back exactly the writes that succeeded, in reverse order.
    const delta=key=>(incoming[key]?.length||0)-(before[key]?.length||0);
    const changed=keys.filter(key=>incoming[key]!==before[key]).sort((a,b)=>delta(a)-delta(b));
    const applied=[];
    try{
      for(const key of changed){
        set(key,incoming[key]);
        applied.push(key);
      }
      return saveJournal();
    }catch(error){
      for(const key of applied.reverse()) set(key,before[key]);
      throw error;
    }
  }
  return {snapshot,valid,commit};
})();

const localData=(()=>{
  const schema=2;
  const defaults={sound:true,fire:true,music:true,guide:true};
  const sources={
    book:['magic-cottage-library','books'],
    music:['magic-cottage-music','audio'],
    checkpoint:['magic-cottage-snapshots','saves']
  };
  const connections=new Map();
  let head;
  const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  function settings(input){
    const out={...defaults};
    for(const key of Object.keys(out)) if(typeof input?.[key]==='boolean') out[key]=input[key];
    return out;
  }
  function migrate(row,legacyPrefs){
    if(!Array.isArray(row?.tricks)||!Array.isArray(row.notes)) throw Error('记录格式异常');
    const version=row.schemaVersion??1;
    if(version!==1&&version!==schema) throw Error('需要使用更新的魔法小屋打开存档');
    row.settings=settings(row.settings||legacyPrefs);
    row.files??=[];row.positions??={};row.hiddenBooks??=[];
    if(version===1){
      row.schemaVersion=schema;
      row.vaultId=uid();row.revision=0;
      for(const group of [row.tricks,row.notes]) for(const item of group){
        if(!item.id) item.id=uid();
        else if(typeof item.id!=='string') item.id=String(item.id);
      }
      if(!row.programmes&&row.show&&(row.show.title||row.show.script)){
        const first={id:uid(),title:row.show.title||'',occasion:'',parts:[],clips:[]};
        if(row.show.script) first.parts.push({id:uid(),name:'原节目单',script:row.show.script,seconds:0});
        row.programmes={active:first.id,books:[first]};
      }
      for(const book of row.programmes?.books||[]){
        book.id||=uid();
        for(const part of book.parts) part.id||=uid();
        scorePlan.migrate(book);
      }
    }
    return row;
  }
  function load(){
    head=localStorage.getItem(KEY);
    const row=head===null?{tricks:[],notes:[]}:JSON.parse(head);
    const old=!row?.schemaVersion||row.schemaVersion===1;
    let legacy;
    if(old) try{legacy=JSON.parse(localStorage.getItem(KEY+'.prefs')||'{}');}catch{}
    const data=migrate(row,legacy);
    // A full local store must not make existing records unreadable or unexportable.
    if(old&&head!==null) try{write(data);}catch{}
    return data;
  }
  function current(){return localStorage.getItem(KEY)===head;}
  function write(row){
    if(!current()) throw Error('另一窗口修改了小屋，请重新打开后再试。');
    const json=JSON.stringify(row);
    localStorage.setItem(KEY,json);
    head=json;
  }
  function save(row){
    const next={...row,revision:row.revision+1};
    write(next);
    return next;
  }
  async function database(kind){
    if(!connections.has(kind)){
      const [name,store]=sources[kind];
      connections.set(kind,new Promise((resolve,reject)=>{
        const req=indexedDB.open(name,1);
        req.onupgradeneeded=()=>req.result.createObjectStore(store);
        req.onsuccess=()=>{
          req.result.onversionchange=()=>{req.result.close();connections.delete(kind);};
          resolve(req.result);
        };
        req.onerror=()=>reject(req.error);
      }).catch(err=>{connections.delete(kind);throw err;}));
    }
    return connections.get(kind);
  }
  // During restore, new files live in a separate namespace until a single
  // localStorage write switches the record list, preferences and file pointers.
  async function file(kind,action,key,value,scope=records.storageId){
    const db=await database(kind),name=sources[kind][1];
    const id=(scope&&kind!=='checkpoint'?'save:'+scope+':'+key:key);
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(name,action==='get'?'readonly':'readwrite');
      const store=tx.objectStore(name);
      const req=action==='put'?store.put(value,id):store[action](id);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error||Error('写入失败'));
    });
  }
  // A deliberately omitted attachment retains its book or cue, never its bytes.
  function attachments(row,detached=false){
    const songs=new Map();
    for(const book of row.programmes?.books||[]){
      for(const clip of book.clips) if(!!clip.detached===detached) songs.set(clip.key,clip);
    }
    return [...row.files.filter(b=>!!b.detached===detached).map(book=>({kind:'book',key:book.id,book})),
      ...Array.from(songs,([key,clip])=>({kind:'music',key,clip}))];
  }
  async function clearFiles(row){
    for(const {kind,key} of attachments(row)){
      await file(kind,'delete',key,null,row.storageId||'');
      if(kind==='music') await file(kind,'delete','wave:'+key,null,row.storageId||'');
    }
  }
  function snapshot(row){
    const {rollback,storageId,cloudSync,...portable}=row;
    return {...portable,visitorData:visitorStorage.snapshot()};
  }
  const checkpoint=id=>file('checkpoint','get',id);
  // A checkpoint points at the previous physical files, so undo is possible
  // even after restarting, without duplicating all the old media.
  async function install(incoming,expected){
    if(dataBlocked||records!==expected||!current()) throw Error('当前资料有变化，请重新选择备份。');
    const {rollback:previous,cloudSync,...before}=expected;
    const {cloudSync:ignore,visitorData,...restored}=incoming;
    before.visitorData=visitorStorage.snapshot();
    const id=uid(),at=Date.now();
    await file('checkpoint','put',id,before);
    try{
      if(expected!==records) throw Error('当前资料有变化，请重新选择备份。');
      records=visitorStorage.commit(visitorData,before.visitorData,()=>save({...restored,rollback:{id,at}}));
    }catch(err){
      await file('checkpoint','delete',id).catch(()=>{});
      throw err;
    }
    prefs={...records.settings};
    document.dispatchEvent(new CustomEvent('cottage:restored',{bubbles:true,detail:{}}));
    try{localStorage.setItem(KEY+'.prefs',JSON.stringify(prefs));}catch{}
    if(previous){
      // Retire only the superseded checkpoint, never the active files on undo.
      try{
        const old=await checkpoint(previous.id);
        if(old&&old.storageId!==records.storageId&&old.storageId!==before.storageId) await clearFiles(old);
        await file('checkpoint','delete',previous.id);
      }catch{ /* A cleanup failure cannot invalidate a committed restore. */ }
    }
  }
  return {schema,uid,load,save,current,file,attachments,snapshot,clearFiles,checkpoint,install};
})();
