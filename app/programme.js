// One booklet per performance. Page zero is always the editable programme.
const programme=(()=>{
  let book, view, leaf, index, element, ok, drag, swipe, hold, timeline, paperScroll=0, uploading;
  let player,cues,followMusic,pageSize;
  const computer=()=>document.documentElement.classList.contains('computer');
  const spread=()=>computer()&&view==='paper';
  let rehearsing=false, timer, startTime, elapsed, paused;
  const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const item=(name='',script='')=>({id:id(),name,script,seconds:0});
  const blank=()=>({id:id(),title:'',occasion:'',parts:[],clips:[]});
  const clock=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':');
  const total=b=>b.parts.reduce((s,p)=>s+p.seconds,0);
  const part=()=>book.parts[index-1];
  const find=s=>element.querySelector(s);
  const action=(what,label,more='')=>`<button type="button" data-score="${what}" ${more}>${label}</button>`;
  const btn=(what,label,primary=false)=>action(what,label,'class="paper-button'+(primary?' primary':'')+'"');
  function start(){
    // Keep the original show intact and copy its entire free-text script once.
    if (records.programmes) {
      leaf=JSON.parse(JSON.stringify(records.programmes));
    } else {
      const first=blank();
      first.title=records.show?.title||'';
      if(records.show?.script) first.parts.push(item('原节目单',records.show.script));
      leaf={active:first.id,books:[first]};
    }
    leaf.books.forEach(scorePlan.migrate);
    book=leaf.books.find(b=>b.id===leaf.active)||leaf.books[0];
    index=0; ok=true; view='paper';
    return '<div class="page-stack"><div class="book-body"></div></div><div class="turns"></div>';
  }
  function save(){
    // A conflict copy can refer to the same local music file.
    const attached=new Map(leaf.books.flatMap(b=>b.clips.filter(c=>!c.detached).map(c=>[c.key,c])));
    for(const b of leaf.books) for(const c of b.clips){
      const src=attached.get(c.key);
      if(src&&c.detached&&src.name===c.name){
        delete c.detached;c.duration=src.duration;c.length||=src.duration;
      }
    }
    ok=persist('programmes',leaf);
    const status=find('.save-state');
    if(status) status.textContent=ok?'已保存':'未保存';
    return ok;
  }
  function mount(){
    element=panels.querySelector('.bar');
    element.querySelector('.panel-head').insertAdjacentHTML('beforeend',
      '<small class="save-state"></small>'+action('all','节目册','class="all-shows"')+
      action('music',icon('add')+'导入音乐','class="all-shows tl-import" hidden'));
    element.insertAdjacentHTML('beforeend','<input type="file" accept="audio/*" multiple id="music-file" hidden>');
    element.addEventListener('click',click);
    element.addEventListener('input',input);
    element.addEventListener('change',e=>{
      if(e.target.id==='music-file'){
        const files=Array.from(e.target.files);e.target.value='';
        attach(files);
      }
    });
    swipe=drag=null;
    document.addEventListener('computerchange',resizeBook);
    document.addEventListener('keydown',turnKey);
    if(typeof ResizeObserver!=='undefined'){
      pageSize=new ResizeObserver(()=>{
        if(spread()&&!drag)find('.folio-index [aria-current=page]')?.scrollIntoView({block:'nearest'});
      });
      pageSize.observe(find('.pages'));
    }
    const pages=find('.page-stack');
    pages.addEventListener('touchstart',e=>{
      if(swipe?.target!=null) notebook.clear();
      const blocked=e.target.closest('.grip,audio,select,input:focus,textarea:focus,.music-line');
      const point=e.touches[0];
      clearTimeout(hold);
      const row=e.target.closest('.row-turn')?.closest('.part-row');
      if(row&&e.touches.length===1&&!drag)
        hold=setTimeout(()=>{if(row.isConnected&&!drag&&swipe) startDrag(row,point.clientY,true);},350);
      swipe=e.touches.length===1&&!blocked&&view==='paper'?
        {x:point.clientX,y:point.clientY,start:e.timeStamp,width:pages.clientWidth}:null;
    },{passive:true});
    pages.addEventListener('touchmove',e=>{
      if(drag?.held){
        if(e.cancelable) e.preventDefault();
        drag.now=e.touches[0].clientY;placeRow();return;
      }
      if(drag&&e.cancelable) e.preventDefault();
      if(!swipe||drag) return;
      const point=e.touches[0],dx=point.clientX-swipe.x,dy=point.clientY-swipe.y;
      if(Math.abs(dx)>7||Math.abs(dy)>7) clearTimeout(hold);
      if(swipe.target==null){
        if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){swipe=null;return;}
        if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.45) return;
        swipe.sign=Math.sign(dx);
        const target=index+(dx<0||index===0?1:-1);
        if(target<(spread()?1:0)||target>book.parts.length){swipe=null;return;}
        swipe.target=target;
        const bounds=pages.getBoundingClientRect();
        const tilt=(swipe.y-bounds.top)/bounds.height<.43?-.19:.21;
        notebook.begin(pages,index,target,showPage,tilt,dx<0);
      }
      if(e.cancelable) e.preventDefault();
      notebook.drag(Math.max(0,dx*swipe.sign)/swipe.width);
    },{passive:false});
    pages.addEventListener('touchcancel',()=>{
      clearTimeout(hold);
      if(drag?.held) endDrag(true);
      if(swipe?.target!=null) notebook.finish(false);
      swipe=null;
    });
    pages.addEventListener('touchend',e=>{
      clearTimeout(hold);
      if(drag?.held){if(e.cancelable)e.preventDefault();endDrag();return;}
      const finger=swipe;swipe=null;
      if(!finger||view!=='paper'||drag) return;
      const dx=e.changedTouches[0].clientX-finger.x,dy=e.changedTouches[0].clientY-finger.y;
      if(finger.target==null){
        if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6) flip(index+(dx<0||index===0?1:-1));
        return;
      }
      if(e.cancelable) e.preventDefault();
      const distance=dx*finger.sign;
      if(distance>finger.width*.32||(distance>48&&distance/Math.max(1,e.timeStamp-finger.start)>.35)){
        flip(finger.target,true);
      }else notebook.finish(false);
    },{passive:false});
    element.addEventListener('pointerdown',e=>{
      if(swipe?.target==null) notebook.clear();
      beginDrag(e);
    });
    element.addEventListener('pointermove',moveDrag);
    element.addEventListener('pointerup',()=>{if(!drag?.held)endDrag();});
    element.addEventListener('pointercancel',()=>{if(!drag?.held)endDrag(true);});
    draw();measureOld(book);
  }
  function turnKey(e){
    if(!computer()||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
       confirmBox.open||drag||e.target.closest('input,textarea,select,nav'))return;
    if((spread()||rehearsing)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      const n=index+(e.key==='ArrowLeft'?-1:1);
      if(n>=1&&n<=book.parts.length){e.preventDefault();flip(n);}
    }
  }
  function resizeBook(){
    notebook.clear();swipe=null;clearTimeout(hold);
    if(drag)endDrag(true);
    if(view!=='paper')return;
    const active=document.activeElement;
    const name=element.contains(active)&&active.name,caret=active?.selectionStart;
    const top=find('.book-body').scrollTop;
    if(!computer()&&(name==='title'||name==='occasion'))index=0;
    draw();
    const field=name&&find('[name="'+name+'"]');
    if(field){
      field.focus({preventScroll:true});
      if(caret!=null)field.setSelectionRange(caret,caret);
    }
    find('.book-body').scrollTop=top;
  }
  const activeCues=(start,seconds)=>book.clips.filter(c=>c.start<start+seconds&&scorePlan.end(c)>start);
  function musicBar(){
    return '<div class="music-line">'+action('music',icon('music')+'导入音乐')+
      action('timeline',icon('timeline')+'时间轴'+(book.clips.length?'<b>'+book.clips.length+'</b>':'')+icon('arrow'))+'</div>';
  }
  function openTimeline(){
    paperScroll=find('.book-body').scrollTop;
    swipe=null;view='timeline';draw();
  }
  function returnToPaper(n=index){
    const scroll=n===index?paperScroll:0;
    view='paper';index=n;draw();
    find('.book-body').scrollTop=scroll;
  }
  function setupHeader(){
    const inTime=view==='timeline';
    element.classList.toggle('is-timeline',inTime);
    find('#panel-title').innerHTML=inTime?icon('timeline')+'节目单时间轴':icon('mug')+'酒馆吧台';
    find('.all-shows').hidden=view!=='paper';
    find('.tl-import').hidden=!inTime;
    find('.turns').className='turns'+(inTime?' tl-transport':'');
  }
  function loading(){
    const busy=!!uploading;
    element.querySelectorAll('[data-score=music]').forEach(b=>{b.disabled=busy;});
    if(busy) find('.save-state').textContent='导入中…';
  }
  function cover(){
    const sections=scorePlan.sections(book);
    return `<div class="paper-heading"><span>♦</span>节目单<span>♦</span></div>
      <label class="line">节目单名称<input name="title" maxlength="100" value="${esc(book.title)}" placeholder="给这场表演起个名字"></label>
      <label class="line">表演场合<input name="occasion" maxlength="120" value="${esc(book.occasion)}" placeholder="例如，朋友聚会"></label>
      <div class="show-summary">全场时长 <strong>${clock(total(book))}</strong><small>共 ${book.parts.length} 条</small></div>
      <div class="part-tools">${btn('pick',icon('cards')+'从木桌导入')}${btn('add',icon('add')+'添加一条',true)}</div>
      ${spread()?'':musicBar()}
      <div class="running-order">${book.parts.map((p,i)=>`<div class="part-row" data-pos="${i}">
          <span class="grip" title="拖动排序" aria-hidden="true">${icon('grip')}</span>
          ${action('turn',`<b>${String(i+1).padStart(2,'0')}</b><span>${esc(p.name||'未命名片段')}${activeCues(sections[i].start,p.seconds).length?icon('music'):''}</span><time>${clock(p.seconds)}</time>`,`data-pos="${i}" class="row-turn"`)}
          ${action('remove','−',`data-pos="${i}" aria-label="删除第${i+1}条" class="remove-item"`)}</div>`).join('')}
      </div>
      <p class="paper-hint">${spread()?(book.parts.length?'拖动左侧把手调整顺序，点击节目编辑台词。':'在右页写下开场，或从木桌导入魔术。'):book.parts.length?'点节目翻页，拖动左侧把手或长按节目换位。':'点「添加一条」写下开场，或从木桌挑选魔术。'}</p>`;
  }
  function showPage(number){
    if(spread()&&!number) return detail({name:'',script:'',seconds:0},1);
    return number?detail(book.parts[number-1],number):cover();
  }
  // The contents stay on the left while only the right leaf turns.
  function contents(reveal=false){
    let left=find('.folio-index');
    if(!spread()){left?.remove();return;}
    if(!left){
      left=document.createElement('section');left.className='folio-index';
      find('.pages').prepend(left);
    }
    const top=left.querySelector('.running-order')?.scrollTop||0;
    left.innerHTML=cover();
    const list=left.querySelector('.running-order');
    list.scrollTop=top;
    const current=list.children[index-1];
    if(current){
      current.querySelector('.row-turn').setAttribute('aria-current','page');
      if(reveal)current.scrollIntoView({block:'nearest'});
    }
  }
  function detail(p,number){
    const cue=scorePlan.sections(book)[number-1]||{start:0};
    return `<div class="paper-heading"><span>♦</span>第 ${number} 条<span>♦</span></div>
      <label class="line">名称<input name="name" maxlength="120" value="${esc(p.name)}" placeholder="魔术、开场白或过渡段"></label>
      <div class="duration">时长
        <input type="number" name="minutes" aria-label="分钟" inputmode="numeric" min="0" max="999" value="${Math.floor(p.seconds/60)}">分
        <input type="number" name="seconds" aria-label="秒" inputmode="numeric" min="0" max="59" value="${p.seconds%60}">秒
      </div>
      <label class="lines">台词<textarea name="script" rows="7" placeholder="写下这一段的台词或动作提示…">${esc(p.script)}</textarea></label>
      ${musicBar()}
      <p class="paper-hint">${spread()?'导入的音乐从本段开头播放，可在时间轴调整。':'从本段开头播放，可在时间轴调整。'}</p>
      <small class="music-name">${esc(activeCues(cue.start,p.seconds).map(c=>c.detached?c.name+'（待补回）':c.name).join('、'))}</small>`;
  }
  function footer(){
    if(spread()){
      const begin=action('practice',icon('play')+'开始排练',book.parts.length?'class="start"':'disabled');
      if(!book.parts.length)return begin;
      return begin+'<small>← → 翻页</small>'+action('prev','‹ 上一页',index<=1?'disabled':'')+
        '<span>'+index+' / '+book.parts.length+'</span>'+action('next','下一页 ›',index>=book.parts.length?'disabled':'');
    }
    const contents=index===0;
    return `${action('prev','‹ 上一页',contents?'disabled':'')}
      ${contents?action('practice','开始排练',book.parts.length?'class="start"':'disabled'):action('cover','目录 · '+index+'/'+book.parts.length)}
      ${action('next','下一页 ›',index===book.parts.length?'disabled':'')}`;
  }
  const chosen=new Set();
  let limit=60;
  function choices(term=''){
    const rows=records.tricks.map((t,i)=>({t,i})).filter(r=>!term||matchesTrick(r.t,term));
    return rows.slice(0,limit).map(({t,i})=>`<label class="choice"><input type="checkbox" value="${i}" ${chosen.has(i)?'checked':''}><span>${esc(t.name||t.effect)}${t.author?'<small>　'+esc(t.author)+'</small>':''}</span></label>`).join('')+
      (rows.length>limit?btn('more','显示更多'):rows.length?'':'<p class="paper-hint">没有找到匹配的魔术</p>');
  }
  function selector(){
    if(view==='shows') return `<div class="paper-heading">我的节目册</div>
      ${btn('create','＋ 新建节目单',true)}
      ${leaf.books.map((b,i)=>`<div class="show-option">
        ${action('choose',`<strong>${esc(b.title||'未命名节目单')}${b===book?' · 当前':''}</strong><small>${esc(b.occasion)}　${b.parts.length} 条　${clock(total(b))}</small>`,`data-pos="${i}"`)}
        ${action('erase','删除',`data-pos="${i}" class="warn"`)}</div>`).join('')}`;
    return `<div class="paper-heading">从木桌导入</div>
      ${records.tricks.length?`<input id="part-search" type="search" aria-label="搜索木桌" placeholder="搜索名称、作者或效果"><div id="part-list">${choices()}</div>`:'<p class="paper-hint">木桌上还没有记录。先去一楼右侧的圆桌记下魔术。</p>'}`;
  }
  function draw(turning=false){
    if(!turning) notebook.clear();
    timeline?.destroy();timeline=null;
    const main=find('.book-body'),nav=find('.turns');
    main.className='book-body '+view;
    setupHeader();
    element.classList.toggle('is-spread',spread());
    if(spread())index=Math.min(Math.max(index,1),book.parts.length);
    contents(true);
    if(view==='timeline'){
      const initial=index?scorePlan.sections(book)[index-1].start:0;
      timeline=scoreTimeline.open({book,main,nav,save,initial,editPart:i=>returnToPaper(i+1)});
      loading();return;
    }
    if(rehearsing) {
      main.innerHTML=`<p>第 ${index} / ${book.parts.length} 条</p><h3>${esc(part().name||'未命名片段')}</h3>
        <div class="stopwatch"><strong>00:00</strong> / ${clock(part().seconds)}</div>
        <p class="cue">${esc(part().script||'这一段没有台词。')}</p>${btn('finish','结束排练')}`;
      nav.innerHTML=action('prev','上一段',index===1?'disabled':'')+action('pause','暂停','class="start"')+action('next','下一段',index===book.parts.length?'disabled':'');
    } else if(view==='paper'){
      main.innerHTML=showPage(index);
      nav.innerHTML=footer();
    } else {
      main.innerHTML=selector();
      nav.innerHTML=action('return','返回节目单')+(view==='pick'&&records.tricks.length?action('import','导入所选','class="start"'):'');
    }
    main.scrollTop=0;loading();
  }
  function flip(to,dragging=false){
    if(to<(spread()?1:0)||to>book.parts.length||to===index) return;
    if(rehearsing){practice(to);return;}
    const reverse=to<index;
    if(!dragging) notebook.begin(find('.page-stack'),index,to,showPage);
    index=to;
    draw(true);
    notebook.finish(true,reverse);
  }
  function input(e){
    notebook.clear();
    const field=e.target;
    if(view==='pick'){
      if(field.id==='part-search'){
        limit=60;
        find('#part-list').innerHTML=choices(field.value.trim().toLocaleLowerCase());
      }else if(field.type==='checkbox'){
        if(field.checked) chosen.add(+field.value);else chosen.delete(+field.value);
        find('[data-score=import]').textContent='导入所选'+(chosen.size?' ('+chosen.size+')':'');
      }
      return;
    }
    if(!field.name||view!=='paper') return;
    const onCover=field.name==='title'||field.name==='occasion';
    const first=spread()&&!index&&!onCover;
    if(first){book.parts.push(item());index=1;find('.turns').innerHTML=footer();}
    if(index && (field.name==='minutes'||field.name==='seconds')){
      const minutes=find('[name=minutes]'),seconds=find('[name=seconds]');
      const limit=(input,max)=>{
        const n=Math.min(max,Math.max(0,Math.floor(+input.value||0)));
        if(n!==+input.value) input.value=n;
        return n;
      };
      part().seconds=limit(minutes,999)*60+limit(seconds,59);
    } else (index&&!onCover?part():book)[field.name]=field.value;
    save();
    if(spread()&&!onCover&&(first||field.name!=='script')){
      contents();
      if(field.name!=='name')find('.music-name').textContent=activeCues(scorePlan.sections(book)[index-1].start,part().seconds)
        .map(c=>c.detached?c.name+'（待补回）':c.name).join('、');
    }
  }
  function startDrag(row,y,held=false){
    const body=spread()?find('.running-order'):find('.book-body'),from=+row.dataset.pos;
    const rows=Array.from(find('.running-order').children);
    drag={row,from,to:from,y,now:y,held,body,rows,scroll:body.scrollTop,height:row.getBoundingClientRect().height};
    row.classList.add('dragging');
    swipe=null;notebook.clear();
    drag.frame=requestAnimationFrame(dragFrame);
  }
  function placeRow(){
    const d=drag,last=d.rows.length-1;
    const dy=scorePlan.clamp(d.now-d.y+d.body.scrollTop-d.scroll,-d.from*d.height,(last-d.from)*d.height);
    d.to=d.from+Math.round(dy/d.height);
    d.rows.forEach((row,i)=>{
      const shift=i<d.from&&i>=d.to?1:i>d.from&&i<=d.to?-1:0;
      row.style.transform='translateY('+(i===d.from?dy:shift*d.height)+'px)';
    });
  }
  function dragFrame(){
    if(!drag) return;
    const {body,now}=drag,bounds=body.getBoundingClientRect();
    const scroll=body.scrollTop;
    if(now>bounds.bottom-36) body.scrollTop+=8;
    else if(now<bounds.top+36) body.scrollTop-=8;
    if(scroll!==body.scrollTop) placeRow();
    drag.frame=requestAnimationFrame(dragFrame);
  }
  function beginDrag(e){
    if(drag||e.button!==0||!e.target.closest('.grip')) return;
    const row=e.target.closest('.part-row');
    row.setPointerCapture(e.pointerId);
    startDrag(row,e.clientY);
  }
  function moveDrag(e){
    if(!drag||drag.held) return;
    drag.now=e.clientY;placeRow();
  }
  function endDrag(cancel=false){
    if(!drag) return;
    const {from,to,body,rows,row,frame}=drag;
    cancelAnimationFrame(frame);drag=null;
    rows.forEach(el=>el.style.transform='');row.classList.remove('dragging');
    if(cancel||from===to) return;
    const active=part();
    const [p]=book.parts.splice(from,1);
    book.parts.splice(to,0,p);
    if(spread())index=book.parts.indexOf(active)+1;
    const scroll=body.scrollTop;save();draw();
    find(spread()?'.running-order':'.book-body').scrollTop=scroll;
  }
  function click(e){
    const button=e.target.closest('[data-score]');
    if(!button) return;
    const i=+button.dataset.pos;
    switch(button.dataset.score){
      case 'music':timeline?.pause();find('#music-file').click();return;
      case 'timeline':openTimeline();return;
      case 'add':
        book.parts.push(item());
        if(spread())index=book.parts.length;
        save(); draw();
        if(spread())find('[name=name]').focus({preventScroll:true});
        element.querySelector('.part-row:last-child').scrollIntoView({block:'nearest'});
        return;
      case 'remove': {
        ask('删除第 '+(i+1)+' 条？','这一页的台词将移除，音乐仍保留在时间轴上。','删除',()=>{
          if(spread()&&i<index-1)index--;
          book.parts.splice(i,1);
          save();
          draw();
        });
        return;
      }
      case 'all': view='shows'; break;
      case 'pick': chosen.clear();limit=60;view='pick'; break;
      case 'more':limit+=60;find('#part-list').innerHTML=choices(find('#part-search').value.trim().toLocaleLowerCase());return;
      case 'import': {
        const selected=[...chosen];
        if(!selected.length) {notify('请先选择魔术');return;}
        if(computer())index=book.parts.length+1;
        for(const option of selected){
          const t=records.tricks[option];
          book.parts.push({...item(t.name||t.effect.slice(0,50)),trickId:t.id});
        }
        view='paper';
        save();
        break;
      }
      case 'create': case 'choose':
        if(button.dataset.score==='create') leaf.books.unshift(blank());
        book=leaf.books[Number.isNaN(i)?0:i];
        leaf.active=book.id;
        index=0;view='paper';save();measureOld(book);
        break;
      case 'erase': {
        const old=leaf.books[i];
        ask('删除节目单？','将移除《'+(old.title||'未命名节目单')+'》及其中所有页面。','删除',()=>{
          leaf.books.splice(i,1);
          if(!leaf.books.length) leaf.books.push(blank());
          if(old===book){book=leaf.books[0];leaf.active=book.id;index=0;}
          if(save()) old.clips.forEach(scoreMusic.remove);
          measureOld(book);
          draw();
        });
        return;
      }
      case 'turn':flip(i+1);return;
      case 'prev':if(!rehearsing||index>1) flip(index-1);return;
      case 'next':flip(index+1);return;
      case 'cover':flip(0);return;
      case 'practice':practice(1);return;
      case 'pause':togglePlay();return;
      case 'finish':finish();return;
      case 'return':view='paper';break;
    }
    draw();
  }
  function back(){
    notebook.clear();swipe=null;clearTimeout(hold);
    if(drag){endDrag(true);return true;}
    if(timeline){if(!timeline.back()) returnToPaper();return true;}
    if(rehearsing){finish();return true;}
    if(view!=='paper'){view='paper';draw();return true;}
    if(index&&!spread()){flip(0);return true;}
    if(!ok&&!save()) {
      ask('本机保存失败','离开将丢失尚未保存的修改。','仍然离开',()=>{ok=true;openPanel('');});
      return true;
    }
    return false;
  }

  async function measureOld(current){
    const unknown=current.clips.filter(c=>!c.detached&&!c.duration);
    for(const clip of unknown){
      if(!leaf.books.includes(current)) return;
      try{await scoreMusic.measure(clip);}
      catch{if(current===book&&page==='bar') notify('旧配乐无法读取，请重新导入');}
    }
    if(!unknown.length||page!=='bar'||!leaf.books.includes(current)) return;
    save();
    if(current===book) timeline?.refresh();
  }
  async function attach(files){
    if(!files.length||uploading) return;
    const target=book;
    uploading=target;loading();timeline?.pause();
    let added=[],cursor=index&&view==='paper'?scorePlan.sections(book)[index-1].start:null;
    try{
      for(const file of files){
        let clip;
        try{clip=await scoreMusic.add(id(),file);}catch{continue;}
        added.push(clip);
        if(page!=='bar'||!leaf.books.includes(target)) return;
      }
      if(!added.length){notify('无法导入，请检查音频格式和存储空间');return;}
      cursor??=scorePlan.musicEnd(target.clips);
      for(const clip of added){clip.start=cursor;cursor+=clip.length;}
      target.clips.push(...added);
      if(!save()){target.clips.splice(-added.length);return;}
      const count=added.length,first=added[0];
      added=[];
      if(target===book&&view==='timeline') timeline.refresh(first);
      else if(target===book&&view==='paper'){
        const scroll=find('.book-body').scrollTop;
        draw();find('.book-body').scrollTop=scroll;
      }
      notify('已导入 '+count+' 首音乐'+(count<files.length?'，另有 '+(files.length-count)+' 首无法读取':''));
    }finally{
      added.forEach(scoreMusic.remove);
      if(uploading===target){
        uploading=null;
        if(page==='bar'){loading();find('.save-state').textContent=ok?'已保存':'未保存';}
      }
    }
  }

  function practice(n){
    const first=!rehearsing;
    index=n; view='rehearsing'; rehearsing=true;
    elapsed=0;paused=false;
    if(first){
      cues=scorePlan.sections(book);
      followMusic=book.clips.some(c=>!c.detached)&&cues.every(c=>c.length>0);
      player=scoreMusic.player(book.clips,element);
    }
    draw();practiceTick(true);
    if(first){
      timer=setInterval(practiceTick,40);
      document.dispatchEvent(new CustomEvent('cottage:rehearsal',{bubbles:true,detail:{id:book.id}}));
    }
  }
  function practiceTick(seek=false){
    if(paused) return;
    const now=performance.now();
    if(seek) startTime=now-elapsed;
    else startTime+=player.startupDelay(cues[index-1].start+(now-startTime)/1000)*1000;
    // Complete timings allow a continuous run. Untimed shows keep manual page changes.
    while(followMusic&&index<book.parts.length&&now-startTime>=part().seconds*1000){
      startTime+=part().seconds*1000;index++;draw();
    }
    const seconds=(now-startTime)/1000;
    const clockEl=find('.stopwatch strong'),value=clock(Math.floor(seconds));
    if(clockEl.textContent!==value) clockEl.textContent=value;
    player.sync(cues[index-1].start+seconds,true,seek);
  }
  function togglePlay(){
    if(paused){
      paused=false;practiceTick(true);
    }else{
      elapsed=performance.now()-startTime;
      elapsed-=player.startupDelay(cues[index-1].start+elapsed/1000)*1000;
      paused=true;player.sync(cues[index-1].start+elapsed/1000,false);
    }
    find('[data-score=pause]').textContent=paused?'继续':'暂停';
  }
  function finish(){
    clearInterval(timer);rehearsing=false;
    player?.destroy();player=null;
    view='paper';index=0;draw();
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden) return;
    notebook.clear();swipe=null;clearTimeout(hold);
    if(drag) endDrag(true);
    timeline?.pause();
    if(rehearsing&&!paused) togglePlay();
  });
  function close(retry){
    if(!ok&&retry&&!save()){
      ask('本机保存失败','离开将丢失尚未保存的修改。','仍然离开',()=>{ok=true;retry();});
      return false;
    }
    document.removeEventListener('computerchange',resizeBook);
    document.removeEventListener('keydown',turnKey);
    pageSize?.disconnect();pageSize=null;
    notebook.clear();swipe=null;clearTimeout(hold);
    if(drag)endDrag(true);
    timeline?.destroy();timeline=null;
    clearInterval(timer);rehearsing=false;
    player?.destroy();player=null;
    return true;
  }
  return {start,mount,back,close};
})();
