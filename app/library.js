// Original short books are available offline from the first launch.
const library = (() => {
  const samples = [
    ['纸牌小记', [
      ['让观众记住一张牌','请朋友随便抽一张牌，给他几秒钟看清牌面。先别急着让他放回来。','问他，如果这张牌是一位老朋友，你会怎么介绍它？让他给这张牌起一个绰号。'],
      ['把问题留给观众','在亮出最后一张牌之前，停一下。试着问一句“刚才那位朋友叫什么来着？”','当观众亲口说出那个绰号，再把牌翻过来。这次相遇就有了一个只属于你们的小故事。'],
      ['练习页','试两次同一个找牌效果。第一次只报花色和点数，第二次给牌取个名字。','把两次的不同写下来。哪一句话让对方笑了？哪一次翻牌前，大家安静得更久？'],
    ]],
    ['开场白', [
      ['从桌上的东西说起','在桌上放一枚硬币。不要急着解释它会去哪里。可以从一句家常话开始。','“我总把零钱放在左边口袋里，可每次找它，都得把两个口袋翻一遍。”'],
      ['听一句回答','如果有人说他也遇到过，就停下来听一听。等他讲完，再把硬币放入左手。','想一想，他刚刚说的哪个词，可以在硬币再次出现时用上？'],
      ['把开场写短','写下你常用的三句开场白。先删掉第一句，直接从第二句开始试讲。','保留能让观众把视线移到你手上的那一句。'],
    ]],
    ['硬币漫游', [
      ['一枚硬币的旅程','拿一枚硬币，把桌面分成出发地和目的地。两个地方相隔一臂就够了。','先让朋友指出出发地，再问他希望硬币去哪里。'],
      ['声音也能指路','合上眼睛听一听，一枚硬币落在木桌、手掌和杯底，各是什么声音？','排练时，让声音先讲出结尾，再让观众看到硬币。'],
      ['练习页','如果今天只有一只杯子和一枚硬币，你会把目的地设在哪里？把这个想法记在杂物间。'],
    ]],
    ['舞台节奏', [
      ['为掌声留位置','把一段熟悉的流程录下来。在效果发生的位置按暂停，看一眼屏幕中双手的姿势。','如果画面一直停在这一秒，观众看得清发生了什么吗？'],
      ['两次呼吸','再演一次。效果出现后，双手停住，安静地呼吸两次，再收起道具。','下一次试试只停一次呼吸。比较两段录像，找出最自然的那个长度。'],
    ]],
    ['绳结笔记', [
      ['看得清的绳结','取一段浅色的绳子，在深色衣服前打一个结。从镜子里看看，结有没有被手指挡住。','把双手稍微向两侧分开，留出中间的空间。'],
      ['一个简单的约定','每当一个结打好，就请观众数一次。等到绳结发生变化时，留下和刚刚一样的停顿，让观众再数一遍。'],
    ]],
    ['谢幕之后', [
      ['记住一个瞬间','演出结束，把道具放回去之前，先记下今天你最想再看一次的画面。','可以是观众愣住的两秒，也可以是一句计划之外的回答。'],
      ['只改一处','重看笔记，挑一个明天能做的小改动。例如把递牌的手放低一点，或者让最后一句话晚半拍。','下一场表演结束，给这条笔记添上一句话。'],
    ]],
  ].map(([title,pages],i)=>({id:'book'+i,title,pages,count:pages.length}));
  const tones=['#255641','#8e3627','#304568','#73402b','#714565','#294c56'];
  let selected, number, from, viewer, loading, ready, ticket=0;
  let managing=false, bookData=null;
  const urls=[];
  function releaseImages(){while(urls.length) URL.revokeObjectURL(urls.pop());}
  function init() {
    records.files ||= [];
    records.positions ||= {};
    records.hiddenBooks ||= [];
  }
  const collection=()=>records.files.concat(samples.filter(b=>!records.hiddenBooks.includes(b.id)));
  const last=()=>collection().find(b=>b.id===records.last)||collection()[0];
  const lastTitle=()=>last()?.title||'我的书架';
  const position=b=>Math.min(b.count, Math.max(1,records.positions[b.id]||1));
  const wide=()=>document.documentElement.classList.contains('computer');
  let shelfState;
  function shelfLocation(){
    const el=panels.querySelector('.books .pages');
    return el&&wide()?{term:el.querySelector('#find-book').value,top:el.scrollTop}:null;
  }
  function filterShelf(input){
    const view=input.closest('.pages'),term=input.value.trim().toLocaleLowerCase();
    let hits=0;
    for(const book of view.querySelectorAll('.slot')){
      const match=book.querySelector('.volume').title.toLocaleLowerCase().includes(term);
      book.toggleAttribute('data-miss',!match);
      if(match) hits++;
    }
    view.querySelector('.shelf-miss').hidden=!term||hits>0;
    view.scrollTop=0;
  }

  function shelf() {
    if(!panels.querySelector('.books')) managing=false;
    const books=collection(),recent=books.find(b=>b.id===records.last&&!b.detached);
    const previous=panels.querySelector('.reading')?shelfState:shelfLocation();
    if(previous&&wide()) queueMicrotask(()=>{
      const input=panels.querySelector('#find-book');
      if(!input) return;
      input.value=previous.term;
      filterShelf(input);
      input.closest('.pages').scrollTop=previous.top;
    });
    return `<div class="shelf-intro"><div><strong>藏书 · ${books.length} 本</strong>
      <small>${managing?'点选要移出的书':'PDF · EPUB · TXT · MD · DOCX'}</small></div>
      ${recent&&!managing?'<button class="continue-book" data-id="'+esc(recent.id)+'" title="'+esc(recent.title)+'">续读《'+esc(recent.title)+'》</button>':''}
      <label class="find-book">${icon('search')}<input id="find-book" type="search" placeholder="搜索书名" aria-label="搜索书名" autocomplete="off" ${books.length?'':'disabled'}></label>
      ${books.length?'<button data-do="manage-books" class="paper-button">'+(managing?'完成':'移出书架')+'</button>':''}
      <label class="paper-button primary import">${icon('add')}导入书籍<input id="import-pdf" type="file" accept="${bookFormats.accept}"></label></div>
      <p class="shelf-miss" hidden>没有找到这本书，换个书名试试。</p>
      ${records.hiddenBooks.length&&(managing||!books.length)?'<button class="restore-books" data-do="restore-books">恢复内置短册</button>':''}
      ${books.length?'':'<p class="shelf-empty">书架空了，导入一本书吧。</p>'}
      <div class="bookcase">${books.map((b,i)=>`<div class="slot">
        <button class="volume" style="--cover:${tones[i%tones.length]}" data-do="${managing?'forget':'read'}" data-id="${esc(b.id)}" title="${esc(b.title)}" aria-label="${managing?'移出 ':''}${esc(b.title)}">
          ${icon(['cards','spark','mug','note','library','spark'][i%6])}
          <span>${esc(b.title)}</span><small>${b.detached?'点此补回':b.pages?'魔法小屋':esc((b.format||'pdf').toUpperCase())}${!b.detached&&records.positions[b.id]?'<b class="shelf-progress"> · '+position(b)+' / '+esc(b.count)+'</b>':''}</small>
          ${managing?'<i class="remove-badge">'+icon('close')+'</i>':''}</button>
      </div>`).join('')}</div>`;
  }
  function refresh(){
    const pos=panels.querySelector('.books .pages')?.scrollTop||0;
    openPanel('books');panels.querySelector('.books .pages').scrollTop=pos;
  }
  function manage(){managing=!managing;refresh();}
  function endRemove(){if(!managing) return false;manage();return true;}
  function restore(){
    if(persist('hiddenBooks',[])){managing=false;refresh();renderScene();}
  }
  const pdf=()=>!selected.pages&&(!selected.format||selected.format==='pdf');
  function reader(){
    return `<div class="reading-name" title="${esc(selected.title)}">${esc(selected.title)}</div>
    ${pdf()?pdfReader.controls():''}
    <section id="leaf" aria-live="polite"></section>
    <div class="page-turn"><button class="paper-button" data-do="prev" title="上一页（←）">上一页</button>
    <span id="number"></span>
    <label class="page-jump"><input type="text" inputmode="numeric" aria-label="跳到第几页" title="输入页码，按回车跳转" value="${number}"> / ${esc(selected.count)}<span></span></label>
    <button class="paper-button" data-do="next" title="下一页（→）">下一页</button></div>
    <button data-do="forget" class="text-action warn">移出书架</button>`;
  }
  function open(id) {
    from=id?'books':'';
    selected=id?collection().find(b=>b.id===id):last();
    if(!selected){openPanel('books');return;}
    if(selected.detached){
      const target=selected;
      ask('补回书籍文件？','请选择《'+target.title+'》原来的 '+(target.format||'pdf').toUpperCase()+' 文件，补回后会保留第 '+position(target)+' 页的进度。','选择文件',()=>{
        const input=document.createElement('input');
        input.type='file';input.accept=bookFormats.accept;
        input.onchange=()=>importBook(input.files[0],target,input);
        input.click();
      });
      return;
    }
    shelfState=shelfLocation();
    number=position(selected);
    openPanel('reading');
  }
  function remember(view) {
    if(view) number=view.number;
    const positions={...records.positions,[selected.id]:number};
    if(view) positions[selected.id+'-view']=view;
    if(!persist('positions',positions)) return;
    if(records.last!==selected.id) {
      persist('last',selected.id);
      const title=document.querySelector('.title-on-book');
      if(title){
        title.textContent=lastTitle();
        title.parentElement.setAttribute('aria-label','续读 '+lastTitle());
      }
      const recent=root.querySelector('.pc-room [data-do=resume] small');
      if(recent) recent.textContent=lastTitle();
    }
  }
  function turn(step) {
    if(pdf()) return viewer?.turn(step);
    const n=number+step;
    if(n<1||n>selected.count) return;
    number=n;
    paintPage();
  }
  function jump(input){
    const n=Number(input.value);
    if(Number.isSafeInteger(n)&&n>=1&&n<=selected.count){
      if(pdf()) viewer?.jump(n);
      else if(n!==number){number=n;paintPage();}
    }
    input.value=number;
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='find-book') filterShelf(e.target);
  });
  document.addEventListener('click',e=>{
    if(page==='books'&&e.target.matches('.continue-book')){chime();open(e.target.dataset.id);}
  });
  document.addEventListener('change',e=>{
    if(page==='reading'&&e.target.matches('.page-jump input')) jump(e.target);
  });
  document.addEventListener('keydown',e=>{
    if(!wide()&&e.key==='Enter'&&page==='reading'&&e.target.matches('.page-jump input')){
      e.preventDefault();jump(e.target);e.target.blur();return;
    }
    if(!wide()||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]')) return;
    if(page==='books'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){
      e.preventDefault();
      const input=panels.querySelector('#find-book');
      if(input){input.focus();input.select();}
      return;
    }
    if(page!=='reading'||e.ctrlKey||e.altKey||e.metaKey) return;
    if(e.target.matches('.page-jump input')){
      if(e.key==='Enter'){e.preventDefault();e.target.blur();}
      return;
    }
    if(e.target.matches('input,textarea,select,[contenteditable]')) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);
    }
  });
  function closeReader(){
    ticket++;
    releaseImages();bookData=null;
    viewer?.close();
    viewer=null;
    if(loading) loading.destroy().catch(()=>{});
    loading=null;
  }
  async function paintPage(){
    const t=++ticket;
    const leaf=document.getElementById('leaf');
    leaf.scrollTop=leaf.scrollLeft=0;
    document.getElementById('number').textContent=number+' / '+selected.count;
    panels.querySelector('.page-jump input').value=number;
    panels.querySelector('[data-do=prev]').disabled=number===1;
    panels.querySelector('[data-do=next]').disabled=number===selected.count;
    if(!pdf()){
      let start;
      leaf.onpointerdown=e=>{start=e.isPrimary&&e.pointerType!=='mouse'?[e.clientX,e.clientY]:null;};
      leaf.onpointercancel=()=>{start=null;};
      leaf.onpointerup=e=>{
        if(!start) return;
        const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
        if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy)) turn(dx<0?1:-1);
      };
    }
    if (selected.pages) {
      const [title,...paragraphs]=selected.pages[number-1];
      leaf.innerHTML=`<h3>${title}</h3>${paragraphs.map(p=>'<p>'+p+'</p>').join('')}`;
      remember();
      return;
    }
    leaf.textContent='正在翻开书页…';
    if(!pdf()){
      try{
        const book=bookData||await fileStore('get',selected.id);
        if(t!==ticket) return;
        bookData=book;
        releaseImages();leaf.replaceChildren();
        bookFormats.display(book,number,leaf,urls);
        remember();
      }catch{if(t===ticket) leaf.textContent='书籍内容无法读取，请重新导入。';}
      return;
    }
    leaf.closest('.journal').classList.add('pdf-book');
    try {
      const blob=await fileStore('get',selected.id);
      if(t!==ticket)return;
      await scripts();
      if(ticket!==t) return;
      loading=loadPDF(blob);
      const doc=await loading.promise;
      if(ticket!==t)return;
      const current=await doc.getPage(number);
      if(ticket!==t) return;
      const saved=records.positions[selected.id+'-view']||{};
      viewer=pdfReader.start(doc,leaf,current,{...saved,number},remember);
    } catch(e){
      if(ticket===t) leaf.textContent='这一页无法打开，请检查文件是否完整。';
    }
  }

  // File contents stay in IndexedDB. Only titles, page counts and progress go into localStorage.
  const fileStore=(action,id,file)=>localData.file('book',action,id,file);
  function scripts(){
    return ready ||= Promise.all(['pdf.worker','pdf','openjpeg'].map(name=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;
      script.onerror=reject;
      script.src='vendor/'+name+'.js';
      document.head.appendChild(script);
    })));
  }
  // Never copy the whole scan into one ArrayBuffer. PDF.js can request the
  // trailer and the visible page independently, including on file:// WebViews.
  function loadPDF(blob){
    const size=512*1024;
    let cancelled=false,task;
    class BookRange extends pdfjsLib.PDFDataRangeTransport {
      async requestDataRange(begin,end){
        try{
          const chunk=await blob.slice(begin,end).arrayBuffer();
          if(!cancelled)this.onDataRange(begin,new Uint8Array(chunk));
        }catch(error){
          if(!cancelled){cancelled=true;task.destroy().catch(()=>{});}
        }
      }
      abort(){cancelled=true;}
    }
    const range=new BookRange(blob.size,new Uint8Array(0),true);
    task=pdfjsLib.getDocument({range,length:blob.size,rangeChunkSize:size,disableStream:true,
      disableAutoFetch:true,isEvalSupported:false,useWasm:false,useSystemFonts:true});
    return task;
  }
  async function importBook(file,target=null,input=document.getElementById('import-pdf')) {
    if(!file) return;
    const id=target?.id||'local'+localData.uid();
    const scope=records.storageId||'';
    let task;
    input.disabled=true;
    notify('正在导入书籍…');
    try {
      const book=await bookFormats.read(file);
      let item,content;
      if(book){
        const {title,format,pages}=book;
        item={id,title,format,count:pages.length};
        content=book;
      }else{
        await scripts();
        task=loadPDF(file);
        const doc=await task.promise;
        item={id,format:'pdf',title:file.name.replace(/\.pdf$/i,'')||'未命名',count:doc.numPages};
        content=new Blob([file],{type:'application/pdf'});
      }
      if(target&&((target.format||'pdf')!==item.format||target.count!==item.count||target.title!==item.title)){
        notify('书名、格式或页数不符，请选择原文件。');return;
      }
      const valid=()=>scope===(records.storageId||'')&&localData.current()&&(!target||records.files.includes(target));
      if(!valid()) return;
      await localData.file('book','put',id,content,scope);
      // A large import may finish after the user restored another snapshot.
      const files=target?records.files.map(b=>b===target?item:b):[item,...records.files];
      if(!valid()||!persist('files',files)) {
        await localData.file('book','delete',id,null,scope);
        return;
      }
      if(target){
        if(page==='books'||(page===''&&scene==='attic')) open(page==='books'?id:undefined);
        notify('已补回书籍，阅读进度已保留');
        return;
      }
      if(page==='books'){
        managing=false;
        const search=panels.querySelector('#find-book');
        if(search){search.value='';filterShelf(search);}
        openPanel('books');
      }
      if(scene==='attic') renderScene();
      notify('已放入书架');
    } catch(e) {
      notify(e.bookError?e.message:e.name==='PasswordException'?'暂不支持加密 PDF':'导入失败，请检查书籍格式、加密状态和可用空间。');
    } finally {
      input.disabled=false;
      input.value='';
      if(task) task.destroy().catch(()=>{});
    }
  }
  function remove(id=selected?.id) {
    const book=collection().find(b=>b.id===id);
    if(!book) return;
    const hint=book.pages?'可在书架管理中恢复内置短册。':'只删除小屋内的副本，原文件不受影响。';
    ask('移出书架？','《'+book.title+'》'+hint,'移出',async()=>{
      const positions={...records.positions};
      delete positions[id];delete positions[id+'-view'];
      const changes={positions};
      if(book.pages) changes.hiddenBooks=[...records.hiddenBooks,id];
      else changes.files=records.files.filter(b=>b.id!==id);
      if(records.last===id) changes.last='';
      if(!persistChanges(changes)) return;
      if(!collection().length) managing=false;
      refresh();renderScene();
      if(!book.pages) try{await fileStore('delete',id);}catch{notify('清理本地副本失败');}
    });
  }
  return {init,shelf,manage,endRemove,restore,reader,open,lastTitle,parent:()=>from,closeReader,paintPage,turn,importBook,remove};
})();
